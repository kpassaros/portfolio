import { defineConfig } from 'astro/config';

const repository = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? '';
const isUserSite = repository.endsWith('.github.io');
const inferredBase = process.env.GITHUB_ACTIONS === 'true' && repository && !isUserSite ? `/${repository}` : '/';

const base = process.env.BASE_PATH || inferredBase;

export default defineConfig({
  output: 'static',
  site: process.env.SITE_URL || 'https://kpassaros.github.io',
  base,
  trailingSlash: 'always',
  markdown: { shikiConfig: { theme: 'github-dark-default' } },
  // Lab consolidado: o link antigo continua funcionando.
  redirects: { '/labs/medicator-sync': `${base.replace(/\/$/, '')}/labs/medicator-integracao/` }
});
