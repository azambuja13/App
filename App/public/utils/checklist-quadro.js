/**
 * Checklist do evento: o quadro de marcar (nov/2026).
 *
 * Um arquivo só, sem dependência, usado em dois lugares com o MESMO conteúdo:
 *   - no app (utils/checklist-quadro.js, dentro da tela do checklist);
 *   - na página que a equipe abre pelo link, servida pela API (/docs-assets/checklist-quadro.js).
 * Mudou aqui, copie para o par (precificacao-api/src/public/checklist-quadro.js).
 *
 * Três etapas: 1 Separar e 2 Carregar (antes do evento), 3 Depois (equipamentos que voltaram e sobras).
 * Cada toque aparece na hora e vai para o servidor em seguida; sem internet fica guardado e sobe sozinho.
 *
 *   var q = ChecklistQuadro.montar(elemento, {
 *     dados: { itens, marcas },            // como a API devolve
 *     nome: 'Ana',                         // quem está marcando (texto ou função)
 *     enviar: function (marcas) {},        // Promise com os dados novos { itens, marcas }
 *     chaveFila: 'ckl_fila_<id>',          // onde guardar o que ainda não subiu
 *     aoMudar: function (dados, pendentes) {}
 *   });
 *   q.atualizar(dados); q.destruir();
 */
(function () {
  'use strict';
  if (window.ChecklistQuadro) return;

  var CSS = '' +
    '.ckq{font:16px/1.35 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;color:#1f1a17;-webkit-tap-highlight-color:transparent}' +
    '.ckq *{box-sizing:border-box}' +
    '.ckq-abas{display:flex;gap:6px;position:sticky;top:0;z-index:3;background:var(--ckq-fundo,#f7f3ee);padding:8px 0}' +
    '.ckq-aba{flex:1 1 0;min-width:0;border:2px solid #e7dfd6;background:#fff;border-radius:12px;padding:8px 6px;text-align:center;cursor:pointer;font:inherit;color:inherit}' +
    '.ckq-aba b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.ckq-aba span{display:block;font-size:12px;color:#6b6259}' +
    '.ckq-aba[aria-selected="true"]{border-color:#e8692c;background:#fff4ec}' +
    '.ckq-aba.ok span{color:#15803d;font-weight:700}' +
    '.ckq-topo{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:4px 0 10px}' +
    '.ckq-prog{flex:1 1 140px;height:10px;border-radius:99px;background:#e7dfd6;overflow:hidden}' +
    '.ckq-prog i{display:block;height:100%;background:#15803d;border-radius:99px;transition:width .2s}' +
    '.ckq-falta{font-size:14px;font-weight:700;white-space:nowrap}' +
    '.ckq-busca{flex:1 1 150px;min-width:0;padding:10px 12px;border:1px solid #cfc6bc;border-radius:10px;font:inherit;background:#fff}' +
    '.ckq-chip{border:1px solid #cfc6bc;background:#fff;border-radius:99px;padding:9px 14px;font:inherit;font-size:14px;font-weight:600;cursor:pointer;color:inherit;white-space:nowrap}' +
    '.ckq-chip[aria-pressed="true"]{background:#1f1a17;color:#fff;border-color:#1f1a17}' +
    '.ckq-aviso{border-radius:10px;padding:9px 12px;font-size:14px;margin:0 0 10px}' +
    '.ckq-aviso.fila{background:#fffbeb;border:1px solid #fde68a;color:#92400e}' +
    '.ckq-aviso.erro{background:#fef2f2;border:1px solid #fecaca;color:#991b1b}' +
    '.ckq-aviso.feito{background:#f0fdf4;border:1px solid #bbf7d0;color:#166534;display:flex;align-items:center;justify-content:space-between;gap:10px}' +
    '.ckq-aviso button{border:0;background:none;font:inherit;font-weight:700;text-decoration:underline;color:inherit;cursor:pointer;padding:4px}' +
    '.ckq-g{margin:0 0 12px;background:#fff;border:1px solid #e7dfd6;border-radius:14px;overflow:hidden}' +
    '.ckq-gt{display:flex;align-items:center;gap:8px;width:100%;padding:11px 12px;background:#faf6f1;border:0;border-bottom:1px solid #e7dfd6;font:inherit;color:inherit;cursor:pointer;text-align:left}' +
    '.ckq-g.fechado .ckq-gt{border-bottom:0}' +
    '.ckq-gt b{flex:1 1 auto;min-width:0;font-size:15px}' +
    '.ckq-gt .n{font-size:13px;color:#6b6259;white-space:nowrap}' +
    '.ckq-gt .n.ok{color:#15803d;font-weight:700}' +
    '.ckq-todos{border:1px solid #bbf7d0;background:#f0fdf4;color:#166534;border-radius:99px;padding:7px 12px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap}' +
    '.ckq-i{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:9px 12px;border:0;border-top:1px solid #f1ebe4;background:#fff;font:inherit;color:inherit;text-align:left;cursor:pointer}' +
    '.ckq-g .ckq-i:first-of-type{border-top:0}' +
    '.ckq-cx{flex:0 0 30px;width:30px;height:30px;border-radius:8px;border:2px solid #b8aea3;display:flex;align-items:center;justify-content:center;font-size:19px;font-weight:800;color:#fff;background:#fff}' +
    '.ckq-i.on .ckq-cx{background:#15803d;border-color:#15803d}' +
    '.ckq-i.on .ckq-nm{color:#6b6259;text-decoration:line-through}' +
    '.ckq-tx{flex:1 1 auto;min-width:0}' +
    '.ckq-nm{font-weight:600;overflow-wrap:anywhere}' +
    '.ckq-sub{font-size:12px;color:#6b6259;margin-top:1px}' +
    '.ckq-sub .at{color:#92400e;font-weight:600}' +
    '.ckq-qt{flex:0 0 auto;font-weight:700;white-space:nowrap;font-size:15px}' +
    '.ckq-tag{display:inline-block;font-size:11px;font-weight:700;border-radius:99px;padding:1px 7px;background:#e0e7ff;color:#3730a3;margin-left:6px;vertical-align:middle}' +
    '.ckq-i.linha{cursor:default;flex-wrap:wrap}' +
    '.ckq-op{display:flex;gap:6px;flex:1 1 100%;margin-top:2px}' +
    '.ckq-op button{flex:1 1 0;min-height:42px;border:2px solid #e7dfd6;background:#fff;border-radius:10px;font:inherit;font-size:14px;font-weight:700;color:#4b443d;cursor:pointer}' +
    '.ckq-op button[aria-pressed="true"].ok{background:#15803d;border-color:#15803d;color:#fff}' +
    '.ckq-op button[aria-pressed="true"].faltou{background:#b45309;border-color:#b45309;color:#fff}' +
    '.ckq-op button[aria-pressed="true"].quebrou{background:#b91c1c;border-color:#b91c1c;color:#fff}' +
    '.ckq-sb{display:flex;align-items:center;gap:6px;flex:0 0 auto}' +
    '.ckq-sb input{width:84px;padding:9px 8px;border:1px solid #cfc6bc;border-radius:10px;font:inherit;text-align:right;background:#fff}' +
    '.ckq-sb input.tem{border-color:#15803d;background:#f0fdf4;font-weight:700}' +
    '.ckq-sb span{font-size:13px;color:#6b6259;min-width:18px}' +
    '.ckq-vazio{text-align:center;color:#6b6259;padding:26px 12px;font-size:15px}' +
    '@media (max-width:420px){.ckq-aba{padding:8px 2px}.ckq-aba b{font-size:13.5px}.ckq-i{gap:10px;padding:9px 10px}.ckq-op button{font-size:13.5px}}' +
    '@media print{.ckq-abas,.ckq-topo,.ckq-aviso,.ckq-todos{display:none!important}}';

  function css() {
    if (document.getElementById('ckq-css')) return;
    var s = document.createElement('style'); s.id = 'ckq-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function semAcento(v) { return String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function fmtQtd(q) {
    if (q == null || q === '') return '';
    var n = Number(q); if (!isFinite(n)) return '';
    return n.toLocaleString('pt-BR', { maximumFractionDigits: n < 10 ? 3 : n < 100 ? 2 : 1 });
  }
  /** Para dentro de um campo de digitar: vírgula decimal e sem ponto de milhar (o ponto seria lido como decimal) */
  function fmtCampo(q) { var n = Number(q); return isFinite(n) ? String(Math.round(n * 1000) / 1000).replace('.', ',') : ''; }
  function hora(iso) {
    var d = new Date(iso); if (isNaN(d)) return '';
    var hoje = new Date(); var mesmoDia = d.toDateString() === hoje.toDateString();
    var hm = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    return mesmoDia ? hm : ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + ' ' + hm;
  }
  function numero(v) { var n = parseFloat(String(v == null ? '' : v).replace(/\./g, function (p, i, s) { return s.indexOf(',') >= 0 ? '' : p; }).replace(',', '.')); return isFinite(n) && n >= 0 ? Math.round(n * 1000) / 1000 : null; }

  var TIPO_NOME = { insumo: 'Insumos', apoio: 'Apoio', equipamento: 'Equipamentos' };
  var TIPO_ICONE = { insumo: '🧺', apoio: '📦', equipamento: '🔧' };
  var ORDEM = { insumo: 0, apoio: 1, equipamento: 2 };

  /** Contas das três etapas (as mesmas que a API faz no resumo) */
  function resumo(itens, marcas) {
    var m = marcas || {}; var r = { total: 0, sep: 0, car: 0, equip: 0, vol: 0, faltou: 0, quebrou: 0, sobras: 0 };
    (itens || []).forEach(function (it) {
      var x = m[it.id] || {};
      r.total++; if (x.sep) r.sep++; if (x.car) r.car++;
      if (it.tipo === 'equipamento') { r.equip++; if (x.vol) { r.vol++; if (x.vol.st === 'faltou') r.faltou++; if (x.vol.st === 'quebrou') r.quebrou++; } }
      else if (x.sob && x.sob.qtd > 0) r.sobras++;
    });
    return r;
  }

  function montar(el, op) {
    css();
    op = op || {};
    var base = { itens: [], marcas: {} };      // o que o servidor disse por último
    var fila = [];                              // marcações que ainda não subiram
    var etapa = op.etapaInicial || 'sep';
    var soFalta = false, busca = '', fechados = {}, erro = '', desfazer = null, desfazerT = null;
    var enviando = false, tentarT = null, vivo = true, adiado = false;

    function lerFila() {
      if (!op.chaveFila) return;
      try { var v = JSON.parse(localStorage.getItem(op.chaveFila) || '[]'); if (Array.isArray(v)) fila = v.slice(0, 2000); } catch (e) { /* sem armazenamento: a fila fica só na memória */ }
    }
    function gravarFila() {
      if (!op.chaveFila) return;
      try { if (fila.length) localStorage.setItem(op.chaveFila, JSON.stringify(fila)); else localStorage.removeItem(op.chaveFila); } catch (e) { /* idem */ }
    }
    function quem() { var n = typeof op.nome === 'function' ? op.nome() : op.nome; return n || 'você'; }

    /** Marcas como a pessoa vê: as do servidor com as que ainda não subiram por cima */
    function marcasAgora() {
      if (!fila.length) return base.marcas || {};
      var m = {}; var b = base.marcas || {}; var k;
      for (k in b) if (Object.prototype.hasOwnProperty.call(b, k)) m[k] = b[k];
      fila.forEach(function (f) {
        var atual = {}; var a = m[f.itemId] || {}; var c;
        for (c in a) if (Object.prototype.hasOwnProperty.call(a, c)) atual[c] = a[c];
        var v = null;
        if (f.campo === 'sep' || f.campo === 'car') v = f.valor ? { em: f.em, por: f.por, fila: true } : null;
        else if (f.campo === 'vol') v = f.valor ? { st: f.valor, em: f.em, por: f.por, fila: true } : null;
        else v = f.valor == null ? null : { qtd: f.valor, em: f.em, por: f.por, fila: true };
        atual[f.campo] = v; m[f.itemId] = atual;
      });
      return m;
    }
    function dadosAgora() { return { itens: base.itens || [], marcas: marcasAgora() }; }

    function avisarHost() { if (typeof op.aoMudar === 'function') { try { op.aoMudar(dadosAgora(), fila.length); } catch (e) { /* o quadro não depende do host */ } } }

    // ------------------------------------------------------------ envio
    function agendar(ms) { clearTimeout(tentarT); if (vivo) tentarT = setTimeout(subir, ms); }
    function subir() {
      if (!vivo || enviando || !fila.length || typeof op.enviar !== 'function') return;
      enviando = true;
      var lote = fila.slice(0, 200);
      var corpo = lote.map(function (f) { return { itemId: f.itemId, campo: f.campo, valor: f.valor, em: f.em }; });
      Promise.resolve().then(function () { return op.enviar(corpo); }).then(function (novo) {
        enviando = false;
        fila = fila.filter(function (f) { return lote.indexOf(f) < 0; });
        gravarFila(); erro = '';
        if (novo && novo.itens) base = { itens: novo.itens, marcas: novo.marcas || {} };
        desenhar(); avisarHost();
        if (fila.length) agendar(50);
      }).catch(function (e) {
        enviando = false;
        var st = e && (e.statusCode || e.status);
        if (st && st >= 400 && st < 500 && st !== 408 && st !== 429) {
          // o servidor recusou (link desligado, item que saiu da lista): não adianta tentar de novo
          fila = fila.filter(function (f) { return lote.indexOf(f) < 0; }); gravarFila();
          erro = (e && e.message) || 'Não foi possível salvar as marcações.';
        } else {
          agendar(8000);
        }
        desenhar(); avisarHost();
      });
    }
    function naFila(itemId, campo, valor) {
      // a marcação mais nova do mesmo item e campo troca a que ainda esperava
      fila = fila.filter(function (f) { return !(f.itemId === itemId && f.campo === campo); });
      fila.push({ itemId: itemId, campo: campo, valor: valor, em: new Date().toISOString(), por: quem() });
    }
    function marcar(lista, comDesfazer) {
      if (!lista.length) return;
      var antes = marcasAgora();
      var volta = lista.map(function (x) {
        var a = (antes[x.itemId] || {})[x.campo];
        var v = !a ? null : x.campo === 'vol' ? a.st : x.campo === 'sob' ? a.qtd : true;
        return { itemId: x.itemId, campo: x.campo, valor: v };
      });
      lista.forEach(function (x) { naFila(x.itemId, x.campo, x.valor); });
      gravarFila();
      clearTimeout(desfazerT); desfazer = null;
      if (comDesfazer) {
        desfazer = { texto: comDesfazer, volta: volta };
        desfazerT = setTimeout(function () { desfazer = null; desenhar(); }, 9000);
      }
      desenhar(); avisarHost(); agendar(350);
    }

    // ------------------------------------------------------------ desenho
    function feito(it, m) {
      var x = m[it.id] || {};
      if (etapa === 'sep') return !!x.sep;
      if (etapa === 'car') return !!x.car;
      return it.tipo === 'equipamento' ? !!x.vol : false;
    }
    function grupos(itens) {
      var mapa = {}; var ordem = [];
      itens.forEach(function (it) {
        var tipo = TIPO_NOME[it.tipo] ? it.tipo : 'insumo';
        var g = tipo === 'insumo' ? (it.grupo || 'Outros') : '';
        var k = tipo + '|' + g;
        if (!mapa[k]) { mapa[k] = { k: k, tipo: tipo, nome: g, itens: [] }; ordem.push(mapa[k]); }
        mapa[k].itens.push(it);
      });
      ordem.sort(function (a, b) { return (ORDEM[a.tipo] - ORDEM[b.tipo]) || a.nome.localeCompare(b.nome, 'pt-BR'); });
      ordem.forEach(function (g) { g.itens.sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); }); });
      return ordem;
    }
    function linha(it, m, usouCarga) {
      var x = m[it.id] || {};
      var qt = it.qtd != null ? '<span class="ckq-qt">' + esc(fmtQtd(it.qtd)) + (it.un ? ' ' + esc(it.un) : '') + '</span>' : '';
      var tag = it.cliente ? '<span class="ckq-tag">cliente traz</span>' : '';
      if (etapa !== 'dep') {
        var mk = x[etapa]; var sub = '';
        if (mk) sub = esc(mk.por || '') + (mk.em ? ' · ' + hora(mk.em) : '') + (mk.fila ? ' · aguardando internet' : '');
        else if (etapa === 'car' && !x.sep) sub = '<span class="at">ainda não separado</span>';
        return '<button type="button" class="ckq-i' + (mk ? ' on' : '') + '" data-a="t" data-i="' + esc(it.id) + '" aria-pressed="' + (mk ? 'true' : 'false') + '">' +
          '<span class="ckq-cx" aria-hidden="true">' + (mk ? '✓' : '') + '</span>' +
          '<span class="ckq-tx"><span class="ckq-nm">' + esc(it.nome) + '</span>' + tag + (sub ? '<div class="ckq-sub">' + sub + '</div>' : '') + '</span>' + qt + '</button>';
      }
      if (it.tipo === 'equipamento') {
        var st = x.vol && x.vol.st;
        var b = function (v, t) { return '<button type="button" class="' + v + '" data-a="v" data-v="' + v + '" data-i="' + esc(it.id) + '" aria-pressed="' + (st === v ? 'true' : 'false') + '">' + t + '</button>'; };
        var s2 = x.vol ? esc(x.vol.por || '') + (x.vol.em ? ' · ' + hora(x.vol.em) : '') + (x.vol.fila ? ' · aguardando internet' : '') : (x.car || !usouCarga ? '' : '<span class="at">não foi marcado como carregado</span>');
        return '<div class="ckq-i linha"><span class="ckq-tx"><span class="ckq-nm">' + esc(it.nome) + '</span>' + (s2 ? '<div class="ckq-sub">' + s2 + '</div>' : '') + '</span>' + qt +
          '<div class="ckq-op">' + b('ok', 'Voltou') + b('faltou', 'Faltou') + b('quebrou', 'Quebrou') + '</div></div>';
      }
      var sq = x.sob && x.sob.qtd != null ? x.sob.qtd : null;
      var s3 = 'levou ' + (it.qtd != null ? esc(fmtQtd(it.qtd)) + (it.un ? ' ' + esc(it.un) : '') : '') + (x.sob ? ' · ' + esc(x.sob.por || '') + (x.sob.est ? ' · já no estoque' : '') + (x.sob.fila ? ' · aguardando internet' : '') : '');
      return '<div class="ckq-i linha" style="flex-wrap:nowrap"><span class="ckq-tx"><span class="ckq-nm">' + esc(it.nome) + '</span>' + tag + '<div class="ckq-sub">' + s3 + '</div></span>' +
        '<label class="ckq-sb"><input inputmode="decimal" autocomplete="off" placeholder="sobrou" aria-label="Quanto sobrou de ' + esc(it.nome) + '" data-a="s" data-i="' + esc(it.id) + '" value="' + (sq != null ? esc(fmtCampo(sq)) : '') + '"' + (sq > 0 ? ' class="tem"' : '') + (x.sob && x.sob.est ? ' disabled' : '') + '><span>' + esc(it.un || '') + '</span></label></div>';
    }
    function desenhar() {
      if (!vivo) return;
      // digitando a sobra: redesenhar agora tiraria o cursor do campo; fica para quando sair dele
      var foco = document.activeElement;
      if (foco && el.contains(foco) && foco.tagName === 'INPUT' && foco.getAttribute('data-a') === 's') { adiado = true; return; }
      adiado = false;
      var d = dadosAgora(); var m = d.marcas; var r = resumo(d.itens, m);
      var aba = function (k, t, n, de) {
        var ok = de > 0 && n >= de;
        return '<button type="button" role="tab" class="ckq-aba' + (ok ? ' ok' : '') + '" data-a="e" data-e="' + k + '" aria-selected="' + (etapa === k ? 'true' : 'false') + '"><b>' + t + '</b><span>' + (de ? (ok ? '✓ ' : '') + n + ' de ' + de : (k === 'dep' && r.sobras ? r.sobras + ' com sobra' : '—')) + '</span></button>';
      };
      var feitos = etapa === 'sep' ? r.sep : etapa === 'car' ? r.car : r.vol;
      var de = etapa === 'dep' ? r.equip : r.total;
      var falta = Math.max(0, de - feitos);
      partes.abas.innerHTML = aba('sep', '1 Separar', r.sep, r.total) + aba('car', '2 Carregar', r.car, r.total) + aba('dep', '3 Depois', r.vol, r.equip);
      partes.prog.innerHTML = (de ? '<div class="ckq-prog" role="progressbar" aria-valuemin="0" aria-valuemax="' + de + '" aria-valuenow="' + feitos + '"><i style="width:' + (de ? Math.round(feitos / de * 100) : 0) + '%"></i></div>' +
        '<span class="ckq-falta">' + (falta ? (falta === 1 ? 'Falta 1' : 'Faltam ' + falta) : '✓ Tudo conferido') + '</span>' : '') +
        (etapa === 'dep' && (r.faltou || r.quebrou) ? '<span class="ckq-falta" style="color:#b91c1c">' + [r.faltou ? r.faltou + ' faltou' : '', r.quebrou ? r.quebrou + ' quebrou' : ''].filter(Boolean).join(' · ') + '</span>' : '');
      partes.chip.setAttribute('aria-pressed', soFalta ? 'true' : 'false');
      var h = '';
      if (erro) h += '<div class="ckq-aviso erro" role="alert">' + esc(erro) + '</div>';
      if (fila.length) h += '<div class="ckq-aviso fila">' + (fila.length === 1 ? '1 marcação guardada' : fila.length + ' marcações guardadas') + ' neste aparelho. Sobem sozinhas quando a internet voltar.</div>';
      if (desfazer) h += '<div class="ckq-aviso feito"><span>' + esc(desfazer.texto) + '</span><button type="button" data-a="d">Desfazer</button></div>';
      partes.avisos.innerHTML = h; h = '';

      var termo = semAcento(busca).trim(); var algum = false;
      var lista = d.itens.filter(function (it) {
        if (termo && semAcento(it.nome).indexOf(termo) < 0) return false;
        if (soFalta && etapa !== 'dep' && feito(it, m)) return false;
        if (soFalta && etapa === 'dep' && (it.tipo !== 'equipamento' || feito(it, m))) return false;
        return true;
      });
      var gs = grupos(lista);
      if (etapa === 'dep') {
        // depois do evento: primeiro o que tem de voltar, depois as sobras
        gs.sort(function (a, b) { return ((a.tipo === 'equipamento' ? 0 : 1) - (b.tipo === 'equipamento' ? 0 : 1)) || (ORDEM[a.tipo] - ORDEM[b.tipo]) || a.nome.localeCompare(b.nome, 'pt-BR'); });
      }
      gs.forEach(function (g) {
        algum = true;
        var n = g.itens.filter(function (it) { return feito(it, m); }).length;
        var conta = etapa !== 'dep' || g.tipo === 'equipamento';
        var titulo = TIPO_ICONE[g.tipo] + ' ' + TIPO_NOME[g.tipo] + (g.nome ? ' · ' + esc(g.nome) : '') + (etapa === 'dep' && g.tipo !== 'equipamento' ? ' · sobras' : '');
        var fechado = !!fechados[etapa + g.k];
        var pend = g.itens.length - n;
        h += '<div class="ckq-g' + (fechado ? ' fechado' : '') + '"><div class="ckq-gt" role="button" tabindex="0" data-a="g" data-g="' + esc(g.k) + '" aria-expanded="' + (fechado ? 'false' : 'true') + '"><b>' + titulo + '</b>' +
          (conta ? '<span class="n' + (pend ? '' : ' ok') + '">' + (pend ? n + ' de ' + g.itens.length : '✓ ' + g.itens.length) + '</span>' : '<span class="n">' + g.itens.length + '</span>') +
          (conta && pend && !fechado ? '<button type="button" class="ckq-todos" data-a="x" data-g="' + esc(g.k) + '">✓ ' + (etapa === 'dep' ? 'todos voltaram' : 'todos') + '</button>' : '') +
          '<span aria-hidden="true">' + (fechado ? '▸' : '▾') + '</span></div>';
        // "não foi marcado como carregado" só faz sentido se a etapa de carregar foi usada neste evento
        if (!fechado) g.itens.forEach(function (it) { h += linha(it, m, r.car > 0); });
        h += '</div>';
      });
      if (!algum) h += '<div class="ckq-vazio">' + (!d.itens.length ? 'A lista está vazia.' : termo ? 'Nada encontrado para "' + esc(busca) + '".' : soFalta ? '✓ Não falta nada nesta etapa.' : 'Nada por aqui.') + '</div>';

      var y = window.pageYOffset; var rol = el.closest ? el.closest('[data-ckq-rolagem]') : null; var yr = rol ? rol.scrollTop : 0;
      partes.lista.innerHTML = h;
      if (rol) { if (Math.abs(rol.scrollTop - yr) > 2) rol.scrollTop = yr; } else if (Math.abs(window.pageYOffset - y) > 2) window.scrollTo(0, y);
    }

    // ------------------------------------------------------------ toques
    function itensDoGrupo(k) {
      var d = dadosAgora();
      var g = grupos(d.itens).filter(function (x) { return x.k === k; })[0];
      return g ? g.itens : [];
    }
    function aoClicar(ev) {
      var t = ev.target; while (t && t !== el && !(t.getAttribute && t.getAttribute('data-a'))) t = t.parentNode;
      if (!t || t === el) return;
      var a = t.getAttribute('data-a'); var id = t.getAttribute('data-i'); var m = marcasAgora();
      if (a === 'e') { etapa = t.getAttribute('data-e'); soFalta = false; desenhar(); return; }
      if (a === 'f') { soFalta = !soFalta; desenhar(); return; }
      if (a === 'g') { var kg = etapa + t.getAttribute('data-g'); fechados[kg] = !fechados[kg]; desenhar(); return; }
      if (a === 'd') { var v = desfazer; desfazer = null; clearTimeout(desfazerT); if (v) marcar(v.volta); return; }
      if (a === 'x') {
        ev.stopPropagation();
        var lista = [];
        itensDoGrupo(t.getAttribute('data-g')).forEach(function (it) {
          var x = m[it.id] || {};
          if (etapa === 'dep') { if (it.tipo === 'equipamento' && !x.vol) lista.push({ itemId: it.id, campo: 'vol', valor: 'ok' }); return; }
          if (!x[etapa]) lista.push({ itemId: it.id, campo: etapa, valor: true });
          // carregado sem ter sido marcado como separado: marca as duas etapas
          if (etapa === 'car' && !x.sep) lista.push({ itemId: it.id, campo: 'sep', valor: true });
        });
        var n = lista.filter(function (x) { return x.campo === (etapa === 'dep' ? 'vol' : etapa); }).length;
        marcar(lista, n + (n === 1 ? ' item marcado' : ' itens marcados'));
        return;
      }
      if (a === 't' && id) {
        var x = m[id] || {}; var ligar = !x[etapa];
        var l2 = [{ itemId: id, campo: etapa, valor: ligar }];
        if (ligar && etapa === 'car' && !x.sep) l2.push({ itemId: id, campo: 'sep', valor: true });
        marcar(l2); return;
      }
      if (a === 'v' && id) {
        var atual = (m[id] || {}).vol; var novo = t.getAttribute('data-v');
        marcar([{ itemId: id, campo: 'vol', valor: atual && atual.st === novo ? null : novo }]); return;
      }
    }
    function aoMudarCampo(ev) {
      var t = ev.target; if (!t || !t.getAttribute) return;
      if (t.getAttribute('data-a') !== 's') return;
      var id = t.getAttribute('data-i'); var bruto = String(t.value || '').trim();
      var q = bruto === '' ? null : numero(bruto);
      if (bruto !== '' && q == null) { t.value = ''; return; }
      var atual = (marcasAgora()[id] || {}).sob;
      if ((atual ? atual.qtd : null) === q) return;
      marcar([{ itemId: id, campo: 'sob', valor: q }]);
    }
    function aoDigitar(ev) {
      var t = ev.target; if (!t || !t.getAttribute || t.getAttribute('data-a') !== 'b') return;
      busca = t.value; desenhar();
    }
    function aoSair(ev) {
      var t = ev.target;
      if (adiado && t && t.getAttribute && t.getAttribute('data-a') === 's') setTimeout(function () { if (adiado) desenhar(); }, 0);
    }
    function aoTeclar(ev) {
      var t = ev.target; if (!t || !t.getAttribute) return;
      if (ev.key === 'Enter' && t.getAttribute('data-a') === 's') { t.blur(); return; }
      if ((ev.key === 'Enter' || ev.key === ' ') && t.getAttribute('data-a') === 'g') { ev.preventDefault(); aoClicar(ev); }
    }
    function aoVoltarInternet() { agendar(200); }

    el.classList.add('ckq');
    el.innerHTML = '<div class="ckq-abas" role="tablist" data-p="abas"></div><div class="ckq-topo" data-p="prog"></div>' +
      '<div class="ckq-topo"><input class="ckq-busca" type="search" placeholder="🔍 Buscar item" aria-label="Buscar item" data-a="b">' +
      '<button type="button" class="ckq-chip" data-a="f" aria-pressed="false">Só o que falta</button></div><div data-p="avisos"></div><div data-p="lista"></div>';
    var partes = { abas: el.querySelector('[data-p="abas"]'), prog: el.querySelector('[data-p="prog"]'), avisos: el.querySelector('[data-p="avisos"]'), lista: el.querySelector('[data-p="lista"]'), chip: el.querySelector('[data-a="f"]') };
    el.addEventListener('click', aoClicar);
    el.addEventListener('change', aoMudarCampo);
    el.addEventListener('input', aoDigitar);
    el.addEventListener('focusout', aoSair);
    el.addEventListener('keydown', aoTeclar);
    window.addEventListener('online', aoVoltarInternet);

    lerFila();
    if (op.dados) base = { itens: op.dados.itens || [], marcas: op.dados.marcas || {} };
    desenhar(); avisarHost();
    if (fila.length) agendar(300);

    return {
      /** Chegou coisa nova do servidor (outra pessoa marcou, a lista mudou) */
      atualizar: function (dados) {
        if (!dados || !dados.itens) return;
        base = { itens: dados.itens, marcas: dados.marcas || {} };
        desenhar(); avisarHost();
      },
      dados: dadosAgora,
      pendentes: function () { return fila.length; },
      etapa: function (e) { if (e) { etapa = e; desenhar(); } return etapa; },
      enviarAgora: subir,
      destruir: function () {
        vivo = false; clearTimeout(tentarT); clearTimeout(desfazerT);
        el.removeEventListener('click', aoClicar); el.removeEventListener('change', aoMudarCampo);
        el.removeEventListener('input', aoDigitar); el.removeEventListener('focusout', aoSair); el.removeEventListener('keydown', aoTeclar);
        window.removeEventListener('online', aoVoltarInternet);
        el.innerHTML = '';
      }
    };
  }

  window.ChecklistQuadro = { montar: montar, resumo: resumo, fmtQtd: fmtQtd };
})();
