/**
 * Checklist do evento (nov/2026, PREMIUM): o que separar, carregar e conferir na volta.
 *
 * Abre por cima da tela, a partir de um evento fechado (Agenda ou Propostas):
 *   window.Checklist.abrir({ proposal })
 *
 * A lista nasce sozinha na primeira vez: insumos do cardápio da proposta (a mesma conta da lista de
 * compras), itens de apoio e equipamentos cadastrados na depreciação. Depois dá para tirar e
 * acrescentar itens, usar modelos e ligar o link da equipe (/k/<chave>, sem login).
 * Marcar é com o quadro de utils/checklist-quadro.js, o mesmo da página da equipe.
 *
 * API: /api/checklists (precificacao-api, src/routes/checklists.js).
 */
(function () {
'use strict';
const h = React.createElement;
const { useState, useEffect, useRef, useCallback } = React;

const CSS = `
.ckl-bg{position:fixed;inset:0;z-index:9000;background:rgba(31,26,23,.55);display:flex;align-items:stretch;justify-content:center}
.ckl{--ckq-fundo:#f7f3ee;background:#f7f3ee;color:#1f1a17;width:100%;max-width:780px;display:flex;flex-direction:column;font:16px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
/* o CSS geral do app põe margem e altura máxima em todo [role="dialog"] no celular; esta tela ocupa a tela inteira */
.ckl-bg>.ckl[role="dialog"]{margin:0!important;max-height:none!important;max-width:780px!important;overflow:hidden!important;border-radius:0!important}
@media (min-width:820px){.ckl-bg{padding:24px}.ckl-bg>.ckl[role="dialog"]{border-radius:18px!important;box-shadow:0 20px 60px rgba(0,0,0,.35)}}
.ckl *{box-sizing:border-box}
.ckl-topo,.ckl-acoes{flex:0 0 auto}
.ckl-topo{background:#fff;border-bottom:1px solid #e7dfd6;padding:12px 14px;padding-top:calc(12px + env(safe-area-inset-top,0px));display:flex;align-items:flex-start;gap:10px}
.ckl-topo h2{margin:0;font-size:18px;line-height:1.25;font-weight:800;overflow-wrap:anywhere}
.ckl-topo .sub{font-size:13px;color:#6b6259;margin-top:2px}
.ckl-x{flex:0 0 auto;width:42px;height:42px;border-radius:12px;border:1px solid #e7dfd6;background:#fff;font-size:24px;line-height:1;cursor:pointer;color:#1f1a17}
.ckl-acoes{display:flex;gap:6px;padding:8px 14px;background:#fff;border-bottom:1px solid #e7dfd6;overflow-x:auto}
.ckl-acoes button{flex:1 0 auto;border:1px solid #cfc6bc;background:#fff;border-radius:10px;padding:9px 8px;font:inherit;font-size:14px;font-weight:600;cursor:pointer;color:#1f1a17;white-space:nowrap}
.ckl-acoes button[aria-pressed="true"]{background:#1f1a17;color:#fff;border-color:#1f1a17}
@media (max-width:480px){.ckl-acoes{gap:5px;padding:8px 10px}.ckl-acoes button{flex:1 1 0;min-width:0;padding:10px 2px;font-size:13.5px}.ckl-acoes .ic{display:none}}
/* o CSS geral do celular põe 16px e 20px de margem em todo botão (!important): aqui os nomes não cabiam.
   Com a aba Contar são cinco botões: letra um pouco menor */
@media (max-width:480px){.ckl .ckl-acoes button{padding:10px 2px!important;font-size:13.5px!important;min-height:44px!important}.ckl-acoes.cinco{gap:4px;padding:8px 8px}.ckl .ckl-acoes.cinco button{padding:10px 0!important;font-size:12.5px!important;letter-spacing:-.01em}}
.ckl-corpo{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:0 14px}
.ckl-corpo::after{content:"";display:block;height:calc(28px + env(safe-area-inset-bottom,0px))}
.ckl-cartao{background:#fff;border:1px solid #e7dfd6;border-radius:14px;padding:14px;margin:12px 0}
.ckl-cartao h3{margin:0 0 6px;font-size:16px;font-weight:800}
.ckl-muted{color:#6b6259;font-size:14px}
.ckl-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:0;border-radius:12px;padding:12px 16px;font:inherit;font-weight:700;cursor:pointer;background:#e8692c;color:#fff}
.ckl-btn.sec{background:#fff;color:#1f1a17;border:1px solid #cfc6bc}
.ckl-btn.verde{background:#15803d}
.ckl-btn.perigo{background:#fff;color:#b91c1c;border:1px solid #fecaca}
.ckl-btn[disabled]{opacity:.55;cursor:default}
.ckl-linha{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.ckl input[type=text],.ckl select{padding:10px 10px;border:1px solid #cfc6bc;border-radius:10px;font:inherit;background:#fff;color:#1f1a17;min-width:0}
.ckl-ed{display:flex;align-items:center;gap:6px;padding:6px 0;border-top:1px solid #f1ebe4}
.ckl-ed:first-child{border-top:0}
.ckl-ed .nm{flex:1 1 auto;min-width:0}
.ckl-ed .qt{flex:0 0 70px;width:70px;text-align:right}
.ckl-ed .un{flex:0 0 72px;width:72px}
.ckl-ed button.tirar{flex:0 0 38px;width:38px;height:38px;border-radius:10px;border:1px solid #e7dfd6;background:#fff;font-size:18px;cursor:pointer;color:#b91c1c}
.ckl-grupo{font-size:13px;font-weight:800;color:#6b6259;text-transform:uppercase;letter-spacing:.04em;margin:14px 0 4px}
.ckl-rodape{position:sticky;bottom:0;background:#f7f3ee;padding:10px 0;display:flex;gap:8px;border-top:1px solid #e7dfd6;margin-top:10px}
.ckl-rodape .ckl-btn{flex:1 1 0}
.ckl-aviso{border-radius:12px;padding:10px 12px;font-size:14px;margin:12px 0;background:#fffbeb;border:1px solid #fde68a;color:#92400e}
.ckl-aviso.erro{background:#fef2f2;border-color:#fecaca;color:#991b1b}
.ckl-url{flex:1 1 220px;font-size:14px!important}
.ckl-selo{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;border-radius:99px;padding:2px 8px;background:#eef2ff;color:#3730a3;white-space:nowrap}
.ckl-selo.ok{background:#dcfce7;color:#166534}
@media print{.ckl-bg{position:static;background:#fff;padding:0}.ckl{max-width:none;box-shadow:none}.ckl-acoes,.ckl-x{display:none!important}.ckl-corpo{overflow:visible}}
`;

// ------------------------------------------------------------ utilidades
const api = () => window.PrecificacaoAPI && window.PrecificacaoAPI.api;
const req = (url, method, body) => {
  const a = api();
  if (!a) return Promise.reject(new Error('Sem conexão com o servidor'));
  return a.request(url, { method: method || 'GET', body: body ? JSON.stringify(body) : undefined, noDedupe: true }).then(r => (r && r.data !== undefined ? r.data : r));
};
const temAcesso = () => !window.ConfigHelper || typeof window.ConfigHelper.hasFeatureAccess !== 'function' || window.ConfigHelper.hasFeatureAccess('checklist');
const temEstoque = () => !!(window.ConfigHelper && window.ConfigHelper.hasFeatureAccess && window.ConfigHelper.hasFeatureAccess('stock') && window.StockUtils);
const podeAlterar = () => !window.Equipe || !window.Equipe.podeAlterar || window.Equipe.podeAlterar('checklist');
const meuNome = () => { try { const m = window.Equipe && window.Equipe.membro && window.Equipe.membro(); return (m && m.name) || 'você'; } catch (e) { return 'você'; } };
const avisar = (texto, op) => { if (window.AvisoRapido && window.AvisoRapido.mostrar) window.AvisoRapido.mostrar(texto, op); };
const mensagem = e => {
  const m = String((e && e.message) || '');
  if (e && e.statusCode === 402 && e.code !== 'ROLE_FORBIDDEN' && !/perfil/i.test(m)) return 'O checklist do evento é do plano PREMIUM.';
  if (e && e.statusCode === 503) return 'O checklist ainda não está ativado no servidor. Avise o suporte.';
  return m || 'Não foi possível falar com o servidor. Confira a internet.';
};
const chave = v => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const hash = v => { let n = 5381; const s = chave(v); for (let i = 0; i < s.length; i++) n = ((n << 5) + n + s.charCodeAt(i)) >>> 0; return n.toString(36) + s.length.toString(36); };
const novoId = () => 'm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const numero = v => { const n = parseFloat(String(v == null ? '' : v).replace(/\./g, (p, i, s) => (s.indexOf(',') >= 0 ? '' : p)).replace(',', '.')); return isFinite(n) && n >= 0 ? Math.round(n * 1000) / 1000 : null; };
const campoNum = q => (q == null || q === '' ? '' : String(q).replace('.', ','));
const dataISO = v => { const s = String(v || ''); let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0]; m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };
const dataBR = v => { const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
const TIPOS = [['insumo', 'Insumo'], ['apoio', 'Apoio'], ['equipamento', 'Equipamento']];
const TIPO_PLURAL = { insumo: 'Insumos', apoio: 'Apoio', equipamento: 'Equipamentos' };

// Tipo de unidade do ingrediente, como no estoque: 'un', 'L' (volume) ou 'kg' (peso)
function tipoIng(ing) {
  const t = String((ing && ing.unitType) || '').toLowerCase(), u = String((ing && ing.unit) || '').toLowerCase();
  if (t === 'unit' || u === 'un' || u === 'unidade') return 'un';
  if (t === 'volume' || u === 'l' || u === 'ml' || u === 'litro' || u === 'litros') return 'L';
  return 'kg';
}

/** Equipamentos cadastrados na depreciação (Configurações e ferramentas) */
async function equipamentos() {
  const itens = s => (s && Array.isArray(s.itens) ? s.itens : null);
  try { const s = itens(window.userSettings && window.userSettings.equipamentos); if (s) return s; } catch (e) { /* segue */ }
  try {
    const r = await api().request('/api/user-settings');
    const s = itens(r && r.data && r.data.settingsData && r.data.settingsData.equipamentos);
    if (s) return s;
  } catch (e) { /* sem conexão: tenta o que ficou no aparelho */ }
  try { const s = itens(JSON.parse(localStorage.getItem('precificacao_equipamentos') || 'null')); if (s) return s; } catch (e) { /* segue */ }
  return [];
}

/**
 * Lista automática de um evento fechado: insumos pelo cardápio da proposta (a conta da lista de
 * compras), apoio pelas regras de cada item e equipamentos cadastrados.
 * O que o cliente traz (insumos do cliente, na proposta) fica de fora: a empresa não separa nem carrega.
 * Devolve { itens, avisos, contagem }.
 */
async function montarAuto(p) {
  const d = (p && p.proposalData) || p || {};
  const md = d.selectedMenuData || (p && p.selectedMenuData) || {};
  const pratos = (md.menuData && md.menuData.dishes) || md.dishes || [];
  const conv = parseInt(d.guests || (p && p.guests), 10) || 0;
  const db = (window.eventState && window.eventState.ingredientsDatabase) || [];
  const porId = new Map(); const avisos = []; let calc = []; const fora = new Set();
  const cs = d.clientSupply || (p && p.clientSupply);
  const CS = window.ClientSupply;

  if (pratos.some(x => x && x.dishIngredients === '__lite__')) throw new Error('Não foi possível abrir a proposta completa. Confira a internet e tente de novo.');
  if (!pratos.length) avisos.push('Esta proposta não tem cardápio: os insumos não vieram. Acrescente à mão ou use um modelo.');
  else if (!conv) avisos.push('A proposta está sem número de convidados: os insumos não vieram.');
  else if (window.menuManager && window.ShoppingListGenerator && window.calculateItems) {
    const lista = await window.menuManager.generateIngredientsListFromDishes(pratos, conv);
    const itens = window.ShoppingListGenerator.processIngredientsToItems(lista, conv, db);
    const snap = d.pricingSnapshot || (p && p.pricingSnapshot);
    calc = window.calculateItems(itens, db, conv, { proteinSafetyPct: snap && snap.proteinSafetyPct != null ? snap.proteinSafetyPct : undefined }) || [];
    calc.forEach(it => {
      if (!it || it.active === false || !(it.qtyToBuy > 0)) return;
      const nome = it.name || (it.ingredient && (it.ingredient.nome || it.ingredient.name)) || 'Ingrediente';
      const ing = db.find(i => i.id === it.ingredientId);
      const tp = tipoIng(ing || it);
      // a quantidade é a da compra (já arredondada para a embalagem), como na aba Itens
      const qtd = tp === 'un' ? (parseInt(it.qtyRoundedLabel, 10) || Math.ceil(it.qtyToBuy - 1e-9))
        : (it.qtyRoundedInGrams > 0 ? it.qtyRoundedInGrams / 1000 : Math.round(it.qtyToBuy * 100) / 100);
      const id = it.ingredientId ? 'i_' + String(it.ingredientId).replace(/[^A-Za-z0-9]/g, '').slice(0, 36) : 'n_' + hash(nome);
      const ja = porId.get(id);
      if (ja) { ja.qtd = Math.round((ja.qtd + qtd) * 1000) / 1000; return; }
      // o cliente compra este ingrediente (ex.: evento em que a empresa leva só os temperos): não entra
      if (CS && CS.ingrediente && CS.ingrediente(nome, it.category, cs)) { fora.add(id); return; }
      const item = { id, tipo: 'insumo', nome, qtd, un: tp, grupo: it.category || 'Outros', origem: 'auto' };
      if (it.ingredientId) item.ref = { ingredientId: it.ingredientId, fator: tp === 'un' ? 1 : 1000 };
      porId.set(id, item);
    });
  }
  const itens = Array.from(porId.values());

  // Apoio: a lista de apoio da conta, com a quantidade que a regra de cada item dá para este evento
  const SU = window.StockUtils; const SR = window.SupportRules;
  const base = SR && SR.baseFrom ? SR.baseFrom({ guests: conv, itemsCalculated: calc, labor: window.eventState && window.eventState.labor }) : { guests: conv, meatKg: 0, hours: 0 };
  const apoioCli = new Set((((d.clientSupplyList || (p && p.clientSupplyList)) || {}).apoio || []).map(a => chave(a && a.name)));
  ((window.eventState && window.eventState.support) || []).forEach(it => {
    const nome = String((it && it.name) || '').trim();
    if (!nome || it.active === false || /^deprecia[cç][aã]o\s*:/i.test(nome)) return;
    let n = 0;
    try { n = SU && SU.apoioNecessario ? SU.apoioNecessario(it, base) : (Number(it.quantity) || 0); } catch (e) { n = Number(it.quantity) || 0; }
    if (!(n > 0)) return;
    if (apoioCli.has(chave(nome)) || (it.clientProvides && cs && cs.enabled)) { fora.add('s_' + hash(nome)); return; }
    const item = { id: 's_' + hash(nome), tipo: 'apoio', nome, qtd: Math.round(n * 100) / 100, un: it.unit || 'un', origem: 'auto' };
    if (it.stockControlled) item.ref = { supportKey: chave(nome).slice(0, 120), fator: 1 };
    if (!itens.some(x => x.id === item.id)) itens.push(item);
  });

  // Equipamentos da depreciação
  (await equipamentos()).forEach(e => {
    const nome = String((e && e.nome) || '').trim();
    if (!nome) return;
    const id = 'e_' + hash(nome);
    if (!itens.some(x => x.id === id)) itens.push({ id, tipo: 'equipamento', nome, qtd: 1, origem: 'auto' });
  });

  const doCliente = fora.size;
  if (doCliente) avisos.push(doCliente === 1 ? '1 item ficou de fora porque o cliente traz.' : doCliente + ' itens ficaram de fora porque o cliente traz.');
  const contagem = { insumo: 0, apoio: 0, equipamento: 0 };
  itens.forEach(i => { contagem[i.tipo]++; });
  return { itens, avisos, contagem, doCliente };
}

/** Item automático gravado pela regra antiga como "o cliente traz" (hoje nem entra na lista) */
const doClienteAntigo = i => !!i && i.origem === 'auto' && i.cliente === true;

/** "Puxar de novo": os automáticos passam a ser os de agora; o que a pessoa acrescentou fica */
function mesclarAuto(atuais, novos) {
  const meus = (atuais || []).filter(i => i.origem !== 'auto');
  const ids = new Set(novos.map(i => i.id));
  return novos.concat(meus.filter(i => !ids.has(i.id)));
}
const textoContagem = c => [c.insumo && c.insumo + (c.insumo === 1 ? ' insumo' : ' insumos'), c.apoio && c.apoio + ' de apoio', c.equipamento && c.equipamento + (c.equipamento === 1 ? ' equipamento' : ' equipamentos')].filter(Boolean).join(', ');

// ------------------------------------------------------------ resumos (selo na Agenda e nas propostas)
let memo = { at: 0, conta: '', mapa: new Map() };
const contaAtual = () => { try { return localStorage.getItem('userEmail') || localStorage.getItem('licenseEmail') || ''; } catch (e) { return ''; } };
async function resumos(ids, forcar) {
  if (!temAcesso() || !api()) return new Map();
  const conta = contaAtual();
  if (!forcar && memo.conta === conta && Date.now() - memo.at < 30000) return memo.mapa;
  try {
    const lista = await req('/api/checklists' + (ids && ids.length && ids.length <= 60 ? '?proposalIds=' + encodeURIComponent(ids.join(',')) : ''));
    const mapa = new Map((lista || []).map(c => [c.proposalId, c]));
    memo = { at: Date.now(), conta, mapa };
    return mapa;
  } catch (e) { return memo.conta === conta ? memo.mapa : new Map(); }
}
/** Texto curto do andamento, para o selo */
function andamento(c) {
  if (!c || !c.resumo) return null;
  const r = c.resumo;
  if (!r.total) return { texto: '📋 lista vazia', ok: false };
  if (r.equip && r.vol) return { texto: `📋 voltou ${r.vol}/${r.equip}` + (r.faltou || r.quebrou ? ' ⚠️' : ''), ok: r.vol >= r.equip && !r.faltou && !r.quebrou };
  if (r.car) return { texto: `📋 carregado ${r.car}/${r.total}`, ok: r.car >= r.total };
  return { texto: `📋 separado ${r.sep}/${r.total}`, ok: false };
}

// ------------------------------------------------------------ editar a lista
function Editor({ itens, proposta, onSalvar, onCancelar, onApagar, salvando }) {
  const [lista, setLista] = useState(() => itens.map(i => ({ ...i })));
  const [novo, setNovo] = useState({ nome: '', qtd: '', un: '', tipo: 'equipamento' });
  const [puxando, setPuxando] = useState(false);
  const [msg, setMsg] = useState('');
  const nomeRef = useRef(null);
  const mudar = (id, campo, valor) => setLista(l => l.map(i => (i.id === id ? { ...i, [campo]: valor } : i)));
  const tirar = id => setLista(l => l.filter(i => i.id !== id));
  const adicionar = () => {
    const nome = novo.nome.trim();
    if (!nome) { if (nomeRef.current) nomeRef.current.focus(); return; }
    const item = { id: novoId(), tipo: novo.tipo, nome, origem: 'manual' };
    const q = numero(novo.qtd); if (q != null) item.qtd = q;
    if (novo.un.trim()) item.un = novo.un.trim();
    if (novo.tipo === 'insumo') item.grupo = 'Outros';
    setLista(l => [item].concat(l));
    setNovo(n => ({ ...n, nome: '', qtd: '' }));
    if (nomeRef.current) nomeRef.current.focus();
  };
  const puxar = async () => {
    setPuxando(true); setMsg('');
    try {
      const completa = (await api().getProposal(proposta.id)).data;
      const r = await montarAuto(completa);
      setLista(l => mesclarAuto(l, r.itens));
      setMsg('Lista atualizada pelo evento: ' + (textoContagem(r.contagem) || 'nada automático') + '. ' + r.avisos.join(' ') + ' Toque em Salvar para valer.');
    } catch (e) { setMsg(mensagem(e)); } finally { setPuxando(false); }
  };
  const limpar = l => l.map(i => { const o = { ...i, nome: String(i.nome || '').trim() }; const q = numero(o.qtd); if (q == null) delete o.qtd; else o.qtd = q; if (!o.un) delete o.un; return o; }).filter(i => i.nome);
  return h('div', { 'data-testid': 'ckl-editor' },
    h('div', { className: 'ckl-cartao' },
      h('h3', null, '➕ Acrescentar item'),
      h('div', { className: 'ckl-linha' },
        h('input', { type: 'text', ref: nomeRef, value: novo.nome, placeholder: 'Nome (ex.: Caixa térmica)', 'aria-label': 'Nome do item', 'data-testid': 'ckl-novo-nome', style: { flex: '1 1 180px' }, maxLength: 120,
          onChange: e => setNovo({ ...novo, nome: e.target.value }), onKeyDown: e => { if (e.key === 'Enter') adicionar(); } }),
        h('input', { type: 'text', value: novo.qtd, placeholder: 'Qtd', 'aria-label': 'Quantidade', inputMode: 'decimal', 'data-testid': 'ckl-novo-qtd', style: { width: 72 }, onChange: e => setNovo({ ...novo, qtd: e.target.value }), onKeyDown: e => { if (e.key === 'Enter') adicionar(); } }),
        h('input', { type: 'text', value: novo.un, placeholder: 'un', 'aria-label': 'Unidade', style: { width: 62 }, maxLength: 12, onChange: e => setNovo({ ...novo, un: e.target.value }) }),
        h('select', { value: novo.tipo, 'aria-label': 'Tipo do item', 'data-testid': 'ckl-novo-tipo', onChange: e => setNovo({ ...novo, tipo: e.target.value }) }, TIPOS.map(([v, t]) => h('option', { key: v, value: v }, t))),
        h('button', { type: 'button', className: 'ckl-btn', 'data-testid': 'ckl-novo-add', onClick: adicionar }, 'Adicionar')),
      h('div', { className: 'ckl-muted', style: { marginTop: 8 } }, 'Equipamento é o que tem de voltar do evento. Insumo e apoio são o que se gasta (na volta você anota a sobra).')),
    msg && h('div', { className: 'ckl-aviso', role: 'status' }, msg),
    h('div', { className: 'ckl-cartao' },
      !lista.length && h('div', { className: 'ckl-muted' }, 'A lista está vazia.'),
      ['equipamento', 'apoio', 'insumo'].map(tp => {
        const doTipo = lista.filter(i => i.tipo === tp);
        if (!doTipo.length) return null;
        return h('div', { key: tp },
          h('div', { className: 'ckl-grupo' }, `${TIPO_PLURAL[tp]} (${doTipo.length})`),
          doTipo.map(i => h('div', { key: i.id, className: 'ckl-ed', 'data-testid': 'ckl-ed-linha' },
            h('input', { type: 'text', className: 'nm', value: i.nome, 'aria-label': 'Nome', maxLength: 120, onChange: e => mudar(i.id, 'nome', e.target.value) }),
            h('input', { type: 'text', className: 'qt', value: typeof i.qtd === 'number' ? campoNum(i.qtd) : (i.qtd || ''), 'aria-label': 'Quantidade de ' + i.nome, inputMode: 'decimal', placeholder: 'Qtd', onChange: e => mudar(i.id, 'qtd', e.target.value) }),
            h('input', { type: 'text', className: 'un', value: i.un || '', 'aria-label': 'Unidade de ' + i.nome, maxLength: 12, placeholder: 'un', onChange: e => mudar(i.id, 'un', e.target.value) }),
            h('button', { type: 'button', className: 'tirar', title: 'Tirar da lista', 'aria-label': 'Tirar ' + i.nome + ' da lista', 'data-testid': 'ckl-ed-tirar', onClick: () => tirar(i.id) }, '✕'))));
      })),
    h('div', { className: 'ckl-linha' },
      h('button', { type: 'button', className: 'ckl-btn sec', disabled: puxando, 'data-testid': 'ckl-puxar', onClick: puxar }, puxando ? 'Atualizando...' : '🔄 Atualizar pelo evento'),
      h('button', { type: 'button', className: 'ckl-btn perigo', 'data-testid': 'ckl-apagar', onClick: onApagar }, '🗑️ Apagar checklist')),
    h('div', { className: 'ckl-muted', style: { marginTop: 6 } }, '"Atualizar pelo evento" refaz insumos, apoio e equipamentos pela proposta de agora. O que você acrescentou e o que já foi marcado ficam.'),
    h('div', { className: 'ckl-rodape' },
      h('button', { type: 'button', className: 'ckl-btn sec', onClick: onCancelar }, 'Cancelar'),
      h('button', { type: 'button', className: 'ckl-btn', disabled: salvando, 'data-testid': 'ckl-salvar', onClick: () => onSalvar(limpar(lista)) }, salvando ? 'Salvando...' : 'Salvar lista')));
}

// ------------------------------------------------------------ modelos
function Modelos({ ck, onUsar }) {
  const [lista, setLista] = useState(null);
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const carregar = useCallback(() => req('/api/checklists/modelos').then(setLista).catch(e => { setErro(mensagem(e)); setLista([]); }), []);
  useEffect(() => { carregar(); }, []);
  // o modelo guarda o que se repete de um evento para outro; os insumos do cardápio mudam a cada evento
  const paraModelo = ck.itens.filter(i => !(i.tipo === 'insumo' && i.origem === 'auto'));
  const salvar = async () => {
    const n = nome.trim();
    if (!n) return setErro('Dê um nome ao modelo.');
    if (!paraModelo.length) return setErro('Esta lista só tem insumos do cardápio. Acrescente equipamentos ou itens de apoio para guardar como modelo.');
    setOcupado(true); setErro('');
    try { await req('/api/checklists/modelos', 'POST', { nome: n, itens: paraModelo.map(i => ({ tipo: i.tipo, nome: i.nome, qtd: i.qtd, un: i.un, grupo: i.grupo })) }); setNome(''); await carregar(); avisar(`Modelo "${n}" salvo com ${paraModelo.length} ${paraModelo.length === 1 ? 'item' : 'itens'}.`); }
    catch (e) { setErro(mensagem(e)); } finally { setOcupado(false); }
  };
  const apagar = async m => {
    try {
      await req('/api/checklists/modelos/' + encodeURIComponent(m.id), 'DELETE'); await carregar();
      avisar(`Modelo "${m.nome}" apagado.`, { ms: 9000, acao: { rotulo: 'Desfazer', aoTocar: () => req('/api/checklists/modelos', 'POST', { nome: m.nome, itens: m.itens }).then(carregar).catch(() => {}) } });
    } catch (e) { setErro(mensagem(e)); }
  };
  return h('div', { 'data-testid': 'ckl-modelos' },
    erro && h('div', { className: 'ckl-aviso erro', role: 'alert' }, erro),
    h('div', { className: 'ckl-cartao' },
      h('h3', null, '📋 Modelos'),
      lista == null ? h('div', { className: 'ckl-muted' }, 'Carregando...') :
      !lista.length ? h('div', { className: 'ckl-muted' }, 'Nenhum modelo ainda. Monte a lista de um evento do jeito que você gosta e salve aqui embaixo para usar nos próximos.') :
      lista.map(m => h('div', { key: m.id, className: 'ckl-ed', 'data-testid': 'ckl-modelo' },
        h('div', { className: 'nm' }, h('div', { style: { fontWeight: 700 } }, m.nome), h('div', { className: 'ckl-muted' }, m.itens.length + (m.itens.length === 1 ? ' item' : ' itens'))),
        h('button', { type: 'button', className: 'ckl-btn', style: { padding: '9px 12px', fontSize: 14 }, 'data-testid': 'ckl-modelo-usar', onClick: () => onUsar(m) }, 'Usar neste evento'),
        h('button', { type: 'button', className: 'tirar', title: 'Apagar modelo', 'aria-label': 'Apagar o modelo ' + m.nome, 'data-testid': 'ckl-modelo-apagar', onClick: () => apagar(m) }, '🗑')))),
    h('div', { className: 'ckl-cartao' },
      h('h3', null, 'Salvar esta lista como modelo'),
      h('div', { className: 'ckl-muted', style: { marginBottom: 8 } }, `Guarda ${paraModelo.length} ${paraModelo.length === 1 ? 'item' : 'itens'}: equipamentos, apoio e o que você acrescentou. Os insumos do cardápio não entram, porque mudam a cada evento.`),
      h('div', { className: 'ckl-linha' },
        h('input', { type: 'text', value: nome, placeholder: 'Nome do modelo (ex.: Churrasco 100 pessoas)', 'aria-label': 'Nome do modelo', 'data-testid': 'ckl-modelo-nome', style: { flex: '1 1 220px' }, maxLength: 80, onChange: e => setNome(e.target.value), onKeyDown: e => { if (e.key === 'Enter') salvar(); } }),
        h('button', { type: 'button', className: 'ckl-btn', disabled: ocupado, 'data-testid': 'ckl-modelo-salvar', onClick: salvar }, ocupado ? 'Salvando...' : 'Salvar modelo'))));
}

// ------------------------------------------------------------ link da equipe
function LinkEquipe({ ck, onMudar }) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const [copiado, setCopiado] = useState(false);
  const campo = useRef(null);
  const mudar = async corpo => {
    setOcupado(true); setErro('');
    try { onMudar(await req('/api/checklists/' + encodeURIComponent(ck.id) + '/link', 'POST', corpo)); } catch (e) { setErro(mensagem(e)); } finally { setOcupado(false); }
  };
  const copiar = () => {
    const feito = () => { setCopiado(true); setTimeout(() => setCopiado(false), 2500); };
    const antigo = () => { try { campo.current.select(); document.execCommand('copy'); feito(); } catch (e) { setErro('Não foi possível copiar. Selecione o link e copie.'); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ck.link.url).then(feito, antigo); else antigo();
  };
  const textoWa = `Checklist do evento ${ck.titulo}${ck.data ? ' (' + dataBR(ck.data) + ')' : ''}. Abra e marque o que separar, carregar e o que voltar: ${ck.link.url}`;
  return h('div', { 'data-testid': 'ckl-link' },
    erro && h('div', { className: 'ckl-aviso erro', role: 'alert' }, erro),
    h('div', { className: 'ckl-cartao' },
      h('h3', null, '🔗 Link da equipe'),
      h('div', { className: 'ckl-muted', style: { marginBottom: 10 } }, 'A equipe abre o link no celular, sem senha, diz o nome e marca o que separou, carregou e o que voltou. Ela vê os itens e as quantidades. Não vê preços nem dados do cliente, e não muda a lista.'),
      !ck.link.ativo
        ? h('button', { type: 'button', className: 'ckl-btn', disabled: ocupado, 'data-testid': 'ckl-link-ligar', onClick: () => mudar({ ativo: true }) }, ocupado ? 'Ligando...' : 'Ligar o link da equipe')
        : h('div', null,
          h('div', { className: 'ckl-linha' },
            h('input', { type: 'text', ref: campo, readOnly: true, value: ck.link.url || '', className: 'ckl-url', 'aria-label': 'Link da equipe', 'data-testid': 'ckl-link-url', onFocus: e => e.target.select() }),
            h('button', { type: 'button', className: 'ckl-btn', 'data-testid': 'ckl-link-copiar', onClick: copiar }, copiado ? '✓ Copiado' : 'Copiar')),
          h('div', { className: 'ckl-linha', style: { marginTop: 10 } },
            h('a', { className: 'ckl-btn verde', style: { textDecoration: 'none' }, href: 'https://wa.me/?text=' + encodeURIComponent(textoWa), target: '_blank', rel: 'noopener', 'data-testid': 'ckl-link-wa' }, '📲 Enviar no WhatsApp'),
            h('button', { type: 'button', className: 'ckl-btn sec', disabled: ocupado, 'data-testid': 'ckl-link-trocar', onClick: () => mudar({ ativo: true, novo: true }) }, 'Trocar o link'),
            h('button', { type: 'button', className: 'ckl-btn sec', disabled: ocupado, 'data-testid': 'ckl-link-desligar', onClick: () => mudar({ ativo: false }) }, 'Desligar')),
          h('div', { className: 'ckl-muted', style: { marginTop: 10 } }, 'Quem tiver o link consegue marcar. Se ele for parar em quem não devia, toque em "Trocar o link": o antigo para de funcionar.'))));
}

// ------------------------------------------------------------ a tela
function Tela({ proposta, onClose }) {
  const [fase, setFase] = useState('carregando'); // carregando | pronto | erro
  const [ck, setCk] = useState(null);
  const [modo, setModo] = useState('marcar');     // marcar | editar | modelos | link
  const [erro, setErro] = useState('');
  const [avisos, setAvisos] = useState([]);
  const [salvando, setSalvando] = useState(false);
  const [agora, setAgora] = useState(null);       // dados como estão no quadro (com o que ainda não subiu)
  const [lancando, setLancando] = useState(false);
  const [exc, setExc] = useState(null);           // convidados a mais (utils/excedente.js): null = não carregou ou não cobra
  const alvo = useRef(null); const quadro = useRef(null); const ckRef = useRef(null);
  ckRef.current = ck;
  const pode = podeAlterar();
  const d = (proposta && proposta.proposalData) || proposta || {};
  const titulo = (ck && ck.titulo) || proposta.title || d.proposalName || d.eventName || 'Evento';

  const dadosDaProposta = completa => {
    const pd = (completa && completa.proposalData) || completa || {};
    return { titulo: completa.title || pd.proposalName || proposta.title || 'Evento', data: dataISO(pd.eventDate || completa.eventDate || proposta.eventDate), convidados: parseInt(pd.guests || completa.guests || proposta.guests, 10) || 0 };
  };
  const salvarLista = async (itens, completa) => {
    const base = completa ? dadosDaProposta(completa) : { titulo: ckRef.current.titulo, data: ckRef.current.data, convidados: ckRef.current.convidados };
    const novo = await req('/api/checklists/proposta/' + encodeURIComponent(proposta.id), 'PUT', { ...base, itens });
    setCk(novo); memo.at = 0;
    try { window.dispatchEvent(new CustomEvent('checklist-mudou', { detail: { proposalId: proposta.id } })); } catch (e) { /* ignore */ }
    return novo;
  };

  // abrir: busca o checklist do evento; se ainda não existe, monta e salva
  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        let c = await req('/api/checklists/proposta/' + encodeURIComponent(proposta.id));
        if (!c) {
          if (!pode) { if (vivo) { setErro('Este evento ainda não tem checklist. Peça a quem cuida dos eventos para montar.'); setFase('erro'); } return; }
          const completa = (await api().getProposal(proposta.id)).data;
          const r = await montarAuto(completa);
          c = await salvarLista(r.itens, completa);
          if (vivo) setAvisos(r.avisos);
          avisar(r.itens.length ? 'Checklist montado: ' + textoContagem(r.contagem) + '.' : 'Checklist criado, ainda sem itens.');
        } else if (pode && Array.isArray(c.itens) && c.itens.some(doClienteAntigo)) {
          // Checklist montado antes de 30/11/2026: o que o cliente traz entrava na lista com o selo "cliente traz".
          // Sai sozinho ao abrir (as marcações dos outros itens ficam). Se não der para gravar agora, tenta na próxima abertura.
          const fora = c.itens.filter(doClienteAntigo).length;
          try {
            ckRef.current = c;
            c = await salvarLista(c.itens.filter(i => !doClienteAntigo(i)));
            if (vivo) setAvisos([fora === 1 ? '1 item saiu da lista porque o cliente traz.' : fora + ' itens saíram da lista porque o cliente traz.']);
          } catch (e) { /* fica como estava */ }
        }
        if (vivo) { setCk(c); setFase('pronto'); }
      } catch (e) { if (vivo) { setErro(mensagem(e)); setFase('erro'); } }
    })();
    return () => { vivo = false; };
  }, [proposta.id]);

  // Convidados a mais (dez/2026): se a proposta cobra, aparece a aba "Contagem"; no dia do evento ela abre primeiro
  useEffect(() => {
    let vivo = true;
    if (!window.Excedente || !pode) return undefined;
    window.Excedente.carregar(proposta.id).then(x => {
      if (!vivo || !x || !(x.ativo || x.status !== 'aberto')) return;
      setExc(x);
      const h = new Date(), hoje = h.getFullYear() + '-' + String(h.getMonth() + 1).padStart(2, '0') + '-' + String(h.getDate()).padStart(2, '0');
      const dia = (ckRef.current && ckRef.current.data) || dataISO(d.eventDate);
      if (dia === hoje && x.status === 'aberto') setModo(m => (m === 'marcar' ? 'contagem' : m));
    });
    return () => { vivo = false; };
  }, [proposta.id]);

  // o quadro de marcar
  useEffect(() => {
    if (fase !== 'pronto' || modo !== 'marcar' || !alvo.current || !window.ChecklistQuadro || !ckRef.current) return undefined;
    const id = ckRef.current.id;
    const q = window.ChecklistQuadro.montar(alvo.current, {
      dados: ckRef.current, nome: meuNome, chaveFila: 'ckl_fila_app_' + id,
      enviar: pode ? (marcas => req('/api/checklists/' + encodeURIComponent(id) + '/marcar', 'POST', { marcas }).then(n => { setCk(n); memo.at = 0; return n; })) : (() => Promise.reject(Object.assign(new Error('O seu perfil só pode ver o checklist, sem marcar.'), { statusCode: 402 }))),
      aoMudar: dados => setAgora(dados)
    });
    quadro.current = q;
    // de tempos em tempos confere o que a equipe marcou pelo link
    const conferir = () => { if (document.hidden || q.pendentes()) return; req('/api/checklists/' + encodeURIComponent(id)).then(n => { if (quadro.current === q) { setCk(n); q.atualizar(n); } }).catch(() => {}); };
    const t = setInterval(conferir, 20000);
    const aoVoltar = () => { if (!document.hidden) conferir(); };
    document.addEventListener('visibilitychange', aoVoltar);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', aoVoltar); q.destruir(); quadro.current = null; };
  }, [fase, modo, ck && ck.id]);

  // lista trocada (editar, modelo): o quadro passa a mostrar a nova
  useEffect(() => { if (quadro.current && ck) quadro.current.atualizar(ck); }, [ck && ck.itens]);

  useEffect(() => {
    const k = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    const antes = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = antes; };
  }, []);

  const aoSalvarEdicao = async itens => {
    setSalvando(true); setErro('');
    try { await salvarLista(itens); setModo('marcar'); avisar('Lista salva: ' + itens.length + (itens.length === 1 ? ' item.' : ' itens.')); }
    catch (e) { setErro(mensagem(e)); } finally { setSalvando(false); }
  };
  const usarModelo = async m => {
    const tem = new Set(ck.itens.map(i => i.tipo + '|' + chave(i.nome)));
    const novos = m.itens.filter(i => !tem.has(i.tipo + '|' + chave(i.nome))).map(i => ({ ...i, id: novoId(), origem: 'modelo' }));
    const repetidos = m.itens.length - novos.length;
    if (!novos.length) { avisar(`Tudo o que está no modelo "${m.nome}" já está na lista.`); setModo('marcar'); return; }
    setErro('');
    try {
      const antes = ck.itens;
      await salvarLista(ck.itens.concat(novos)); setModo('marcar');
      avisar(`${novos.length} ${novos.length === 1 ? 'item entrou' : 'itens entraram'} pelo modelo "${m.nome}"` + (repetidos ? ` (${repetidos} já ${repetidos === 1 ? 'estava' : 'estavam'}).` : '.'),
        { ms: 9000, acao: { rotulo: 'Desfazer', aoTocar: () => salvarLista(antes).catch(() => {}) } });
    } catch (e) { setErro(mensagem(e)); }
  };
  const apagar = async () => {
    // some com a lista e com tudo o que foi marcado: esta pergunta fica
    if (!confirm('Apagar o checklist deste evento? A lista e tudo o que já foi marcado somem, e o link da equipe para de funcionar.')) return;
    try { await req('/api/checklists/' + encodeURIComponent(ck.id), 'DELETE'); memo.at = 0; try { window.dispatchEvent(new CustomEvent('checklist-mudou', { detail: { proposalId: proposta.id } })); } catch (e) { /* ignore */ } avisar('Checklist apagado.'); onClose(); }
    catch (e) { setErro(mensagem(e)); }
  };

  // sobras anotadas que ainda não foram para o estoque
  const vista = agora || ck;
  const sobras = vista && temEstoque() && pode ? vista.itens.filter(i => { const s = (vista.marcas[i.id] || {}).sob; return i.ref && s && s.qtd > 0 && !s.est && !s.fila && !i.cliente; }) : [];
  const lancarSobras = async () => {
    setLancando(true); setErro('');
    try {
      const itens = sobras.map(i => { const q = vista.marcas[i.id].sob.qtd; return i.ref.ingredientId ? { ingredientId: i.ref.ingredientId, quantity: q * (i.ref.fator || 1) } : { supportKey: i.ref.supportKey, supportName: i.nome, unit: i.un || 'un', quantity: q }; });
      // mesma lista de sobras = mesmo código: se a resposta se perder e a pessoa tocar de novo, o estoque não soma duas vezes
      const clientId = ('ckl-' + ck.id + '-' + hash(sobras.map(i => i.id + ':' + vista.marcas[i.id].sob.qtd).join('|'))).slice(0, 80);
      await req('/api/stock/movements', 'POST', { type: 'sobra', note: 'Checklist: ' + titulo, eventName: titulo, items: itens, clientId });
      const n = await req('/api/checklists/' + encodeURIComponent(ck.id) + '/marcar', 'POST', { marcas: sobras.map(i => ({ itemId: i.id, campo: 'sob', valor: { qtd: vista.marcas[i.id].sob.qtd, est: true } })) });
      setCk(n); if (quadro.current) quadro.current.atualizar(n);
      avisar(`${itens.length} ${itens.length === 1 ? 'sobra entrou' : 'sobras entraram'} no estoque.`);
    } catch (e) { setErro('Não foi possível lançar as sobras no estoque: ' + mensagem(e)); } finally { setLancando(false); }
  };

  const sub = [ck && ck.data ? '📅 ' + dataBR(ck.data) : (dataISO(d.eventDate) ? '📅 ' + dataBR(dataISO(d.eventDate)) : ''), (ck && ck.convidados) ? '👥 ' + ck.convidados + ' convidados' : '', d.clientName || proposta.clientName ? '👤 ' + (d.clientName || proposta.clientName) : ''].filter(Boolean).join('  ·  ');
  // no celular os quatro botões cabem numa linha sem o desenho
  const botao = (m, icone, rotulo, id, extra) => h('button', { type: 'button', 'aria-pressed': modo === m ? 'true' : 'false', 'data-testid': id, onClick: () => { setErro(''); setModo(modo === m ? 'marcar' : m); } }, h('span', { className: 'ic', 'aria-hidden': 'true' }, icone + ' '), rotulo, extra || null);

  return h('div', { className: 'ckl-bg', onClick: e => { if (e.target === e.currentTarget) onClose(); } },
    h('div', { className: 'ckl', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Checklist do evento', 'data-testid': 'ckl-tela' },
      h('div', { className: 'ckl-topo' },
        h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
          h('div', { className: 'sub', style: { fontWeight: 700, letterSpacing: '.04em', textTransform: 'uppercase', fontSize: 11 } }, '📋 Checklist do evento'),
          h('h2', null, titulo), sub && h('div', { className: 'sub' }, sub)),
        h('button', { type: 'button', className: 'ckl-x', 'aria-label': 'Fechar', 'data-testid': 'ckl-fechar', onClick: onClose }, '×')),
      fase === 'pronto' && pode && h('div', { className: 'ckl-acoes' + (exc ? ' cinco' : '') },
        botao('marcar', '✓', 'Marcar', 'ckl-modo-marcar'), botao('editar', '✏️', 'Editar', 'ckl-modo-editar'), botao('modelos', '📋', 'Modelos', 'ckl-modo-modelos'),
        botao('link', '🔗', 'Equipe', 'ckl-modo-link', ck.link && ck.link.ativo ? h('span', { title: 'Link da equipe ligado', style: { color: '#16a34a' } }, ' ●') : null),
        exc && botao('contagem', '👥', 'Contar', 'ckl-modo-contagem')),
      h('div', { className: 'ckl-corpo', 'data-ckq-rolagem': '1' },
        fase === 'carregando' && h('div', { className: 'ckl-cartao ckl-muted', 'data-testid': 'ckl-carregando' }, 'Montando o checklist...'),
        erro && h('div', { className: 'ckl-aviso erro', role: 'alert', 'data-testid': 'ckl-erro' }, erro),
        fase === 'pronto' && avisos.map((a, i) => h('div', { key: i, className: 'ckl-aviso' }, a)),
        fase === 'pronto' && modo === 'marcar' && !ck.itens.length && h('div', { className: 'ckl-cartao' },
          h('h3', null, 'A lista está vazia'),
          h('div', { className: 'ckl-muted', style: { marginBottom: 10 } }, 'Acrescente os itens à mão ou use um modelo.'),
          pode && h('div', { className: 'ckl-linha' },
            h('button', { type: 'button', className: 'ckl-btn', onClick: () => setModo('editar') }, '➕ Acrescentar itens'),
            h('button', { type: 'button', className: 'ckl-btn sec', onClick: () => setModo('modelos') }, '📋 Usar um modelo'))),
        fase === 'pronto' && modo === 'marcar' && sobras.length > 0 && h('div', { className: 'ckl-aviso', style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' } },
          h('span', null, `${sobras.length} ${sobras.length === 1 ? 'sobra anotada ainda não voltou' : 'sobras anotadas ainda não voltaram'} para o estoque.`),
          h('button', { type: 'button', className: 'ckl-btn verde', disabled: lancando, 'data-testid': 'ckl-sobras-estoque', onClick: lancarSobras }, lancando ? 'Lançando...' : '📦 Lançar no estoque')),
        fase === 'pronto' && modo === 'marcar' && h('div', { ref: alvo, 'data-testid': 'ckl-quadro', style: { display: ck.itens.length ? 'block' : 'none' } }),
        fase === 'pronto' && modo === 'editar' && h(Editor, { itens: ck.itens, proposta, salvando, onSalvar: aoSalvarEdicao, onCancelar: () => setModo('marcar'), onApagar: apagar }),
        fase === 'pronto' && modo === 'modelos' && h(Modelos, { ck, onUsar: usarModelo }),
        fase === 'pronto' && modo === 'link' && h(LinkEquipe, { ck, onMudar: link => setCk(c => ({ ...c, link })) }),
        fase === 'pronto' && modo === 'contagem' && exc && window.Excedente && h(window.Excedente.Painel, { proposta, inicial: exc, pode, onMudar: setExc }))));
}

// ------------------------------------------------------------ montagem
function Host() {
  const [alvo, setAlvo] = useState(null);
  useEffect(() => {
    const abrir = e => setAlvo(e.detail && e.detail.proposal ? e.detail.proposal : null);
    window.addEventListener('checklist-abrir', abrir);
    return () => window.removeEventListener('checklist-abrir', abrir);
  }, []);
  return alvo ? h(Tela, { key: alvo.id, proposta: alvo, onClose: () => setAlvo(null) }) : null;
}
function mount() {
  if (document.getElementById('ckl-host')) return;
  if (!document.getElementById('ckl-css')) { const st = document.createElement('style'); st.id = 'ckl-css'; st.textContent = CSS; document.head.appendChild(st); }
  const el = document.createElement('div'); el.id = 'ckl-host'; document.body.appendChild(el);
  if (ReactDOM.createRoot) ReactDOM.createRoot(el).render(h(Host)); else ReactDOM.render(h(Host), el);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();

/** Abre o checklist de um evento fechado. Sem o plano, mostra de que plano é. */
function abrir(opts) {
  const p = opts && opts.proposal;
  if (!p || !p.id) return;
  if (!temAcesso()) { avisar('O checklist do evento é do plano PREMIUM.', { tipo: 'atencao' }); return; }
  window.dispatchEvent(new CustomEvent('checklist-abrir', { detail: { proposal: p } }));
}

window.Checklist = { abrir, temAcesso, resumos, andamento, montarAuto, mesclarAuto };
})();
