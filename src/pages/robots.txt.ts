import site from '../data/site.json';

export const GET = () => new Response(`User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
