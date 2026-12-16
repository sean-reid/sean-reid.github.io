import { TAU, mix, dot, path, many } from './kit/draw.js';

export default () => ({
  draw(g, w, h) {
    const a = [w * 0.25, h * 0.6],
      b = [w * 0.7, h * 0.68],
      cv = (p, q, k) =>
        many(40, (u) => [
          mix(p[0], q[0], u) + k * w * 0.1 * Math.sin(u * TAU),
          mix(p[1], q[1], u) - Math.abs(k) * h * 0.5 * Math.sin(u * Math.PI),
        ]);
    path(g, cv(a, b, 0.9));
    path(g, cv(a, b, -0.2));
    path(
      g,
      many(50, (u) => [b[0] + w * 0.13 * Math.sin(u * TAU), b[1] + h * 0.13 * (1 - Math.cos(u * TAU))]),
    );
    [a, b, [w * 0.475, h * 0.19], [w * 0.475, h * 0.54], [b[0], b[1] + h * 0.26]].forEach((p) =>
      dot(g, ...p, 5),
    );
  },
});
