import { INK, DIM, dot, path } from './kit/draw.js';

export default () => ({
  draw(g, w, h) {
    const q = h / 10,
      A = [
        [2, 8],
        [2, 3],
        [6, 3],
        [6, 6],
        [10, 6],
        [10, 2],
      ],
      B = [
        [16, 1],
        [16, 7],
        [13, 7],
        [13, 4],
        [8, 4],
      ],
      m = (p) => p.map(([x, y]) => [w / 2 + (x - 9) * q, y * q + q * 0.5]);
    path(g, m(A), INK, 3);
    path(g, m(B), DIM, 3);
    dot(g, ...m(A).at(-1), 5);
    dot(g, ...m(B).at(-1), 5, DIM);
  },
});
