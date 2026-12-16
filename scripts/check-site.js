// Fails if a local link or image in dist/ has no file behind it, or an image lacks alt text or a size.
import fs from 'node:fs';
import path from 'node:path';

const dist = path.join(import.meta.dirname, '..', 'dist');
const pages = fs.readdirSync(dist, { recursive: true }).filter((f) => f.endsWith('.html'));
const errors = [];

for (const page of pages) {
  const html = fs.readFileSync(path.join(dist, page), 'utf8');
  for (const [, target] of html.matchAll(/\s(?:href|src)="([^"#?]+)[^"]*"/g)) {
    if (/^(https?:|mailto:|data:|\/\/)/.test(target)) continue;
    const file = target.startsWith('/') ? path.join(dist, target) : path.join(dist, path.dirname(page), target);
    if (!fs.existsSync(file)) errors.push(`${page}: ${target} does not exist`);
  }
  for (const [tag] of html.matchAll(/<img[^>]*>/g)) {
    if (!/\salt="/.test(tag) || !/\swidth="/.test(tag)) errors.push(`${page}: image needs alt and width: ${tag}`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`ok: ${pages.length} pages, all local links resolve`);
