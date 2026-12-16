import { TAU, THETA, frac, dot } from './draw.js';
/* The fractional parts of n log2 3, spiralling outwards. */
export default (g, w, h, t) => {
  const r = Math.max(h * 0.62, w * 0.36),
    cx = w * 0.8,
    cy = h * 0.46;
  for (let n = 0; n < 520; n++) {
    const a = frac(n * THETA) * TAU - Math.PI / 2 + t * 0.012,
      d = r * (0.18 + 0.82 * Math.sqrt(n / 520)),
      glow = Math.max(0, Math.sin(t * 0.5 - n * 0.012)) ** 8;
    g.globalAlpha = 0.3 + 0.65 * glow;
    dot(g, cx + d * Math.cos(a), cy + d * Math.sin(a), 1.1 + 1.6 * glow, glow > 0.3 ? '#ffd9e8' : '#c9cec5');
  }
  g.globalAlpha = 1;
};
