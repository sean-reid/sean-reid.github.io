import { INK, DIM, still, ease, frac, dot, path, ring } from './kit/draw.js';

export default () => ({
  draw(g, w, h, t, c) {
    const n = 58,
      at = still ? 1 : frac(t * 0.1) * 1.35;
    for (let i = 0; i < n; i++) {
      const u = i / n,
        talk = u < 0.56 ? 0.25 + 0.75 * Math.abs(Math.sin(i * 0.5) * Math.sin(i * 1.7 + 1)) : 0;
      if (u > at) break;
      const x = w * (0.08 + 0.84 * u),
        y = h * 0.32 * talk;
      talk
        ? path(
            g,
            [
              [x, h / 2 - y],
              [x, h / 2 + y],
            ],
            INK,
            3,
          )
        : dot(g, x, h / 2, 1.2, DIM);
    }
    if (at > 0.9) ring(g, w * 0.9, h / 2, h * 0.11 * ease((at - 0.9) * 8), c, 4);
  },
});
