import { DIM, INK, LINE, TAU, clamp, dot, path } from './kit/draw.js';

export const about = {
  label: 'A heart drawn with straight chords between pins on a circle',
  caption:
    'Each chord is picked greedily, as the one whose line crosses the most darkness still missing from the target. The project does this for a photo, and I use a heart here.',
  controls: [{ id: 'chords', type: 'range', label: 'Chords', min: 0, max: 1200, step: 20, value: 400 }],
};

const PINS = 100;
const GRID = 72;
const MAX = 1400;
const OPACITY = 0.14;
const SKIP = 8;

const inHeart = (x, y) => {
  const u = x * 2.4;
  const v = -y * 2.4 + 0.55;
  return Math.pow(u * u + v * v - 1, 3) - u * u * v * v * v <= 0;
};

const pin = (i) => [Math.cos((i / PINS) * TAU), Math.sin((i / PINS) * TAU)];

/* Greedy string art: from the current pin, take the chord with the highest mean residual, then lighten that residual. */
const solve = () => {
  const residual = new Float32Array(GRID * GRID);
  for (let j = 0; j < GRID; j++)
    for (let i = 0; i < GRID; i++)
      residual[j * GRID + i] = inHeart(((i + 0.5) / GRID) * 2 - 1, ((j + 0.5) / GRID) * 2 - 1) ? 1 : 0;
  const lines = new Map();
  const cells = (a, b) => {
    const key = a < b ? a * PINS + b : b * PINS + a;
    if (lines.has(key)) return lines.get(key);
    const [x0, y0] = pin(a);
    const [x1, y1] = pin(b);
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * GRID);
    const line = Array.from({ length: steps + 1 }, (_, s) => {
      const u = s / steps;
      const i = Math.floor(((x0 + (x1 - x0) * u + 1) / 2) * GRID);
      const j = Math.floor(((y0 + (y1 - y0) * u + 1) / 2) * GRID);
      return Math.min(GRID - 1, i) + Math.min(GRID - 1, j) * GRID;
    });
    lines.set(key, line);
    return line;
  };
  const chords = [];
  let at = 0;
  for (let n = 0; n < MAX; n++) {
    let best = -1;
    let bestScore = -1;
    for (let to = 0; to < PINS; to++) {
      const gap = Math.min((to - at + PINS) % PINS, (at - to + PINS) % PINS);
      if (gap < SKIP) continue;
      const line = cells(at, to);
      const score = line.reduce((sum, c) => sum + residual[c], 0) / line.length;
      if (score > bestScore) [best, bestScore] = [to, score];
    }
    for (const c of cells(at, best)) residual[c] = Math.max(0, residual[c] - OPACITY);
    chords.push([at, best]);
    at = best;
  }
  return chords;
};

/* The heart's edge, found by walking out from its middle along each angle. */
const outline = () => {
  const middle = [0, 0.05];
  return Array.from({ length: 121 }, (_, k) => {
    const a = (k / 120) * TAU;
    let [lo, hi] = [0, 1];
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (inHeart(middle[0] + mid * Math.cos(a), middle[1] + mid * Math.sin(a))) lo = mid;
      else hi = mid;
    }
    return [middle[0] + lo * Math.cos(a), middle[1] + lo * Math.sin(a)];
  });
};

let chords = null;
let edge = null;

export default ({ card }) => {
  let count = 400;
  return {
    set(id, value) {
      count = value;
    },
    read() {
      return `${count} chords between ${PINS} pins`;
    },
    draw(g, w, h, t, accent) {
      chords ??= solve();
      edge ??= outline();
      const n = card ? Math.floor(20 + 380 * (0.5 - 0.5 * Math.cos(t * 0.35))) : count;
      const r = Math.min(w, h) * (card ? 0.44 : 0.46);
      const [cx, cy] = [w / 2, h / 2];
      const spot = (i) => [cx + r * pin(i)[0], cy + r * pin(i)[1]];
      path(
        g,
        edge.map(([x, y]) => [cx + r * x, cy + r * y]),
        LINE,
        1.4,
      );
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = card ? 0.3 : 0.26;
      for (let k = 0; k < n; k++) path(g, [spot(chords[k][0]), spot(chords[k][1])], INK, card ? 0.6 : 0.8);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      if (n > 0 && !card) path(g, [spot(chords[n - 1][0]), spot(chords[n - 1][1])], accent, 2);
      for (let i = 0; i < PINS; i++) dot(g, ...spot(i), card ? 0.9 : 1.5, DIM);
    },
  };
};
