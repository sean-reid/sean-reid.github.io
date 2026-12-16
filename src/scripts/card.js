import { canvas, INK } from '../figures/kit/draw.js';

const modules = import.meta.glob('../figures/*.js');

async function start(el) {
  if (!modules[`../figures/${el.dataset.figure}.js`]) return;
  const { default: make } = await modules[`../figures/${el.dataset.figure}.js`]();
  const figure = make({ card: true });
  canvas(el, (g, w, h, t) => figure.draw(g, w, h, t, el.dataset.accent || INK));
}

const near = new IntersectionObserver(
  (entries) => {
    for (const entry of entries.filter((e) => e.isIntersecting)) {
      near.unobserve(entry.target);
      start(entry.target);
    }
  },
  { rootMargin: '300px' },
);
for (const el of document.querySelectorAll('canvas[data-figure]')) near.observe(el);
