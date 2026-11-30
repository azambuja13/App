/**
 * Perfil que não vê valores (nov/2026). Hoje: Cozinha (Equipe.semValores()).
 *
 * Quem entra com esse perfil não vê custo, preço, margem nem lucro em tela nenhuma. Os valores de
 * proposta, preço (markup), mão de obra, estoque e fornecedor nem saem do servidor para ele
 * (precificacao-api, src/utils/semValores.js). Aqui fica a parte da tela, que cobre também o que
 * precisa chegar ao aparelho para o app calcular a ficha do prato (preço dos ingredientes, custo do
 * prato e do cardápio).
 *
 * Em vez de mexer em cada tela, este arquivo olha o que aparece e esconde:
 *   - todo texto em "R$ 0,00" vira "R$ •••";
 *   - em tabelas, as colunas de preço, custo, valor, total, margem e lucro;
 *   - números ao lado das palavras custo, preço, margem, lucro e markup;
 *   - campos de digitar cujo rótulo fala de preço, custo, valor, margem...: ficam travados e sem número;
 *   - o que estiver marcado com data-com-valores some inteiro (painéis e botões que só tratam de dinheiro).
 * Tela nova já nasce coberta por essas regras.
 *
 * Exceção pedida: na aba Vendas o preço de venda aparece (é preciso cobrar o cliente). Dentro de
 * [data-valores="venda"] só custo, margem e lucro somem.
 *
 * Isto esconde na tela; não é a tranca. A tranca é o servidor.
 */
(function () {
  'use strict';
  if (window.SemValores) return;

  var PONTOS = '•••';
  var MOEDA = /R\$[\s ]*-?\d[\d.]*(?:,\d+)?/g;
  var FIM_RS = /R\$[\s ]*$/;
  var NUMERO_INICIO = /^([\s ]*)-?\d[\d.]*(?:,\d+)?/;
  var NUMERO = /-?\d[\d.]*(?:,\d+)?(?:[\s ]*%)?/g;
  var SO_NUMERO = /^[\s ]*(?:R\$[\s ]*)?-?\d[\d.]*(?:,\d+)?[\s ]*(?:%|x)?[\s ]*$/;
  // palavras que dizem que o número ao lado é dinheiro (ou sai dele)
  var DINHEIRO = /(pre[çc]os?\b|custos?\b|valor(?:es)?\b|margem|margens|lucro|markup|\bCMV\b|sal[áa]rio|di[áa]ria\b|ped[áa]gio|combust[íi]vel|desconto|faturamento|receita bruta|ticket m[ée]dio|sinal\b|taxa de preparo|R\$)/i;
  // dentro da aba Vendas o preço fica; só isto some
  var SO_CUSTO = /(custos?\b|margem|margens|lucro|markup|\bCMV\b)/i;
  // rótulos que têm essas palavras e não são dinheiro
  var NAO_E = /(valor nutricional|pre[çc]o por pessoa \(convidados\))/i;

  var ativo = false, obs = null, estilo = null;

  function semValores() { try { return !!(window.Equipe && window.Equipe.semValores && window.Equipe.semValores()); } catch (e) { return false; } }
  function zona(el) { var z = el && el.closest ? el.closest('[data-valores]') : null; return z ? z.getAttribute('data-valores') : ''; }
  function regra(el) { return zona(el) === 'venda' ? SO_CUSTO : DINHEIRO; }
  function elementoDe(no) { return no && no.nodeType === 3 ? no.parentNode : no; }
  function fora(el) {
    if (!el || !el.closest) return true;
    if (el.closest('script,style,noscript,textarea,[data-valores="ver"],#aviso-rapido')) return true;
    return false;
  }
  // guarda o texto de antes: se o dono entrar no mesmo aparelho sem recarregar, o que ficou na tela volta
  var antes = new WeakMap();
  function trocar(no, texto) { if (no.nodeValue !== texto) { antes.set(no, { de: no.nodeValue, para: texto }); no.nodeValue = texto; } }

  // ------------------------------------------------------------ texto
  function textoAnterior(no) {
    // o texto que vem logo antes deste, no mesmo elemento ou no irmão (React escreve "R$ " e o número em nós separados)
    var p = no.previousSibling;
    while (p && p.nodeType === 8) p = p.previousSibling;
    if (p && p.nodeType === 3) return p.nodeValue || '';
    if (p && p.nodeType === 1) return (p.textContent || '').slice(-12);
    var pai = no.parentNode;
    if (pai && pai.previousSibling && !no.previousSibling) { var a = pai.previousSibling; return a.nodeType === 3 ? (a.nodeValue || '') : (a.textContent || '').slice(-12); }
    return '';
  }
  function rotuloAntes(no) {
    // o rótulo de um número solto é o que vem ANTES dele: o texto de antes no mesmo elemento, o elemento
    // de antes (rótulo ao lado) ou, com o número sozinho no elemento, o rótulo de cima.
    // (Olhar o cartão inteiro escondia "100 convidados" só por haver um "R$" na mesma linha.)
    var el = no.parentNode, t = '', p = no.previousSibling;
    while (p && t.length < 60) { t = (p.textContent || '') + t; p = p.previousSibling; }
    var a = el.previousElementSibling; if (a && (a.textContent || '').length < 60) t = a.textContent + ' ' + t;
    if (!t.replace(/[\s\u00a0:]/g, '')) {
      var pai = el.parentElement, ap = pai && pai.previousElementSibling;
      if (ap && (ap.textContent || '').length < 60) t = ap.textContent;
    }
    return t.slice(-90);
  }
  function mascararTexto(no) {
    var el = no.parentNode;
    if (!el || el.nodeType !== 1 || fora(el)) return;
    var t = no.nodeValue; if (!t || t.indexOf(PONTOS) >= 0 && !/\d/.test(t)) return;
    if (!/\d/.test(t)) return;
    var z = zona(el), novo = t;
    if (z !== 'venda') {
      novo = novo.replace(MOEDA, 'R$ ' + PONTOS);
      if (NUMERO_INICIO.test(novo) && FIM_RS.test(textoAnterior(no))) novo = novo.replace(NUMERO_INICIO, '$1' + PONTOS);
    }
    var r = z === 'venda' ? SO_CUSTO : DINHEIRO;
    // "Margem 35%", "Custo: 12,50", "lucro estimado 29,9%" no mesmo texto
    if (r.test(novo) && !NAO_E.test(novo) && /\d/.test(novo)) novo = novo.replace(NUMERO, function (m) { return /^\d{1,2}$/.test(m) && z !== 'venda' && !/[%]/.test(m) && /\b(dias?|itens?|pratos?|pessoas?|convidados?)\b/i.test(novo) ? m : PONTOS; });
    // número sozinho no elemento, com o rótulo de dinheiro ao lado
    else if (SO_NUMERO.test(novo)) { var rot = rotuloAntes(no).replace(/R\$/g, ''); if (r.test(rot) && !NAO_E.test(rot)) novo = novo.replace(NUMERO, PONTOS); }
    trocar(no, novo);
  }

  // ------------------------------------------------------------ tabelas: colunas de dinheiro
  function colunas(tabela) {
    var cab = tabela.tHead ? tabela.tHead.rows[tabela.tHead.rows.length - 1] : (tabela.rows[0] && tabela.rows[0].querySelector('th') ? tabela.rows[0] : null);
    if (!cab) return [];
    var r = regra(tabela), cols = [], i = 0;
    for (var c = 0; c < cab.cells.length; c++) {
      var cel = cab.cells[c]; var larg = cel.colSpan || 1;
      var txt = cel.textContent || '';
      if (r.test(txt) && !NAO_E.test(txt)) for (var k = 0; k < larg; k++) cols.push(i + k);
      i += larg;
    }
    return cols;
  }
  function mascararTabela(tabela) {
    if (fora(tabela)) return;
    var cols = colunas(tabela); if (!cols.length) return;
    for (var l = 0; l < tabela.rows.length; l++) {
      var linha = tabela.rows[l]; if (linha.parentNode && linha.parentNode.tagName === 'THEAD') continue;
      var i = 0;
      for (var c = 0; c < linha.cells.length; c++) {
        var cel = linha.cells[c]; var larg = cel.colSpan || 1;
        if (cel.tagName === 'TD' && cols.indexOf(i) >= 0) apagarNumeros(cel);
        i += larg;
      }
    }
  }
  function apagarNumeros(el) {
    var w = document.createTreeWalker(el, 4, null), n;
    while ((n = w.nextNode())) { if (/\d/.test(n.nodeValue)) trocar(n, n.nodeValue.replace(MOEDA, 'R$ ' + PONTOS).replace(NUMERO, PONTOS)); }
    var campos = el.querySelectorAll('input,select'); for (var i = 0; i < campos.length; i++) travar(campos[i]);
  }

  // ------------------------------------------------------------ campos de digitar
  function rotuloDoCampo(c) {
    var t = [c.getAttribute('aria-label'), c.getAttribute('placeholder'), c.getAttribute('name'), c.getAttribute('title'), c.id].filter(Boolean).join(' ');
    if (c.id) { try { var l = document.querySelector('label[for="' + c.id.replace(/"/g, '') + '"]'); if (l) t += ' ' + l.textContent; } catch (e) { /* id estranho */ } }
    var dentro = c.closest('label'); if (dentro) t += ' ' + dentro.textContent;
    // rótulo como irmão de antes, ou no pai (div > label + input)
    var a = c.previousElementSibling; if (a && (a.textContent || '').length < 60) t += ' ' + a.textContent;
    var pai = c.parentElement;
    if (pai) {
      var pa = pai.previousElementSibling; if (pa && (pa.textContent || '').length < 60 && !pa.querySelector('input,select,textarea')) t += ' ' + pa.textContent;
      var rot = pai.querySelector(':scope > label, :scope > span, :scope > .muted'); if (rot && rot !== c && (rot.textContent || '').length < 60) t += ' ' + rot.textContent;
      // "R$" como enfeite ao lado do campo
      if (pai.childElementCount <= 3 && /R\$/.test(pai.textContent || '') && (pai.textContent || '').length < 30) t += ' R$';
    }
    return t;
  }
  function travar(c) {
    if (c.getAttribute('data-sv-campo')) return;
    c.setAttribute('data-sv-campo', '1'); c.setAttribute('tabindex', '-1'); c.setAttribute('aria-hidden', 'true');
    if (c.tagName === 'INPUT') c.readOnly = true; else c.disabled = true;
  }
  function olharCampo(c) {
    if (c.getAttribute('data-sv-campo') || fora(c)) return;
    var tp = (c.getAttribute('type') || 'text').toLowerCase();
    if (c.tagName === 'INPUT' && ['text', 'number', 'tel', 'search', ''].indexOf(tp) < 0) return;
    if (tp === 'search') return;
    var rot = rotuloDoCampo(c);
    if (regra(c).test(rot) && !NAO_E.test(rot)) travar(c);
  }

  // ------------------------------------------------------------ o que some inteiro
  // Painéis e botões que só tratam de dinheiro, ou que levam a algo fechado para o perfil. Pelo texto:
  // se um deles mudar de nome e a regra não achar, o painel aparece, mas com os valores escondidos.
  var paiDe = function (e) { return e.parentElement; };
  var cartao = function (e) { return e.closest('.rounded-xl') || e.parentElement; };
  var ESCONDER = [
    { sel: 'div.text-blue-100', texto: /^Custo por Pessoa$/, alvo: paiDe },
    { sel: 'h3', texto: /^Resumo Financeiro$/, alvo: paiDe },
    { sel: '[data-resumo-mob]', alvo: paiDe },
    { sel: 'h3', texto: /Transporte & Pedágio$|Mão de Obra$/, alvo: cartao },
    { sel: 'h3,h4,div,span', texto: /^(💰\s*)?Precificação Sugerida/, alvo: function (e) { return e.closest('.rounded-lg,.rounded-xl') || e.parentElement; } },
    { sel: 'h3,h4,div,span', texto: /^(🧮\s*)?Calculadora de Conversão$/, alvo: function (e) { return e.closest('.rounded-lg,.rounded-xl') || e.parentElement; } },
    { sel: '[data-testid="compra-fin"]' },   // compra no estoque: "paguei agora / vou pagar depois" (sem preço não há o que lançar)
    { sel: 'details [role="button"]', texto: /Custos da empresa|Depreciação de equipamentos|Dados deste computador/ },
    { sel: 'span', texto: /^R\$ .{1,12}\/mês$/ },
    { sel: 'button', texto: /Exportar$|^Excel$|Atualizar\s*Preços com IA|Comparar preços$/ }
  ];
  function esconder(raiz) {
    for (var i = 0; i < ESCONDER.length; i++) {
      var r = ESCONDER[i];
      var nos = Array.prototype.slice.call(raiz.querySelectorAll(r.sel));
      if (raiz.matches && raiz.matches(r.sel)) nos.push(raiz);
      for (var j = 0; j < nos.length; j++) {
        var e = nos[j];
        if (r.texto) { var t = (e.textContent || '').replace(/\s+/g, ' ').trim(); if (t.length > 80 || !r.texto.test(t)) continue; }
        var alvo = r.alvo ? r.alvo(e) : e;
        if (alvo && !alvo.getAttribute('data-sv-fora')) alvo.setAttribute('data-sv-fora', '1');
      }
    }
  }

  // ------------------------------------------------------------ varredura
  function varrer(raiz) {
    if (!raiz || fora(raiz.nodeType === 1 ? raiz : raiz.parentNode)) return;
    if (raiz.nodeType === 3) { mascararTexto(raiz); return; }
    if (raiz.nodeType !== 1) return;
    esconder(raiz);
    var w = document.createTreeWalker(raiz, 4, null), n;
    while ((n = w.nextNode())) mascararTexto(n);
    var campos = raiz.matches && raiz.matches('input,select') ? [raiz] : raiz.querySelectorAll('input,select');
    for (var i = 0; i < campos.length; i++) olharCampo(campos[i]);
    var tabelas = raiz.tagName === 'TABLE' ? [raiz] : Array.prototype.slice.call(raiz.querySelectorAll('table'));
    var dentroDe = raiz.closest ? raiz.closest('table') : null; if (dentroDe && tabelas.indexOf(dentroDe) < 0) tabelas.push(dentroDe);
    for (var j = 0; j < tabelas.length; j++) mascararTabela(tabelas[j]);
    var dicas = raiz.querySelectorAll('[title]');
    for (var k = 0; k < dicas.length; k++) { var d = dicas[k].getAttribute('title'); if (d && /R\$[\s ]*-?\d/.test(d) && !fora(dicas[k]) && zona(dicas[k]) !== 'venda') dicas[k].setAttribute('title', d.replace(MOEDA, 'R$ ' + PONTOS)); }
  }
  function aoMudar(lista) {
    for (var i = 0; i < lista.length; i++) {
      var m = lista[i];
      if (m.type === 'characterData') { mascararTexto(m.target); if (m.target.parentNode && m.target.parentNode.nodeType === 1) esconder(m.target.parentNode); var t = m.target.parentNode && m.target.parentNode.closest ? m.target.parentNode.closest('table') : null; if (t) mascararTabela(t); }
      else if (m.type === 'attributes') { if (m.target.nodeType === 1) varrer(m.target); }
      else for (var j = 0; j < m.addedNodes.length; j++) {
        var no = m.addedNodes[j];
        varrer(no);
        // o número pode ter entrado ao lado de um "R$" que já estava lá
        if (no.nodeType === 3 && no.nextSibling && no.nextSibling.nodeType === 3) mascararTexto(no.nextSibling);
      }
    }
  }

  var CSS = '' +
    'html.sem-valores [data-com-valores],html.sem-valores [data-sv-fora]{display:none!important}' +
    // propostas: contrato, PIX do sinal, link e envio trazem o valor e ficam fechados no servidor para o perfil
    'html.sem-valores .pa-contrato,html.sem-valores .pa-pix,html.sem-valores .pa-link,html.sem-valores .pa-wa{display:none!important}' +
    'html.sem-valores [data-sv-campo]{color:transparent!important;-webkit-text-fill-color:transparent!important;caret-color:transparent!important;text-shadow:none!important;pointer-events:none!important;background-color:#f3f4f6!important;background-image:none!important}' +
    'html.sem-valores [data-sv-campo]::placeholder{color:transparent!important;-webkit-text-fill-color:transparent!important}' +
    'html.sem-valores [data-sv-campo]::selection{color:transparent!important;background:transparent!important}';

  function ligar() {
    if (ativo) return; ativo = true;
    document.documentElement.classList.add('sem-valores');
    if (!estilo) { estilo = document.createElement('style'); estilo.id = 'sem-valores-css'; estilo.textContent = CSS; document.head.appendChild(estilo); }
    var comecar = function () {
      if (!ativo || obs) return;
      varrer(document.body);
      obs = new MutationObserver(aoMudar);
      obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['data-valores', 'placeholder', 'aria-label'] });
    };
    if (document.body) comecar(); else document.addEventListener('DOMContentLoaded', comecar);
  }
  function desligar() {
    if (!ativo) return; ativo = false;
    if (obs) { obs.disconnect(); obs = null; }
    document.documentElement.classList.remove('sem-valores');
    // outra pessoa entrou no mesmo aparelho: os campos voltam a funcionar (o app refaz as telas na entrada)
    if (document.body) { var w = document.createTreeWalker(document.body, 4, null), n; while ((n = w.nextNode())) { var a = antes.get(n); if (a && n.nodeValue === a.para) n.nodeValue = a.de; } }
    var foras = document.querySelectorAll('[data-sv-fora]'); for (var f = 0; f < foras.length; f++) foras[f].removeAttribute('data-sv-fora');
    var campos = document.querySelectorAll('[data-sv-campo]');
    for (var i = 0; i < campos.length; i++) { var c = campos[i]; c.removeAttribute('data-sv-campo'); c.removeAttribute('tabindex'); c.removeAttribute('aria-hidden'); if (c.tagName === 'INPUT') c.readOnly = false; else c.disabled = false; }
  }
  function conferir() { if (semValores()) ligar(); else desligar(); }

  window.SemValores = { ativo: function () { return ativo; }, conferir: conferir, varrer: function (el) { if (ativo) varrer(el || document.body); } };
  conferir();
  window.addEventListener('equipe-changed', conferir);
  window.addEventListener('storage', function (e) { if (e.key === 'accessToken') setTimeout(conferir, 50); });
  setInterval(conferir, 3000);
})();
