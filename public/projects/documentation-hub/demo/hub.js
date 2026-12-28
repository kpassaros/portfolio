// Interface do catálogo. Os vínculos vêm só do campo `from`; o sentido inverso e o impacto são calculados aqui.
(() => {
  'use strict';
  const { items } = window.CATALOG;
  const $ = (id) => document.getElementById(id);
  const byId = new Map(items.map((item) => [item.id, item]));
  const usedBy = (id) => items.filter((item) => item.from.includes(id));
  const KINDS = [['', 'Todos'], ['KPI', 'KPIs'], ['Regra', 'Regras'], ['Campo', 'Campos'], ['Tabela', 'Tabelas']];
  const narrow = matchMedia('(max-width:760px)');
  const normalize = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const content = new Map(items.map((item) => [item.id, normalize([item.title, item.kind, item.text, item.formula, item.note].join(' '))]));

  // No celular a lista completa empurraria o resto do case; começa pelos KPIs.
  let kind = narrow.matches ? 'KPI' : '';
  let current = items[0];

  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }

  // Tudo o que depende do item, direta ou indiretamente.
  function impact(id, found = new Set()) {
    for (const item of usedBy(id)) if (!found.has(item)) { found.add(item); impact(item.id, found); }
    return found;
  }

  function figure({ value, unit }) {
    if (unit === 'R$') return [value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }), 'na base fictícia'];
    if (unit === '%') return [`${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`, 'na base fictícia'];
    return [value.toLocaleString('pt-BR'), unit];
  }

  function search() {
    const terms = normalize($('search').value).split(/\s+/).filter(Boolean);
    const found = items.filter((item) => (!kind || item.kind === kind) && terms.every((term) => content.get(item.id).includes(term)));
    // Quem tem o termo no nome vem antes de quem só o cita na descrição.
    const inTitle = (item) => terms.every((term) => normalize(item.title).includes(term));
    return terms.length ? [...found.filter(inTitle), ...found.filter((item) => !inTitle(item))] : found;
  }

  function links(title, list, none) {
    return el('div', {}, el('h3', { textContent: title }), list.length
      ? el('div', { className: 'links' }, ...list.map((item) => el('button', { type: 'button', textContent: item.title, onclick: () => follow(item) })))
      : el('p', { className: 'note', textContent: none }));
  }

  function drawDetail() {
    const affected = [...impact(current.id)];
    const nodes = [
      el('span', { className: 'kind', textContent: current.type ? `${current.kind} · ${current.type}` : current.kind }),
      el('h2', { id: 'detail-title', tabIndex: -1, textContent: current.title }),
      el('p', { textContent: current.text })
    ];
    if (current.formula) nodes.push(el('h3', { textContent: 'Como é calculado' }), el('code', { textContent: current.formula }));
    if (current.value !== undefined) {
      const [value, unit] = figure(current);
      nodes.push(el('h3', { textContent: 'O que a base mostra' }), el('p', { className: 'figure' }, el('b', { textContent: value }), el('span', { textContent: unit })));
    }
    if (current.note) nodes.push(el('h3', { textContent: 'Atenção' }), el('p', { textContent: current.note }));
    nodes.push(el('div', { className: 'lineage' },
      links('Vem de', current.from.map((id) => byId.get(id)), 'Origem do fluxo.'),
      links('Alimenta', usedBy(current.id), 'Ponto final do fluxo.')));
    const kpis = affected.filter((item) => item.kind === 'KPI').map((item) => item.title);
    nodes.push(el('h3', { textContent: 'Se este item mudar' }), el('p', {
      textContent: !affected.length ? 'Nenhum outro item documentado é afetado.'
        : `${affected.length === 1 ? '1 item precisa' : `${affected.length} itens precisam`} de revisão. ${kpis.length ? `KPIs afetados: ${kpis.join(', ')}.` : 'Nenhum KPI é afetado.'}`
    }));
    $('detail').replaceChildren(...nodes);
  }

  function render() {
    const list = search();
    if (list.length && !list.includes(current)) current = list[0];
    const hub = document.querySelector('.hub');
    hub.append($('detail'));
    $('items').replaceChildren(...list.map((item) => {
      const button = el('button', { type: 'button', onclick: () => { current = item; render(); $('items').querySelector('[aria-current=true]').focus({ preventScroll: true }); } },
        el('span', { textContent: item.title }), el('small', { textContent: item.kind }));
      if (item === current) button.setAttribute('aria-current', 'true');
      const row = el('li', {}, button);
      // No celular o detalhe abre logo abaixo do item tocado.
      if (item === current && narrow.matches) row.append($('detail'));
      return row;
    }));
    document.querySelectorAll('#kinds button').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.kind === kind)));
    hub.hidden = !list.length;
    $('empty').hidden = list.length > 0;
    $('count').textContent = list.length ? `${list.length} de ${items.length} itens. Em exibição: ${current.title}.` : `0 de ${items.length} itens.`;
    if (list.length) drawDetail();
    notify();
  }

  // Seguir um vínculo ajusta busca e filtro, para que o destino sempre apareça na lista.
  function follow(item) {
    current = item;
    kind = kind && item.kind;
    $('search').value = '';
    render();
    const list = $('items');
    if (!narrow.matches) list.scrollTop = list.querySelector('[aria-current=true]').offsetTop - list.offsetTop - 8;
    $('detail-title').focus();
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
  narrow.addEventListener('change', render);

  $('kinds').append(...KINDS.map(([value, text]) => {
    const total = items.filter((item) => !value || item.kind === value).length;
    const button = el('button', { type: 'button', textContent: `${text} (${total})`, onclick: () => { kind = value; render(); } });
    button.dataset.kind = value;
    return button;
  }));
  $('search').addEventListener('input', render);
  $('clear').addEventListener('click', () => { kind = ''; $('search').value = ''; render(); $('search').focus(); });
  render();
})();
