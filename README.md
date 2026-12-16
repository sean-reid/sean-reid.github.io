# sean-reid.github.io

Personal site and project writeups, at [seanre.id](https://seanre.id/). Built with [Astro](https://astro.build/) and hosted on GitHub Pages.

## Run it

```
npm install
npm run dev
```

`npm run build` writes the site to `dist/`, and `npm run preview` serves that copy.

## Layout

```
src/data/        site.json: name, bio, links, project groups, featured projects
                 posts.json: one entry per post, in rank order within its group
                 publications.json: one entry per paper, in display order
src/posts/       One HTML article per project, without the page around it
src/pages/       Pages, the feed, the sitemap, and the search index
src/figures/     The drawing and interactive figure for each paper and project
src/components/  Figures and search
src/styles/      Site and post styles
public/          Files served as they are: images, favicons, CNAME
tests/           Playwright tests
scripts/         check-site.js: links and images in dist/; screenshot.cjs: captures of live projects
```

## Add a project

1. Write the article in `src/posts/<slug>.html`. Math goes between `\(` and `\)`, or `\[` and `\]`, and is typeset during the build.
2. Add an entry to `src/data/posts.json`.
3. Draw it in `src/figures/<slug>.js`. The module draws the card on the projects page and the interactive figure in the post; `src/figures/kakeya.js` is a short example.
4. For a link preview, add the site to `scripts/screenshot.cjs` and run `npm run screenshot -- <slug>`. It needs `cwebp` on the path.

A post with a `flagship` field opens on its drawing, and takes its figures from comments in the article: `<!-- play name -->` for `src/figures/name.js`, `<!-- scrolly name -->` for `src/figures/scrolly/name.js`.

## Add a paper

Add an entry to `src/data/publications.json`. `figure` names a drawing in `src/figures/`, and `post` is the page that its cards open.

## Checks

```
npm run check
npm test
```

The first checks types, builds, and fails on a broken local link or an image without alt text or a size. The second runs the browser tests against the build, and needs `npx playwright install chromium` once. CI runs both on every pull request and deploys from `master`.
