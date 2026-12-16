import { DIM, INK, LINE, clamp, dot, label, path } from './kit/draw.js';

const CROWDS = {
  'Round numbers': [10, 20, 25, 30, 50, 75, 80, 100],
  'Evenly spread': [10, 30, 50, 70, 90],
  'Middle crowd': [40, 45, 50, 55, 60],
};

export const about = {
  label:
    'A number line from 1 to 100 with other players guesses marked above it and the stretch you would win drawn along it',
  caption:
    'The closest guess to the hidden number wins, and a tie splits the win. The other guesses are fixed examples, and your stretch is counted exactly over all 100 numbers.',
  height: 260,
  controls: [
    { id: 'guess', type: 'range', label: 'Your guess', min: 1, max: 100, value: 38 },
    {
      id: 'crowd',
      type: 'choice',
      label: 'Other players',
      options: Object.keys(CROWDS),
      value: 'Round numbers',
    },
  ],
};

/* The share of the 100 hidden numbers each guess wins, ties split evenly. */
function shares(guesses) {
  const won = guesses.map(() => 0);
  for (let n = 1; n <= 100; n++) {
    const gap = guesses.map((g) => Math.abs(g - n));
    const closest = Math.min(...gap);
    const tied = gap.filter((d) => d === closest).length;
    gap.forEach((d, i) => d === closest && (won[i] += 1 / tied));
  }
  return won;
}
const winsOf = (mine, others) => shares([mine, ...others])[0];
const fmt = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(1));

export default ({ card }) => {
  let others = CROWDS['Round numbers'];
  let mine = 38;
  return {
    set(id, value) {
      if (id === 'guess') mine = value;
      if (id === 'crowd') others = CROWDS[value];
    },
    read() {
      const options = Array.from({ length: 100 }, (_, i) => i + 1).filter((n) => !others.includes(n));
      const top = options.reduce((a, b) => (winsOf(b, others) > winsOf(a, others) ? b : a));
      return `Guess ${mine} wins ${fmt(winsOf(mine, others))} of the 100 numbers. The best free guess is ${top}, which wins ${fmt(winsOf(top, others))}`;
    },
    draw(g, w, h, t, accent) {
      const guess = card ? Math.round(50 + 48 * Math.sin(t * 0.3)) : mine;
      const [x0, x1] = [card ? 12 : 28, w - (card ? 12 : 28)];
      const at = (n) => x0 + ((n - 1) / 99) * (x1 - x0);
      const y = card ? h * 0.6 : h * 0.56;
      path(
        g,
        [
          [x0, y],
          [x1, y],
        ],
        LINE,
        1.6,
      );
      if (!card)
        for (const n of [1, 25, 50, 75, 100]) {
          path(
            g,
            [
              [at(n), y],
              [at(n), y + 8],
            ],
            DIM,
            1.4,
          );
          label(g, String(n), at(n), y + 30, { size: 14, color: DIM });
        }
      const all = [...others, guess].sort((a, b) => a - b);
      for (let i = 1; i < all.length; i++) {
        const mid = (all[i - 1] + all[i]) / 2;
        path(
          g,
          [
            [at(mid), y - 6],
            [at(mid), y + 6],
          ],
          DIM,
          1.2,
        );
      }
      for (let n = 1; n <= 100; n++) {
        const gap = [...others, guess].map((q) => Math.abs(q - n));
        const closest = Math.min(...gap);
        if (Math.abs(guess - n) !== closest) continue;
        const tied = gap.filter((d) => d === closest).length;
        g.globalAlpha = tied > 1 ? 0.5 : 1;
        path(
          g,
          [
            [at(n) - (x1 - x0) / 198, y],
            [at(n) + (x1 - x0) / 198, y],
          ],
          accent,
          card ? 5 : 8,
        );
      }
      g.globalAlpha = 1;
      for (const q of others) {
        path(
          g,
          [
            [at(q), y - 6],
            [at(q), y - (card ? 22 : 30)],
          ],
          DIM,
          1.4,
        );
        dot(g, at(q), y - (card ? 22 : 30), card ? 3.5 : 5, INK);
      }
      const top = y - (card ? 44 : 64);
      path(
        g,
        [
          [at(guess), y - 6],
          [at(guess), top],
        ],
        accent,
        2,
      );
      dot(g, at(guess), top, card ? 5 : 7, accent);
      if (!card) label(g, String(guess), clamp(at(guess), 24, w - 24), top - 14, { size: 18, color: accent });
    },
  };
};
