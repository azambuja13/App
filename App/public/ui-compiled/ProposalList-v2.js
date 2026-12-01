
// nov/2026: no celular cada cartão passava de uma tela (5 quadros de números e 10 botões, um por linha).
// Agora mostra lucro, valor e valor por pessoa numa linha e só as ações da etapa, lado a lado; o "⋮" abre o resto.
(function () {
  if (typeof document === 'undefined' || document.getElementById('prop-card-css')) return;
  const st = document.createElement('style'); st.id = 'prop-card-css';
  const f = '.prop-card:not(.acoes-abertas)';
  const some = (etapa, quais) => f + etapa + ' :is(' + quais + '){display:none!important}';
  st.textContent = '@media (max-width:1023px){' +
    // a tela perdia 68 px de cada lado em margens, uma dentro da outra; onde o navegador não entende :has fica como era
    '.p-8:has(.proposal-list){padding:12px 4px!important}' +
    'div:has(>.proposal-list){padding:8px!important}' +
    '.prop-card{padding:4px!important;min-height:0!important}' +
    '.prop-card .prop-titulo{gap:6px!important;margin-bottom:4px!important}' +
    '.prop-card .prop-titulo h3{font-size:17px!important;line-height:1.25!important;flex:1 1 100%}' +
    // quadros do tamanho do número (valor em reais nunca é cortado); se não couber, passa para a linha de baixo
    '.prop-card .prop-stats{display:flex!important;flex-wrap:wrap;gap:6px!important;margin-bottom:10px!important}' +
    '.prop-card .prop-stats>*{padding:6px 8px!important;flex:1 1 auto!important}' +
    '.prop-card .prop-stats p{font-size:11px!important;line-height:1.35!important;margin:0!important;white-space:nowrap}' +
    '.prop-card .prop-stats p+p{font-size:14px!important}' +
    f + ' .prop-stats>:nth-child(-n+2){display:none}' +
    f + ' .prop-pratos{display:none}' +
    '.prop-card .prop-acoes{padding-top:10px!important;gap:5px!important;justify-content:flex-start!important}' +
    '.prop-card .prop-acoes>div{display:contents}' +
    '.prop-card .prop-acoes .relative{display:flex}' +
    '.prop-card .prop-acoes>div>button{min-height:42px!important;padding:8px 4px!important;font-size:13px!important;flex:1 1 auto;white-space:nowrap;margin:0!important}' +
    '.prop-card .prop-acoes .pa-mais{min-height:42px!important;min-width:40px;padding:8px 0!important;font-size:16px!important;margin:0!important}' +
    '.prop-card .prop-menu{flex-wrap:wrap;margin-top:6px!important;padding-top:8px!important}' +
    '.prop-card .prop-menu button{min-height:42px!important;padding:8px 10px!important;font-size:13px!important;white-space:nowrap}' +
    some('[data-st="draft"]', '.pa-wa,.pa-link,.pa-contrato,.pa-pix,.pa-detalhes') +
    some('[data-st="sent"]', '.pa-wa,.pa-link,.pa-contrato,.pa-pix,.pa-editar,.pa-detalhes') +
    some('[data-st="accepted"]', '.pa-agenda,.pa-ver,.pa-wa,.pa-link,.pa-editar,.pa-detalhes') +
    some(':not([data-st="draft"]):not([data-st="sent"]):not([data-st="accepted"])', '.pa-wa,.pa-link,.pa-contrato,.pa-pix,.pa-editar,.pa-detalhes') +
    // aprovada tem quatro botões (Checklist, Contrato, PIX e ⋮): letra um pouco menor para caberem numa linha
    f + '[data-st="accepted"] .prop-acoes>div>button{font-size:12px!important;padding:8px 2px!important}' +
    '}' +
    // tela estreita (iPhone SE, Android de 360): na aprovada o PIX do sinal vai para o ⋮
    '@media (max-width:380px){.prop-card .prop-acoes>div>button{font-size:12px!important;padding:8px 3px!important}' + f + '[data-st="accepted"] .pa-pix{display:none!important}}';
  document.head.appendChild(st);
})();
(function() {
const __brlPL = v => 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/**
 * ===================================================================
 * PROPOSAL LIST - Listagem de Propostas
 * ===================================================================
 * Componente para listar, filtrar e gerenciar propostas
 * Versão: 1.0.1 - Bug fix: previewProposalId passado como prop
 */

/**
 * Componente ProposalList
 * Lista todas as propostas com filtros e ações
 *
 * @param {Object} props
 * @param {string} props.eventId - ID do evento (opcional, filtra por evento)
 * @param {Function} props.onEdit - Callback ao editar proposta
 * @param {Function} props.onSelect - Callback ao selecionar proposta
 */
function ProposalList({
  eventId = null,
  onEdit,
  onSelect
}) {
  const [proposals, setProposals] = React.useState([]);
  const [filteredProposals, setFilteredProposals] = React.useState([]);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [sortBy, setSortBy] = React.useState('date'); // date, value, name
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(null);
  const [stats, setStats] = React.useState(null);
  const [previewProposalId, setPreviewProposalId] = React.useState(null);
  const [selectedProposals, setSelectedProposals] = React.useState([]);
  const [showDeleteSelectedConfirm, setShowDeleteSelectedConfirm] = React.useState(false);
  const [showDeleted, setShowDeleted] = React.useState(false); // ✅ Mostrar propostas deletadas
  // 🔗 nov/2026: quem abriu o link rastreado (Premium)
  const [linksInfo, setLinksInfo] = React.useState(() => (window.PropostaLinks && window.PropostaLinks._cache) || {});
  React.useEffect(() => {
    if (!window.PropostaLinks || (window.ConfigHelper && typeof window.ConfigHelper.hasFeatureAccess === 'function' && !window.ConfigHelper.hasFeatureAccess('proposalLink'))) return;
    // perfil que não vê valores (Cozinha): o link da proposta fica fechado para ele no servidor; nem pergunta
    if (window.Equipe && window.Equipe.semValores && window.Equipe.semValores()) return;
    let vivo = true;
    const ler = force => window.PropostaLinks.resumo(force).then(r => { if (vivo) setLinksInfo(r || {}); });
    ler(false);
    const f = () => ler(true);
    window.addEventListener('propostas-links-changed', f);
    const t = setInterval(f, 120000);
    return () => { vivo = false; window.removeEventListener('propostas-links-changed', f); clearInterval(t); };
  }, []);

  // Aguardar backend estar pronto antes de carregar
  React.useEffect(() => {
    console.log('🎯 [ProposalList] Componente montado - aguardando Phase 2...');

    // Listener para carregar quando Phase 2 completar
    const handlePhase2Complete = () => {
      console.log('✅ [ProposalList] Phase 2 completa - carregando propostas...');
      loadProposals();
    };

    // SEMPRE registrar o listener para Phase 2
    window.addEventListener('backend-phase2-complete', handlePhase2Complete);

    // Se Phase 2 já completou (dados em cache), carregar imediatamente também
    if (window.PrecificacaoAPI?.proposalManager?.proposals?.length > 0) {
      console.log('⚡ [ProposalList] Dados já em cache - carregando imediatamente');
      loadProposals();
    }
    return () => window.removeEventListener('backend-phase2-complete', handlePhase2Complete);
  }, [eventId]);

  // Listener para recarregar quando proposta for salva
  React.useEffect(() => {
    const handleProposalSaved = () => {
      // ⚡ Performance: Log removido (executava em CADA salvamento de proposta)
      loadProposals();
    };
    window.addEventListener('proposalSaved', handleProposalSaved);
    return () => {
      window.removeEventListener('proposalSaved', handleProposalSaved);
    };
  }, [eventId]);

  // Recarregar quando mudar filtro de deletadas
  React.useEffect(() => {
    loadProposals();
  }, [showDeleted]);

  // Aplicar filtros
  React.useEffect(() => {
    applyFilters();
  }, [proposals, searchTerm, statusFilter, sortBy, showDeleted]);
  const loadProposals = async () => {
    try {
      console.log('🔄 [ProposalList.loadProposals] Iniciando carregamento...');

      // USAR APENAS BACKEND (PostgreSQL) - NÃO usar localStorage
      const proposalManager = window.PrecificacaoAPI?.proposalManager;
      if (!proposalManager) {
        console.error('❌ [loadProposals] Backend não está pronto. Aguarde a inicialização.');
        setProposals([]);
        return;
      }
      console.log('✅ [ProposalList.loadProposals] proposalManager encontrado');
      let allProposals;

      // Se estiver mostrando deletadas, chamar API diretamente
      if (showDeleted) {
        console.log('🗑️ [ProposalList.loadProposals] Carregando propostas DELETADAS...');
        const API_URL = window.APP_CONFIG?.backend?.baseURL || 'https://precificacao-api-production.up.railway.app';
        const token = localStorage.getItem('accessToken');
        const apiCli = window.PrecificacaoAPI && window.PrecificacaoAPI.api;
        // authFetch renova o login vencido
        const response = apiCli && typeof apiCli.authFetch === 'function'
          ? await apiCli.authFetch(`${API_URL}/api/proposals?onlyDeleted=true`, { headers: { 'Content-Type': 'application/json' } })
          : await fetch(`${API_URL}/api/proposals?onlyDeleted=true`, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
        const data = await response.json();
        allProposals = data.success ? data.data : [];
      } else if (eventId) {
        console.log(`🔍 [ProposalList.loadProposals] Filtrando por eventId: ${eventId}`);
        allProposals = await proposalManager.getByFilter(p => p.eventId === eventId);
      } else {
        console.log('📋 [ProposalList.loadProposals] Carregando propostas ativas...');
        allProposals = await proposalManager.getAll(true); // USA CACHE para performance
      }
      console.log(`📦 [ProposalList.loadProposals] Propostas carregadas: ${allProposals?.length || 0}`);

      // 🔍 DEBUG: Inspecionar dados da primeira proposta
      if (allProposals && allProposals.length > 0) {
        console.log('🔍 [DEBUG] Primeira proposta COMPLETA:', allProposals[0]);
        console.log('🔍 [DEBUG] Campos importantes:', {
          id: allProposals[0].id,
          title: allProposals[0].title,
          proposalName: allProposals[0].proposalName,
          proposalNumber: allProposals[0].proposalNumber,
          finalTotal: allProposals[0].finalTotal,
          subtotal: allProposals[0].subtotal,
          dishes: allProposals[0].dishes?.length || 0,
          status: allProposals[0].status
        });
      }
      setProposals(allProposals || []);

      // Usar getDetailedStatistics() que inclui byStatus, totalRevenue, avgTicket
      const statistics = await proposalManager.getDetailedStatistics();
      console.log('📊 [ProposalList.loadProposals] Estatísticas carregadas:', statistics);
      setStats(statistics);
    } catch (error) {
      console.error('❌ [ProposalList.loadProposals] Erro ao carregar propostas:', error);
    }
  };
  const applyFilters = () => {
    let filtered = [...proposals];

    // Filtro de deletadas
    if (showDeleted) {
      // Mostrar APENAS deletadas
      filtered = filtered.filter(p => p.status === 'deleted');
    } else {
      // Esconder deletadas
      filtered = filtered.filter(p => p.status !== 'deleted');
    }

    // Filtro de busca
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(proposal => proposal.proposalNumber?.toLowerCase().includes(term) || proposal.proposalName?.toLowerCase().includes(term) || proposal.proposalType?.toLowerCase().includes(term));
    }

    // Filtro de status (somente se não estiver mostrando deletadas)
    if (statusFilter !== 'all' && !showDeleted) {
      filtered = filtered.filter(p => p.status === statusFilter);
    }

    // Ordenação
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.proposalName.localeCompare(b.proposalName);
        case 'value':
          return (b.finalTotal || 0) - (a.finalTotal || 0);
        case 'date':
          return new Date(b.createdAt) - new Date(a.createdAt);
        default:
          return 0;
      }
    });
    setFilteredProposals(filtered);
  };
  const handleUpdateStatus = async (proposalId, newStatus) => {
    try {
      console.log(`🔄 [ProposalList] Atualizando status da proposta ${proposalId} para "${newStatus}"`);
      const proposalManager = window.PrecificacaoAPI?.proposalManager;
      if (!proposalManager) {
        console.error('❌ Backend não disponível');
        alert('❌ Erro: Backend não disponível');
        return;
      }
      const propostaAntes = proposals.find(p => p.id === proposalId) || null;
      const result = await proposalManager.updateStatus(proposalId, newStatus);
      console.log('📦 [ProposalList] Resultado do updateStatus:', result);
      if (result.success) {
        console.log('✅ [ProposalList] Status atualizado com sucesso, recarregando lista...');

        // ✅ LIMPAR CACHE antes de recarregar para ver mudanças visuais
        if (proposalManager.clearCache) {
          proposalManager.clearCache();
          console.log('🗑️ [ProposalList] Cache limpo');
        }
        await loadProposals();

        // Feedback visual
        const statusLabels = {
          draft: 'Rascunho',
          sent: 'Enviada',
          accepted: 'Aprovada',
          rejected: 'Rejeitada'
        };

        // 📅 Aprovada: oferece salvar o evento no Calendário do iPhone ou no Google Agenda
        if (newStatus === 'accepted' && window.Agenda && window.Agenda.aoAprovar(propostaAntes || { id: proposalId })) {
          // a janela da agenda já avisa que a proposta foi aprovada
        } else if (newStatus === 'sent') {
          (window.avisarSucesso || alert)(`✅ Proposta marcada como "Enviada"!\n\n📱 Em breve você poderá enviar propostas diretamente pelo WhatsApp.`);
        } else {
          (window.avisarSucesso || alert)(`✅ Proposta marcada como "${statusLabels[newStatus] || newStatus}"!`);
        }
      } else {
        console.error('❌ [ProposalList] Erro ao atualizar status:', result.message);
        alert(`❌ Erro ao atualizar status: ${result.message || 'Erro desconhecido'}`);
      }
    } catch (error) {
      console.error('❌ [ProposalList] Erro ao atualizar status:', error);
      alert(`❌ Erro ao atualizar status: ${error.message || 'Erro desconhecido'}`);
    }
  };
  const handleDuplicate = async proposalId => {
    try {
      const proposalManager = window.PrecificacaoAPI?.proposalManager;
      if (!proposalManager) {
        console.error('❌ Backend não disponível');
        return;
      }
      const result = await proposalManager.duplicateProposal(proposalId);
      if (result.success) {
        await loadProposals();
      } else {
        alert('❌ Não foi possível duplicar: ' + (result.message || 'tente de novo.'));
      }
    } catch (error) {
      console.error('Erro ao duplicar:', error);
      // antes a falha ficava só no console e a pessoa não sabia se a cópia tinha sido criada
      alert('❌ Não foi possível duplicar: ' + (error && error.message || 'tente de novo.'));
    }
  };
  const handleDelete = async proposalId => {
    try {
      const proposalManager = window.PrecificacaoAPI?.proposalManager;
      if (!proposalManager) {
        console.error('❌ Backend não disponível');
        return;
      }
      // Hard delete (exclusão permanente)
      const result = await proposalManager.deleteProposal(proposalId);
      if (result.success) {
        // ⚡ Performance: Log removido (executava em CADA exclusão)

        // Invalidar cache antes de recarregar
        proposalManager.clearCache();
        // ⚡ Performance: Log removido (executava em CADA exclusão)

        await loadProposals();
        setShowDeleteConfirm(null);
        setSelectedProposals([]);
      } else {
        console.error('❌ Erro ao excluir proposta:', result.message);
        alert(`❌ ${result.message || 'Erro ao excluir proposta'}`);
      }
    } catch (error) {
      console.error('Erro ao deletar:', error);
      alert('❌ Erro ao excluir proposta');
    }
  };
  const handleSelectProposal = proposalId => {
    setSelectedProposals(prev => {
      if (prev.includes(proposalId)) {
        return prev.filter(id => id !== proposalId);
      } else {
        return [...prev, proposalId];
      }
    });
  };
  const handleSelectAll = () => {
    if (selectedProposals.length === filteredProposals.length) {
      setSelectedProposals([]);
    } else {
      setSelectedProposals(filteredProposals.map(p => p.id));
    }
  };
  const handleDeleteSelected = async () => {
    try {
      const proposalManager = window.PrecificacaoAPI?.proposalManager;
      if (!proposalManager) {
        console.error('❌ Backend não disponível');
        return;
      }
      let successCount = 0;
      let failCount = 0;
      for (const proposalId of selectedProposals) {
        // Hard delete (exclusão permanente). Um erro (rede/servidor) não interrompe as demais
        let result;
        try {
          result = await proposalManager.deleteProposal(proposalId);
        } catch (e) {
          result = { success: false, message: e && e.message };
        }
        if (result && result.success) {
          successCount++;
          // ⚡ Performance: Log removido (executava para CADA proposta excluída)
        } else {
          failCount++;
          console.error('❌ Falha ao excluir:', proposalId, result.message);
        }
      }

      // ⚡ Performance: Log removido (executava após exclusão em lote)

      // Invalidar cache antes de recarregar
      proposalManager.clearCache();
      // ⚡ Performance: Log removido (executava após exclusão em lote)

      if (failCount > 0) {
        console.error(`❌ ${failCount} proposta(s) falharam`);
        alert(`⚠️ ${successCount} proposta(s) excluída(s), ${failCount} falharam`);
      } else {
        (window.avisarSucesso || alert)(`✅ ${successCount} proposta(s) excluída(s) com sucesso!`);
      }
      await loadProposals();
      setSelectedProposals([]);
      setShowDeleteSelectedConfirm(false);
    } catch (error) {
      console.error('Erro ao deletar propostas selecionadas:', error);
      alert('❌ Erro ao excluir propostas');
    }
  };

  // Status disponíveis
  const statuses = [{
    value: 'all',
    label: 'Todos',
    icon: '📋',
    color: 'gray'
  }, {
    value: 'draft',
    label: 'Rascunho',
    icon: '📝',
    color: 'yellow'
  }, {
    value: 'sent',
    label: 'Enviadas',
    icon: '📤',
    color: 'blue'
  }, {
    value: 'accepted',
    label: 'Aprovadas',
    icon: '✅',
    color: 'green'
  }, {
    value: 'rejected',
    label: 'Rejeitadas',
    icon: '❌',
    color: 'red'
  }];
  const getStatusBadge = status => {
    const statusConfig = {
      draft: {
        label: 'Rascunho',
        color: 'bg-yellow-100 text-yellow-800',
        icon: '📝'
      },
      sent: {
        label: 'Enviada',
        color: 'bg-blue-100 text-blue-800',
        icon: '📤'
      },
      accepted: {
        label: 'Aprovada',
        color: 'bg-green-100 text-green-800',
        icon: '✅'
      },
      rejected: {
        label: 'Rejeitada',
        color: 'bg-red-100 text-red-800',
        icon: '❌'
      }
    };
    return statusConfig[status] || statusConfig.draft;
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "proposal-list"
  }, stats && !eventId && /*#__PURE__*/React.createElement("div", {
    className: "bg-gradient-to-r from-purple-500 to-blue-600 text-white rounded-lg p-6 mb-6 shadow-lg"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "text-2xl font-bold mb-4"
  }, "\uD83D\uDCCB Minhas Propostas"), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 md:grid-cols-4 gap-4 stats-mob"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "text-blue-100 text-sm"
  }, "Total de Propostas"), /*#__PURE__*/React.createElement("p", {
    className: "text-3xl font-bold"
  }, stats.total)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "text-blue-100 text-sm"
  }, "Aprovadas"), /*#__PURE__*/React.createElement("p", {
    className: "text-3xl font-bold"
  }, "\u2705 ", stats.byStatus?.accepted || 0)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "text-blue-100 text-sm"
  }, "Receita Total"), /*#__PURE__*/React.createElement("p", {
    className: "text-3xl font-bold"
  }, __brlPL(stats.totalRevenue))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "text-blue-100 text-sm"
  }, "Ticket M\xE9dio"), /*#__PURE__*/React.createElement("p", {
    className: "text-3xl font-bold"
  }, __brlPL(stats.avgTicket))))), /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-lg shadow p-4 mb-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-center justify-between mb-4 gap-3 proposal-search-toolbar"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex-1 max-w-md min-w-0 proposal-search-container"
  }, /*#__PURE__*/React.createElement("input", {
    type: "text",
    value: searchTerm,
    onChange: e => setSearchTerm(e.target.value),
    placeholder: "\uD83D\uDD0D Buscar propostas...",
    className: "w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
  })), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-3 flex-wrap"
  }, selectedProposals.length > 0 && /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowDeleteSelectedConfirm(true),
    className: "px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-bold shadow-md flex items-center gap-2"
  }, "\uD83D\uDDD1\uFE0F Excluir Selecionadas (", selectedProposals.length, ")"), onEdit && /*#__PURE__*/React.createElement("button", {
    onClick: () => onEdit(null),
    className: "px-6 py-2 bg-gradient-to-r from-orange-600 to-red-600 text-white rounded-lg hover:from-orange-700 hover:to-red-700 transition-colors font-bold shadow-md"
  }, "\u2795 Nova Proposta"), onEdit && window.QuoteAgent && window.QuoteAgent.disponivel() && /*#__PURE__*/React.createElement("button", {
    // 🤖 Agente de orçamento (créditos à parte; Premium e Vitalício)
    onClick: () => window.QuoteAgent.abrir(),
    "data-testid": "abrir-agente",
    title: "Descreva o pedido e o agente monta a proposta com os seus pratos",
    className: "px-6 py-2 bg-white text-orange-700 border-2 border-orange-500 rounded-lg hover:bg-orange-50 transition-colors font-bold shadow-md"
  }, "\uD83E\uDD16 Or\xE7amento com IA"), /*#__PURE__*/React.createElement("select", {
    value: sortBy,
    onChange: e => setSortBy(e.target.value),
    className: "px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
  }, /*#__PURE__*/React.createElement("option", {
    value: "date"
  }, "\uD83D\uDCC5 Data"), /*#__PURE__*/React.createElement("option", {
    value: "value"
  }, "\uD83D\uDCB0 Valor"), /*#__PURE__*/React.createElement("option", {
    value: "name"
  }, "\uD83D\uDCDD Nome")), /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowDeleted(!showDeleted),
    className: `px-4 py-2 rounded-lg font-medium transition-colors shadow-md ${showDeleted ? 'bg-gray-600 text-white hover:bg-gray-700' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`
  }, showDeleted ? '🔙 Voltar' : '🗑️ Deletadas'))), filteredProposals.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "mb-4 pb-4 border-b border-gray-200"
  }, /*#__PURE__*/React.createElement("label", {
    className: "flex items-center gap-2 cursor-pointer hover:bg-gray-50 px-2 py-1 rounded"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: selectedProposals.length === filteredProposals.length && filteredProposals.length > 0,
    onChange: handleSelectAll,
    className: "w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
  }), /*#__PURE__*/React.createElement("span", {
    className: "text-sm font-medium text-gray-700"
  }, "Selecionar todas (", filteredProposals.length, ")"))), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-center gap-2"
  }, statuses.map(status => /*#__PURE__*/React.createElement("button", {
    key: status.value,
    onClick: () => setStatusFilter(status.value),
    className: `px-3 py-1 rounded-full text-sm font-medium transition-colors ${statusFilter === status.value ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`
  }, status.icon, " ", status.label)))), filteredProposals.length > 0 ? /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, filteredProposals.map(proposal => /*#__PURE__*/React.createElement(ProposalCard, {
    key: proposal.id,
    proposal: proposal,
    linkInfo: linksInfo[proposal.id],
    onEdit: onEdit,
    onSelect: onSelect,
    onUpdateStatus: handleUpdateStatus,
    onDuplicate: handleDuplicate,
    onDelete: () => setShowDeleteConfirm(proposal.id),
    onPreview: () => {
      console.log('🔍 [ProposalList] Visualizar proposta clicado:', proposal.id);
      console.log('🔍 [ProposalList] window.ProposalPreview disponível?', !!window.ProposalPreview);
      setPreviewProposalId(proposal.id);
    },
    getStatusBadge: getStatusBadge,
    isSelected: selectedProposals.includes(proposal.id),
    onSelectToggle: () => handleSelectProposal(proposal.id)
  }))) : /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-lg shadow p-12 text-center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-6xl mb-4"
  }, "\uD83D\uDCCB"), /*#__PURE__*/React.createElement("h3", {
    className: "text-xl font-semibold text-gray-700 mb-2"
  }, searchTerm || statusFilter !== 'all' ? 'Nenhuma proposta encontrada' : 'Nenhuma proposta cadastrada'), /*#__PURE__*/React.createElement("p", {
    className: "text-gray-500 mb-6"
  }, searchTerm || statusFilter !== 'all' ? 'Tente ajustar os filtros de busca' : 'Comece criando sua primeira proposta')), showDeleteConfirm && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-xl shadow-2xl max-w-md w-full p-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-center mb-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-6xl mb-4"
  }, "\u26A0\uFE0F"), /*#__PURE__*/React.createElement("h3", {
    className: "text-xl font-bold text-gray-800 mb-2"
  }, "Excluir Proposta?"), /*#__PURE__*/React.createElement("p", {
    className: "text-gray-600"
  }, "Esta a\xE7\xE3o n\xE3o pode ser desfeita. A proposta ser\xE1 removida permanentemente.")), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-end space-x-3"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowDeleteConfirm(null),
    className: "px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
  }, "Cancelar"), /*#__PURE__*/React.createElement("button", {
    onClick: () => handleDelete(showDeleteConfirm),
    className: "px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
  }, "Excluir")))), showDeleteSelectedConfirm && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-xl shadow-2xl max-w-md w-full p-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-center mb-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-6xl mb-4"
  }, "\u26A0\uFE0F"), /*#__PURE__*/React.createElement("h3", {
    className: "text-xl font-bold text-gray-800 mb-2"
  }, "Excluir ", selectedProposals.length, " Proposta(s)?"), /*#__PURE__*/React.createElement("p", {
    className: "text-gray-600"
  }, "Esta a\xE7\xE3o n\xE3o pode ser desfeita. As propostas selecionadas ser\xE3o removidas permanentemente.")), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-end space-x-3"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowDeleteSelectedConfirm(false),
    className: "px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
  }, "Cancelar"), /*#__PURE__*/React.createElement("button", {
    onClick: handleDeleteSelected,
    className: "px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
  }, "Excluir Todas")))), window.ProposalPreview && /*#__PURE__*/React.createElement(window.ProposalPreview, {
    proposalId: previewProposalId,
    isOpen: previewProposalId !== null,
    onClose: () => setPreviewProposalId(null),
    onDelete: async deletedProposalId => {
      // ⚡ Performance: Logs removidos (executavam em CADA exclusão)
      await loadProposals(); // Recarrega a lista após exclusão
    }
  }));
}

/**
 * Componente ProposalCard
 * Card individual de proposta
 */
function ProposalCard({
  proposal,
  linkInfo,
  onEdit,
  onSelect,
  onUpdateStatus,
  onDuplicate,
  onDelete,
  onPreview,
  getStatusBadge,
  isSelected,
  onSelectToggle
}) {
  const [showMenu, setShowMenu] = React.useState(false);
  // Evento cancelado depois de fechado (utils/cancelar-evento.js): selo próprio, não é "Rejeitada"
  const eventoCancelado = !!(window.CancelarEvento && window.CancelarEvento.cancelada(proposal));
  const podeCancelar = !!(window.CancelarEvento && window.CancelarEvento.fechada(proposal));
  const statusBadge = eventoCancelado ? { label: 'Cancelado', color: 'bg-gray-200 text-gray-800', icon: '🚫' } : getStatusBadge(proposal.status);

  // Tipos de proposta
  const typeConfig = {
    basic: {
      label: 'Básica',
      color: 'bg-gray-100 text-gray-700',
      icon: '📝'
    },
    standard: {
      label: 'Standard',
      color: 'bg-blue-100 text-blue-700',
      icon: '⭐'
    },
    premium: {
      label: 'Premium',
      color: 'bg-purple-100 text-purple-700',
      icon: '👑'
    }
  };
  const typeBadge = typeConfig[proposal.proposalType] || typeConfig.standard;
  return /*#__PURE__*/React.createElement("div", {
    className: `bg-white rounded-lg shadow hover:shadow-xl transition-all ${isSelected ? 'ring-4 ring-blue-500' : ''}`
  }, /*#__PURE__*/React.createElement("div", {
    className: "p-6 min-h-[320px] prop-card" + (showMenu ? " acoes-abertas" : ""),
    "data-st": proposal.status || ""
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-start justify-between mb-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-3 flex-1"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: isSelected,
    onChange: onSelectToggle,
    className: "w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer",
    onClick: e => e.stopPropagation()
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex-1"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-center gap-3 mb-2 prop-titulo"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "text-xl font-bold text-gray-800"
  }, proposal.proposalName), /*#__PURE__*/React.createElement("span", {
    className: `px-3 py-1 rounded-full text-xs font-bold ${statusBadge.color}`
  }, statusBadge.icon, " ", statusBadge.label), /*#__PURE__*/React.createElement("span", {
    className: `px-3 py-1 rounded-full text-xs font-bold ${typeBadge.color}`
  }, typeBadge.icon, " ", typeBadge.label)), /*#__PURE__*/React.createElement("p", {
    className: "text-sm text-gray-600"
  }, proposal.proposalNumber ? "\uD83D\uDCCB " + proposal.proposalNumber + " \u2022 " : "", proposal.guests ? "\uD83D\uDC65 " + proposal.guests + " convidados \u2022 " : "", proposal.eventDate ? "\uD83C\uDF89 evento " + window.formatDate(proposal.eventDate) + " \u2022 " : "", "\uD83D\uDCC5 criada " + window.formatDate(proposal.createdAt)), linkInfo && window.PropostaLinks && /*#__PURE__*/React.createElement("p", {
    // 🔗 link rastreado: quantas vezes o cliente abriu
    role: "button",
    onClick: () => window.openPropostaLink && window.openPropostaLink({ proposal }),
    className: `inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-semibold cursor-pointer ${linkInfo.views ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`
  }, window.PropostaLinks.texto(linkInfo))))), /*#__PURE__*/React.createElement("div", {
    // ✅ Grade que quebra em linhas: no celular os 5 quadros (Pratos, Custo, Margem, Valor Final, Por Pessoa) saíam da tela
    className: "grid gap-2 mb-4 prop-stats",
    style: { gridTemplateColumns: 'repeat(auto-fit, minmax(95px, 1fr))' }
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-gray-50 rounded-lg p-2 flex-1"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-gray-600 mb-1"
  }, "Pratos"), /*#__PURE__*/React.createElement("p", {
    className: "text-base font-bold text-gray-800"
  }, "\uD83C\uDF7D\uFE0F ", proposal.dishes?.length || 0)), /*#__PURE__*/React.createElement("div", {
    className: "bg-blue-50 rounded-lg p-2 flex-1"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-blue-600 mb-1"
  }, "Custo Total"), /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-bold text-blue-800"
  }, __brlPL(proposal.totalCost))), /*#__PURE__*/React.createElement("div", {
    className: "bg-green-50 rounded-lg p-2 flex-1"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-green-600 mb-1"
  }, proposal.profitPct != null ? "Lucro est." : "Margem"), /*#__PURE__*/React.createElement("p", {
    className: "text-base font-bold text-green-800"
  }, proposal.profitPct != null ? Math.round(Number(proposal.profitPct) || 0) : (proposal.markupPercent || 0), "%")), /*#__PURE__*/React.createElement("div", {
    className: "bg-purple-50 rounded-lg p-2 flex-1"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-purple-600 mb-1"
  }, "Valor Final"), /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-bold text-purple-800"
  }, __brlPL(proposal.finalTotal))), /*#__PURE__*/React.createElement("div", {
    className: "bg-orange-50 rounded-lg p-2 flex-1"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-orange-600 mb-1"
  }, "Por Pessoa"), /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-bold text-orange-800"
  }, __brlPL(proposal.guests > 0 ? proposal.finalTotal / proposal.guests : 0)))), proposal.dishes && proposal.dishes.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "mb-4 prop-pratos"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-medium text-gray-700 mb-2"
  }, "Pratos inclusos:"), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2"
  }, proposal.dishes.slice(0, 5).map((dish, index) => /*#__PURE__*/React.createElement("span", {
    key: index,
    className: "px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs"
  }, dish.dishName, (dish.quantity || dish.portionsPerPerson) ? " (" + (dish.quantity || dish.portionsPerPerson) + "x)" : "")), proposal.dishes.length > 5 && /*#__PURE__*/React.createElement("span", {
    className: "px-2 py-1 bg-gray-200 text-gray-600 rounded text-xs font-medium"
  }, "+", proposal.dishes.length - 5, " mais"))), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-center justify-between gap-2 pt-4 border-t prop-acoes"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-center gap-2"
  }, proposal.status === 'draft' && /*#__PURE__*/React.createElement("button", {
    onClick: () => onUpdateStatus(proposal.id, 'sent'),
    className: "px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
  }, "\uD83D\uDCE4 Enviar"), proposal.status === 'sent' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
    onClick: () => onUpdateStatus(proposal.id, 'accepted'),
    className: "px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
  }, "\u2705 Aprovar"), /*#__PURE__*/React.createElement("button", {
    onClick: () => onUpdateStatus(proposal.id, 'rejected'),
    className: "px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm"
  }, "\u274C Rejeitar")), proposal.status === 'accepted' && window.Agenda && /*#__PURE__*/React.createElement("button", {
    // 📅 Salvar o evento fechado no Calendário do iPhone ou no Google Agenda
    onClick: () => window.Agenda.abrir({ proposal }),
    title: "Salvar na agenda (Calendário do iPhone ou Google Agenda)",
    "data-testid": "agenda-proposta",
    className: "px-3 py-1 bg-white text-green-700 border border-green-300 rounded-lg hover:bg-green-50 text-sm font-medium pa-agenda"
  }, "\uD83D\uDCC5 Agenda"), proposal.status === 'accepted' && window.Checklist && /*#__PURE__*/React.createElement("button", {
    // 📋 Checklist do evento (nov/2026): o que separar, carregar e conferir na volta
    onClick: () => window.Checklist.abrir({ proposal }),
    title: "Checklist do evento: o que separar, carregar e conferir na volta",
    "data-testid": "checklist-proposta",
    className: "px-3 py-1 bg-white text-indigo-700 border border-indigo-300 rounded-lg hover:bg-indigo-50 text-sm font-medium pa-checklist"
  }, "\uD83D\uDCCB Checklist")), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-center gap-2"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onPreview,
    className: "px-4 py-2 bg-gradient-to-r from-orange-600 to-red-600 text-white rounded-lg hover:from-orange-700 hover:to-red-700 text-sm font-medium pa-ver"
  }, "\uD83D\uDC41\uFE0F Visualizar"), window.CRM && window.CRM.openMessage && /*#__PURE__*/React.createElement("button", {
    onClick: () => window.CRM.openMessage({ proposal }),
    title: "Mensagem pronta no WhatsApp",
    className: "px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm pa-wa"
  }, "\uD83D\uDCAC WhatsApp"), window.openPropostaLink && /*#__PURE__*/React.createElement("button", {
    onClick: () => window.openPropostaLink({ proposal }),
    title: "Link da proposta: avisa quando o cliente abrir",
    className: "px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm pa-link"
  }, "\uD83D\uDD17 Link"), window.openContrato && /*#__PURE__*/React.createElement("button", {
    onClick: () => window.openContrato({ proposal }),
    title: "Contrato para o cliente assinar pelo celular",
    className: "px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm pa-contrato"
  }, "\uD83D\uDCDD Contrato"), window.PixSinal && window.PixSinal.abrir && /*#__PURE__*/React.createElement("button", {
    onClick: () => window.PixSinal.abrir({ proposal }),
    title: "QR e copia e cola do sinal, com a sua chave PIX",
    "data-testid": "abrir-pix-sinal",
    className: "px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm pa-pix"
  }, "\uD83D\uDCA0 PIX do sinal"), onSelect && /*#__PURE__*/React.createElement("button", {
    onClick: () => onSelect(proposal),
    className: "px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 text-sm pa-detalhes"
  }, "Ver Detalhes"), /*#__PURE__*/React.createElement("button", {
    onClick: () => onEdit(proposal),
    className: "px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm pa-editar"
  }, "\u270F\uFE0F Editar"), /*#__PURE__*/React.createElement("div", {
    className: "relative"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowMenu(!showMenu),
    className: "px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 pa-mais",
    "aria-label": showMenu ? "Menos ações" : "Mais ações",
    "aria-expanded": showMenu ? "true" : "false"
  }, showMenu ? "\u2715" : "\u22EE"))), showMenu && /*#__PURE__*/React.createElement("div", {
    // ✅ FIX: opções do "⋮" agora abrem numa linha própria, abaixo dos botões
    // (dentro do fluxo da página), em vez de um menu flutuante (absolute) que
    // ficava por cima dos botões/conteúdo no iPhone e não fechava ao tocar fora.
    className: "w-full flex gap-2 mt-3 pt-3 border-t border-gray-100 prop-menu"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      onDuplicate(proposal.id);
      setShowMenu(false);
    },
    className: "flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm font-medium"
  }, "\uD83D\uDCCB Duplicar"), eventoCancelado && window.CancelarEvento.reativar && /*#__PURE__*/React.createElement("button", {
    // ♻️ Evento cancelado volta para Aprovada com um toque (antes só dava duplicando ou arrastando no Funil)
    onClick: () => {
      window.CancelarEvento.reativar({ proposal });
      setShowMenu(false);
    },
    title: "Desfaz o cancelamento: a proposta volta para Aprovada",
    "data-testid": "reativar-evento",
    className: "flex-1 px-4 py-2 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 text-sm font-medium"
  }, "\u267B\uFE0F Reativar evento"), podeCancelar && /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      window.CancelarEvento.abrir({ proposal });
      setShowMenu(false);
    },
    title: "Cancelar um evento já fechado: motivo e o que fazer com o que foi recebido",
    "data-testid": "abrir-cancelar-evento",
    className: "flex-1 px-4 py-2 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 text-sm font-medium"
  }, "\uD83D\uDEAB Cancelar evento"), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      onDelete();
      setShowMenu(false);
    },
    className: "flex-1 px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 text-sm font-medium"
  }, "\uD83D\uDDD1\uFE0F Excluir")))));
}

// export default ProposalList;

// Expor para window (browser global)
window.ProposalList = ProposalList;
})();
