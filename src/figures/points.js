import { INK, DIM, dot, path, many } from './kit/draw.js';

export default () => ({
  draw(g, w, h) {
    const q = h / 8,
      x0 = w / 2,
      y0 = h / 2;
    for (let i = -6; i <= 6; i++) for (let j = -3; j <= 3; j++) dot(g, x0 + i * q, y0 + j * q, 1.4, DIM);
    const f = (x) => (x ** 3 - 7 * x) / 6;
    path(
      g,
      many(90, (u) => {
        const x = -3.35 + 6.7 * u;
        return [x0 + x * q, y0 - f(x) * q];
      }),
      INK,
      2,
    );
    [-3, -2, -1, 0, 1, 2, 3].forEach((x) => {
      if (Number.isInteger(f(x))) dot(g, x0 + x * q, y0 - f(x) * q, 5);
    });
  },
});
