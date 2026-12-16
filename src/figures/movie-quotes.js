import { DIM, INK, LINE, dot, path, ring, rnd } from './kit/draw.js';

export const about = {
  label: 'A field of lines with one target and two decoys chosen by how near they sit',
  caption:
    "Each point is a line from some other film, and the nearest ones read most like the target. The positions are made up, but the choice is the project's: rank by distance, then take the decoys from the band you set.",
  controls: [{ id: 'difficulty', type: 'range', label: 'Difficulty', min: 0, max: 100, step: 1, value: 50 }],
};

const COUNT = 60;
const ordinal = (n) =>
  `${n}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10 < 4 ? n % 10 : 0]}`;
const BANDS = ['Easy', 'Medium', 'Hard'];

/* Seeded dart throwing, so points keep a minimum spacing and stay clear of the centre target. */
const fields = new Map();
const scatter = (w, h, pad, gap) => {
  const key = `${w}x${h}x${gap}`;
  if (fields.has(key)) return fields.get(key);
  const spots = [];
  for (let n = 0; spots.length < COUNT - 1 && n < 4000; n++) {
    const p = [pad + rnd(n * 2 + 3) * (w - 2 * pad), pad + rnd(n * 2 + 4) * (h - 2 * pad)];
    const near = (q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < gap;
    if (!near([w / 2, h / 2]) && !spots.some(near)) spots.push(p);
  }
  fields.set(key, spots);
  return spots;
};

export default ({ card }) => {
  let difficulty = 0.5;
  let picked = [1, 2];
  let total = COUNT - 1;
  const bandOf = (d) => BANDS[Math.min(2, Math.floor(d * 3))];
  return {
    set(id, value) {
      difficulty = value / 100;
    },
    read() {
      return `${bandOf(difficulty)}: the decoys are the ${ordinal(picked[0])} and ${ordinal(picked[1])} nearest of ${total} lines`;
    },
    draw(g, w, h, t, accent) {
      const live = card ? 0.5 + 0.5 * Math.sin(t * 0.5) : difficulty;
      const cx = w / 2;
      const cy = h / 2;
      const pad = card ? 12 : 22;
      const spots = scatter(w, h, pad, card ? 18 : 30);
      total = spots.length;
      const order = spots
        .map((p, i) => ({ i, d: Math.hypot(p[0] - cx, p[1] - cy) }))
        .sort((a, b) => a.d - b.d);
      const first = Math.round((1 - live) * (order.length - 2));
      const chosen = [first, first + 1].map((r) => order[r]);
      picked = [first + 1, first + 2];
      const wobble = (i) => [Math.sin(t * 0.6 + i) * 1.6, Math.cos(t * 0.5 + i * 1.7) * 1.6];
      const at = (i) => [spots[i][0] + wobble(i)[0], spots[i][1] + wobble(i)[1]];
      if (chosen[1].d < h / 2 - 4) ring(g, cx, cy, chosen[1].d, LINE, 1);
      spots.forEach((_, i) => dot(g, ...at(i), card ? 2 : 3.2, DIM));
      for (const { i } of chosen) {
        path(g, [[cx, cy], at(i)], INK, card ? 1.4 : 1.8);
        dot(g, ...at(i), card ? 4 : 6, INK);
      }
      dot(g, cx, cy, card ? 6 : 10, accent);
    },
  };
};
