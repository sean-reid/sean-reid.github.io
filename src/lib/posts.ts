import katex from 'katex';
import posts from '../data/posts.json';
import site from '../data/site.json';

export interface Post {
  slug: string;
  name: string;
  title: string;
  desc: string;
  description?: string;
  group: string;
  date: string;
  image?: string;
}

const files = import.meta.glob<string>('../posts/*.html', { query: '?raw', import: 'default', eager: true });

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'" };
const decode = (s: string) => s.replace(/&(amp|lt|gt|quot|nbsp|#39);/g, (_, e) => entities[e]);

export const text = (html: string) => decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

function math(html: string) {
  const render = (tex: string, displayMode: boolean) => katex.renderToString(decode(tex), { displayMode });
  return html
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, tex) => render(tex, true))
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, tex) => render(tex, false));
}

function load(post: Post) {
  const source = files[`../posts/${post.slug}.html`];
  if (!source) throw new Error(`${post.slug}: src/posts/${post.slug}.html does not exist`);
  if (!post.description) throw new Error(`${post.slug}: no description in posts.json`);
  const group = site.groups.find((g) => g.id === post.group);
  if (!group) throw new Error(`${post.slug}: unknown group ${post.group}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(post.date)) throw new Error(`${post.slug}: bad date ${post.date}`);
  return {
    ...post,
    description: post.description,
    href: `/blog/${post.slug}.html`,
    image: post.image && `/blog/${post.image}`,
    subject: group.label,
    accent: site.featured.find((f) => f.figure === post.slug)?.accent ?? group.accent,
    html: math(source),
    body: text(source),
  };
}

const slugs = new Set(posts.map((p) => p.slug));
for (const file of Object.keys(files)) {
  const slug = file.slice('../posts/'.length, -'.html'.length);
  if (!slugs.has(slug)) throw new Error(`src/posts/${slug}.html has no entry in posts.json`);
}

export const all = (posts as Post[]).map(load);
