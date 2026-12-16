import { DIM, INK, LINE, TAU, clamp, dot, label, many, path, ring, still } from './kit/draw.js';

export const about = {
  label:
    'A closed curve of temperature around a circle, a diameter with two end points, and a plot of the difference between the ends as the diameter turns',
  caption:
    'This is the one-dimensional case of the Borsuk-Ulam theorem. The difference between the two ends of a diameter flips sign after half a turn, so somewhere it is zero.',
  controls: [
    { id: 'turn', type: 'range', label: 'Turn the diameter, degrees', min: 0, max: 180, value: 25 },
    { id: 'find', type: 'button', label: 'Find the equal pair' },
  ],
};

/* A smooth temperature at angle a, in degrees Celsius. */
const temperature = (a) =>
  12 + 7 * Math.sin(a + 0.6) + 4 * Math.sin(2 * a - 1.1) + 2.5 * Math.cos(3 * a + 0.4);
const difference = (a) => temperature(a) - temperature(a + Math.PI);

/* Halves the interval [0, pi] where the difference changes sign, keeping the half that still does. */
function bisect(steps) {
  let [lo, hi] = [0, Math.PI];
  for (let i = 0; i < steps; i++) {
    const mid = (lo + hi) / 2;
    if (difference(lo) * difference(mid) <= 0) hi = mid;
    else lo = mid;
  }
  return [lo, hi];
}

export default ({ card }) => {
  let angle = (25 * Math.PI) / 180;
  let search = null;
  return {
    set(id, value) {
      if (id === 'turn') {
        angle = (value * Math.PI) / 180;
        search = null;
      } else search = { since: null };
    },
    values: () => ({ turn: Math.round((angle * 180) / Math.PI) }),
    read() {
      const [a, b] = [temperature(angle), temperature(angle + Math.PI)];
      return Math.abs(a - b) < 0.05
        ? `Both ends read ${a.toFixed(1)}, so the difference is zero`
        : `The ends read ${a.toFixed(1)} and ${b.toFixed(1)}, ${Math.abs(a - b).toFixed(1)} apart`;
    },
    draw(g, w, h, t, accent) {
      if (card) angle = (0.5 - 0.5 * Math.cos(t * 0.5)) * Math.PI;
      if (search) {
        search.since ??= t;
        const steps = still ? 30 : Math.min(30, Math.floor((t - search.since) / 0.35));
        const [lo, hi] = bisect(steps);
        angle = (lo + hi) / 2;
      }
      const tall = !card && w < 600;
      const size = tall ? Math.min(w, h * 0.5) : Math.min(w * 0.46, h);
      const cx = tall ? w / 2 : w * 0.25;
      const cy = tall ? size / 2 + 4 : h / 2;
      const base = size * 0.3;
      const swing = size * 0.0045;
      const rim = (a) => [
        cx + (base + swing * (temperature(a) - 12)) * Math.cos(a),
        cy - (base + swing * (temperature(a) - 12)) * Math.sin(a),
      ];
      ring(g, cx, cy, base, LINE, 1);
      path(
        g,
        many(180, (u) => rim(u * TAU)),
        INK,
        card ? 1.6 : 2,
      );
      const ends = [rim(angle), rim(angle + Math.PI)];
      path(g, ends, accent, card ? 1.6 : 2);
      dot(g, ...ends[0], card ? 3.5 : 6, accent);
      dot(g, ...ends[1], card ? 3.5 : 6, INK);
      if (card) {
        const px = w * 0.52;
        const pw = w * 0.42;
        const zero = cy;
        path(
          g,
          [
            [px, zero],
            [px + pw, zero],
          ],
          LINE,
          1,
        );
        path(
          g,
          many(80, (u) => [px + u * pw, zero - difference(u * Math.PI) * 4]),
          INK,
          1.6,
        );
        dot(g, px + (angle / Math.PI) * pw, zero - difference(angle) * 4, 3.5, accent);
        return;
      }

      const px = tall ? 44 : w * 0.54;
      const pw = tall ? w - 64 : w * 0.42;
      const top = tall ? size + 28 : 40;
      const ph = tall ? h - top - 40 : h - 100;
      const zero = top + ph / 2;
      const yOf = (v) => zero - clamp(v / 18, -1, 1) * (ph / 2);
      path(
        g,
        [
          [px, zero],
          [px + pw, zero],
        ],
        LINE,
        1.2,
      );
      path(
        g,
        many(120, (u) => [px + u * pw, yOf(difference(u * Math.PI))]),
        INK,
        2,
      );
      label(g, 'Difference between the ends', px, top - 14, { size: 14, color: DIM, align: 'left' });
      label(g, '0', px - 12, zero + 5, { size: 14, color: DIM, align: 'right' });
      label(g, '0°', px, top + ph + 24, { size: 14, color: DIM });
      label(g, '180°', px + pw, top + ph + 24, { size: 14, color: DIM });
      const x = px + (angle / Math.PI) * pw;
      path(
        g,
        [
          [x, top],
          [x, top + ph],
        ],
        LINE,
        1,
      );
      dot(g, x, yOf(difference(angle)), 6, accent);
    },
  };
};
