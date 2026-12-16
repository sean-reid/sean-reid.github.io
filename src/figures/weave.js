import { TAU, mix, rnd } from './draw.js';
/* Point u along relay strand i of n. State 1 is the tangle, any other state the ordered cardioid. */
export function weave(i, n, u, s, t) {
  const a = i / n,
    lane = (a - 0.5) * 1.7,
    r = (k) => rnd(i * 3.1 + k);
  if (s === 1) {
    const x = Math.sin(TAU * (u * (0.35 + 0.6 * r(1)) + r(2)) + t * 0.12),
      y = Math.sin(TAU * (u * (0.35 + 0.6 * r(3)) + r(4)) - t * 0.1),
      c = Math.cos(a * TAU),
      d = Math.sin(a * TAU),
      X = 0.9 * x * Math.sqrt(1 - (y * y) / 2),
      Y = 0.9 * y * Math.sqrt(1 - (x * x) / 2);
    return [X * c - Y * d, X * d + Y * c];
  }
  const p = a * TAU + Math.PI + t * 0.02,
    q = 2 * a * TAU + Math.PI + t * 0.02;
  return [mix(Math.cos(p), Math.cos(q), u), mix(Math.sin(p), Math.sin(q), u)];
}
