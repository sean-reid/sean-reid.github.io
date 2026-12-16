import { DIM, INK, LINE, clamp, dot, path } from './kit/draw.js';

export const about = {
  label:
    'A walker leaving a trail across a square whose opposite edges are joined, with arrows marking each edge',
  caption:
    'The square is a flat map of a torus or a Klein bottle. Walking off one edge brings you back on the opposite one, and on the Klein bottle the left and right edges join with a flip, so you come back mirrored.',
  controls: [
    { id: 'surface', type: 'choice', label: 'Surface', options: ['Torus', 'Klein bottle'], value: 'Torus' },
    { id: 'left', type: 'button', label: 'Turn left' },
    { id: 'right', type: 'button', label: 'Turn right' },
  ],
};

const SPEED = 0.2;
const TURN = Math.PI / 6;
const LIMIT = 500;

function newWalk(klein) {
  const walk = { klein, x: 0.3, y: 0.62, angle: -0.5, hand: 1, trail: [], crossings: 0, flips: 0 };
  for (let i = 0; i < 160; i++) {
    walk.angle += 0.045 * Math.sin(i / 17);
    advance(walk, 0.04);
  }
  return walk;
}

function advance(walk, dt) {
  walk.x += Math.cos(walk.angle) * SPEED * dt;
  walk.y += Math.sin(walk.angle) * SPEED * dt;
  let jumped = false;
  if (walk.x < 0 || walk.x >= 1) {
    walk.x -= Math.floor(walk.x);
    walk.crossings++;
    jumped = true;
    if (walk.klein) {
      walk.y = 1 - walk.y;
      walk.angle = -walk.angle;
      walk.hand = -walk.hand;
      walk.flips++;
    }
  }
  if (walk.y < 0 || walk.y >= 1) {
    walk.y -= Math.floor(walk.y);
    walk.crossings++;
    jumped = true;
  }
  const last = walk.trail.at(-1);
  if (jumped) walk.trail.push(null);
  if (!last || jumped || Math.hypot(walk.x - last[0], walk.y - last[1]) > 0.008)
    walk.trail.push([walk.x, walk.y]);
  if (walk.trail.length > LIMIT) walk.trail.shift();
}

function arrow(g, x, y, dx, dy, size) {
  const [px, py] = [-dy, dx];
  path(
    g,
    [
      [x - dx * size, y - dy * size],
      [x + dx * size, y + dy * size],
    ],
    DIM,
    1.6,
  );
  path(
    g,
    [
      [x + dx * size - dx * size * 0.7 + px * size * 0.5, y + dy * size - dy * size * 0.7 + py * size * 0.5],
      [x + dx * size, y + dy * size],
      [x + dx * size - dx * size * 0.7 - px * size * 0.5, y + dy * size - dy * size * 0.7 - py * size * 0.5],
    ],
    DIM,
    1.6,
  );
}

export default ({ card }) => {
  let walk = newWalk(card);
  let clock = null;
  let box = { x: 0, y: 0, s: 1 };
  return {
    set(id, value) {
      if (id === 'surface') walk = newWalk(value === 'Klein bottle');
      if (id === 'left') walk.angle -= TURN;
      if (id === 'right') walk.angle += TURN;
    },
    point(kind, x, y) {
      if (kind === 'down')
        walk.angle = Math.atan2(y - (box.y + walk.y * box.s), x - (box.x + walk.x * box.s));
    },
    read() {
      const mirrored = walk.hand < 0 ? ', and the walker is mirrored' : '';
      return `${walk.crossings} edge crossings${walk.klein ? `, ${walk.flips} of them flips${mirrored}` : ''}`;
    },
    draw(g, w, h, t, accent) {
      const dt = clock === null ? 0 : clamp(t - clock, 0, 0.05);
      clock = t;
      if (card) walk.angle += 0.5 * Math.sin(t * 0.6) * dt;
      advance(walk, dt);
      const s = Math.min(w - 56, h - 40);
      box = { x: (w - s) / 2, y: (h - s) / 2, s };
      const at = ([x, y]) => [box.x + x * s, box.y + y * s];
      g.strokeStyle = LINE;
      g.lineWidth = 1.2;
      g.strokeRect(box.x, box.y, s, s);
      const mark = card ? 6 : 10;
      arrow(g, box.x + s / 2, box.y, 1, 0, mark);
      arrow(g, box.x + s / 2, box.y + s, 1, 0, mark);
      arrow(g, box.x, box.y + s / 2, 0, 1, mark);
      arrow(g, box.x + s, box.y + s / 2, 0, walk.klein ? -1 : 1, mark);
      let run = [];
      const flush = () => {
        if (run.length > 1) path(g, run.map(at), INK, card ? 1.6 : 2);
        run = [];
      };
      walk.trail.forEach((p, i) => {
        if (!p) return flush();
        run.push(p);
        if (run.length === 30) {
          g.globalAlpha = 0.15 + 0.7 * (i / walk.trail.length);
          flush();
          run.push(p);
        }
      });
      g.globalAlpha = 0.9;
      flush();
      g.globalAlpha = 1;
      const [x, y] = at([walk.x, walk.y]);
      const [c, n] = [Math.cos(walk.angle), Math.sin(walk.angle)];
      const r = card ? 6 : 10;
      dot(g, x, y, r * 0.55, accent);
      path(
        g,
        [
          [x, y],
          [x + c * r * 1.8, y + n * r * 1.8],
        ],
        accent,
        card ? 2 : 2.6,
      );
      path(
        g,
        [
          [x, y],
          [x - n * walk.hand * r, y + c * walk.hand * r],
        ],
        accent,
        card ? 1.6 : 2,
      );
    },
  };
};
