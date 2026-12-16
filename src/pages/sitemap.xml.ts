import site from '../data/site.json';
import { all } from '../lib/posts';
import { xml } from '../lib/xml';

export const GET = () => xml(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', '/publications.html', '/projects.html', '/about.html'].map((p) => `  <url><loc>${site.url}${p}</loc></url>`).join('\n')}
${all.map((p) => `  <url><loc>${site.url}${p.href}</loc><lastmod>${p.date}</lastmod></url>`).join('\n')}
</urlset>`);
