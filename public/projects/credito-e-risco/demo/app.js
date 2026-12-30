(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const C = window.Credito;
  const P = C.preparar(window.BASE);
  const { ref: REF, mesFim } = P; const soma = C.soma; const ANTES = mesFim.at(-13);
  const TELAS = {
    geral: ['Visão geral', 'M3 12l9-8 9 8M6 10v10h12V10'], clientes: ['Clientes', 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.3M18 14.5c2.2 1 3.5 3 3.5 5.5'], safras: ['Safras', 'M3 20h18M4 16c4-10 7-10 9-6s4 5 7 5'],
    receber: ['Recebimento', 'M12 4v12M7 11l5 5 5-5M4 20h16'], politica: ['Política', 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4'], modelo: ['Modelo', 'M4 20V4M4 20h16M7 16l4-5 3 3 6-8'],
  };
  const TITULOS = { geral: 'Visão geral', clientes: 'Clientes', safras: 'Atraso por safra', receber: 'Previsão de recebimento', politica: 'Simulador de política', modelo: 'Modelo de risco' };
  const NOMES = ['A', 'B', 'C', 'D', 'Cobrança']; const COR = { A: 'var(--na)', B: 'var(--nb)', C: 'var(--nc)', D: 'var(--nd)', Cobrança: 'var(--nx)' };
  const CORF = ['var(--na)', 'var(--nb)', 'var(--nc)', 'var(--nd)', 'var(--nx)'];
  const PADRAO = { corte: 0.3, margem: 0.12, parcela: 0 };
  const e = { tela: 'geral', seg: '', reg: '', nota: '', q: '', ord: 'perda', dir: -1, pag: 0, safra: -1, pol: { ...PADRAO }, etapa: 1, faixa: -1, gaveta: [], quitar: false };

  const n1 = (v, d = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−');
  const mil = (v) => n1(v / 1000 || 0, 0).replace('−0', '0');
  const curto = (v) => Math.abs(v) >= 1e6 ? `${n1(v / 1e6, 2)} mi` : `${mil(v)} mil`;
  const reais = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace('-', '−');
  const perc = (v, d = 1) => `${n1(v * 100, d)}%`;
  const dataDe = (d) => new Date(Date.UTC(2024, 0, 1 + d)); const data = (d) => dataDe(d).toLocaleDateString('pt-BR', { timeZone: 'UTC' }); const ddmm = (d) => data(d).slice(0, 5);
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']; const mesNome = (d) => { const x = dataDe(d); return `${MES[x.getUTCMonth()]}/${String(x.getUTCFullYear()).slice(2)}`; };
  const plural = (n, um, varios) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;
  function el(tag, props = {}, ...filhos) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) if (k in n && !k.includes('-')) n[k] = v; else n.setAttribute(k, v);
    n.append(...filhos.flat().filter((x) => x !== null && x !== false && x !== undefined));
    return n;
  }
  function s(tag, attrs = {}, ...filhos) {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) if (k === 'fill') n.style.fill = v; else n.setAttribute(k, v);
    n.append(...filhos);
    return n;
  }
  const txt = (x, y, t, cls = '', anc = 'middle') => s('text', { x, y, class: cls, 'text-anchor': anc }, t);
  const ret = (x, y, w, h, fill, rx = 3) => s('rect', { x, y, width: Math.max(w, 0), height: Math.max(h, 0), rx: Math.min(rx, w / 2, h / 2), fill });
  const botao = (k, texto, onclick, props = {}) => el('button', { type: 'button', 'data-k': k, onclick, ...props }, texto);
  const card = (cls, titulo, nota, lado, ...corpo) => el('section', { className: `card ${cls}` }, el('div', { className: 'topo' }, el('div', {}, el('h2', {}, titulo), nota && el('p', { className: 'nota' }, nota)), lado), ...corpo);
  const alterna = (rotulo, valor, opcoes, ao) => el('div', { className: 'alterna', role: 'group', 'aria-label': rotulo }, opcoes.map(([v, t, trava]) => botao(`${rotulo}-${v}`, t, () => ao(v), { 'aria-pressed': String(v === valor), disabled: Boolean(trava), title: trava || '' })));
  const grana = (v) => { const t = curto(v).split(' '); return [t[0].startsWith('−') ? '−' : '', el('small', {}, 'R$ '), t[0].replace('−', ''), el('small', {}, ` ${t[1]}`)]; };
  const selo = (n) => el('span', { className: `selo ${n === 'Cobrança' ? 'X' : n}` }, n);
  const chave = (cor, nome) => { const i = el('i'); i.style.background = cor; return el('span', {}, i, nome); };
  function dicaEm(alvo, titulo, itens, acao) {
    alvo.addEventListener('pointermove', (ev) => {
      const d = $('dica');
      d.replaceChildren(el('b', {}, titulo), ...itens.map(([a, b]) => el('div', {}, el('span', {}, a), el('span', {}, b))));
      d.hidden = false;
      d.style.left = `${Math.min(ev.clientX + 14, innerWidth - d.offsetWidth - 8)}px`;
      d.style.top = `${Math.min(ev.clientY + 16, innerHeight - d.offsetHeight - 8)}px`;
    });
    alvo.addEventListener('pointerleave', () => { $('dica').hidden = true; });
    if (acao) alvo.addEventListener('click', () => { $('dica').hidden = true; acao(); });
  }
  const filtro = (c) => (!e.seg || c.seg === e.seg) && (!e.reg || c.reg === e.reg);
  const ativos = () => P.clientes.filter(filtro);
  const muda = (novo) => { Object.assign(e, novo, { pag: 0 }); desenhar(); };
  function ir(tela, novo = {}) { Object.assign(e, { tela, gaveta: [], pag: 0, faixa: -1 }, novo); desenhar(); $('main').scrollTop = 0; $('main').focus({ preventScroll: true }); }
  const vs = (a, b, sent, pp) => { if (!b) return el('span', {}, 'sem comparação'); const d = pp ? (a - b) * 100 : (a / b - 1) * 100; return el('span', {}, el('span', { className: `var ${sent && Math.abs(d) >= 0.05 ? d * sent > 0 ? 'bom' : 'ruim' : ''}` }, `${d > 0 ? '▲' : '▼'} ${n1(Math.abs(d))}${pp ? ' p.p.' : '%'}`), ' em 12 meses'); };
  const vazio = (t = 'Nenhum cliente com esses filtros.') => el('p', { className: 'vazio' }, t);

  // Gráficos
  const quadro = (casa, h, rotulo) => { const w = casa.clientWidth; const svg = s('svg', { viewBox: `0 0 ${w} ${h}`, height: h, role: 'img', 'aria-label': rotulo }); casa.replaceChildren(svg); return [svg, w]; };
  const passos = (max, n = 4) => { const b = max / n || 1; const p = 10 ** Math.floor(Math.log10(b)); const k = [1, 2, 2.5, 5, 10].find((x) => x * p >= b) * p; const l = []; for (let v = 0; v < max + k * 0.999; v += k) l.push(v); return l; };
  // Linhas: series [{nome, cor, v, forte, fraco, traco}], x em rótulos.
  function linhas(casa, series, xs, { h = 260, fmt = (v) => perc(v), dica: tit = (i) => xs[i], ao, marca, livre, rot = (i) => true, pontos } = {}) {
    const [svg, w] = quadro(casa, h, series.map((x) => `${x.nome}: ${x.v.map((v, i) => v === null ? '' : `${xs[i]} ${fmt(v)}`).filter(Boolean).slice(-6).join(', ')}`).join('. '));
    const vals = series.flatMap((x) => x.v).filter((v) => v !== null); const tk = livre ? (() => { const a = Math.min(...vals); const k = passos(Math.max(...vals) - a || 1)[1]; const t = []; for (let v = Math.floor(a / k) * k; v < Math.max(...vals) + k * 0.999; v += k) t.push(v); return t; })() : passos(Math.max(...vals, 1e-9)); const min = tk[0]; const top = tk.at(-1);
    const L = 58; const B = 26; const x = (i) => L + i * (w - L - 14) / Math.max(1, xs.length - 1); const y = (v) => 10 + (1 - (v - min) / (top - min || 1)) * (h - B - 14);
    for (const t of tk) svg.append(s('line', { x1: L, x2: w, y1: y(t), y2: y(t), class: t === min ? 'eixo' : 'grade2' }), txt(L - 8, y(t) + 4, fmt(t), 'apoio', 'end'));
    const cada = Math.ceil(xs.length / Math.max(2, Math.floor((w - L) / 58)));
    xs.forEach((t, i) => { if (rot(i) && i % cada === 0) svg.append(txt(x(i), h - 6, t, 'apoio')); });
    for (const q of series) {
      let d = ''; q.v.forEach((v, i) => { if (v !== null) d += `${d ? 'L' : 'M'}${x(i)} ${y(v)}`; });
      const p = s('path', { d, class: 'linha2', ...(q.traco && { 'stroke-dasharray': '5 5' }) }); p.style.stroke = q.cor; p.style.strokeWidth = q.forte ? 3.2 : q.fraco ? 1.4 : 2.4; if (q.fraco) p.style.opacity = 0.55; svg.append(p);
      const u = q.v.reduce((a, v, i) => v !== null ? i : a, 0);
      if (q.forte || pontos) { const c = s('circle', { cx: x(u), cy: y(q.v[u]), r: 4.5, fill: q.cor }); svg.append(c); }
    }
    if (marca) { const i = marca.i; svg.append(s('line', { x1: x(i), x2: x(i), y1: 8, y2: h - B, class: 'liga' })); const c = s('circle', { cx: x(i), cy: y(series[0].v[i]), r: 7, fill: series[0].cor }); c.style.stroke = 'var(--card)'; c.style.strokeWidth = 2; svg.append(c, txt(Math.min(w - 60, Math.max(L + 60, x(i))), Math.max(20, y(series[0].v[i]) - 13), marca.t, 'forte')); }
    xs.forEach((_, i) => { const larg = (w - L) / xs.length; const a = s('rect', { x: x(i) - larg / 2, y: 0, width: larg, height: h - B, class: 'alvo' }); const it = series.filter((q) => !q.mudo && q.v[i] !== null).map((q) => [q.nome, fmt(q.v[i])]); if (it.length) dicaEm(a, tit(i), it.slice(0, 8), ao && (() => ao(i))); if (!ao) a.style.cursor = 'default'; svg.append(a); });
  }
  function empilhado(casa, h = 250) {
    const ts = mesFim.slice(-12); const d = ts.map((t) => C.carteira(P, t, filtro));
    const [svg, w] = quadro(casa, h, `Carteira em aberto por mês: ${ts.map((t, i) => `${mesNome(t)} ${curto(soma(d[i]))}`).join(', ')}`);
    const max = Math.max(...d.map((x) => soma(x)), 1); const bd = w / ts.length; const bw = Math.min(46, bd * 0.68); const y = (v) => v / max * (h - 52);
    ts.forEach((t, i) => { let base = h - 24; const x = bd * (i + 0.5) - bw / 2; const tot = soma(d[i]); d[i].forEach((v, j) => { const a = y(v); if (a > 0.4) svg.append(ret(x, base - a, bw, Math.max(a - 1.5, 0.6), CORF[j], 2)); base -= a; });
      if (bd > 32) svg.append(txt(x + bw / 2, base - 7, perc(tot ? soma(d[i].slice(2)) / tot : 0, 0), i === ts.length - 1 ? 'forte' : 'apoio')); if (bd > 44 || i % 2) svg.append(txt(x + bw / 2, h - 5, bd > 44 ? mesNome(t) : mesNome(t).slice(0, 3), 'apoio'));
      const a = s('rect', { x: bd * i, y: 0, width: bd, height: h, rx: 7, class: 'alvo' }); a.style.cursor = 'default'; dicaEm(a, mesNome(t), [...C.FAIXAS.map((f, j) => [f, reais(d[i][j])]), ['Total', reais(tot)]]); svg.append(a); });
  }
  // Mapa de risco: cada bolha é um cliente. Horizontal em escala logarítmica, vertical em raiz.
  function mapa(casa, h = 330) {
    const l = ativos().filter((c) => c.r.nota !== 'Cobrança' && c.r.aberto > 0 && c.ini <= REF); if (!l.length) return casa.replaceChildren(vazio());
    const [svg, w] = quadro(casa, h, `${l.length} clientes por risco e valor em aberto. A mesma informação está na tela Clientes.`);
    const mx = Math.max(...l.map((c) => c.r.aberto)); const L = 46; const x0 = Math.log(0.008); const x1 = Math.log(1); const x = (p) => L + (Math.log(Math.max(p, 0.009)) - x0) / (x1 - x0) * (w - L - 10); const y = (v) => 14 + (1 - Math.sqrt(v / mx) / 1.04) * (h - 58);
    const letras = []; let ant = 0.008; C.NOTAS.forEach(([n, ate], i) => { const b = Math.min(ate, 1); const f = s('rect', { x: x(ant), y: 6, width: x(b) - x(ant), height: h - 50, fill: COR[n] }); f.style.fillOpacity = 0.1; svg.append(f); letras.push(txt((x(ant) + x(b)) / 2, 22, n, 'forte')); ant = b; });
    for (const t of [mx * 0.1, mx * 0.4, mx * 0.9]) svg.append(txt(L - 8, y(t) + 4, mil(t), 'apoio', 'end'));
    for (const p of [0.01, 0.03, 0.06, 0.12, 0.3, 1]) svg.append(txt(Math.min(w - 18, x(p)), h - 26, perc(p, 0), 'apoio'));
    svg.append(txt(w / 2 + 20, h - 6, 'Chance de passar de 60 dias de atraso', 'apoio'));
    for (const c of l.sort((a, b) => b.r.uso - a.r.uso)) { const b = s('circle', { cx: x(c.r.p), cy: y(c.r.aberto), r: 4 + Math.min(1.3, c.r.uso) * 9, fill: COR[c.r.nota], class: 'bolha' }); b.style.fillOpacity = 0.62; b.style.stroke = 'var(--card)'; b.style.cursor = 'pointer'; dicaEm(b, c.nome, [['Nota', c.r.nota], ['Risco', perc(c.r.p)], ['Em aberto', reais(c.r.aberto)], ['Uso do limite', perc(c.r.uso, 0)]], () => abrir(c.i)); svg.append(b); }
    for (const t of letras) { t.style.pointerEvents = 'none'; svg.append(t); }
  }
  const calor = (v, max, cor = 'var(--nx)') => `background:color-mix(in srgb, ${cor} ${Math.round(Math.min(1, v / max) * 62)}%, var(--suave))`;

  const IC = { cart: 'M4 7h16v12H4zM8 7V5h8v2M4 12h16', ina: 'M12 4l9 16H3zM12 10v4M12 17h.01', perda: 'M4 6l6 6 4-4 6 8M20 11v5h-5', rec: 'M12 4v10M8 10l4 4 4-4M4 16v4h16v-4' };
  const ETAPAS = [
    { nome: 'Em dia', curto: 'Em dia', ic: 'M4 6h16v14H4zM8 3v4M16 3v4M9 13l2 2 4-4', sit: 'Normal', cls: 'ok', acao: 'Avisar três dias antes do vencimento. É a etapa mais barata para agir.' },
    { nome: '1 a 30 dias', curto: '1 a 30', ic: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', sit: 'Lembrar', cls: 'at', acao: 'Mandar lembrete e segunda via. É onde a cobrança simples mais resolve.' },
    { nome: '31 a 60 dias', curto: '31 a 60', ic: 'M5 4h4l2 5-2.5 1.500a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1z', sit: 'Negociar', cls: 'at', acao: 'Ligar e fechar um acordo, com novas vendas só à vista. Depois daqui, pouco volta.' },
    { nome: '61 a 90 dias', curto: '61 a 90', ic: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', sit: 'Bloquear', cls: 'ru', acao: 'Suspender o limite e cobrar formalmente, com prazo final para o acordo.' },
    { nome: 'Mais de 90', curto: '90+', ic: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3', sit: 'Recuperar', cls: 'ru', acao: 'Encaminhar para recuperação e já contar a perda no resultado.' },
  ];
  const icone = (d) => s('svg', { viewBox: '0 0 24 24', class: 'ic', 'aria-hidden': 'true' }, s('path', { d }));
  const etiqueta = (t, cls = '') => el('span', { className: `etiqueta ${cls}` }, t);
  // Caminho do dinheiro: uma prateleira por etapa, com 20 encaixes de 5% do que foi vendido.
  const NAO = { nome: 'Não pago', ic: 'M6 6l12 12M18 6L6 18' };
  function prateleiras() {
    const c = C.caminho(P, filtro); if (!c.total) return vazio('Nenhum título vencido com esses filtros.');
    return el('div', { className: 'prat' },
      el('div', { className: 'pcab', 'aria-hidden': 'true' }, el('span', {}, 'Quando pagou'), el('span', {}, 'Cada encaixe vale 5%'), el('span', {}, 'Do vendido'), el('span', {}, 'Valor'), el('span', {}, 'Clientes')),
      [...c.v, c.nao].map((v, i) => { const t = ETAPAS[i] || NAO; const p = v / c.total;
        const b = el('button', { type: 'button', 'data-k': `et-${i}`, 'aria-pressed': String(e.etapa === i), 'aria-label': `${t.nome}: ${perc(p)} do vendido, R$ ${curto(v)}, ${plural(c.clientes[i], 'cliente', 'clientes')}`, style: `--cor:${CORF[i] || 'var(--nx)'}` },
          el('span', { className: 'pn' }, icone(t.ic), t.nome),
          el('span', { className: `encaixes${i === 5 ? ' nao' : ''}` }, Array.from({ length: 20 }, (_, k) => { const q = Math.max(0, Math.min(1, p * 20 - k)); return el('i', {}, q > 0 && el('u', { style: `width:${Math.max(q * 100, 9).toFixed(1)}%` })); })),
          el('b', { className: 'pp' }, perc(p)), el('span', { className: 'pv' }, `R$ ${curto(v)}`), el('span', { className: 'pc' }, c.clientes[i].toLocaleString('pt-BR'), el('small', {}, c.clientes[i] === 1 ? ' cliente' : ' clientes')));
        dicaEm(b, t.nome, [['Do que foi vendido', perc(p)], ['Valor', reais(v)], ['Clientes', String(c.clientes[i])], ['Títulos', c.titulos[i].toLocaleString('pt-BR')]], () => { e.etapa = i; desenhar(); }); return b; }),
      el('div', { className: 'ptot' }, el('span', {}, 'Total vendido'), el('b', { className: 'pp' }, '100%'), el('b', { className: 'pv' }, `R$ ${curto(c.total)}`), el('b', { className: 'pc' }, c.todos.toLocaleString('pt-BR'), el('small', {}, c.todos === 1 ? ' cliente' : ' clientes'))),
      el('p', { className: 'nota' }, 'O mesmo cliente pode aparecer em mais de uma etapa, por isso as linhas somam mais que o total.'));
  }
  function naoPago() {
    const c = C.caminho(P, filtro); const m = new Map(); for (const x of c.abertos) m.set(x.c, (m.get(x.c) || 0) + x.valor); const l = [...m].sort((a, b) => b[1] - a[1]).slice(0, 5);
    return card('c4 cheia', 'Não pago', `${plural(c.titulos[5], 'título', 'títulos')} de ${plural(c.clientes[5], 'cliente', 'clientes')}`, etiqueta('Recuperar', 'ru'),
      el('p', { className: 'num2' }, `R$ ${curto(c.nao)}`, el('span', {}, ' sem pagamento')), el('p', {}, 'Títulos do período que venceram há 180 dias ou mais e seguem sem pagamento.'),
      l.length > 0 && el('div', { className: 'maiores' }, el('h3', {}, 'Maiores valores'), l.map(([k, v]) => el('button', { type: 'button', 'data-k': `np-${k}`, onclick: () => abrir(k) }, el('span', {}, P.clientes[k].nome), el('b', {}, `R$ ${curto(v)}`)))),
      el('div', { className: 'acoes' }, botao('ver-etapa', 'Ver clientes com mais de 90 dias', () => ir('clientes', { nota: '', q: '', faixa: 4, ord: 'aberto', dir: -1 }), { className: 'botao cheio' })));
  }
  function etapa(f) {
    if (e.etapa === 5) return naoPago();
    const i = e.etapa; const t = ETAPAS[i]; const c = C.caminho(P, filtro); const resto = soma(c.v.slice(i)); const chegam = resto + c.nao;
    const ab = P.titulos.filter((x) => !C.pagoAte(x, REF) && REF - x.venc <= C.BAIXA && C.faixa(REF - x.venc) === i && filtro(P.clientes[x.c])); const nc = new Set(ab.map((x) => x.c)).size;
    const hist = mesFim.slice(-12).map((d) => { const k = C.carteira(P, d, filtro); return [d, soma(k) ? k[i] / soma(k) : 0]; }); const med = soma(hist, (x) => x[1]) / 12; const pior = (v) => i ? v / (med || 1) : (med || 1) / (v || 1);
    return card('c4 cheia', t.nome, `Hoje: ${plural(ab.length, 'título', 'títulos')} de ${plural(nc, 'cliente', 'clientes')}`, etiqueta(t.sit, t.cls),
      el('p', { className: 'num2' }, `R$ ${curto(f[i])}`, el('span', {}, ' em aberto agora')), chegam > 0 && el('p', {}, `De cada R$ 100 que ${i ? 'chegam a este atraso' : 'são vendidos'}, `, el('b', {}, `R$ ${n1(resto / chegam * 100, 0)} acabam pagos`), '.'),
      el('div', { className: 'tira', role: 'img', 'aria-label': `Peso da etapa na carteira por mês: ${hist.map((x) => `${mesNome(x[0])} ${perc(x[1])}`).join(', ')}` }, hist.map(([d, v]) => { const q = el('i', { className: pior(v) > 1.2 ? 'ru' : pior(v) > 1 ? 'at' : 'ok' }); dicaEm(q, mesNome(d), [['Peso na carteira', perc(v)], ['Média de 12 meses', perc(med)]]); return q; })),
      el('div', { className: 'pontas' }, el('span', {}, mesNome(hist[0][0])), el('span', {}, 'verde: melhor que a média'), el('span', {}, mesNome(REF))),
      el('p', { className: `aviso ${t.cls}` }, t.acao), el('div', { className: 'acoes' }, botao('ver-etapa', 'Ver clientes desta etapa', () => ir('clientes', { nota: '', q: '', faixa: i, ord: 'aberto', dir: -1 }), { className: 'botao cheio' })));
  }

  // Telas
  function geral() {
    const cs = ativos(); const f = C.carteira(P, REF, filtro); const g = C.carteira(P, ANTES, filtro); const tot = soma(f); const totA = soma(g); const ina = tot ? soma(f.slice(2)) / tot : 0; const inaA = totA ? soma(g.slice(2)) / totA : 0;
    const perda = soma(cs, (c) => c.perda); const perdaA = soma(cs, (c) => { if (c.ini > ANTES) return 0; const r = P.risco(c, ANTES); return r.p * r.aberto * P.lgd; });
    const rec = C.receber(P, REF, 4, filtro); const m = C.migracao(P, filtro);
    const kpi = (k, nome, v, sub, ao) => el('button', { type: 'button', className: 'card kpi c3', 'data-k': `k-${k}`, onclick: ao }, icone(IC[k]), el('span', {}, nome), el('b', {}, v), sub);
    const g1 = el('div', { className: 'graf' }); const g2 = el('div', { className: 'graf' });
    const cobrar = cs.filter((c) => c.r.vencido > 0).sort((a, b) => b.r.vencido - a.r.vencido).slice(0, 6);
    $('tela').replaceChildren(el('div', { className: 'grade' },
      kpi('cart', 'Carteira em aberto', grana(tot), vs(tot, totA, 0), () => ir('clientes', { nota: '', ord: 'aberto', dir: -1 })),
      kpi('ina', 'Inadimplência acima de 30 dias', perc(ina), vs(ina, inaA, -1, true), () => ir('safras')),
      kpi('perda', 'Perda esperada', grana(perda), vs(perda, perdaA, -1), () => ir('clientes', { nota: '', ord: 'perda', dir: -1 })),
      kpi('rec', 'Recebimento em 4 semanas', grana(soma(rec.esperado)), el('span', {}, `${tot ? perc(soma(rec.esperado) / tot, 0) : '0%'} da carteira`), () => ir('receber')),
      card('c8 cheia', 'O caminho do dinheiro', 'De tudo o que foi vendido, quando o dinheiro entrou. Clique em uma etapa.', etiqueta('Títulos vencidos de jun/25 a jun/26'), prateleiras()), etapa(f),
      card('c7', 'Mapa de risco', 'Altura: R$ mil em aberto. Tamanho: uso do limite. Clique em um cliente.', null, g1),
      card('c5', 'Carteira por faixa de atraso', el('span', { className: 'leg' }, C.FAIXAS.map((n, i) => chave(CORF[i], n)), el('span', {}, 'No topo, % acima de 30 dias')), null, g2),
      card('c7', 'Para onde o atraso caminha', 'De um fim de mês para o seguinte, em % do valor, média de 6 meses', null, el('div', { className: 'rola' }, el('table', { className: 'calor' }, el('thead', {}, el('tr', {}, el('th', { className: 'e', scope: 'col' }, 'Faixa hoje'), ['Em dia', '1 a 30', '31 a 60', '61 a 90', '90+', 'Pago'].map((t) => el('th', { scope: 'col' }, t)))), el('tbody', {}, m.map((l, i) => el('tr', {}, el('th', { className: 'e', scope: 'row' }, C.FAIXAS[i]), l.map((v, j) => el('td', { style: v < 0.005 ? '' : calor(v, 1, j === 5 ? 'var(--na)' : j > i ? 'var(--nx)' : 'var(--nc)') }, v < 0.005 ? '' : perc(v, 0)))))))),
        el('p', { className: 'nota' }, `De cada R$ 100 com 1 a 30 dias de atraso, R$ ${n1(m[1][5] * 100, 0)} são pagos no mês seguinte. Com 31 a 60 dias, R$ ${n1(m[2][5] * 100, 0)}.`)),
      card('c5', 'Cobrar primeiro', 'Maiores valores vencidos', botao('ver-cob', 'Ver todos', () => ir('clientes', { nota: '', ord: 'vencido', dir: -1 }), { className: 'botao' }), tabela(cobrar, innerWidth > 1100 ? ['nome', 'nota', 'maior', 'vencido'] : ['nome', 'nota', 'vencido']))));
    mapa(g1); empilhado(g2, 296);
  }

  const COL = {
    nome: ['Cliente', (c) => c.nome, 'e', (c) => c.nome], nota: ['Nota', (c) => selo(c.r.nota), 'e', (c) => c.r.p], seg: ['Segmento', (c) => c.seg, 'e g1', (c) => c.seg], reg: ['Região', (c) => c.reg, 'e g2', (c) => c.reg],
    p: ['Risco', (c) => c.r.nota === 'Cobrança' ? '–' : perc(c.r.p), 'g1', (c) => c.r.p], aberto: ['Em aberto', (c) => mil(c.r.aberto), '', (c) => c.r.aberto], vencido: ['Vencido', (c) => mil(c.r.vencido), '', (c) => c.r.vencido], maior: ['Maior atraso', (c) => c.r.maior ? plural(c.r.maior, 'dia', 'dias') : '–', 'g1', (c) => c.r.maior],
    uso: ['Uso do limite', (c) => { const i = el('i'); i.style.width = `${Math.min(100, c.r.uso * 100)}%`; if (c.r.uso > 1) i.style.background = 'var(--nx)'; return [el('span', { className: 'uso' }, i), perc(c.r.uso, 0)]; }, 'g1', (c) => c.r.uso], perda: ['Perda esperada', (c) => n1(c.perda / 1000), 'g1', (c) => c.perda],
  };
  function tabela(l, cols, ordem) {
    if (!l.length) return vazio();
    return el('div', { className: 'rola' }, el('table', { className: 'lista' }, el('thead', {}, el('tr', {}, cols.map((k) => { const th = el('th', { scope: 'col', className: COL[k][2] }, ordem ? botao(`ord-${k}`, COL[k][0] + (e.ord === k ? (e.dir > 0 ? ' ↑' : ' ↓') : ''), () => ordem(k)) : k === 'vencido' ? 'Vencido, R$ mil' : COL[k][0]); if (ordem && e.ord === k) th.setAttribute('aria-sort', e.dir > 0 ? 'ascending' : 'descending'); return th; }))),
      el('tbody', {}, l.map((c) => el('tr', { className: 'abre', onclick: () => abrir(c.i) }, cols.map((k, i) => el('td', { className: COL[k][2] }, i ? COL[k][1](c) : botao(`c-${c.i}`, c.nome, null))))))));
  }
  function clientes() {
    const cs = ativos().filter((c) => c.titulos.length && (e.faixa < 0 || c.titulos.some((x) => !C.pagoAte(x, REF) && REF - x.venc <= C.BAIXA && C.faixa(REF - x.venc) === e.faixa))); const casa = el('div'); const tot = soma(cs, (c) => c.r.aberto) || 1;
    const listar = () => {
      const q = e.q.trim().toLocaleLowerCase('pt-BR'); const v = COL[e.ord][3];
      const l = cs.filter((c) => (!e.nota || c.r.nota === e.nota) && (!q || `${c.nome} ${c.seg} ${c.reg}`.toLocaleLowerCase('pt-BR').includes(q))).sort((a, b) => { const x = v(a); const y = v(b); return (typeof x === 'number' ? x - y : x.localeCompare(y, 'pt-BR')) * e.dir || a.i - b.i; });
      const por = 12; const pags = Math.max(1, Math.ceil(l.length / por)); e.pag = Math.min(e.pag, pags - 1); const passo = (d) => () => { e.pag += d; listar(); };
      casa.replaceChildren(tabela(l.slice(e.pag * por, (e.pag + 1) * por), ['nome', 'nota', 'seg', 'reg', 'p', 'aberto', 'vencido', 'maior', 'uso', 'perda'], (k) => { if (e.ord === k) e.dir *= -1; else { e.ord = k; e.dir = ['nome', 'seg', 'reg'].includes(k) ? 1 : -1; } e.pag = 0; listar(); casa.querySelector(`[data-k="ord-${k}"]`)?.focus(); }),
        el('div', { className: 'pag' }, el('span', {}, `${plural(l.length, 'cliente', 'clientes')}, R$ ${curto(soma(l, (c) => c.r.aberto))} em aberto`), pags > 1 && el('div', {}, botao('ant', 'Anterior', passo(-1), { className: 'botao', disabled: !e.pag }), el('span', { style: 'align-self:center' }, `${e.pag + 1} de ${pags}`), botao('prox', 'Próxima', passo(1), { className: 'botao', disabled: e.pag === pags - 1 }))));
    };
    listar();
    $('tela').replaceChildren(el('div', { className: 'grade' },
      el('div', { className: 'notas c12' }, NOMES.map((n, i) => { const l = cs.filter((c) => c.r.nota === n); const a = [0, ...C.NOTAS.map((x) => x[1])]; const v = soma(l, (c) => c.r.aberto); return el('button', { type: 'button', 'data-k': `n-${n}`, 'aria-pressed': String(e.nota === n), onclick: () => muda({ nota: e.nota === n ? '' : n }) }, selo(n), el('b', {}, plural(l.length, 'cliente', 'clientes')), el('span', {}, `${perc(v / tot, 0)} da carteira, ${n === 'Cobrança' ? 'mais de 60 dias' : i === 3 ? `risco acima de ${perc(a[3], 0)}` : `risco até ${perc(a[i + 1], 0)}`}`)); })),
      card('c12', 'Carteira de clientes', 'Valores em R$ mil, clique em um cliente para abrir', el('div', { className: 'ferr' }, e.faixa >= 0 && botao('limpa-faixa', `Limpar ${ETAPAS[e.faixa].nome.toLowerCase()}`, () => muda({ faixa: -1 }), { className: 'botao' }), e.nota && botao('limpa-nota', `Limpar nota ${e.nota}`, () => muda({ nota: '' }), { className: 'botao' }), el('input', { type: 'search', placeholder: 'Buscar cliente ou segmento', value: e.q, 'aria-label': 'Buscar clientes', oninput: (ev) => { e.q = ev.target.value; e.pag = 0; listar(); } })), casa)));
  }

  function safras() {
    const l = C.safras(P, filtro).filter((x) => x.v.filter((v) => v !== null).length > 3); const g = el('div', { className: 'graf' });
    if (!l.length) return $('tela').replaceChildren(vazio('Nenhuma venda com esses filtros.'));
    const pico = l.map((x) => Math.max(...x.v.filter((v) => v !== null))); const sel = e.safra >= 0 && e.safra < l.length ? e.safra : pico.indexOf(Math.max(...pico)); const max = Math.max(...pico, 0.01);
    const x = l[sel]; const ult = x.v.filter((v) => v !== null).at(-1); const med = Array.from({ length: 13 }, (_, k) => { const v = l.map((q) => q.v[k]).filter((z) => z !== null); return v.length ? soma(v) / v.length : null; });
    $('tela').replaceChildren(el('div', { className: 'grade' },
      card('c8', 'Curva das safras', el('span', { className: 'leg' }, chave('var(--nx)', x.nome), chave('var(--entrada)', 'Média das safras'), chave('var(--saida)', 'Outras')), null, g),
      card('c4', `Safra ${x.nome}`, 'Clique em outra safra na tabela', null, el('dl', { style: 'margin:0;display:grid;grid-template-columns:1fr auto;gap:12px' }, [['Vendido', `R$ ${curto(x.valor)}`], ['Pior momento', perc(pico[sel])], ['Meses até o pior momento', String(x.v.indexOf(pico[sel]))], ['Ainda em atraso', perc(ult)], ['Recuperado desde o pior', pico[sel] ? perc(1 - ult / pico[sel], 0) : '–']].flatMap(([a, b]) => [el('dt', { className: 'nota' }, a), el('dd', { style: 'margin:0;font-weight:600;text-align:right' }, b)]))),
      card('c12', 'Todas as safras', '% do valor vendido no trimestre que está com mais de 30 dias de atraso, por mês depois da venda', null, el('div', { className: 'rola', tabIndex: 0, role: 'region', 'aria-label': 'Tabela de safras' }, el('table', { className: 'calor' }, el('thead', {}, el('tr', {}, el('th', { className: 'e', scope: 'col' }, 'Safra'), el('th', { scope: 'col' }, 'Vendido'), Array.from({ length: 11 }, (_, k) => el('th', { scope: 'col' }, `${k + 2} m`)))), el('tbody', {}, l.map((q, i) => el('tr', { className: 'abre', 'data-on': String(i === sel), onclick: () => { e.safra = i; desenhar(); } }, el('th', { className: 'e', scope: 'row' }, botao(`s-${i}`, q.nome, null, { 'aria-pressed': String(i === sel) })), el('td', {}, curto(q.valor)), q.v.slice(2).map((v) => el('td', { style: v === null ? '' : calor(v, max) }, v === null ? '' : n1(v * 100)))))))))));
    linhas(g, [...l.map((q, i) => ({ nome: q.nome, cor: 'var(--saida)', v: q.v, fraco: true, mudo: true })).filter((_, i) => i !== sel), { nome: 'Média', cor: 'var(--entrada)', v: med }, { nome: x.nome, cor: 'var(--nx)', v: x.v, forte: true }], Array.from({ length: 13 }, (_, k) => `${k} m`), { h: 290, dica: (i) => `${i} meses depois da venda` });
  }

  function receber() {
    const S = C.curvas(P, REF); const r = C.receber(P, REF, 12, filtro, S); const t0 = mesFim.at(-4); const b = C.receber(P, t0, 12, filtro); const g1 = el('div', { className: 'graf' }); const g2 = el('div', { className: 'graf' }); const g3 = el('div', { className: 'graf' });
    const erro = (p) => soma(b.real) ? Math.abs(soma(p) / soma(b.real) - 1) : 0; const naoVem = r.aberto - soma(r.esperado);
    const kpi = (n, v, sub) => el('div', { className: 'card kpi c3' }, el('span', {}, n), el('b', {}, v), el('span', {}, sub));
    $('tela').replaceChildren(el('div', { className: 'grade' },
      kpi('Esperado em 12 semanas', grana(soma(r.esperado)), 'pelo comportamento de cada nota'), kpi('Contrato em 12 semanas', grana(soma(r.contrato)), 'se todos pagassem no vencimento'), kpi('Sem previsão no período', grana(naoVem), `${r.aberto ? perc(naoVem / r.aberto, 0) : '0%'} da carteira`), kpi('Erro no último teste', perc(erro(b.esperado)), `no total de 12 semanas; contrato, ${perc(erro(b.contrato))}`),
      card('c12', 'Próximas 12 semanas', el('span', { className: 'leg' }, chave('var(--entrada)', 'Esperado'), chave('var(--saida)', 'Pelo vencimento'), el('span', {}, 'R$ mil, dos títulos já emitidos')), null, g1),
      card('c6', 'A previsão funciona?', el('span', { className: 'leg' }, chave('var(--entrada)', 'Previsto'), chave('var(--nc)', 'Recebido'), el('span', {}, `R$ mil, previsão feita em ${data(t0)}`)), null, g2),
      card('c6', 'Quanto tempo cada nota leva para pagar', el('span', { className: 'leg' }, NOMES.map((n) => chave(COR[n], n)), el('span', {}, '% dos títulos ainda em aberto')), null, g3)));
    pares(g1, r.esperado, r.contrato, REF, ['Esperado', 'Pelo vencimento'], ['var(--entrada)', 'var(--saida)'], 240); pares(g2, b.esperado, b.real, t0, ['Previsto', 'Recebido'], ['var(--entrada)', 'var(--nc)'], 240);
    const ks = Array.from({ length: 19 }, (_, i) => i * 5); linhas(g3, NOMES.map((n) => ({ nome: n, cor: COR[n], v: ks.map((k) => C.emAberto(S[n], k)) })), ks.map((k) => `${k} d`), { h: 240, fmt: (v) => perc(v, 0), dica: (i) => `${ks[i]} dias depois do vencimento` });
  }
  function pares(casa, a, b, t, nomes, cores, h) {
    const [svg, w] = quadro(casa, h, `${nomes.join(' e ')} por semana, em mil reais: ${a.map((v, i) => `${ddmm(t + i * 7 + 1)} ${mil(v)} e ${mil(b[i])}`).join('; ')}`); const max = Math.max(...a, ...b, 1); const bd = w / a.length; const bw = Math.min(30, bd * 0.4);
    a.forEach((v, i) => { const m = bd * (i + 0.5); [[v, m - bw - 1], [b[i], m + 1]].forEach(([q, x], j) => { const al = q / max * (h - 50); svg.append(ret(x, h - 24 - al, bw, al, cores[j])); if (bw > 24) svg.append(txt(x + bw / 2, h - 29 - al, mil(q), 'apoio')); }); if (bd > 44 || i % 2 === 0) svg.append(txt(Math.max(17, m), h - 6, ddmm(t + i * 7 + 1), 'apoio')); const al = s('rect', { x: bd * i, y: 0, width: bd, height: h, rx: 7, class: 'alvo' }); al.style.cursor = 'default'; dicaEm(al, `${ddmm(t + i * 7 + 1)} a ${ddmm(t + i * 7 + 7)}`, [[nomes[0], reais(v)], [nomes[1], reais(b[i])]]); svg.append(al); });
    svg.append(s('line', { x1: 0, x2: w, y1: h - 24, y2: h - 24, class: 'eixo' }));
  }

  const CORTES = Array.from({ length: 58 }, (_, i) => (i + 3) / 100);
  function politica() {
    const v = C.vendasMaduras(P, filtro); if (!v.length) return $('tela').replaceChildren(vazio('Nenhuma venda com esses filtros.'));
    const g = el('div', { className: 'graf' }); const painel = el('div'); const kp = el('div', { className: 'grade c12' }); const seg = el('div');
    const atual = () => C.politica(v, { corte: 9, margem: e.pol.margem, parcela: 1 });
    const calc = () => {
      const a = atual(); const n = C.politica(v, e.pol); const curva = CORTES.map((c) => C.politica(v, { ...e.pol, corte: c }).resultado); const im = curva.indexOf(Math.max(...curva)); const i = CORTES.reduce((m, c, j) => Math.abs(c - e.pol.corte) < Math.abs(CORTES[m] - e.pol.corte) ? j : m, 0); const d = n.resultado - a.resultado;
      const kpi = (t, x, sub, cls) => el('div', { className: 'card kpi c3' }, el('span', {}, t), el('b', { className: cls || '' }, x), el('span', {}, sub));
      kp.replaceChildren(kpi('Resultado com a regra', grana(n.resultado), `${d >= 0 ? '+' : '−'}R$ ${curto(Math.abs(d))} que sem regra`), kpi('Vendas recusadas', grana(n.recusado), `${perc(n.recusado / a.venda)} das vendas, ${plural(n.n, 'título', 'títulos')}`), kpi('Perda evitada', grana(n.evitada), a.perda ? `${perc(n.evitada / a.perda, 0)} da perda do período` : 'sem perda no período'), kpi('Perda que sobra', grana(n.perda), n.venda ? `${perc(n.perda / n.venda)} das vendas aceitas` : 'sem vendas'));
      linhas(g, [{ nome: 'Resultado', cor: 'var(--entrada)', v: curva }, { nome: 'Sem regra', cor: 'var(--saida)', v: curva.map(() => a.resultado), traco: true }], CORTES.map((c) => perc(c, 0)), { h: 300, livre: true, fmt: (x) => curto(x), dica: (j) => `Recusar risco acima de ${perc(CORTES[j], 0)}`, ao: (j) => { e.pol.corte = CORTES[j]; $('r-corte').value = CORTES[j] * 100; calc(); }, marca: { i, t: `R$ ${curto(curva[i])}` } });
      $('o-corte').textContent = perc(e.pol.corte, 0); $('o-margem').textContent = perc(e.pol.margem, 0); $('o-parcela').textContent = perc(e.pol.parcela, 0);
      const ganho = Math.max(...curva) - curva[i];
      painel.replaceChildren(...[el('p', { className: 'aviso' }, Math.max(...curva) <= a.resultado ? 'Com essa margem, nenhum corte supera vender para todos.' : ganho < 1000 ? 'Este já é o corte com o melhor resultado.' : `O melhor resultado aparece com corte em ${perc(CORTES[im], 0)}: R$ ${curto(ganho)} a mais.`), Math.max(...curva) > a.resultado && ganho >= 1000 && botao('melhor', 'Usar o melhor corte', () => { e.pol.corte = CORTES[im]; $('r-corte').value = CORTES[im] * 100; calc(); }, { className: 'botao cheio' })].filter(Boolean));
      const faixas = [...C.NOTAS.map(([nn], j) => [nn, j ? C.NOTAS[j - 1][1] : 0, C.NOTAS[j][1]]).map(([nn, x, y]) => [nn, (q) => q.p >= x && q.p < y && q.p < 1]), ['Cobrança', (q) => q.p === 1]];
      seg.replaceChildren(el('div', { className: 'rola' }, el('table', { className: 'compara' }, el('thead', {}, el('tr', {}, ['Nota na venda', 'Vendido', 'Não pago', '% não pago', 'Aceito com a regra'].map((t, j) => el('th', { scope: 'col', className: j ? '' : 'e' }, t)))), el('tbody', {}, faixas.map(([nn, f]) => { const l = v.filter(f); const ve = soma(l, (q) => q.x.valor); const pe = soma(l, (q) => q.perda); const ac = soma(l, (q) => q.x.valor * (q.p > e.pol.corte ? e.pol.parcela : 1)); return el('tr', {}, el('td', { className: 'e' }, selo(nn)), el('td', {}, mil(ve)), el('td', {}, mil(pe)), el('td', {}, ve ? perc(pe / ve) : '–'), el('td', {}, ve ? perc(ac / ve, 0) : '–')); })))));
    };
    const regua = (k, nome, a, b, st) => el('div', { className: 'regua' }, el('label', { htmlFor: `r-${k}` }, nome, el('output', { id: `o-${k}` })), (() => { const i = el('input', { id: `r-${k}`, 'data-k': `r-${k}`, type: 'range' }); i.min = a; i.max = b; i.step = st; i.value = e.pol[k] * 100; i.addEventListener('input', () => { e.pol[k] = Number(i.value) / 100; calc(); }); return i; })());
    $('tela').replaceChildren(el('div', { className: 'grade' }, kp,
      card('c4', 'Regra', `Aplicada às vendas de jan/26 a ${mesNome(Math.max(...v.map((q) => q.x.emissao)))}`, botao('volta', 'Restaurar', () => { e.pol = { ...PADRAO }; desenhar(); }, { className: 'botao' }), el('div', { className: 'reguas' }, regua('corte', 'Recusar risco acima de', 3, 60, 1), regua('parcela', 'Vender mesmo assim', 0, 100, 5), regua('margem', 'Margem da venda', 3, 40, 1)), painel),
      card('c8', 'Resultado por corte de risco', 'Margem das vendas aceitas menos o que não foi pago. Clique na curva para mudar o corte.', null, g),
      card('c12', 'O que aconteceu com cada nota', 'R$ mil, com a nota que o cliente tinha no mês anterior à venda', null, seg)));
    calc();
  }

  function modelo() {
    const g1 = el('div', { className: 'graf' }); const g2 = el('div', { className: 'graf' }); const T = P.teste; const o = [...T].sort((a, b) => b.p - a.p); const pos = soma(T, (x) => x.y);
    const dec = Array.from({ length: 11 }, (_, i) => soma(o.slice(0, Math.round(o.length * i / 10)), (x) => x.y) / pos); const w = P.modelo.w.slice(1); const mx = Math.max(...w.map(Math.abs));
    const kpi = (n, v, sub) => el('div', { className: 'card kpi c3' }, el('span', {}, n), el('b', {}, v), el('span', {}, sub));
    $('tela').replaceChildren(el('div', { className: 'grade' },
      kpi('Acerto na ordenação (AUC)', n1(C.auc(T), 2), '0,50 é sorteio, 1,00 é perfeito'), kpi('Separação (KS)', n1(C.ks(T) * 100, 0), 'distância máxima entre bons e maus'), kpi('Atraso real no teste', perc(pos / T.length), `o modelo previa ${perc(soma(T, (x) => x.p) / T.length)}`), kpi('Avaliações no teste', T.length.toLocaleString('pt-BR'), 'jan a jun/26, fora do treino'),
      card('c6', 'O previsto se confirmou?', el('span', { className: 'leg' }, chave('var(--saida)', 'Previsto'), chave('var(--entrada)', 'Aconteceu'), el('span', {}, '% que passou de 60 dias, por nota')), null, g1),
      card('c6', 'Quantos atrasos o modelo encontra', el('span', { className: 'leg' }, chave('var(--entrada)', 'Modelo'), chave('var(--saida)', 'Sorteio'), el('span', {}, 'analisando os mais arriscados primeiro')), null, g2),
      card('c6', 'O que pesa na nota', 'Peso de cada variável, já na mesma escala', null, el('div', { className: 'pesos' }, w.map((v, j) => [C.VARS[j][0], v]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).map(([n, v]) => peso(n, Math.abs(v) < 0.1 ? 'quase não pesa' : v > 0 ? 'aumenta o risco' : 'diminui o risco', v, mx)))),
      card('c6', 'Como o modelo foi feito', null, null, el('dl', { style: 'margin:0;display:grid;gap:10px' }, [['O que ele prevê', 'A chance de um título que vence nos próximos 90 dias passar de 60 dias de atraso.'], ['Como aprendeu', `Regressão logística com ${P.treino.length.toLocaleString('pt-BR')} avaliações mensais, de jul/24 a jul/25.`], ['Como foi testado', 'Em meses posteriores, com cinco meses de intervalo, para o resultado do treino não aparecer no teste.'], ['Perda esperada', `Risco × valor em aberto × ${perc(P.lgd, 0)}, a parte que não volta em 180 dias depois que o atraso passa de 60.`], ['Quem fica fora', 'Clientes com mais de 60 dias de atraso vão para a cobrança e não recebem nota.']].map(([a, b]) => el('div', {}, el('dt', { style: 'font-weight:600' }, a), el('dd', { className: 'nota', style: 'margin:0' }, b)))))));
    const q = C.NOTAS.map(([n]) => { const l = T.filter((x) => C.nota(x.p) === n); return [n, l.length ? soma(l, (x) => x.p) / l.length : 0, l.length ? soma(l, (x) => x.y) / l.length : 0, l.length]; });
    const [svg, L] = quadro(g1, 250, q.map((x) => `${x[0]}: previsto ${perc(x[1])}, aconteceu ${perc(x[2])}`).join('; ')); const top = Math.max(...q.flatMap((x) => [x[1], x[2]])); const bd = L / q.length;
    q.forEach(([n, a, b, k], i) => { [a, b].forEach((v, j) => { const al = v / top * 186; const bw = Math.min(42, bd * 0.42); const x = bd * (i + 0.5) + (j ? 1 : -bw - 1); svg.append(ret(x, 214 - al, bw, al, j ? 'var(--entrada)' : 'var(--saida)'), txt(x + bw / 2, 208 - al, perc(v), j ? 'forte' : 'apoio')); }); svg.append(txt(bd * (i + 0.5), 234, `Nota ${n}`, 'forte'), ); const al = s('rect', { x: bd * i, y: 0, width: bd, height: 250, class: 'alvo' }); al.style.cursor = 'default'; dicaEm(al, `Nota ${n}`, [['Avaliações', String(k)], ['Previsto', perc(a)], ['Aconteceu', perc(b)]]); svg.append(al); });
    svg.append(s('line', { x1: 0, x2: L, y1: 214, y2: 214, class: 'eixo' }));
    linhas(g2, [{ nome: 'Atrasos encontrados', cor: 'var(--entrada)', v: dec, forte: true }, { nome: 'Sorteio', cor: 'var(--saida)', v: dec.map((_, i) => i / 10), traco: true }], dec.map((_, i) => `${i * 10}%`), { h: 250, fmt: (v) => perc(v, 0), dica: (i) => `Analisando ${i * 10}% dos clientes` });
  }
  const peso = (nome, t, v, mx) => { const l = Math.abs(v) / (mx || 1) * 50; return el('div', {}, el('span', {}, nome), el('span', {}, t), s('svg', { viewBox: '0 0 100 10', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, ret(0, 4, 100, 2, 'var(--fio)', 0), ret(v >= 0 ? 50 : 50 - l, 0, l, 10, v >= 0 ? 'var(--nd)' : 'var(--na)', 0), ret(49.8, 0, 0.5, 10, 'var(--fio-forte)', 0))); };

  // Painel lateral do cliente
  let origem = null;
  function abrir(i) { origem = document.activeElement?.dataset?.k; e.gaveta = [i]; e.quitar = false; gaveta(true); }
  function fechar() { e.gaveta = []; gaveta(); document.querySelector(`[data-k="${CSS.escape(origem || '')}"]`)?.focus({ preventScroll: true }); }
  function gaveta(nova) {
    const g = $('gaveta'); const ab = e.gaveta.length > 0; g.hidden = $('veu').hidden = !ab; $('app').inert = ab; if (!ab) return;
    const c = P.clientes[e.gaveta[0]]; const r = c.r; const cob = r.nota === 'Cobrança'; g.classList.toggle('nova', Boolean(nova)); const graf = el('div', { className: 'graf' });
    const un = (v, u) => u === 'dias' ? plural(Math.round(v), 'dia', 'dias') : u === 'meses' ? plural(Math.round(v), 'mês', 'meses') : `${n1(v, 0)}%`; const mx = Math.max(...r.partes.map(Math.abs));
    const sug = C.limiteSugerido(P, c); const ab2 = c.titulos.filter((x) => !C.pagoAte(x, REF)).sort((a, b) => a.venc - b.venc); const q = e.quitar ? C.seQuitar(P, c) : null;
    g.replaceChildren(...[el('header', {}, el('div', {}, el('h2', { id: 'g-titulo' }, c.nome), el('p', { className: 'nota' }, `${c.seg}, ${c.reg}`)), botao('g-fecha', 'Fechar', fechar, { className: 'botao' })),
      el('div', { style: 'display:flex;gap:12px;align-items:center' }, selo(r.nota), el('span', { className: 'num' }, cob ? 'Em cobrança' : perc(r.p))), el('p', { className: 'nota' }, cob ? `Maior atraso: ${plural(r.maior, 'dia', 'dias')}` : 'chance de passar de 60 dias de atraso'),
      el('dl', {}, [['Em aberto', reais(r.aberto)], ['Vencido', reais(r.vencido)], ['Limite atual', `${reais(c.limite)}, ${perc(r.uso, 0)} em uso`], ['Limite sugerido', reais(sug)], ['Perda esperada', reais(c.perda)]].flatMap(([a, b]) => [el('dt', {}, a), el('dd', {}, b)])),
      r.vencido > 0 && el('div', { className: 'aviso' }, q === null ? `Tem R$ ${mil(r.vencido)} mil vencidos.` : `Se pagar tudo hoje, o risco ${cob ? 'fica em' : 'vai de ' + perc(r.p) + ' para'} ${perc(q)} e a nota fica ${C.nota(q)}.`, el('div', { className: 'acoes', style: 'margin-top:8px' }, botao('g-quita', q === null ? 'Simular pagamento do vencido' : 'Desfazer simulação', () => { e.quitar = !e.quitar; const y = g.scrollTop; gaveta(); g.scrollTop = y; g.querySelector('[data-k=g-quita]').focus({ preventScroll: true }); }, { className: 'botao' }))),
      !cob && el('h3', {}, 'O que pesa na nota dele'), !cob && el('div', { className: 'pesos' }, r.partes.map((v, j) => [j, v]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 5).map(([j, v]) => peso(C.VARS[j][0], un(r.bruto[j], C.VARS[j][1]), v, mx))), !cob && el('p', { className: 'nota', style: 'margin-top:8px' }, 'Para a direita aumenta o risco, para a esquerda diminui.'),
      el('h3', {}, 'Risco nos últimos 12 meses'), graf,
      el('h3', {}, `Títulos em aberto (${ab2.length})`), ab2.length ? el('div', { className: 'rola' }, el('table', { className: 'compara' }, el('thead', {}, el('tr', {}, el('th', { className: 'e', scope: 'col' }, 'Vencimento'), el('th', { scope: 'col' }, 'Situação'), el('th', { scope: 'col' }, 'Valor'))), el('tbody', {}, ab2.slice(0, 8).map((x) => { const d = REF - x.venc; return el('tr', {}, el('td', { className: 'e' }, data(x.venc)), el('td', { className: d > 0 ? 'neg' : '' }, d > C.BAIXA ? 'baixado como perda' : d > 0 ? `${plural(d, 'dia', 'dias')} de atraso` : 'a vencer'), el('td', {}, n1(x.valor, 2))); })))) : el('p', { className: 'nota' }, 'Nada em aberto.')].filter(Boolean));
    if (c.hist.filter((v) => v !== null).length > 1) linhas(graf, [{ nome: 'Risco', cor: 'var(--entrada)', v: c.hist, forte: true }], mesFim.slice(-12).map(mesNome), { h: 160, fmt: (v) => perc(v, Math.max(...c.hist) < 0.08 ? 1 : 0) }); else graf.replaceChildren(el('p', { className: 'nota' }, 'Cliente novo, ainda sem histórico.'));
    if (nova) g.scrollTop = 0; if (nova) g.querySelector('[data-k=g-fecha]').focus({ preventScroll: true });
  }
  $('veu').addEventListener('click', fechar);
  addEventListener('keydown', (ev) => { if (!e.gaveta.length) return; if (ev.key === 'Escape') fechar(); if (ev.key === 'Tab') { const f = [...$('gaveta').querySelectorAll('button')]; if (document.activeElement === (ev.shiftKey ? f[0] : f.at(-1))) { ev.preventDefault(); (ev.shiftKey ? f.at(-1) : f[0]).focus(); } } });

  function filtros() {
    const sel = (rot, k, todos) => el('select', { 'aria-label': rot, 'data-k': `f-${k}`, className: e[k] ? 'ativo' : '', onchange: (ev) => muda({ [k]: ev.target.value, safra: -1 }) }, el('option', { value: '' }, todos), [...new Set(P.clientes.map((c) => c[k]))].sort((a, b) => a.localeCompare(b, 'pt-BR')).map((v) => el('option', { value: v, selected: e[k] === v }, v)));
    $('filtros').replaceChildren(...(e.tela === 'modelo' ? [] : [(e.seg || e.reg) && botao('limpar', 'Limpar filtros', () => muda({ seg: '', reg: '', safra: -1 }), { className: 'botao' }), sel('Segmento', 'seg', 'Todos os segmentos'), sel('Região', 'reg', 'Todas as regiões')].filter(Boolean)));
  }
  function desenhar() {
    const foco = document.activeElement?.dataset?.k; const rol = $('main').scrollTop; $('dica').hidden = true;
    $('menu').replaceChildren(...Object.entries(TELAS).map(([k, [nome, d]]) => el('button', { type: 'button', 'data-k': `menu-${k}`, onclick: () => ir(k), ...(e.tela === k && { 'aria-current': 'page' }) }, s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d })), nome)));
    $('titulo').textContent = TITULOS[e.tela]; filtros();
    ({ geral, clientes, safras, receber, politica, modelo })[e.tela](); gaveta();
    $('main').scrollTop = rol; if (foco && !e.gaveta.length) document.querySelector(`[data-k="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
  }
  // No site o app fica em um iframe: a altura é fixa e a rolagem acontece dentro das telas.
  if (parent !== window) parent.postMessage({ type: 'portfolio-lab-ready', height: innerWidth < 700 ? 760 : 840 }, '*');
  addEventListener('message', (ev) => { if (ev.source === parent && ev.data?.type === 'portfolio-lab-theme') document.documentElement.dataset.theme = ev.data.theme === 'light' ? 'light' : 'dark'; });
  let largura = innerWidth; addEventListener('resize', () => { if (innerWidth !== largura) { largura = innerWidth; desenhar(); } });
  document.fonts.ready.then(desenhar); desenhar();
})();
