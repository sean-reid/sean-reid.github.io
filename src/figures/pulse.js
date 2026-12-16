import { INK, frac, path, many } from './kit/draw.js';

export default () => ({
  draw(g, w, h, t) {
    const f = (u) => {
      const x = frac(u * 3 - t * 0.4);
      return x < 0.1
        ? -0.08 * Math.sin(x * 31)
        : x > 0.2 && x < 0.24
          ? 0.12
          : x >= 0.24 && x < 0.3
            ? -0.75 * Math.sin((x - 0.24) * 52)
            : x >= 0.3 && x < 0.35
              ? 0.2
              : x > 0.5 && x < 0.65
                ? -0.13 * Math.sin((x - 0.5) * 21)
                : 0;
    };
    path(
      g,
      many(300, (u) => [w * (0.06 + 0.88 * u), h * (0.6 + 0.5 * f(u))]),
      INK,
      2,
    );
  },
});
