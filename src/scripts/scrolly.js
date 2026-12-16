import { canvas } from '../figures/kit/draw.js';
import { wire } from './controls.js';

const modules = import.meta.glob('../figures/scrolly/*.js');

for (const root of document.querySelectorAll('[data-scrolly]')) {
  modules[`../figures/scrolly/${root.dataset.scrolly}.js`]().then(({ default: make }) => {
    const el = root.querySelector('canvas');
    const steps = [...root.querySelectorAll('.step')];
    const figure = make();
    let p = 0;
    const ask = canvas(el, (g, w, h, t) => figure.draw(g, w, h, t, p, w < 760));

    /* p runs from 0 to the last step as each one's center passes the reading line. */
    const scroll = () => {
      const line = innerHeight * (innerWidth < 760 ? 0.8 : 0.56);
      const centers = steps.map((s) => s.getBoundingClientRect()).map((r) => r.top + r.height / 2);
      const next = centers.findIndex((c) => c > line);
      if (next === 0) p = 0;
      else if (next < 0) p = steps.length - 1;
      else p = next - 1 + (line - centers[next - 1]) / (centers[next] - centers[next - 1]);
      steps.forEach((s, i) => s.classList.toggle('on', i === Math.round(p)));
      ask();
    };
    addEventListener('scroll', scroll, { passive: true });
    addEventListener('resize', scroll);
    scroll();

    const set = (id, value) => figure.set?.(id, value);
    wire(root, set, (id, value) => {
      set(id, value);
      ask();
    });
    root.dataset.ready = '';
  });
}
