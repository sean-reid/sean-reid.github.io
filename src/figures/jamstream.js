import { INK, frac, path, many } from './kit/draw.js';

export default () => ({
  draw(g, w, h, t, c) {
    [0, 1, 2, 3].forEach((i) =>
      path(
        g,
        many(140, (u) => [
          w * (0.08 + 0.84 * u),
          h * (0.2 + 0.2 * i) +
            h *
              0.085 *
              Math.sin(u * 30 - t * 3 - i * 0.35) *
              Math.exp(-(((u - frac(t * 0.12) * 1.5 + 0.25 - i * 0.012) / 0.16) ** 2)),
        ]),
        i ? INK : c,
        i ? 1.4 : 2.4,
      ),
    );
  },
});
