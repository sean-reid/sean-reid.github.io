import { INK, DIM, dot, path, ring, many } from './kit/draw.js';

export default () => ({
  draw(g, w, h, t) {
    let x = w * 0.28,
      y = h / 2;
    for (const n of [1, 3, 5]) {
      const r = (h * 0.25) / n;
      ring(g, x, y, r);
      const a = n * t * 0.7,
        X = x + r * Math.cos(a),
        Yy = y + r * Math.sin(a);
      path(
        g,
        [
          [x, y],
          [X, Yy],
        ],
        INK,
        1.4,
      );
      x = X;
      y = Yy;
    }
    dot(g, x, y, 3.5);
    const f = (s) => h / 2 + [1, 3, 5].reduce((z, n) => z + ((h * 0.25) / n) * Math.sin(n * s), 0);
    path(
      g,
      [
        [x, y],
        [w * 0.52, f(t * 0.7)],
      ],
      DIM,
      1,
    );
    path(
      g,
      many(160, (u) => [w * (0.52 + 0.42 * u), f(t * 0.7 - u * 10)]),
      INK,
      1.8,
    );
  },
});
