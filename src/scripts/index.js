let posts;

/* One entry per post: href, title, meta, body. */
export const index = () => (posts ??= fetch('/search.json').then((r) => r.json()));
