(function() {
/**
 * App-Full.jsx
 * Aplicação completa com TODOS os 11 componentes integrados
 *
 * VERSÃO: Controlada por window.APP_CONFIG.version (fonte única de verdade)
 * Migração: 100% Completa
 */

// Usar React do window global
// React hooks usados via React.useState, React.useEffect, etc.
// PasswordManager e LicenseValidator são acessados diretamente via window para evitar conflito de nome
// (são classes globais carregadas via <script>)

// VERSÃO DA APLICAÇÃO - FONTE ÚNICA: window.APP_CONFIG.version (definido em config/app-config.js)
const APP_VERSION = window.APP_CONFIG?.version || '1.0.18';

// Inicializar PasswordManager (async)
if (window.PasswordManager) {
  window.window.PasswordManager.initialize(); // Não esperar - executa em background
}

/**
 * Botão da aba Propostas com controle de acesso
 * Exibe badge "STANDARD+" se usuário estiver em OFFLINE
 */
// Aviso pequeno do salvamento automático do evento (canto da tela)
function AvisoSalvamento({ st, temEvento, novoComDados, aba, onSalvar }) {
  const [visivel, setVisivel] = React.useState(false);
  const status = st && st.status;
  React.useEffect(() => {
    if (status === 'salvo') { setVisivel(true); const t = setTimeout(() => setVisivel(false), 3500); return () => clearTimeout(t); }
    setVisivel(status === 'salvando' || status === 'pendente' || status === 'erro');
  }, [status, st && st.em]);
  const abasEvento = ['events', 'ingredients', 'menu', 'items', 'support', 'dishes'];
  const mostrarNovo = novoComDados && abasEvento.includes(aba);
  if (!(temEvento && visivel) && !mostrarNovo) return null;
  const hora = st && st.em ? new Date(st.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
  let txt, cor = '#374151', fundo = '#fff', borda = '#e5e7eb', botao = null;
  if (!temEvento) { txt = '⚠️ Evento novo ainda não salvo. Salve uma vez para ativar o salvamento automático.'; cor = '#9a3412'; fundo = '#fff7ed'; borda = '#fed7aa'; botao = 'Salvar'; }
  else if (status === 'salvando') txt = '⏳ Salvando...';
  else if (status === 'pendente') txt = '✏️ Alterações não salvas · salvando em instantes';
  else if (status === 'erro') { txt = '⚠️ Não foi possível salvar automaticamente' + (st.msg ? ': ' + st.msg : '') + '.'; cor = '#b91c1c'; fundo = '#fef2f2'; borda = '#fecaca'; botao = 'Tentar de novo'; }
  else txt = '✓ ' + (st && st.auto ? 'Salvo automaticamente' : 'Evento salvo') + (hora ? ' às ' + hora : '');
  return /*#__PURE__*/React.createElement("div", {
    role: "status",
    "data-testid": "aviso-salvamento",
    className: "aviso-salvamento",
    style: { position: 'fixed', left: '50%', transform: 'translateX(-50%)', bottom: (typeof window !== 'undefined' && window.innerWidth < 1024) ? 'calc(118px + env(safe-area-inset-bottom))' : 20, zIndex: 45, maxWidth: 'calc(100vw - 24px)', display: 'flex', alignItems: 'center', gap: 10, padding: '8px 14px', borderRadius: 999, background: fundo, color: cor, border: '1px solid ' + borda, boxShadow: '0 6px 20px rgba(0,0,0,.12)', fontSize: 13, fontWeight: 600 }
  }, /*#__PURE__*/React.createElement("span", null, txt), botao && /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: onSalvar,
    style: { border: 0, borderRadius: 999, padding: '5px 12px', background: '#ea580c', color: '#fff', fontWeight: 700, fontSize: 12, cursor: 'pointer', whiteSpace: 'nowrap' }
  }, botao));
}

function ProposalTabButton({
  isActive,
  onClick
}) {
  const [showUpgradeModal, setShowUpgradeModal] = React.useState(false);
  const [currentPlan, setCurrentPlan] = React.useState('offline');
  const [hasAccess, setHasAccess] = React.useState(false);
  React.useEffect(() => {
    const ConfigHelper = window.ConfigHelper;
    if (ConfigHelper) {
      const plan = ConfigHelper.getCurrentPlan();
      const access = ConfigHelper.hasFeatureAccess('pdfExport');
      setCurrentPlan(plan);
      setHasAccess(access);
    }
  }, []);
  const handleClick = e => {
    if (!hasAccess) {
      e.preventDefault();
      e.stopPropagation();
      setShowUpgradeModal(true);
    } else {
      onClick();
    }
  };
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
    onClick: handleClick,
    "data-tab": "proposals",
    className: `flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium text-sm transition relative ${isActive ? 'bg-gradient-to-r from-orange-600 to-red-600 text-white shadow-md' : hasAccess ? 'text-gray-600 hover:bg-gray-100' : 'text-gray-400 hover:bg-gray-50 cursor-pointer'}`
  }, !hasAccess && /*#__PURE__*/React.createElement("svg", {
    className: "w-3.5 h-3.5",
    fill: "currentColor",
    viewBox: "0 0 20 20"
  }, /*#__PURE__*/React.createElement("path", {
    fillRule: "evenodd",
    d: "M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z",
    clipRule: "evenodd"
  })), "\uD83D\uDCC4 Propostas", !hasAccess && /*#__PURE__*/React.createElement("span", {
    className: "text-[9px] bg-blue-500 text-white px-1 py-0.5 rounded font-bold"
  }, "STD+")), showUpgradeModal && UpgradeModal && /*#__PURE__*/React.createElement(UpgradeModal, {
    isOpen: showUpgradeModal,
    onClose: () => setShowUpgradeModal(false),
    currentPlan: currentPlan,
    highlightPlan: "standard",
    reason: "Para criar e gerenciar Propostas Comerciais, voc\xEA precisa do plano STANDARD ou PREMIUM"
  }));
}

/**
 * Botão da aba WhatsApp com controle de acesso
 * Exibe badge "PREMIUM" se usuário não for Premium
 */
function WhatsAppTabButton({
  isActive,
  onClick
}) {
  const [showUpgradeModal, setShowUpgradeModal] = React.useState(false);
  // Plano conferido a cada desenho e no clique (a licença pode carregar depois do botão aparecer)
  const ConfigHelperNow = window.ConfigHelper;
  const currentPlan = ConfigHelperNow ? ConfigHelperNow.getCurrentPlan() : 'offline';
  const hasAccess = ConfigHelperNow ? ConfigHelperNow.hasFeatureAccess('whatsapp') : false;
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    // Revisa algumas vezes logo depois do login (a licença chega do servidor)
    const ids = [1000, 3000, 8000].map(ms => setTimeout(() => setTick(t => t + 1), ms));
    const upd = () => setTick(t => t + 1);
    window.addEventListener('backend-phase2-complete', upd);
    window.addEventListener('focus', upd);
    return () => { ids.forEach(clearTimeout); window.removeEventListener('backend-phase2-complete', upd); window.removeEventListener('focus', upd); };
  }, []);
  const handleClick = e => {
    if (window.ConfigHelper) { window.ConfigHelper._cachedPlan = null; window.ConfigHelper._cacheTime = null; }
    if (!(window.ConfigHelper && window.ConfigHelper.hasFeatureAccess('whatsapp'))) {
      e.preventDefault();
      e.stopPropagation();
      setShowUpgradeModal(true);
    } else {
      onClick();
    }
  };
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
    onClick: handleClick,
    "data-tab": "proposals",
    className: `flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium text-sm transition relative ${isActive ? 'bg-gradient-to-r from-green-600 to-green-700 text-white shadow-md' : hasAccess ? 'text-gray-600 hover:bg-gray-100' : 'text-gray-400 hover:bg-gray-50 cursor-pointer'}`
  }, !hasAccess && /*#__PURE__*/React.createElement("svg", {
    className: "w-3.5 h-3.5",
    fill: "currentColor",
    viewBox: "0 0 20 20"
  }, /*#__PURE__*/React.createElement("path", {
    fillRule: "evenodd",
    d: "M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z",
    clipRule: "evenodd"
  })), "📱 WhatsApp", !hasAccess && /*#__PURE__*/React.createElement("span", {
    className: "text-[9px] bg-gradient-to-r from-yellow-400 to-orange-500 text-white px-1 py-0.5 rounded font-bold"
  }, "PRM")), showUpgradeModal && UpgradeModal && /*#__PURE__*/React.createElement(UpgradeModal, {
    isOpen: showUpgradeModal,
    onClose: () => setShowUpgradeModal(false),
    currentPlan: currentPlan,
    highlightPlan: "premium",
    reason: "A integração com WhatsApp é exclusiva do plano PREMIUM"
  }));
}
window.AppFull = function AppFull() {
  // Referências aos componentes, hooks e funções do window global
  const {
    Icon,
    EventForm,
    CostsSummary,
    ItemsList,
    IngredientsDatabase,
    SupportList,
    TransportForm,
    LaborForm,
    SavedEventsList,
    LicenseActivation,
    PasswordLock,
    PasswordSetup,
    PasswordLogin,
    FeatureGate,
    UpgradeModal,
    LoadingScreen,
    useEventState,
    useCalculations,
    formatCurrency,
    formatDate,
    SavedEventsManager,
    savedEventsManager
  } = window;

  // ⚡ Performance: Log de render removido (executava em CADA render do componente principal)

  // ====================================
  // Estado Global
  // ====================================
  const state = useEventState();

  // 👥 Equipe (nov/2026): quem é da equipe não vê as abas que o perfil não usa
  const [equipeVer, setEquipeVer] = React.useState(0);
  React.useEffect(() => {
    const f = () => setEquipeVer(v => v + 1);
    window.addEventListener('equipe-changed', f);
    return () => window.removeEventListener('equipe-changed', f);
  }, []);
  React.useEffect(() => {
    if (window.Equipe && !window.Equipe.podeVer(state.activeTab)) state.setActiveTab(window.Equipe.primeiraAba());
  }, [state.activeTab, equipeVer]);

  // Hook de plano - atualiza quando plano muda (escuta evento 'plan-changed')
  const { isPremium } = window.usePlan ? window.usePlan() : { isPremium: true };

  // Painel lateral (empresa + resumo) encolhível no computador (out/2026). Em Vendas fica sempre encolhido
  // (não é evento); dá para abrir ali, mas volta a encolher ao trocar de aba.
  const [painelEncolhido, setPainelEncolhido] = React.useState(() => { try { return localStorage.getItem('ui_painel_encolhido') === '1'; } catch (e) { return false; } });
  const [painelAbertoNaVenda, setPainelAbertoNaVenda] = React.useState(false);
  // Celular (out/2026): o resumo do evento só aparece nas abas do evento e começa recolhido (antes ocupava a tela toda em cima)
  const ABAS_EVENTO = ['events', 'menu', 'items', 'support'];
  const abaDeEvento = ABAS_EVENTO.includes(state.activeTab);
  const [resumoMobAberto, setResumoMobAberto] = React.useState(() => { try { return localStorage.getItem('ui_resumo_mobile') === '1'; } catch (e) { return false; } });
  const alternarResumoMob = () => setResumoMobAberto(v => { const n = !v; try { localStorage.setItem('ui_resumo_mobile', n ? '1' : '0'); } catch (e) {} return n; });
  React.useEffect(() => { setPainelAbertoNaVenda(false); }, [state.activeTab]);
  const naVenda = state.activeTab === 'sales';
  const encolhido = naVenda ? !painelAbertoNaVenda : painelEncolhido;
  const alternarPainel = () => {
    if (naVenda) { setPainelAbertoNaVenda(v => !v); return; }
    const novo = !painelEncolhido; setPainelEncolhido(novo);
    try { localStorage.setItem('ui_painel_encolhido', novo ? '1' : '0'); } catch (e) {}
  };

  // Expor state para debug (window.eventState)
  React.useEffect(() => {
    window.eventState = state;
    // ⚡ Performance: Log removido (executava em cada mudança de state)
  }, [state]);

  // ====================================
  // Listener para evento menu-linked (quando usuário aplica cardápio salvo)
  // ====================================
  React.useEffect(() => {
    const handleMenuLinked = (e) => {
      const { id, name } = e.detail || {};
      console.log('📋 [App-Full] Cardápio vinculado:', { id, name });
      if (id) state.setLinkedMenuId(id);
      if (name) state.setLinkedMenuName(name);
    };

    window.addEventListener('menu-linked', handleMenuLinked);
    return () => window.removeEventListener('menu-linked', handleMenuLinked);
  }, [state]);

  // ====================================
  // Estados de Autenticação
  // ====================================
  const [passwordSet, setPasswordSet] = React.useState(false);
  // Troca de senha com código enviado por e-mail ("Esqueci minha senha")
  const [pwCodeMode, setPwCodeMode] = React.useState(false);
  // Após trocar de conta a página recarrega para limpar a memória; a senha já foi
  // verificada nesse mesmo instante, então não pedimos de novo (flag de uso único).
  const [authenticated, setAuthenticated] = React.useState(() => {
    try {
      if (sessionStorage.getItem('accountSwitchReload') === 'true') {
        sessionStorage.removeItem('accountSwitchReload');
        sessionStorage.setItem('authenticated', 'true');
        return true;
      }
    } catch (e) {}
    return false;
  });
  const [isLoadingAuth, setIsLoadingAuth] = React.useState(true); // Flag para prevenir flash

  // Estados de progresso de carregamento
  const [isLoadingData, setIsLoadingData] = React.useState(false);
  const [loadingProgress, setLoadingProgress] = React.useState(0);
  const [loadingMessage, setLoadingMessage] = React.useState('Carregando dados...');
  const [loadingDetails, setLoadingDetails] = React.useState([]);

  // Carregar passwordSet e restaurar temp_license de forma async
  React.useEffect(() => {
    (async () => {
      console.log('📍 Iniciando carregamento de autenticação...');

      // 1. Verificar se tem licença temporária (escondida pelo session-auth.js)
      const tempLicense = sessionStorage.getItem('temp_license');
      const tempLicensedTo = sessionStorage.getItem('temp_licensedTo');
      const tempLicenseExpiry = sessionStorage.getItem('temp_licenseExpiry');
      const tempLicensedEmail = sessionStorage.getItem('temp_licensedEmail');
      const storage = window.indexedDBStorage || {
        get: key => {
          const value = localStorage.getItem(key);
          try {
            return Promise.resolve(value ? JSON.parse(value) : null);
          } catch {
            return Promise.resolve(value);
          }
        },
        set: (key, value) => {
          localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
          return Promise.resolve();
        }
      };
      if (tempLicense) {
        console.log('🔄 Restaurando licença temporária do sessionStorage...');
        await storage.set('appLicenseKey', tempLicense);
        if (tempLicensedTo) await storage.set('licensedTo', tempLicensedTo);
        if (tempLicenseExpiry) await storage.set('licenseExpiry', tempLicenseExpiry);
        if (tempLicensedEmail) await storage.set('licensedEmail', tempLicensedEmail);

        // Atualizar estado React
        state.setLicenseKey(tempLicense);
        state.setLicensedTo(tempLicensedTo || '');
        state.setLicenseExpiry(tempLicenseExpiry || null);
        state.setLicensedEmail(tempLicensedEmail || '');
        state.setEmail(tempLicensedEmail || '');
        state.setLicenseValid(true);
        console.log('✅ Licença restaurada:', tempLicensedTo);

        // Verificar fingerprint para licenças OFF
        if (window.MachineFingerprint) {
          console.log('🔐 Verificando fingerprint para licença restaurada...');
          try {
            await window.MachineFingerprint.init();
          } catch (error) {
            console.error('❌ Erro ao verificar fingerprint:', error);
          }
        }

        // Limpar sessionStorage
        sessionStorage.removeItem('temp_license');
        sessionStorage.removeItem('temp_licensedTo');
        sessionStorage.removeItem('temp_licenseExpiry');
        sessionStorage.removeItem('temp_licensedEmail');
      } else {
        // Fallback: carregar licença diretamente do IndexedDB/localStorage
        console.log('🔄 Verificando licença no storage permanente...');
        const storedLicense = await storage.get('appLicenseKey');
        if (storedLicense) {
          console.log('✅ Licença encontrada no storage permanente');
          const storedLicensedTo = await storage.get('licensedTo');
          const storedLicenseExpiry = await storage.get('licenseExpiry');
          const storedLicensedEmail = await storage.get('licensedEmail');

          // Atualizar estado React
          state.setLicenseKey(storedLicense);
          state.setLicensedTo(storedLicensedTo || '');
          state.setLicenseExpiry(storedLicenseExpiry || null);
          state.setLicensedEmail(storedLicensedEmail || '');
          state.setEmail(storedLicensedEmail || '');
          state.setLicenseValid(true);
          console.log('✅ Licença carregada no estado React:', storedLicensedTo);

          // Verificar fingerprint para licenças OFF
          if (window.MachineFingerprint) {
            console.log('🔐 Verificando fingerprint para licença salva...');
            try {
              await window.MachineFingerprint.init();
            } catch (error) {
              console.error('❌ Erro ao verificar fingerprint:', error);
            }
          }
        } else {
          console.log('ℹ️ Nenhuma licença encontrada no storage');
        }
      }

      // 2. Verificar passwordSet E se está vinculada à licença atual
      console.log('📍 Verificando PasswordManager.isPasswordSet()...');
      const passwordSetValue = await window.PasswordManager.isPasswordSet();
      console.log('📍 PasswordManager.isPasswordSet() retornou:', passwordSetValue);

      // IMPORTANTE: Verificar se a senha está associada à licença atual
      if (passwordSetValue) {
        const currentLicenseKey = await storage.get('appLicenseKey');
        const passwordLicenseKey = await storage.get('password_license_key');
        console.log('📍 Verificando vinculação senha-licença:');
        console.log('  - Licença atual:', currentLicenseKey ? currentLicenseKey.substring(0, 30) + '...' : '(nenhuma)');
        console.log('  - Senha vinculada a:', passwordLicenseKey ? passwordLicenseKey.substring(0, 30) + '...' : '(nenhuma)');
        if (currentLicenseKey && passwordLicenseKey !== currentLicenseKey) {
          console.warn('⚠️ Senha NÃO está vinculada à licença atual - pedindo nova senha');
          setPasswordSet(false); // Forçar criação de nova senha
        } else {
          setPasswordSet(true); // Senha está vinculada corretamente
        }
      } else {
        setPasswordSet(false);
      }

      // 3. Marcar carregamento como completo
      setIsLoadingAuth(false);
    })();
  }, []); // Executa apenas na inicialização

  // IMPORTANTE: Inicializar backend quando authenticated muda para true
  React.useEffect(() => {
    (async () => {
      if (!authenticated) return;

      // Evitar inicialização duplicada
      if (window.backendInitialized) {
        console.log('ℹ️ [useEffect authenticated] Backend já inicializado, pulando...');
        return;
      }
      console.log('🔐 [useEffect authenticated] Usuário autenticado, inicializando backend...');
      const ConfigHelper = window.ConfigHelper;
      if (ConfigHelper && ConfigHelper.isCloudMode()) {
        console.log('☁️ Modo Cloud detectado - inicializando backend...');

        // Mostrar tela de carregamento
        setIsLoadingData(true);
        setLoadingProgress(0);
        setLoadingMessage('Conectando ao servidor...');
        setLoadingDetails([{
          label: 'Conectando ao servidor',
          status: 'loading'
        }, {
          label: 'Carregando ingredientes',
          status: 'pending'
        }, {
          label: 'Carregando pratos',
          status: 'pending'
        }, {
          label: 'Carregando cardápios',
          status: 'pending'
        }, {
          label: 'Carregando clientes',
          status: 'pending'
        }, {
          label: 'Carregando propostas',
          status: 'pending'
        }]);
        const licenseKey = state.licenseKey || localStorage.getItem('appLicenseKey');
        if (licenseKey && window.PrecificacaoAPI) {
          try {
            setLoadingProgress(20);
            const backend = await window.PrecificacaoAPI.initializeApp(licenseKey);
            window.appBackend = backend;
            window.backendInitialized = true; // Marcar como inicializado
            // Validade real da licença (servidor). Corrige quem tinha a data da chave guardada como vencimento.
            window.PrecificacaoAPI.api.request('/api/auth/me').then(r => {
              const exp = r && r.success && r.data && r.data.licenseExpiry;
              if (!exp) return;
              state.setLicenseExpiry(exp);
            }).catch(() => {});
            console.log('✅ Backend inicializado com sucesso');

            // Atualizar progresso: servidor conectado
            setLoadingProgress(40);
            setLoadingMessage('Carregando dados...');
            setLoadingDetails(prev => prev.map((d, i) => i === 0 ? {
              ...d,
              status: 'completed'
            } : d));

            // Carregar dados da empresa do backend e aplicar ao state.proposalData
            // ✅ FIX: o backend é a fonte da verdade (dados por usuário). Antes, campos vazios
            // caíam no valor anterior (cache do aparelho), e uma conta via a empresa de outra.
            {
              const companyData = backend.companyManager?.companyData || {};
              console.log('📦 Dados da empresa do backend:', backend.companyManager?.companyData ? 'encontrados' : 'vazios');
              state.setProposalData(prev => ({
                ...prev,
                companyName: companyData.companyName || '',
                companyPhone: companyData.companyPhone || '',
                companyEmail: companyData.companyEmail || '',
                companyAddress: companyData.companyAddress || '',
                companyHistory: companyData.companyHistory || '',
                companyMission: companyData.companyMission || '',
                companyVision: companyData.companyVision || '',
                companyValues: companyData.companyValues || '',
                companyMotivation: companyData.companyMotivation || '',
                companyLogo: companyData.companyLogo || null,
                companyPhoto1: companyData.companyPhoto1 || null,
                companyPhoto2: companyData.companyPhoto2 || null,
                companyPhoto3: companyData.companyPhoto3 || null
              }));
              setCompanyLogo(companyData.companyLogo || null);
              // Atualizar o cache local da empresa com os dados desta conta
              try {
                if (window.companyManager && typeof window.companyManager.saveCompanyData === 'function' && window.companyManager !== backend.companyManager) {
                  window.companyManager.saveCompanyData({
                    companyName: companyData.companyName || '', companyPhone: companyData.companyPhone || '',
                    companyEmail: companyData.companyEmail || '', companyAddress: companyData.companyAddress || '',
                    companyHistory: companyData.companyHistory || '', companyMission: companyData.companyMission || '',
                    companyVision: companyData.companyVision || '', companyValues: companyData.companyValues || '',
                    companyMotivation: companyData.companyMotivation || '', companyLogo: companyData.companyLogo || null,
                    companyPhoto1: companyData.companyPhoto1 || null, companyPhoto2: companyData.companyPhoto2 || null,
                    companyPhoto3: companyData.companyPhoto3 || null
                  });
                }
              } catch (e) { console.warn('⚠️ Erro ao atualizar cache local da empresa:', e); }
            }

            // MIGRAÇÃO: Enviar dados do IndexedDB para PostgreSQL ANTES de sincronizar
            // Garante que dados locais não sejam perdidos
            if (window.migrationService) {
              console.log('🔄 [MIGRAÇÃO] Enviando dados locais para backend...');
              try {
                const migrationResults = await window.migrationService.migrateAll();
                console.log('✅ [MIGRAÇÃO] Concluída:', migrationResults);
              } catch (migrationError) {
                console.warn('⚠️ [MIGRAÇÃO] Erro (continuará normalmente):', migrationError);
              }
            } else {
              console.warn('⚠️ [MIGRAÇÃO] MigrationService não disponível');
            }

            // Re-inicializar StorageManager para usar CloudStorageAdapter
            // IMPORTANTE: Isso vai sincronizar PostgreSQL → IndexedDB (backend sobrescreve local)
            if (window.storageManager) {
              console.log('🔄 Re-inicializando StorageManager com backend...');
              window.storageManager.initialized = false;
              await window.storageManager.initialize();
              console.log('✅ StorageManager agora usando:', window.storageManager.getAdapterType());
            }

            // ✅ INGREDIENTES JÁ FORAM CARREGADOS e MERGED no useEventState
            // useEventState faz: 328 públicos + 22 usuário = 348 total
            // NÃO carregar novamente aqui para não sobrescrever o MERGE!
            console.log('✅ Ingredientes já carregados no useEventState (MERGE público + usuário)');

            // Aguardar Phase 2 completar (dados carregados em background pelo api-client.js)
            // Phase 2 carrega: ingredientes, pratos, cardápios, clientes, propostas
            console.log('⏳ Aguardando Phase 2 (carregamento completo dos dados)...');
            const waitForPhase2 = new Promise(resolve => {
              let timeoutId;
              const handler = () => {
                clearTimeout(timeoutId); // Limpar timeout quando evento chegar
                window.removeEventListener('backend-phase2-complete', handler);
                console.log('✅ Phase 2 completa - todos os dados carregados!');

                // Atualizar progresso: todos os dados carregados
                setLoadingProgress(100);
                setLoadingMessage('Finalizando...');
                setLoadingDetails(prev => prev.map(d => ({
                  ...d,
                  status: 'completed'
                })));

                // Aguardar 500ms para mostrar 100% antes de esconder
                setTimeout(() => {
                  setIsLoadingData(false);
                }, 500);
                resolve();
              };
              window.addEventListener('backend-phase2-complete', handler);

              // Timeout de 15s
              timeoutId = setTimeout(() => {
                window.removeEventListener('backend-phase2-complete', handler);
                console.warn('⚠️ Phase 2 timeout após 15s - continuando...');

                // Esconder loading mesmo no timeout
                setIsLoadingData(false);
                resolve();
              }, 15000);
            });
            await waitForPhase2;

            // Obter accessToken para requisições autenticadas
            const accessToken = localStorage.getItem('accessToken');

            // Carregar configurações do usuário (apoio, mão de obra, transporte)
            console.log('🔄 Carregando configurações do usuário (apoio)...');

            // Tentar usar dados pré-carregados primeiro (Phase 2)
            if (window.userSettings) {
              console.log('⚡ Usando configurações pré-carregadas da Phase 2');
              const settings = window.userSettings;

              if (settings.support && Array.isArray(settings.support)) {
                console.log(`  - ${settings.support.length} itens de apoio`);
                state.setSupport(settings.support);
              }
              if (settings.labor) {
                console.log('  - Configurações de mão de obra');
                state.setLabor(settings.labor);
              }
              if (settings.transport) {
                console.log('  - Configurações de transporte');
                state.setTransport(settings.transport);
              }
            } else if (accessToken) {
              // Fallback: carregar via HTTP se cache não disponível
              try {
                console.log('🔍 Cache miss - carregando configurações via HTTP');
                const API_URL = window.APP_CONFIG?.backend?.baseURL || 'https://precificacao-api-production.up.railway.app';
                const response = await fetch(`${API_URL}/api/user-settings?sem=ingredientsDatabase,emMontagem`, {
                  headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                  }
                });

                // Verificar se token expirou (403)
                if (response.status === 403) {
                  console.warn('⚠️ Token de acesso expirado - limpando sessão');
                  localStorage.removeItem('accessToken');
                  localStorage.removeItem('refreshToken');
                  // Não é crítico - continuar sem configurações do servidor
                } else if (response.ok) {
                  const result = await response.json();
                  if (result.success && result.data?.settingsData) {
                    console.log('✅ Configurações carregadas via HTTP');
                    const settings = result.data.settingsData;
                    window.userSettings = settings;  // Armazenar em cache

                    if (settings.support && Array.isArray(settings.support)) {
                      console.log(`  - ${settings.support.length} itens de apoio`);
                      state.setSupport(settings.support);
                    }
                    if (settings.labor) {
                      console.log('  - Configurações de mão de obra');
                      state.setLabor(settings.labor);
                    }
                    if (settings.transport) {
                      console.log('  - Configurações de transporte');
                      state.setTransport(settings.transport);
                    }
                  }
                }
              } catch (error) {
                console.warn('⚠️ Erro ao carregar configurações (não crítico):', error);
              }
            } else {
              console.warn('⚠️ accessToken não disponível - pulando carregamento de configurações');
            }

            // Conectar WebSocket para sincronização em tempo real
            if (accessToken) {
              // Aguardar websocketService estar disponível
              const waitForWebSocket = async () => {
                let attempts = 0;
                while (!window.websocketService && attempts < 20) {
                  await new Promise(resolve => setTimeout(resolve, 100));
                  attempts++;
                }
                return window.websocketService;
              };
              const ws = await waitForWebSocket();
              if (ws) {
                console.log('🔌 Conectando WebSocket para sincronização em tempo real...');
                // Desconectar primeiro se já estiver conectado (sem auth)
                if (ws.isConnected) {
                  console.log('🔄 WebSocket já conectado (sem auth) - desconectando para reconectar com token');
                  ws.disconnect();
                  await new Promise(resolve => setTimeout(resolve, 500)); // Aguardar desconexão
                }
                ws.connect(accessToken);

                // Escutar mudanças de licença de outros dispositivos
                ws.on('sync:license', payload => {
                  console.log('📥 [WebSocket] Recebido sync:license:', payload);
                  if (payload.operation === 'update' && payload.data?.licenseKey) {
                    console.log('🔄 Atualizando licença localmente');
                    state.setLicenseKey(payload.data.licenseKey);
                    if (window.indexedDBStorage) {
                      window.indexedDBStorage.set('appLicenseKey', payload.data.licenseKey);
                      if (payload.data.licensedTo) {
                        window.indexedDBStorage.set('licensedTo', payload.data.licensedTo);
                      }
                    }
                  }
                });
                console.log('✅ WebSocket conectado e escutando mudanças de licença');
              } else {
                console.warn('⚠️ WebSocket não conectado - websocketService não carregou após 2 segundos');
              }
            } else {
              console.warn('⚠️ WebSocket não conectado - accessToken não disponível');
            }
          } catch (error) {
            console.warn('⚠️ Erro ao inicializar backend (continuará em modo offline):', error);
          }
        } else {
          console.warn('⚠️ Backend não inicializado - licenseKey ou PrecificacaoAPI não disponível');
        }
      }
    })();
  }, [authenticated]); // Removido state.licenseKey para evitar inicialização duplicada

  // useEffect separado para detectar mudança de licença (COM DEBOUNCE)
  // Avisos da conferência do e-mail na tela de login (guardados para limpar só o aviso que esta conferência pôs)
  const __avisoConferencia = React.useRef({
    atual: '',
    rede: '⚠️ Sem conexão com o servidor. Confira a internet e tente de novo; a sua senha continua a mesma.',
    servidor: '⚠️ Não foi possível conferir este e-mail agora. Tente entrar com a sua senha; se não der, tente de novo em alguns minutos.',
    limite: '⚠️ Muitas consultas em pouco tempo. Tente entrar com a sua senha ou aguarde alguns minutos.'
  }).current;
  React.useEffect(() => {
    // Só verificar se já passou pela inicialização
    if (isLoadingAuth) return;

    // Só verificar se há um e-mail digitado
    if (!state.email || state.email.trim().length === 0) return;

    // DEBOUNCE: Aguardar 500ms após o usuário parar de digitar
    const debounceTimer = setTimeout(async () => {
      console.log('🔄 [Mudança de e-mail detectada no input]');
      console.log('  - E-mail digitado:', state.email.trim());

      // IMPORTANTE: Verificar na API se esta conta tem senha configurada
      // Não confiar apenas no IndexedDB local, pois pode ter múltiplas contas
      try {
        const API_URL = window.APP_CONFIG?.backend?.baseURL || 'https://precificacao-api-production.up.railway.app';
        console.log('  - API URL:', API_URL);

        // Verificar se a conta existe no banco de dados
        const response = await fetch(`${API_URL}/api/auth/check-license`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            email: state.email.trim() // ✅ Remover espaços
          })
        });
        if (response.ok) {
          const result = await response.json();
          console.log('  - Resposta da API:', result);
          console.log('  - Licença existe?', result.exists);
          console.log('  - Senha configurada?', result.passwordSet);
          if (result.exists && result.passwordSet) {
            // Licença existe E tem senha configurada
            console.log('✅ Licença existente com senha - mostrar "Validar Senha"');
            setPasswordSet(true);
            if (__avisoConferencia.atual && state.licenseError === __avisoConferencia.atual) state.setLicenseError('');
          } else {
            // Licença nova OU sem senha
            console.log('🆕 Licença nova ou sem senha - mostrar "Criar Senha"');
            setPasswordSet(false);
            if (__avisoConferencia.atual && state.licenseError === __avisoConferencia.atual) state.setLicenseError('');
          }
        } else {
          // nov/2026: a API recusou a consulta (limite de tentativas, servidor ocupado). Antes isso virava
          // "Criar Senha", e quem já tinha conta achava que tinha perdido a senha. Agora fica o "Entrar"
          // de sempre, com o aviso; o login em si não depende desta consulta.
          console.log('⚠️ Erro na API ao conferir o e-mail:', response.status);
          setPasswordSet(true);
          __avisoConferencia.atual = response.status === 429 ? __avisoConferencia.limite : __avisoConferencia.servidor;
          state.setLicenseError(__avisoConferencia.atual);
        }
      } catch (error) {
        console.error('❌ Erro ao verificar licença na API:', error);
        // Sem internet: se este e-mail já entrou neste aparelho, mostra "Entrar" (login offline)
        try {
          const c = JSON.parse(localStorage.getItem('offline_credential') || 'null');
          if (c && Array.isArray(c.ids) && c.ids.includes(state.email.trim().toLowerCase())) {
            if (window.OfflineCache) window.OfflineCache.setOffline(true);
            setPasswordSet(true);
            return;
          }
        } catch (e) {}
        // Sem resposta do servidor e sem login guardado neste aparelho: não dá para saber se a conta
        // existe. Mostra o "Entrar" com o aviso, em vez de "Criar Senha".
        setPasswordSet(true);
        __avisoConferencia.atual = __avisoConferencia.rede;
        state.setLicenseError(__avisoConferencia.atual);
      }
    }, 500); // Esperar 500ms após última mudança

    // Cleanup: Cancelar timer se licença mudar novamente antes de 500ms
    return () => clearTimeout(debounceTimer);
  }, [state.email, isLoadingAuth]);

  // Auto-calcular meses até o evento quando a data mudar
  React.useEffect(() => {
    if (!state.eventDate) return;
    try {
      // Mesma regra da proposta (PricingRules.monthsUntil), para os valores baterem
      let totalMonths;
      if (window.PricingRules && typeof window.PricingRules.monthsUntil === 'function') {
        totalMonths = window.PricingRules.monthsUntil(state.eventDate);
      } else {
        const eventDate = new Date(state.eventDate);
        const today = new Date();
        totalMonths = (eventDate.getFullYear() - today.getFullYear()) * 12 + (eventDate.getMonth() - today.getMonth());
      }

      // Só atualizar se for diferente do valor atual e se for >= 0
      if (totalMonths >= 0 && totalMonths !== state.monthsUntilEvent) {
        console.log(`📅 Auto-calculando meses até o evento: ${totalMonths} meses`);
        state.setMonthsUntilEvent(totalMonths);
      }
    } catch (error) {
      console.error('Erro ao calcular meses até o evento:', error);
    }
  }, [state.eventDate]);

  // ⚡ Performance: Log removido (executava em CADA render do App-Full)

  // ====================================
  // Estado da Logo da Empresa
  // ====================================
  const [companyLogo, setCompanyLogo] = React.useState(() => {
    // Tentar carregar do proposalData primeiro (sincronizado), depois localStorage (fallback)
    return state.proposalData?.companyLogo || localStorage.getItem('company_logo') || null;
  });

  // ====================================
  // Estado de Edição de Propostas
  // ====================================
  const [editingProposal, setEditingProposal] = React.useState(null);
  const [showProposalBuilder, setShowProposalBuilder] = React.useState(false);
  // Agente de orçamento: plano que abre o construtor de propostas já preenchido
  const [agentPrefill, setAgentPrefill] = React.useState(null);
  React.useEffect(() => {
    // O plano chega pela janela do agente; quem aplica é a função da renderização atual (agenteAplicarRef)
    const abrir = e => { if (e && e.detail && agenteAplicarRef.current) agenteAplicarRef.current(e.detail); };
    window.addEventListener('agent-proposal', abrir);
    return () => window.removeEventListener('agent-proposal', abrir);
  }, []);
  const agenteAplicarRef = React.useRef(null);
  const [agenteFase, setAgenteFase] = React.useState(null); // { passo: 'salvar' | 'id', d }

  // ====================================
  // Estado de Salvamento
  // ====================================
  const [isSavingEvent, setIsSavingEvent] = React.useState(false);

  // Persistir logo no localStorage E no proposalData para sincronização
  React.useEffect(() => {
    if (companyLogo) {
      localStorage.setItem('company_logo', companyLogo);
      // Também salvar no proposalData para sincronizar entre dispositivos
      state.setProposalData(prev => ({
        ...prev,
        companyLogo: companyLogo
      }));
    } else {
      localStorage.removeItem('company_logo');
      // Remover do proposalData também
      state.setProposalData(prev => ({
        ...prev,
        companyLogo: null
      }));
    }
  }, [companyLogo]);

  // Carregar logo do proposalData quando ele mudar (sincronização do backend)
  React.useEffect(() => {
    if (state.proposalData?.companyLogo && state.proposalData.companyLogo !== companyLogo) {
      console.log('📦 Logo sincronizada do backend');
      setCompanyLogo(state.proposalData.companyLogo);
    }
  }, [state.proposalData?.companyLogo]);

  // ====================================
  // Migração: Garantir IDs únicos em support items
  // ====================================
  React.useEffect(() => {
    console.log('🔍 Verificando items de apoio:', state.support);
    const needsMigration = state.support.some(item => !item.id);
    console.log('🔍 Precisa migração?', needsMigration);
    if (needsMigration) {
      console.warn('⚠️ Items de apoio sem IDs detectados. Migrando...');
      const migratedSupport = state.support.map((item, idx) => ({
        id: item.id || Date.now() + idx,
        name: item.name || '',
        cost: item.cost || 0,
        quantity: item.quantity || item.qty || 0,
        active: item.active !== undefined ? item.active : true
      }));
      state.setSupport(migratedSupport);
      // ⚡ Performance: Log removido (executava após migração)
    } else {
      // ⚡ Performance: Log removido (executava em CADA mudança de support)
    }
  }, [state.support]); // Executar quando support mudar

  // Nota: Inicialização automática de ingredientes padrão foi removida
  // O usuário agora controla manualmente via botão "Lista Padrão" na aba Ingredientes

  // Debug: Log do estado de autenticação
  React.useEffect(() => {
    console.log('🔐 Estado de Autenticação:', {
      passwordSet,
      authenticated,
      licenseValid: state.licenseValid,
      showLicenseActivation: state.showLicenseActivation
    });
  }, [passwordSet, authenticated, state.licenseValid, state.showLicenseActivation]);

  // ====================================
  // Integração: Adicionar Prato ao Evento
  // ====================================
  React.useEffect(() => {
    const handleAddDishToEvent = event => {
      const {
        dish
      } = event.detail;
      console.log('🍽️ Recebido evento add-dish-to-event:', dish);
      if (!dish || !dish.ingredients || dish.ingredients.length === 0) {
        console.warn('⚠️ Prato sem ingredientes');
        return;
      }

      // Adicionar cada ingrediente do prato aos itens do evento
      // Como o prato é sempre para 1 porção, quantity = qtyPerPerson
      dish.ingredients.forEach(dishIngredient => {
        // Buscar o ingrediente na database
        const ingredient = state.ingredientsDatabase.find(ing => ing.id === dishIngredient.ingredientId);
        if (!ingredient) {
          console.warn(`⚠️ Ingrediente ${dishIngredient.ingredientId} não encontrado na database`);
          return;
        }

        // Prato = 1 porção, então quantity já é a quantidade por pessoa
        const qtyPerPerson = dishIngredient.quantity;

        // Criar novo item
        const newItem = {
          id: Date.now() + Math.random(),
          ingredientId: ingredient.id,
          qtyPerPerson: qtyPerPerson,
          active: true
        };

        // Adicionar ao estado
        state.setItems(prevItems => [...prevItems, newItem]);
        console.log(`✅ Ingrediente "${ingredient.name || ingredient.nome}" adicionado: ${qtyPerPerson.toFixed(2)}${dishIngredient.unit} por porção`);
      });
      console.log(`✅ Todos os ${dish.ingredients.length} ingredientes do prato "${dish.name}" foram adicionados!`);
    };
    window.addEventListener('add-dish-to-event', handleAddDishToEvent);
    return () => window.removeEventListener('add-dish-to-event', handleAddDishToEvent);
  }, [state.ingredientsDatabase, state.setItems]);

  // Expor função de atualização de ingredientes no window (para importação do Excel)
  React.useEffect(() => {
    window.updateIngredients = handleUpdateIngredients;
    return () => {
      delete window.updateIngredients;
    };
  }, [state.ingredientsDatabase]);

  // ====================================
  // Cálculos Automáticos
  // ====================================
  const costs = useCalculations({
    guests: state.guests,
    items: state.items,
    support: state.support,
    labor: state.labor,
    transport: state.transport,
    monthsUntilEvent: state.monthsUntilEvent,
    proteinSafetyPct: state.proteinSafetyPct,
    clientSupply: state.clientSupply
  }, state.ingredientsDatabase);

  // DEBUG: Verificar resultado dos cálculos
  React.useEffect(() => {
    if (costs) {
      // ⚡ Performance: Log removido (executava em CADA recálculo de costs)

      // Expor costs para debug
      window.costs = costs;
    }
  }, [costs]);

  // ====================================
  // Calcular total para itens de apoio
  // ====================================
  // Apoio automático: base do cálculo (convidados, kg de carne da lista de compras, horas)
  const supportBase = React.useMemo(() => window.SupportRules ? window.SupportRules.baseFrom({
    guests: state.guests,
    itemsCalculated: costs?.itemsCalculated,
    labor: state.labor
  }) : { guests: state.guests || 0, meatKg: 0, hours: 0 }, [state.guests, costs?.itemsCalculated, state.labor]);

  // Recalcula as quantidades dos itens automáticos quando a base muda
  React.useEffect(() => {
    if (!window.SupportRules) return;
    const novo = window.SupportRules.applyRules(state.support, supportBase);
    if (novo !== state.support) state.setSupport(novo);
  }, [supportBase, state.support]);

  const supportItemsWithTotal = React.useMemo(() => {
    return state.support.map(item => ({
      ...item,
      total: (item.cost || 0) * (item.quantity || 0)
    }));
  }, [state.support]);

  // ====================================
  // Estatísticas por Categoria
  // ====================================
  const categoryStats = React.useMemo(() => {
    // ⚡ Performance: Log removido (executava em CADA recálculo de stats)

    if (!costs || !costs.itemsCalculated) {
      return {};
    }
    const stats = {};
    costs.itemsCalculated.forEach(item => {
      // Garantir que category não seja undefined
      const category = item.category || 'Sem Categoria';

      // ⚡ Performance: Log removido (executava para CADA item no loop)

      if (!stats[category]) {
        stats[category] = {
          total: 0,
          items: 0,
          active: 0
        };
      }
      // O que o cliente compra não entra no custo da categoria (fica em clientTotal)
      if (item.clientSupplied) stats[category].clientTotal = (stats[category].clientTotal || 0) + (item.total || 0);
      else stats[category].total += item.total || 0;
      stats[category].items += 1;
      if (item.active) stats[category].active += 1;
    });

    // ⚡ Performance: Log removido (executava em CADA recálculo)
    return stats;
  }, [costs]);

  // ====================================
  // Agrupar Itens por Categoria (usando itens calculados)
  // ====================================
  const groupedItems = React.useMemo(() => {
    const grouped = {};

    // Usar itens calculados se disponível, senão usar itens originais
    const itemsToGroup = costs?.itemsCalculated || state.items;
    itemsToGroup.forEach(item => {
      // Se o item já tem category (vem do calculator.js), usar ela
      // Senão, buscar do ingredient e normalizar
      let category = item.category;
      if (!category) {
        const ingredient = item.ingredient || state.ingredientsDatabase.find(ing => ing.id === item.ingredientId);
        if (ingredient) {
          const rawCategory = ingredient.category || ingredient.categoria || 'Sem Categoria';
          // Normalizar categoria usando window.normalizeCategory
          category = window.normalizeCategory ? window.normalizeCategory(rawCategory) : rawCategory;
        } else {
          category = 'Sem Categoria';
        }
      }
      if (!grouped[category]) {
        grouped[category] = [];
      }

      // Garantir que ingredient está disponível
      const ingredient = item.ingredient || state.ingredientsDatabase.find(ing => ing.id === item.ingredientId);
      grouped[category].push({
        ...item,
        ingredient,
        category
      });
    });

    // ⚡ Performance: Log removido (executava em CADA reagrupamento)
    return grouped;
  }, [costs, state.items, state.ingredientsDatabase]);

  // ====================================
  // Agrupar Ingredientes por Categoria
  // ====================================
  const groupedIngredients = React.useMemo(() => {
    const grouped = {};
    state.ingredientsDatabase.forEach(ing => {
      // Normalizar categoria do ingrediente
      const rawCategory = ing.category || ing.categoria || 'Outros';
      const category = window.normalizeCategory ? window.normalizeCategory(rawCategory) : rawCategory;
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push({
        ...ing,
        category
      });
    });
    return grouped;
  }, [state.ingredientsDatabase]);

  // ====================================
  // Ingredientes em Uso
  // ====================================
  const ingredientsInUse = React.useMemo(() => {
    return new Set(state.items.map(item => item.ingredientId));
  }, [state.items]);

  // ====================================
  // Handlers - Ingredientes
  // ====================================
  // override: dados do ingrediente passados direto (templates). Sem ele usa o formulário (state.newIngredient).
  // Retorna true quando o ingrediente foi criado.
  const handleAddIngredient = async override => {
    const fromOverride = override && typeof override === 'object' && !override.nativeEvent && typeof override.name === 'string';
    const src = fromOverride ? {
      ...state.newIngredient,
      unit: undefined,
      lossPercentage: undefined,
      yieldMultiplier: undefined,
      ...override
    } : state.newIngredient;
    // Templates usam perda em decimal (0.10 = 10%); o formulário já usa porcentagem
    if (fromOverride && src.lossPercentage === undefined) {
      const l = parseFloat(src.loss) || 0;
      src.lossPercentage = l > 0 && l < 1 ? Math.round(l * 1000) / 10 : l;
    }
    if (!String(src.name || '').trim()) {
      alert('Por favor, insira um nome para o ingrediente');
      return false;
    }

    // Preparar dados do ingrediente
    const unitType = src.unitType || 'weight';
    const ingredientData = {
      name: String(src.name).trim(),
      category: src.category || 'Outros',
      unitType,
      costPerUnit: src.costPerUnit || 0,
      unitSize: src.unitSize || 0,
      loss: src.loss || 0,
      lossPercentage: src.lossPercentage || src.loss || 0,
      yieldMultiplier: parseFloat(src.yieldMultiplier) > 0 ? parseFloat(src.yieldMultiplier) : 1,
      unit: src.unit || (unitType === 'unit' ? 'un' : unitType === 'volume' ? 'L' : 'kg')
    };
    // Peso/volume: sempre 1000 g/ml (preço por kg/L), igual à API
    if (window.PricingRules && window.PricingRules.ingredientToStandardSize && unitType !== 'unit') {
      const p = window.PricingRules.ingredientToStandardSize({ ...ingredientData, unitCost: 0 });
      ingredientData.costPerUnit = p.costPerUnit != null ? p.costPerUnit : ingredientData.costPerUnit;
      ingredientData.unitSize = p.unitSize;
    }

    // Salvar no PostgreSQL se estiver em modo cloud
    let savedIngredient = null;
    console.log('💾 [handleAddIngredient] Tentando salvar ingrediente:', ingredientData.name);
    console.log('🔍 [handleAddIngredient] Backend inicializado?', window.backendInitialized);
    console.log('🔍 [handleAddIngredient] ingredientManager disponível?', !!window.PrecificacaoAPI?.ingredientManager);

    if (window.backendInitialized && window.PrecificacaoAPI?.ingredientManager) {
      try {
        console.log('📤 [handleAddIngredient] Enviando para API:', ingredientData);
        const result = await window.PrecificacaoAPI.ingredientManager.addIngredient(ingredientData);
        console.log('📥 [handleAddIngredient] Resposta da API:', result);

        if (result.success && result.data) {
          savedIngredient = result.data;
          console.log('✅ Ingrediente criado no PostgreSQL:', savedIngredient.name, savedIngredient.id);
        } else {
          console.error('❌ API retornou success=false:', result);
          alert('Erro ao salvar ingrediente: ' + (result.message || 'Falha desconhecida'));
          return false;
        }
      } catch (error) {
        console.error('❌ Erro ao criar ingrediente no PostgreSQL:', error);

        // ✅ Verificar se é erro 409 (conflito) com ingredientes similares
        if (error.statusCode === 409 && error.similar && error.similar.length > 0) {
          const similarNames = error.similar.map(ing => `"${ing.name}"`).join(', ');
          const message = `Já existem ingredientes similares:\n${similarNames}\n\nDeseja criar "${ingredientData.name}" mesmo assim?`;

          if (confirm(message)) {
            // Tentar novamente com force=true
            try {
              console.log('🔄 Forçando criação do ingrediente...');
              const result = await window.PrecificacaoAPI.ingredientManager.addIngredient(ingredientData, true); // force=true

              if (result.success && result.data) {
                savedIngredient = result.data;
                console.log('✅ Ingrediente criado com força:', savedIngredient.name);
                // Continuar para adicionar ao estado (não return aqui)
              } else {
                alert('Erro ao salvar ingrediente: ' + (result.message || 'Falha desconhecida'));
                return false;
              }
            } catch (forceError) {
              console.error('❌ Erro ao forçar criação:', forceError);
              alert('Erro ao salvar ingrediente: ' + forceError.message);
              return false;
            }
          } else {
            // Usuário cancelou, não criar
            return false;
          }
        } else {
          // Outro tipo de erro
          alert('Erro ao salvar ingrediente no banco de dados: ' + error.message);
          return false;
        }
      }
    } else {
      console.warn('⚠️ [handleAddIngredient] Backend não inicializado - salvando apenas localmente');
    }

    // Se salvou no PostgreSQL, usar o ingrediente retornado (com ID UUID)
    // Senão, criar um ingrediente local com ID timestamp
    const newIng = savedIngredient || {
      id: Date.now(),
      ...ingredientData
    };
    // Atualização funcional: vários ingredientes seguidos (templates) não se sobrescrevem
    state.setIngredientsDatabase(prev => [...(Array.isArray(prev) ? prev : []), newIng]);
    state.setNewIngredient({
      name: '',
      cost: 0,
      unit: 'kg',
      category: 'Proteínas',
      unitType: 'weight',
      costPerUnit: 0,
      unitSize: 1000,
      loss: 0,
      lossPercentage: 0,
      yieldMultiplier: 1,
      unitCost: 0
    });
    return true;
  };
  const handleStartEditingIngredient = ingredient => {
    state.setEditingIngredient({
      ...ingredient
    });
  };
  const handleSaveEditingIngredient = async () => {
    console.log('💾 [handleSaveEditingIngredient] Tentando atualizar ingrediente:', state.editingIngredient.name);
    // Peso/volume: sempre 1000 g/ml (preço por kg/L), igual à API. Mostra já o valor que fica salvo.
    let ed = state.editingIngredient;
    if (window.PricingRules && window.PricingRules.ingredientToStandardSize) {
      const ei = state.editingIngredient;
      const p = window.PricingRules.ingredientToStandardSize(ei);
      ed = p;
    }

    // Salvar no PostgreSQL se estiver em modo cloud
    if (window.backendInitialized && window.PrecificacaoAPI?.ingredientManager) {
      try {
        console.log('📤 [handleSaveEditingIngredient] Enviando para API:', ed);
        const result = await window.PrecificacaoAPI.ingredientManager.updateIngredient(ed.id, ed);
        console.log('📥 [handleSaveEditingIngredient] Resposta da API:', result);

        if (!result || !result.success) {
          console.error('❌ API retornou erro:', result);
          alert('Erro ao atualizar ingrediente: ' + (result?.message || 'Falha desconhecida'));
          return;
        }

        console.log('✅ Ingrediente atualizado no PostgreSQL:', ed.name);
      } catch (error) {
        console.error('❌ Erro ao atualizar ingrediente no PostgreSQL:', error);
        alert('Erro ao atualizar ingrediente no banco de dados: ' + error.message);
        return;
      }
    }

    // Atualizar no estado local apenas se salvou com sucesso no backend
    const updatedIngredients = state.ingredientsDatabase.map(ing => ing.id === ed.id ? ed : ing);
    state.setIngredientsDatabase(updatedIngredients);
    state.setEditingIngredient(null);
  };
  const handleCancelEditingIngredient = () => {
    state.setEditingIngredient(null);
  };
  const handleDeleteIngredient = id => {
    // Verificar se está sendo usado no evento atual
    if (ingredientsInUse.has(id)) {
      alert('❌ Este ingrediente está sendo usado no evento atual e não pode ser excluído.');
      return;
    }

    // Verificar se está sendo usado em algum prato
    if (window.dishManager) {
      const usage = window.dishManager.isIngredientInUse(id);
      if (usage.isInUse) {
        const dishNames = usage.dishes.map(d => `• ${d.name}`).join('\n');
        alert(`❌ Este ingrediente não pode ser excluído!\n\n` + `Ele está sendo usado em ${usage.count} prato(s):\n\n${dishNames}\n\n` + `Para excluir este ingrediente, primeiro remova-o dos pratos acima.`);
        return;
      }
    }
    if (confirm('⚠️ Tem certeza que deseja excluir este ingrediente?\n\nEsta ação não pode ser desfeita.')) {
      state.setIngredientsDatabase(state.ingredientsDatabase.filter(ing => ing.id !== id));
      console.log('✅ Ingrediente excluído com sucesso');
    }
  };

  // Função para atualizar ingredientes (usada na importação do Excel)
  const handleUpdateIngredients = updatedIngredients => {
    if (!Array.isArray(updatedIngredients) || updatedIngredients.length === 0) {
      alert('❌ Nenhum ingrediente válido para atualizar.');
      return;
    }

    // Substituir todos os ingredientes pelos atualizados
    state.setIngredientsDatabase(updatedIngredients);
    console.log('✅ Ingredientes atualizados:', updatedIngredients.length);
  };
  const handleAddToEvent = ingredient => {
    // Detectar tipo de ingrediente e definir quantidade inicial apropriada
    const isUnitType = ingredient.unitType === 'unit' || ingredient.unit === 'un';
    const newItem = {
      id: Date.now(),
      ingredientId: ingredient.id,
      quantityPerPerson: isUnitType ? 1 : 0.1,
      // 1 unidade ou 100g
      unit: isUnitType ? 'un' : 'g',
      unitType: ingredient.unitType || (isUnitType ? 'unit' : 'weight'),
      active: true
    };
    state.setItems([...state.items, newItem]);
  };

  // ====================================
  // Handlers - Itens do Evento
  // ====================================
  const handleUpdateItem = (id, field, value) => {
    state.setItems(state.items.map(item => item.id === id ? {
      ...item,
      [field]: value
    } : item));
  };
  const handleDeleteItem = id => {
    if (state.items.length === 1) {
      if (!confirm('⚠️ ATENÇÃO! Este é o último item do evento. Tem certeza que deseja excluir?')) {
        return;
      }
    }
    state.setItems(state.items.filter(item => item.id !== id));
  };

  // ====================================
  // Handlers - Apoio
  // ====================================
  const handleUpdateSupport = (id, field, value) => {
    state.setSupport(state.support.map(item => item.id === id ? {
      ...item,
      [field]: value
    } : item));
  };
  const handleDeleteSupport = id => {
    state.setSupport(state.support.filter(item => item.id !== id));
  };
  const handleAddSupport = () => {
    if (!state.newSupport || !state.newSupport.name.trim()) {
      alert('Por favor, insira um nome para o item de apoio');
      return false;
    }
    const ns = state.newSupport;
    const newItem = {
      id: Date.now(),
      name: ns.name.trim(),
      cost: ns.cost || 0,
      quantity: ns.quantity || 1,
      active: ns.active !== false,
      rule: ns.rule || 'manual',
      factor: ns.factor || 0,
      groupSize: ns.groupSize || 0,
      unit: ns.unit || 'un',
      packSize: ns.packSize || 0,
      packLabel: ns.packLabel || '',
      qtyOverride: !!ns.qtyOverride,
      ...(ns.stockControlled ? { stockControlled: true } : {})
    };
    state.setSupport([...state.support, window.SupportRules ? window.SupportRules.applyRules([newItem], supportBase)[0] : newItem]);
    // Reset newSupport
    state.setNewSupport({
      name: '',
      cost: 0,
      quantity: 1
    });
  };
  // Depreciação de equipamentos → Apoio (ui-compiled/DepreciationCalc.js): cria ou atualiza pelo nome
  window.__upsertSupportItem = item => {
    const nm = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const atual = state.support || [];
    const existe = atual.find(x => nm(x.name) === nm(item.name));
    if (existe) {
      state.setSupport(atual.map(x => x.id === existe.id ? { ...x, cost: item.cost, active: true } : x));
      return 'updated';
    }
    const novo = { id: Date.now(), name: item.name, cost: item.cost || 0, quantity: item.quantity || 1, active: true,
      rule: item.rule || 'manual', factor: item.factor || 0, groupSize: 0, unit: item.unit || 'un', packSize: 0, packLabel: '', qtyOverride: false };
    state.setSupport([...atual, window.SupportRules ? window.SupportRules.applyRules([novo], supportBase)[0] : novo]);
    return 'added';
  };
  const handleStartEditingSupport = item => {
    state.setEditingSupport({
      ...item
    });
  };
  const handleSaveEditingSupport = () => {
    const editado = { ...state.editingSupport };
    delete editado.priceCheck; // a pessoa conferiu o preço ao editar
    state.setSupport(state.support.map(item => item.id === editado.id ? editado : item));
    state.setEditingSupport(null);
  };
  const handleCancelEditingSupport = () => {
    state.setEditingSupport(null);
  };
  // Kits de apoio
  const handleApplySupportKit = kit => {
    if (!window.SupportRules) return;
    state.setEditingSupport(null);
    state.setSupport(window.SupportRules.applyKit(kit, state.support, supportBase));
  };
  const handleSaveSupportKit = async nome => {
    const R = window.SupportRules;
    const kit = R.kitFromSupport(nome, state.support);
    const outros = R.userKits().filter(k => String(k.name).trim().toLowerCase() !== kit.name.toLowerCase());
    await R.saveUserKits([kit, ...outros]);
  };
  const handleDeleteSupportKit = async kitId => {
    const R = window.SupportRules;
    await R.saveUserKits(R.userKits().filter(k => k.id !== kitId));
  };
  const handleResetSupportAuto = id => {
    state.setSupport(state.support.map(item => item.id === id ? { ...item, qtyOverride: false } : item));
  };
  const handleAddSupportToEvent = supportItem => {
    // O botão "+" não faz nada - os itens de apoio já fazem parte do evento
    // Eles são incluídos no cálculo quando têm quantity > 0
    console.log('ℹ️ Item de apoio já faz parte do evento. Edite a quantidade para incluir no custo.');
    alert('Para incluir este item no evento, edite a quantidade e o custo diretamente na tabela.');
  };

  // ====================================
  // Handlers - Eventos Salvos
  // ====================================
  const restaurarCardapioDoEvento = async dishes => {
    const menuManager = window.menuManager;
    if (!menuManager) return;
    try {
      if (menuManager.restoreMenu) {
        await menuManager.restoreMenu(dishes);
      } else if (menuManager.clearMenu && dishes.length === 0) {
        await menuManager.clearMenu();
        window.dispatchEvent(new Event('menu-updated'));
      }
      console.log(`✅ Cardápio do evento restaurado (${dishes.length} pratos)`);
    } catch (e) {
      console.warn('⚠️ Erro ao restaurar cardápio no MenuManager:', e);
    }
  };
  const handleLoadEvent = async eventId => {
    console.log('🔄 [handleLoadEvent] Carregando evento:', eventId);
    if (eventId !== state.currentEventId) await salvarPendenteAgora();

    // Usar ManagerHelper para pegar o manager correto (backend > local)
    const eventManager = window.ManagerHelper?.getSavedEventsManager() || window.PrecificacaoAPI?.eventManager || window.savedEventsManager;
    if (!eventManager) {
      console.error('❌ EventManager não disponível');
      return null;
    }

    // EventManager (backend) usa getEventByIdAsync, SavedEventsManager (local) usa getById
    // ✅ FIX: forceRefresh=true → sempre buscar a versão atual no backend (o evento pode ter sido editado em outro aparelho)
    const event = eventManager.getEventByIdAsync ? await eventManager.getEventByIdAsync(eventId, true) : await eventManager.getById(eventId, true);
    console.log('📦 [handleLoadEvent] Evento recebido:', {
      hasEvent: !!event,
      hasData: !!event?.data,
      guests: event?.data?.guests,
      itemsCount: event?.data?.items?.length || 0,
      eventStructure: event ? Object.keys(event) : [],
      fullEvent: event
    });
    if (event) {
      // Restaurar todos os dados do evento
      console.log('✅ [handleLoadEvent] Restaurando dados do evento:', event.name);

      // ✅ FIX: Suportar múltiplas estruturas de dados
      // - Backend PostgreSQL: event.guests (raiz) + event.stateData.data
      // - IndexedDB local: event.data
      const eventData = event.stateData?.data || event.data || {};
      const hasStateData = !!event.stateData;

      // Restaurar dados do evento
      if (eventData && Object.keys(eventData).length > 0) {
        console.log('📋 Restaurando dados do evento...');

        // Guests: priorizar campo raiz do backend, fallback para event.data
        const guests = event.guests !== undefined ? event.guests : eventData.guests;
        if (guests !== undefined) {
          console.log('  - guests:', guests);
          state.setGuests(guests);
        }

        // Meses até o evento: recalculados pela data logo abaixo (o valor salvo fica velho com o tempo)
        if (eventData.monthsUntilEvent !== undefined) state.setMonthsUntilEvent(eventData.monthsUntilEvent);
        // Margem de segurança das proteínas do evento (evento sem o campo = padrão de Custos da empresa)
        if (state.setProteinSafetyPct) state.setProteinSafetyPct(eventData.proteinSafetyPct != null && eventData.proteinSafetyPct !== '' ? Number(eventData.proteinSafetyPct) : null);
        // Insumos do cliente (evento sem o campo = a empresa compra tudo)
        if (state.setClientSupply) state.setClientSupply(eventData.clientSupply || null);
        // ✅ FIX: NÃO trocar a base de ingredientes pela cópia salva no evento (os preços antigos
        // substituíam os atuais e o auto-save gravava isso na conta). A base atual continua valendo;
        // só entram ingredientes que os itens do evento usam e que não existem mais na base.
        if (Array.isArray(eventData.ingredientsDatabase) && Array.isArray(eventData.items) && eventData.items.length > 0) {
          const nomeIng = x => String(x && (x.name || x.ingredientName) || '').trim().toLowerCase();
          state.setIngredientsDatabase(prev => {
            const atual = Array.isArray(prev) ? prev : [];
            const ids = new Set(atual.map(i => String(i.id)));
            const nomes = new Set(atual.map(nomeIng));
            const faltando = eventData.ingredientsDatabase.filter(ing => {
              if (!ing || ids.has(String(ing.id)) || nomes.has(nomeIng(ing))) return false;
              return eventData.items.some(it => String(it.ingredientId) === String(ing.id) || (nomeIng(it) && nomeIng(it) === nomeIng(ing)));
            });
            if (faltando.length === 0) return atual;
            console.log('  - ingredientes do evento que não estavam na base (adicionados):', faltando.map(nomeIng));
            return [...atual, ...faltando];
          });
        }
        if (eventData.items) {
          console.log('  - items:', eventData.items.length);
          state.setItems(eventData.items);
        }
        if (eventData.support) {
          console.log('  - support:', eventData.support.length);
          state.setSupport(eventData.support);
        }
        if (eventData.labor) state.setLabor(eventData.labor);
        if (eventData.transport) state.setTransport(eventData.transport);
        if (eventData.clientData) state.setClientData(eventData.clientData);
        if (eventData.proposalData) state.setProposalData(eventData.proposalData);

        // Restaurar cardápio vinculado
        // ✅ FIX: sempre sobrescrever (evento sem vínculo não herda o do evento anterior)
        state.setLinkedMenuId(eventData.linkedMenuId || null);
        state.setLinkedMenuName(eventData.linkedMenuName || '');

        // Restaurar cardápio no MenuManager
        // ✅ FIX: o cardápio pertence ao evento. Evento salvo sem o campo menuDishes
        // (ou sem pratos) começa com cardápio VAZIO — antes ele herdava o cardápio
        // que estava carregado no aparelho (ex: o do evento anterior).
        await restaurarCardapioDoEvento(Array.isArray(eventData.menuDishes) ? eventData.menuDishes : []);
      } else {
        // Evento sem dados de estado: não manter o cardápio/vínculo do evento anterior
        state.setLinkedMenuId(null);
        state.setLinkedMenuName('');
        await restaurarCardapioDoEvento([]);
        if (event.guests !== undefined) {
          // Backend pode ter guests na raiz sem stateData
          console.log('📋 Restaurando guests da raiz:', event.guests);
          state.setGuests(event.guests);
        }
      }

      // Restaurar metadados do evento
      if (event.name) {
        console.log('  - nome:', event.name);
        state.setEventName(event.name);
      }

      // ✅ DEBUG: Verificar todos os campos de data possíveis
      console.log('🔍 [handleLoadEvent] Verificando campos de data:', {
        eventDate: event.eventDate,
        event_date: event.event_date,
        date: event.date,
        createdAt: event.createdAt,
        allEventKeys: Object.keys(event)
      });

      // Tentar múltiplos formatos de data (backend pode usar snake_case)
      const eventDate = event.eventDate || event.event_date || event.date;
      if (eventDate) {
        console.log('  - data encontrada (raw):', eventDate);

        // ✅ FIX: Converter ISO timestamp para formato YYYY-MM-DD (required by <input type="date">)
        let dateForInput = eventDate;
        if (typeof eventDate === 'string' && eventDate.includes('T')) {
          // Formato ISO: "2025-12-31T12:00:00.000Z" -> "2025-12-31"
          dateForInput = eventDate.split('T')[0];
          console.log('  - data convertida para input:', dateForInput);
        }

        state.setEventDate(dateForInput);
        // ✅ FIX: meses até o evento contados a partir de HOJE (mesma regra da proposta)
        try {
          if (window.PricingRules && typeof window.PricingRules.monthsUntil === 'function') {
            const meses = window.PricingRules.monthsUntil(dateForInput);
            if (typeof meses === 'number' && isFinite(meses)) state.setMonthsUntilEvent(Math.max(0, meses));
          }
        } catch (e) {
          console.warn('⚠️ [handleLoadEvent] Não consegui recalcular os meses até o evento:', e);
        }
      } else {
        console.warn('⚠️ [handleLoadEvent] Nenhuma data encontrada no evento!');
      }

      // ✅ FIX: Backend usa "location", frontend usa "eventLocation"
      const location = event.location || event.eventLocation;
      if (location) {
        console.log('  - local:', location);
        state.setEventLocation(location);
      }
      state.setCurrentEventId(eventId);
      state.setShowEventsList(false);

      // ✅ Navegar para a aba de itens após carregar o evento
      state.setActiveTab('items');

      console.log('✅ Evento carregado com sucesso!');
      (window.avisarSucesso || alert)('✅ Evento carregado com sucesso!');
    } else {
      console.error('❌ [handleLoadEvent] Evento não encontrado! ID:', eventId);
      console.error('❌ Verifique se o evento existe no IndexedDB');
      alert('❌ Erro ao carregar evento: evento não encontrado');
    }
  };
  const handleDuplicateEvent = async eventId => {
    const manager = window.savedEventsManager || window.PrecificacaoAPI?.eventManager;
    if (!manager) {
      alert('Erro: Sistema de eventos não carregado. Por favor, recarregue a página.');
      return;
    }
    const result = await manager.duplicateEvent(eventId);
    if (result.success) {
      alert(result.message);
      // Forçar refresh da lista
      state.setRefreshList(prev => prev + 1);
    } else {
      alert(result.message);
    }
  };
  const handleDeleteEvent = async (eventId, eventName) => {
    const manager = window.savedEventsManager || window.PrecificacaoAPI?.eventManager;
    if (!manager) {
      alert('Erro: Sistema de eventos não carregado. Por favor, recarregue a página.');
      return;
    }
    if (confirm(`Tem certeza que deseja excluir "${eventName}"?`)) {
      const result = await manager.deleteEvent(eventId);
      if (result.success) {
        alert(result.message);
        // Forçar refresh da lista
        state.setRefreshList(prev => prev + 1);
        // Se era o evento atual, limpar ID
        if (state.currentEventId === eventId) {
          state.setCurrentEventId(null);
        }
      } else {
        alert(result.message);
      }
    }
  };
  const handleClearEvent = async () => {
    await salvarPendenteAgora();
    if (confirm('Deseja limpar o evento atual e criar um novo?')) {
      // Limpar apenas dados específicos do evento
      state.setItems([]);
      // NÃO limpar itens de apoio, transporte e mão de obra - mantém os valores para facilitar criação de novos eventos
      // state.setSupport([...]) - REMOVIDO para manter valores existentes
      // state.setLabor({...}) - REMOVIDO para manter valores existentes
      // state.setTransport({...}) - REMOVIDO para manter valores existentes
      state.setClientData({
        name: '',
        address: '',
        phone: '',
        email: '',
        photo: null,
        logo: null
      });
      state.setEventName('');
      state.setEventDate('');
      state.setEventLocation('');
      state.setCurrentEventId(null);
      state.setGuests(100);
      state.setMonthsUntilEvent(0);
      if (state.setProteinSafetyPct) state.setProteinSafetyPct(null);
      if (state.setClientSupply) state.setClientSupply(null);
      // ✅ FIX: o cardápio e o cardápio salvo vinculado pertencem ao evento. Antes ficavam do evento
      // anterior, e a proposta nova levava os pratos dele.
      state.setLinkedMenuId(null);
      state.setLinkedMenuName('');
      await restaurarCardapioDoEvento([]);
    }
  };
  const handleExportEvents = () => {
    const manager = window.savedEventsManager || window.PrecificacaoAPI?.eventManager;
    if (!manager) {
      alert('Erro: Sistema de eventos não carregado. Por favor, recarregue a página.');
      return;
    }
    const result = manager.exportEvents();
    if (result.success) {
      alert(result.message);
    } else {
      alert(result.message);
    }
  };

  // ====================================
  // Handler: Upload de Logo da Empresa
  // ====================================
  const handleLogoUpload = event => {
    const file = event.target.files[0];
    if (!file) return;

    // Validar tipo de arquivo
    if (!file.type.startsWith('image/')) {
      alert('❌ Por favor, selecione um arquivo de imagem válido (PNG, JPG, etc.)');
      return;
    }

    // Sem limite de tamanho: a imagem é redesenhada em 200x200 (fotos do iPhone passam de 2 MB)
    if (file.size > 25 * 1024 * 1024) {
      alert('❌ A imagem é muito grande (máximo 25 MB).');
      return;
    }

    // Ler arquivo como base64
    const reader = new FileReader();
    reader.onload = e => {
      const base64 = e.target.result;

      // Criar imagem temporária para redimensionar
      const img = new Image();
      img.onload = () => {
        // Criar canvas quadrado de 200x200 para manter qualidade
        const size = 200;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        // Calcular dimensões para preencher o círculo (crop central)
        const scale = Math.max(size / img.width, size / img.height);
        const x = size / 2 - img.width / 2 * scale;
        const y = size / 2 - img.height / 2 * scale;

        // Desenhar imagem centralizada e preenchendo o canvas
        ctx.drawImage(img, x, y, img.width * scale, img.height * scale);

        // Converter para base64 com compressão
        const resizedBase64 = canvas.toDataURL('image/jpeg', 0.85);
        setCompanyLogo(resizedBase64);
        console.log('✅ Logo carregada com sucesso!');
      };
      img.src = base64;
    };
    reader.readAsDataURL(file);
  };
  const handleRemoveLogo = () => {
    if (confirm('Deseja remover a logo da empresa?')) {
      setCompanyLogo(null);
      console.log('✅ Logo removida');
    }
  };
  const handleSaveEvent = async (eventNameParam, opts) => {
    // opts.auto = salvamento automático: sem alertas; o resultado aparece no aviso "Salvo automaticamente"
    const auto = !!(opts && opts.auto);
    // Prevenir cliques duplos
    if (isSavingEvent || salvandoAutoRef.current) {
      console.log('⏸️ [handleSaveEvent] Já está salvando, ignorando clique duplicado');
      return;
    }
    const chaveNoInicio = chaveEventoRef.current;
    if (auto) { salvandoAutoRef.current = true; setAutoSalvar(x => ({ ...x, status: 'salvando' })); }
    setIsSavingEvent(true);
    try {
      // VALIDAÇÃO #1: Cliente é obrigatório
      if (!state.clientData || !state.clientData.id) {
        if (auto) { setAutoSalvar(x => ({ ...x, status: 'pendente' })); setIsSavingEvent(false); return; }
        alert('❌ ERRO: É obrigatório selecionar um cliente antes de salvar o evento!\n\nPor favor:\n1. Vá na aba "Clientes"\n2. Cadastre um cliente\n3. Volte na aba "Eventos"\n4. Selecione o cliente no campo "Cliente"');
        setIsSavingEvent(false);
        return;
      }

      // VALIDAÇÃO #2: Nome do evento é obrigatório
      const eventName = eventNameParam || state.eventName || '';
      if (!eventName.trim()) {
        if (auto) { setAutoSalvar(x => ({ ...x, status: 'pendente' })); setIsSavingEvent(false); return; }
        alert('❌ ERRO: Nome do evento é obrigatório!');
        setIsSavingEvent(false);
        return;
      }

      // IMPORTANTE:
      // - Se currentEventId existe = ATUALIZA o evento existente
      // - Se currentEventId é null = CRIA um novo evento
      // - Para criar novo evento, usuário deve clicar em "Novo Evento" primeiro
      console.log('💾 [handleSaveEvent] state.currentEventId:', state.currentEventId);
      console.log('💾 [handleSaveEvent] eventNameParam:', eventNameParam);
      console.log('💾 [handleSaveEvent] Nome final do evento:', eventName);
      console.log('💾 [handleSaveEvent] Cliente selecionado:', state.clientData);
      if (state.currentEventId) {
        console.log('✏️ ATUALIZANDO evento existente:', state.currentEventId);
      } else {
        console.log('📝 CRIANDO novo evento');
      }
      // ✅ FIX: Estrutura de dados compatível com backend PostgreSQL
      console.log('🔍 [handleSaveEvent] VERSION CHECK: b5e8579 - results fix applied');
      console.log('🔍 [handleSaveEvent] costs object:', costs);

      // ✅ Calcular custos de apoio para os totais
      const apoioCost = (costs?.supportCost || 0) + (costs?.laborCost || 0) + (costs?.transportCost || 0);

      // Capturar dados do cardápio atual do MenuManager
      const menuManager = window.menuManager;
      let menuDishes = [];
      if (menuManager && menuManager.getMenu) {
        try {
          menuDishes = await menuManager.getMenu();
        } catch (e) {
          console.warn('⚠️ [handleSaveEvent] Erro ao obter menu:', e);
          menuDishes = state.items || [];
        }
      } else {
        menuDishes = state.items || [];
      }

      const totalEventoSalvo = comida => {
        const mult = costs?.inflationMultiplier || 1;
        if (window.PricingRules && window.PricingRules.eventTotal) {
          return window.PricingRules.eventTotal(comida || 0, costs?.supportCost || 0, costs?.laborCost || 0, costs?.transportCost || 0, mult);
        }
        return ((comida || 0) + (costs?.supportCost || 0)) * mult + (costs?.laborCost || 0) + (costs?.transportCost || 0);
      };
      const stateData = {
        data: {
          guests: state.guests,
          monthsUntilEvent: state.monthsUntilEvent,
          proteinSafetyPct: state.proteinSafetyPct,
          clientSupply: state.clientSupply,
          ingredientsDatabase: state.ingredientsDatabase,
          items: state.items,
          support: state.support,
          labor: state.labor,
          transport: state.transport,
          clientData: state.clientData,
          proposalData: state.proposalData,
          // Cardápio vinculado
          linkedMenuId: state.linkedMenuId,
          linkedMenuName: state.linkedMenuName,
          menuDishes: menuDishes
        },
        results: {
          totalWithInflation: costs?.totalCost || 0,
          totalWithMargin: costs?.totalWithMargin || 0,  // ✅ FIX: Incluir total com margem
          pricePerPerson: costs?.pricePerPerson || 0,
          // ✅ 3 Totais separados (todos incluem apoio)
          // Com a correção até o evento (comida e apoio), igual ao Resumo e à proposta
          // Mesma regra do Resumo (PricingRules.eventTotal: correção, markup de serviços, arredondado).
          // Sem cardápio, Total Pratos e c/ Margem ficam 0 (antes saía apoio + mão de obra como "Total Pratos").
          totalItens: totalEventoSalvo(costs?.ingredientsCost),
          totalPratos: costs?.hasActiveMenu && (costs?.menuCostTotal || 0) > 0 ? totalEventoSalvo(costs?.menuCostTotal) : 0,
          totalPratosComMargem: costs?.hasActiveMenu && (costs?.menuMarginAmount || 0) > 0 ? totalEventoSalvo(costs?.menuPriceTotal) : 0,
          // ✅ Valores base (sem apoio) para referência
          ingredientsCost: costs?.ingredientsCost || 0,
          menuCostTotal: costs?.menuCostTotal || 0,
          menuPriceTotal: costs?.menuPriceTotal || 0,
          menuMarginAmount: costs?.menuMarginAmount || 0,
    monthsUntilEvent: costs?.monthsUntilEvent || 0,
    inflationMultiplier: costs?.inflationMultiplier || 1,
    inflationMonthlyPct: costs?.inflationMonthlyPct || 1,
          proteinSafetyPct: costs?.proteinSafetyPct || 0,
          proteinSafetyCost: costs?.proteinSafetyCost || 0,
          supportCost: costs?.supportCost || 0,
          laborCost: costs?.laborCost || 0,
          transportCost: costs?.transportCost || 0
        }
      };

      console.log('🔍 [handleSaveEvent] stateData.results:', stateData.results);
      console.log('🔍 [handleSaveEvent] 3 TOTAIS salvos:', {
        totalItens: stateData.results.totalItens,
        totalPratos: stateData.results.totalPratos,
        totalPratosComMargem: stateData.results.totalPratosComMargem,
        apoioCost: apoioCost,
        ingredientsCost: costs?.ingredientsCost,
        menuCostTotal: costs?.menuCostTotal,
        menuPriceTotal: costs?.menuPriceTotal
      });

      const eventData = {
        id: state.currentEventId,
        name: eventName,
        eventDate: state.eventDate,
        location: state.eventLocation,  // ✅ Backend usa "location"
        eventLocation: state.eventLocation,  // Manter para compatibilidade com IndexedDB local
        guests: state.guests,  // ✅ Guests na raiz para backend
        monthsUntilEvent: state.monthsUntilEvent,  // ✅ monthsUntilEvent na raiz
        clientId: state.clientData?.id,
        stateData: stateData,  // ✅ stateData explícito para backend PostgreSQL
        data: stateData.data,  // Manter para compatibilidade com IndexedDB local
        results: stateData.results  // ✅ results na raiz para logs e compatibilidade
      };

      // DEBUG: Verificar dados antes de salvar
      console.log('💾 [handleSaveEvent] Dados a serem salvos:', {
        id: eventData.id,
        name: eventData.name,
        eventDate: eventData.eventDate,  // ✅ Verificar se data está sendo enviada
        location: eventData.location,
        guests: eventData.data.guests,
        itemsCount: eventData.data.items?.length || 0,
        totalWithInflation: eventData.results.totalWithInflation,
        pricePerPerson: eventData.results.pricePerPerson,
        costs: costs
      });

      // Usar manager com mesma prioridade do load (backend primeiro, local como fallback)
      const manager = window.ManagerHelper?.getSavedEventsManager() || window.savedEventsManager;
      if (!manager) {
        throw new Error('Manager de eventos não está disponível. Aguarde o carregamento ou recarregue a página.');
      }
      const result = await manager.saveEvent(eventData);
      if (result.success) {
        if (!auto) alert(result.message);
        baseEventoRef.current = chaveNoInicio;
        setAutoSalvar({ status: 'salvo', em: new Date(), auto });
        // IMPORTANTE: Setar currentEventId para que próximos saves ATUALIZEM ao invés de criar duplicados.
        // O gerenciador da nuvem devolve { data: evento } (sem eventId); o local devolve eventId.
        const novoId = result.eventId || (result.data && result.data.id) || result.id;
        if (novoId) {
          state.setCurrentEventId(novoId);
          console.log('✅ currentEventId atualizado para:', novoId);
        }
      } else if (auto) {
        setAutoSalvar(x => ({ ...x, status: 'erro', msg: result.message || '' }));
      } else {
        if (result.isQuotaError) {
          alert('❌ Espaço insuficiente!\n\nPor favor, abra migrate-to-indexeddb.html para migrar seus dados para IndexedDB.');
        } else {
          alert(result.message);
        }
      }
    } catch (error) {
      console.error('❌ Erro ao salvar evento:', error);
      if (auto) setAutoSalvar(x => ({ ...x, status: 'erro', msg: error.message || '' }));
      else alert('Erro ao salvar evento: ' + error.message);
    } finally {
      // Sempre liberar o botão de save, mesmo em caso de erro
      setIsSavingEvent(false);
      if (auto) salvandoAutoRef.current = false;
    }
  };

  // ====================================
  // Salvamento automático do evento (11/11/2026)
  // Evento já salvo (tem id): 3 s depois da última alteração, salva sozinho, sem alerta.
  // Evento novo: precisa do 1º "Salvar" (nome e cliente); até lá, avisa ao sair da página.
  // ====================================
  const [autoSalvar, setAutoSalvar] = React.useState({ status: 'ocioso' });
  const [menuVersao, setMenuVersao] = React.useState(0);
  const chaveEventoRef = React.useRef('');
  const baseEventoRef = React.useRef(null);
  const salvandoAutoRef = React.useRef(false);
  const salvarEventoRef = React.useRef(null);
  salvarEventoRef.current = handleSaveEvent;
  React.useEffect(() => {
    const f = () => setMenuVersao(v => v + 1);
    window.addEventListener('menu-updated', f);
    return () => window.removeEventListener('menu-updated', f);
  }, []);
  const chaveEvento = React.useMemo(() => {
    try {
      return JSON.stringify([state.eventName, state.eventDate, state.eventLocation, state.guests, state.monthsUntilEvent, state.proteinSafetyPct,
        state.clientSupply, state.items, state.support, state.labor, state.transport, state.clientData && state.clientData.id,
        state.linkedMenuId, state.linkedMenuName, menuVersao]);
    } catch (e) { return String(Date.now()); }
  }, [state.eventName, state.eventDate, state.eventLocation, state.guests, state.monthsUntilEvent, state.proteinSafetyPct,
    state.clientSupply, state.items, state.support, state.labor, state.transport, state.clientData, state.linkedMenuId, state.linkedMenuName, menuVersao]);
  chaveEventoRef.current = chaveEvento;
  // Ao abrir/trocar de evento: espera os dados carregarem e marca como "já salvo"
  React.useEffect(() => {
    baseEventoRef.current = null;
    setAutoSalvar({ status: 'ocioso' });
    if (!state.currentEventId) return;
    const t = setTimeout(() => { if (baseEventoRef.current == null) baseEventoRef.current = chaveEventoRef.current; }, 2500);
    return () => clearTimeout(t);
  }, [state.currentEventId]);
  // Alterou algo num evento já salvo → salva sozinho 3 s depois
  React.useEffect(() => {
    if (!state.currentEventId || baseEventoRef.current == null || chaveEvento === baseEventoRef.current) return;
    setAutoSalvar(x => (x.status === 'salvando' ? x : { ...x, status: 'pendente' }));
    const t = setTimeout(() => { if (salvarEventoRef.current) salvarEventoRef.current(undefined, { auto: true }); }, 3000);
    return () => clearTimeout(t);
  }, [chaveEvento, state.currentEventId]);
  // Antes de trocar de evento ou limpar: salva o que estiver pendente
  // ====================================
  // Agente de orçamento: cria o EVENTO (cliente, dados, cardápio e lista de compras), salva e abre a proposta
  // ====================================
  const agenteFalhou = msg => {
    setAgenteFase(null);
    window.dispatchEvent(new CustomEvent('agent-proposal-result', { detail: { ok: false, message: msg } }));
  };
  agenteAplicarRef.current = async d => {
    try {
      await salvarPendenteAgora(); // o evento que estava aberto não perde alterações
      // Evento novo (o mesmo que "Novo Evento", sem perguntar). Apoio, transporte e mão de obra ficam como estão.
      state.setItems([]);
      state.setCurrentEventId(null);
      state.setMonthsUntilEvent(0);
      if (state.setProteinSafetyPct) state.setProteinSafetyPct(null);
      if (state.setClientSupply) state.setClientSupply(null);
      state.setLinkedMenuId(null);
      state.setLinkedMenuName('');
      state.setClientData(d.client);
      state.setEventName(d.eventName);
      state.setEventDate(d.eventDate || '');
      state.setEventLocation(d.eventLocation || '');
      state.setGuests(d.guests);
      // Cardápio do evento e lista de compras (o mesmo caminho do botão "Gerar Lista de Compras")
      await restaurarCardapioDoEvento(d.menuItems || []);
      if (!window.ingredientsManager) window.ingredientsManager = {};
      window.ingredientsManager.ingredients = state.ingredientsDatabase || [];
      const lista = await window.menuManager.generateIngredientsList(d.guests);
      state.setItems(window.ShoppingListGenerator.processIngredientsToItems(lista, d.guests, state.ingredientsDatabase || []));
      setAgenteFase({ passo: 'salvar', d });
    } catch (e) {
      console.error('❌ [Agente] erro ao montar o evento:', e);
      agenteFalhou('Não foi possível montar o evento: ' + ((e && e.message) || 'erro'));
    }
  };
  React.useEffect(() => {
    if (!agenteFase) return;
    const d = agenteFase.d;
    if (agenteFase.passo === 'salvar') {
      // espera a tela ter os dados novos (e o apoio automático recalcular) antes de salvar
      const pronto = !state.currentEventId && state.eventName === d.eventName && state.clientData && String(state.clientData.id) === String(d.client.id) && Number(state.guests) === Number(d.guests);
      if (!pronto) return;
      const t = setTimeout(async () => {
        try { if (salvarEventoRef.current) await salvarEventoRef.current(d.eventName, { auto: true }); } catch (e) {}
        setAgenteFase({ passo: 'id', d, desde: Date.now() });
      }, 1500);
      return () => clearTimeout(t);
    }
    if (agenteFase.passo === 'id') {
      if (state.currentEventId) {
        // Evento salvo: abre a proposta nova a partir dele (fluxo normal), que é salva como rascunho
        setAgenteFase(null);
        setEditingProposal(null);
        setAgentPrefill({ fromAgent: true, autoSave: true, useEvent: true, proposalName: d.proposalName, observations: d.observations || '', serviceStartTime: d.serviceStartTime || '', eventDuration: d.eventDuration || '' });
        setShowProposalBuilder(true);
        state.setActiveTab('proposals');
        window.dispatchEvent(new CustomEvent('agent-proposal-result', { detail: { ok: true, eventId: state.currentEventId } }));
        return;
      }
      const t = setTimeout(() => agenteFalhou('O evento foi montado, mas não consegui salvar sozinho. Confira a aba Eventos, salve o evento e crie a proposta por lá.'), 12000);
      return () => clearTimeout(t);
    }
  }, [agenteFase, state.currentEventId, state.eventName, state.guests, state.clientData && state.clientData.id]);

  const salvarPendenteAgora = async () => {
    if (state.currentEventId && baseEventoRef.current != null && chaveEventoRef.current !== baseEventoRef.current && salvarEventoRef.current) {
      try { await salvarEventoRef.current(undefined, { auto: true }); } catch (e) {}
    }
  };
  // Fechar/recarregar a página com alteração não salva: o navegador pergunta
  React.useEffect(() => {
    const f = e => {
      const pendente = state.currentEventId
        ? (baseEventoRef.current != null && chaveEventoRef.current !== baseEventoRef.current)
        : ((state.items && state.items.length > 0) && !!(state.eventName || (state.clientData && state.clientData.id)));
      if (pendente) { e.preventDefault(); e.returnValue = ''; return ''; }
    };
    window.addEventListener('beforeunload', f);
    return () => window.removeEventListener('beforeunload', f);
  }, [state.currentEventId, state.items, state.eventName, state.clientData]);

  // ====================================
  // Handlers: Propostas
  // ====================================
  const handleEditProposal = async proposal => {
    // ⚡ A lista de propostas é leve (sem fotos): para editar, busca a proposta completa
    if (proposal && proposal._lite && proposal.id) {
      const pm = window.PrecificacaoAPI && window.PrecificacaoAPI.proposalManager;
      try {
        const full = pm && pm.getById ? await pm.getById(proposal.id) : null;
        if (!full || full._lite) throw new Error('Não foi possível abrir a proposta completa. Confira a internet e tente de novo.');
        proposal = full;
      } catch (e) {
        alert('❌ ' + (e && e.message ? e.message : 'Não foi possível abrir a proposta.'));
        return;
      }
    }
    setEditingProposal(proposal);
    setShowProposalBuilder(true);
  };
  const handleSaveProposal = proposalData => {
    // Fechar modal
    setShowProposalBuilder(false);
    setEditingProposal(null);
    setAgentPrefill(null);

    // Disparar evento para recarregar lista de propostas
    window.dispatchEvent(new CustomEvent('proposalSaved'));
  };
  const handleCancelProposal = () => {
    setShowProposalBuilder(false);
    setEditingProposal(null);
    setAgentPrefill(null);
  };

  // ====================================
  // Handlers - Senha
  // ====================================
  const handlePasswordSet = () => {
    setPasswordSet(true);
    // Após definir senha, precisa fazer login
    setAuthenticated(false);
  };
  const handleLoginSuccess = async () => {
    setAuthenticated(true);

    // IMPORTANTE: Não inicializar backend aqui!
    // O useEffect (linha 221) detectará a mudança de 'authenticated' e inicializará automaticamente
    console.log('✅ [handleLoginSuccess] Autenticação marcada - useEffect vai inicializar backend');
  };

  // ====================================
  // Handlers - Licença
  // ====================================
  const handleActivateLicense = async () => {
    if (!state.licenseKey.trim()) {
      state.setLicenseError('Por favor, insira uma chave de licença');
      return;
    }
    state.setLicenseError('Validando licença...');
    try {
      const result = await window.LicenseValidator.validateLicense(state.licenseKey);
      if (result.valid) {
        // 🔍 Detectar troca de licença - buscar do INDEXEDDB, não localStorage
        let oldLicenseType = null;
        try {
          // Buscar licença antiga do IndexedDB
          if (window.indexedDBStorage) {
            const oldLicenseKey = await window.indexedDBStorage.get('appLicenseKey');
            if (oldLicenseKey && oldLicenseKey !== state.licenseKey) {
              // Extrair tipo da licença antiga (formato: NAME-base64-TYPE-date-hash)
              const parts = oldLicenseKey.split('-');
              if (parts.length >= 3) {
                oldLicenseType = parts[2]; // PRM, OFF ou STD
              }
            }
          }
        } catch (e) {
          console.log('⚠️ Erro ao buscar licença antiga do IndexedDB:', e.message);
        }

        const newLicenseType = result.licenseType || 'STD';
        const isLicenseChange = oldLicenseType && oldLicenseType !== newLicenseType;

        if (isLicenseChange) {
          console.log('🔄 [TROCA DE LICENÇA DETECTADA]');
          console.log(`  De: ${oldLicenseType} → Para: ${newLicenseType}`);
          console.log('  🔄 Salvando e recarregando página para limpar estado...');
        }

        // 🔄 Outra conta neste aparelho? Limpar dados locais da conta anterior
        const accountChanged = window.resetLocalDataIfAccountChanged
          ? await window.resetLocalDataIfAccountChanged(result.email, state.licenseKey)
          : false;

        // Salvar licença
        await window.LicenseValidator.saveLicense(state.licenseKey, result);

        // IMPORTANTE: Disparar evento de mudança de plano para atualizar FeatureGates
        const licenseType = result.licenseType || 'STD';
        const planMap = {
          'OFF': 'offline',
          'STD': 'standard',
          'PRM': 'premium'
        };
        const planName = planMap[licenseType] || 'standard';
        console.log('🔄 Disparando evento plan-changed:', planName);
        window.dispatchEvent(new CustomEvent('plan-changed', {
          detail: {
            plan: planName,
            licenseType: licenseType
          }
        }));

        // 🔄 Se houve troca de licença, recarregar página para limpar estado
        if (isLicenseChange || accountChanged) {
          if (accountChanged) {
            try { sessionStorage.setItem('accountSwitchReload', 'true'); } catch (e) {}
          }
          setTimeout(() => {
            console.log('🔄 Recarregando página...');
            window.location.reload();
          }, accountChanged ? 0 : 1000);
          return; // Não continuar com o restante do código
        }

        // Atualizar estado
        state.setLicenseValid(true);
        state.setLicenseExpiry(result.licenseExpiry || result.expiryDate); // validade do servidor (a data da chave é a da compra)
        state.setLicensedTo(result.clientName);
        state.setLicensedEmail(result.email);
        state.setLicenseError('');
        state.setShowLicenseActivation(false);

        // Verificar fingerprint para licença OFF
        console.log('✅ [handleActivateLicense] Licença validada, verificando fingerprint...', {
          hasMachineFingerprint: !!window.MachineFingerprint,
          licenseType: result.licenseType
        });
        if (window.MachineFingerprint) {
          console.log('🔐 Iniciando verificação de fingerprint após login...');
          await window.MachineFingerprint.init();
        } else {
          console.warn('⚠️ MachineFingerprint não disponível no window');
        }

        // alert('✅ Licença ativada com sucesso!');
      } else {
        state.setLicenseError(result.error || 'Erro ao validar licença');
      }
    } catch (error) {
      console.error('Erro ao ativar licença:', error);
      state.setLicenseError('Erro ao processar licença. Tente novamente.');
    }
  };
  const handleOpenLicenseModal = () => {
    console.log('🔄 [handleOpenLicenseModal] Abrindo modal para trocar licença');

    // Limpar autenticação para forçar re-login com nova licença
    setAuthenticated(false);
    sessionStorage.removeItem('authenticated');
    sessionStorage.removeItem('justAuthenticated');
    console.log('🔓 Autenticação limpa');

    // Limpar e-mail/licença do input para a tela de login reaparecer em branco
    state.setLicenseKey('');
    state.setEmail('');
    setPasswordSet(false);
    console.log('🧹 Campos de login limpos');

    // Abrir modal de licença
    state.setShowLicenseActivation(true);
    console.log('📋 Modal de licença aberto');
  };

  // ====================================
  // Handler Combinado - Licença + Senha
  // ====================================
  // Pede à API um código de 6 dígitos para o e-mail (criar/trocar senha)
  const requestPasswordCode = async emailValue => {
    const email = String(emailValue || state.email || '').trim();
    if (!email) return { ok: false, message: 'Digite o seu e-mail primeiro.' };
    try {
      const API_URL = window.APP_CONFIG?.backend?.baseURL || 'https://precificacao-api-production.up.railway.app';
      const r = await fetch(`${API_URL}/api/auth/request-password-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) return { ok: false, message: j.message || 'Não foi possível enviar o código agora.' };
      return { ok: true, message: `Enviamos um código de 6 dígitos para ${email}. Confira também a caixa de spam.` };
    } catch (e) {
      return { ok: false, message: 'Sem conexão com a internet. Para trocar a senha é preciso estar on-line.' };
    }
  };

  const handleActivateLicenseWithPassword = async (password, code) => {
    console.log('🔐 [handleActivateLicenseWithPassword] Iniciando...', {
      passwordSet,
      email: state.email
    });

    await window.PasswordManager.init();
    const storage = window.PasswordManager.storage;
    if (!storage) {
      console.error('❌ Storage não disponível!');
      alert('❌ Erro ao configurar senha - storage não disponível');
      return;
    }
    const email = state.email.trim();
    // Guardamos a licenseKey localmente também (além de state.setLicenseKey, que é
    // assíncrono e não ficaria disponível em state.licenseKey dentro desta mesma
    // execução da função) pra usar no restante do fluxo abaixo.
    let activeLicenseKey = state.licenseKey;

    // 1. Validar e salvar senha
    // isNewAccount vem direto do check-license (debounce por e-mail): se a conta
    // ainda não tem senha configurada no backend, precisamos criar uma agora.
    const isNewAccount = !passwordSet;
    if (isNewAccount) {
      console.log('🆕 Conta sem senha - criando senha via API');
      try {
        // Chamar API para criar senha
        const API_URL = window.APP_CONFIG?.backend?.baseURL || 'https://precificacao-api-production.up.railway.app';
        console.log('📡 Chamando API para criar senha:', `${API_URL}/api/auth/set-password`);
        const response = await fetch(`${API_URL}/api/auth/set-password`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(code ? {
            email,
            password: password,
            code
          } : {
            email,
            password: password
          })
        });
        const result = await response.json().catch(() => ({}));
        console.log('📡 Resposta da API:', result.success, result.code || '');
        if (!response.ok || !result.success) {
          console.error('❌ Erro ao criar senha na API:', result.message);
          if (result.code === 'CODE_REQUIRED') {
            // Conta já tem senha: troca só com o código enviado por e-mail
            setPwCodeMode(true);
            const envio = await requestPasswordCode(email);
            state.setLicenseError(envio.ok ? 'Esta conta já tem senha. ' + envio.message + ' Digite o código abaixo para criar a nova senha.' : envio.message);
            return;
          }
          state.setLicenseError(result.message || 'Erro ao criar senha');
          return;
        }
        setPwCodeMode(false);
        console.log('✅ Senha criada com sucesso na API');

        // Salvar senha localmente também (para fallback offline)
        console.log('💾 Salvando senha no storage local...');
        window.PasswordManager.saveOfflineCredential(email, password); // em segundo plano: hash para entrar sem internet (sem guardar a senha)
        await storage.set('passwordSet', 'true');
        setPasswordSet(true);
        console.log('✅ Estado React atualizado: passwordSet = true');

        // IMPORTANTE: Fazer login para obter accessToken + a chave de licença real
        console.log('🔐 Fazendo login após criar senha...');
        try {
          const loginResponse = await fetch(`${API_URL}/api/auth/login`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              email,
              password: password
            })
          });
          if (loginResponse.ok) {
            const loginResult = await loginResponse.json();
            if (loginResult.success && loginResult.data?.accessToken) {
              localStorage.setItem('accessToken', loginResult.data.accessToken);
              localStorage.setItem('refreshToken', loginResult.data.refreshToken);
              console.log('✅ AccessToken obtido após criar senha - sincronização habilitada');
            }
            if (loginResult.success && loginResult.data?.user?.licenseKey) {
              // A chave real (plano/validade/e-mail codificados) vem do backend —
              // o usuário nunca precisa digitá-la.
              activeLicenseKey = loginResult.data.user.licenseKey;
              state.setLicenseKey(activeLicenseKey);
              await storage.set('password_license_key', activeLicenseKey);
            }
          }
        } catch (error) {
          console.warn('⚠️ Erro ao fazer login automático:', error);
        }
      } catch (error) {
        console.error('❌ Erro ao criar senha:', error);
        state.setLicenseError('Erro ao conectar com servidor. Verifique sua conexão.');
        return;
      }
    } else {
      // CONTA EXISTENTE - verificar senha via API usando o e-mail digitado
      console.log('🔑 Conta existente - verificando senha...');
      const result = await window.PasswordManager.checkPassword(password, email);
      if (!result.success) {
        console.error('❌ Senha incorreta:', result.message);
        state.setLicenseError(result.message);
        return;
      }
      console.log('✅ Senha verificada com sucesso');
      if (result.user?.licenseKey) {
        activeLicenseKey = result.user.licenseKey;
        state.setLicenseKey(activeLicenseKey);
        await storage.set('password_license_key', activeLicenseKey);
      }
    }

    // 2. Autenticar
    setAuthenticated(true);
    sessionStorage.setItem('authenticated', 'true');
    sessionStorage.setItem('justAuthenticated', 'true');
    console.log('🔐 Autenticação marcada no sessionStorage');

    // 3. Validar licença (a chave já foi obtida do backend no passo 1)
    if (!activeLicenseKey || !activeLicenseKey.trim()) {
      state.setLicenseError('Não foi possível obter os dados da conta. Tente novamente.');
      return;
    }
    state.setLicenseError('Validando licença...');
    try {
      const result = await window.LicenseValidator.validateLicense(activeLicenseKey);
      if (result.valid) {
        // 🔍 Detectar troca de licença - buscar do INDEXEDDB, não localStorage
        let oldLicenseType = null;
        try {
          // Buscar licença antiga do IndexedDB
          if (window.indexedDBStorage) {
            const oldLicenseKey = await window.indexedDBStorage.get('appLicenseKey');
            if (oldLicenseKey && oldLicenseKey !== activeLicenseKey) {
              // Extrair tipo da licença antiga (formato: NAME-base64-TYPE-date-hash)
              const parts = oldLicenseKey.split('-');
              if (parts.length >= 3) {
                oldLicenseType = parts[2]; // PRM, OFF ou STD
              }
            }
          }
        } catch (e) {
          console.log('⚠️ Erro ao buscar licença antiga do IndexedDB:', e.message);
        }

        const newLicenseType = result.licenseType || 'STD';
        const isLicenseChange = oldLicenseType && oldLicenseType !== newLicenseType;

        if (isLicenseChange) {
          console.log('🔄 [TROCA DE LICENÇA DETECTADA]');
          console.log(`  De: ${oldLicenseType} → Para: ${newLicenseType}`);
          console.log('  🔄 Salvando e recarregando página para limpar estado...');
        }

        // 🔄 Outra conta neste aparelho? Limpar dados locais da conta anterior
        const accountChanged = window.resetLocalDataIfAccountChanged
          ? await window.resetLocalDataIfAccountChanged(result.email || email, activeLicenseKey)
          : false;

        // Salvar licença
        await window.LicenseValidator.saveLicense(activeLicenseKey, result);

        // IMPORTANTE: Disparar evento de mudança de plano para atualizar FeatureGates
        const licenseType = result.licenseType || 'STD';
        const planMap = {
          'OFF': 'offline',
          'STD': 'standard',
          'PRM': 'premium'
        };
        const planName = planMap[licenseType] || 'standard';
        console.log('🔄 Disparando evento plan-changed:', planName);
        window.dispatchEvent(new CustomEvent('plan-changed', {
          detail: {
            plan: planName,
            licenseType: licenseType
          }
        }));

        // 🔄 Se houve troca de licença, recarregar página para limpar estado
        if (isLicenseChange || accountChanged) {
          if (accountChanged) {
            try { sessionStorage.setItem('accountSwitchReload', 'true'); } catch (e) {}
          }
          setTimeout(() => {
            console.log('🔄 Recarregando página...');
            window.location.reload();
          }, accountChanged ? 0 : 1000);
          return; // Não continuar com o restante do código
        }

        // Atualizar estado
        state.setLicenseValid(true);
        state.setLicenseExpiry(result.licenseExpiry || result.expiryDate); // validade do servidor (a data da chave é a da compra)
        state.setLicensedTo(result.clientName);
        state.setLicensedEmail(result.email);
        state.setLicenseError('');
        state.setShowLicenseActivation(false);

        // Verificar fingerprint para licença OFF
        console.log('✅ Licença validada, verificando fingerprint...', {
          hasMachineFingerprint: !!window.MachineFingerprint,
          licenseType: result.licenseType
        });
        if (window.MachineFingerprint) {
          console.log('🔐 Iniciando verificação de fingerprint após login...');
          await window.MachineFingerprint.init();
        } else {
          console.warn('⚠️ MachineFingerprint não disponível no window');
        }

        // IMPORTANTE: Não inicializar backend aqui!
        // O useEffect (linha 221) detectará a mudança de 'authenticated' e inicializará automaticamente
        console.log('✅ [handleActivateLicenseWithPassword] Licença ativada - useEffect vai inicializar backend');

        // alert('✅ Licença ativada e senha configurada com sucesso!');
      } else {
        state.setLicenseError(result.error || 'Erro ao validar licença');
        // Se falhar a licença, desautenticar
        setAuthenticated(false);
      }
    } catch (error) {
      console.error('Erro ao ativar licença:', error);
      state.setLicenseError('Erro ao processar licença. Tente novamente.');
      setAuthenticated(false);
    }
  };

  // ====================================
  // Fluxo de Autenticação SIMPLIFICADO: Licença + Senha em uma tela
  // ====================================

  // Mostrar loading enquanto carrega estado de autenticação
  if (isLoadingAuth) {
    return /*#__PURE__*/React.createElement("div", {
      className: "min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 via-red-50 to-pink-50"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-center"
    }, /*#__PURE__*/React.createElement("div", {
      className: "animate-spin rounded-full h-16 w-16 border-b-2 border-orange-600 mx-auto mb-4"
    }), /*#__PURE__*/React.createElement("p", {
      className: "text-gray-600 text-lg"
    }, "Carregando...")));
  }

  // Mostrar tela de carregamento de dados
  if (isLoadingData) {
    return /*#__PURE__*/React.createElement(LoadingScreen, {
      progress: loadingProgress,
      message: loadingMessage,
      details: loadingDetails
    });
  }

  // Se não está autenticado OU licença inválida, mostrar tela de ativação com senha
  if (!authenticated || !state.licenseValid || state.showLicenseActivation) {
    // Expor função para resetar senha (usada pelo botão "Esqueci minha senha")
    window.resetPasswordMode = () => {
      console.log('🔄 Modo de reset de senha ativado');
      setPasswordSet(false);
      setPwCodeMode(true);
    };
    return /*#__PURE__*/React.createElement(LicenseActivation, {
      appVersion: APP_VERSION,
      email: state.email,
      onEmailChange: v => {
        if (pwCodeMode) setPwCodeMode(false);
        state.setEmail(v);
      },
      licenseError: state.licenseError,
      onActivate: handleActivateLicenseWithPassword,
      needsPassword: !passwordSet,
      codeMode: pwCodeMode,
      onRequestCode: requestPasswordCode,
      onCancelCode: () => {
        setPwCodeMode(false);
        setPasswordSet(true);
        state.setLicenseError('');
      }
    });
  }

  // ====================================
  // App Principal
  // ====================================
  return /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen bg-gradient-to-br from-orange-50 via-red-50 to-pink-50"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-col lg:flex-row min-h-screen"
  }, encolhido && /*#__PURE__*/React.createElement("div", {
    // Painel encolhido (computador): faixa estreita com o botão para abrir
    className: "hidden lg:flex flex-col items-center gap-3 bg-white shadow-2xl pt-4",
    style: { width: 52, flex: '0 0 52px' },
    "data-painel-faixa": "1"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: alternarPainel,
    title: naVenda ? "Mostrar o painel (empresa e resumo do evento)" : "Mostrar o painel",
    "aria-label": "Mostrar o painel lateral",
    className: "rounded-lg text-white shadow-md",
    style: { width: 36, height: 36, background: 'linear-gradient(135deg,#ea580c,#dc2626)', fontSize: 18, lineHeight: '36px' }
  }, "\u00BB"), /*#__PURE__*/React.createElement("div", {
    className: "text-xs font-semibold text-gray-500",
    style: { writingMode: 'vertical-rl', transform: 'rotate(180deg)', letterSpacing: '.08em' }
  }, naVenda ? "Painel" : "Resumo e empresa")), /*#__PURE__*/React.createElement("div", {
    className: `lg:w-96 bg-white shadow-2xl overflow-y-auto ${state.activeTab === 'config' ? 'block' : 'hidden'} ${encolhido ? 'lg:hidden' : 'lg:block'} pb-20 lg:pb-0 mobile-nav-spacer`,
    "data-painel": encolhido ? 'encolhido' : 'aberto'
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "lg:hidden w-full text-left px-4 py-3 bg-orange-50 text-orange-700 font-semibold text-sm border-b border-orange-100",
    onClick: () => window.TabOrder && window.TabOrder.abrir(),
    "data-testid": "abrir-reordenar"
  }, "\u21C5 Reordenar o menu de baixo"), /*#__PURE__*/React.createElement("div", {
    className: "p-6 bg-gradient-to-br from-orange-600 to-red-600 text-white relative"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: alternarPainel,
    title: "Encolher o painel para aumentar a tela",
    "aria-label": "Encolher o painel lateral",
    className: "hidden lg:flex items-center justify-center rounded-lg text-white",
    style: { position: 'absolute', top: 8, right: 8, width: 30, height: 30, background: 'rgba(255,255,255,.18)', fontSize: 18, zIndex: 2 }
  }, "\u00AB"), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative group"
  }, companyLogo ? /*#__PURE__*/React.createElement("div", {
    className: "relative"
  }, /*#__PURE__*/React.createElement("img", {
    src: companyLogo,
    alt: "Logo da Empresa",
    className: "w-20 h-20 rounded-full object-cover bg-white shadow-xl ring-4 ring-white/30"
  }), /*#__PURE__*/React.createElement("button", {
    onClick: handleRemoveLogo,
    className: "absolute -top-1 -right-1 w-7 h-7 bg-red-500 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg hover:bg-red-600",
    title: "Remover logo"
  }, "\u2715")) : /*#__PURE__*/React.createElement("label", {
    htmlFor: "logoUpload",
    className: "w-20 h-20 rounded-full border-2 border-dashed border-white/50 flex items-center justify-center cursor-pointer hover:bg-white/10 transition-all hover:border-white",
    title: "Clique para adicionar logo da empresa"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-3xl"
  }, "\uD83C\uDFE2")), /*#__PURE__*/React.createElement("input", {
    id: "logoUpload",
    type: "file",
    accept: "image/*",
    onChange: handleLogoUpload,
    className: "hidden"
  })), /*#__PURE__*/React.createElement("div", { style: { minWidth: 0 } }, /*#__PURE__*/React.createElement("style", null, "@media (max-width: 340px) { .marca-painel img { display: none; } }"), /*#__PURE__*/React.createElement("div", {
    // Marca Precificador.app (dez/2026): ícone do app + nome; o círculo à esquerda continua sendo o logo da empresa do usuário.
    // div com papel de título (e não h1): o mobile-optimizations.css força 20-24 px em todo h1 e o nome passava da largura no celular
    role: "heading",
    "aria-level": 1,
    className: "font-bold marca-painel",
    "data-testid": "marca-nome",
    style: { display: 'flex', alignItems: 'center', gap: 7, fontSize: 'clamp(17px, 5.2vw, 22px)', lineHeight: 1.15, letterSpacing: '-0.01em', whiteSpace: 'nowrap', margin: 0 }
  }, /*#__PURE__*/React.createElement("img", {
    src: "assets/marca/icone-192.png?v=1",
    alt: "",
    width: 26,
    height: 26,
    "data-testid": "marca-icone",
    style: { width: 26, height: 26, borderRadius: 7, flex: 'none', boxShadow: '0 2px 6px rgba(0,0,0,.2)' }
  }), /*#__PURE__*/React.createElement("span", null, "Precificador", /*#__PURE__*/React.createElement("span", {
    style: { color: '#fed7aa' }
  }, ".app"))), /*#__PURE__*/React.createElement("p", {
    className: "text-orange-100 text-sm"
  }, "Pre\xE7o certo para eventos e churrasco \xB7 v", APP_VERSION)))), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2"
  }, (() => {
    const currentPlan = window.ConfigHelper?.getCurrentPlan() || 'offline';
    const planConfig = {
      offline: {
        icon: '💾',
        label: 'OFFLINE',
        subtitle: 'R$ 19,90/mês',
        gradient: 'from-gray-500 to-gray-600'
      },
      standard: {
        icon: '☁️',
        label: 'STANDARD',
        subtitle: 'R$ 49,90/mês',
        gradient: 'from-blue-500 to-blue-600'
      },
      premium: {
        icon: '⭐',
        label: 'PREMIUM',
        subtitle: 'R$ 69,90/mês',
        gradient: 'from-purple-500 to-purple-600'
      }
    };
    const plan = planConfig[currentPlan] || planConfig.offline;
    return /*#__PURE__*/React.createElement("div", {
      className: `flex items-center gap-2 px-3 py-2 rounded-lg bg-gradient-to-r ${plan.gradient} text-white shadow-lg`
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-base"
    }, plan.icon), /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-xs font-bold uppercase"
    }, plan.label), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] opacity-90"
    }, window.isNativeApp && window.isNativeApp() ? '' : plan.subtitle)));
  })(), state.licenseValid && /*#__PURE__*/React.createElement("button", {
    onClick: handleOpenLicenseModal,
    className: "flex items-center gap-2 px-3 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-600 text-white shadow-lg hover:shadow-xl hover:from-amber-600 hover:to-yellow-700 transition-all cursor-pointer",
    title: "Clique para alterar licen\xE7a"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-base"
  }, "\uD83D\uDD12"), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-col"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-xs font-bold uppercase"
  }, "LICENCIADO"), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] opacity-90 truncate max-w-[120px]"
  }, state.licensedTo), state.licenseExpiry && /*#__PURE__*/React.createElement("span", {
    className: "text-[9px] opacity-75 mt-0.5"
  }, new Date(state.licenseExpiry).getFullYear() >= new Date().getFullYear() + 50 ? "\u267E\uFE0F Vital\xEDcia" : "At\xE9 " + new Date(state.licenseExpiry).toLocaleDateString('pt-BR')))))), /*#__PURE__*//*#__PURE__*/React.createElement("details", {
    className: "cfg-menu mx-4 my-3 rounded-lg border-2 border-orange-200 bg-white",
    open: (() => { try { return localStorage.getItem('ui_cfg_menu_aberto') === '1'; } catch (e) { return false; } })(),
    onToggle: e => { try { localStorage.setItem('ui_cfg_menu_aberto', e.currentTarget.open ? '1' : '0'); } catch (x) {} }
  }, /*#__PURE__*/React.createElement("summary", {
    style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "9px 12px", cursor: "pointer", color: "#c2410c", fontSize: 14, fontWeight: 700, userSelect: "none" }
  }, "\u2699\uFE0F Configura\xE7\xF5es e ferramentas", /*#__PURE__*/React.createElement("span", {
    className: "cfg-chev",
    style: { transition: "transform .15s" }
  }, "\u25BE")), /*#__PURE__*/React.createElement("div", {
    style: { padding: "0 6px 6px", borderTop: "1px solid #fed7aa" }
  }, /*#__PURE__*/React.createElement("div", {
    role: "button",
    className: "hover:bg-orange-50",
    onClick: () => window.openPricingSettings && window.openPricingSettings(),
    style: { display:"flex",alignItems:"center",gap:8,padding:"9px 12px",borderRadius:8,fontSize:14,fontWeight:600,cursor:"pointer",textDecoration:"none", color: "#c2410c" }
  }, "\uD83D\uDCCA Custos da empresa (impostos, taxas, lucro)"), /*#__PURE__*/React.createElement("div", {
    role: "button",
    className: "hover:bg-orange-50",
    onClick: () => window.openDepreciation && window.openDepreciation(),
    style: { display:"flex",alignItems:"center",gap:8,padding:"9px 12px",borderRadius:8,fontSize:14,fontWeight:600,cursor:"pointer",textDecoration:"none", color: "#c2410c" }
  }, "\uD83E\uDDEE Deprecia\xE7\xE3o de equipamentos"), /*#__PURE__*/React.createElement("div", {
    role: "button",
    className: "hover:bg-orange-50",
    onClick: () => window.openChangePassword && window.openChangePassword(),
    style: { display:"flex",alignItems:"center",gap:8,padding:"9px 12px",borderRadius:8,fontSize:14,fontWeight:600,cursor:"pointer",textDecoration:"none", color: "#c2410c" }
  }, "\uD83D\uDD11 Alterar senha"), window.Equipe && window.Equipe.souDono() && /*#__PURE__*/React.createElement("div", {
    role: "button",
    className: "hover:bg-orange-50",
    onClick: () => window.openEquipe && window.openEquipe(),
    style: { display:"flex",alignItems:"center",gap:8,padding:"9px 12px",borderRadius:8,fontSize:14,fontWeight:600,cursor:"pointer",textDecoration:"none", color: "#c2410c" }
  }, "\uD83D\uDC65 Equipe (acesso de outras pessoas)"), window.Equipe && !window.Equipe.souDono() && /*#__PURE__*/React.createElement("div", {
    style: { display:"flex",alignItems:"center",gap:8,padding:"9px 12px",fontSize:13,color: "#6b7280" }
  }, "\uD83D\uDC64 Voc\xEA entrou como ", window.Equipe.rotulo()), /*#__PURE__*/React.createElement("div", {
    role: "button",
    className: "hover:bg-orange-50",
    onClick: () => window.openOfflineData && window.openOfflineData(),
    style: { display:"flex",alignItems:"center",gap:8,padding:"9px 12px",borderRadius:8,fontSize:14,fontWeight:600,cursor:"pointer",textDecoration:"none", color: "#c2410c" }
  }, "\uD83D\uDCBE Dados deste computador (backup)"), /*#__PURE__*/React.createElement("div", {
    role: "button",
    className: "hover:bg-orange-50",
    onClick: () => {
      if (window.ConfigHelper) { window.ConfigHelper._cachedPlan = null; window.ConfigHelper._cacheTime = null; }
      if (window.ConfigHelper && !window.ConfigHelper.hasFeatureAccess('whatsapp')) { alert('📱 O envio de propostas pelo WhatsApp é do plano PREMIUM.'); return; }
      state.setActiveTab('whatsapp');
      try { window.scrollTo(0, 0); } catch (e) {}
    },
    "data-tab": "whatsapp",
    style: { display:"flex",alignItems:"center",gap:8,padding:"9px 12px",borderRadius:8,fontSize:14,fontWeight:600,cursor:"pointer",textDecoration:"none", color: "#15803d" }
  }, "\uD83D\uDCF1 WhatsApp (envio de propostas)"), /*#__PURE__*/React.createElement("div", {
    role: "button",
    className: "hover:bg-orange-50",
    onClick: () => { window.location.href = window.supportMailto ? window.supportMailto() : 'mailto:rafael.oliveira.azambuja@gmail.com'; },
    style: { display:"flex",alignItems:"center",gap:8,padding:"9px 12px",borderRadius:8,fontSize:14,fontWeight:600,cursor:"pointer",textDecoration:"none", color: "#c2410c" }
  }, "\u2709\uFE0F Falar com o suporte"), /*#__PURE__*/React.createElement("a", {
    // Instagram do app (dez/2026): dicas de preço e novidades. Abre fora do app (Safari no iPhone)
    href: "https://www.instagram.com/precificador.app/",
    target: "_blank",
    rel: "noopener noreferrer",
    className: "hover:bg-orange-50",
    "data-testid": "instagram-app",
    style: { display:"flex",alignItems:"center",gap:8,padding:"9px 12px",borderRadius:8,fontSize:14,fontWeight:600,cursor:"pointer",textDecoration:"none", color: "#c2410c" }
  }, "\uD83D\uDCF8 Instagram @precificador.app (dicas e novidades)"))), /*#__PURE__*/React.createElement("div", {
    className: "p-4 border-t border-gray-200 bg-blue-50"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-lg p-4 shadow-md border-2 border-blue-200"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-start gap-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-3xl"
  }, "\uD83D\uDCD6"), /*#__PURE__*/React.createElement("div", {
    className: "flex-1"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-bold text-gray-900 mb-1"
  }, "Manual do Usu\xE1rio"), /*#__PURE__*/React.createElement("p", {
    className: "text-sm text-gray-600 mb-3"
  }, "Guia completo com instru\xE7\xF5es detalhadas sobre todas as funcionalidades do sistema."), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, !(window.isNativeApp && window.isNativeApp()) && /*#__PURE__*/React.createElement("button", {
    onClick: async () => {
      try {
        // Converter e baixar como PDF
        if (!window.MarkdownToPDF) {
          alert('Carregando conversor de PDF...');
          return;
        }
        const converter = new window.MarkdownToPDF();
        const result = await converter.downloadManualAsPDF();
        if (!result.success) {
          alert('Erro ao gerar PDF: ' + result.error);
        }
      } catch (error) {
        console.error('Erro ao gerar PDF:', error);
        alert('Erro ao gerar PDF. Tente novamente.');
      }
    },
    className: "flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-blue-800 transition-all shadow-md hover:shadow-lg"
  }, /*#__PURE__*/React.createElement("svg", {
    className: "w-5 h-5",
    fill: "none",
    stroke: "currentColor",
    viewBox: "0 0 24 24"
  }, /*#__PURE__*/React.createElement("path", {
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeWidth: 2,
    d: "M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
  })), "PDF"), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      // Abre o manual num leitor dentro do app (no iPhone, abrir o .md em nova aba não funciona)
      if (window.openManualViewer) window.openManualViewer();else window.open('/MANUAL-DO-USUARIO.md', '_blank');
    },
    className: "flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-lg font-semibold hover:from-gray-700 hover:to-gray-800 transition-all shadow-md hover:shadow-lg"
  }, /*#__PURE__*/React.createElement("svg", {
    className: "w-5 h-5",
    fill: "none",
    stroke: "currentColor",
    viewBox: "0 0 24 24"
  }, /*#__PURE__*/React.createElement("path", {
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeWidth: 2,
    d: "M15 12a3 3 0 11-6 0 3 3 0 016 0z"
  }), /*#__PURE__*/React.createElement("path", {
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeWidth: 2,
    d: "M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
  })), "Ver")))))), !(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) && /*#__PURE__*/React.createElement("div", {
    className: "lg:hidden p-4 border-t border-gray-200 bg-gradient-to-br from-green-50 to-emerald-50"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-lg p-4 shadow-md border-2 border-green-300"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-start gap-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-3xl"
  }, "\uD83D\uDCF1"), /*#__PURE__*/React.createElement("div", {
    className: "flex-1"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-bold text-gray-900 mb-1"
  }, "Instalar como App"), /*#__PURE__*/React.createElement("p", {
    className: "text-sm text-gray-600 mb-3"
  }, "Use como aplicativo nativo! Adicione \xE0 tela inicial do seu celular."), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      const instructions = document.getElementById('pwa-instructions');
      if (instructions) {
        instructions.classList.toggle('hidden');
      }
    },
    className: "w-full flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg font-semibold hover:from-green-700 hover:to-emerald-700 transition-all shadow-md hover:shadow-lg mb-3"
  }, /*#__PURE__*/React.createElement("svg", {
    className: "w-5 h-5",
    fill: "none",
    stroke: "currentColor",
    viewBox: "0 0 24 24"
  }, /*#__PURE__*/React.createElement("path", {
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeWidth: 2,
    d: "M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
  })), "Ver Instru\xE7\xF5es"), /*#__PURE__*/React.createElement("div", {
    id: "pwa-instructions",
    className: "hidden space-y-3 text-sm"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-gray-50 p-3 rounded-lg border border-gray-200"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 mb-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-lg"
  }, "\uD83C\uDF4E"), /*#__PURE__*/React.createElement("span", {
    className: "font-bold text-gray-900"
  }, "iPhone/iPad")), /*#__PURE__*/React.createElement("ol", {
    className: "list-decimal list-inside space-y-1 text-gray-700 text-xs"
  }, /*#__PURE__*/React.createElement("li", null, "Abra no ", /*#__PURE__*/React.createElement("strong", null, "Safari")), /*#__PURE__*/React.createElement("li", null, "Toque em ", /*#__PURE__*/React.createElement("strong", null, "\uD83D\uDD17 Compartilhar"), " (barra inferior)"), /*#__PURE__*/React.createElement("li", null, "Role e toque ", /*#__PURE__*/React.createElement("strong", null, "\"Adicionar \xE0 Tela de In\xEDcio\"")), /*#__PURE__*/React.createElement("li", null, "Confirme tocando ", /*#__PURE__*/React.createElement("strong", null, "\"Adicionar\"")))), /*#__PURE__*/React.createElement("div", {
    className: "bg-gray-50 p-3 rounded-lg border border-gray-200"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 mb-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-lg"
  }, "\uD83E\uDD16"), /*#__PURE__*/React.createElement("span", {
    className: "font-bold text-gray-900"
  }, "Android")), /*#__PURE__*/React.createElement("ol", {
    className: "list-decimal list-inside space-y-1 text-gray-700 text-xs"
  }, /*#__PURE__*/React.createElement("li", null, "Abra no ", /*#__PURE__*/React.createElement("strong", null, "Chrome")), /*#__PURE__*/React.createElement("li", null, "Toque no menu ", /*#__PURE__*/React.createElement("strong", null, "\u22EE"), " (canto superior)"), /*#__PURE__*/React.createElement("li", null, "Selecione ", /*#__PURE__*/React.createElement("strong", null, "\"Adicionar \xE0 tela inicial\"")), /*#__PURE__*/React.createElement("li", null, "Confirme tocando ", /*#__PURE__*/React.createElement("strong", null, "\"Adicionar\"")))), /*#__PURE__*/React.createElement("div", {
    className: "bg-green-50 p-3 rounded-lg border border-green-200"
  }, /*#__PURE__*/React.createElement("p", {
    className: "font-semibold text-green-900 text-xs mb-1"
  }, "\u2728 Vantagens:"), /*#__PURE__*/React.createElement("ul", {
    className: "text-green-800 text-xs space-y-0.5"
  }, /*#__PURE__*/React.createElement("li", null, "\u2022 Abre em tela cheia"), /*#__PURE__*/React.createElement("li", null, "\u2022 Mais r\xE1pido de acessar"), /*#__PURE__*/React.createElement("li", null, "\u2022 Funciona offline"), /*#__PURE__*/React.createElement("li", null, "\u2022 Parece app nativo")))))))), /*#__PURE__*/React.createElement("div", {
    className: "p-4 border-t border-gray-200"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setIsCompanyExpanded(!state.isCompanyExpanded),
    className: "w-full flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement(Icon, {
    type: "building",
    className: "w-5 h-5 text-orange-600"
  }), /*#__PURE__*/React.createElement("span", {
    className: "font-semibold text-gray-900"
  }, "Dados da Empresa")), /*#__PURE__*/React.createElement(Icon, {
    type: state.isCompanyExpanded ? "chevron-up" : "chevron-down",
    className: "w-5 h-5 text-gray-400"
  })), state.isCompanyExpanded && /*#__PURE__*/React.createElement("div", {
    className: "mt-4 space-y-3"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "block text-sm font-medium text-gray-700 mb-1"
  }, "Nome da Empresa"), /*#__PURE__*/React.createElement("input", {
    type: "text",
    value: state.proposalData.companyName,
    onChange: e => state.setProposalData({
      ...state.proposalData,
      companyName: e.target.value
    }),
    className: "w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500",
    placeholder: "Sua Empresa"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "block text-sm font-medium text-gray-700 mb-1"
  }, "Telefone"), /*#__PURE__*/React.createElement("input", {
    type: "tel",
    value: state.proposalData.companyPhone,
    onChange: e => {
      const masked = window.applyPhoneMask ? window.applyPhoneMask(e.target.value) : e.target.value;
      state.setProposalData({
        ...state.proposalData,
        companyPhone: masked
      });
    },
    className: "w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500",
    placeholder: "(00) 00000-0000",
    maxLength: "15"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "block text-sm font-medium text-gray-700 mb-1"
  }, "Email"), /*#__PURE__*/React.createElement("input", {
    type: "email",
    value: state.proposalData.companyEmail,
    onChange: e => state.setProposalData({
      ...state.proposalData,
      companyEmail: e.target.value
    }),
    className: "w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500",
    placeholder: "contato@empresa.com"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "block text-sm font-medium text-gray-700 mb-1"
  }, "Endere\xE7o"), /*#__PURE__*/React.createElement("textarea", {
    value: state.proposalData.companyAddress,
    onChange: e => state.setProposalData({
      ...state.proposalData,
      companyAddress: e.target.value
    }),
    className: "w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500",
    placeholder: "Endere\xE7o da empresa",
    rows: "2"
  })), window.MarketingAgent && window.MarketingAgent.Painel ? /*#__PURE__*/React.createElement(window.MarketingAgent.Painel, null) : null, window.PixSinal && window.PixSinal.Painel ? /*#__PURE__*/React.createElement(window.PixSinal.Painel, null) : null, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "block text-sm font-medium text-gray-700 mb-1"
  }, "\uD83D\uDCD6 Hist\xF3ria da Empresa"), /*#__PURE__*/React.createElement("textarea", {
    value: state.proposalData.companyHistory || '',
    onChange: e => state.setProposalData({
      ...state.proposalData,
      companyHistory: e.target.value
    }),
    className: "w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500",
    placeholder: "Conte a hist\xF3ria e trajet\xF3ria da sua empresa...",
    rows: "3"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "block text-sm font-medium text-gray-700 mb-1"
  }, "\uD83C\uDFAF Miss\xE3o"), /*#__PURE__*/React.createElement("textarea", {
    value: state.proposalData.companyMission || '',
    onChange: e => state.setProposalData({
      ...state.proposalData,
      companyMission: e.target.value
    }),
    className: "w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500",
    placeholder: "Qual \xE9 a miss\xE3o da sua empresa?",
    rows: "2"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "block text-sm font-medium text-gray-700 mb-1"
  }, "\uD83D\uDD2D Vis\xE3o"), /*#__PURE__*/React.createElement("textarea", {
    value: state.proposalData.companyVision || '',
    onChange: e => state.setProposalData({
      ...state.proposalData,
      companyVision: e.target.value
    }),
    className: "w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500",
    placeholder: "Onde a empresa quer chegar?",
    rows: "2"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "block text-sm font-medium text-gray-700 mb-1"
  }, "\uD83D\uDC8E Valores"), /*#__PURE__*/React.createElement("textarea", {
    value: state.proposalData.companyValues || '',
    onChange: e => state.setProposalData({
      ...state.proposalData,
      companyValues: e.target.value
    }),
    className: "w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500",
    placeholder: "Quais s\xE3o os valores que guiam a empresa?",
    rows: "3"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "block text-sm font-medium text-gray-700 mb-1"
  }, "\u2B50 Motiva\xE7\xE3o / Diferenciais"), /*#__PURE__*/React.createElement("textarea", {
    value: state.proposalData.companyMotivation || '',
    onChange: e => state.setProposalData({
      ...state.proposalData,
      companyMotivation: e.target.value
    }),
    className: "w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500",
    placeholder: "O que motiva a empresa? Quais s\xE3o os diferenciais?",
    rows: "3"
  })), /*#__PURE__*/React.createElement("div", {
    className: "border-t pt-4 mt-4"
  }, /*#__PURE__*/React.createElement("h4", {
    className: "text-sm font-semibold text-gray-700 mb-3"
  }, "\uD83D\uDCF8 Galeria de Fotos da Empresa"), /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-gray-500 mb-3"
  }, "Adicione at\xE9 3 fotos que poder\xE3o ser usadas nas propostas"), /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "block text-xs font-medium text-gray-600 mb-1"
  }, "Foto 1 - Principal"), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-3 items-start"
  }, /*#__PURE__*/React.createElement("input", {
    type: "file",
    accept: "image/*",
    onChange: e => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = event => {
          const img = new Image();
          img.src = event.target.result;
          img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;
            const maxWidth = 800;
            if (width > maxWidth) {
              height = height * maxWidth / width;
              width = maxWidth;
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            const compressed = canvas.toDataURL('image/jpeg', 0.7);
            // Atualização funcional: duas fotos enviadas em seguida não se sobrescrevem
            state.setProposalData(prev => ({
              ...prev,
              companyPhoto1: compressed
            }));
          };
        };
        reader.readAsDataURL(file);
      }
    },
    className: "flex-1 text-sm"
  }), state.proposalData.companyPhoto1 && /*#__PURE__*/React.createElement("div", {
    className: "relative"
  }, /*#__PURE__*/React.createElement("img", {
    src: state.proposalData.companyPhoto1,
    alt: "Foto 1",
    className: "w-16 h-16 object-cover rounded border"
  }), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setProposalData({
      ...state.proposalData,
      companyPhoto1: null
    }),
    className: "absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600"
  }, "\xD7")))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "block text-xs font-medium text-gray-600 mb-1"
  }, "Foto 2 - Ambiente/Equipe"), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-3 items-start"
  }, /*#__PURE__*/React.createElement("input", {
    type: "file",
    accept: "image/*",
    onChange: e => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = event => {
          const img = new Image();
          img.src = event.target.result;
          img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;
            const maxWidth = 800;
            if (width > maxWidth) {
              height = height * maxWidth / width;
              width = maxWidth;
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            const compressed = canvas.toDataURL('image/jpeg', 0.7);
            // Atualização funcional: duas fotos enviadas em seguida não se sobrescrevem
            state.setProposalData(prev => ({
              ...prev,
              companyPhoto2: compressed
            }));
          };
        };
        reader.readAsDataURL(file);
      }
    },
    className: "flex-1 text-sm"
  }), state.proposalData.companyPhoto2 && /*#__PURE__*/React.createElement("div", {
    className: "relative"
  }, /*#__PURE__*/React.createElement("img", {
    src: state.proposalData.companyPhoto2,
    alt: "Foto 2",
    className: "w-16 h-16 object-cover rounded border"
  }), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setProposalData({
      ...state.proposalData,
      companyPhoto2: null
    }),
    className: "absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600"
  }, "\xD7")))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "block text-xs font-medium text-gray-600 mb-1"
  }, "Foto 3 - Produtos/Servi\xE7os"), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-3 items-start"
  }, /*#__PURE__*/React.createElement("input", {
    type: "file",
    accept: "image/*",
    onChange: e => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = event => {
          const img = new Image();
          img.src = event.target.result;
          img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;
            const maxWidth = 800;
            if (width > maxWidth) {
              height = height * maxWidth / width;
              width = maxWidth;
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            const compressed = canvas.toDataURL('image/jpeg', 0.7);
            // Atualização funcional: duas fotos enviadas em seguida não se sobrescrevem
            state.setProposalData(prev => ({
              ...prev,
              companyPhoto3: compressed
            }));
          };
        };
        reader.readAsDataURL(file);
      }
    },
    className: "flex-1 text-sm"
  }), state.proposalData.companyPhoto3 && /*#__PURE__*/React.createElement("div", {
    className: "relative"
  }, /*#__PURE__*/React.createElement("img", {
    src: state.proposalData.companyPhoto3,
    alt: "Foto 3",
    className: "w-16 h-16 object-cover rounded border"
  }), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setProposalData({
      ...state.proposalData,
      companyPhoto3: null
    }),
    className: "absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600"
  }, "\xD7")))))), /*#__PURE__*/React.createElement("div", {
    className: "border-t pt-4 mt-4"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: async () => {
      console.log('🔍 [Botão Salvar] Verificando window.companyManager...');
      console.log('🔍 [Botão Salvar] window.companyManager:', window.companyManager);
      console.log('🔍 [Botão Salvar] window.CompanyManager:', window.CompanyManager);

      // Usar ManagerHelper para pegar o manager correto (backend > local)
      const companyManager = window.ManagerHelper?.getCompanyManager() || window.PrecificacaoAPI?.companyManager || window.companyManager;
      if (companyManager) {
        try {
          console.log('💾 [Botão Salvar] Salvando dados:', state.proposalData);
          await companyManager.saveCompanyData(state.proposalData);
          // Divulgação (Instagram, WhatsApp, página de orçamento): salva junto, se o chef mexeu nela
          try {
            if (window.MarketingAgent && window.MarketingAgent.salvarPainel) await window.MarketingAgent.salvarPainel();
          } catch (eDiv) {
            alert('⚠️ Dados da empresa salvos, mas a divulgação não: ' + ((eDiv && eDiv.message) || 'tente de novo') + '.');
            return;
          }
          // Chave PIX do sinal: salva junto, se o chef mexeu nela
          try {
            if (window.PixSinal && window.PixSinal.salvarPainel) await window.PixSinal.salvarPainel();
          } catch (ePix) {
            alert('⚠️ Dados da empresa salvos, mas a chave PIX não: ' + ((ePix && ePix.message) || 'tente de novo') + '.');
            return;
          }
          (window.avisarSucesso || alert)('✅ Dados da empresa salvos com sucesso!');
        } catch (error) {
          console.error('❌ [Botão Salvar] Erro ao salvar:', error);
          alert('❌ Erro ao salvar: ' + error.message);
        }
      } else {
        console.error('❌ [Botão Salvar] CompanyManager não está disponível!');
        console.error('❌ [Botão Salvar] window.CompanyManager:', window.CompanyManager);
        alert('⚠️ CompanyManager não está disponível.\n\nVerifique o Console (F12) para mais detalhes.');
      }
    },
    className: "w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
  }, /*#__PURE__*/React.createElement("svg", {
    className: "w-5 h-5",
    fill: "none",
    stroke: "currentColor",
    viewBox: "0 0 24 24"
  }, /*#__PURE__*/React.createElement("path", {
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeWidth: 2,
    d: "M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"
  })), "\uD83D\uDCBE Salvar Dados da Empresa"), /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-gray-500 mt-2 text-center"
  }, "Os dados ser\xE3o automaticamente usados em todas as novas propostas")))), state.activeTab !== 'calendar' && state.activeTab !== 'pipeline' && state.activeTab !== 'stock' && state.activeTab !== 'sales' && state.activeTab !== 'finance' && state.activeTab !== 'reports' && /*#__PURE__*/React.createElement(CostsSummary, {
    categoryStats: categoryStats,
    supportCost: costs?.supportCost || 0,
    laborCost: costs?.laborCost || 0,
    transportCost: costs?.transportCost || 0,
    subtotal: costs?.subtotal || 0,
    subtotalWithMargin: costs?.subtotalWithMargin || 0,
    totalCost: costs?.totalCost || 0,
    pricePerPerson: costs?.pricePerPerson || 0,
    guests: state.guests,
    ingredientsCost: costs?.ingredientsCost || 0,
    menuCostTotal: costs?.menuCostTotal || 0,
    menuPriceTotal: costs?.menuPriceTotal || 0,
    menuPriceWithMargin: costs?.menuPriceWithMargin || 0,
    menuCostWithoutMargin: costs?.menuCostWithoutMargin || 0,
    totalWithMargin: costs?.totalWithMargin || 0,
    menuMarginAmount: costs?.menuMarginAmount || 0,
    monthsUntilEvent: costs?.monthsUntilEvent || 0,
    inflationMultiplier: costs?.inflationMultiplier || 1,
    inflationMonthlyPct: costs?.inflationMonthlyPct || 1,
    proteinSafetyPct: costs?.proteinSafetyPct || 0,
    proteinSafetyCost: costs?.proteinSafetyCost || 0,
    prepFee: costs?.prepFee || 0,
    clientSupplyOn: !!costs?.clientSupplyOn,
    clientSupplyCost: (costs?.clientItemsCost || 0) + (costs?.clientSupportCost || 0),
    hasActiveMenu: costs?.hasActiveMenu || false,
    additionalMarkupPercent: state.markupPercent || 0,
    additionalMarkupAmount: state.markupAmount || 0
  }), /*#__PURE__*/React.createElement("div", {
    className: "p-4"
  }, /*#__PURE__*/React.createElement(PasswordLock, {
    isLocked: state.isLocked,
    lockoutTime: state.lockoutTime ? new Date(state.lockoutTime) : null,
    passwordAttempts: state.passwordAttempts
  }))), /*#__PURE__*/React.createElement("div", {
    // No celular, a aba 'config' (botão Empresa) mostra só o painel da empresa:
    // esconde o conteúdo desta coluna, menos a barra de abas inferior (que mora aqui dentro)
    className: `flex-1 overflow-y-auto pb-20 lg:pb-0 mobile-nav-spacer ${state.activeTab === 'config' ? 'cfg-mobile' : ''}`
  }, /*#__PURE__*/React.createElement("style", null, "@media (max-width: 1023px) { .cfg-mobile { flex: 0 0 auto !important; padding-bottom: 0 !important; } .cfg-mobile > :not(.mobile-bottom-nav) { display: none !important; } .ev-hdr { padding: 12px 14px !important; margin-bottom: 12px !important; border-radius: 14px !important; } .ev-hdr .text-3xl { font-size: 22px !important; } .ev-hdr h2 { font-size: 18px !important; } .ev-hdr .w-8 { width: 22px !important; height: 22px !important; } .resumo-mob-bar { width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 10px; background: #fff; border: 1px solid #fed7aa; border-radius: 14px; padding: 12px 14px !important; min-height: 48px; font-weight: 700; color: #111827; box-shadow: 0 1px 4px rgba(0,0,0,.06); } .resumo-mob-bar b { color: #15803d; white-space: nowrap; } .resumo-mob-bar span:first-child { white-space: nowrap; } }"), /*#__PURE__*/React.createElement("div", {
    // Vendas no celular: menos margem para os botões ficarem grandes (o aparelho vira o caixa)
    className: state.activeTab === 'sales' ? "p-8 vnd-wrap" : "p-8"
  }, state.activeTab !== 'calendar' && state.activeTab !== 'pipeline' && state.activeTab !== 'sales' && state.activeTab !== 'finance' && state.activeTab !== 'reports' && (state.clientData?.name || state.eventName || state.guests > 0) && /*#__PURE__*/React.createElement("div", {
    className: "mb-6 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl shadow-lg p-6 text-white ev-hdr" + (abaDeEvento ? "" : " hidden lg:block")
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between flex-wrap gap-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-4 flex-1"
  }, /*#__PURE__*/React.createElement(Icon, {
    type: "calendar",
    className: "w-8 h-8"
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex-1"
  }, state.eventName && /*#__PURE__*/React.createElement("div", {
    className: "text-lg font-bold mb-2 text-blue-50"
  }, "\uD83D\uDCCB ", state.eventName), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-4 flex-wrap text-sm text-blue-100 mb-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "flex items-center gap-1"
  }, /*#__PURE__*/React.createElement(Icon, {
    type: "user",
    className: "w-4 h-4"
  }), state.guests, " convidados"), state.eventDate && /*#__PURE__*/React.createElement("span", {
    className: "flex items-center gap-1"
  }, /*#__PURE__*/React.createElement(Icon, {
    type: "calendar",
    className: "w-4 h-4"
  }), formatDate(state.eventDate)), state.eventLocation && /*#__PURE__*/React.createElement("span", {
    className: "flex items-center gap-1"
  }, /*#__PURE__*/React.createElement(Icon, {
    type: "map-pin",
    className: "w-4 h-4"
  }), "Local: ", state.eventLocation)), state.clientData?.name && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-blue-200 mb-1"
  }, "Cliente:"), /*#__PURE__*/React.createElement("h2", {
    className: "text-2xl font-bold"
  }, state.clientData.name)))), /*#__PURE__*/React.createElement("div", {
    className: "text-right"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-blue-100"
  }, "Custo por Pessoa"), /*#__PURE__*/React.createElement("div", {
    className: "text-3xl font-bold"
  }, formatCurrency(costs?.pricePerPerson || 0))))), abaDeEvento && /*#__PURE__*/React.createElement("div", {
    className: "lg:hidden mb-4"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "resumo-mob-bar",
    "data-resumo-mob": true,
    "aria-expanded": resumoMobAberto,
    onClick: alternarResumoMob
  }, /*#__PURE__*/React.createElement("span", null, "\uD83D\uDCCA Resumo do evento"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", null, formatCurrency(costs?.totalWithMargin || 0)), resumoMobAberto ? " \u25BE" : " \u25B8")), resumoMobAberto && /*#__PURE__*/React.createElement("div", {
    style: { marginTop: 8 }
  }, /*#__PURE__*/React.createElement(CostsSummary, {
    categoryStats: categoryStats,
    supportCost: costs?.supportCost || 0,
    laborCost: costs?.laborCost || 0,
    transportCost: costs?.transportCost || 0,
    subtotal: costs?.subtotal || 0,
    subtotalWithMargin: costs?.subtotalWithMargin || 0,
    totalCost: costs?.totalCost || 0,
    pricePerPerson: costs?.pricePerPerson || 0,
    guests: state.guests,
    ingredientsCost: costs?.ingredientsCost || 0,
    menuCostTotal: costs?.menuCostTotal || 0,
    menuPriceTotal: costs?.menuPriceTotal || 0,
    menuPriceWithMargin: costs?.menuPriceWithMargin || 0,
    menuCostWithoutMargin: costs?.menuCostWithoutMargin || 0,
    totalWithMargin: costs?.totalWithMargin || 0,
    menuMarginAmount: costs?.menuMarginAmount || 0,
    monthsUntilEvent: costs?.monthsUntilEvent || 0,
    inflationMultiplier: costs?.inflationMultiplier || 1,
    inflationMonthlyPct: costs?.inflationMonthlyPct || 1,
    proteinSafetyPct: costs?.proteinSafetyPct || 0,
    proteinSafetyCost: costs?.proteinSafetyCost || 0,
    prepFee: costs?.prepFee || 0,
    clientSupplyOn: !!costs?.clientSupplyOn,
    clientSupplyCost: (costs?.clientItemsCost || 0) + (costs?.clientSupportCost || 0),
    hasActiveMenu: costs?.hasActiveMenu || false,
    additionalMarkupPercent: state.markupPercent || 0,
    additionalMarkupAmount: state.markupAmount || 0,
    // celular: a lista linha a linha (categorias, apoio, mão de obra…) abre e fecha; os totais ficam à vista
    detalhesRecolhiveis: true
  }))), state.activeTab === 'config' && !(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) && /*#__PURE__*/React.createElement("div", {
    className: "lg:hidden mb-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-4 border-2 border-green-200 shadow-lg"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-start gap-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-3xl"
  }, "\uD83D\uDCF1"), /*#__PURE__*/React.createElement("div", {
    className: "flex-1"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "font-bold text-gray-900 mb-1"
  }, "Instalar como App"), /*#__PURE__*/React.createElement("p", {
    className: "text-sm text-gray-600 mb-3"
  }, "Use como aplicativo nativo! Adicione \xE0 tela inicial do seu celular."), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      const instructions = document.getElementById('pwa-instructions-mobile');
      if (instructions) {
        instructions.classList.toggle('hidden');
      }
    },
    className: "w-full flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg font-semibold hover:from-green-700 hover:to-emerald-700 transition-all shadow-md hover:shadow-lg mb-3"
  }, /*#__PURE__*/React.createElement("svg", {
    className: "w-5 h-5",
    fill: "none",
    stroke: "currentColor",
    viewBox: "0 0 24 24"
  }, /*#__PURE__*/React.createElement("path", {
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeWidth: 2,
    d: "M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
  })), "Ver Instru\xE7\xF5es"), state.activeTab !== 'whatsapp' && /*#__PURE__*/React.createElement("div", {
    id: "pwa-instructions-mobile",
    className: "hidden space-y-3 text-sm"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-white p-3 rounded-lg border border-gray-200 shadow-sm"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 mb-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-lg"
  }, "\uD83C\uDF4E"), /*#__PURE__*/React.createElement("span", {
    className: "font-bold text-gray-900"
  }, "iPhone/iPad")), /*#__PURE__*/React.createElement("ol", {
    className: "list-decimal list-inside space-y-1 text-gray-700 text-xs"
  }, /*#__PURE__*/React.createElement("li", null, "Abra no ", /*#__PURE__*/React.createElement("strong", null, "Safari")), /*#__PURE__*/React.createElement("li", null, "Toque em ", /*#__PURE__*/React.createElement("strong", null, "\uD83D\uDD17 Compartilhar"), " (barra inferior)"), /*#__PURE__*/React.createElement("li", null, "Role e toque ", /*#__PURE__*/React.createElement("strong", null, "\"Adicionar \xE0 Tela de In\xEDcio\"")), /*#__PURE__*/React.createElement("li", null, "Confirme tocando ", /*#__PURE__*/React.createElement("strong", null, "\"Adicionar\"")))), /*#__PURE__*/React.createElement("div", {
    className: "bg-white p-3 rounded-lg border border-gray-200 shadow-sm"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 mb-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-lg"
  }, "\uD83E\uDD16"), /*#__PURE__*/React.createElement("span", {
    className: "font-bold text-gray-900"
  }, "Android")), /*#__PURE__*/React.createElement("ol", {
    className: "list-decimal list-inside space-y-1 text-gray-700 text-xs"
  }, /*#__PURE__*/React.createElement("li", null, "Abra no ", /*#__PURE__*/React.createElement("strong", null, "Chrome")), /*#__PURE__*/React.createElement("li", null, "Toque no menu ", /*#__PURE__*/React.createElement("strong", null, "\u22EE"), " (canto superior)"), /*#__PURE__*/React.createElement("li", null, "Selecione ", /*#__PURE__*/React.createElement("strong", null, "\"Adicionar \xE0 tela inicial\"")), /*#__PURE__*/React.createElement("li", null, "Confirme tocando ", /*#__PURE__*/React.createElement("strong", null, "\"Adicionar\"")))), /*#__PURE__*/React.createElement("div", {
    className: "bg-green-50 p-3 rounded-lg border border-green-200"
  }, /*#__PURE__*/React.createElement("p", {
    className: "font-semibold text-green-900 text-xs mb-1"
  }, "\u2728 Vantagens:"), /*#__PURE__*/React.createElement("ul", {
    className: "text-green-800 text-xs space-y-0.5"
  }, /*#__PURE__*/React.createElement("li", null, "\u2022 Abre em tela cheia"), /*#__PURE__*/React.createElement("li", null, "\u2022 Mais r\xE1pido de acessar"), /*#__PURE__*/React.createElement("li", null, "\u2022 Funciona offline"), /*#__PURE__*/React.createElement("li", null, "\u2022 Parece app nativo")))))))), /*#__PURE__*/React.createElement("div", {
    className: "hidden lg:flex flex-wrap gap-2 mb-6 bg-white rounded-xl p-2 shadow-lg abas-desktop"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('calendar'),
    "data-tab": "calendar",
    className: `flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium text-sm transition ${state.activeTab === 'calendar' ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`
  }, "\uD83D\uDCC6 Agenda"), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('pipeline'),
    "data-tab": "pipeline",
    className: `flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium text-sm transition ${state.activeTab === 'pipeline' ? 'bg-gradient-to-r from-orange-600 to-red-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`
  }, "\uD83C\uDFAF Funil", window.CrmTaskBadge && /*#__PURE__*/React.createElement(window.CrmTaskBadge, null)), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('clients'),
    "data-tab": "clients",
    className: `flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium text-sm transition ${state.activeTab === 'clients' ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`
  }, /*#__PURE__*/React.createElement(Icon, {
    type: "users",
    className: "w-4 h-4"
  }), "Clientes"), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('events'),
    "data-tab": "events",
    className: `flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium text-sm transition ${state.activeTab === 'events' ? 'bg-gradient-to-r from-orange-600 to-red-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`
  }, "\uD83D\uDCC5 Eventos"), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('ingredients'),
    "data-tab": "ingredients",
    className: `flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium text-sm transition ${state.activeTab === 'ingredients' ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`
  }, /*#__PURE__*/React.createElement(Icon, {
    type: "database",
    className: "w-4 h-4"
  }), /*#__PURE__*/React.createElement("span", {
    className: "hidden sm:inline"
  }, "Ingredientes"), /*#__PURE__*/React.createElement("span", {
    className: "sm:hidden"
  }, "Ingred.")), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('dishes'),
    "data-tab": "dishes",
    className: `flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium text-sm transition ${state.activeTab === 'dishes' ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`
  }, "\uD83C\uDF7D\uFE0F Pratos"), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('menu'),
    "data-tab": "menu",
    className: `flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium text-sm transition ${state.activeTab === 'menu' ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`
  }, "\uD83D\uDCCB Card\xE1pio"), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('saved-menus'),
    "data-tab": "saved-menus",
    className: `flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium text-sm transition ${state.activeTab === 'saved-menus' ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`
  }, "\uD83D\uDCBE Salvos"), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('items'),
    "data-tab": "items",
    className: `flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium text-sm transition ${state.activeTab === 'items' ? 'bg-gradient-to-r from-orange-600 to-red-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`
  }, /*#__PURE__*/React.createElement(Icon, {
    type: "package",
    className: "w-4 h-4"
  }), /*#__PURE__*/React.createElement("span", {
    className: "hidden sm:inline"
  }, "Itens"), /*#__PURE__*/React.createElement("span", {
    className: "sm:hidden"
  }, "Itens")), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('support'),
    "data-tab": "support",
    className: `flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium text-sm transition ${state.activeTab === 'support' ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`
  }, /*#__PURE__*/React.createElement(Icon, {
    type: "settings",
    className: "w-4 h-4"
  }), "Apoio"), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('stock'),
    "data-tab": "stock",
    className: `flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium text-sm transition ${state.activeTab === 'stock' ? 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`
  }, "\uD83D\uDCE6 Estoque"), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('sales'),
    "data-tab": "sales",
    className: `flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium text-sm transition ${state.activeTab === 'sales' ? 'bg-gradient-to-r from-orange-600 to-red-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`
  }, "\uD83E\uDDFE Vendas"), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('finance'),
    "data-tab": "finance",
    className: `flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium text-sm transition ${state.activeTab === 'finance' ? 'bg-gradient-to-r from-emerald-600 to-green-700 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`
  }, "\uD83D\uDCB0 Financeiro"), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('reports'),
    "data-tab": "reports",
    className: `flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium text-sm transition ${state.activeTab === 'reports' ? 'bg-gradient-to-r from-indigo-600 to-blue-700 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`
  }, "\uD83D\uDCCA Relat\xF3rios"), /*#__PURE__*/React.createElement(ProposalTabButton, {
    isActive: state.activeTab === 'proposals',
    onClick: () => state.setActiveTab('proposals'),
    "data-tab": "proposals"
  }), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "abas-reordenar flex items-center px-2 py-2 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 text-sm",
    title: "Reordenar o menu",
    "aria-label": "Reordenar o menu",
    onClick: () => window.TabOrder && window.TabOrder.abrir()
  }, "\u21C5")), state.activeTab === 'ingredients' && /*#__PURE__*/React.createElement("div", {
    className: "space-y-6"
  }, /*#__PURE__*/React.createElement(IngredientsDatabase, {
    groupedIngredients: groupedIngredients,
    ingredientsInUse: ingredientsInUse,
    newIngredient: state.newIngredient,
    onNewIngredientChange: state.setNewIngredient,
    onAddIngredient: handleAddIngredient,
    editingIngredient: state.editingIngredient,
    onStartEditing: handleStartEditingIngredient,
    onEditingChange: state.setEditingIngredient,
    onSaveEditing: handleSaveEditingIngredient,
    onCancelEditing: handleCancelEditingIngredient,
    onDeleteIngredient: handleDeleteIngredient,
    onAddToEvent: handleAddToEvent
  })), state.activeTab === 'pipeline' && /*#__PURE__*/React.createElement(FeatureGate, {
    featureName: "crm",
    requiredPlan: "premium"
  }, /*#__PURE__*/React.createElement("div", null, window.PipelinePage && window.CRM ? /*#__PURE__*/React.createElement(window.PipelinePage, null) : /*#__PURE__*/React.createElement("div", {
    className: "rounded-lg shadow p-6 text-center",
    style: { background: '#fff' }
  }, "Carregando funil..."))), state.activeTab === 'calendar' && /*#__PURE__*/React.createElement("div", {
    className: "space-y-6"
  }, window.CalendarPage ? /*#__PURE__*/React.createElement(window.CalendarPage, null) : /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-lg shadow p-6 text-center"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-gray-600"
  }, "Carregando agenda..."))), state.activeTab === 'clients' && /*#__PURE__*/React.createElement("div", {
    className: "space-y-6"
  }, window.ClientsPage ? /*#__PURE__*/React.createElement(window.ClientsPage, null) : /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-lg shadow p-6 text-center"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-gray-600"
  }, "Carregando componente de Clientes..."))), state.activeTab === 'events' && /*#__PURE__*/React.createElement("div", {
    className: "space-y-6"
  }, window.EventsPage ? /*#__PURE__*/React.createElement(window.EventsPage, {
    eventData: {
      eventDate: state.eventDate,
      guests: state.guests,
      eventLocation: state.eventLocation,
      clientData: state.clientData,
      monthsUntilEvent: state.monthsUntilEvent,
      proteinSafetyPct: state.proteinSafetyPct,
      eventName: state.eventName
    },
    isSavingEvent: isSavingEvent,
    onSaveEvent: async eventName => {
      // Define o nome do evento no estado
      state.setEventName(eventName);
      // Salva diretamente passando o nome como parâmetro
      await handleSaveEvent(eventName);
    },
    onNewEvent: () => {
      // Usa o handler existente
      handleClearEvent();
    },
    onLoadEvent: handleLoadEvent,
    onUpdateEventData: updates => {
      // Atualiza campos do evento em tempo real
      if (updates.eventDate !== undefined) {
        state.setEventDate(updates.eventDate);
      }
      if (updates.guests !== undefined) {
        state.setGuests(updates.guests);
      }
      if (updates.eventLocation !== undefined) {
        state.setEventLocation(updates.eventLocation);
      }
      if (updates.clientData !== undefined) {
        state.setClientData(updates.clientData);
      }
      if (updates.monthsUntilEvent !== undefined) {
        state.setMonthsUntilEvent(updates.monthsUntilEvent);
      }
      if (updates.proteinSafetyPct !== undefined && state.setProteinSafetyPct) {
        state.setProteinSafetyPct(updates.proteinSafetyPct);
      }
      if (updates.eventName !== undefined) {
        state.setEventName(updates.eventName);
      }
    },
    costs: costs
  }) : /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-lg shadow p-6 text-center"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-gray-600"
  }, "Carregando componente de Eventos..."))), state.activeTab === 'stock' && /*#__PURE__*/React.createElement(FeatureGate, {
    featureName: "stock",
    requiredPlan: "premium"
  }, window.StockPage ? /*#__PURE__*/React.createElement(window.StockPage, {
    ingredients: state.ingredientsDatabase,
    support: state.support,
    base: supportBase
  }) : /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-lg shadow p-6 text-center"
  }, "Carregando estoque...")), state.activeTab === 'sales' && /*#__PURE__*/React.createElement(FeatureGate, {
    featureName: "sales",
    requiredPlan: "premium"
  }, window.VendasPage ? /*#__PURE__*/React.createElement(window.VendasPage, null) : /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-lg shadow p-6 text-center"
  }, "Carregando vendas...")), state.activeTab === 'finance' && /*#__PURE__*/React.createElement(FeatureGate, {
    featureName: "finance",
    requiredPlan: "premium"
  }, window.FinanceiroPage ? /*#__PURE__*/React.createElement(window.FinanceiroPage, null) : /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-lg shadow p-6 text-center"
  }, "Carregando financeiro...")), state.activeTab === 'reports' && /*#__PURE__*/React.createElement(FeatureGate, {
    featureName: "reports",
    requiredPlan: "premium"
  }, window.RelatoriosPage ? /*#__PURE__*/React.createElement(window.RelatoriosPage, {
    onIr: aba => state.setActiveTab(aba)
  }) : /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-lg shadow p-6 text-center"
  }, "Carregando relat\xF3rios...")), state.activeTab === 'items' && /*#__PURE__*/React.createElement("div", {
    className: "space-y-6"
  }, window.ClientSupplyPanel && /*#__PURE__*/React.createElement(window.ClientSupplyPanel, {
    value: state.clientSupply,
    onChange: v => state.setClientSupply && state.setClientSupply(v),
    itemsCalculated: costs?.itemsCalculated || [],
    support: supportItemsWithTotal,
    guests: state.guests,
    costs: costs
  }), window.EventStockPanel && /*#__PURE__*/React.createElement(window.EventStockPanel, {
    // O que o cliente compra/traz não sai do estoque
    items: (costs?.itemsCalculated || []).filter(it => !it.clientSupplied),
    eventId: state.currentEventId,
    eventName: state.eventName,
    ingredients: state.ingredientsDatabase,
    support: window.ClientSupply ? window.ClientSupply.filtrarApoio(supportItemsWithTotal, state.clientSupply) : supportItemsWithTotal,
    base: supportBase
  }), /*#__PURE__*/React.createElement(ItemsList, {
    groupedItems: groupedItems,
    categoryStats: categoryStats,
    guests: state.guests,
    onUpdateItem: handleUpdateItem,
    onDeleteItem: handleDeleteItem
  })), state.activeTab === 'support' && /*#__PURE__*/React.createElement("div", {
    className: "space-y-6"
  }, /*#__PURE__*/React.createElement(SupportList, {
    supportItems: supportItemsWithTotal,
    base: supportBase,
    clientSupplyOn: !!(state.clientSupply && state.clientSupply.enabled),
    onApplyKit: handleApplySupportKit,
    onSaveKit: handleSaveSupportKit,
    onDeleteKit: handleDeleteSupportKit,
    onResetAuto: handleResetSupportAuto,
    onUpdateItem: handleUpdateSupport,
    onDeleteItem: handleDeleteSupport,
    onAddToEvent: handleAddSupportToEvent,
    newSupport: state.newSupport,
    onNewSupportChange: state.setNewSupport,
    onAddSupport: handleAddSupport,
    editingSupport: state.editingSupport,
    onStartEditing: handleStartEditingSupport,
    onEditingChange: state.setEditingSupport,
    onSaveEditing: handleSaveEditingSupport,
    onCancelEditing: handleCancelEditingSupport
  }), /*#__PURE__*/React.createElement(TransportForm, {
    transport: state.transport,
    onTransportChange: state.setTransport,
    transportCost: costs?.transportCost || 0
  }), /*#__PURE__*/React.createElement(LaborForm, {
    labor: state.labor,
    onLaborChange: state.setLabor,
    laborCost: costs?.laborCost || 0
  })), state.activeTab === 'dishes' && /*#__PURE__*/React.createElement("div", {
    className: "space-y-6"
  }, window.FeatureGate ? /*#__PURE__*/React.createElement(window.FeatureGate, {
    featureName: "dishes"
  }, window.DishesPage ? /*#__PURE__*/React.createElement(window.DishesPage, { guests: state.guests }) : /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-lg shadow p-6 text-center"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-gray-600"
  }, "Carregando componente de Pratos..."))) : /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-lg shadow p-6 text-center"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-red-600"
  }, "\u26A0\uFE0F FeatureGate n\xE3o carregado"))), state.activeTab === 'menu' && /*#__PURE__*/React.createElement("div", {
    className: "space-y-6"
  }, window.MenuPage ? /*#__PURE__*/React.createElement(window.MenuPage, {
    state: state
  }) : /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-lg shadow p-6 text-center"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-gray-600"
  }, "Carregando componente de Card\xE1pio..."), /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-red-500 mt-2"
  }, "MenuPage n\xE3o encontrado no window"))), state.activeTab === 'saved-menus' && /*#__PURE__*/React.createElement("div", {
    className: "space-y-6"
  }, window.SavedMenusList ? /*#__PURE__*/React.createElement(window.SavedMenusList, null) : /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-lg shadow p-6 text-center"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-gray-600"
  }, "Carregando componente de Card\xE1pios Salvos..."), /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-red-500 mt-2"
  }, "SavedMenusList n\xE3o encontrado no window"))), state.activeTab === 'proposals' && /*#__PURE__*/React.createElement(FeatureGate, {
    featureName: "pdfExport",
    requiredPlan: "standard"
  }, /*#__PURE__*/React.createElement("div", {
    className: "space-y-6"
  }, showProposalBuilder ? /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-lg shadow p-6"
  }, window.ProposalBuilderSimple ? /*#__PURE__*/React.createElement(window.ProposalBuilderSimple, {
    proposal: editingProposal,
    prefill: editingProposal ? null : agentPrefill,
    key: agentPrefill ? 'agente' : 'normal',
    onSave: handleSaveProposal,
    onCancel: handleCancelProposal,
    eventData: {
      guests: state.guests,
      eventDate: state.eventDate,
      eventLocation: state.eventLocation,
      monthsUntilEvent: state.monthsUntilEvent,
      proteinSafetyPct: state.proteinSafetyPct,
      clientSupply: state.clientSupply,
      clientSupplyList: window.ClientSupply && costs ? window.ClientSupply.listaDoEvento(costs.itemsCalculated, supportItemsWithTotal, state.clientSupply) : null,
      clientData: state.clientData,
      proposalData: state.proposalData,
      eventName: state.eventName,
      costs: costs,
      linkedMenuId: state.linkedMenuId,
      linkedMenuName: state.linkedMenuName
    }
  }) : /*#__PURE__*/React.createElement("p", {
    className: "text-red-600"
  }, "ProposalBuilderSimple n\xE3o carregado")) : /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-lg shadow"
  }, window.ProposalList ? /*#__PURE__*/React.createElement(window.ProposalList, {
    onEdit: handleEditProposal
  }) : /*#__PURE__*/React.createElement("div", {
    className: "p-6 text-center"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-gray-600"
  }, "Carregando componente de Propostas..."))))), state.activeTab === 'whatsapp' && /*#__PURE__*/React.createElement("div", {
    className: "space-y-6"
  }, window.WhatsAppSettings ? /*#__PURE__*/React.createElement(window.WhatsAppSettings, null) : /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-lg shadow p-6 text-center"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-gray-600"
  }, "Carregando configurações WhatsApp...")))), state.showSaveDialog && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-white rounded-xl shadow-2xl max-w-md w-full p-6"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "text-2xl font-bold text-gray-800 mb-4"
  }, "\uD83D\uDCBE Salvar Evento"), /*#__PURE__*/React.createElement("div", {
    className: "space-y-4 mb-4"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "block text-sm font-medium text-gray-700 mb-2"
  }, "Nome do Evento *"), /*#__PURE__*/React.createElement("input", {
    type: "text",
    value: state.eventName,
    onChange: e => state.setEventName(e.target.value),
    className: "w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent",
    placeholder: "Ex: Casamento Jo\xE3o e Maria",
    autoFocus: true
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "block text-sm font-medium text-gray-700 mb-2"
  }, "Data do Evento"), /*#__PURE__*/React.createElement("input", {
    type: "date",
    value: state.eventDate,
    onChange: e => state.setEventDate(e.target.value),
    className: "w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "block text-sm font-medium text-gray-700 mb-2"
  }, "Local do Evento"), /*#__PURE__*/React.createElement("input", {
    type: "text",
    value: state.eventLocation,
    onChange: e => state.setEventLocation(e.target.value),
    className: "w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent",
    placeholder: "Ex: Sal\xE3o de Festas"
  }))), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-3"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      if (!state.eventName || state.eventName.trim() === '') {
        alert('⚠️ Por favor, digite um nome para o evento');
        return;
      }
      handleSaveEvent();
      state.setShowSaveDialog(false);
    },
    className: "flex-1 px-4 py-2 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg font-semibold hover:from-green-700 hover:to-green-800 transition"
  }, "\u2705 Salvar"), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setShowSaveDialog(false),
    className: "flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition"
  }, "\u274C Cancelar")))), state.showEventsList && /*#__PURE__*/React.createElement(SavedEventsList, {
    savedEvents: (window.savedEventsManager || window.PrecificacaoAPI?.eventManager)?.getSortedByDate?.() || [],
    currentEventId: state.currentEventId,
    onLoadEvent: handleLoadEvent,
    onDuplicateEvent: handleDuplicateEvent,
    onDeleteEvent: handleDeleteEvent,
    onExportEvents: handleExportEvents,
    onClose: () => state.setShowEventsList(false)
  }), window.ClientDetailHost && /*#__PURE__*/React.createElement(window.ClientDetailHost, null), /*#__PURE__*/React.createElement(AvisoSalvamento, {
    st: autoSalvar,
    temEvento: !!state.currentEventId,
    novoComDados: !state.currentEventId && (state.items || []).length > 0,
    aba: state.activeTab,
    onSalvar: () => handleSaveEvent()
  }), /*#__PURE__*/React.createElement("div", {
    className: "lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-2xl z-50 pb-[env(safe-area-inset-bottom)] mobile-bottom-nav"
  }, /*#__PURE__*/React.createElement("div", {
    className: "safe-bottom abas-mobile"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-around items-center py-1.5 px-1 border-b border-gray-100"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('calendar'),
    "data-tab": "calendar",
    className: `flex flex-col items-center justify-center px-1.5 py-1.5 rounded-lg transition-all flex-1 min-h-[44px] ${state.activeTab === 'calendar' ? 'text-orange-600 bg-orange-50' : 'text-gray-600'}`
  }, /*#__PURE__*/React.createElement("svg", {
    className: "w-4 h-4",
    fill: "none",
    stroke: "currentColor",
    viewBox: "0 0 24 24"
  }, /*#__PURE__*/React.createElement("path", {
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeWidth: 2,
    d: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
  })), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-medium mt-0.5"
  }, "Agenda")), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('pipeline'),
    "data-tab": "pipeline",
    className: `flex flex-col items-center justify-center px-1.5 py-1.5 rounded-lg transition-all flex-1 min-h-[44px] ${state.activeTab === 'pipeline' ? 'text-orange-600 bg-orange-50' : 'text-gray-600'}`
  }, /*#__PURE__*/React.createElement("svg", {
    className: "w-4 h-4",
    fill: "none",
    stroke: "currentColor",
    viewBox: "0 0 24 24"
  }, /*#__PURE__*/React.createElement("path", {
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeWidth: 2,
    d: "M3 4h18l-7 8v6l-4 2v-8L3 4z"
  })), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-medium mt-0.5"
  }, "Funil", window.CrmTaskBadge && /*#__PURE__*/React.createElement(window.CrmTaskBadge, null))), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('clients'),
    "data-tab": "clients",
    className: `flex flex-col items-center justify-center px-1.5 py-1.5 rounded-lg transition-all flex-1 min-h-[44px] ${state.activeTab === 'clients' ? 'text-orange-600 bg-orange-50' : 'text-gray-600'}`
  }, /*#__PURE__*/React.createElement("svg", {
    className: "w-4 h-4",
    fill: "none",
    stroke: "currentColor",
    viewBox: "0 0 24 24"
  }, /*#__PURE__*/React.createElement("path", {
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeWidth: 2,
    d: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
  })), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-medium mt-0.5"
  }, "Clientes")), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('events'),
    "data-tab": "events",
    className: `flex flex-col items-center justify-center px-1.5 py-1.5 rounded-lg transition-all flex-1 min-h-[44px] ${state.activeTab === 'events' ? 'text-orange-600 bg-orange-50' : 'text-gray-600'}`
  }, /*#__PURE__*/React.createElement("svg", {
    className: "w-4 h-4",
    fill: "none",
    stroke: "currentColor",
    viewBox: "0 0 24 24"
  }, /*#__PURE__*/React.createElement("path", {
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeWidth: 2,
    d: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
  })), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-medium mt-0.5"
  }, "Eventos")), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('ingredients'),
    "data-tab": "ingredients",
    className: `flex flex-col items-center justify-center px-1.5 py-1.5 rounded-lg transition-all flex-1 min-h-[44px] ${state.activeTab === 'ingredients' ? 'text-orange-600 bg-orange-50' : 'text-gray-600'}`
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-sm"
  }, "\uD83E\uDD55"), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-medium mt-0.5"
  }, "Ingred.")), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('stock'),
    "data-tab": "stock",
    className: `flex flex-col items-center justify-center px-1.5 py-1.5 rounded-lg transition-all flex-1 min-h-[44px] ${state.activeTab === 'stock' ? 'text-orange-600 bg-orange-50' : 'text-gray-600'}`
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-sm"
  }, "\uD83D\uDCE6"), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-medium mt-0.5"
  }, "Estoque")), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('dishes'),
    "data-tab": "dishes",
    className: `flex flex-col items-center justify-center px-1.5 py-1.5 rounded-lg transition-all flex-1 min-h-[44px] ${state.activeTab === 'dishes' ? 'text-orange-600 bg-orange-50' : 'text-gray-600'}`
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-sm"
  }, "\uD83C\uDF7D\uFE0F"), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-medium mt-0.5"
  }, "Pratos")), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('reports'),
    "data-tab": "reports",
    className: `flex flex-col items-center justify-center px-1.5 py-1.5 rounded-lg transition-all flex-1 min-h-[44px] ${state.activeTab === 'reports' ? 'text-orange-600 bg-orange-50' : 'text-gray-600'}`
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-sm"
  }, "\uD83D\uDCCA"), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-medium mt-0.5"
  }, "Relat\xF3rios"))), /*#__PURE__*/React.createElement("div", {
    className: "flex justify-around items-center py-1.5 px-1"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('sales'),
    "data-tab": "sales",
    className: `flex flex-col items-center justify-center px-1.5 py-1.5 rounded-lg transition-all flex-1 min-h-[44px] ${state.activeTab === 'sales' ? 'text-orange-600 bg-orange-50' : 'text-gray-600'}`
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-sm"
  }, "\uD83E\uDDFE"), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-medium mt-0.5"
  }, "Vendas")), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('finance'),
    "data-tab": "finance",
    className: `flex flex-col items-center justify-center px-1.5 py-1.5 rounded-lg transition-all flex-1 min-h-[44px] ${state.activeTab === 'finance' ? 'text-orange-600 bg-orange-50' : 'text-gray-600'}`
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-sm"
  }, "\uD83D\uDCB0"), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-medium mt-0.5"
  }, "Financeiro")), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('menu'),
    "data-tab": "menu",
    className: `flex flex-col items-center justify-center px-1.5 py-1.5 rounded-lg transition-all flex-1 min-h-[44px] ${state.activeTab === 'menu' ? 'text-orange-600 bg-orange-50' : 'text-gray-600'}`
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-sm"
  }, "\uD83D\uDCCB"), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-medium mt-0.5"
  }, "Card\xE1pio")), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('saved-menus'),
    "data-tab": "saved-menus",
    className: `flex flex-col items-center justify-center px-1.5 py-1.5 rounded-lg transition-all flex-1 min-h-[44px] ${state.activeTab === 'saved-menus' ? 'text-orange-600 bg-orange-50' : 'text-gray-600'}`
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-sm"
  }, "\uD83D\uDCBE"), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-medium mt-0.5"
  }, "Salvos")), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('items'),
    "data-tab": "items",
    className: `flex flex-col items-center justify-center px-1.5 py-1.5 rounded-lg transition-all flex-1 min-h-[44px] ${state.activeTab === 'items' ? 'text-orange-600 bg-orange-50' : 'text-gray-600'}`
  }, /*#__PURE__*/React.createElement("svg", {
    className: "w-4 h-4",
    fill: "none",
    stroke: "currentColor",
    viewBox: "0 0 24 24"
  }, /*#__PURE__*/React.createElement("path", {
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeWidth: 2,
    d: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
  })), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-medium mt-0.5"
  }, "Itens")), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('support'),
    "data-tab": "support",
    className: `flex flex-col items-center justify-center px-1.5 py-1.5 rounded-lg transition-all flex-1 min-h-[44px] ${state.activeTab === 'support' ? 'text-orange-600 bg-orange-50' : 'text-gray-600'}`
  }, /*#__PURE__*/React.createElement("svg", {
    className: "w-4 h-4",
    fill: "none",
    stroke: "currentColor",
    viewBox: "0 0 24 24"
  }, /*#__PURE__*/React.createElement("path", {
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeWidth: 2,
    d: "M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z"
  })), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-medium mt-0.5"
  }, "Apoio")), /*#__PURE__*/React.createElement("button", {
    onClick: () => state.setActiveTab('proposals'),
    "data-tab": "proposals",
    className: `flex flex-col items-center justify-center px-1.5 py-1.5 rounded-lg transition-all flex-1 min-h-[44px] ${state.activeTab === 'proposals' ? 'text-orange-600 bg-orange-50' : 'text-gray-600'}`
  }, /*#__PURE__*/React.createElement("svg", {
    className: "w-4 h-4",
    fill: "none",
    stroke: "currentColor",
    viewBox: "0 0 24 24"
  }, /*#__PURE__*/React.createElement("path", {
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeWidth: 2,
    d: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
  })), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-medium mt-0.5"
  }, "Propostas")), /*#__PURE__*/React.createElement("button", {
    // Empresa: no celular o painel lateral (dados da empresa, suporte, manual) não aparecia
    onClick: () => { state.setActiveTab('config'); try { window.scrollTo(0, 0); } catch (e) {} },
    "data-tab": "config",
    className: `flex flex-col items-center justify-center px-1.5 py-1.5 rounded-lg transition-all flex-1 min-h-[44px] ${state.activeTab === 'config' ? 'text-orange-600 bg-orange-50' : 'text-gray-600'}`
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-sm"
  }, "\uD83C\uDFE2"), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] font-medium mt-0.5"
  }, "Empresa"))))))));
};

// Removido export default - já está em window.AppFull
})();
