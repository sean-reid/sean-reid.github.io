import { TAU, THETA, INK, LINE, frac, dot, ring } from './kit/draw.js';

export default () => ({
  draw(g, w, h, t, c) {
    const r = h * 0.42,
      N = 24 + Math.floor((t * 3) % 60);
    ring(g, w / 2, h / 2, r, LINE);
    for (let n = 0; n <= N; n++) {
      const a = frac(n * THETA) * TAU - Math.PI / 2;
      dot(g, w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a), n === N ? 5.5 : 2.4, n === N ? c : INK);
    }
  },
});
