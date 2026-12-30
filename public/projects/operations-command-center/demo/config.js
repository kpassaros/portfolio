(() => {
  const { n, pct, uniq, months, sum } = window.BI;
  const hours = (list) => sum(list, 'EsforcoHoras');
  const h = (v) => `${n(v)} h`;
  const perMonth = (list, keys, f) => keys.map((key) => f(list.filter((row) => row.mes === key)));
  const PILLARS = [['Run', 'a'], ['Improve', 'c'], ['Change', 'b']];
  const RISKS = [['Baixo', 'a'], ['Médio', 'warn'], ['Alto', 'bad']];
  const STATUS = [['Concluído', 'a'], ['Em andamento', 'b'], ['Backlog', 'c']];
  const open = (list) => list.filter((row) => row.Status !== 'Concluído');
  const high = (list) => list.length ? hours(list.filter((row) => row.Risco === 'Alto')) / hours(list) * 100 : null;
  const split = (list, field, kinds) => kinds.map(([name]) => hours(list.filter((row) => row[field] === name)));
  const series = (kinds) => kinds.map(([name, color]) => ({ name, color }));
  const ranked = (list, field, f) => uniq(list, field).map((name) => { const part = list.filter((row) => row[field] === name); return { name, part, value: f(part) }; }).sort((a, b) => b.value - a.value);

  const pillar = (name, question) => ({
    id: name.toLowerCase(), label: name, question, where: (row) => row.Pilar === name,
    answer: ({ list }) => { const [top] = ranked(list, 'Categoria', hours); return `${top.name} concentra ${pct(top.value / hours(list) * 100)} das ${n(hours(list))} horas. Ainda há ${n(hours(open(list)))} horas abertas, entre andamento e fila.`; },
    charts: [
      {
        type: 'columns', title: 'Horas por mês e situação', note: 'Pela data do item.', span: 7, h: 280, unit: 'Mês',
        spec: ({ list, months: keys }) => ({ cats: months(keys), f: h, axis: n, series: STATUS.map(([status, color]) => ({ name: status, color, values: perMonth(list.filter((row) => row.Status === status), keys, hours) })) })
      },
      {
        type: 'bars', title: 'Horas por categoria e risco', note: 'Clique em uma barra para filtrar.', span: 5, dim: 'Categoria', unit: 'Categoria',
        spec: ({ list, dim }) => ({ f: h, step: 42, series: series(RISKS), rows: ranked(list, 'Categoria', hours).map((item) => ({ label: item.name, parts: split(item.part, 'Risco', RISKS), filter: ['Categoria', item.name], dim: dim(item.name) })) })
      },
      {
        type: 'bars', title: 'Maiores itens em aberto', note: 'Os oito com mais horas estimadas, coloridos pelo risco.', span: 12, unit: 'Item',
        spec: ({ list }) => ({ name: 'Esforço', f: h, step: 32, legend: series(RISKS), rows: open(list).sort((a, b) => b.EsforcoHoras - a.EsforcoHoras).slice(0, 8).map((row) => ({ label: `${row.ItemID} · ${row.Categoria}`, value: Number(row.EsforcoHoras), color: RISKS.find(([risk]) => risk === row.Risco)[1], extra: [['Situação', row.Status], ['Risco', row.Risco], ['Prioridade', row.Prioridade]] })) })
      }
    ]
  });

  window.DEMO = {
    title: 'Operations Command Center',
    eyebrow: 'Capacidade · portfólio · risco',
    date: 'Data',
    columns: { ItemID: 'Item', Data: 'Data', Pilar: 'Pilar', Categoria: 'Categoria', Prioridade: 'Prioridade', Status: 'Status', EsforcoHoras: 'Esforço (h)', Risco: 'Risco' },
    filters: ['Pilar', 'Categoria', 'Prioridade', 'Status', 'Risco'],
    kpis: [
      { label: 'Itens', hint: 'no recorte', value: (list) => list.length, f: n },
      { label: 'Esforço', hint: 'horas estimadas', value: hours, f: h },
      { label: 'Em andamento', hint: 'itens em WIP', value: (list) => list.filter((row) => row.Status === 'Em andamento').length, f: n },
      { label: 'Backlog', hint: 'itens na fila', value: (list) => list.filter((row) => row.Status === 'Backlog').length, f: n },
      { label: 'Risco alto', hint: 'dos itens', value: (list) => list.length ? list.filter((row) => row.Risco === 'Alto').length / list.length * 100 : null, f: (v) => pct(v, 1) }
    ],
    views: [
      {
        id: 'geral', label: 'Visão executiva', question: 'Para onde vai a capacidade do time?',
        answer: ({ list }) => { const total = hours(list); const [run, , change] = split(list, 'Pilar', PILLARS); return `Sustentar a operação consome ${pct(run / total * 100)} das ${n(total)} horas. Mudar o negócio fica com ${pct(change / total * 100)}.`; },
        charts: [
          {
            type: 'columns', title: 'Horas por mês e pilar', note: 'Sustentar (Run), melhorar (Improve) e mudar (Change).', span: 7, h: 290, unit: 'Mês',
            spec: ({ list, months: keys }) => ({ cats: months(keys), f: h, axis: n, series: PILLARS.map(([name, color]) => ({ name, color, values: perMonth(list.filter((row) => row.Pilar === name), keys, hours) })) })
          },
          {
            type: 'bars', title: 'Situação das horas por pilar', note: 'Parte de cada situação. Clique para filtrar.', span: 5, dim: 'Pilar', unit: 'Pilar',
            spec: ({ list, dim }) => ({ share: true, f: h, step: 60, series: series(STATUS), rows: PILLARS.map(([name]) => ({ label: name, part: list.filter((row) => row.Pilar === name) })).filter((row) => row.part.length).map(({ label, part }) => ({ label, parts: split(part, 'Status', STATUS), filter: ['Pilar', label], dim: dim(label) })) })
          },
          {
            type: 'heat', title: 'Categoria × pilar', note: 'Horas estimadas em cada cruzamento.', span: 7,
            spec: ({ list }) => { const rows = uniq(list, 'Categoria'); return { name: 'Horas', zero: true, f: h, rows, cols: PILLARS.map(([label]) => ({ label })), values: rows.map((row) => split(list.filter((item) => item.Categoria === row), 'Pilar', PILLARS)) }; }
          },
          {
            type: 'bars', title: 'Risco alto por categoria', note: 'Parte das horas em itens de risco alto.', span: 5, dim: 'Categoria', unit: 'Categoria',
            spec: ({ list, dim }) => ({ name: 'Risco alto', f: (v) => pct(v), step: 38, refs: [{ value: high(list), label: `média ${pct(high(list))}` }], rows: ranked(list, 'Categoria', high).map(({ name, value }) => ({ label: name, value, filter: ['Categoria', name], dim: dim(name) })) })
          }
        ]
      },
      pillar('Run', 'Quanto da capacidade sustenta a operação atual?'),
      pillar('Improve', 'Onde estão as melhorias do que já existe?'),
      pillar('Change', 'Quanto sobra para mudar o negócio?'),
      { id: 'base', label: 'Base analítica', question: 'Os registros por trás dos números.', table: true }
    ]
  };
})();
