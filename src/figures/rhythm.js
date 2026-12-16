import { TAU, INK, DIM, LINE, dot, path, ring, many } from './kit/draw.js';

export default () => ({
  draw(g, w, h, t) {
    const r = h * 0.37,
      k = Math.floor(t * 4) % 16,
      on = (i) => (i * 5) % 16 < 5;
    ring(g, w / 2, h / 2, r, LINE);
    const P = (i) => [
      w / 2 + r * Math.cos((i * TAU) / 16 - Math.PI / 2),
      h / 2 + r * Math.sin((i * TAU) / 16 - Math.PI / 2),
    ];
    const s = many(15, (_, i) => i).filter(on);
    path(g, [...s, s[0]].map(P), DIM, 1.2);
    for (let i = 0; i < 16; i++) dot(g, ...P(i), on(i) ? (i === k ? 9 : 6) : 2.4, on(i) ? INK : DIM);
  },
});
