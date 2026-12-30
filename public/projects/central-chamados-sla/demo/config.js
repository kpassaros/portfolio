(() => {
  const { n, pct, uniq, months, sum } = window.BI;
  const done = (list) => list.filter((row) => row.Status === 'Concluído');
  const share = (list, test) => list.length ? list.filter(test).length / list.length * 100 : null;
  const sla = (list) => share(done(list), (row) => row.DentroSLA === 'Sim');
  const again = (list) => share(list, (row) => row.Recorrente === 'Sim');
  const hours = (list) => { const base = done(list); return base.length ? sum(base, 'TempoResolucaoHoras') / base.length : null; };
  const perMonth = (list, keys, f) => keys.map((key) => f(list.filter((row) => row.mes === key)));
  const PRIORITY = ['Crítica', 'Alta', 'Média', 'Baixa'];
  const ranked = (list, field, f) => uniq(list, field).map((name) => { const part = list.filter((row) => row[field] === name); return { name, part, value: f(part) }; }).filter((item) => item.value !== null).sort((a, b) => b.value - a.value);
  const size = (list) => list.length;
  const p1 = (v) => pct(v, 1);

  window.DEMO = {
    title: 'Central de Chamados & SLA',
    eyebrow: 'Volume · prazo · recorrência',
    date: 'DataAbertura',
    columns: { ChamadoID: 'Chamado', DataAbertura: 'Abertura', Categoria: 'Categoria', Prioridade: 'Prioridade', Status: 'Status', Unidade: 'Unidade', TempoResolucaoHoras: 'Tempo (h)', MetaSLAHoras: 'Meta (h)', DentroSLA: 'No prazo', Recorrente: 'Recorrente' },
    filters: ['Categoria', 'Prioridade', 'Status', 'Unidade'],
    kpis: [
      { label: 'Chamados', hint: 'no recorte', value: size, f: n },
      { label: 'Dentro do SLA', hint: 'dos concluídos', value: sla, f: p1 },
      { label: 'Em andamento', hint: 'em atendimento', value: (list) => list.filter((row) => row.Status === 'Em andamento').length, f: n },
      { label: 'Tempo médio', hint: 'dos concluídos', value: hours, f: (v) => `${n(v, 1)} h` },
      { label: 'Recorrência', hint: 'dos chamados', value: again, f: p1 }
    ],
    views: [
      {
        id: 'geral', label: 'Volume', question: 'Onde a demanda se concentra?',
        answer: ({ list, months: keys }) => {
          const [top] = ranked(list, 'Prioridade', size);
          const counts = perMonth(list, keys, size);
          const peak = counts.indexOf(Math.max(...counts));
          return `Prioridade ${top.name.toLowerCase()} responde por ${pct(top.value / list.length * 100)} dos chamados. O mês mais cheio foi ${months(keys)[peak].title}, com ${counts[peak]}.`;
        },
        charts: [
          {
            type: 'columns', title: 'Chamados por mês e situação', note: 'Pelo mês de abertura.', span: 7, h: 280, unit: 'Mês',
            spec: ({ list, months: keys }) => ({ cats: months(keys), f: n, series: [['Concluído', 'a'], ['Em andamento', 'b'], ['Aguardando', 'c']].map(([name, color]) => ({ name, color, values: perMonth(list.filter((row) => row.Status === name), keys, size) })) })
          },
          {
            type: 'bars', title: 'Chamados por categoria', note: 'Clique em uma barra para filtrar.', span: 5, dim: 'Categoria', unit: 'Categoria',
            spec: ({ list, dim }) => ({ name: 'Chamados', f: n, step: 40, rows: ranked(list, 'Categoria', size).map(({ name, value }) => ({ label: name, value, filter: ['Categoria', name], dim: dim(name), extra: [['Do total', p1(value / list.length * 100)]] })) })
          },
          {
            type: 'heat', title: 'Categoria × prioridade', note: 'Número de chamados em cada cruzamento.', span: 7,
            spec: ({ list }) => { const rows = uniq(list, 'Categoria'); return { name: 'Chamados', zero: true, f: n, rows, cols: PRIORITY.map((label) => ({ label })), values: rows.map((row) => PRIORITY.map((col) => list.filter((item) => item.Categoria === row && item.Prioridade === col).length)) }; }
          },
          {
            type: 'bars', title: 'Situação por unidade', note: 'Parte de cada situação no total da unidade.', span: 5, dim: 'Unidade', unit: 'Unidade',
            spec: ({ list, dim }) => { const kinds = ['Concluído', 'Em andamento', 'Aguardando']; return { share: true, f: n, step: 52, series: [{ name: kinds[0], color: 'a' }, { name: kinds[1], color: 'b' }, { name: kinds[2], color: 'c' }], rows: uniq(list, 'Unidade').map((name) => ({ label: name.replace('Unidade ', ''), filter: ['Unidade', name], dim: dim(name), parts: kinds.map((kind) => list.filter((row) => row.Unidade === name && row.Status === kind).length) })) }; }
          }
        ]
      },
      {
        id: 'prazo', label: 'Prazo', question: 'Quais filas concluem dentro do SLA?', where: (row) => row.Status === 'Concluído',
        answer: ({ list }) => {
          const items = ranked(list, 'Categoria', sla);
          const late = list.filter((row) => row.uso > 100).length;
          return `${p1(sla(list))} dos concluídos cumprem a meta. ${items[0].name} lidera com ${p1(items[0].value)}${items.length > 1 ? ` e ${items.at(-1).name} fica por último, com ${p1(items.at(-1).value)}` : ''}. ${late ? `${n(late)} estouraram o prazo, e o pior deles usou ${pct(Math.max(...list.map((row) => row.uso)))} da meta.` : ''}`;
        },
        kpis: [
          { label: 'Concluídos', hint: 'no recorte', value: size, f: n },
          { label: 'Dentro do SLA', hint: 'dos concluídos', value: sla, f: p1 },
          { label: 'Fora do prazo', hint: 'chamados', value: (list) => list.filter((row) => row.uso > 100).length, f: n },
          { label: 'Tempo médio', hint: 'por chamado', value: hours, f: (v) => `${n(v, 1)} h` },
          { label: 'Uso da meta', hint: 'média por chamado', value: (list) => list.length ? sum(list, 'uso') / list.length : null, f: (v) => pct(v) }
        ],
        charts: [
          {
            type: 'columns', title: 'Quanto da meta cada chamado usou', note: 'Tempo de resolução dividido pela meta. Depois de 100%, estourou o prazo.', span: 7, h: 280, unit: 'Uso da meta',
            spec: ({ list }) => {
              const bins = [[0, 25], [25, 50], [50, 75], [75, 100], [100, 125], [125, 150], [150, Infinity]].filter(([a]) => a < 150 || list.some((row) => row.uso > a));
              return { cats: bins.map(([a, b]) => ({ label: b === Infinity ? `${a}%+` : `${a}–${b}%`, color: a >= 100 ? 'b' : 'a' })), wide: true, labels: true, f: n, legend: [{ name: 'Dentro do prazo', color: 'a' }, { name: 'Fora do prazo', color: 'b' }], series: [{ name: 'Chamados', values: bins.map(([a, b]) => list.filter((row) => (a === 0 ? row.uso >= 0 : row.uso > a) && row.uso <= b).length) }] };
            }
          },
          {
            type: 'bars', title: 'Dentro do SLA por categoria', note: 'Clique em uma barra para filtrar.', span: 5, dim: 'Categoria', unit: 'Categoria',
            spec: ({ list, dim }) => ({ name: 'Dentro do SLA', f: p1, step: 42, refs: [{ value: sla(list) ?? 0, label: `média ${p1(sla(list) ?? 0)}` }], rows: ranked(list, 'Categoria', sla).map(({ name, value, part }) => ({ label: name, value, filter: ['Categoria', name], dim: dim(name), extra: [['Concluídos', n(part.length)]] })) })
          },
          {
            type: 'lines', title: 'Dentro do SLA por mês', note: 'Percentual dos concluídos, pelo mês de abertura. O eixo não começa em zero.', span: 7, h: 250, unit: 'Mês',
            spec: ({ list, months: keys }) => ({ name: 'Dentro do SLA', cats: months(keys), f: p1, axis: (v) => pct(v), values: perMonth(list, keys, sla), refs: [{ value: sla(list) ?? 0, label: `média ${p1(sla(list) ?? 0)}` }] })
          },
          {
            type: 'bars', title: 'Tempo médio × meta por prioridade', note: 'Em horas. O traço marca a meta.', span: 5, dim: 'Prioridade', unit: 'Prioridade',
            spec: ({ list, dim }) => ({ name: 'Tempo médio', targetName: 'Meta', f: (v) => `${n(v, 1)} h`, step: 46, rows: PRIORITY.map((name) => [name, list.filter((row) => row.Prioridade === name)]).filter(([, part]) => part.length).map(([name, part]) => ({ label: name, value: hours(part), target: Number(part[0].MetaSLAHoras), text: `${n(hours(part), 1)} de ${part[0].MetaSLAHoras} h`, filter: ['Prioridade', name], dim: dim(name) })) })
          }
        ]
      },
      {
        id: 'recorrencia', label: 'Recorrência', question: 'O que volta a acontecer e merece correção na causa?',
        answer: ({ list }) => { const items = ranked(list, 'Categoria', again); return `${p1(again(list))} dos chamados são recorrentes. ${items[0].name} é a categoria que mais se repete, com ${p1(items[0].value)}.`; },
        charts: [
          {
            type: 'bars', title: 'Recorrência por categoria', note: 'Parte dos chamados de cada categoria. Clique para filtrar.', span: 5, dim: 'Categoria', unit: 'Categoria',
            spec: ({ list, dim }) => ({ name: 'Recorrentes', f: p1, step: 42, refs: [{ value: again(list), label: `média ${p1(again(list))}` }], rows: ranked(list, 'Categoria', again).map(({ name, value, part }) => ({ label: name, value, filter: ['Categoria', name], dim: dim(name), extra: [['Chamados', n(part.length)]] })) })
          },
          {
            type: 'columns', title: 'Novos e recorrentes por mês', note: 'Chamados pelo mês de abertura.', span: 7, h: 260, unit: 'Mês',
            spec: ({ list, months: keys }) => ({ cats: months(keys), f: n, series: [['Recorrentes', 'b', 'Sim'], ['Novos', 'a', 'Não']].map(([name, color, flag]) => ({ name, color, values: perMonth(list.filter((row) => row.Recorrente === flag), keys, size) })) })
          },
          {
            type: 'heat', title: 'Onde a repetição se concentra', note: 'Chamados recorrentes por categoria e unidade.', span: 12,
            spec: ({ list }) => { const rows = uniq(list, 'Categoria'); const cols = uniq(list, 'Unidade'); const at = (r, c) => list.filter((row) => row.Categoria === rows[r] && row.Unidade === cols[c]); return { name: 'Recorrentes', zero: true, f: n, rows, cols: cols.map((label) => ({ label: label.replace('Unidade ', ''), title: label })), values: rows.map((_, r) => cols.map((__, c) => at(r, c).filter((row) => row.Recorrente === 'Sim').length)), extra: (r, c) => [['Total', n(at(r, c).length)]] }; }
          }
        ]
      },
      { id: 'base', label: 'Base analítica', question: 'Os registros por trás dos números.', table: true }
    ],
    derive: (row) => ({ uso: row.TempoResolucaoHoras / row.MetaSLAHoras * 100 })
  };
})();
