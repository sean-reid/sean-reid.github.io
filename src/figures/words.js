import { TAU, INK, DIM, rnd, dot, path } from './kit/draw.js';

export default () => ({
  draw(g, w, h, t) {
    const N = 150,
      P = (i) => {
        const z = i < 46,
          r = h * (z ? 0.17 * Math.sqrt(rnd(i)) : 0.26 + 0.2 * rnd(i + 9)),
          a = rnd(i * 3 + 1) * TAU + t * (z ? 0.05 : 0.02);
        return [w / 2 + r * Math.cos(a) * 1.25, h / 2 + r * Math.sin(a)];
      };
    g.globalAlpha = 0.22;
    for (let i = 0; i < N; i++) {
      path(g, [P(i), P(Math.floor(rnd(i + 70) * 46))], INK, 0.8);
    }
    g.globalAlpha = 1;
    for (let i = 0; i < N; i++) dot(g, ...P(i), i < 46 ? 2 : 1.4, i < 46 ? INK : DIM);
  },
});
