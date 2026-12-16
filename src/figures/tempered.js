import { INK, DIM, still, rnd, clamp, ease, label, path, dot } from './kit/draw.js';

const SONGS = [2000, 900, 520, 340, 240, 170, 120, 90, 64, 46, 34, 25, 18, 13, 10, 8, 6, 5, 4, 3, 2, 2, 1, 1];
const SPINS = 60;

export const about = {
  label: 'Artists in order of catalog size, with a column showing how likely each one is to be drawn',
  caption:
    'One level of the walk, with a made-up set of 24 artists, who have from 2,000 songs down to one. Randomify uses 0.4 at every level.',
  controls: [
    { id: 'alpha', type: 'range', label: 'Exponent', min: 0, max: 1, step: 0.05, value: 0.4 },
    { id: 'spin', type: 'button', label: `Draw ${SPINS}` },
  ],
};

export default () => {
  let alpha = 0.4;
  let round = 0;
  let since = null;
  const chances = () => {
    const weights = SONGS.map((n) => n ** alpha);
    const total = weights.reduce((a, b) => a + b);
    return weights.map((x) => x / total);
  };
  const draws = (p) =>
    Array.from({ length: round ? SPINS : 0 }, (_, i) => {
      let r = rnd(round * 97 + i * 1.7);
      const found = p.findIndex((x) => (r -= x) < 0);
      return found < 0 ? p.length - 1 : found;
    });
  return {
    set(id, value) {
      if (id === 'alpha') alpha = value;
      else round++;
      since = null;
    },
    read() {
      const p = chances();
      const ratio = Math.round(p[0] / p.at(-1));
      const compare =
        ratio === 1 ? 'is as likely as' : `is ${ratio.toLocaleString('en-US')} times as likely as`;
      const heard = round ? ` ${SPINS} draws reach ${new Set(draws(p)).size} artists.` : '';
      return `The artist with 2,000 songs ${compare} one with a single song.${heard}`;
    },
    draw(g, w, h, t, accent) {
      since ??= t;
      const p = chances();
      const gap = w / p.length;
      const base = h * 0.62;
      const scale = Math.min((base - 30) / p[0], (base - 30) / 0.2);
      const x = (i) => (i + 0.5) * gap;
      p.forEach((chance, i) =>
        path(
          g,
          [
            [x(i), base],
            [x(i), base - Math.max(2, chance * scale)],
          ],
          INK,
          Math.min(12, gap * 0.5),
        ),
      );
      const landed = p.map(() => 0);
      const size = Math.min(gap * 0.36, 5.5);
      draws(p).forEach((i, k) => {
        const age = still ? 1 : clamp(ease((t - since - k * 0.012) / 0.4));
        const depth = landed[i]++;
        const perColumn = Math.floor((h - base - 44) / (size * 2.2));
        const shift = Math.floor(depth / perColumn) * size * 2.2;
        const target = base + 16 + (depth % perColumn) * size * 2.2;
        if (age > 0) dot(g, x(i) + shift, base + (target - base) * age, size, accent);
      });
      label(g, '2,000 songs', 0, h - 6, { size: 15, align: 'left', color: DIM });
      label(g, '1 song', w, h - 6, { size: 15, align: 'right', color: DIM });
    },
  };
};
