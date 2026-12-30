(() => {
  const { n, pct, uniq, months, sum } = window.BI;
  const made = (list) => sum(list, 'ProduzidoKg') / 1000;
  const planned = (list) => sum(list, 'PlanejadoKg') / 1000;
  const yields = (list) => list.length ? made(list) / planned(list) * 100 : null;
  const loss = (list) => list.length ? sum(list, 'PerdaKg') / sum(list, 'ProduzidoKg') * 100 : null;
  const lead = (list) => list.length ? sum(list, 'LeadTimeHoras') / list.length : null;
  const t = (v) => `${n(v, 1)} t`;
  const p1 = (v) => pct(v, 1);
  const p2 = (v) => pct(v, 2);
  const h = (v) => `${n(v, 1)} h`;
  const perMonth = (list, keys, f) => keys.map((key) => f(list.filter((row) => row.mes === key)));
  const ranked = (list, field, f) => uniq(list, field).map((name) => { const part = list.filter((row) => row[field] === name); return { name, part, value: f(part) }; }).sort((a, b) => b.value - a.value);
  const RISKS = [['Baixo', 'a'], ['Médio', 'warn'], ['Alto', 'bad']];

  const byField = (field, title, name, f, format, span, step, note = 'Clique em uma barra para filtrar.') => ({
    type: 'bars', title, note, span, dim: field, unit: field,
    spec: ({ list, dim }) => ({ name, f: format, step, refs: [{ value: f(list), label: `média ${format(f(list))}` }], rows: ranked(list, field, f).map((item) => ({ label: item.name, value: item.value, filter: [field, item.name], dim: dim(item.name), extra: [['Lotes', n(item.part.length)]] })) })
  });
  // Rendimentos ficam todos perto de 90%: comparar a distância até o plano mostra a diferença sem cortar o eixo.
  const gap = (list) => 100 - yields(list);
  const pp = (v) => `${n(v, 1).replace('-', '−')} p.p.`;
  const distance = (field, title, step) => ({
    type: 'bars', title, note: 'Pontos percentuais abaixo do planejado. Menor é melhor.', span: 5, dim: field, unit: field,
    spec: ({ list, dim }) => ({ name: 'Abaixo do plano', f: pp, step, refs: [{ value: gap(list), label: `média ${pp(gap(list))}` }], rows: ranked(list, field, gap).reverse().map((item) => ({ label: item.name, value: item.value, filter: [field, item.name], dim: dim(item.name), extra: [['Rendimento', p1(yields(item.part))], ['Lotes', n(item.part.length)]] })) })
  });
  // Correlação de Pearson entre duas colunas.
  const correlation = (list, a, b) => { const [x, y] = [a, b].map((field) => { const mean = sum(list, field) / list.length; return list.map((row) => row[field] - mean); }); const dot = (p, q) => p.reduce((total, v, i) => total + v * q[i], 0); return dot(x, y) / Math.sqrt(dot(x, x) * dot(y, y)); };
  const target = (field, title, span, step) => ({
    type: 'bars', title, note: 'Toneladas. O traço marca o planejado. Clique para filtrar.', span, dim: field, unit: field,
    spec: ({ list, dim }) => ({ name: 'Produzido', targetName: 'Planejado', f: t, step, rows: ranked(list, field, made).map((item) => ({ label: item.name, value: item.value, target: planned(item.part), text: `${n(item.value, 1)} de ${t(planned(item.part))}`, filter: [field, item.name], dim: dim(item.name), extra: [['Rendimento', p1(yields(item.part))]] })) })
  });
  const cross = (title, name, f, format, note) => ({
    type: 'heat', title, note, span: 7,
    spec: ({ list }) => { const rows = uniq(list, 'Produto'); const cols = uniq(list, 'Linha'); const at = (r, c) => list.filter((row) => row.Produto === rows[r] && row.Linha === cols[c]); return { name, f: format, step: 34, rows, cols: cols.map((label) => ({ label })), values: rows.map((_, r) => cols.map((__, c) => f(at(r, c)))), extra: (r, c) => [['Lotes', n(at(r, c).length)]] }; }
  });
  const trend = (title, name, f, format, span = 12) => ({
    type: 'lines', title, note: 'A linha tracejada é a média do recorte. O eixo não começa em zero.', span, h: 250, unit: 'Mês',
    spec: ({ list, months: keys }) => ({ name, cats: months(keys), f: format, axis: format, values: perMonth(list, keys, f), refs: [{ value: f(list), label: `média ${format(f(list))}` }] })
  });
  const ends = (list, field, f) => { const items = ranked(list, field, f); return [items[0], items.at(-1)]; };

  window.DEMO = {
    title: 'Production Performance Intelligence',
    eyebrow: 'Produção · rendimento · risco',
    date: 'Data',
    columns: { Data: 'Data', Lote: 'Lote', Produto: 'Produto', Linha: 'Linha', PlanejadoKg: 'Planejado (kg)', ProduzidoKg: 'Produzido (kg)', PerdaKg: 'Perda (kg)', RendimentoPct: 'Rendimento (%)', LeadTimeHoras: 'Lead time (h)', Risco: 'Risco' },
    filters: ['Linha', 'Produto', 'Risco'],
    kpis: [
      { label: 'Lotes', hint: 'no recorte', value: (list) => list.length, f: n },
      { label: 'Produzido', hint: 'toneladas', value: made, f: t },
      { label: 'Rendimento', hint: 'produzido ÷ planejado', value: yields, f: p1 },
      { label: 'Perdas', hint: 'sobre o produzido', value: loss, f: p2 },
      { label: 'Lead time', hint: 'média por lote', value: lead, f: h }
    ],
    views: [
      {
        id: 'volume', label: 'Volume', question: 'Quanto cada linha e produto entrega?',
        answer: ({ list, months: keys }) => { const [top] = ends(list, 'Linha', made); const gaps = perMonth(list, keys, (part) => planned(part) - made(part)); const worst = gaps.indexOf(Math.max(...gaps)); return `Foram ${t(made(list))} de ${t(planned(list))} planejadas. A ${top.name} entrega mais, com ${t(top.value)}, e a maior distância do plano foi em ${months(keys)[worst].title}: ${t(gaps[worst])} a menos.`; },
        charts: [
          {
            type: 'columns', title: 'Produzido × planejado por mês', note: 'Em toneladas.', span: 7, h: 290, unit: 'Mês',
            spec: ({ list, months: keys }) => ({ cats: months(keys), wide: true, f: t, axis: n, legend: [{ name: 'Produzido', color: 'a' }], series: [{ name: 'Produzido', color: 'a', values: perMonth(list, keys, made) }], target: { name: 'Planejado', values: perMonth(list, keys, planned) }, extra: (i) => [['Rendimento', (() => { const v = perMonth(list, keys, yields)[i]; return v === null ? '–' : p1(v); })()]] })
          },
          target('Linha', 'Produção por linha', 5, 54),
          cross('Produto × linha', 'Produzido', (part) => part.length ? made(part) : null, t, 'Toneladas produzidas em cada cruzamento.'),
          target('Produto', 'Produção por produto', 5, 36)
        ]
      },
      {
        id: 'rendimento', label: 'Rendimento', question: 'Quem se aproxima do planejado?',
        answer: ({ list }) => { const [best, worst] = ends(list, 'Produto', yields); const over = list.filter((row) => row.RendimentoPct >= 100).length; return `${best.name} chega a ${p1(best.value)} do planejado${best === worst ? '' : ` e ${worst.name} para em ${p1(worst.value)}`}. ${n(over)} dos ${n(list.length)} lotes alcançaram ou passaram do plano.`; },
        charts: [
          {
            type: 'scatter', title: 'Demorar mais muda o rendimento?', span: 7, h: 340, unit: 'Lote',
            spec: ({ list }) => ({ note: `Cada ponto é um lote, com a cor do risco registrado na base.${list.length > 2 ? ` Correlação de ${n(correlation(list, 'LeadTimeHoras', 'RendimentoPct'), 2).replace('-', '−')}, em que 0 é nenhuma.` : ''}`, xName: 'Lead time (h)', yName: 'Rendimento', fx: (v) => n(v, v % 1 ? 1 : 0), fy: (v) => pct(v, v % 1 ? 1 : 0), series: RISKS.map(([name, color]) => ({ name: `Risco ${name.toLowerCase()}`, color })), refs: [{ value: 100, label: 'planejado 100%' }], points: list.map((row) => ({ x: Number(row.LeadTimeHoras), y: Number(row.RendimentoPct), color: RISKS.find(([risk]) => risk === row.Risco)[1], title: `${row.Lote} · ${row.Produto}`, rows: [['Linha', row.Linha], ['Risco', row.Risco]] })) })
          },
          distance('Produto', 'Quanto falta por produto', 40),
          trend('Rendimento por mês', 'Rendimento', yields, p1, 7),
          distance('Linha', 'Quanto falta por linha', 48)
        ]
      },
      {
        id: 'perdas', label: 'Perdas', question: 'Onde se perde mais em relação ao que se produz?',
        answer: ({ list }) => { const [worst, best] = ends(list, 'Produto', loss); const clean = list.filter((row) => Number(row.PerdaKg) === 0).length; return `A perda média é de ${p2(loss(list))}. ${worst.name} perde mais (${p2(worst.value)})${best === worst ? '' : ` e ${best.name}, menos (${p2(best.value)})`}. ${n(clean)} lotes não registraram perda.`; },
        charts: [
          cross('Perda por produto e linha', 'Perda', loss, p1, 'Quilos perdidos sobre quilos produzidos.'),
          byField('Produto', 'Perda por produto', 'Perda', loss, p2, 5, 34),
          trend('Perda por mês', 'Perda', loss, p2, 7),
          byField('Linha', 'Perda por linha', 'Perda', loss, p2, 5, 48)
        ]
      },
      {
        id: 'lead', label: 'Lead time', question: 'Onde o lote demora mais?',
        answer: ({ list }) => { const [slow, fast] = ends(list, 'Produto', lead); return `Um lote leva ${h(lead(list))} em média. ${slow.name} é o mais lento, com ${h(slow.value)}${slow === fast ? '' : `, e ${fast.name} o mais rápido, com ${h(fast.value)}`}.`; },
        charts: [
          {
            type: 'spread', title: 'Variação do lead time por produto', note: 'A barra cobre a metade central dos lotes, o traço vertical é a mediana e a linha vai de 10% a 90%.', span: 7, dim: 'Produto', unit: 'Produto',
            spec: ({ list, dim }) => ({ f: (v) => `${n(v, v % 1 ? 1 : 0)} h`, rows: ranked(list, 'Produto', lead).map(({ name, part }) => ({ label: name, values: part.map((row) => Number(row.LeadTimeHoras)), filter: ['Produto', name], dim: dim(name) })) })
          },
          byField('Linha', 'Lead time por linha', 'Lead time', lead, h, 5, 60),
          trend('Lead time por mês', 'Lead time', lead, h)
        ]
      },
      { id: 'base', label: 'Base analítica', question: 'Os registros por trás dos números.', table: true }
    ]
  };
})();
