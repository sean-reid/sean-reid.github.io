import { INK, DIM, dot, path } from './kit/draw.js';

export default () => ({
  draw(g, w, h) {
    const p = [
      [0.08, 0.75],
      [0.3, 0.2],
      [0.52, 0.8],
      [0.74, 0.2],
      [0.92, 0.64],
    ].map(([x, y]) => [x * w, y * h]);
    path(g, p, INK, 2);
    p.slice(1, 4).forEach(([x, y]) =>
      path(
        g,
        [
          [x - 22, y],
          [x + 22, y],
        ],
        DIM,
        5,
      ),
    );
    dot(g, ...p[0], 6);
  },
});
