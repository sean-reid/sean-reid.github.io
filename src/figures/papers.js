import { TAU, THETA, INK, LINE, still, frac, dot, path, ring } from './draw.js';
/* A winning line from the paper on a 6 by 6 board, as player, row, column. B moves first. */
const PLAY = [
  ['B', 2, 2],
  ['W', 0, 0],
  ['B', 3, 2],
  ['W', 4, 4],
  ['B', 2, 1],
  ['W', 3, 1],
  ['B', 2, 3],
  ['W', 3, 3],
  ['B', 1, 2],
];
export default {
  presburger(g, w, h, t, c) {
    const r = h * 0.42,
      N = 24 + Math.floor((t * 3) % 60);
    ring(g, w / 2, h / 2, r, LINE);
    for (let n = 0; n <= N; n++) {
      const a = frac(n * THETA) * TAU - Math.PI / 2;
      dot(g, w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a), n === N ? 5.5 : 2.4, n === N ? c : INK);
    }
  },
  square(g, w, h, t, c) {
    const s = h * 0.88,
      x = (w - s) / 2,
      y = h * 0.06,
      q = s / 6,
      k = still ? 9 : Math.floor((t * 0.8) % 14),
      P = (r, j) => [x + (j + 0.5) * q, y + (r + 0.5) * q];
    for (let i = 0; i <= 6; i++) {
      path(
        g,
        [
          [x + i * q, y],
          [x + i * q, y + s],
        ],
        LINE,
        1,
      );
      path(
        g,
        [
          [x, y + i * q],
          [x + s, y + i * q],
        ],
        LINE,
        1,
      );
    }
    PLAY.slice(0, k).forEach(([p, r, j]) => {
      const [a, b] = P(r, j);
      p === 'B' ? dot(g, a, b, q * 0.33) : ring(g, a, b, q * 0.32, INK, 1.6);
    });
    if (k >= 9)
      for (const j of [1, 3]) {
        const [a, b] = P(1, j);
        g.setLineDash([5, 4]);
        g.strokeStyle = c;
        g.lineWidth = 2;
        g.strokeRect(a - q * 0.42, b - q * 0.42, q * 0.84, q * 0.84);
        g.setLineDash([]);
      }
  },
};
