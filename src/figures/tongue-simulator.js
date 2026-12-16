import { DIM, INK, LINE, clamp, mix, path, still } from './kit/draw.js';

const SOUNDS = {
  ee: {
    muscles: [0.1, 0, 0.7, 0, 0.2, 0.5, 0, 0.6, 0],
    jaw: 2,
    protrusion: -0.5,
    rounding: 0,
    spread: 0.8,
    velum: 2,
  },
  ah: {
    muscles: [0, 0, 0, 0.8, 0, 0, 0.5, 0, 0.6],
    jaw: 22,
    protrusion: 0,
    rounding: 0,
    spread: 0,
    velum: 2,
  },
  oo: {
    muscles: [0, 0, 0.8, 0, 0.6, 0, 0, 0.5, 0],
    jaw: 3,
    protrusion: 0.8,
    rounding: 0.9,
    spread: 0,
    velum: 2,
  },
  s: {
    muscles: [0.4, 0, 0, 0, 0, 0.8, 0, 0.9, 0],
    jaw: 5,
    protrusion: 0,
    rounding: 0,
    spread: 0.2,
    velum: 5,
  },
  k: { muscles: [0, 0, 0.6, 0, 0.9, 0, 0, 0.7, 0], jaw: 8, protrusion: 0, rounding: 0, spread: 0, velum: 5 },
  m: { muscles: [0, 0, 0, 0, 0, 0, 0, 0, 0], jaw: 0, protrusion: 0.1, rounding: 0, spread: 0, velum: 35 },
};
const NAMES = Object.keys(SOUNDS);

export const about = {
  label: 'A cross-section of the mouth with a tongue that moves between speech sounds',
  caption:
    "Each of the tongue's nine muscles pulls its part of the tongue toward a target in proportion to the sound's values from the project. This is a smoothed version of the project's soft-body simulation.",
  controls: [{ id: 'sound', type: 'choice', label: 'Sound', options: NAMES, value: 'ah' }],
};

/* Muscle targets in millimetres, and the force each can exert. */
const MUSCLES = [
  [130, 20, 8000],
  [80, 16, 7000],
  [20, 42, 6000],
  [25, 12, 5000],
  [70, 52, 7000],
  [145, 44, 6500],
  [130, 18, 3000],
  [70, 33, 3500],
  [70, 20, 3000],
];
const N = 15;
const tongue = (top) =>
  Array.from({ length: N }, (_, i) => {
    const u = i / (N - 1);
    const body = 1 - Math.abs(u - 0.5) * 2;
    const x = i ? 30 + u * 100 : 30.8;
    const y = top
      ? i
        ? 22 + Math.sin(u * Math.PI) * 14 + u * 4
        : 24.2
      : i
        ? 16 + Math.sin(u * Math.PI) * 6 + u * 3
        : 20.2;
    const weights = top
      ? [u * 0.9, body * 0.6, body * 0.7, (1 - u) * 0.7, body * 0.6, u * 0.9, u * 0.7, body * 0.5, body * 0.6]
      : [
          u * 0.7,
          body * 0.5,
          body * 0.5,
          (1 - u) * 0.8,
          body * 0.4,
          u * 0.5,
          u * 0.9,
          body * 0.5,
          body * 0.7,
        ];
    return { x, y, weights };
  });
const DORSAL = tongue(true);
const VENTRAL = tongue(false);

const bezier = (t) => {
  const [p0, p1, p2, p3] = [
    [60, 50],
    [90, 52],
    [120, 50],
    [148, 42],
  ];
  const k = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
  return [0, 1].map((a) => k[0] * p0[a] + k[1] * p1[a] + k[2] * p2[a] + k[3] * p3[a]);
};
const PALATE = Array.from({ length: 33 }, (_, i) => bezier(i / 32));
const PALATE_END = [
  [148, 42],
  [152, 43],
  [155, 40],
  [157, 37],
];
const palateAt = (x) => {
  const i = PALATE.findIndex(([px]) => px >= x);
  if (i < 0) return 42 - (x - 148) * 0.75;
  if (i === 0) return PALATE[0][1];
  const [[ax, ay], [bx, by]] = [PALATE[i - 1], PALATE[i]];
  return mix(ay, by, (x - ax) / (bx - ax || 1));
};

/* Where each tongue node settles: pulled by every muscle, kept off the palate and in one piece. */
function settle(nodes, muscles, floor) {
  const points = nodes.map(({ x, y, weights }) => {
    let [px, py] = [x, y];
    muscles.forEach((alpha, m) => {
      const [tx, ty, force] = MUSCLES[m];
      const d = Math.hypot(tx - x, ty - y) || 1;
      const pull = force * alpha * weights[m] * 0.0022;
      px += ((tx - x) / d) * pull;
      py += ((ty - y) / d) * pull;
    });
    return [px, Math.min(py, palateAt(px) - 2.5 + floor)];
  });
  for (let pass = 0; pass < 6; pass++)
    for (let i = 1; i < N; i++) {
      const rest = Math.hypot(nodes[i].x - nodes[i - 1].x, nodes[i].y - nodes[i - 1].y);
      const [a, b] = [points[i - 1], points[i]];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const s = rest / d;
      points[i] = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];
    }
  for (let pass = 0; pass < 2; pass++)
    for (let i = 1; i < N - 1; i++)
      points[i] = [
        (points[i - 1][0] + 2 * points[i][0] + points[i + 1][0]) / 4,
        (points[i - 1][1] + 2 * points[i][1] + points[i + 1][1]) / 4,
      ];
  return points;
}

/* A smooth line through the midpoints of pts. */
const curve = (g, pts, color, width) => {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(...pts[0]);
  for (let i = 1; i < pts.length - 1; i++)
    g.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  g.lineTo(...pts.at(-1));
  g.stroke();
};

export default ({ card }) => {
  let sound = 'ah';
  let now = { ...SOUNDS.ah, muscles: [...SOUNDS.ah.muscles] };
  let last = null;
  return {
    set(id, value) {
      sound = value;
      if (still) now = { ...SOUNDS[sound], muscles: [...SOUNDS[sound].muscles] };
    },
    read() {
      const s = SOUNDS[sound];
      return `${sound}: jaw ${s.jaw} degrees, soft palate ${s.velum} degrees`;
    },
    draw(g, w, h, t, accent) {
      const dt = last === null ? 0 : clamp(t - last, 0, 0.1);
      last = t;
      const target = SOUNDS[card ? NAMES[Math.floor(t / 1.6) % NAMES.length] : sound];
      const k = still || last === null ? 1 : 1 - Math.exp(-dt * 7);
      now.muscles = now.muscles.map((m, i) => mix(m, target.muscles[i], k));
      for (const key of ['jaw', 'protrusion', 'rounding', 'spread', 'velum'])
        now[key] = mix(now[key], target[key], k);
      const s = Math.min((w - 20) / 172, (h - (card ? 8 : 20)) / 124);
      const at = ([x, y], dx = 0, dy = 0) => [
        w / 2 + (x - 92 + dx) * s,
        h / 2 + (y - 23 + dy) * -s + (card ? 0 : 4),
      ];
      const draw = (pts, color, width = 1.6) =>
        path(
          g,
          pts.map((p) => at(p)),
          color,
          width,
        );
      const drop = now.jaw * 0.55;
      draw(PALATE, INK);
      draw(PALATE_END, INK);
      draw(
        [
          [148, 42],
          [152, 43],
          [158, 38],
          [160, 32],
          [158, 28],
          [153, 26],
          [149, 28],
          [147, 32],
          [148, 38],
          [148, 42],
        ],
        INK,
        1.4,
      );
      draw(
        [
          [15, -5],
          [15, 10],
          [14, 25],
          [13, 40],
          [14, 52],
          [18, 60],
        ],
        INK,
      );
      const velum = (now.velum * Math.PI) / 180;
      draw(
        [
          [60, 50],
          [52, 50],
          [52 - 14 * Math.cos(velum), 50 - 14 * Math.sin(velum)],
        ],
        INK,
      );
      const floor = [
        [24, -6],
        [60, -5],
        [110, -1],
        [138, 3],
        [146, 6],
      ];
      draw(
        floor.map(([x, y]) => [x, y - drop * clamp((x - 15) / 131)]),
        INK,
      );
      const teeth = [
        [148, 18],
        [152, 18],
        [157, 14],
        [158, 9],
        [155, 5],
        [150, 4],
        [146, 6],
        [145, 12],
        [147, 17],
        [148, 18],
      ];
      draw(
        teeth.map(([x, y]) => [x, y - drop]),
        INK,
        1.4,
      );
      const close = 8 * clamp(1 - now.jaw / 3);
      const push = now.protrusion * 8 + now.rounding * 3 - now.spread * 1.5;
      const squeeze = now.rounding * 3;
      const upper = [
        [159, 80],
        [161, 68],
        [166, 58],
        [176, 47],
        [174, 43],
        [165, 42],
        [165 + push, 37],
        [168 + push, 33 - squeeze],
        [162 + push, 29 - squeeze],
        [156, 31],
      ];
      const lower = [
        [156, 18],
        [162 + push, 23 + close + squeeze],
        [167 + push, 19 + close + squeeze],
        [163 + push * 0.5, 12],
        [161, 8],
        [165, 0],
        [161, -9],
        [148, -13],
        [110, -17],
        [72, -20],
        [64, -24],
      ].map(([x, y]) => [x, y - drop * clamp((x - 15) / 131)]);
      for (const line of [upper, lower])
        curve(
          g,
          line.map((p) => at(p)),
          DIM,
          1.6,
        );
      const dorsal = settle(DORSAL, now.muscles, 0);
      const ventral = settle(VENTRAL, now.muscles, -4).map(([x, y], i) => [x, Math.min(y, dorsal[i][1] - 2)]);
      const body = [...dorsal, ...ventral.reverse(), dorsal[0]].map((p) => at(p));
      path(g, body, accent, card ? 2 : 2.6);
      g.globalAlpha = 0.25;
      g.fillStyle = accent;
      g.fill();
      g.globalAlpha = 1;
    },
  };
};
