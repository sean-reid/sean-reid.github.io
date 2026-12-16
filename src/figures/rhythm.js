import { DIM, INK, LINE, dot, label, path } from './kit/draw.js';
import { createPlayer } from './kit/sound.js';

export const about = {
  label: 'Three chains in a stack, with the four drum patterns the lowest chain chooses between',
  caption:
    'The top dots are one chain, and it picks which chain plays below it. That chain picks the next of four patterns, and line thickness is its chance. The patterns here are all eight steps long.',
  controls: [
    { id: 'play', type: 'button', label: 'Play' },
    { id: 'again', type: 'button', label: 'Another pattern' },
  ],
};

const VOICES = ['kick', 'snare', 'hat', 'perc'];
const TEMPLATE = [
  [
    [0.6, 0.05, 0.23, 0.12],
    [0.7, 0.1, 0.15, 0.05],
    [0.76, 0.1, 0.1, 0.04],
    [0.82, 0.08, 0.07, 0.03],
  ],
  [
    [0.6, 0.14, 0.18, 0.08],
    [0.55, 0.2, 0.2, 0.05],
    [0.7, 0.12, 0.12, 0.06],
    [0.8, 0.1, 0.06, 0.04],
  ],
  [
    [0.2, 0.25, 0.4, 0.15],
    [0.15, 0.3, 0.4, 0.15],
    [0.15, 0.3, 0.35, 0.2],
    [0.2, 0.3, 0.4, 0.1],
  ],
  [
    [0.6, 0.15, 0.2, 0.05],
    [0.5, 0.25, 0.2, 0.05],
    [0.6, 0.15, 0.2, 0.05],
    [0.7, 0.1, 0.15, 0.05],
  ],
];
const STEPS = 8;
const ATOMS = 4;
const NODES = 3;
const DWELL = 4;
const LEVEL = [0.45, 0.8, 0.9, 1];
const BPM = 112;
const STEP = 60 / BPM / 2;

function hash(...ints) {
  let h = 0x9e3779b9;
  for (const v of ints) {
    h = (h ^ (v >>> 0)) >>> 0;
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
    h = (h ^ (h >>> 16)) >>> 0;
  }
  return h;
}
const uniform = (...ints) => hash(...ints) / 4294967296;
const normal = (row) => row.map((v) => v / row.reduce((s, x) => s + x, 0));
const pick = (row, u) => {
  let acc = 0;
  for (let i = 0; i < row.length; i++) if (u * row.reduce((s, x) => s + x, 0) < (acc += row[i])) return i;
  return row.length - 1;
};
/* A matrix that tends to stay put, as in the project. */
const sticky = (n, seed, stay) =>
  Array.from({ length: n }, (_, i) => {
    const off = Array.from({ length: n }, (_, j) => (i === j ? 0 : uniform(seed, i, j) ** 2 + 0.02));
    const sum = off.reduce((s, x) => s + x, 0);
    return off.map((v, j) => (i === j ? stay : (v / sum) * (1 - stay)));
  });

function makePiece(seed) {
  const atoms = Array.from({ length: ATOMS }, (_, a) =>
    VOICES.map((_, v) => {
      const chain = TEMPLATE[v].map((row, from) =>
        normal(row.map((p, to) => p * (1 + 0.35 * (2 * uniform(seed, a, v, from, to) - 1)))),
      );
      let state = 0;
      return Array.from(
        { length: STEPS },
        (_, i) => (state = pick(chain[state], uniform(seed, a, v, 99, i))),
      );
    }),
  );
  return {
    seed,
    atoms,
    nodes: Array.from({ length: NODES }, (_, n) => sticky(ATOMS, hash(seed, 7, n), 0.3)),
    root: sticky(NODES, hash(seed, 8), 0.5),
    states: [],
  };
}

/* One state per bar. Dwell counts bars on the current node, then the root chain moves. */
function stateAt(piece, bar) {
  const { states } = piece;
  while (states.length <= bar) {
    const t = states.length;
    if (!t) {
      states.push({
        node: Math.floor(uniform(piece.seed, 0, 1) * NODES),
        atom: Math.floor(uniform(piece.seed, 0, 0) * ATOMS),
        count: 0,
      });
      continue;
    }
    const last = states[t - 1];
    const roll = last.count + 1 >= DWELL;
    const node = roll ? pick(piece.root[last.node], uniform(piece.seed, t, 1)) : last.node;
    states.push({
      node,
      atom: pick(piece.nodes[node][last.atom], uniform(piece.seed, t, 0)),
      count: roll ? 0 : last.count + 1,
    });
  }
  return states[bar];
}

export default ({ card }) => {
  let piece = makePiece(7);
  let base = 0;
  let began = 0;
  const player = createPlayer((until) => {
    for (;;) {
      const step = Math.ceil((scheduled - began) / STEP);
      const when = began + step * STEP;
      if (when >= until) return;
      scheduled = when + 1e-6;
      const bar = Math.floor((base + step) / STEPS);
      const atom = piece.atoms[stateAt(piece, bar).atom];
      atom.forEach((hits, v) => {
        const strength = hits[(base + step) % STEPS];
        if (strength) player.drum(VOICES[v], when, [0, 0.25, 0.6, 1][strength]);
      });
    }
  });
  let scheduled = 0;
  const position = (t) => (card ? t / STEP : player.playing ? base + (player.time - began) / STEP : base);
  return {
    set(id) {
      if (id === 'play') {
        if (player.playing) {
          base = position();
          player.stop();
        } else {
          player.start();
          began = player.time + 0.08;
          scheduled = began;
        }
      } else {
        const wasPlaying = player.playing;
        player.stop();
        piece = makePiece(piece.seed * 31 + 11);
        base = 0;
        if (wasPlaying) {
          player.start();
          began = player.time + 0.08;
          scheduled = began;
        }
      }
    },
    read() {
      const bar = Math.max(0, Math.floor(position() / STEPS));
      const s = stateAt(piece, Math.max(0, bar));
      return player.playing
        ? `Bar ${bar + 1}, chain ${s.node + 1} chose pattern ${s.atom + 1}`
        : 'Press Play to walk the chain';
    },
    draw(g, w, h, t, accent) {
      if (!card) player.watch(g.canvas);
      const pos = Math.max(0, position(t));
      const bar = Math.floor(pos / STEPS);
      const step = Math.floor(pos % STEPS);
      const live = card || player.playing;
      const now = stateAt(piece, bar);
      const next = stateAt(piece, bar + 1);
      const tw = Math.min(w * 0.2, 170);
      const cell = tw / STEPS;
      const atomX = (a) => w / 2 + (a - (ATOMS - 1) / 2) * Math.min(w * 0.235, 200);
      const nodeX = (n) => w / 2 + (n - (NODES - 1) / 2) * Math.min(w * 0.2, 150);
      const nodeY = h * 0.22;
      const atomY = h * 0.62;
      const row = piece.nodes[next.node][now.atom];
      for (let n = 0; n < NODES; n++) {
        const [x, y] = [nodeX(n), nodeY];
        dot(g, x, y, card ? 5 : 9, n === now.node ? accent : LINE);
        if (n === next.node && live)
          path(
            g,
            [
              [x, y + 14],
              [x, y + 20],
            ],
            LINE,
            1,
          );
      }
      for (let a = 0; a < ATOMS; a++) {
        const chosen = a === next.atom && live;
        path(
          g,
          [
            [nodeX(next.node), nodeY + 12],
            [atomX(a), atomY - cell * 3],
          ],
          chosen ? accent : LINE,
          0.8 + row[a] * 6,
        );
      }
      for (let a = 0; a < ATOMS; a++) {
        const current = a === now.atom;
        piece.atoms[a].forEach((hits, v) =>
          hits.forEach((strength, i) => {
            const x = atomX(a) + (i - (STEPS - 1) / 2) * cell;
            const y = atomY + (v - 1.5) * cell;
            const lit = current && live && i === step;
            if (!strength) return dot(g, x, y, 1, LINE);
            dot(
              g,
              x,
              y,
              cell * [0, 0.16, 0.26, 0.4][strength] * (lit ? 1.2 : 1),
              lit ? accent : current ? INK : DIM,
            );
          }),
        );
      }
      if (!card) {
        for (let a = 0; a < ATOMS; a++)
          label(g, `${a + 1}`, atomX(a), atomY + cell * 3.2 + 22, {
            size: 14,
            color: a === now.atom ? INK : DIM,
          });
      }
    },
  };
};
