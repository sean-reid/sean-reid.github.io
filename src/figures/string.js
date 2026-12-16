import { TAU, INK, path } from './kit/draw.js';

export default () => ({
  draw(g, w, h) {
    const r = h * 0.43;
    g.globalAlpha = 0.5;
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * TAU,
        b = a * 3;
      path(
        g,
        [
          [w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)],
          [w / 2 + r * Math.cos(b), h / 2 + r * Math.sin(b)],
        ],
        INK,
        0.6,
      );
    }
    g.globalAlpha = 1;
  },
});
