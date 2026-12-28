// Motor comum das demonstrações de BI. Cada demo define window.DEMO (configuração)
// e carrega data.js (window.DEMO_CSV). Nada é buscado na rede: o iframe roda isolado.
(() => {
  'use strict';
  const cfg = window.DEMO;
  const $ = (id) => document.getElementById(id);
  const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  const [header, ...lines] = window.DEMO_CSV.trim().split('\n').map((line) => line.split(','));
  const rows = lines.map((cells) => Object.fromEntries(header.map((name, i) => [name, cells[i] ?? ''])));

  const label = (field) => cfg.columns[field] ?? field;
  const matches = (row, where) => !where || Object.entries(where).every(([field, value]) => row[field] === value);
  const sum = (list, field) => list.reduce((total, row) => total + Number(row[field]), 0);

  // Métricas: count, sum, avg, share (% de linhas que atendem a `of`) e ratio (% entre duas somas).
  function measure(list, metric) {
    const base = list.filter((row) => matches(row, metric.where));
    if (metric.agg === 'count') return base.length;
    if (!base.length) return null;
    if (metric.agg === 'sum') return sum(base, metric.field) / (metric.scale ?? 1);
    if (metric.agg === 'avg') return sum(base, metric.field) / base.length;
    if (metric.agg === 'share') return base.filter((row) => matches(row, metric.of)).length / base.length * 100;
    if (metric.agg === 'ratio') return sum(base, metric.field) / sum(base, metric.over) * 100;
    throw new Error(`Métrica desconhecida: ${metric.agg}`);
  }
  const format = (value, metric) => value === null ? '–'
    : value.toLocaleString('pt-BR', { minimumFractionDigits: metric.digits ?? 0, maximumFractionDigits: metric.digits ?? 0 }) + (metric.unit ?? '');

  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }

  let view = cfg.views[0];

  function selection() {
    return rows.filter((row) => matches(row, view.where)
      && cfg.filters.every((field) => !$(`f-${field}`).value || row[field] === $(`f-${field}`).value));
  }

  function drawBars(target, list, chart) {
    const groups = [...new Set(list.map((row) => row[chart.by]))]
      .map((name) => [name, measure(list.filter((row) => row[chart.by] === name), chart.metric)])
      .filter(([, value]) => value !== null)
      .sort((a, b) => b[1] - a[1]);
    const max = Math.max(...groups.map(([, value]) => value), 0) || 1;
    $(`${target}-title`).textContent = chart.title;
    $(target).replaceChildren(...groups.map(([name, value]) => {
      const fill = el('i', { className: 'fill' });
      fill.style.width = `${value / max * 100}%`;
      const bar = el('button', { type: 'button', className: 'bar' }, el('span', { textContent: name }), el('i', { className: 'track' }, fill), el('b', { textContent: format(value, chart.metric) }));
      const filter = $(`f-${chart.by}`);
      bar.setAttribute('aria-label', `${name}: ${format(value, chart.metric)}. Filtrar por ${label(chart.by)}.`);
      bar.onclick = () => { filter.value = filter.value === name ? '' : name; render(); };
      return bar;
    }));
  }

  function drawMonths(list) {
    const metric = view.charts[0].metric;
    const months = [...new Set(rows.map((row) => row[cfg.date].slice(0, 7)))].sort();
    const values = months.map((month) => measure(list.filter((row) => row[cfg.date].startsWith(month)), metric));
    const max = Math.max(...values.map((value) => value ?? 0)) || 1;
    $('months-title').textContent = `${view.monthly} por mês`;
    $('months').replaceChildren(...months.map((month, i) => {
      const column = el('i');
      column.style.height = `${(values[i] ?? 0) / max * 130}px`;
      return el('div', { className: 'month' }, el('b', { textContent: format(values[i], metric) }), column, el('span', { textContent: MONTHS[Number(month.slice(5)) - 1] }));
    }));
  }

  function drawTable(list) {
    const fields = Object.keys(cfg.columns);
    const numeric = (field) => list.every((row) => row[field] !== '' && !Number.isNaN(Number(row[field])));
    const right = new Set(fields.filter(numeric));
    const cell = (field, value) => right.has(field) ? Number(value).toLocaleString('pt-BR')
      : field === cfg.date ? value.split('-').reverse().join('/') : value;
    $('thead').replaceChildren(el('tr', {}, ...fields.map((field) => el('th', { scope: 'col', className: right.has(field) ? 'num' : '', textContent: label(field) }))));
    $('tbody').replaceChildren(...list.map((row) => el('tr', {}, ...fields.map((field) => el('td', { className: right.has(field) ? 'num' : '', textContent: cell(field, row[field]) })))));
  }

  function render() {
    const list = selection();
    const base = Boolean(view.table);
    document.querySelectorAll('#views button').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.view === view.id)));
    $('question').textContent = view.question;
    $('kpis').replaceChildren(...cfg.kpis.map((kpi) => el('article', { className: 'kpi' }, el('small', { textContent: kpi.label }), el('b', { textContent: format(measure(list, kpi), kpi) }), el('span', { textContent: kpi.hint }))));
    $('empty').hidden = list.length > 0;
    $('charts').hidden = base || !list.length;
    $('table').hidden = !base || !list.length;
    $('count').textContent = `${list.length} de ${rows.length} registros no recorte`;
    if (base) drawTable(list);
    else if (list.length) {
      view.charts.forEach((chart, i) => drawBars(`chart${i + 1}`, list, chart));
      drawMonths(list);
    }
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

  $('eyebrow').textContent = cfg.eyebrow;
  $('title').textContent = cfg.title;
  document.title = `${cfg.title} — demonstração`;
  $('views').append(...cfg.views.map((item) => {
    const button = el('button', { type: 'button', textContent: item.label });
    button.dataset.view = item.id;
    button.onclick = () => { view = item; render(); };
    return button;
  }));
  $('filters').append(...cfg.filters.map((field) => {
    const select = el('select', { id: `f-${field}`, onchange: render }, el('option', { value: '', textContent: 'Todos' }),
      ...[...new Set(rows.map((row) => row[field]))].sort().map((value) => el('option', { value, textContent: value })));
    return el('label', {}, label(field), select);
  }), el('button', { type: 'button', textContent: 'Limpar filtros', onclick: () => { cfg.filters.forEach((field) => { $(`f-${field}`).value = ''; }); render(); } }));
  render();
})();
