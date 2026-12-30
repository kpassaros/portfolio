// Painel do case Atrasos Aéreos. Lê só os agregados da camada ouro (data.js) e roda sem rede.
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const AIRPORTS = { EWR: 'Newark (EWR)', JFK: 'Kennedy (JFK)', LGA: 'LaGuardia (LGA)' };

  // Os CSVs do kit usam aspas só quando o texto tem vírgula.
  const cells = (line) => [...line.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].slice(0, line.endsWith(',') ? undefined : -1).map((m) => m[2] ?? m[1]);
  function table(csv) {
    const [head, ...lines] = csv.split('\n');
    const names = cells(head);
    return lines.map((line) => { const values = cells(line); return Object.fromEntries(names.map((name, i) => [name, values[i] ?? ''])); });
  }
  const source = window.ATRASOS;
  const panel = table(source.painel);
  const companies = table(source.companhias);
  const domino = table(source.domino);
  const weather = table(source.tempo);
  const rules = table(source.regras);

  const number = (value, digits = 0) => Number(value).toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const percent = (value) => `${number(value, 1)}%`;
  const unnumbered = (text) => text.replace(/^\d\. /, '');
  const sum = (rows, field) => rows.reduce((total, row) => total + Number(row[field] || 0), 0);
  const shortName = (name) => name.replace(/ (Inc\.|Co\.|Corporation)$/, '').replace(/ (Air Lines|Airlines)$/, '');

  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }

  function withTip(node, text) {
    const show = () => {
      const tip = $('tip');
      tip.textContent = text;
      tip.hidden = false;
      const box = node.getBoundingClientRect();
      const left = Math.min(Math.max(8, box.left + box.width / 2 - tip.offsetWidth / 2), document.documentElement.clientWidth - tip.offsetWidth - 8);
      tip.style.left = `${left + scrollX}px`;
      tip.style.top = `${Math.max(4, box.top + scrollY - tip.offsetHeight - 6)}px`;
    };
    const hide = () => { $('tip').hidden = true; };
    node.tabIndex = 0;
    node.setAttribute('role', 'img');
    node.setAttribute('aria-label', text.replaceAll('\n', '. '));
    node.onmouseenter = node.onfocus = show;
    node.onmouseleave = node.onblur = hide;
    return node;
  }

  const bar = (value, max, context) => {
    const fill = el('i', { className: `fill${context ? ' context' : ''}` });
    fill.style.width = `${value / max * 100}%`;
    return fill;
  };
  const row = (name, plot, value, detail, tip) => withTip(el('div', { className: 'row' }, el('span', { textContent: name }), el('div', { className: 'plot' }, ...plot), el('b', {}, value, el('small', { textContent: detail }))), tip);

  function fillTable(head, rows) {
    $('thead').replaceChildren(el('tr', {}, ...head.map((name, i) => el('th', { scope: 'col', className: i ? 'num' : '', textContent: name }))));
    $('tbody').replaceChildren(...rows.map((values) => el('tr', {}, ...values.map((value, i) => el('td', { className: i ? 'num' : '', textContent: value })))));
  }

  const FILTERS = {
    companhia: { label: 'Companhia', name: (code) => companies.find((c) => c.companhia === code)?.nome ?? code },
    origem: { label: 'Aeroporto', name: (code) => AIRPORTS[code] },
    mes: { label: 'Mês', name: (month) => MONTHS[month - 1] }
  };
  const chosen = { companhia: '', origem: '', mes: '' };

  function drawHours() {
    const rows = panel.filter((r) => Object.entries(chosen).every(([field, value]) => !value || r[field] === value));
    const flights = sum(rows, 'voos');
    const cancelled = sum(rows, 'cancelados');
    const late = sum(rows, 'atrasados');
    const kpi = (label, value, hint) => el('article', { className: 'kpi' }, el('small', { textContent: label }), el('b', { textContent: value }), el('span', { textContent: hint }));
    $('kpis').replaceChildren(
      kpi('Voos programados', number(flights), 'no recorte'),
      kpi('Partiram atrasados', flights > cancelled ? percent(late / (flights - cancelled) * 100) : '–', 'das partidas realizadas'),
      kpi('Atrasos', number(late), '15 minutos ou mais'),
      kpi('Cancelados', flights ? percent(cancelled / flights * 100) : '–', `${number(cancelled)} voos`)
    );
    const hours = Array.from({ length: 19 }, (_, i) => i + 5).map((hour) => {
      const slice = rows.filter((r) => Number(r.hora) === hour);
      const departures = sum(slice, 'voos') - sum(slice, 'cancelados');
      return { hour, departures, late: sum(slice, 'atrasados'), rate: departures ? sum(slice, 'atrasados') / departures * 100 : null };
    });
    // Com poucas partidas a taxa oscila demais: a hora aparece vazia em vez de sugerir um padrão.
    const reliable = hours.map((h) => ({ ...h, shown: h.departures >= 30 }));
    const visible = reliable.filter((h) => h.shown);
    const max = Math.max(...visible.map((h) => h.rate), 1);
    const peak = visible.find((h) => h.rate === max);
    $('chart').replaceChildren(el('div', { className: 'hours' }, ...reliable.map((h) => {
      const column = el('i');
      column.style.height = h.shown ? `${h.rate / max * 78}%` : '0';
      const tip = h.shown ? `${h.hour}h: ${percent(h.rate)} atrasados\n${number(h.late)} de ${number(h.departures)} partidas` : `${h.hour}h: ${number(h.departures)} partidas, abaixo do mínimo de 30`;
      return withTip(el('div', { className: `hour${h === peak || h.hour === peak?.hour ? ' peak' : ''}` }, el('b', { textContent: h.shown ? number(h.rate, 0) + '%' : '' }), column, el('span', { textContent: `${h.hour}h` })), tip);
    })));
    if (visible.length > 1) {
      const first = visible[0];
      $('answer').textContent = `No recorte, ${percent(first.rate)} das partidas das ${first.hour}h saem atrasadas. O pico é às ${peak.hour}h, com ${percent(peak.rate)}.`;
    } else {
      $('answer').textContent = 'O recorte tem poucas partidas para comparar horários. Remova um filtro.';
    }
    fillTable(['Hora programada', 'Partidas', 'Atrasadas', '% atrasadas'], hours.map((h) => [`${h.hour}h`, number(h.departures), number(h.late), h.rate === null ? '–' : percent(h.rate)]));
  }

  function drawCompanies() {
    const rows = [...companies].sort((a, b) => b.indice - a.indice);
    const max = Math.max(...rows.flatMap((r) => [Number(r.pct_atrasados), Number(r.pct_esperado)]));
    $('chart').replaceChildren(el('div', { className: 'rows' }, ...rows.map((r) => {
      const tick = el('i', { className: 'tick' });
      tick.style.left = `${r.pct_esperado / max * 100}%`;
      return row(shortName(r.nome), [bar(r.pct_atrasados, max), tick], number(r.indice, 2), `${percent(r.pct_atrasados)} · ref. ${percent(r.pct_esperado)}`,
        `${r.nome}\n${percent(r.pct_atrasados)} de ${number(r.partidas)} partidas atrasadas\nAs outras, nas mesmas condições: ${percent(r.pct_esperado)}`);
    })));
    fillTable(['Companhia', 'Partidas', '% atrasadas', '% de referência', 'Índice', 'Posição bruta', 'Posição ajustada'],
      rows.map((r) => [r.nome, number(r.partidas), percent(r.pct_atrasados), percent(r.pct_esperado), number(r.indice, 2), `${r.posicao_bruta}ª`, `${r.posicao_ajustada}ª`]));
  }

  function drawDomino() {
    const max = Math.max(...domino.map((r) => Number(r.pct_anterior_atrasado)));
    $('chart').replaceChildren(el('div', { className: 'rows' }, ...domino.map((r) => row(unnumbered(r.faixa),
      [bar(r.pct_anterior_atrasado, max), bar(r.pct_anterior_no_horario, max, true)],
      percent(r.pct_anterior_atrasado), `contra ${percent(r.pct_anterior_no_horario)}`,
      `Partidas ${unnumbered(r.faixa)}\nAnterior atrasado: ${percent(r.pct_anterior_atrasado)} de ${number(r.partidas_anterior_atrasado)}\nAnterior no horário: ${percent(r.pct_anterior_no_horario)} de ${number(r.partidas_anterior_no_horario)}`))));
    fillTable(['Hora do voo', 'Anterior atrasado: partidas', '% atrasadas', 'Anterior no horário: partidas', '% atrasadas'],
      domino.map((r) => [unnumbered(r.faixa), number(r.partidas_anterior_atrasado), percent(r.pct_anterior_atrasado), number(r.partidas_anterior_no_horario), percent(r.pct_anterior_no_horario)]));
  }

  function drawWeather() {
    const rows = weather.filter((r) => r.condicao_tempo !== 'sem leitura');
    const max = Math.max(...rows.map((r) => Number(r.pct_atrasados)));
    const name = (r) => { const text = unnumbered(r.condicao_tempo); return text[0].toUpperCase() + text.slice(1); };
    $('chart').replaceChildren(el('div', { className: 'rows' }, ...rows.map((r) => row(name(r), [bar(r.pct_atrasados, max)], percent(r.pct_atrasados), `${percent(r.pct_dos_atrasos)} dos atrasos`,
      `${name(r)}\n${percent(r.pct_atrasados)} das partidas atrasadas\n${percent(r.pct_cancelados)} dos voos cancelados`))));
    fillTable(['Condição na hora programada', 'Voos', '% atrasadas', '% cancelados', '% de todos os atrasos'],
      weather.map((r) => [name(r), number(r.voos), percent(r.pct_atrasados), percent(r.pct_cancelados), percent(r.pct_dos_atrasos)]));
  }

  function drawRules() {
    const icon = { OK: '✓ Aprovada', AVISO: '! Aviso', REPROVADA: '✕ Reprovada' };
    $('chart').replaceChildren(el('div', { className: 'rows' }, ...rules.map((r) => el('div', { className: 'row rule' },
      el('span', { className: 'state', textContent: icon[r.situacao] }), el('span', { textContent: r.regra.replace(/^\w\d /, '').replace(/^./, (c) => c.toUpperCase()) }),
      el('b', {}, number(r.linhas_afetadas), el('small', { textContent: `de ${number(r.linhas_avaliadas)}` }))))));
    fillTable(['Regra', 'Severidade', 'Linhas afetadas', 'Linhas avaliadas', 'Situação'],
      rules.map((r) => [r.regra, r.severidade, number(r.linhas_afetadas), number(r.linhas_avaliadas), r.situacao]));
  }

  const swatch = (kind, text) => el('span', {}, el('i', { className: kind }), text);
  const VIEWS = [
    { id: 'hora', label: 'Horário', question: 'Que hora do dia atrasa menos?', chart: 'Partidas atrasadas por hora programada', note: 'Horas com menos de 30 partidas no recorte ficam sem barra.', filters: true, draw: drawHours },
    { id: 'companhias', label: 'Companhias', question: 'Quem atrasa mais do que a sua operação explica?', chart: 'Índice de atraso: observado ÷ referência',
      answer: 'United e Envoy têm a mesma taxa bruta, 21,8%. Comparadas com as outras companhias no mesmo aeroporto, mês e hora, a United fica 15% abaixo da referência e a Envoy, 3% acima.',
      legend: () => [swatch('', '% de partidas atrasadas'), swatch('tick', 'Referência: as outras companhias nas mesmas condições')], note: 'Companhias com pelo menos 1.000 partidas no ano. Índice 1,00 é igual à referência.', draw: drawCompanies },
    { id: 'domino', label: 'Efeito dominó', question: 'O atraso passa de um voo para o próximo?', chart: 'Partidas atrasadas, pela situação do voo anterior da mesma aeronave',
      answer: 'Quando o voo anterior da aeronave no dia saiu atrasado, mais de 60% dos seguintes também atrasam, em qualquer faixa de horário.',
      legend: () => [swatch('', 'Voo anterior atrasado'), swatch('context', 'Voo anterior no horário')], note: 'Só enxerga voos que saem de Nova York: a etapa de volta da aeronave não está na base.', draw: drawDomino },
    { id: 'tempo', label: 'Clima', question: 'O tempo ruim explica os atrasos?', chart: 'Partidas atrasadas pelo tempo na origem',
      answer: 'Com chuva, a taxa quase dobra. Mesmo assim, 79,5% dos atrasos do ano aconteceram sem chuva, vento forte ou baixa visibilidade na origem.', note: 'O clima é o do aeroporto de origem na hora programada. O tempo no destino e na rota não está na base.', draw: drawWeather },
    { id: 'regras', label: 'Qualidade', question: 'Dá para confiar na base?', chart: 'Dez regras rodam antes da camada ouro',
      answer: 'As seis regras bloqueantes passaram. Quatro avisos registram lacunas da fonte que o pipeline trata sem descartar voos.', note: 'Se uma regra bloqueante falhar, a camada ouro não é atualizada.', draw: drawRules }
  ];

  let view = VIEWS[0];
  function render() {
    document.querySelectorAll('#views button').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.view === view.id)));
    $('tip').hidden = true;
    $('question').textContent = view.question;
    $('answer').textContent = view.answer ?? '';
    $('filters').hidden = $('kpis').hidden = !view.filters;
    $('chart-title').textContent = view.chart;
    $('chart-note').textContent = view.note;
    $('legend').replaceChildren(...(view.legend?.() ?? []));
    $('sql').textContent = source.sql[view.id];
    view.draw();
    notify();
  }

  // Altura e tema são combinados com a página do case (src/components/LabDemo.astro).
  function notify() {
    if (parent !== window) parent.postMessage({ type: 'portfolio-lab-ready', height: Math.ceil(document.body.getBoundingClientRect().height) }, '*');
  }
  addEventListener('message', (event) => {
    if (event.source !== parent || event.data?.type !== 'portfolio-lab-theme') return;
    document.documentElement.dataset.theme = event.data.theme === 'light' ? 'light' : 'dark';
    notify();
  });
  addEventListener('resize', notify);
  document.querySelectorAll('details').forEach((node) => node.addEventListener('toggle', notify));

  $('views').append(...VIEWS.map((item) => {
    const button = el('button', { type: 'button', textContent: item.label, onclick: () => { view = item; render(); } });
    button.dataset.view = item.id;
    return button;
  }));
  $('filters').append(...Object.entries(FILTERS).map(([field, filter]) => {
    const options = [...new Set(panel.map((r) => r[field]))].sort((a, b) => field === 'mes' ? a - b : filter.name(a).localeCompare(filter.name(b), 'pt-BR'));
    const select = el('select', { onchange: (event) => { chosen[field] = event.target.value; render(); } }, el('option', { value: '', textContent: field === 'companhia' ? 'Todas' : 'Todos' }), ...options.map((value) => el('option', { value, textContent: filter.name(value) })));
    return el('label', {}, filter.label, select);
  }), el('button', { type: 'button', textContent: 'Limpar filtros', onclick: () => { Object.keys(chosen).forEach((field) => { chosen[field] = ''; }); document.querySelectorAll('#filters select').forEach((select) => { select.value = ''; }); render(); } }));
  render();
})();
