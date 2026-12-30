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
  'cashflow-intelligence': 'datastudio-kit/base_tratada.csv',
  'central-chamados-sla': 'chamados_ficticios.csv',
  'operations-command-center': 'operacoes_ficticias.csv',
  'production-performance': 'producao_ficticia.csv'
};
for (const [slug, csv] of Object.entries(demoData)) {
  const embedded = readText(`public/projects/${slug}/demo/data.js`).match(/`([\s\S]*)`/)?.[1];
  if (embedded !== readText(`kits/${slug}/${csv}`).trim()) errors.push(`${slug}: data.js difere de kits/${slug}/${csv}`);
}

// As contagens de qualidade do CashFlow ficam escritas no config.js; aqui elas são refeitas a partir da base bruta.
{
  const [head, ...raw] = readText('kits/cashflow-intelligence/datastudio-kit/base_bruta.csv').trim().split('\n')
    .map((line) => [...line.matchAll(/("[^"]*"|[^,]*)(?:,|$)/g)].map((match) => match[1]));
  const count = (field, test) => raw.filter((cells) => test(cells[head.indexOf(field)])).length;
  const expected = {
    linhas: raw.length,
    movimentos: new Set(raw.map((cells) => cells[0])).size,
    previsto: count('valor_previsto', (v) => v.includes('R$')),
    categoria: count('categoria', (v) => v !== v.trim() || v[0] === v[0].toLowerCase()),
    vencimento: count('data_vencimento', (v) => v.includes('/')),
    pagamento: count('data_pagamento', (v) => v.includes('/')),
    tipo: count('tipo', (v) => v === v.toUpperCase()),
    centro: count('centro_custo', (v) => !v.trim())
  };
  const config = readText('public/projects/cashflow-intelligence/demo/config.js');
  for (const [key, value] of Object.entries(expected)) {
    if (!new RegExp(`const RAW = \\{[^}]*\\b${key}: ${value}\\b`).test(config)) errors.push(`cashflow-intelligence: RAW.${key} difere da base bruta (${value})`);
  }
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
