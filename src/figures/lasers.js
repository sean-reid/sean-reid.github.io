import { DIM, INK, LINE, TAU, dot, path, ring } from './kit/draw.js';

export const about = {
  label: 'A laser beam crossing a board of three rotating mirrors and two circles, aimed at a target ring',
  caption:
    'Turn each mirror and the beam reflects off it at the same angle it arrives, bouncing until it reaches the target or hits a circle. The circles stop the beam.',
  height: 300,
  controls: [
    { id: '0', type: 'range', label: 'Mirror 1, degrees', min: 0, max: 180, value: 100 },
    { id: '1', type: 'range', label: 'Mirror 2, degrees', min: 0, max: 180, value: 160 },
    { id: '2', type: 'range', label: 'Mirror 3, degrees', min: 0, max: 180, value: 20 },
  ],
};

const W = 600;
const H = 380;
const SOURCE = [40, 200];
const MIRRORS = [
  [160, 200],
  [160, 80],
  [520, 80],
];
const HALF = 36;
const CIRCLES = [
  [340, 200, 46],
  [400, 150, 30],
];
const TARGET = [520, 300, 22];
const BOUNCES = 8;

/* Distance along the ray from p in direction d to a circle, or Infinity. */
function toCircle(p, d, [cx, cy, r]) {
  const [fx, fy] = [p[0] - cx, p[1] - cy];
  const b = fx * d[0] + fy * d[1];
  const disc = b * b - (fx * fx + fy * fy - r * r);
  if (disc < 0) return Infinity;
  const near = -b - Math.sqrt(disc);
  return near > 1e-6 ? near : Infinity;
}

/* Distance along the ray to a mirror segment centred at c with direction angle a, or Infinity. */
function toMirror(p, d, c, a) {
  const u = [Math.cos(a), Math.sin(a)];
  const denom = d[0] * u[1] - d[1] * u[0];
  if (Math.abs(denom) < 1e-9) return Infinity;
  const [qx, qy] = [c[0] - p[0], c[1] - p[1]];
  const along = (qx * u[1] - qy * u[0]) / denom;
  const across = (qx * d[1] - qy * d[0]) / denom;
  return along > 1e-6 && Math.abs(across) <= HALF ? along : Infinity;
}

function trace(angles) {
  const radians = angles.map((a) => (a * Math.PI) / 180);
  let p = SOURCE;
  let d = [1, 0];
  let last = -1;
  const points = [p];
  for (let bounce = 0; bounce <= BOUNCES; bounce++) {
    const hits = [
      ...MIRRORS.map((c, i) => [i === last ? Infinity : toMirror(p, d, c, radians[i]), 'mirror', i]),
      ...CIRCLES.map((c) => [toCircle(p, d, c), 'circle']),
      [toCircle(p, d, TARGET), 'target'],
      [wall(p, d), 'wall'],
    ];
    const [dist, kind, i] = hits.reduce((a, b) => (b[0] < a[0] ? b : a));
    p = [p[0] + d[0] * dist, p[1] + d[1] * dist];
    points.push(p);
    if (kind !== 'mirror') return { points, end: kind, bounces: bounce };
    const u = [Math.cos(radians[i]), Math.sin(radians[i])];
    const dot2 = 2 * (d[0] * u[0] + d[1] * u[1]);
    d = [dot2 * u[0] - d[0], dot2 * u[1] - d[1]];
    last = i;
  }
  return { points, end: 'wall', bounces: BOUNCES };
}
const wall = (p, d) =>
  Math.min(
    d[0] > 0 ? (W - p[0]) / d[0] : d[0] < 0 ? -p[0] / d[0] : Infinity,
    d[1] > 0 ? (H - p[1]) / d[1] : d[1] < 0 ? -p[1] / d[1] : Infinity,
  );

export default ({ card }) => {
  const angles = [100, 160, 20];
  let beam = trace(angles);
  return {
    set(id, value) {
      angles[id] = value;
      beam = trace(angles);
    },
    read() {
      const count = `${beam.bounces} reflection${beam.bounces === 1 ? '' : 's'}`;
      if (beam.end === 'target') return `The beam reaches the target after ${count}`;
      if (beam.end === 'circle') return `A circle stops the beam after ${count}`;
      return `The beam leaves the board after ${count}`;
    },
    draw(g, w, h, t, accent) {
      const k = Math.min(w / W, h / H);
      const shown = card
        ? [135 + 7 * Math.sin(t * 0.5), 135 + 6 * Math.sin(t * 0.37 + 1), 45 + 7 * Math.sin(t * 0.43 + 2)]
        : angles;
      const live = card ? trace(shown) : beam;
      const at = ([x, y]) => [w / 2 + (x - W / 2) * k, h / 2 + (y - H / 2) * k];
      for (const [x, y, r] of CIRCLES) ring(g, ...at([x, y]), r * k, DIM, card ? 1.6 : 2);
      const hit = live.end === 'target';
      ring(g, ...at(TARGET), TARGET[2] * k, hit ? accent : INK, card ? 1.6 : 2.2);
      ring(g, ...at(TARGET), TARGET[2] * k * 0.45, hit ? accent : LINE, 1.6);
      path(g, live.points.map(at), accent, card ? 1.8 : 2.4);
      const length = live.points
        .slice(1)
        .map((q, i) => Math.hypot(q[0] - live.points[i][0], q[1] - live.points[i][1]));
      let run = (t * 260) % (length.reduce((a, b) => a + b, 0) + 1);
      for (let i = 0; i < length.length; i++) {
        if (run <= length[i]) {
          const u = run / length[i];
          const [a, b] = [live.points[i], live.points[i + 1]];
          dot(g, ...at([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]), card ? 2.4 : 3.4, INK);
          break;
        }
        run -= length[i];
      }
      MIRRORS.forEach((c, i) => {
        const a = (shown[i] * Math.PI) / 180;
        const [dx, dy] = [Math.cos(a) * HALF, Math.sin(a) * HALF];
        path(g, [at([c[0] - dx, c[1] - dy]), at([c[0] + dx, c[1] + dy])], INK, card ? 3 : 4.5);
        dot(g, ...at(c), 2.2, '#0b0d0c');
      });
      dot(g, ...at(SOURCE), card ? 4 : 6, INK);
      g.strokeStyle = INK;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(...at(SOURCE), (card ? 4 : 6) + 4, TAU * 0.6, TAU * 1.4);
      g.stroke();
    },
  };
};
