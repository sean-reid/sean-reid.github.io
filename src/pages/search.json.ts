import { all } from '../lib/posts';

export const GET = () => Response.json(all.map((p) => ({ href: p.href, title: p.title, meta: p.description, body: p.body })));
