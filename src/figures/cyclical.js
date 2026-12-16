import { DIM, INK, LINE, TAU, clamp, dot, ease, label, mix, path, ring } from './kit/draw.js';
import { createPlayer } from './kit/sound.js';

export const about = {
  label: 'A triangle of three notes stepping round a circle of twelve, with a ring of slots for the loop',
  caption:
    'The inner circle is the twelve notes. The loop is found by a depth-first search in which every voice moves one or two semitones and the last chord must lead back to the first. The search here uses major and minor triads only.',
  controls: [
    { id: 'length', type: 'choice', label: 'Chords in the loop', options: ['4', '6', '8', '12'], value: '6' },
    { id: 'shuffle', type: 'button', label: 'Shuffle' },
    { id: 'play', type: 'button', label: 'Play' },
  ],
};

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const SECONDS = 1.1;
const MOVE = [1, 2];

const inMotion = (a, b) => a.every((n, i) => Math.abs(n - b[i]) >= MOVE[0] && Math.abs(n - b[i]) <= MOVE[1]);

/* Major and minor triads in any voicing within a 12-semitone hand span, from C3 to C5. */
function allChords() {
  const shapes = ['0,4,7', '0,3,7'];
  const chords = [];
  for (let a = 48; a <= 72; a++)
    for (let b = a + 1; b <= a + 12; b++)
      for (let c = b + 1; c <= a + 12; c++) {
        const notes = [a, b, c];
        const triad = notes.some((root) =>
          shapes.includes(
            notes
              .map((n) => (n - root + 120) % 12)
              .sort((x, y) => x - y)
              .join(),
          ),
        );
        if (triad) chords.push(notes);
      }
  return chords;
}

const quality = (notes) => {
  for (const root of notes) {
    const set = notes
      .map((n) => (n - root + 120) % 12)
      .sort((x, y) => x - y)
      .join();
    if (set === '0,4,7') return NAMES[root % 12];
    if (set === '0,3,7') return `${NAMES[root % 12]}m`;
  }
  return '';
};

function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/* Depth-first search from a random start chord. Successors are shuffled, no chord repeats, and the last chord
   must be within one step of the first. Branches whose voices cannot get home in the steps left are cut. */
function findLoop(chords, length, seed) {
  const next = random(seed);
  const shuffle = (list) => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };
  const start = chords[Math.floor(next() * chords.length)];
  const loop = [start];
  let nodes = 0;
  const walk = () => {
    const last = loop[loop.length - 1];
    if (loop.length === length) return inMotion(last, start);
    for (const c of shuffle(chords.filter((c) => inMotion(last, c)))) {
      if (++nodes > 200000) return false;
      if (loop.includes(c)) continue;
      const left = length - loop.length;
      if (c.some((n, i) => Math.abs(n - start[i]) > left * MOVE[1])) continue;
      loop.push(c);
      if (walk()) return true;
      loop.pop();
    }
    return false;
  };
  return walk() ? loop : null;
}

export default ({ card }) => {
  const chords = allChords();
  let length = 6;
  let seed = 3;
  let loop;
  const search = () => {
    for (loop = null; !loop; seed++) loop = findLoop(chords, length, seed);
  };
  search();
  let pos = 0;
  let last = null;
  let origin = 0;
  let audioStart = 0;
  let scheduled = 0;
  const player = createPlayer((until) => {
    for (; ; scheduled++) {
      const when = audioStart + (scheduled - origin) * SECONDS;
      if (when >= until) return;
      loop[scheduled % loop.length].forEach((n) =>
        player.note(440 * 2 ** ((n - 69) / 12), when, SECONDS * 1.2, { gain: 0.1, type: 'triangle' }),
      );
    }
  });
  const place = (t) => {
    if (player.playing) pos = origin + (player.time - audioStart) / SECONDS;
    else {
      if (last !== null) pos += clamp(t - last, 0, 0.1) / SECONDS;
      last = t;
    }
    return pos;
  };
  return {
    set(id, value) {
      if (id === 'play') {
        if (player.playing) player.stop();
        else {
          player.start();
          origin = Math.ceil(pos);
          audioStart = player.time + 0.1 + (origin - pos) * SECONDS;
          scheduled = origin;
          last = null;
        }
        return;
      }
      if (id === 'length') length = Number(value);
      else seed++;
      search();
      pos = 0;
      origin = 0;
      if (player.playing) {
        audioStart = player.time + 0.1;
        scheduled = 0;
      }
    },
    read() {
      const i = Math.floor(pos) % loop.length;
      return `${player.playing ? 'Playing' : 'Chord'} ${i + 1} of ${loop.length}, ${quality(loop[i])}`;
    },
    draw(g, w, h, t, accent) {
      if (!card) player.watch(g.canvas);
      const p = place(t);
      const n = loop.length;
      const i = Math.floor(p) % n;
      const u = ease((p - Math.floor(p) - 0.6) / 0.4);
      const [cx, cy] = [w / 2, h / 2];
      const edge = Math.min(w / 2, h / 2) - (card ? 8 : 24);
      const R = edge / 1.45;
      const at = (pitch, r) => [
        cx + r * Math.cos((pitch / 12) * TAU - TAU / 4),
        cy + r * Math.sin((pitch / 12) * TAU - TAU / 4),
      ];
      ring(g, cx, cy, R, LINE, 1);
      for (let pc = 0; pc < 12; pc++) {
        dot(g, ...at(pc, R), card ? 2 : 3, DIM);
        if (!card)
          label(g, NAMES[pc], ...at(pc, R + 19).map((v, k) => v + (k ? 5 : 0)), { size: 14, color: DIM });
      }
      const now = loop[i];
      const to = loop[(i + 1) % n];
      path(
        g,
        [...to, to[0]].map((x) => at(x, R)),
        LINE,
        1,
      );
      const shape = now.map((a, v) => at(mix(a, to[v], u), R));
      g.fillStyle = accent;
      g.globalAlpha = 0.14;
      g.beginPath();
      shape.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.fill();
      g.globalAlpha = 1;
      path(g, [...shape, shape[0]], accent, card ? 1.8 : 2.4);
      for (const [x, y] of shape) dot(g, x, y, card ? 3.5 : 6, accent);
      const outer = edge;
      const slot = (k) => -TAU / 4 + ((k + 0.5) / n) * TAU;
      for (let k = 0; k < n; k++) {
        const [a, b] = [slot(k) + 0.1, slot(k + 1) - 0.1];
        g.strokeStyle = LINE;
        g.lineWidth = 1.2;
        g.beginPath();
        g.arc(cx, cy, outer, a, b > a ? b : b + TAU);
        g.stroke();
        dot(
          g,
          cx + outer * Math.cos(slot(k)),
          cy + outer * Math.sin(slot(k)),
          k === i ? (card ? 4 : 7) : card ? 2 : 4,
          k === i ? accent : INK,
        );
      }
    },
  };
};
