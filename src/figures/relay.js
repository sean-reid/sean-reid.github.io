import { INK, ease, mix, path, ring, many } from './kit/draw.js';
import { weave } from './kit/weave.js';

export default () => ({
  draw(g, w, h, t, c) {
    const r = h * 0.44,
      m = ease(0.5 - 0.75 * Math.cos(t * 0.35));
    g.globalAlpha = 0.55;
    for (let i = 0; i < 90; i++)
      path(
        g,
        many(26, (u) => {
          const [a, b] = weave(i, 90, u, 1, t),
            [d, e] = weave(i, 90, u, 3, t);
          return [w / 2 + r * mix(a, d, m), h / 2 + r * mix(b, e, m)];
        }),
        c,
        0.8,
      );
    g.globalAlpha = 1;
    ring(g, w / 2, h / 2, r, INK, 1.2);
  },
});
