import { canvas, INK } from '../figures/draw.js';
import flagships from '../figures/flagships.js';
import papers from '../figures/papers.js';
import projects from '../figures/projects.js';
import sky from '../figures/sky.js';

const figures = { ...papers, ...flagships, ...projects, sky };

for (const el of document.querySelectorAll('canvas[data-figure]')) {
  const draw = figures[el.dataset.figure];
  canvas(el, (g, w, h, t) => draw(g, w, h, t, el.dataset.accent || INK));
}
