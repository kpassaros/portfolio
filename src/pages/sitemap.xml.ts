import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

export const GET: APIRoute = async ({ site }) => {
  const projects = await getCollection('projects', ({ data }) => data.publish);
  const labs = await getCollection('labs', ({ data }) => data.publish);
  const paths = [
    '', 'about/', 'career/', 'skills/', 'projects/', 'labs/', 'contact/',
    ...projects.map(({ id }) => `projects/${id}/`),
    ...labs.map(({ id }) => `labs/${id}/`)
  ];
  const urls = paths.map((path) => `  <url><loc>${new URL(`${import.meta.env.BASE_URL}${path}`, site).href}</loc></url>`);
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } }
  );
};
