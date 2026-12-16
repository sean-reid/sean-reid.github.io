import { INK, DIM, LINE, still, label, path, dot } from './kit/draw.js';

const raised = (n) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const commas = (n) => n.toLocaleString('en-US');

/* 3 ** 30 is below 2 ** 53, so every value here is exact. */
const powers = Array.from({ length: 30 }, (_, i) => {
  const value = 3 ** (i + 1);
  const below = 2 ** Math.floor(Math.log2(value));
  return { n: i + 1, value, gap: Math.min(value - below, 2 * below - value) };
});

export const about = {
  label: 'The distance from each power of 3 to the nearest power of 2, rising unevenly',
  caption:
    "Each dot is a power of 3, and its height is the distance to the nearest power of 2, on a logarithmic scale. The chart stops at 3³⁰. That no later dot drops back below the line is a theorem, and a picture can't show it.",
  controls: [
    {
      id: 'distance',
      type: 'range',
      label: 'Distance, as a power of 10',
      min: 0,
      max: 6,
      step: 0.1,
      value: 2,
    },
  ],
};

export default () => {
  let distance = 100;
  let shown = 2;
  const last = () => powers.findLast((p) => p.gap <= distance);
  return {
    set(id, value) {
      distance = Math.round(10 ** value);
    },
    read: () =>
      `After ${commas(last().value)}, every power of 3 is more than ${commas(distance)} away from every power of 2`,
    draw(g, w, h, t, accent) {
      const left = 52;
      const bottom = h - 34;
      const y = (e) => bottom - (e / 14) * (bottom - 14);
      const x = (n) => left + 12 + ((n - 1) / 29) * (w - left - 26);
      shown += (Math.log10(distance) - shown) * (still ? 1 : 0.18);
      for (const e of [0, 3, 6, 9, 12]) {
        path(
          g,
          [
            [left, y(e)],
            [w, y(e)],
          ],
          LINE,
          1,
        );
        label(g, e ? '10' + raised(e) : '1', left - 12, y(e) + 5, { size: 14, color: DIM, align: 'right' });
      }
      for (const n of [1, 10, 20, 30])
        label(g, n > 1 ? '3' + raised(n) : '3', x(n), h - 8, { size: 14, color: DIM });
      path(
        g,
        [
          [left, y(shown)],
          [w, y(shown)],
        ],
        accent,
        2,
      );
      path(
        g,
        powers.map((p) => [x(p.n), y(Math.log10(p.gap))]),
        '#4a504b',
        1,
      );
      for (const p of powers) {
        dot(g, x(p.n), y(Math.log10(p.gap)), p === last() ? 7 : 4.5, p.gap <= distance ? accent : INK);
      }
    },
  };
};
