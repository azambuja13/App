/**
 * Aviso rápido — nov/2026.
 *
 * O app usava a caixa do navegador ("app.chefazambuja.com diz… OK") para tudo: confirmar que deu certo,
 * avisar de um campo faltando, mostrar um erro. Ela trava a tela até tocar em OK. Eram 240 pontos.
 * Agora toda mensagem dessas aparece embaixo, sem travar, e some sozinha:
 *   - deu certo ou informação: escuro, de 3,5 a 10 s conforme o tamanho do texto;
 *   - atenção (⚠ ou "Atenção"): âmbar, 12 s;
 *   - erro (❌, "Erro", "Não foi possível", "Falha"): vermelho, de 8 a 20 s.
 * Dá para fechar no × a qualquer hora. Pergunta com "Cancelar / OK" (excluir, salvar sem lucro) não muda:
 * essas continuam na caixa do navegador, porque são uma escolha.
 *
 * window.alert passa a chamar este aviso, então todo alert() do app, antigo ou novo, já sai assim.
 * Para o raro caso que precise mesmo parar a tela: window.alertaQueTrava('texto').
 *
 * Uso direto: window.AvisoRapido.mostrar('Texto', { acao: { rotulo: 'Ver cardápio', aoTocar: fn }, ms: 4000, tipo: 'ok' })
 *             window.AvisoRapido.aoRecarregar('Texto')  → aparece depois que a página recarregar
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.AvisoRapido) return;
  var relogio = null, mostradoEm = 0, atual = null;
  var PENDENTE = 'avisoRapidoPendente';
  var CORES = { ok: '#1f2937', atencao: '#92400e', erro: '#991b1b' };
  function estilo() {
    if (document.getElementById('aviso-rapido-css')) return;
    var st = document.createElement('style'); st.id = 'aviso-rapido-css';
    st.textContent =
      '#aviso-rapido{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;gap:12px;' +
      'max-width:min(560px,calc(100vw - 24px));max-height:60vh;overflow:auto;background:#1f2937;color:#fff;border-radius:12px;padding:12px 14px;font-size:15px;line-height:1.35;' +
      'box-shadow:0 10px 30px rgba(0,0,0,.28);animation:aviso-rapido-sobe .18s ease-out}' +
      '@media (max-width:1023px){#aviso-rapido{bottom:calc(96px + env(safe-area-inset-bottom,0px));width:calc(100vw - 24px)}}' +
      '#aviso-rapido .ar-texto{flex:1;min-width:0;overflow-wrap:anywhere;white-space:pre-line}' +
      '#aviso-rapido .ar-acao{flex:0 0 auto;background:#ea580c!important;color:#fff!important;border:0!important;border-radius:9px!important;padding:8px 12px!important;min-height:36px!important;font-size:14px!important;font-weight:600!important;white-space:nowrap}' +
      '#aviso-rapido[data-tipo="erro"] .ar-acao,#aviso-rapido[data-tipo="atencao"] .ar-acao{background:#fff!important;color:#1f2937!important}' +
      '#aviso-rapido .ar-fechar{flex:0 0 auto;background:none!important;color:#e5e7eb!important;border:0!important;padding:4px 6px!important;min-height:32px!important;font-size:18px!important;line-height:1!important}' +
      '@keyframes aviso-rapido-sobe{from{opacity:0;transform:translate(-50%,10px)}to{opacity:1;transform:translate(-50%,0)}}' +
      '@media (prefers-reduced-motion:reduce){#aviso-rapido{animation:none}}' +
      '@media print{#aviso-rapido{display:none!important}}';
    document.head.appendChild(st);
  }
  function tipoDe(t) {
    if (/^\s*(\u274C|\uD83D\uDEAB)|^\s*erro\b|n[\u00E3a]o foi poss[\u00EDi]vel|\bfalh(a|ou)\b/i.test(t)) return 'erro';
    if (/\u26A0|aten[\u00E7c][\u00E3a]o/i.test(t)) return 'atencao';
    return 'ok';
  }
  function tempoDe(tipo, t) {
    var porTamanho = 2500 + t.length * 45;
    if (tipo === 'erro') return Math.max(8000, Math.min(20000, porTamanho + 3000));
    if (tipo === 'atencao') return 12000;
    return Math.max(3500, Math.min(10000, porTamanho));
  }
  function fechar() { if (relogio) { clearTimeout(relogio); relogio = null; } var e = document.getElementById('aviso-rapido'); if (e) e.remove(); atual = null; }
  function mostrar(texto, opc) {
    opc = opc || {};
    var t = String(texto == null ? '' : texto);
    var tipo = opc.tipo || 'ok';
    // dois avisos em seguida (um logo depois do outro): o segundo não apaga o primeiro, entra embaixo dele
    if (atual && !opc.acao && !atual.acao && Date.now() - mostradoEm < 1500 && atual.texto !== t) {
      t = atual.texto + '\n' + t;
      if (atual.tipo === 'erro' || tipo === 'erro') tipo = 'erro'; else if (atual.tipo === 'atencao' || tipo === 'atencao') tipo = 'atencao';
    }
    if (!document.body) { try { window.alertaQueTrava(t); } catch (e0) { /* sem tela */ } return null; }
    estilo(); fechar();
    var e = document.createElement('div'); e.id = 'aviso-rapido'; e.setAttribute('data-testid', 'aviso-rapido'); e.setAttribute('data-tipo', tipo);
    e.setAttribute('role', tipo === 'erro' ? 'alert' : 'status'); e.setAttribute('aria-live', tipo === 'erro' ? 'assertive' : 'polite');
    e.style.background = CORES[tipo] || CORES.ok;
    var s = document.createElement('span'); s.className = 'ar-texto'; s.textContent = t; e.appendChild(s);
    if (opc.acao && opc.acao.rotulo && typeof opc.acao.aoTocar === 'function') {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ar-acao'; b.setAttribute('data-testid', 'aviso-rapido-acao'); b.textContent = opc.acao.rotulo;
      b.onclick = function () { fechar(); try { opc.acao.aoTocar(); } catch (err) { console.error(err); } };
      e.appendChild(b);
    }
    var x = document.createElement('button'); x.type = 'button'; x.className = 'ar-fechar'; x.setAttribute('aria-label', 'Fechar aviso'); x.textContent = '\u00D7'; x.onclick = fechar; e.appendChild(x);
    document.body.appendChild(e);
    atual = { texto: t, tipo: tipo, acao: !!opc.acao }; mostradoEm = Date.now();
    var ms = opc.ms || (opc.acao && tipo === 'ok' ? Math.max(5000, tempoDe(tipo, t)) : tempoDe(tipo, t));
    var arma = function () { if (relogio) clearTimeout(relogio); relogio = setTimeout(fechar, ms); };
    // com o mouse em cima, não some
    e.addEventListener('mouseenter', function () { if (relogio) { clearTimeout(relogio); relogio = null; } });
    e.addEventListener('mouseleave', arma);
    arma();
    return e;
  }
  /** Mensagem comum (o que era alert): escolhe a cor e o tempo pelo texto. */
  function avisar(texto) {
    var t = String(texto == null ? '' : texto).replace(/\n{2,}/g, '\n').replace(/^\s+|\s+$/g, '');
    if (!t) return;
    var tipo = tipoDe(t);
    if (tipo === 'ok') t = t.replace(/^\u2705\s*/, '\u2713 ');
    mostrar(t, { tipo: tipo });
  }
  /** Para quando a página vai recarregar em seguida: o aviso aparece depois da recarga. */
  function aoRecarregar(texto) {
    try { sessionStorage.setItem(PENDENTE, String(texto == null ? '' : texto)); } catch (e) { window.alertaQueTrava(texto); }
  }
  function pendente() {
    var t = null;
    try { t = sessionStorage.getItem(PENDENTE); if (t !== null) sessionStorage.removeItem(PENDENTE); } catch (e) { t = null; }
    if (t) setTimeout(function () { avisar(t); }, 2500);
  }

  var nativo = typeof window.alert === 'function' ? window.alert.bind(window) : function () {};
  window.alertaQueTrava = nativo;
  window.alert = function (texto) { try { avisar(texto); } catch (e) { nativo(texto); } };
  window.AvisoRapido = { mostrar: mostrar, fechar: fechar, avisar: avisar, sucesso: avisar, aoRecarregar: aoRecarregar };
  window.avisarSucesso = avisar;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pendente); else pendente();
})();
