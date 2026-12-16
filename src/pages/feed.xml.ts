import site from '../data/site.json';
import { all } from '../lib/posts';
import { esc, xml } from '../lib/xml';

export const GET = () => {
  const byDate = [...all].sort((a, b) => b.date.localeCompare(a.date));
  return xml(`<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${esc(site.name)}</title>
  <link href="${site.url}/"/>
  <link href="${site.url}/feed.xml" rel="self"/>
  <id>${site.url}/</id>
  <updated>${byDate[0].date}T00:00:00Z</updated>
  <author><name>${esc(site.name)}</name></author>
${byDate.map((p) => `  <entry>
    <title>${esc(p.title)}</title>
    <link href="${site.url}${p.href}"/>
    <id>${site.url}${p.href}</id>
    <updated>${p.date}T00:00:00Z</updated>
    <summary>${esc(p.description)}</summary>
  </entry>`).join('\n')}
</feed>`);
};
