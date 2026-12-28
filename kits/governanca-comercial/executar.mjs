// Roda as três cargas e o reenvio em um MySQL 8 e grava o resultado na demonstração do site.
// Uso: node executar.mjs [opções do cliente mysql, como --user=root --password]
// Atenção: recria o banco governanca_comercial_demo.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const here = new URL('./', import.meta.url);
const output = new URL('../../public/projects/governanca-comercial/demo/data.js', here);
const read = (file) => fs.readFileSync(new URL(file, here), 'utf8').replace(/\r\n?/g, '\n');
const csv = (file) => read(`dados/${file}.csv`).trim().split('\n').slice(1).map((line) => line.split(','));
const text = (value) => `'${value.replaceAll('\\', '\\\\').replaceAll("'", "''")}'`;
const insert = (table, columns, rows) => `INSERT INTO ${table} (${columns}) VALUES\n${rows.map((row) => `(${row.join(',')})`).join(',\n')};\n`;

const loads = [
  { id: 1, file: 'metas_carga_1', at: '2026-01-05 09:00:00', label: 'metas_carga_1.csv' },
  { id: 2, file: 'metas_carga_2', at: '2026-02-10 09:00:00', label: 'metas_carga_2.csv' },
  { id: 3, file: 'metas_carga_3', at: '2026-03-16 09:00:00', label: 'metas_carga_3.csv' },
  // O mesmo arquivo de novo: nada pode mudar no histórico.
  { id: 4, file: 'metas_carga_3', at: '2026-03-17 09:00:00', label: 'metas_carga_3.csv (reenvio)' }
];
const steps = ['02_validar', '03_comparar', '04_gravar'];

let script = read('sql/01_estrutura.sql');
script += insert('dim_unidade', 'unidade', csv('unidades').map(([name]) => [text(name)]));
script += insert('dim_marca', 'marca', csv('marcas').map(([name]) => [text(name)]));
script += 'CREATE TEMPORARY TABLE tmp_venda (unidade VARCHAR(60), marca VARCHAR(60), competencia CHAR(7), valor DECIMAL(14,2));\n';
script += insert('tmp_venda', 'unidade, marca, competencia, valor', csv('vendas').map((row) => row.map(text)));
script += `INSERT INTO venda
SELECT u.unidade_id, m.marca_id, CONCAT(t.competencia, '-01'), t.valor
FROM tmp_venda t JOIN dim_unidade u USING (unidade) JOIN dim_marca m USING (marca);\n`;
for (const load of loads) {
  script += insert('carga', 'carga_id, arquivo, recebida_em', [[load.id, text(load.label), text(load.at)]]);
  // linha + 2: numeração igual à do arquivo aberto em um editor, com o cabeçalho na linha 1.
  script += insert('stg_meta', 'carga_id, linha, unidade, marca, competencia, valor_meta', csv(load.file).map((row, i) => [load.id, i + 2, ...row.map(text)]));
  script += `SET @carga_id = ${load.id};\n${steps.map((step) => read(`sql/${step}.sql`)).join('\n')}`;
}

const mysql = (input) => execFileSync('mysql', [...process.argv.slice(2), '--batch', '--raw', '--default-character-set=utf8mb4'], { input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'inherit'] });
const query = (sql) => {
  const [columns, ...rows] = mysql(`USE governanca_comercial_demo;\n${sql}`).trimEnd().split('\n').map((line) => line.split('\t'));
  return { columns, rows: rows.map((row) => row.map((value) => (value === 'NULL' ? null : value))) };
};

mysql(script);

const item = (where) => `SELECT i.carga_id, i.linha, s.unidade, s.marca, s.competencia, s.valor_meta, i.situacao, i.motivo
FROM carga_item i JOIN stg_meta s USING (carga_id, linha) WHERE ${where} ORDER BY i.carga_id, i.linha`;
const results = {
  '02_validar': query(item("i.situacao = 'REJEITADO'")),
  '03_comparar': query(item("i.situacao <> 'REJEITADO'")),
  '04_gravar': query(`SELECT h.carga_id, u.unidade, m.marca, DATE_FORMAT(h.competencia, '%Y-%m') AS competencia, h.versao, h.valor_meta, DATE(h.valida_de) AS valida_de, DATE(h.valida_ate) AS valida_ate
FROM meta_historico h JOIN dim_unidade u USING (unidade_id) JOIN dim_marca m USING (marca_id) ORDER BY h.carga_id, u.unidade, m.marca, h.competencia`),
  '05_conciliar': query(read('sql/05_conciliar.sql')),
  '06_historico': query(read('sql/06_historico.sql')),
  '07_atingimento': query(read('sql/07_atingimento.sql'))
};
const demo = Object.fromEntries(Object.entries(results).map(([id, result]) => [id, { sql: read(`sql/${id}.sql`).trim(), ...result }]));

fs.mkdirSync(new URL('./', output), { recursive: true });
fs.writeFileSync(output, `// Gerado por kits/governanca-comercial/executar.mjs. Não editar à mão.\nwindow.DEMO = ${JSON.stringify(demo).replace(/\],\[/g, '],\n[')};\n`);
console.table(results['05_conciliar'].rows.map((row) => Object.fromEntries(results['05_conciliar'].columns.map((name, i) => [name, row[i]]))));
