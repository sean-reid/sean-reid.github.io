import { DIM, LINE, label } from './kit/draw.js';

export const about = {
  label: 'A seven by seven crossword grid where each black square is mirrored by its opposite',
  caption:
    'Tap a square to make it a block, and its opposite across the centre changes with it. The count and the verdict follow the usual American rules.',
  controls: [
    { id: 'next', type: 'button', label: 'Next square' },
    { id: 'toggle', type: 'button', label: 'Block' },
    { id: 'reset', type: 'button', label: 'Reset' },
  ],
};

const N = 7;
const START = ['...#...', '...#...', '.......', '##...##', '.......', '...#...', '...#...'];
const fresh = () => START.map((row) => [...row].map((c) => c === '#'));
const CARD_BLOCKS = [
  [0, 3],
  [3, 0],
  [1, 1],
  [2, 5],
  [0, 0],
  [4, 2],
  [6, 4],
];

/* Every maximal run of white squares in a direction, as lists of [row, column]. */
const runs = (blocks) => {
  const out = [];
  for (const down of [false, true]) {
    for (let a = 0; a < N; a++) {
      let run = [];
      for (let b = 0; b <= N; b++) {
        const [r, c] = down ? [b, a] : [a, b];
        if (b < N && !blocks[r][c]) run.push([r, c, down]);
        else {
          if (run.length) out.push(run);
          run = [];
        }
      }
    }
  }
  return out;
};

const parts = (blocks) => {
  const seen = new Set();
  const groups = [];
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      if (blocks[r][c] || seen.has(r * N + c)) continue;
      const group = [];
      const todo = [[r, c]];
      seen.add(r * N + c);
      while (todo.length) {
        const [y, x] = todo.pop();
        group.push([y, x]);
        for (const [dy, dx] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const [ny, nx] = [y + dy, x + dx];
          if (ny < 0 || nx < 0 || ny >= N || nx >= N || blocks[ny][nx] || seen.has(ny * N + nx)) continue;
          seen.add(ny * N + nx);
          todo.push([ny, nx]);
        }
      }
      groups.push(group);
    }
  return groups;
};

const judge = (blocks) => {
  const all = runs(blocks);
  const words = all.filter((run) => run.length >= 3).length;
  const symmetric = blocks.every((row, r) => row.every((b, c) => b === blocks[N - 1 - r][N - 1 - c]));
  const short = all.filter((run) => run.length < 3);
  const groups = parts(blocks).sort((a, b) => b.length - a.length);
  const flagged = new Set([...short.flat(), ...groups.slice(1).flat()].map(([r, c]) => r * N + c));
  let verdict = 'a legal American grid';
  if (!symmetric) verdict = 'not legal, it is not symmetric';
  else if (!groups.length) verdict = 'not legal, there are no white squares';
  else if (short.length)
    verdict = `not legal, a ${['', 'one', 'two'][short[0].length]}-letter word is under three`;
  else if (groups.length > 1) verdict = 'not legal, the white squares are not connected';
  return { words, verdict, flagged };
};

export default ({ card }) => {
  let blocks = fresh();
  let cursor = 0;
  const flip = (index) => {
    const [r, c] = [Math.floor(index / N), index % N];
    blocks[r][c] = !blocks[r][c];
    blocks[N - 1 - r][N - 1 - c] = blocks[r][c];
  };
  return {
    set(id) {
      if (id === 'next') cursor = (cursor + 1) % (N * N);
      if (id === 'toggle') flip(cursor);
      if (id === 'reset') blocks = fresh();
    },
    read() {
      const { words, verdict } = judge(blocks);
      return `${words} words, ${verdict}`;
    },
    draw(g, w, h, t, accent) {
      let shown = blocks;
      if (card) {
        shown = fresh();
        const step = Math.floor(t / 1.2) % (CARD_BLOCKS.length * 2);
        const state = shown;
        const flipOn = (r, c) => {
          state[r][c] = !state[r][c];
          state[N - 1 - r][N - 1 - c] = state[r][c];
        };
        CARD_BLOCKS.slice(0, Math.min(step, CARD_BLOCKS.length * 2 - step)).forEach(([r, c]) => flipOn(r, c));
      }
      const cell = Math.min(w - 16, h - 16) / N;
      const x0 = (w - cell * N) / 2;
      const y0 = (h - cell * N) / 2;
      const { flagged } = judge(shown);
      const starts = new Map();
      for (const run of runs(shown)) {
        if (run.length < 2) continue;
        const [r, c] = run[0];
        if (!starts.has(r * N + c)) starts.set(r * N + c, starts.size + 1);
      }
      const order = [...starts.keys()].sort((a, b) => a - b);
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const [x, y] = [x0 + c * cell, y0 + r * cell];
          if (shown[r][c]) {
            g.fillStyle = card ? DIM : '#4a514b';
            g.fillRect(x + 1, y + 1, cell - 2, cell - 2);
            continue;
          }
          if (flagged.has(r * N + c)) {
            g.globalAlpha = 0.35;
            g.fillStyle = accent;
            g.fillRect(x + 1, y + 1, cell - 2, cell - 2);
            g.globalAlpha = 1;
          }
          g.strokeStyle = LINE;
          g.lineWidth = 1.4;
          g.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
          const number = order.indexOf(r * N + c) + 1;
          if (!card && number)
            label(g, String(number), x + 4, y + 16, { size: 14, color: DIM, align: 'left' });
        }
      }
      if (!card) {
        const [r, c] = [Math.floor(cursor / N), cursor % N];
        g.strokeStyle = accent;
        g.lineWidth = 3;
        g.strokeRect(x0 + c * cell + 2, y0 + r * cell + 2, cell - 4, cell - 4);
      }
    },
    point(kind, x, y, w, h) {
      if (kind !== 'down') return;
      const cell = Math.min(w - 16, h - 16) / N;
      const c = Math.floor((x - (w - cell * N) / 2) / cell);
      const r = Math.floor((y - (h - cell * N) / 2) / cell);
      if (r < 0 || c < 0 || r >= N || c >= N) return;
      cursor = r * N + c;
      flip(cursor);
    },
  };
};
