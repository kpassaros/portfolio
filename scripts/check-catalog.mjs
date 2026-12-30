import fs from 'node:fs';

// Confere o catálogo do Documentation Hub com o kit que ele documenta:
// campos, tipos, tabelas, vínculos e o número em destaque de cada item.
const kit = 'kits/cashflow-intelligence/datastudio-kit';
const catalogFile = 'public/projects/documentation-hub/demo/catalog.js';
const readText = (file) => fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');

// Os CSVs do kit usam aspas quando o valor tem vírgula, como "R$ 5.329,09".
function readCsv(file) {
  const [header, ...lines] = readText(`${kit}/${file}`).trim().split('\n')
    .map((line) => [...line.matchAll(/(?:^|,)(?:"([^"]*)"|([^,]*))/g)].map((cell) => cell[1] ?? cell[2]));
  return lines.map((cells) => Object.fromEntries(header.map((name, i) => [name, cells[i] ?? ''])));
}

export function checkCatalog() {
  const errors = [];
  const { items } = JSON.parse(readText(catalogFile).match(/window\.CATALOG = (\{[\s\S]*\});/)[1]);
  const raw = readCsv('base_bruta.csv');
  const fact = readCsv('base_tratada.csv');
  const types = new Map(readCsv('dicionario_dados.csv').map((row) => [row.campo, row.tipo]));
  const days = new Set(readCsv('dim_calendario.csv').map((row) => row.data));
  const categories = new Set(readCsv('dim_categoria.csv').map((row) => row.categoria));

  const sum = (rows, field) => rows.reduce((total, row) => total + Number(row[field]), 0);
  const paid = fact.filter((row) => row.data_pagamento);
  const received = sum(fact.filter((row) => row.tipo === 'Entrada'), 'valor_realizado');
  const spent = sum(fact.filter((row) => row.tipo === 'Saída'), 'valor_realizado');
  const isBrDate = (value) => /^\d{2}\/\d{2}\/\d{4}$/.test(value);

  const measured = {
    'kpi-taxa-atraso': paid.filter((row) => row.status === 'Pago em atraso').length / paid.length * 100,
    'kpi-saldo': received - spent,
    'kpi-entradas': received,
    'kpi-saidas': spent,
    'kpi-vencido': sum(fact.filter((row) => row.status === 'Vencido'), 'valor_previsto'),
    'kpi-aderencia': sum(fact, 'valor_realizado') / sum(fact, 'valor_previsto') * 100,
    'regra-duplicidade': raw.length - new Set(raw.map((row) => row.id_movimento)).size,
    'regra-texto': raw.filter((row) => !['Entrada', 'Saída'].includes(row.tipo) || !categories.has(row.categoria)).length,
    'regra-datas': raw.filter((row) => isBrDate(row.data_vencimento) || isBrDate(row.data_pagamento)).length,
    'regra-moeda': raw.filter((row) => row.valor_previsto.includes('R$')).length,
    'regra-status': fact.filter((row) => !row.data_pagamento).length,
    'campo-data-pagamento': paid.filter((row) => !days.has(row.data_pagamento)).length,
    'campo-centro-custo': raw.filter((row) => !row.centro_custo.trim()).length
  };

  const byId = new Map(items.map((item) => [item.id, item]));
  if (byId.size !== items.length) errors.push('id repetido');
  for (const item of items) {
    for (const id of item.from) if (!byId.has(id)) errors.push(`${item.id}: vínculo inexistente ${id}`);
    if (item.kind === 'KPI' && item.value === undefined) errors.push(`${item.id}: KPI sem valor`);
    if (item.value === undefined) continue;
    const actual = item.file ? readCsv(item.file).length : measured[item.id];
    if (actual === undefined) errors.push(`${item.id}: valor sem cálculo de conferência`);
    else if (Math.abs(actual - item.value) >= 0.00501) errors.push(`${item.id}: catálogo diz ${item.value}, a base dá ${actual}`);
  }

  const fields = new Map(items.filter((item) => item.kind === 'Campo').map((item) => [item.title, item]));
  for (const name of Object.keys(fact[0])) {
    const field = fields.get(name);
    if (!field) errors.push(`campo ${name} sem documentação`);
    else {
      if (field.type !== types.get(name)) errors.push(`campo ${name}: tipo difere do dicionário`);
      if (!byId.get('tabela-fato').from.includes(field.id)) errors.push(`campo ${name} fora da linhagem da tabela`);
    }
  }
  for (const name of fields.keys()) if (!(name in fact[0])) errors.push(`campo ${name} não existe na base`);

  return errors.map((error) => `documentation-hub: ${error}`);
}
