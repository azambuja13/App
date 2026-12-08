/**
 * Convidados a mais no dia do evento (dez/2026, PREMIUM).
 *
 * 1. Excedente.Campo — na proposta (Termos): "Cobrar convidados a mais" + tolerância. Vai no JSON da proposta:
 *    excedente { ativo, tolerancia }. Ligado, o contrato ganha a cláusula sozinho.
 * 2. Excedente.Painel — no checklist do evento, aba "Contagem": +1 / +5 / −1 na entrada, avisos (passou do
 *    contratado, a comida pode não dar), "Fechar contagem", tela do cliente (confere, assina e paga por PIX)
 *    e "Marcar como recebido" (entra no Financeiro).
 * A equipe também conta pelo link do checklist (/k/<token>). O sistema não recebe nem confere pagamento.
 * API: /api/excedente/:proposalId (GET) · /contar · /fechar · /reabrir · /dispensar · /recebido (POST e DELETE)
 */
(function () {
'use strict';
var h = function () { return window.React.createElement.apply(null, arguments); };
var api = function () { return window.PrecificacaoAPI && window.PrecificacaoAPI.api; };
var brl = function (v) { return (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); };
var temAcesso = function () { return !window.ConfigHelper || typeof window.ConfigHelper.hasFeatureAccess !== 'function' || window.ConfigHelper.hasFeatureAccess('excedente'); };
var avisar = function (t, op) { if (window.AvisoRapido && window.AvisoRapido.mostrar) window.AvisoRapido.mostrar(t, op); };
var pessoas = function (n) { return n + (n === 1 ? ' pessoa' : ' pessoas'); };
var dataHora = function (d) { try { return new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); } catch (e) { return ''; } };
var req = function (url, method, body) {
  var a = api();
  if (!a) return Promise.reject(new Error('Sem conexão com o servidor'));
  return a.request(url, { method: method || 'GET', body: body ? JSON.stringify(body) : undefined, noDedupe: true }).then(function (r) { return r && r.data !== undefined ? r.data : r; });
};
var mensagem = function (e) {
  var m = String((e && e.message) || '');
  if (e && e.statusCode === 402 && !/perfil/i.test(m)) return 'A cobrança de convidados a mais é do plano PREMIUM.';
  if (e && e.statusCode === 503) return 'A contagem de convidados ainda não está ativada no servidor. Avise o suporte.';
  return m || 'Não foi possível falar com o servidor. Confira a internet.';
};

// ---------------------------------------------------------------- 1. Campo da proposta
/** props: valor ({ ativo, tolerancia } | null), onChange, convidados, total */
function Campo(props) {
  var v = props.valor || {}, ativo = !!v.ativo;
  var conv = parseInt(props.convidados, 10) || 0, total = Number(props.total) || 0;
  var porPessoa = conv > 0 && total > 0 ? total / conv : 0;
  var tol = parseInt(v.tolerancia, 10) || 0;
  if (!temAcesso()) {
    return h('div', { className: 'text-sm text-gray-500', 'data-testid': 'excedente-campo-bloqueado' }, '👥 Cobrar convidados a mais no dia do evento: recurso do plano PREMIUM.');
  }
  var cls = 'px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent';
  return h('div', { 'data-testid': 'excedente-campo' },
    h('label', { className: 'flex items-center gap-2 cursor-pointer text-sm font-medium text-gray-700' },
      h('input', { type: 'checkbox', checked: ativo, 'data-testid': 'excedente-ativo', className: 'w-4 h-4 text-orange-600 border-gray-300 rounded focus:ring-orange-500',
        onChange: function (e) { props.onChange(e.target.checked ? { ativo: true, tolerancia: tol } : null); } }),
      '👥 Cobrar convidados a mais no dia do evento'),
    ativo ? h('div', { className: 'mt-2 pl-6' },
      h('div', { className: 'flex gap-2 items-center flex-wrap' },
        h('label', { htmlFor: 'excedente-tol', className: 'text-sm text-gray-700' }, 'Tolerância sem custo'),
        h('input', { id: 'excedente-tol', type: 'number', inputMode: 'numeric', min: '0', max: '500', step: '1', value: String(tol), className: cls, style: { width: 90 }, 'data-testid': 'excedente-tol',
          onChange: function (e) { var n = Math.max(0, Math.min(500, parseInt(e.target.value, 10) || 0)); props.onChange({ ativo: true, tolerancia: n }); } }),
        h('span', { className: 'text-sm text-gray-500' }, tol === 1 ? 'pessoa' : 'pessoas')),
      h('p', { className: 'text-xs text-gray-500 mt-1', 'data-testid': 'excedente-explica' },
        conv > 0
          ? 'No dia, a equipe conta quem entra. Cada pessoa além de ' + conv + (tol ? ' + ' + tol : '') + ' é cobrada pelo mesmo valor por pessoa' + (porPessoa > 0 ? ' (' + brl(porPessoa) + ')' : '') + ', por PIX, com a confirmação do cliente. A cláusula entra sozinha no contrato.'
          : 'Informe o número de convidados para calcular o valor por pessoa.'))
      : null);
}

// ---------------------------------------------------------------- 2. Painel da contagem (checklist do evento)
var CSS = '.exc-n{font-size:64px;font-weight:800;line-height:1;text-align:center;font-variant-numeric:tabular-nums}' +
  '.exc-de{text-align:center;color:#6b6259;font-size:14px;margin-top:4px}' +
  '.exc-bts{display:grid;grid-template-columns:1fr 1.5fr 1fr;gap:10px;margin-top:14px}' +
  '.exc-bts button{padding:18px 6px;border-radius:14px;border:1px solid #cfc6bc;background:#fff;font:inherit;font-size:22px;font-weight:800;cursor:pointer;color:#1f1a17;touch-action:manipulation}' +
  '.exc-bts .mais{background:#e8692c;border-color:#e8692c;color:#fff;font-size:28px}' +
  '.exc-bts button[disabled]{opacity:.5;cursor:default}' +
  '.exc-av{border-radius:12px;padding:10px 12px;font-size:14px;margin-top:10px;background:#fffbeb;border:1px solid #fde68a;color:#92400e}' +
  '.exc-av.comida{background:#fef2f2;border-color:#fecaca;color:#991b1b}' +
  '.exc-av.margem{background:#f0fdf4;border-color:#bbf7d0;color:#166534}' +
  '.exc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:10px}' +
  '.exc-k{background:#f7f3ee;border-radius:12px;padding:10px 12px}.exc-k b{display:block;font-size:20px;font-variant-numeric:tabular-nums}.exc-k span{color:#6b6259;font-size:13px}' +
  '.exc-valor{font-size:32px;font-weight:800;color:#b4471a;text-align:center;margin-top:12px;font-variant-numeric:tabular-nums}' +
  '.exc-qr{width:220px;max-width:70%;margin:12px auto;border:1px solid #e5e7eb;border-radius:12px;padding:6px;background:#fff}.exc-qr svg{display:block;width:100%;height:auto}' +
  '.exc-cod{width:100%;border:1px solid #d1d5db;border-radius:10px;padding:10px;font:12px/1.4 ui-monospace,Menlo,monospace;resize:none;color:#374151;background:#f9fafb;word-break:break-all}' +
  '.exc-ass{max-width:240px;width:100%;height:auto;display:block;margin-top:6px;background:#fff;border-bottom:1px solid #999}' +
  '.exc-hist{font-size:13px;color:#6b6259;margin-top:10px}.exc-hist div{padding:2px 0}';
function css() { if (document.getElementById('exc-css')) return; var s = document.createElement('style'); s.id = 'exc-css'; s.textContent = CSS; document.head.appendChild(s); }

function copiar(texto, feito) {
  var antigo = function () { try { var t = document.createElement('textarea'); t.value = texto; t.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); feito(); } catch (e) { alert('Não foi possível copiar.'); } };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(feito, antigo); else antigo();
}

/** props: proposta ({ id, title }), inicial (dados já carregados ou null), pode (perfil pode contar), onMudar(dados) */
function Painel(props) {
  var R = window.React;
  var st = R.useState(props.inicial || null), d = st[0], setD = st[1];
  var er = R.useState(''), erro = er[0], setErro = er[1];
  var oc = R.useState(false), ocupado = oc[0], setOcupado = oc[1];
  var vr = R.useState(''), valorRec = vr[0], setValorRec = vr[1];
  var cp = R.useState(''), copiado = cp[0], setCopiado = cp[1];
  var pend = R.useRef(0);
  var id = props.proposta.id, url = '/api/excedente/' + encodeURIComponent(id);
  R.useEffect(css, []);
  var aplicar = function (n) { setD(n); if (props.onMudar) props.onMudar(n); };
  var ler = function () { if (pend.current) return Promise.resolve(); return req(url).then(function (n) { if (!pend.current) aplicar(n); }).catch(function (e) { if (!d) setErro(mensagem(e)); }); };
  R.useEffect(function () { if (!d) ler(); }, [id]);
  // aberta: confere a cada 8 s o que a equipe contou pelo link
  R.useEffect(function () {
    if (!d || d.status !== 'aberto') return undefined;
    var t = setInterval(function () { if (!document.hidden) ler(); }, 8000);
    return function () { clearInterval(t); };
  }, [d && d.status]);

  var contar = function (delta) {
    if (!d || d.status !== 'aberto') return;
    setErro(''); pend.current++;
    setD(function (x) { return Object.assign({}, x, { contados: Math.max(0, x.contados + delta) }); });
    try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) { /* ignore */ }
    req(url + '/contar', 'POST', { delta: delta }).then(function (n) {
      pend.current--; if (!pend.current) aplicar(n);
    }).catch(function (e) {
      pend.current--; setErro(mensagem(e));
      if (!pend.current) ler();
    });
  };
  var acao = function (caminho, metodo, corpo, depois) {
    setOcupado(true); setErro('');
    return req(url + caminho, metodo || 'POST', corpo).then(function (n) { aplicar(n); if (depois) depois(n); }).catch(function (e) { setErro(mensagem(e)); }).then(function () { setOcupado(false); });
  };
  var fechar = function () {
    if (!confirm('Fechar a contagem com ' + pessoas(d.contados) + '? A equipe para de contar e o valor é calculado.')) return;
    acao('/fechar', 'POST', null, function (n) { avisar(n.fechamento && n.fechamento.extra > 0 ? n.fechamento.extra + ' a mais: ' + brl(n.fechamento.valor) + '.' : 'Ninguém a mais para cobrar.'); });
  };

  if (!d) return h('div', { className: 'ckl-cartao ckl-muted', 'data-testid': 'exc-carregando' }, erro || 'Carregando a contagem...');
  if (!d.ativo && d.status === 'aberto') return h('div', { className: 'ckl-cartao', 'data-testid': 'exc-desligado' },
    h('h3', null, '👥 Convidados a mais'),
    h('div', { className: 'ckl-muted' }, 'A cobrança está desligada nesta proposta. Para usar, abra a proposta, ligue "Cobrar convidados a mais" em Termos, salve e gere o contrato de novo (a cláusula entra sozinha).'));

  var sv = !!d.semValores, f = d.fechamento, aberto = d.status === 'aberto';
  var tol = d.tolerancia ? ' (+' + d.tolerancia + ' de tolerância)' : '';
  var avisos = (d.avisos || []).map(function (a, i) { return h('div', { key: i, className: 'exc-av ' + a.tipo, 'data-testid': 'exc-aviso-' + a.tipo }, (a.tipo === 'comida' ? '⚠️ ' : '') + a.texto); });
  var blocos = [];

  blocos.push(h('div', { key: 'cont', className: 'ckl-cartao', 'data-testid': 'exc-contador' },
    h('h3', null, '👥 Contagem na entrada'),
    h('div', { className: 'exc-n', 'data-testid': 'exc-n', 'aria-live': 'polite' }, d.contados),
    h('div', { className: 'exc-de' }, 'de ' + d.contratados + ' convidados no contrato' + tol),
    aberto && props.pode ? h('div', { className: 'exc-bts' },
      h('button', { type: 'button', 'aria-label': 'Tirar 1', 'data-testid': 'exc-menos1', onClick: function () { contar(-1); } }, '−1'),
      h('button', { type: 'button', className: 'mais', 'aria-label': 'Mais 1', 'data-testid': 'exc-mais1', onClick: function () { contar(1); } }, '+1'),
      h('button', { type: 'button', 'aria-label': 'Mais 5', 'data-testid': 'exc-mais5', onClick: function () { contar(5); } }, '+5')) : null,
    avisos,
    aberto && !sv && d.previsto ? h('div', { className: 'ckl-muted', style: { marginTop: 10 }, 'data-testid': 'exc-previsto' },
      d.previsto.extra > 0 ? 'Se fechar agora: ' + pessoas(d.previsto.extra) + ' a mais × ' + brl(d.porPessoa) + ' = ' + brl(d.previsto.valor) + '.' : 'Por enquanto, ninguém a mais para cobrar.') : null,
    aberto ? h('div', { className: 'ckl-muted', style: { marginTop: 10 } }, 'A equipe também conta pelo link do checklist (aba Equipe), no celular, ao mesmo tempo.') : null,
    aberto && !sv ? h('div', { className: 'ckl-linha', style: { marginTop: 12 } },
      h('button', { type: 'button', className: 'ckl-btn', disabled: ocupado, 'data-testid': 'exc-fechar', onClick: fechar }, '🔒 Fechar contagem')) : null,
    d.historico && d.historico.length ? h('div', { className: 'exc-hist' }, d.historico.slice(0, 5).map(function (t, i) {
      return h('div', { key: i }, (t.d > 0 ? '+' + t.d : '−' + Math.abs(t.d)) + (t.por ? ' · ' + t.por : '') + (t.em ? ' · ' + dataHora(t.em) : ''));
    })) : null));

  if (f && !sv) {
    var pix = d.pix, cli = d.cliente || {};
    var txtWa = 'Contagem de convidados do evento ' + d.titulo + ': ' + pessoas(d.contados) + ', ' + pessoas(f.extra) + ' a mais. Valor: ' + brl(f.valor) + '. Confira, assine e pague por PIX: ' + (cli.url || '');
    blocos.push(h('div', { key: 'fech', className: 'ckl-cartao', 'data-testid': 'exc-fechamento' },
      h('h3', null, d.status === 'dispensado' ? 'Não cobrado' : d.status === 'recebido' ? '✅ Recebido' : f.extra > 0 ? '💰 A cobrar' : 'Contagem fechada'),
      h('div', { className: 'exc-grid' },
        h('div', { className: 'exc-k' }, h('b', null, d.contados), h('span', null, 'contados')),
        h('div', { className: 'exc-k' }, h('b', null, f.contratados + (f.tolerancia ? ' + ' + f.tolerancia : '')), h('span', null, 'contrato' + (f.tolerancia ? ' + tolerância' : ''))),
        h('div', { className: 'exc-k' }, h('b', null, f.extra), h('span', null, 'a mais')),
        h('div', { className: 'exc-k' }, h('b', null, brl(f.porPessoa)), h('span', null, 'por pessoa'))),
      h('div', { className: 'exc-valor', 'data-testid': 'exc-valor' }, brl(f.valor)),
      d.status === 'recebido' && d.recebido ? h('div', { className: 'ckl-aviso', style: { background: '#f0fdf4', borderColor: '#bbf7d0', color: '#166534' } }, 'Recebido ' + brl(d.recebido.valor) + ' em ' + new Date(d.recebido.em).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) + '. Entrou no Financeiro.') : null,
      cli.confirmadoEm ? h('div', { className: 'ckl-aviso', style: { background: '#f0fdf4', borderColor: '#bbf7d0', color: '#166534' }, 'data-testid': 'exc-confirmado' },
        '✅ Confirmado por ' + cli.nome + ' em ' + dataHora(cli.confirmadoEm) + '.',
        cli.assinatura ? h('img', { className: 'exc-ass', src: cli.assinatura, alt: 'Assinatura de ' + cli.nome }) : null) : null,
      cli.avisouEm && d.status !== 'recebido' ? h('div', { className: 'ckl-aviso' }, 'O cliente avisou que pagou em ' + dataHora(cli.avisouEm) + '. Confira no extrato do banco.') : null,
      // fechado: o cliente confere no celular do chef (ou pelo link)
      d.status === 'fechado' && cli.url ? h('div', null,
        h('div', { className: 'ckl-muted', style: { margin: '10px 0' } }, 'Mostre ao cliente (ou a quem ele indicou): ele confere, escreve o nome e assina. Depois aparece o PIX.'),
        h('div', { className: 'ckl-linha' },
          h('a', { className: 'ckl-btn', style: { textDecoration: 'none' }, href: cli.url, target: '_blank', rel: 'noopener', 'data-testid': 'exc-mostrar' }, '📱 Mostrar ao cliente'),
          h('a', { className: 'ckl-btn verde', style: { textDecoration: 'none' }, href: 'https://wa.me/?text=' + encodeURIComponent(txtWa), target: '_blank', rel: 'noopener', 'data-testid': 'exc-wa' }, '📲 WhatsApp'),
          h('button', { type: 'button', className: 'ckl-btn sec', onClick: function () { copiar(cli.url, function () { setCopiado('link'); setTimeout(function () { setCopiado(''); }, 2000); }); } }, copiado === 'link' ? '✓ Copiado' : 'Copiar link'))) : null,
      // PIX: o chef também pode mostrar o QR direto
      (d.status === 'fechado' || d.status === 'confirmado') && f.valor > 0 ? (pix && pix.copiaECola
        ? h('div', { 'data-testid': 'exc-pix', style: { marginTop: 12 } },
          h('div', { className: 'exc-qr', role: 'img', 'aria-label': 'QR do PIX', dangerouslySetInnerHTML: { __html: pix.qrSvg || '' } }),
          h('div', { className: 'ckl-muted', style: { textAlign: 'center' } }, 'Favorecido: ' + pix.favorecido),
          h('textarea', { className: 'exc-cod', rows: 3, readOnly: true, value: pix.copiaECola, style: { marginTop: 8 } }),
          h('div', { className: 'ckl-linha', style: { marginTop: 8 } },
            h('button', { type: 'button', className: 'ckl-btn sec', onClick: function () { copiar(pix.copiaECola, function () { setCopiado('pix'); setTimeout(function () { setCopiado(''); }, 2000); }); } }, copiado === 'pix' ? '✓ Copiado' : 'Copiar o código PIX')))
        : h('div', { className: 'ckl-aviso', 'data-testid': 'exc-sem-pix' }, 'Cadastre a sua chave PIX em Dados da Empresa para o cliente pagar pelo QR.')) : null,
      // recebimento
      (d.status === 'fechado' || d.status === 'confirmado') && f.valor > 0 ? h('div', { className: 'ckl-linha', style: { marginTop: 12 } },
        h('input', { type: 'text', inputMode: 'decimal', placeholder: String(f.valor.toFixed(2)).replace('.', ','), value: valorRec, 'aria-label': 'Valor recebido', style: { width: 120 }, onChange: function (e) { setValorRec(e.target.value); } }),
        h('button', { type: 'button', className: 'ckl-btn verde', disabled: ocupado, 'data-testid': 'exc-recebido', onClick: function () {
          var v = String(valorRec || '').trim(); var n = v ? parseFloat(v.replace(/\./g, '').replace(',', '.')) : null;
          if (v && !(n > 0)) { setErro('Confira o valor recebido.'); return; }
          acao('/recebido', 'POST', n ? { valor: n } : {}, function () { setValorRec(''); avisar('Recebido. Entrou no Financeiro.'); });
        } }, '✅ Marcar como recebido')) : null,
      h('div', { className: 'ckl-linha', style: { marginTop: 12 } },
        d.status === 'fechado' || d.status === 'dispensado' ? h('button', { type: 'button', className: 'ckl-btn sec', disabled: ocupado, 'data-testid': 'exc-reabrir', onClick: function () { acao('/reabrir'); } }, '↩️ Reabrir contagem') : null,
        (d.status === 'fechado' || d.status === 'confirmado') && f.extra > 0 ? h('button', { type: 'button', className: 'ckl-btn perigo', disabled: ocupado, 'data-testid': 'exc-dispensar', onClick: function () { if (confirm('Não cobrar os convidados a mais deste evento? O link do cliente para de funcionar.')) acao('/dispensar'); } }, 'Não cobrar') : null,
        d.status === 'recebido' ? h('button', { type: 'button', className: 'ckl-btn sec', disabled: ocupado, 'data-testid': 'exc-desfazer', onClick: function () { if (confirm('Desfazer o recebimento? A conta criada no Financeiro é apagada.')) acao('/recebido', 'DELETE'); } }, 'Desfazer recebimento') : null)));
  } else if (f && sv) {
    blocos.push(h('div', { key: 'fech', className: 'ckl-cartao ckl-muted' }, 'A contagem foi fechada.'));
  }

  return h('div', { 'data-testid': 'exc-painel' }, erro ? h('div', { className: 'ckl-aviso erro', role: 'alert' }, erro) : null, blocos);
}

/** Lê a contagem de um evento (para o checklist decidir se mostra a aba). Nunca derruba quem chama. */
function carregar(proposalId) {
  if (!temAcesso()) return Promise.resolve(null);
  return req('/api/excedente/' + encodeURIComponent(proposalId)).catch(function () { return null; });
}

window.Excedente = { Campo: Campo, Painel: Painel, carregar: carregar, temAcesso: temAcesso };
})();
