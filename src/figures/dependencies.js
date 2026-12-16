import { DIM, INK, LINE, label, rnd, still } from './kit/draw.js';

const SIZE = 100;
const STEP = 0.07;

export const about = {
  label: 'Two grids of one hundred squares, tested one at a time on the left and by halving on the right',
  caption:
    'A few of the hundred squares are needed for the build to pass. The left grid removes one square per test, and the right grid removes half of the remaining range per test and narrows down.',
  height: 300,
  controls: [
    { id: 'needed', type: 'range', label: 'Squares needed', min: 1, max: 10, value: 4 },
    { id: 'again', type: 'button', label: 'New grid' },
  ],
};

const chooseNeeded = (count, seed) => {
  const needed = new Set();
  for (let k = 0; needed.size < count; k++) needed.add(Math.floor(rnd(seed * 97 + k) * SIZE));
  return needed;
};

/* One test per step: remove the given squares, then the build passes only if none of them was needed. */
const passes = (needed, removed) => [...removed].every((i) => !needed.has(i));

const everythingBut = (found) => new Set([...Array(SIZE).keys()].filter((i) => !found.has(i)));

/* Tests each square alone: remove it, and keep it only if the build breaks. */
function oneAtATime(needed) {
  const tests = [];
  const found = new Set();
  const done = new Set();
  for (let i = 0; i < SIZE; i++) {
    tests.push({ testing: [i], found: new Set(found), done: new Set(done) });
    if (passes(needed, [i])) done.add(i);
    else found.add(i);
  }
  return { tests, final: { found, done: everythingBut(found) } };
}

/* Finds each needed square by removing the left half of a range and seeing whether the build still passes. */
function halving(needed) {
  const tests = [];
  const found = new Set();
  const done = new Set();
  while (found.size < needed.size) {
    let [lo, hi] = [0, SIZE - 1];
    while (found.has(lo)) lo++;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      const removed = Array.from({ length: mid - lo + 1 }, (_, k) => lo + k).filter((i) => !found.has(i));
      tests.push({ testing: removed, found: new Set(found), done: new Set(done) });
      if (passes(needed, removed)) {
        removed.forEach((i) => done.add(i));
        lo = mid + 1;
      } else hi = mid;
    }
    found.add(lo);
  }
  return { tests, final: { found, done: everythingBut(found) } };
}

export default ({ card }) => {
  let count = 4;
  let seed = 1;
  let since = null;
  let plan = null;
  const build = (n, s) => {
    const needed = chooseNeeded(n, s);
    return { needed, runs: [oneAtATime(needed), halving(needed)] };
  };
  const current = () => (plan ??= build(count, seed));
  return {
    set(id, value) {
      if (id === 'needed') count = value;
      else seed++;
      plan = null;
      since = null;
    },
    read() {
      const [slow, fast] = current().runs;
      return `One at a time takes ${slow.tests.length} tests, halving takes ${fast.tests.length}`;
    },
    draw(g, w, h, t, accent) {
      since ??= t;
      let run = current();
      let clock = still ? 1e3 : t - since;
      if (card) {
        const lap = Math.floor(t / 9);
        run = build(4, lap + 1);
        clock = t - lap * 9;
      }
      const gridSize = Math.min(card ? (w - 30) / 2 : (w - 36) / 2, card ? h * 0.86 : h - 90);
      const pitch = gridSize / 10;
      const top = card ? (h - gridSize) / 2 : 30;
      ['One at a time', 'Halving'].forEach((name, side) => {
        const { tests, final } = run.runs[side];
        const index = Math.min(tests.length, Math.floor(clock / STEP));
        const finished = index >= tests.length;
        const step = finished ? { ...final, testing: [] } : tests[index];
        const gap = card ? 10 : Math.min(80, (w - 2 * gridSize) / 2);
        const left = (w - 2 * gridSize - gap) / 2 + side * (gridSize + gap);
        for (let i = 0; i < SIZE; i++) {
          const x = left + (i % 10) * pitch + pitch / 2;
          const y = top + Math.floor(i / 10) * pitch + pitch / 2;
          const half = pitch * 0.38;
          const isFound = step.found.has(i);
          const isDone = step.done.has(i);
          const isTested = step.testing.includes(i);
          g.fillStyle = isFound ? accent : isTested ? INK : isDone ? LINE : DIM;
          g.globalAlpha = isFound || isTested ? 1 : isDone ? 0.5 : 0.7;
          const s = isDone ? half * 0.5 : half;
          g.fillRect(x - s, y - s, 2 * s, 2 * s);
        }
        g.globalAlpha = 1;
        if (card) return;
        label(g, name, left + gridSize / 2, top - 10, { size: 16 });
        label(g, `${finished ? index : index + 1} tests`, left + gridSize / 2, top + gridSize + 28, {
          size: 16,
          color: DIM,
        });
      });
    },
  };
};
