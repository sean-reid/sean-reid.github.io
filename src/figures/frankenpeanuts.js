import { DIM, INK, LINE, TAU, clamp, dot, ease, mix, path, still } from './kit/draw.js';
import { seeded } from './kit/seeded.js';

export const about = {
  label: 'Four panels, each from a different strip, whose horizon lines do not line up',
  caption:
    'Each panel is an abstract scene from its own random seed, standing in for a strip the project would pick. The bright marks show where one horizon ends and the next begins.',
  controls: [{ id: 'shuffle', type: 'button', label: 'Shuffle' }],
};

/* A panel scene in unit coordinates: a horizon, a sun, and one thing standing on the horizon. */
function scene(seed) {
  const rng = seeded(seed);
  return {
    horizon: 0.45 + rng() * 0.35,
    sun: [0.15 + rng() * 0.7, 0.1 + rng() * 0.18, 0.07 + rng() * 0.07],
    thing: rng.pick(['house', 'tree', 'hill', 'stairs', 'post']),
    at: 0.2 + rng() * 0.6,
    size: 0.16 + rng() * 0.12,
    hatch: rng.int(3) + 2,
  };
}

function drawScene(g, s, x, y, size, color, reveal) {
  const horizon = y + s.horizon * size;
  const P = (u, v) => [x + u * size, y + v * size];
  g.save();
  g.beginPath();
  g.rect(x, y, size * reveal, size);
  g.clip();
  path(
    g,
    [
      [x, horizon],
      [x + size, horizon],
    ],
    color,
    1.8,
  );
  g.strokeStyle = color;
  g.lineWidth = 1.4;
  g.beginPath();
  g.arc(...P(s.sun[0], s.sun[1]), s.sun[2] * size, 0, TAU);
  g.stroke();
  for (let i = 0; i < s.hatch; i++) {
    const hx = x + size * (0.12 + (i * 0.76) / s.hatch);
    path(
      g,
      [
        [hx, horizon + size * 0.08],
        [hx + size * 0.12, horizon + size * 0.08],
      ],
      LINE,
      1,
    );
  }
  const [bx] = P(s.at, 0);
  const u = s.size * size;
  const pts = {
    house: [
      [bx - u, horizon],
      [bx - u, horizon - u],
      [bx, horizon - u * 1.7],
      [bx + u, horizon - u],
      [bx + u, horizon],
      [bx - u, horizon],
    ],
    tree: [
      [bx, horizon],
      [bx, horizon - u * 1.2],
    ],
    post: [
      [bx, horizon],
      [bx, horizon - u * 2],
      [bx + u * 0.6, horizon - u * 2],
    ],
    stairs: [
      [bx - u, horizon],
      [bx - u, horizon - u * 0.4],
      [bx - u * 0.3, horizon - u * 0.4],
      [bx - u * 0.3, horizon - u * 0.8],
      [bx + u * 0.4, horizon - u * 0.8],
      [bx + u * 0.4, horizon - u * 1.2],
      [bx + u, horizon - u * 1.2],
      [bx + u, horizon],
    ],
    hill: Array.from({ length: 13 }, (_, i) => [
      bx - u * 2 + (u * 4 * i) / 12,
      horizon - Math.sin((i / 12) * Math.PI) * u * 1.1,
    ]),
  }[s.thing];
  path(g, pts, color, 1.6);
  if (s.thing === 'tree') {
    g.beginPath();
    g.arc(bx, horizon - u * 1.7, u * 0.6, 0, TAU);
    g.stroke();
  }
  g.restore();
  return horizon;
}

export default ({ card }) => {
  let round = 1;
  let seeds = [];
  let born = [];
  let since = 0;
  let boxes = [];
  const fresh = (i, t) => {
    seeds[i] = Math.floor(Math.random() * 1e9);
    born[i] = t;
  };
  const all = (t) => [0, 1, 2, 3].forEach((i) => fresh(i, t + i * 0.12));
  return {
    set(id) {
      if (id === 'shuffle') ((round += 1), (since = null));
    },
    point(kind, x, y) {
      if (kind !== 'down') return;
      const hit = boxes.findIndex((b) => x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[2]);
      if (hit >= 0) seeds[hit] = null;
    },
    read() {
      return 'Four panels from four strips, so the horizon jumps at every seam. The project draws from 55,357 panels in 15,456 strips.';
    },
    draw(g, w, h, t, accent) {
      if (since === null || !seeds.length) {
        since = t;
        all(t);
      }
      if (card && Math.floor(t / 1.4) !== Math.floor((t - 0.02) / 1.4)) fresh(Math.floor(t / 1.4) % 4, t);
      seeds.forEach((seed, i) => seed === null && fresh(i, t));
      const wide = w >= h * 1.15 || card;
      const gap = card ? 6 : 12;
      const size = wide
        ? Math.min((w - 3 * gap) / 4, h - (card ? 20 : 40))
        : Math.min((w - gap) / 2, (h - gap) / 2);
      const [cols, rows] = wide ? [4, 1] : [2, 2];
      const left = (w - (cols * size + (cols - 1) * gap)) / 2;
      const top = (h - (rows * size + (rows - 1) * gap)) / 2;
      boxes = [];
      const horizons = [];
      seeds.forEach((seed, i) => {
        const [x, y] = [left + (i % cols) * (size + gap), top + Math.floor(i / cols) * (size + gap)];
        boxes.push([x, y, size]);
        g.strokeStyle = LINE;
        g.lineWidth = 1;
        g.strokeRect(x, y, size, size);
        const reveal = still ? 1 : ease(clamp((t - born[i]) / 0.7));
        horizons.push([x, y, drawScene(g, scene(seed), x, y, size, INK, reveal), reveal]);
      });
      horizons.forEach(([x, y, hy, reveal], i) => {
        const next = horizons[i + 1];
        if (!next || reveal < 1 || Math.floor(i / cols) !== Math.floor((i + 1) / cols)) return;
        const [nx, , ny] = next;
        path(
          g,
          [
            [x + size, hy],
            [nx, ny],
          ],
          accent,
          2,
        );
        dot(g, x + size, hy, 3, accent);
        dot(g, nx, ny, 3, accent);
      });
    },
  };
};
