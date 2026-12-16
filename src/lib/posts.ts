import katex from 'katex';
import posts from '../data/posts.json';
import site from '../data/site.json';

export interface Flagship {
  headline?: string;
  subject: string;
  accent: string;
  note?: string;
  links?: { label: string; href: string }[];
}

export interface Post {
  slug: string;
  name: string;
  title: string;
  desc: string;
  description?: string;
  group: string;
  date: string;
  figure?: string;
  image?: string;
  flagship?: Flagship;
}

const files = import.meta.glob<string>('../posts/*.html', { query: '?raw', import: 'default', eager: true });

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'" };
const decode = (s: string) => s.replace(/&(amp|lt|gt|quot|nbsp|#39);/g, (_, e) => entities[e]);

export const text = (html: string) => decode(html.replace(/<!--[\s\S]*?-->|<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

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
  if (!group && !post.flagship) throw new Error(`${post.slug}: unknown group ${post.group}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(post.date)) throw new Error(`${post.slug}: bad date ${post.date}`);
  return {
    ...post,
    figure: post.figure ?? post.slug,
    description: post.description,
    href: `/blog/${post.slug}.html`,
    image: post.image && `/blog/${post.image}`,
    subject: post.flagship?.subject ?? group!.label,
    accent: post.flagship?.accent ?? group!.accent,
    html: math(source),
    body: text(source),
  };
}

const slugs = new Set(posts.map((p) => p.slug));
for (const file of Object.keys(files)) {
  const slug = file.slice('../posts/'.length, -'.html'.length);
  if (!slugs.has(slug)) throw new Error(`src/posts/${slug}.html has no entry in posts.json`);
}

/* An article with its figures: text, or the kind and name of a figure from a comment like <!-- play pulse -->. */
export const parts = (html: string) =>
  html.split(/(<!-- (?:play|scrolly) [\w-]+ -->)/).map((part) => {
    const [, kind, name] = part.match(/^<!-- (play|scrolly) ([\w-]+) -->$/) ?? [];
    return kind ? { kind, name, html: '' } : { kind: 'text', name: '', html: part };
  });

export const all = (posts as Post[]).map(load);
