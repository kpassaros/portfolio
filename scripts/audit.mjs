import fs from 'node:fs';
import path from 'node:path';

// Normaliza somente a leitura: aceita LF, CRLF e BOM UTF-8 sem alterar arquivos.
const readText = (file) => fs.readFileSync(file, 'utf8')
  .replace(/^\uFEFF/, '')
  .replace(/\r\n?/g, '\n');

const roots = ['src/content/projects', 'src/content/labs'];
const required = ['title', 'summary', 'year', 'status', 'publish', 'cover'];
const errors = [];
const productionFiles = [
  'src/pages/index.astro',
  'src/pages/about.astro',
  'src/pages/career.astro',
  'src/pages/skills.astro',
  'src/pages/contact.astro',
  'src/components/Header.astro',
  'src/components/Footer.astro'
];
const forbiddenProductionText = [
  'PROVA DE CONCEITO',
  'POC ASTRO',
  'POC ARQUITETURAL',
  'POC estática para validação',
  'migração integral do conteúdo'
];

for (const root of roots) {
  const entries = fs.readdirSync(root);
  const files = entries.filter((name) => /\.mdx?$/.test(name));
  for (const name of entries) if (!files.includes(name)) errors.push(`${root}/${name}: sem extensão .md, o Astro não publica`);
  for (const file of files) {
    const text = readText(path.join(root, file));
    const frontmatter = text.match(/^---\n([\s\S]*?)\n---/);
    if (!frontmatter) {
      errors.push(`${file}: frontmatter ausente`);
      continue;
    }
    for (const key of required) {
      if (!new RegExp(`^${key}:`, 'm').test(frontmatter[1])) errors.push(`${file}: ${key} ausente`);
    }
    const cover = frontmatter[1].match(/^cover:\s*(.+)$/m)?.[1]?.trim();
    const demo = frontmatter[1].match(/^demo:\s*(.+)$/m)?.[1]?.trim();
    if (demo && !fs.existsSync(path.join('public', demo))) errors.push(`${file}: demonstração ausente ${demo}`);
    if (/\[cite:/.test(text)) errors.push(`${file}: marcação de citação esquecida no texto`);
    const slug = file.replace(/\.mdx?$/, '');
    const shadow = path.join('public', path.basename(root), slug, 'index.html');
    if (fs.existsSync(shadow)) errors.push(`${shadow}: substituiria a página do case; use ${slug}/demo/index.html`);
    if (cover && !fs.existsSync(path.join('public', cover))) errors.push(`${file}: capa ausente ${cover}`);
  }
}

for (const file of productionFiles) {
  if (!fs.existsSync(file)) {
    errors.push(`${file}: página obrigatória ausente`);
    continue;
  }
  const text = readText(file);
  for (const forbidden of forbiddenProductionText) {
    if (text.includes(forbidden)) errors.push(`${file}: texto provisório encontrado: ${forbidden}`);
  }
}

// As demonstrações de BI embutem uma cópia da base do kit; as duas precisam ser iguais.
const demoData = {
  'central-chamados-sla': 'chamados_ficticios.csv',
  'operations-command-center': 'operacoes_ficticias.csv',
  'production-performance': 'producao_ficticia.csv'
};
for (const [slug, csv] of Object.entries(demoData)) {
  const embedded = readText(`public/projects/${slug}/demo/data.js`).match(/`([\s\S]*)`/)?.[1];
  if (embedded !== readText(`kits/${slug}/${csv}`).trim()) errors.push(`${slug}: data.js difere de kits/${slug}/${csv}`);
}

// O SQL exibido na demonstração e no texto do case precisa ser o mesmo do kit.
const sqlDir = 'kits/governanca-comercial/sql';
const kitSql = Object.fromEntries(fs.readdirSync(sqlDir).map((file) => [file.replace('.sql', ''), readText(path.join(sqlDir, file)).trim()]));
const demoSql = JSON.parse(readText('public/projects/governanca-comercial/demo/data.js').match(/window\.DEMO = ([\s\S]*);/)[1]);
for (const [id, { sql }] of Object.entries(demoSql)) {
  if (sql !== kitSql[id]) errors.push(`governanca-comercial: data.js difere de ${sqlDir}/${id}.sql; rode executar.mjs`);
}
for (const [, block] of readText('src/content/projects/governanca-comercial.md').matchAll(/```sql\n([\s\S]*?)\n```/g)) {
  if (!Object.values(kitSql).some((sql) => sql.includes(block))) errors.push(`governanca-comercial.md: trecho de SQL diferente do kit: ${block.split('\n')[0]}`);
}

const labText = readText('src/content/labs/futureviz-lab.md');
if (labText.includes('validatedCapabilities:')) {
  errors.push('futureviz-lab.md: capacidades não podem ser apresentadas como validadas');
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('audit OK: conteúdo e assets mínimos presentes');
