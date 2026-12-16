import { TAU, INK, DIM, rnd, dot } from './kit/draw.js';

export default () => ({
  draw(g, w, h) {
    for (let i = 0; i < 260; i++) {
      const k = i % 7,
        a = rnd(i) * TAU,
        r = h * 0.13 * Math.sqrt(rnd(i + 5));
      dot(
        g,
        w * (0.2 + 0.6 * rnd(k + 2)) + r * 1.5 * Math.cos(a),
        h * (0.2 + 0.6 * rnd(k + 40)) + r * Math.sin(a),
        1.3,
        k % 2 ? INK : DIM,
      );
    }
  },
});
