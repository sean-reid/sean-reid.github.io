import { DIM, INK, LINE, clamp, ease, label, mix, path } from './kit/draw.js';

export const about = {
  label: 'A drawn mouth moving through the mouth shapes of a word, with three words to choose from',
  caption:
    "A schematic mouth says one of three words, using the project's sound to mouth shape table. Words that share their shapes look the same, so some sets cannot be told apart.",
  controls: [
    { id: '0', type: 'button', label: 'Word 1' },
    { id: '1', type: 'button', label: 'Word 2' },
    { id: '2', type: 'button', label: 'Word 3' },
    { id: 'another', type: 'button', label: 'Another' },
  ],
};

/* Shapes from the project's phoneme table: width, opening, how round, and what shows inside. */
const SHAPES = {
  rest: { w: 0.72, o: 0, p: 1 },
  m: { w: 0.8, o: 0, p: 1 },
  f: { w: 0.85, o: 0.12, p: 1.2, teeth: 1, lip: 1 },
  t: { w: 0.85, o: 0.2, p: 1.1, teeth: 1, tongue: 0 },
  d: { w: 0.85, o: 0.18, p: 1.1, teeth: 1, tongue: 1 },
  l: { w: 0.8, o: 0.28, p: 1, tongue: 1 },
  s: { w: 1, o: 0.1, p: 1.4, teeth: 1 },
  c: { w: 0.55, o: 0.28, p: 0.55 },
  k: { w: 0.8, o: 0.32, p: 0.9 },
  i: { w: 1.05, o: 0.16, p: 1.5, teeth: 1 },
  w: { w: 0.42, o: 0.26, p: 0.5 },
  r: { w: 0.6, o: 0.22, p: 0.7 },
  o: { w: 0.55, o: 0.52, p: 0.5 },
  e: { w: 1, o: 0.32, p: 1.2, teeth: 1 },
  a: { w: 0.9, o: 0.62, p: 0.9 },
};

/* Each word's shapes, from its CMU phonemes through the project's table. */
const SETS = [
  [
    ['mop', 'mam'],
    ['fish', 'fic'],
    ['tea', 'di'],
  ],
  [
    ['bat', 'med'],
    ['mat', 'med'],
    ['pat', 'med'],
  ],
  [
    ['soon', 'swd'],
    ['boat', 'mod'],
    ['rain', 'red'],
  ],
  [
    ['thumb', 'tam'],
    ['cheese', 'cis'],
    ['fan', 'fed'],
  ],
  [
    ['lamb', 'lem'],
    ['shoe', 'cw'],
    ['view', 'fiw'],
  ],
];
const BEAT = 0.6;

const blend = (a, b, u) => {
  const out = {};
  for (const k of ['w', 'o', 'p']) out[k] = mix(a[k], b[k], u);
  out.teeth = mix(a.teeth ?? 0, b.teeth ?? 0, u);
  out.lip = mix(a.lip ?? 0, b.lip ?? 0, u);
  out.tongue = (u < 0.5 ? a : b).tongue;
  return out;
};

const mouth = (g, cx, cy, s, shape, color) => {
  const hw = shape.w * s;
  const lift = shape.lip * s * 0.1;
  const up = shape.o * s * 0.4;
  const low = shape.o * s * 0.6 - lift;
  const edge = (side, depth, power = shape.p, spread = 1) =>
    Array.from({ length: 41 }, (_, i) => {
      const u = (i / 40) * 2 - 1;
      return [cx + u * hw * spread, cy + side * depth * Math.pow(Math.max(0, 1 - u * u), power)];
    });
  const trace = (pts) => pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  const upper = edge(-1, up);
  const lower = edge(1, low);
  g.save();
  g.beginPath();
  trace([...upper, ...[...lower].reverse()]);
  g.closePath();
  g.fillStyle = '#141816';
  g.fill();
  g.clip();
  if (shape.teeth > 0.5) {
    g.fillStyle = INK;
    g.fillRect(cx - hw * 0.62, cy - up - 2, hw * 1.24, s * 0.17);
  }
  if (shape.tongue !== undefined && shape.o > 0.1) {
    g.fillStyle = DIM;
    g.beginPath();
    g.ellipse(cx, shape.tongue === 0 ? cy : cy + low * 0.45, hw * 0.34, s * 0.11, 0, 0, 7);
    g.fill();
  }
  g.restore();
  const rounded = clamp(shape.p * 0.6, 0.45, 0.9);
  g.fillStyle = color;
  for (const [inner, outer] of [
    [upper, edge(-1, up + s * 0.15, rounded, 1.05)],
    [lower, edge(1, low + s * 0.2, rounded, 1.05)],
  ]) {
    g.beginPath();
    trace(outer);
    trace([...inner].reverse());
    g.closePath();
    g.fill();
  }
};

export default ({ card }) => {
  let set = 0;
  let spoken = 0;
  let guess = null;
  let count = 0;
  const pick = () => {
    count++;
    set = count % SETS.length;
    spoken = (count * 7 + 1) % 3;
    guess = null;
  };
  const word = () => SETS[set][spoken];
  const frame = (shapes, t) => {
    const seq = ['rest', ...shapes, 'rest'];
    const total = (seq.length - 1) * BEAT + 0.9;
    const pos = clamp(((t % total) / BEAT) % 99, 0, seq.length - 1);
    const k = Math.min(Math.floor(pos), seq.length - 2);
    return { shape: blend(SHAPES[seq[k]], SHAPES[seq[k + 1]], ease(pos - k)), at: k };
  };
  return {
    set(id) {
      if (id === 'another') pick();
      else guess = Number(id);
    },
    read() {
      if (guess === null) return 'Watch the mouth and pick a word';
      const [name, shapes] = word();
      const same = SETS[set].filter(([, s]) => s === shapes).length > 1;
      const said = SETS[set][guess];
      if (said[1] !== shapes) return `Not ${said[0]}. It said ${name}`;
      return same ? `${name} is right, but the other words look the same` : `Yes, it said ${name}`;
    },
    draw(g, w, h, t, accent) {
      const shapes = card ? SETS[Math.floor(t / 6) % SETS.length][Math.floor(t / 2) % 3][1] : word()[1];
      const { shape, at } = frame([...shapes], card ? t % 6 : t);
      const s = Math.min(w * 0.3, card ? h * 0.42 : h * 0.4);
      const cy = card ? h / 2 : h * 0.34;
      mouth(g, w / 2, cy, s, shape, accent);
      if (card) return;
      const size = Math.min(26, w / 13);
      [...shapes].forEach((c, i) => {
        label(g, c, w / 2 + (i - (shapes.length - 1) / 2) * 34, h * 0.7, {
          size: 20,
          color: i === at ? INK : DIM,
        });
      });
      SETS[set].forEach(([name], i) => {
        const x = (w * (i + 0.5)) / 3;
        const shown = guess !== null;
        const color = !shown ? INK : i === spoken ? accent : DIM;
        label(g, `${i + 1}`, x, h * 0.81, { size: 14, color: DIM });
        label(g, name, x, h * 0.9, { size, color });
        if (guess === i)
          path(
            g,
            [
              [x - size * 1.4, h * 0.945],
              [x + size * 1.4, h * 0.945],
            ],
            color,
            2,
          );
      });
    },
    point(kind, x, y, w, h) {
      if (kind === 'down' && y > h * 0.72) this.set(String(Math.min(2, Math.floor((x / w) * 3))));
    },
  };
};
