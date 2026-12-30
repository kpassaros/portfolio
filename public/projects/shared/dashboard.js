// Motor comum das demonstrações de BI. Cada demo define window.DEMO (configuração)
// e carrega data.js (window.DEMO_CSV). Nada é buscado na rede: o iframe roda isolado.
(() => {
  'use strict';
  const BI = window.BI;
  const cfg = window.DEMO;
  const $ = (id) => document.getElementById(id);

  const [header, ...lines] = window.DEMO_CSV.trim().split('\n').map((line) => line.split(','));
  const rows = lines.map((cells) => {
    const row = Object.fromEntries(header.map((name, i) => [name, cells[i] ?? '']));
    row.mes = row[cfg.date].slice(0, 7);
    return Object.assign(row, cfg.derive?.(row));
  });
  const allMonths = BI.uniq(rows, 'mes');
  const label = (field) => cfg.labels?.[field] ?? cfg.columns[field] ?? field;

  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }

  let view = cfg.views[0];
  const picked = Object.fromEntries(cfg.filters.map((field) => [field, '']));
  // `except`: o gráfico da própria dimensão ignora o filtro dela e só esmaece os demais itens.
  const selection = (except) => rows.filter((row) => (!view.where || view.where(row))
    && cfg.filters.every((field) => field === except || !picked[field] || row[field] === picked[field]));
  const toggle = ([field, value]) => { picked[field] = picked[field] === value ? '' : value; render(); };

  const tip = el('div', { id: 'tip', hidden: true });
  document.body.append(tip);
  function showTip(hit, box) {
    tip.replaceChildren(el('strong', { textContent: hit.title }), ...hit.rows.map(([name, value, color]) => {
      const key = el('i');
      if (color) key.style.background = BI.paint(color);
      return el('div', {}, ...(color ? [key] : []), el('span', { textContent: name }), el('b', { textContent: value }));
    }));
    if (hit.filter) tip.append(el('small', { textContent: picked[hit.filter[0]] === hit.filter[1] ? 'Clique para tirar o filtro' : 'Clique para filtrar' }));
    tip.hidden = false;
    const x = box.left + scrollX + hit.x + hit.w / 2;
    const y = box.top + scrollY + hit.y;
    const wide = x + 16 + hit.w / 2 + tip.offsetWidth < innerWidth;
    tip.style.left = `${hit.w > box.width / 2 ? Math.max(8, box.left + box.width - tip.offsetWidth) : Math.max(8, wide ? x + hit.w / 2 + 10 : x - hit.w / 2 - tip.offsetWidth - 10)}px`;
    tip.style.top = `${hit.w > box.width / 2 ? (y - tip.offsetHeight - 4 > scrollY ? y - tip.offsetHeight - 4 : y + hit.h + 4) : Math.max(8, y)}px`;
  }

  function plot(panel) {
    const { chart, spec, host } = panel;
    const w = Math.floor(host.clientWidth);
    const flex = BI.flexible.has(chart.type);
    const h = flex ? Math.max(chart.h ?? 260, Math.floor(host.clientHeight)) : 0;
    const drawn = BI.draw[chart.type](spec, w, h);
    const focus = BI.s('g');
    const svg = BI.s('svg', { viewBox: `0 0 ${w} ${drawn.h}`, height: drawn.h, tabindex: 0, role: 'img', 'aria-label': `${chart.title}. Use as setas para percorrer os valores${drawn.hits.some((hit) => hit.filter) ? ' e Enter para filtrar' : ''}.` }, drawn.node, focus);
    let current = -1;
    const clear = () => { current = -1; focus.replaceChildren(); tip.hidden = true; svg.classList.remove('clickable'); };
    const select = (i) => {
      if (i === current) return;
      const hit = drawn.hits[i];
      current = i;
      focus.replaceChildren(...(hit.near ? [BI.s('circle', { cx: hit.x + 12, cy: hit.y + 12, r: 8, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2 })]
        : hit.cross ? [BI.s('line', { x1: hit.x + hit.w / 2, x2: hit.x + hit.w / 2, y1: hit.y, y2: hit.y + hit.h, class: 'cross' }),
          ...(hit.dot ? [BI.s('circle', { cx: hit.dot[0], cy: hit.dot[1], r: 5, fill: 'var(--c1)', stroke: 'var(--panel)', 'stroke-width': 2 })] : [])]
          : [BI.s('rect', { x: hit.x, y: hit.y, width: hit.w, height: hit.h, rx: 4, class: 'focus' })]));
      svg.classList.toggle('clickable', Boolean(hit.filter));
      showTip(hit, svg.getBoundingClientRect());
    };
    const find = (event) => {
      const box = svg.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      if (!drawn.hits[0]?.near) return drawn.hits.findIndex((hit) => x >= hit.x && x < hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h);
      let best = -1;
      let reach = 24;
      drawn.hits.forEach((hit, i) => { const d = Math.hypot(hit.x + 12 - x, hit.y + 12 - y); if (d < reach) { reach = d; best = i; } });
      return best;
    };
    svg.onpointermove = (event) => { const i = find(event); if (i < 0) clear(); else select(i); };
    svg.onpointerleave = clear;
    svg.onblur = clear;
    svg.onclick = (event) => { const hit = drawn.hits[find(event)]; if (hit?.filter) { clear(); toggle(hit.filter); } };
    svg.onkeydown = (event) => {
      const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (move) { event.preventDefault(); select((current + move + drawn.hits.length) % drawn.hits.length); live.textContent = `${drawn.hits[current].title}: ${drawn.hits[current].rows.map(([name, value]) => `${name} ${value}`).join(', ')}`; }
      else if (event.key === 'Escape') clear();
      else if (event.key === 'Enter' && drawn.hits[current]?.filter) {
        const index = panels.indexOf(panel);
        toggle(drawn.hits[current].filter);
        panels[index]?.host.querySelector('svg')?.focus();
      }
    };
    panel.hits = drawn.hits;
    host.replaceChildren(svg);
  }
  const live = el('p', { className: 'sr' });
  live.setAttribute('role', 'status');
  live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
  document.body.append(live);

  function tableOf(panel) {
    const names = [...new Set(panel.hits.flatMap((hit) => hit.rows.map(([name]) => name)))];
    const wrap = el('div', { className: 'table-wrap', tabIndex: 0 }, el('table', {},
      el('thead', {}, el('tr', {}, el('th', { scope: 'col', textContent: panel.chart.unit ?? 'Item' }), ...names.map((name) => el('th', { scope: 'col', className: 'num', textContent: name })))),
      el('tbody', {}, ...panel.hits.map((hit) => el('tr', {}, el('th', { scope: 'row', textContent: hit.title }), ...names.map((name) => el('td', { className: 'num', textContent: hit.rows.find((row) => row[0] === name)?.[1] ?? '' })))))));
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', `${panel.chart.title}, em tabela`);
    return wrap;
  }

  function legend(chart, spec) {
    const items = [...(spec.targetName && !spec.legend ? [[spec.name, 'a', '']] : []), ...(spec.series?.length > 1 || spec.legend ? (spec.legend ?? spec.series).map((item) => [item.name, item.color, item.shape ?? (chart.type === 'scatter' ? 'dot' : '')]) : []),
      ...(spec.over ? [[spec.over.name, 'ink', 'line']] : []),
      ...(spec.target || spec.targetName ? [[spec.target?.name ?? spec.targetName, 'ink', 'tick']] : [])];
    return items.length ? [el('ul', { className: 'legend' }, ...items.map(([name, color, shape]) => { const key = el('i', { className: shape }); key.style.background = BI.paint(color); return el('li', {}, key, name); }))] : [];
  }

  let panels = [];
  let drawnAt = 0;
  function drawCharts() {
    drawnAt = innerWidth;
    tip.hidden = true;
    panels.forEach((panel) => panel.host.replaceChildren());
    // Primeiro os de altura fixa; os flexíveis ocupam a altura que sobrar na linha.
    panels.filter((panel) => !BI.flexible.has(panel.chart.type)).forEach(plot);
    const flex = panels.filter((panel) => BI.flexible.has(panel.chart.type));
    flex.forEach((panel) => { panel.host.style.minHeight = `${panel.chart.h ?? 260}px`; });
    flex.forEach(plot);
    flex.forEach((panel) => { panel.host.style.minHeight = ''; });
    // Barras mais curtas que o vizinho ganham respiro até preencher o painel.
    for (const panel of panels.filter((item) => item.chart.type === 'bars')) {
      const natural = panel.spec.step ?? 34;
      const fill = Math.min(76, Math.floor((panel.host.clientHeight - 24) / panel.spec.rows.length));
      if (fill > natural + 2) { panel.spec.fill = fill; panel.host.replaceChildren(); plot(panel); }
    }
    notify();
  }

  function render() {
    const list = selection();
    const base = Boolean(view.table);
    const context = (dim) => ({ list: selection(dim), months: allMonths.filter((month) => !picked.ano || month.startsWith(picked.ano)), dim: (value) => Boolean(dim && picked[dim] && picked[dim] !== value) });
    document.querySelectorAll('#views button').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.view === view.id)));
    cfg.filters.forEach((field) => { $(`f-${field}`).value = picked[field]; });
    $('filters').hidden = Boolean(view.fixed);
    $('question').textContent = view.question;
    $('answer').textContent = list.length && view.answer ? view.answer(context()) : '';
    $('answer').hidden = !$('answer').textContent;
    $('count').textContent = view.fixed ?? `${BI.n(list.length)} de ${BI.n(view.where ? rows.filter(view.where).length : rows.length)} registros no recorte`;
    const { months } = context();
    $('kpis').hidden = !list.length;
    $('kpis').replaceChildren(...(list.length ? (view.kpis ?? cfg.kpis) : []).map((kpi) => {
      const value = kpi.value(list);
      return el('article', { className: 'kpi' }, el('small', { textContent: kpi.label }), el('b', { textContent: value === null ? '–' : kpi.f(value) }), el('span', { textContent: kpi.hint }),
        ...(kpi.still ? [] : [BI.spark(months.map((month) => { const part = list.filter((row) => row.mes === month); return part.length ? kpi.value(part) : null; }))]));
    }));
    $('empty').hidden = list.length > 0;
    $('charts').hidden = base || !list.length;
    $('table').hidden = !base || !list.length;
    if (base) drawTable(list);
    panels = base || !list.length ? [] : view.charts.map((chart) => {
      const spec = chart.spec(context(chart.dim));
      const host = el('div', { className: 'plot' });
      const panel = { chart, spec, host };
      const button = el('button', { type: 'button', className: 'as-table', textContent: 'Tabela' });
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-label', `Ver em tabela: ${chart.title}`);
      button.onclick = () => {
        const on = button.getAttribute('aria-pressed') !== 'true';
        button.setAttribute('aria-pressed', String(on));
        if (on) host.replaceChildren(tableOf(panel)); else { host.replaceChildren(); plot(panel); }
        notify();
      };
      panel.node = el('section', { className: 'panel' }, el('div', { className: 'head' }, el('div', {}, el('h3', { textContent: chart.title }), el('p', { className: 'note', textContent: spec.note ?? chart.note ?? '' })), button), ...legend(chart, spec), host);
      panel.node.style.gridColumn = `span ${chart.span ?? 6}`;
      return panel;
    });
    $('charts').replaceChildren(...panels.map((panel) => panel.node));
    drawCharts();
  }

  function drawTable(list) {
    const fields = Object.keys(cfg.columns);
    const right = new Set(fields.filter((field) => list.every((row) => row[field] !== '' && !Number.isNaN(Number(row[field])))));
    const cell = (field, value) => right.has(field) ? Number(value).toLocaleString('pt-BR')
      : /^\d{4}-\d\d-\d\d$/.test(value) ? value.split('-').reverse().join('/') : value || '–';
    $('thead').replaceChildren(el('tr', {}, ...fields.map((field) => el('th', { scope: 'col', className: right.has(field) ? 'num' : '', textContent: label(field) }))));
    $('tbody').replaceChildren(...list.map((row) => el('tr', {}, ...fields.map((field) => el('td', { className: right.has(field) ? 'num' : '', textContent: cell(field, row[field]) })))));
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
  addEventListener('resize', () => { if (innerWidth !== drawnAt) render(); else notify(); });

  $('eyebrow').textContent = cfg.eyebrow;
  $('title').textContent = cfg.title;
  if (cfg.notice) $('notice').textContent = cfg.notice;
  document.title = `${cfg.title} — demonstração`;
  $('views').append(...cfg.views.map((item) => {
    const button = el('button', { type: 'button', textContent: item.label });
    button.dataset.view = item.id;
    button.onclick = () => { view = item; render(); };
    return button;
  }));
  $('filters').append(...cfg.filters.map((field) => {
    const select = el('select', { id: `f-${field}`, onchange: (event) => { picked[field] = event.target.value; render(); } }, el('option', { value: '', textContent: 'Todos' }),
      ...BI.uniq(rows, field).map((value) => el('option', { value, textContent: value })));
    return el('label', {}, label(field), select);
  }), el('button', { type: 'button', textContent: 'Limpar filtros', onclick: () => { cfg.filters.forEach((field) => { picked[field] = ''; }); render(); } }));
  render();
})();
