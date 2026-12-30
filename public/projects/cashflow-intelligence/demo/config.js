(() => {
  const { n, pct, money, sum, uniq, months } = window.BI;
  const IN = 'Entrada';
  const OUT = 'Saída';
  const ONTIME = 'Pago no prazo';
  const LATE = 'Pago em atraso';
  const DUE = 'Vencido';
  const only = (list, tipo) => list.filter((row) => row.tipo === tipo);
  const paid = (list) => list.filter((row) => row.status !== DUE);
  const real = (list) => sum(list, 'valor_realizado');
  const plan = (list) => sum(list, 'valor_previsto');
  const net = (list) => real(only(list, IN)) - real(only(list, OUT));
  const lateShare = (list) => { const base = paid(list); return base.length ? base.filter((row) => row.status === LATE).length / base.length * 100 : null; };
  const perMonth = (list, keys, f) => keys.map((key) => f(list.filter((row) => row.mes === key)));
  const signed = (v) => `${v > 0 ? '+' : ''}${money(v)}`;
  const short = (v) => money(v).replace('R$ ', '').replace(/,0+(?= )/, '');
  const versus = (v) => `${money(Math.abs(v))} ${v < 0 ? 'abaixo' : 'acima'}`;
  const ranked = (list, field, f) => uniq(list, field).map((name) => ({ name, value: f(list.filter((row) => row[field] === name)) })).sort((a, b) => b.value - a.value);

  const flow = (h) => ({
    type: 'columns', title: 'Entradas, saídas e saldo por mês', span: 12, h, unit: 'Mês',
    note: 'Valores realizados. A linha mostra o saldo do mês.',
    spec: ({ list, months: keys }) => ({
      mode: 'mirror', cats: months(keys), f: money, axis: (v) => short(Math.abs(v)),
      series: [{ name: 'Entradas', color: 'a', values: perMonth(only(list, IN), keys, real) }, { name: 'Saídas', color: 'b', values: perMonth(only(list, OUT), keys, real) }],
      over: { name: 'Saldo do mês', values: perMonth(list, keys, net) }
    })
  });

  // Contas a receber e a pagar respondem às mesmas perguntas, cada uma para um tipo de movimento.
  const account = (tipo, id, label, question, verb) => ({
    id, label, question, where: (row) => row.tipo === tipo,
    answer: ({ list }) => {
      const due = list.filter((row) => row.status === DUE);
      const top = ranked(list, 'categoria', lateShare)[0];
      return `${pct(lateShare(list) ?? 0, 1)} dos ${verb} aconteceram depois do vencimento e ${money(plan(due))} seguem vencidos, em ${n(due.length)} lançamentos. ${top.name} tem o maior atraso: ${pct(top.value ?? 0, 1)}.`;
    },
    kpis: [
      { label: 'Previsto', hint: 'todos os lançamentos', value: plan, f: money },
      { label: 'Realizado', hint: 'já liquidado', value: real, f: money },
      { label: 'Vencido', hint: 'sem pagamento', value: (list) => plan(list.filter((row) => row.status === DUE)), f: money },
      { label: 'Pagos em atraso', hint: 'dos liquidados', value: lateShare, f: (v) => pct(v, 1) },
      { label: 'Atraso médio', hint: 'dos pagos em atraso', value: (list) => { const late = list.filter((row) => row.status === LATE); return late.length ? sum(late, 'dias') / late.length : null; }, f: (v) => `${n(v, 1)} dias` }
    ],
    charts: [
      {
        type: 'columns', title: 'Situação dos lançamentos por mês', note: 'Valor previsto, por mês de competência.', span: 12, h: 280, unit: 'Mês',
        spec: ({ list, months: keys }) => ({ cats: months(keys), f: money, axis: short, series: [[ONTIME, 'a'], [LATE, 'warn'], [DUE, 'bad']].map(([name, color]) => ({ name, color, values: perMonth(list.filter((row) => row.status === name), keys, plan) })) })
      },
      {
        type: 'bars', title: 'Atraso por categoria', note: 'Pagos em atraso sobre os liquidados. Clique para filtrar.', span: 6, dim: 'categoria', unit: 'Categoria',
        spec: ({ list, dim }) => ({
          name: 'Pagos em atraso', f: (v) => pct(v, 1), refs: [{ value: lateShare(list) ?? 0, label: `média ${pct(lateShare(list) ?? 0, 1)}` }],
          rows: ranked(list, 'categoria', lateShare).map(({ name, value }) => ({ label: name, value: value ?? 0, filter: ['categoria', name], dim: dim(name) }))
        })
      },
      {
        type: 'columns', title: 'Quantos dias de atraso', note: 'Lançamentos pagos depois do vencimento.', span: 6, h: 220, unit: 'Dias de atraso',
        spec: ({ list }) => {
          const bins = [[1, 5], [6, 10], [11, 15], [16, 20], [21, Infinity]].filter(([a]) => a < 21 || list.some((row) => row.status === LATE && row.dias >= a));
          const late = list.filter((row) => row.status === LATE);
          return { cats: bins.map(([a, b]) => ({ label: b === Infinity ? `${a}+` : `${a}–${b}`, title: b === Infinity ? `${a} dias ou mais` : `${a} a ${b} dias` })), f: (v) => n(v), labels: true, wide: true, series: [{ name: 'Lançamentos', color: 'warn', values: bins.map(([a, b]) => late.filter((row) => row.dias >= a && row.dias <= b).length) }] };
        }
      }
    ]
  });

  // Contagens de kits/cashflow-intelligence/datastudio-kit/base_bruta.csv. scripts/audit.mjs confere.
  const RAW = { linhas: 1624, movimentos: 1600, previsto: 149, categoria: 126, vencimento: 97, pagamento: 75, tipo: 72, centro: 53 };

  window.DEMO = {
    title: 'CashFlow Intelligence',
    eyebrow: 'Entradas · saídas · qualidade',
    notice: 'Representação em HTML feita com a base 100% fictícia do projeto. O painel original fica no DataStudio.',
    date: 'data_competencia',
    columns: { id_movimento: 'Movimento', data_competencia: 'Competência', data_vencimento: 'Vencimento', data_pagamento: 'Pagamento', tipo: 'Tipo', categoria: 'Categoria', centro_custo: 'Centro de custo', forma_pagamento: 'Forma', status: 'Status', valor_previsto: 'Previsto (R$)', valor_realizado: 'Realizado (R$)' },
    labels: { ano: 'Ano', forma_pagamento: 'Forma de pagamento' },
    filters: ['ano', 'categoria', 'centro_custo', 'forma_pagamento'],
    derive: (row) => ({ ano: row.data_competencia.slice(0, 4), dias: row.data_pagamento ? Math.round((Date.parse(row.data_pagamento) - Date.parse(row.data_vencimento)) / 864e5) : 0 }),
    kpis: [
      { label: 'Entradas', hint: 'realizadas', value: (list) => real(only(list, IN)), f: money },
      { label: 'Saídas', hint: 'realizadas', value: (list) => real(only(list, OUT)), f: money },
      { label: 'Saldo', hint: 'entradas − saídas', value: net, f: money },
      { label: 'Valor vencido', hint: 'previsto e não pago', value: (list) => plan(list.filter((row) => row.status === DUE)), f: money },
      { label: 'Pagos em atraso', hint: 'dos liquidados', value: lateShare, f: (v) => pct(v, 1) }
    ],
    views: [
      {
        id: 'executiva', label: 'Visão executiva', question: 'Quanto entra, quanto sai e onde o caixa aperta?',
        answer: ({ list, months: keys }) => {
          const nets = perMonth(list, keys, net);
          const worst = nets.indexOf(Math.min(...nets));
          return `Saiu mais do que entrou em ${nets.filter((v) => v < 0).length} dos ${keys.length} meses. O mês mais apertado foi ${months(keys)[worst].title}, com saldo de ${money(nets[worst])}.`;
        },
        charts: [flow(320), {
          type: 'waterfall', title: 'Do que entra ao que sobra', note: 'Cada categoria soma ou consome caixa até chegar ao saldo. Clique para filtrar.', span: 12, dim: 'categoria', unit: 'Categoria',
          spec: ({ list, dim }) => {
            const step = (tipo, sign) => ranked(only(list, tipo), 'categoria', real).map(({ name, value }) => ({ label: name, value: value * sign, filter: ['categoria', name], dim: dim(name) }));
            return { f: money, legend: [{ name: 'Entradas', color: 'a' }, { name: 'Saídas', color: 'b' }, { name: 'Saldo', color: 'ink' }], steps: [...step(IN, 1), ...step(OUT, -1), { label: 'Saldo', value: net(list), total: true }] };
          }
        }]
      },
      {
        id: 'fluxo', label: 'Fluxo de caixa', question: 'Quando o caixa ficou no limite?',
        answer: ({ list, months: keys }) => {
          let total = 0;
          const run = perMonth(list, keys, net).map((v) => (total += v));
          const low = run.indexOf(Math.min(...run));
          return `O acumulado chegou ao ponto mais baixo em ${months(keys)[low].title}, com ${money(run[low])}, e terminou o período em ${money(run.at(-1))}.`;
        },
        charts: [
          {
            type: 'lines', title: 'Saldo acumulado', note: 'Soma dos saldos mensais desde o início do recorte, partindo de zero.', span: 12, h: 290, unit: 'Mês',
            spec: ({ list, months: keys }) => {
              const nets = perMonth(list, keys, net);
              let total = 0;
              const values = nets.map((v) => (total += v));
              return { name: 'Acumulado', cats: months(keys), values, zero: true, f: money, axis: short, marks: [values.indexOf(Math.min(...values)), values.length - 1], extra: (i) => [['Saldo do mês', signed(nets[i]), nets[i] < 0 ? 'b' : 'a']] };
            }
          },
          {
            type: 'heat', title: 'Saldo por centro de custo e mês', note: 'Em R$ mil. Azul é sobra, laranja é falta.', span: 12,
            spec: ({ list, months: keys }) => {
              const names = uniq(list, 'centro_custo');
              return { name: 'Saldo', rows: names, cols: months(keys), f: money, cell: (v) => n(v / 1000).replace('-', '−'), values: names.map((name) => perMonth(list.filter((row) => row.centro_custo === name), keys, net)) };
            }
          }
        ]
      },
      account(IN, 'receber', 'Contas a receber', 'O que entra chega no prazo?', 'recebimentos'),
      account(OUT, 'pagar', 'Contas a pagar', 'O que sai é pago no prazo?', 'pagamentos'),
      {
        id: 'previsto', label: 'Previsto × realizado', question: 'O realizado ficou perto do previsto?', where: (row) => row.status !== DUE,
        answer: ({ list }) => {
          const parts = [[IN, 'as entradas ficaram'], [OUT, 'as saídas ficaram']].map(([tipo, text]) => [only(list, tipo), text]).filter(([part]) => part.length);
          return `Entre os lançamentos liquidados, ${parts.map(([part, text]) => `${text} ${versus(real(part) - plan(part))} do previsto`).join(' e ')}.`;
        },
        kpis: [
          { label: 'Entradas previstas', hint: 'liquidadas', value: (list) => plan(only(list, IN)), f: money },
          { label: 'Entradas realizadas', hint: 'liquidadas', value: (list) => real(only(list, IN)), f: money },
          { label: 'Saídas previstas', hint: 'liquidadas', value: (list) => plan(only(list, OUT)), f: money },
          { label: 'Saídas realizadas', hint: 'liquidadas', value: (list) => real(only(list, OUT)), f: money },
          { label: 'Efeito no saldo', hint: 'realizado − previsto', value: (list) => net(list) - (plan(only(list, IN)) - plan(only(list, OUT))), f: signed }
        ],
        charts: [
          {
            type: 'columns', title: 'Efeito da diferença no saldo, por mês', note: 'Saldo realizado menos saldo previsto. Acima de zero, sobrou mais do que o planejado.', span: 12, h: 270, unit: 'Mês',
            spec: ({ list, months: keys }) => ({ mode: 'diverge', cats: months(keys), f: signed, axis: short, legend: [{ name: 'Melhor que o previsto', color: 'a' }, { name: 'Pior que o previsto', color: 'b' }], series: [{ name: 'Diferença', values: perMonth(list, keys, (part) => net(part) - (plan(only(part, IN)) - plan(only(part, OUT)))) }] })
          },
          ...[[IN, 'Entradas'], [OUT, 'Saídas']].map(([tipo, name]) => ({
            type: 'bars', title: `${name}: diferença por categoria`, note: 'Realizado menos previsto, só lançamentos liquidados. Clique para filtrar.', span: 6, dim: 'categoria', unit: 'Categoria',
            spec: ({ list, dim }) => ({ name: 'Diferença', f: signed, flip: tipo === OUT, rows: ranked(only(list, tipo), 'categoria', (part) => real(part) - plan(part)).map((item) => ({ label: item.name, value: item.value, filter: ['categoria', item.name], dim: dim(item.name), extra: [['Previsto', money(plan(only(list, tipo).filter((row) => row.categoria === item.name)))]] })) })
          }))
        ]
      },
      {
        id: 'qualidade', label: 'Qualidade dos dados', question: 'O que foi corrigido antes de qualquer gráfico?',
        fixed: 'Contagens sobre a base bruta inteira, sem filtros.',
        answer: () => `Das ${n(RAW.linhas)} linhas brutas, ${RAW.linhas - RAW.movimentos} eram repetidas. O tratamento chegou a ${n(RAW.movimentos)} movimentos únicos, com uma grafia por categoria e um formato por campo.`,
        kpis: [
          { label: 'Linhas brutas', hint: 'na chegada', value: () => RAW.linhas, f: n, still: true },
          { label: 'Duplicadas', hint: 'removidas', value: () => RAW.linhas - RAW.movimentos, f: n, still: true },
          { label: 'Movimentos', hint: 'únicos', value: () => RAW.movimentos, f: n, still: true },
          { label: 'Categorias', hint: 'eram 22 grafias', value: () => 11, f: n, still: true },
          { label: 'Centro de custo', hint: 'linhas vazias', value: () => RAW.centro, f: n, still: true }
        ],
        charts: [
          {
            type: 'bars', title: 'Campos fora do padrão na base bruta', note: 'Linhas que chegaram com cada problema.', span: 7, unit: 'Problema',
            spec: () => ({ name: 'Linhas', f: n, rows: [['Valor com “R$”', RAW.previsto], ['Categoria irregular', RAW.categoria], ['Vencimento dd/mm', RAW.vencimento], ['Pagamento dd/mm', RAW.pagamento], ['Tipo em maiúsculas', RAW.tipo], ['Centro de custo vazio', RAW.centro], ['Linha duplicada', RAW.linhas - RAW.movimentos]].map(([label, value]) => ({ label, value, extra: [['Das linhas brutas', pct(value / RAW.linhas * 100, 1)]] })) })
          },
          {
            type: 'bars', title: 'Grafias por campo', note: 'Quantas formas de escrever a mesma coisa.', span: 5, unit: 'Campo',
            spec: () => ({ name: 'Base bruta', targetName: 'Base tratada', f: n, legend: [{ name: 'Base bruta', color: 'a' }], rows: [{ label: 'Categoria', value: 22, target: 11, text: '22 → 11' }, { label: 'Tipo', value: 4, target: 2, text: '4 → 2' }] })
          }
        ]
      },
      { id: 'base', label: 'Base analítica', question: 'Os registros por trás dos números.', table: true }
    ]
  };
})();
