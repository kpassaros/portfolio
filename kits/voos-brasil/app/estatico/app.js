(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const APELIDOS = { GRU: 'Guarulhos', CGH: 'Congonhas', BSB: 'Brasília', VCP: 'Viracopos', GIG: 'Galeão', CNF: 'Confins', REC: 'Recife', SDU: 'Santos Dumont', POA: 'Porto Alegre', SSA: 'Salvador', FOR: 'Fortaleza', CWB: 'Curitiba', FLN: 'Florianópolis', BEL: 'Belém', VIX: 'Vitória', GYN: 'Goiânia', CGB: 'Cuiabá', MAO: 'Manaus', NAT: 'Natal', MCZ: 'Maceió', JPA: 'João Pessoa', SLZ: 'São Luís', IGU: 'Foz do Iguaçu', NVT: 'Navegantes', CGR: 'Campo Grande', RAO: 'Ribeirão Preto', UDI: 'Uberlândia', BPS: 'Porto Seguro', AJU: 'Aracaju', THE: 'Teresina' };
  const TELAS = {
    geral: ['Visão geral', 'M3 12l9-8 9 8M6 10v10h12V10'],
    aeroportos: ['Aeroportos', 'M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.800 7 11 7 11zM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z'],
    companhias: ['Companhias', 'M4 6h9M4 12h16M4 18h6'],
    previsao: ['Previsão', 'M3 17l6-6 4 4 8-9M15 6h6v6'],
    cargas: ['Cargas', 'M4 7c0-1.700 3.600-3 8-3s8 1.300 8 3-3.600 3-8 3-8-1.300-8-3zM4 7v10c0 1.700 3.600 3 8 3s8-1.300 8-3V7M4 12c0 1.700 3.600 3 8 3s8-1.300 8-3'],
  };
  const ICONES = { aviao: 'M21 15.500v-2l-7.500-4.500V4.500a1.500 1.500 0 0 0-3 0V9L3 13.500v2l7.500-2v4L8 19.500V21l4-1 4 1v-1.500l-2.500-2v-4z', relogio: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2', hora: 'M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9', cancela: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM6 6l12 12' };
  const e = { tela: 'geral', mes: '', cia: '', dia: '', voos: {}, gaveta: null };
  let D; let SQL;

  // Base
  const num = (v) => Math.round(v).toLocaleString('pt-BR');
  const dec = (v, d = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (v, d = 1) => Number.isFinite(v) ? `${dec(v * 100, d)}%` : 'sem dado';
  const nomeMes = (m) => `${MESES[m.slice(5) - 1]}/${m.slice(0, 4)}`;
  const dataBr = (d) => d ? `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '';
  const taxa = (r) => r.atrasados / r.partidas;
  const tabela = (t) => t.linhas.map((l) => Object.fromEntries(t.colunas.map((c, i) => [c, l[i]])));
  const MEDIDAS = ['voos', 'cancelados', 'partidas', 'atrasados', 'atrasados_1h'];
  function agrupar(linhas, chave) {
    const g = new Map();
    for (const r of linhas) {
      const k = typeof chave === 'function' ? chave(r) : r[chave];
      let a = g.get(k);
      if (!a) g.set(k, a = { k, voos: 0, cancelados: 0, partidas: 0, atrasados: 0, atrasados_1h: 0 });
      for (const m of MEDIDAS) a[m] += r[m] || 0;
    }
    return [...g.values()];
  }
  const total = (l) => agrupar(l, () => 0)[0] || { voos: 0, cancelados: 0, partidas: 0, atrasados: 0, atrasados_1h: 0 };
  const recorte = (l, semMes) => l.filter((r) => (semMes || !e.mes || (r.mes || r.dia.slice(0, 7)) === e.mes) && (!e.cia || r.companhia === e.cia));
  const sigla = (icao) => D.porIcao[icao]?.iata || icao;
  const lugar = (icao) => { const a = D.porIcao[icao]; return a ? APELIDOS[a.iata] || a.cidade || icao : icao; };
  // Cortes fixos: a cor de uma taxa não muda quando o filtro muda.
  const CORTES = [0.1, 0.17, 0.24, 0.32];
  const cor = (t) => `var(--c${CORTES.filter((c) => t >= c).length})`;

  function el(tag, props = {}, ...filhos) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) if (k in n && !k.includes('-')) n[k] = v; else n.setAttribute(k, v);
    n.append(...filhos.flat().filter((x) => x !== null && x !== false && x !== undefined));
    return n;
  }
  function s(tag, attrs = {}, ...filhos) {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) if (k === 'fill' || k === 'stroke') n.style[k] = v; else n.setAttribute(k, v);
    n.append(...filhos);
    return n;
  }
  const txt = (x, y, t, cls = '', anc = 'middle') => s('text', { x, y, class: cls, 'text-anchor': anc }, t);
  const icone = (d) => s('svg', { viewBox: '0 0 24 24', class: 'ico', 'aria-hidden': 'true' }, s('path', { d }));
  const tag = (tipo, t) => el('span', { className: `tag ${tipo}` }, t);
  function card(cls, titulo, nota, sql, ...corpo) {
    return el('section', { className: `card ${cls}` }, el('div', { className: 'topo' },
      el('div', {}, el('h2', {}, titulo), nota && el('p', { className: 'nota' }, nota)),
      sql && el('button', { type: 'button', className: 'botao sql', onclick: () => abrir({ sql }), 'aria-label': `Ver SQL: ${titulo}` }, 'Ver SQL')), ...corpo);
  }
  function dica(alvo, titulo, itens) {
    const mostrar = (x, y) => {
      const d = $('dica');
      d.replaceChildren(el('b', {}, titulo), ...itens.map(([a, b]) => el('div', {}, el('span', {}, a), el('span', {}, b))));
      d.hidden = false;
      d.style.left = `${Math.max(8, Math.min(x + 14, innerWidth - d.offsetWidth - 8))}px`;
      d.style.top = `${Math.min(y + 16, innerHeight - d.offsetHeight - 8)}px`;
    };
    alvo.addEventListener('pointermove', (ev) => mostrar(ev.clientX, ev.clientY));
    alvo.addEventListener('pointerleave', () => { $('dica').hidden = true; });
    alvo.addEventListener('focus', () => { if (alvo.matches(':focus-visible')) { const r = alvo.getBoundingClientRect(); mostrar(r.right, r.top); } });
    alvo.addEventListener('blur', () => { $('dica').hidden = true; });
    return alvo;
  }
  const detalhe = (r) => [['Atrasaram', pct(taxa(r))], ['Partidas', num(r.partidas)], ['Cancelados', num(r.cancelados)]];
  const barras = (itens, cls = '') => {
    const topo = Math.max(...itens.map((i) => i.v), 1e-9);
    return el('div', { className: `barras ${cls}` }, itens.map((i) => {
      const n = el(i.ao ? 'button' : 'div', i.ao ? { type: 'button', onclick: i.ao } : {}, el('span', { title: i.nome }, i.nome), el('span', {}, el('em', { style: `width:${Math.max(i.v / topo * 100, 0)}%${i.cor ? `;background:${i.cor}` : ''}` })), el('span', {}, i.t));
      return i.dica ? dica(n, i.nome, i.dica) : n;
    }));
  };

  // Telas
  function kpi(ico, nome, valor, extra) {
    return el('section', { className: 'card c3 kpi' }, el('i', {}, icone(ICONES[ico])), el('span', {}, nome), el('b', {}, valor), extra);
  }
  function comparar(atual, anterior, campo) {
    if (!anterior) return el('span', {}, `${e.mes ? nomeMes(e.mes) : periodo()}`);
    const d = (campo(atual) - campo(anterior.r)) * 100;
    if (Math.abs(d) < 0.05) return el('span', {}, `igual a ${nomeMes(anterior.mes)}`);
    return tag(d > 0 ? 'ruim' : 'bom', `${dec(Math.abs(d))} p.p. ${d > 0 ? 'acima' : 'abaixo'} de ${nomeMes(anterior.mes)}`);
  }
  const periodo = () => D.meses.length === 1 ? nomeMes(D.meses[0]) : `${nomeMes(D.meses[0])} a ${nomeMes(D.meses.at(-1))}`;

  function mapa(aeros) {
    const maior = Math.max(...aeros.map((a) => a.voos));
    const svg = s('svg', { viewBox: '0 0 402 402', class: 'g', role: 'group', 'aria-label': 'Mapa dos aeroportos', style: 'max-height:460px' }, s('path', { d: window.BRASIL, class: 'terra' }));
    const xy = (icao) => { const a = D.porIcao[icao]; return a && a.latitude !== null ? [(a.longitude + 74.5) * 10, (6 - a.latitude) * 10] : null; };
    const rotas = s('g'); svg.append(rotas);
    const mostrarRotas = (icao) => {
      const o = xy(icao);
      const lista = agrupar(recorte(D.rotas).filter((r) => r.origem === icao), 'destino');
      const teto = Math.max(...lista.map((r) => r.voos), 1);
      rotas.replaceChildren(...lista.filter((r) => xy(r.k)).map((r) => { const d = xy(r.k); return s('path', { class: 'rota', 'stroke-width': 0.5 + 2.5 * r.voos / teto, d: `M${o}Q${(o[0] + d[0]) / 2 + (d[1] - o[1]) * 0.15} ${(o[1] + d[1]) / 2 - (d[0] - o[0]) * 0.15} ${d}` }); }));
    };
    const pontos = aeros.filter((a) => xy(a.k)).sort((a, b) => b.voos - a.voos);
    for (const a of pontos) {
      const [x, y] = xy(a.k);
      const c = s('circle', { cx: x, cy: y, r: 2 + 11 * Math.sqrt(a.voos / maior), class: 'aero', fill: a.partidas < 30 ? 'var(--fraca)' : cor(taxa(a)), tabindex: a.voos > maior * 0.1 ? 0 : -1, role: 'button', 'aria-label': `${lugar(a.k)}: ${pct(taxa(a))} de atraso` });
      dica(c, `${lugar(a.k)} (${sigla(a.k)})`, detalhe(a));
      c.addEventListener('pointerenter', () => mostrarRotas(a.k)); c.addEventListener('pointerleave', () => rotas.replaceChildren());
      c.addEventListener('focus', () => mostrarRotas(a.k)); c.addEventListener('blur', () => rotas.replaceChildren());
      const ir = () => abrir({ aeroporto: a.k });
      c.addEventListener('click', ir); c.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ir(); } });
      svg.append(c);
    }
    return svg;
  }
  const escala = () => el('p', { className: 'escala' }, ['até 10%', '10% a 17%', '17% a 24%', '24% a 32%', '32% ou mais'].map((t, i) => el('span', {}, el('i', { style: `background:var(--c${i})` }), t)));

  function linhaDias(casa, dias) {
    const w = casa.clientWidth; const h = 190; const m = { l: 38, r: 10, t: 14, b: 24 };
    const v = dias.map(taxa); const ord = [...v].sort((a, b) => a - b); const q = (p) => ord[Math.round((ord.length - 1) * p)];
    const topo = Math.max(...v) * 1.08; const [lo, hi] = [q(0.1), q(0.9)];
    const x = (i) => m.l + (w - m.l - m.r) * (dias.length > 1 ? i / (dias.length - 1) : 0.5); const y = (t) => h - m.b - (h - m.b - m.t) * t / topo;
    const svg = s('svg', { viewBox: `0 0 ${w} ${h}`, height: h, class: 'g', role: 'img', 'aria-label': `Taxa diária de atraso. Em 8 de cada 10 dias, ficou entre ${pct(lo)} e ${pct(hi)}.` });
    svg.append(s('rect', { x: m.l, y: y(hi), width: w - m.l - m.r, height: y(lo) - y(hi), fill: 'var(--banda)' }));
    const passo = topo > 0.5 ? 0.2 : 0.1;
    for (let t = 0; t <= topo; t += passo) svg.append(s('line', { x1: m.l, x2: w - m.r, y1: y(t), y2: y(t), class: 'eixo' }), txt(m.l - 6, y(t) + 4, pct(t, 0), 'apoio', 'end'));
    svg.append(s('path', { d: `M${dias.map((_, i) => `${x(i)} ${y(v[i])}`).join('L')}`, fill: 'none', stroke: 'var(--marca)', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
    dias.forEach((d, i) => { if (v[i] > hi) svg.append(s('circle', { cx: x(i), cy: y(v[i]), r: dias.length > 100 ? 2.5 : 4, fill: 'var(--ruim)' })); });
    const marcas = dias.length > 62 ? dias.map((d, i) => [d, i]).filter(([d]) => d.k.endsWith('-01')) : dias.map((d, i) => [d, i]).filter((_, i) => i % 5 === 0);
    const cabe = Math.ceil(marcas.length * 52 / w);
    marcas.forEach(([d, i], n) => { if (n % cabe === 0) svg.append(txt(x(i), h - 6, dias.length > 62 ? MESES[d.k.slice(5, 7) - 1] : `${d.k.slice(8)}/${d.k.slice(5, 7)}`, 'apoio')); });
    const cursor = s('line', { y1: m.t, y2: h - m.b, stroke: 'var(--fio-forte)' }); cursor.style.display = 'none'; svg.append(cursor);
    const area = s('rect', { x: m.l, y: 0, width: w - m.l - m.r, height: h, fill: 'transparent', class: 'alvo' });
    const qual = (ev) => { const r = svg.getBoundingClientRect(); return Math.max(0, Math.min(dias.length - 1, Math.round((ev.clientX - r.left - m.l) / (w - m.l - m.r) * (dias.length - 1)))); };
    area.addEventListener('pointermove', (ev) => {
      const i = qual(ev); cursor.style.display = ''; cursor.setAttribute('x1', x(i)); cursor.setAttribute('x2', x(i));
      const d = $('dica'); d.replaceChildren(el('b', {}, dataBr(dias[i].k)), ...detalhe(dias[i]).map(([a, b]) => el('div', {}, el('span', {}, a), el('span', {}, b)))); d.hidden = false;
      d.style.left = `${Math.min(ev.clientX + 14, innerWidth - d.offsetWidth - 8)}px`; d.style.top = `${Math.min(ev.clientY + 16, innerHeight - d.offsetHeight - 8)}px`;
    });
    area.addEventListener('pointerleave', () => { cursor.style.display = 'none'; $('dica').hidden = true; });
    area.addEventListener('click', (ev) => abrir({ dia: dias[qual(ev)].k }));
    svg.append(area); casa.replaceChildren(svg);
  }

  function colunasHora(casa, horas) {
    const w = casa.clientWidth; const h = 190; const b = w / 24; const topo = Math.max(...horas.map(taxa).filter(Number.isFinite));
    const svg = s('svg', { viewBox: `0 0 ${w} ${h}`, height: h, class: 'g', role: 'img', 'aria-label': `Atraso por hora prevista: ${horas.map((r) => `${r.k}h ${pct(taxa(r))}`).join('; ')}` });
    const pico = horas.reduce((a, r) => (r.partidas >= 100 && taxa(r) > taxa(a) ? r : a), horas[0]);
    for (const r of horas) {
      const t = taxa(r); if (!Number.isFinite(t)) continue; const alt = (h - 44) * t / topo;
      svg.append(s('rect', { x: r.k * b + 1, y: h - 22 - alt, width: b - 2, height: alt, rx: Math.min(3, alt / 2), fill: cor(t) }));
      if (r === pico) svg.append(txt(Math.min(w - 20, Math.max(20, (r.k + 0.5) * b)), h - 28 - alt, pct(t, 0), 'forte'));
      svg.append(dica(s('rect', { x: r.k * b, y: 0, width: b, height: h, fill: 'transparent' }), `Partidas das ${r.k}h`, detalhe(r)));
    }
    for (let i = 0; i < 24; i += 3) svg.append(txt((i + 0.5) * b, h - 5, `${i}h`, 'apoio'));
    casa.replaceChildren(svg);
  }

  function geral() {
    const base = recorte(D.cubo); const t = total(base); const i = D.meses.indexOf(e.mes);
    const ant = i > 0 ? { mes: D.meses[i - 1], r: total(D.cubo.filter((r) => r.mes === D.meses[i - 1] && (!e.cia || r.companhia === e.cia))) } : null;
    const aeros = agrupar(base, 'origem'); const minimo = e.mes ? 300 : 300 * D.meses.length;
    let piores = aeros.filter((a) => a.partidas >= minimo).sort((a, b) => taxa(b) - taxa(a)).slice(0, 13);
    if (!piores.length) piores = aeros.sort((a, b) => b.partidas - a.partidas).slice(0, 13);
    const dias = el('div'); const horas = el('div');
    const n = el('div', { className: 'grade' },
      kpi('aviao', 'Voos previstos', num(t.voos), el('span', {}, `${num(t.partidas)} partidas medidas`)),
      kpi('relogio', 'Saíram 15 min ou mais atrasados', pct(taxa(t)), comparar(t, ant, taxa)),
      kpi('hora', 'Saíram 1 hora ou mais atrasados', pct(t.atrasados_1h / t.partidas), comparar(t, ant, (r) => r.atrasados_1h / r.partidas)),
      kpi('cancela', 'Cancelados', pct(t.cancelados / t.voos), comparar(t, ant, (r) => r.cancelados / r.voos)),
      card('c7', 'Onde os voos atrasam', 'Tamanho é o número de voos, cor é a taxa de atraso. Clique em um aeroporto.', 'ouro/02_painel', mapa(aeros), escala()),
      card('c5', 'Aeroportos com mais atraso', `Origem com pelo menos ${num(minimo)} partidas`, 'ouro/02_painel', barras(piores.map((a) => ({ nome: `${sigla(a.k)} ${lugar(a.k)}`, v: taxa(a), t: pct(taxa(a)), dica: detalhe(a), ao: () => abrir({ aeroporto: a.k }) })))),
      card('c7', 'Atraso dia a dia', 'Faixa verde: onde ficaram 8 de cada 10 dias. Pontos vermelhos: acima dela.', 'ouro/03_dia', dias),
      card('c5', 'Atraso pela hora prevista', 'Parcela das partidas de cada hora', 'ouro/02_painel', horas));
    return [n, () => { linhaDias(dias, agrupar(recorte(D.dias), 'dia')); colunasHora(horas, agrupar(base, 'hora').sort((a, b) => a.k - b.k)); }];
  }

  function aeroportos() {
    const base = recorte(D.cubo); const lista = agrupar(base, 'origem').sort((a, b) => b.voos - a.voos).slice(0, 20);
    const m = el('div', { className: 'matriz' }, el('div', {}, el('span'), [...Array(24)].map((_, h) => el('small', {}, h))), lista.map((a) => {
      const h = agrupar(base.filter((r) => r.origem === a.k), 'hora'); const por = Object.fromEntries(h.map((r) => [r.k, r]));
      return el('div', {}, el('button', { type: 'button', className: 'n', onclick: () => abrir({ aeroporto: a.k }) }, `${sigla(a.k)} ${lugar(a.k)}`), [...Array(24)].map((_, i) => { const r = por[i]; return r && r.partidas >= 20 ? dica(el('i', { style: `background:${cor(taxa(r))}` }), `${lugar(a.k)}, ${i}h`, detalhe(r)) : el('i'); }));
    }));
    const rotas = agrupar(recorte(D.rotas), (r) => `${r.origem} ${r.destino}`).filter((r) => r.partidas >= (e.mes ? 60 : 60 * D.meses.length)).sort((a, b) => taxa(b) - taxa(a)).slice(0, 10);
    return [el('div', { className: 'grade' },
      card('c12', 'Aeroporto e hora prevista', 'Os 20 aeroportos com mais partidas. Célula vazia tem menos de 20 partidas.', 'ouro/02_painel', m, escala()),
      card('c12', 'Rotas com mais atraso', 'Entre as 150 rotas com mais voos', 'ouro/04_rotas', rotas.length ? barras(rotas.map((r) => { const [o, d] = r.k.split(' '); return { nome: `${lugar(o)} para ${lugar(d)}`, v: taxa(r), t: pct(taxa(r)), dica: detalhe(r) }; }), 'larga') : el('p', { className: 'vazio' }, 'Nenhuma rota com partidas suficientes neste filtro.')))];
  }

  function companhias() {
    const casa = el('div'); const meses = el('div', { className: 'grade' });
    const nomes = D.companhias.map((c) => c.companhia);
    const n = el('div', { className: 'grade' },
      card('c12', 'Comparação justa entre companhias', `Cada partida é comparada com as outras companhias no mesmo aeroporto, mês e hora. ${periodo()}, sem filtro.`, 'ouro/05_companhia_comparavel', casa),
      card('c12', 'O que cada companhia operou', e.mes ? nomeMes(e.mes) : periodo(), 'ouro/02_painel', el('div', { className: 'rola' }, el('table', {}, el('thead', {}, el('tr', {}, ['Companhia', 'Voos', 'Atrasaram', '1 hora ou mais', 'Cancelados', 'Índice'].map((t, i) => el('th', { className: i ? '' : 'e' }, t)))),
        el('tbody', {}, agrupar(D.cubo.filter((r) => !e.mes || r.mes === e.mes), 'companhia').sort((a, b) => b.voos - a.voos).map((r) => { const c = D.companhias.find((x) => x.companhia === r.k); return el('tr', {}, el('td', { className: 'e' }, r.k), el('td', {}, num(r.voos)), el('td', {}, pct(taxa(r))), el('td', {}, pct(r.atrasados_1h / r.partidas)), el('td', {}, pct(r.cancelados / r.voos)), el('td', {}, c ? dec(c.indice, 2) : 'poucos voos')); }))))),
      D.meses.length > 1 && card('c12', 'Atraso mês a mês', 'Mesma escala para todas', 'ouro/02_painel', meses));
    return [n, () => {
      const w = casa.clientWidth; const l = D.companhias; const h = l.length * 46 + 34; const esq = w < 500 ? 96 : 130; const dir = w < 500 ? 40 : 150;
      const topo = Math.max(...l.flatMap((c) => [c.pct_observado, c.pct_esperado])) * 1.12; const x = (v) => esq + (w - esq - dir) * v / topo;
      const svg = s('svg', { viewBox: `0 0 ${w} ${h}`, height: h, class: 'g', role: 'img', 'aria-label': l.map((c) => `${c.companhia}: ${dec(c.pct_observado)}% observado, ${dec(c.pct_esperado)}% esperado`).join('; ') });
      svg.append(s('circle', { cx: esq + 5, cy: 9, r: 5, fill: 'var(--marca)' }), txt(esq + 15, 13, 'Observado', 'apoio', 'start'), s('circle', { cx: esq + 105, cy: 9, r: 4, fill: 'var(--card)', stroke: 'var(--fio-forte)', 'stroke-width': 2 }), txt(esq + 115, 13, 'Esperado', 'apoio', 'start'));
      l.forEach((c, i) => {
        const y = 48 + i * 46; const a = x(c.pct_observado); const b = x(c.pct_esperado); const dif = Math.round((c.indice - 1) * 100); const lado = a >= b ? 1 : -1;
        svg.append(txt(0, y + 5, c.companhia, 'forte', 'start'), s('line', { x1: esq, x2: w - dir, y1: y, y2: y, class: 'eixo' }), s('line', { x1: a, x2: b, y1: y, y2: y, stroke: dif > 0 ? 'var(--ruim)' : 'var(--bom)', 'stroke-width': 4 }), s('circle', { cx: b, cy: y, r: 6, fill: 'var(--card)', stroke: 'var(--fio-forte)', 'stroke-width': 2 }), s('circle', { cx: a, cy: y, r: 7, fill: 'var(--marca)' }), txt(a + lado * 12, y - 9, `${dec(c.pct_observado)}%`, 'halo forte', lado > 0 ? 'start' : 'end'));
        if (dir > 100) svg.append(txt(w, y + 5, dif === 0 ? 'igual ao esperado' : `${Math.abs(dif)}% ${dif > 0 ? 'acima' : 'abaixo'}`, '', 'end'));
        svg.append(dica(s('rect', { x: 0, y: y - 23, width: w, height: 46, fill: 'transparent' }), c.companhia, [['Observado', `${dec(c.pct_observado)}%`], ['Esperado', `${dec(c.pct_esperado)}%`], ['Índice', dec(c.indice, 2)], ['Partidas comparáveis', `${dec(c.pct_comparavel)}%`]]));
      });
      casa.replaceChildren(svg);
      if (D.meses.length < 2) return;
      const series = nomes.map((c) => [c, D.meses.map((m) => total(D.cubo.filter((r) => r.companhia === c && r.mes === m)))]);
      const max = Math.max(...series.flatMap(([, v]) => v.map(taxa)).filter(Number.isFinite)) * 1.15;
      meses.replaceChildren(...series.map(([c, v]) => {
        const g = s('svg', { viewBox: '0 0 260 130', class: 'g', role: 'img', 'aria-label': `${c}: ${v.map((r, i) => `${nomeMes(D.meses[i])} ${pct(taxa(r))}`).join('; ')}` }); const px = (i) => 8 + 244 * i / (v.length - 1); const py = (t) => 106 - 92 * t / max;
        g.append(s('line', { x1: 0, x2: 260, y1: 106, y2: 106, class: 'eixo' }), s('path', { d: `M${v.map((r, i) => [px(i), py(taxa(r) || 0)].join(' ')).join('L')}`, fill: 'none', stroke: 'var(--marca)', 'stroke-width': 2 }));
        const j = v.reduce((a, r, i) => (taxa(r) > taxa(v[a]) ? i : a), 0); g.append(s('circle', { cx: px(j), cy: py(taxa(v[j])), r: 4, fill: 'var(--marca)' }), txt(Math.min(236, Math.max(24, px(j))), py(taxa(v[j])) - 8, pct(taxa(v[j])), 'halo forte'));
        [0, v.length - 1].forEach((i) => g.append(txt(px(i), 124, MESES[D.meses[i].slice(5) - 1], 'apoio', i ? 'end' : 'start')));
        v.forEach((r, i) => g.append(dica(s('rect', { x: px(i) - 11, y: 0, width: 22, height: 110, fill: 'transparent' }), `${c}, ${nomeMes(D.meses[i])}`, detalhe(r))));
        return el('div', { className: 'c3' }, el('p', { className: 'nota' }, c), g);
      }));
    }];
  }

  function previsao() {
    const m = D.modelos.find((x) => x.escolhido); const dias = D.dias_previstos; const cal = el('div'); const voos = el('div', {}, el('p', { className: 'vazio' }, 'Lendo os voos do dia.'));
    if (!dias.some((d) => d.dia === e.dia)) e.dia = dias.reduce((a, d) => (d.atraso_real > a.atraso_real ? d : a)).dia;
    const p = D.periodos.find((x) => x.parte === 'teste'); const dia = dias.find((d) => d.dia === e.dia);
    const buscar = async () => {
      const pedido = e.dia;
      if (!e.voos[pedido]) { const r = await fetch(`dados/voos/${pedido}.json`); if (!r.ok) throw new Error(r.status); e.voos[pedido] = tabela(await r.json()); }
      if (pedido !== e.dia) return;
      const l = e.voos[pedido].filter((v) => !e.cia || v.companhia === e.cia); const topo = l.slice(0, 12);
      voos.replaceChildren(l.length ? el('div', { className: 'rola' }, el('table', {}, el('thead', {}, el('tr', {}, ['Voo', 'Rota', 'Partida', 'Risco previsto', 'O que aconteceu'].map((t, i) => el('th', { className: i === 2 ? '' : 'e' }, t)))), el('tbody', {}, topo.map((v) => el('tr', {}, el('td', { className: 'e' }, `${v.companhia} ${v.numero_voo}`), el('td', { className: 'e' }, `${sigla(v.origem)} para ${sigla(v.destino)}`), el('td', {}, v.partida), el('td', { className: 'e' }, el('span', { className: 'risco' }, el('em', { style: `width:${v.risco * 100}%` })), pct(v.risco, 0)), el('td', { className: 'e' }, v.partiu_atrasado ? tag('ruim', 'Atrasou') : tag('bom', 'Saiu no horário'))))))) : el('p', { className: 'vazio' }, 'Nenhum voo desta companhia no dia.'));
    };
    const n = el('div', { className: 'grade' },
      card('c12', 'Voos com maior risco no dia', `Estimativa feita com o que se sabe 2 horas antes. Dias que o modelo não viu no treino: ${dataBr(p.de)} a ${dataBr(p.ate)}.`, 'ouro/07_atributos_previsao',
        el('div', { className: 'tira', role: 'group', 'aria-label': 'Dia' }, dias.map((d) => dica(el('button', { type: 'button', 'aria-pressed': String(d.dia === e.dia), style: `background:color-mix(in srgb, ${cor(d.atraso_real)} 45%, var(--card))`, onclick: () => { e.dia = d.dia; desenhar(); } }, `${d.dia.slice(8)}/${d.dia.slice(5, 7)}`), dataBr(d.dia), [['Atrasaram', pct(d.atraso_real)], ['Risco médio previsto', pct(d.risco_medio)], ['Voos', num(d.voos)]]))),
        el('p', { className: 'nota', style: 'margin:12px 0 4px' }, `Em ${dataBr(e.dia)}, o risco médio previsto foi de ${pct(dia.risco_medio)} e ${pct(dia.atraso_real)} dos voos atrasaram.`), voos),
      card('c5', 'O risco previsto se confirma?', 'Voos do teste em dez grupos, do menor ao maior risco', null, cal),
      card('c7', 'Modelos comparados', `Escolha feita na validação. Resultado medido em ${num(p.voos)} voos do teste.`, null, el('div', { className: 'rola' }, el('table', {}, el('thead', {}, el('tr', {}, ['Modelo', 'AUC', 'Atrasos entre os 10% de maior risco'].map((t, i) => el('th', { className: i ? '' : 'e' }, t)))), el('tbody', {}, D.modelos.map((x) => el('tr', { className: x.escolhido ? 'eleito' : '' }, el('td', { className: 'e' }, x.modelo), el('td', {}, dec(x.auc_teste, 3)), el('td', {}, pct(x.atraso_no_decimo_de_maior_risco_teste)))))),
        el('p', { className: 'nota', style: 'margin-top:10px' }, `AUC de 0,5 é sorteio e 1,0 é acerto total. No teste, ${pct(p.pct_atrasados / 100)} de todos os voos atrasaram.`))),
      card('c12', 'O que mais pesa na previsão', 'Quanto a AUC cai quando o dado é embaralhado', null, barras(D.importancia.filter((i) => i.queda_auc > 0.0005).slice(0, 8).map((i) => ({ nome: i.atributo, v: i.queda_auc, t: dec(i.queda_auc, 3) })), 'larga')));
    return [n, () => {
      buscar().catch(() => voos.replaceChildren(el('p', { className: 'vazio' }, 'Não foi possível ler os voos deste dia. Escolha outro ou recarregue a página.')));
      const w = cal.clientWidth; const h = 260; const c = D.calibracao; const max = Math.max(...c.flatMap((r) => [r.previsto, r.observado])) * 1.12; const x = (v) => 40 + (w - 54) * v / max; const y = (v) => h - 38 - (h - 52) * v / max;
      const svg = s('svg', { viewBox: `0 0 ${w} ${h}`, height: h, class: 'g', role: 'img', 'aria-label': c.map((r) => `previsto ${pct(r.previsto)}, ocorreu ${pct(r.observado)}`).join('; ') });
      const passo = max > 0.5 ? 0.2 : 0.1; for (let t = 0; t <= max; t += passo) svg.append(s('line', { x1: 40, x2: w - 14, y1: y(t), y2: y(t), class: 'eixo' }), txt(34, y(t) + 4, pct(t, 0), 'apoio', 'end'), txt(x(t), h - 20, pct(t, 0), 'apoio'));
      svg.append(s('line', { x1: x(0), y1: y(0), x2: x(max), y2: y(max), stroke: 'var(--fio-forte)', 'stroke-dasharray': '4 4' }), txt(x(max) - 4, h - 3, 'risco previsto', 'apoio', 'end'), txt(44, 11, 'atrasaram de fato', 'halo apoio', 'start'));
      c.forEach((r) => svg.append(dica(s('circle', { cx: x(r.previsto), cy: y(r.observado), r: 6, fill: 'var(--marca)', stroke: 'var(--card)', 'stroke-width': 2 }), `Grupo ${r.faixa} de 10`, [['Previsto', pct(r.previsto)], ['Atrasaram', pct(r.observado)], ['Voos', num(r.voos)]])));
      cal.replaceChildren(svg);
    }];
  }

  function cargas() {
    const lotes = [...new Set(D.regras.map((r) => r.lote))]; const ult = lotes.at(-1); const regras = D.regras.filter((r) => r.lote === ult).slice(-10);
    const ok = regras.filter((r) => r.severidade === 'bloqueia' && r.situacao === 'OK').length; const bloq = regras.filter((r) => r.severidade === 'bloqueia').length;
    return [el('div', { className: 'grade' },
      card('c12', 'Meses carregados', 'Voo novo entra, voo corrigido pela ANAC é atualizado e voo igual não é regravado.', 'publicar/03_merge', el('div', { className: 'rola' }, el('table', {}, el('thead', {}, el('tr', {}, ['Mês', 'Voos no lote', 'Novos', 'Corrigidos', 'Sem mudança', 'Retirados', 'Publicado pela ANAC', 'Carregado'].map((t, i) => el('th', { className: i ? '' : 'e' }, t)))), el('tbody', {}, [...D.cargas].reverse().map((c) => el('tr', {}, el('td', { className: 'e' }, nomeMes(c.mes)), ...['voos_no_lote', 'inseridos', 'atualizados', 'sem_mudanca', 'retirados'].map((k) => el('td', {}, num(c[k]))), el('td', {}, dataBr(c.publicado_pela_anac) || 'sem data'), el('td', {}, dataBr(c.carregado_em)))))))),
      card('c12', 'Qualidade do último lote', `Lote ${ult}: ${ok} de ${bloq} regras bloqueantes aprovadas. Se uma falhar, nada é publicado.`, 'qualidade/01_regras', el('div', { className: 'rola' }, el('table', {}, el('thead', {}, el('tr', {}, ['Regra', 'Fora do esperado', 'Avaliados', 'Situação'].map((t, i) => el('th', { className: i === 0 || i === 3 ? 'e' : '' }, t)))), el('tbody', {}, regras.map((r) => el('tr', {}, el('td', { className: 'e' }, r.regra.slice(3, 4).toUpperCase() + r.regra.slice(4)), el('td', {}, num(r.linhas_afetadas)), el('td', {}, num(r.linhas_avaliadas)), el('td', { className: 'e' }, r.situacao === 'OK' ? tag('bom', 'Aprovada') : r.situacao === 'AVISO' ? tag('alerta', 'Aviso registrado') : tag('ruim', 'Bloqueou a carga')))))))))];
  }

  // Painel lateral
  let volta;
  function abrir(o) { volta = document.activeElement; e.gaveta = o; gaveta(); $('gaveta').querySelector('button').focus(); }
  function fechar() { e.gaveta = null; gaveta(); volta?.isConnected && volta.focus(); }
  function gaveta() {
    const g = $('gaveta'); const o = e.gaveta; g.hidden = $('veu').hidden = !o; $('dica').hidden = true; if (!o) return;
    const topo = (t, nota) => el('header', {}, el('div', {}, el('h2', { id: 'g-titulo' }, t), nota && el('p', { className: 'nota' }, nota)), el('button', { type: 'button', className: 'botao', onclick: fechar }, 'Fechar'));
    const trio = (r) => el('div', { className: 'trio' }, [[pct(taxa(r)), 'atrasaram'], [num(r.partidas), 'partidas'], [num(r.cancelados), 'cancelados']].map(([a, b]) => el('div', {}, el('b', {}, a), el('span', {}, b))));
    const filtro = [e.mes ? nomeMes(e.mes) : periodo(), e.cia].filter(Boolean).join(', ');
    if (o.sql) g.replaceChildren(topo('Consulta', `sql/${o.sql}.sql`), el('pre', { tabIndex: 0 }, SQL[o.sql]));
    else if (o.aeroporto) {
      const a = o.aeroporto; const base = recorte(D.cubo).filter((r) => r.origem === a); const casa = el('div');
      const rotas = agrupar(recorte(D.rotas).filter((r) => r.origem === a), 'destino').sort((x, y) => y.voos - x.voos).slice(0, 8);
      g.replaceChildren(topo(lugar(a), `${sigla(a)}, ${filtro}`), trio(total(base)), el('h3', {}, 'Atraso pela hora prevista'), casa,
        ...(rotas.length ? [el('h3', {}, 'Principais destinos, por taxa de atraso'), barras(rotas.sort((x, y) => taxa(y) - taxa(x)).map((r) => ({ nome: lugar(r.k), v: taxa(r), t: pct(taxa(r)), dica: detalhe(r) })))] : []));
      colunasHora(casa, agrupar(base, 'hora').sort((x, y) => x.k - y.k));
    } else {
      const l = recorte(D.dias).filter((r) => r.dia === o.dia);
      g.replaceChildren(topo(dataBr(o.dia), new Date(`${o.dia}T12:00`).toLocaleDateString('pt-BR', { weekday: 'long' })), trio(total(l)), el('h3', {}, 'Por companhia'), barras(l.filter((r) => r.partidas).sort((x, y) => taxa(y) - taxa(x)).map((r) => ({ nome: r.companhia, v: taxa(r), t: pct(taxa(r)), dica: detalhe(r) }))));
    }
  }

  function desenhar() {
    $('titulo').textContent = TELAS[e.tela][0]; $('dica').hidden = true;
    $('menu').replaceChildren(...Object.entries(TELAS).map(([k, [nome, d]]) => el('button', { type: 'button', 'data-k': k, ...(k === e.tela ? { 'aria-current': 'page' } : {}), onclick: () => { e.tela = k; desenhar(); $('main').scrollTop = 0; $('menu').querySelector(`[data-k=${k}]`).focus(); } }, icone(d), nome)));
    const sel = (rotulo, valor, opcoes, ao) => el('select', { 'aria-label': rotulo, className: valor ? 'ativo' : '', onchange: (ev) => { ao(ev.target.value); desenhar(); } }, opcoes.map(([v, t]) => el('option', { value: v, selected: v === valor }, t)));
    const filtros = [];
    if (['geral', 'aeroportos', 'companhias'].includes(e.tela)) filtros.push(sel('Mês', e.mes, [['', D.meses.length > 1 ? `Todos os ${D.meses.length} meses` : 'Todo o período'], ...D.meses.map((m) => [m, nomeMes(m)])], (v) => { e.mes = v; }));
    if (['geral', 'aeroportos', 'previsao'].includes(e.tela)) filtros.push(sel('Companhia', e.cia, [['', 'Todas as companhias'], ...D.nomes.map((c) => [c, c])], (v) => { e.cia = v; }));
    $('filtros').replaceChildren(...filtros);
    const [n, depois] = { geral, aeroportos, companhias, previsao, cargas }[e.tela]();
    $('tela').replaceChildren(n); depois?.();
  }

  const escuro = matchMedia('(prefers-color-scheme: dark)');
  const tema = () => { document.documentElement.dataset.theme = escuro.matches ? 'dark' : 'light'; }; tema(); escuro.addEventListener('change', tema);
  addEventListener('keydown', (ev) => {
    if (!e.gaveta) return; if (ev.key === 'Escape') fechar();
    if (ev.key === 'Tab') { const f = [...$('gaveta').querySelectorAll('button,[tabindex="0"]')]; const i = f.indexOf(document.activeElement); if (ev.shiftKey ? i <= 0 : i === f.length - 1) { ev.preventDefault(); f.at(ev.shiftKey ? -1 : 0).focus(); } }
  });
  $('veu').addEventListener('click', fechar);
  let largura = innerWidth; addEventListener('resize', () => { if (D && innerWidth !== largura) { largura = innerWidth; desenhar(); } });

  Promise.all(['dados/painel.json', 'sql.json'].map((u) => fetch(u).then((r) => { if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.json(); }))).then(([dados, sql]) => {
    SQL = sql; D = Object.fromEntries(Object.entries(dados).map(([k, t]) => [k, tabela(t)]));
    D.porIcao = Object.fromEntries(D.aeroportos.map((a) => [a.aeroporto, a]));
    D.meses = [...new Set(D.cubo.map((r) => r.mes))].sort(); D.nomes = agrupar(D.cubo, 'companhia').sort((a, b) => b.voos - a.voos).map((c) => c.k);
    $('base').textContent = `Voos domésticos regulares. Fonte: ANAC, ${periodo()}`;
    desenhar();
  }).catch((erro) => { console.error(erro); $('titulo').textContent = 'Voos do Brasil'; $('tela').replaceChildren(el('p', { className: 'vazio' }, 'Não foi possível ler as tabelas. Recarregue a página em alguns minutos.')); });
})();
