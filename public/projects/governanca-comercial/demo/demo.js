// Mostra cada consulta do kit ao lado do resultado que ela devolveu. Nada é buscado na rede.
(() => {
  'use strict';
  const data = window.DEMO;
  const $ = (id) => document.getElementById(id);
  const steps = [
    { id: '02_validar', label: '1. Validar', question: 'Quais linhas não podem entrar, e por quê?', answer: 'Cada linha recusada guarda o motivo, para a correção voltar a quem enviou.', result: 'Linhas rejeitadas', byLoad: true },
    { id: '03_comparar', label: '2. Comparar', question: 'O que é novo, o que mudou e o que ficou igual?', answer: 'A chave é unidade, marca e competência. O valor decide entre atualizado e mantido.', result: 'Linhas classificadas', byLoad: true },
    { id: '04_gravar', label: '3. Gravar', question: 'Como trocar a meta sem perder a anterior?', answer: 'A versão antiga recebe uma data de fim e a nova entra na mesma transação.', result: 'Versões gravadas', byLoad: true },
    { id: '05_conciliar', label: '4. Conciliar', question: 'Alguma linha se perdeu no caminho?', answer: 'A última carga é o mesmo arquivo enviado de novo: nenhuma versão foi gravada.', result: 'Conferência por carga' },
    { id: '06_historico', label: '5. Histórico', question: 'Quais metas foram revistas e em quanto?', answer: 'Cada revisão aparece com o valor anterior, o novo e a data em que passou a valer.', result: 'Revisões' },
    { id: '07_atingimento', label: '6. Atingimento', question: 'A unidade vendeu mais ou a meta caiu?', answer: 'Em março, a Unidade Centro passa de 84,7% para 94,1% com a mesma venda. A diferença veio da revisão da meta.', result: 'Meta original e vigente' }
  ];
  const labels = {
    carga_id: 'Carga', arquivo: 'Arquivo', linha: 'Linha', unidade: 'Unidade', marca: 'Marca', competencia: 'Competência',
    valor_meta: 'Meta', situacao: 'Situação', motivo: 'Motivo', versao: 'Versão', valida_de: 'Válida de', valida_ate: 'Válida até',
    recebidas: 'Recebidas', incluidas: 'Incluídas', atualizadas: 'Atualizadas', mantidas: 'Mantidas', rejeitadas: 'Rejeitadas',
    versoes_gravadas: 'Versões gravadas', conferencia: 'Conferência', valor_anterior: 'Meta anterior', valor_novo: 'Meta nova',
    variacao_pct: 'Variação', meta_original: 'Meta original', meta_vigente: 'Meta vigente', venda_com_meta: 'Venda com meta',
    venda_sem_meta: 'Venda sem meta', pct_original: '% da original', pct_vigente: '% da vigente'
  };
  const situations = { INCLUIDO: 'Incluído', ATUALIZADO: 'Atualizado', MANTIDO: 'Mantido' };
  const integers = new Set(['linha', 'versao', 'recebidas', 'incluidas', 'atualizadas', 'mantidas', 'rejeitadas', 'versoes_gravadas']);
  const money = new Set(['valor_anterior', 'valor_novo', 'meta_original', 'meta_vigente', 'venda_com_meta', 'venda_sem_meta']);
  const percent = new Set(['variacao_pct', 'pct_original', 'pct_vigente']);
  const loads = data['05_conciliar'].rows.map((row) => Object.fromEntries(data['05_conciliar'].columns.map((name, i) => [name, row[i]])));
  let step = steps[0];

  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }
  const isNumber = (name) => integers.has(name) || money.has(name) || percent.has(name) || (name === 'valor_meta' && step.id === '04_gravar');
  function format(name, value) {
    // Na validação e na comparação, a meta aparece como texto, do jeito que veio no arquivo.
    if (value === null) return '–';
    if (name === 'valor_meta' && !isNumber(name)) return value.trim() || '(vazio)';
    if (percent.has(name)) return `${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 1 })}%`;
    if (isNumber(name)) return Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 0 });
    if (name.startsWith('valida_')) return value.split('-').reverse().join('/');
    if (name === 'situacao') return situations[value];
    return value;
  }

  const KEYWORDS = /(--[^\n]*)|('[^']*')|\b(WITH|AS|SELECT|FROM|LEFT|JOIN|ON|USING|WHERE|AND|OR|IN|IS|NOT|NULL|GROUP|ORDER|PARTITION|BY|OVER|CASE|WHEN|THEN|ELSE|END|INSERT|INTO|UPDATE|SET|UNION|ALL|START|TRANSACTION|COMMIT|DESC|REGEXP|COUNT|SUM|MAX|LAG|IF|CAST|COALESCE|ROUND)\b/g;
  function highlight(sql) {
    const nodes = [];
    let last = 0;
    for (const match of sql.matchAll(KEYWORDS)) {
      nodes.push(sql.slice(last, match.index));
      nodes.push(match[1] ? el('i', { textContent: match[0] }) : match[3] ? el('b', { textContent: match[0] }) : match[0]);
      last = match.index + match[0].length;
    }
    return [...nodes, sql.slice(last)];
  }

  function render() {
    const { sql, columns, rows } = data[step.id];
    const loadId = $('load').value;
    const list = step.byLoad ? rows.filter((row) => row[columns.indexOf('carga_id')] === loadId) : rows;
    // Coluna repetida pelo seletor (carga) ou sem valor em nenhuma linha não ajuda a leitura.
    const shown = columns.map((name, i) => [name, i]).filter(([name, i]) => name !== 'carga_id' && !(step.id === '02_validar' && name === 'situacao') && (!list.length || list.some((row) => row[i] !== null)));
    document.querySelectorAll('#views button').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.step === step.id)));
    $('question').textContent = step.question;
    $('answer').textContent = step.answer;
    $('load-box').hidden = $('kpis').hidden = !step.byLoad;
    const load = loads.find((item) => item.carga_id === loadId);
    $('kpis').replaceChildren(...['recebidas', 'incluidas', 'atualizadas', 'mantidas', 'rejeitadas'].map((name) => el('article', { className: 'kpi' }, el('small', { textContent: labels[name] }), el('b', { textContent: load[name] }), el('span', { textContent: 'linhas' }))));
    $('file').textContent = `sql/${step.id}.sql`;
    $('sql').replaceChildren(...highlight(sql));
    $('sql').scrollTop = $('table').scrollTop = 0;
    $('result-title').textContent = step.result;
    $('count').textContent = list.length ? `${list.length} ${list.length === 1 ? 'linha' : 'linhas'}` : 'Nenhuma linha: esta carga não mudou nada no histórico.';
    $('table').hidden = !list.length;
    $('thead').replaceChildren(el('tr', {}, ...shown.map(([name]) => el('th', { scope: 'col', className: isNumber(name) ? 'num' : '', textContent: labels[name] }))));
    $('tbody').replaceChildren(...list.map((row) => el('tr', {}, ...shown.map(([name, i]) => el('td', { className: isNumber(name) ? 'num' : '', textContent: format(name, row[i]) })))));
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

  $('views').append(...steps.map((item) => {
    const button = el('button', { type: 'button', textContent: item.label });
    button.dataset.step = item.id;
    button.onclick = () => { step = item; render(); };
    return button;
  }));
  $('load').append(...loads.map((load) => el('option', { value: load.carga_id, textContent: `${load.carga_id}. ${load.arquivo}` })));
  $('load').onchange = render;
  render();
})();
