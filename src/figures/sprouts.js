import { DIM, INK, TAU, dot, mix, path, rnd, many } from './kit/draw.js';

export const about = {
  label: 'A game of Sprouts: spots joined by drawn curves, each curve carrying a new spot',
  caption:
    'Drag from one spot to another, or from a spot back to itself, without crossing a line. The curve gets a new spot in the middle, and no spot takes more than three lines. The game is over when a search of the free space finds no line left to draw.',
  height: 300,
  controls: [
    { id: 'spots', type: 'choice', label: 'Spots', options: ['2', '3'], value: '2' },
    { id: 'move', type: 'button', label: 'Make a move' },
    { id: 'again', type: 'button', label: 'New game' },
  ],
};

const W = 600;
const H = 380;
const CELL = 10;
const COLS = W / CELL;
const CELLS = COLS * (H / CELL);
const START = {
  2: [
    [190, 190],
    [410, 190],
  ],
  3: [
    [130, 250],
    [470, 250],
    [300, 90],
  ],
};
const orient = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const between = (a, b, c) =>
  Math.min(a[0], b[0]) <= c[0] &&
  c[0] <= Math.max(a[0], b[0]) &&
  Math.min(a[1], b[1]) <= c[1] &&
  c[1] <= Math.max(a[1], b[1]);
const gap = (p, a, b) => {
  const len = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1;
  const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / len));
  return Math.hypot(p[0] - mix(a[0], b[0], u), p[1] - mix(a[1], b[1], u));
};
const length = (pts) =>
  pts.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

/* Two segments may meet only at an end they share, and otherwise keep 3 units apart. */
function apart(p, q, r, s) {
  if ([p, q].some((x) => same(x, r) || same(x, s))) return true;
  const [d1, d2, d3, d4] = [orient(r, s, p), orient(r, s, q), orient(p, q, r), orient(p, q, s)];
  const meet =
    (d1 * d2 < 0 && d3 * d4 < 0) ||
    (!d1 && between(r, s, p)) ||
    (!d2 && between(r, s, q)) ||
    (!d3 && between(p, q, r)) ||
    (!d4 && between(p, q, s));
  return !meet && Math.min(gap(p, r, s), gap(q, r, s), gap(r, p, q), gap(s, p, q)) >= 3;
}

const newGame = (count) => ({
  spots: START[count].map((p) => ({ p, lives: 3 })),
  lines: [],
  turn: 0,
  last: null,
});
const segments = (game) => game.lines.flatMap((l) => l.slice(1).map((p, i) => [l[i], p]));

/* Whether the segment p-q can extend a curve from spot a to spot b that already holds pts. */
function open(game, old, a, b, pts, p, q) {
  if (old.some(([r, s]) => !apart(p, q, r, s))) return false;
  if (game.spots.some((s, k) => k !== a && k !== b && gap(s.p, p, q) < 12)) return false;
  return pts.slice(1).every((r, j) => j >= pts.length - 2 || apart(p, q, pts[j], r));
}

function legal(game, a, b, pts) {
  if (game.spots[a].lives < (a === b ? 2 : 1) || game.spots[b].lives < 1 || length(pts) < 40) return false;
  const old = segments(game);
  return pts.slice(1).every((q, i) => open(game, old, a, b, pts.slice(0, i + 1), pts[i], q));
}

function play(game, a, b, pts) {
  const half = length(pts) / 2;
  let run = 0;
  let k = 1;
  const span = (i) => Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  while (run + span(k) < half) run += span(k++);
  const mid = [
    mix(pts[k - 1][0], pts[k][0], (half - run) / span(k)),
    mix(pts[k - 1][1], pts[k][1], (half - run) / span(k)),
  ];
  const line = [...pts.slice(0, k), mid, ...pts.slice(k)];
  game.spots[a].lives--;
  game.spots[b].lives--;
  game.spots.push({ p: mid, lives: 1 });
  game.lines.push(line);
  game.last = line;
  game.turn++;
  delete game.next;
}

/* Searches a grid of free cells for a route from spot a to spot b, then pulls it taut. */
function route(game, a, b) {
  const wall = new Uint8Array(CELLS);
  const old = segments(game);
  const cellOf = ([x, y]) => Math.floor(y / CELL) * COLS + Math.floor(x / CELL);
  const centre = (c) => [(c % COLS) * CELL + CELL / 2, Math.floor(c / COLS) * CELL + CELL / 2];
  for (const [p, q] of old) {
    const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2);
    for (let i = 0; i <= n; i++) wall[cellOf([mix(p[0], q[0], i / n), mix(p[1], q[1], i / n)])] = 1;
  }
  const near = (c, k) => Math.hypot(...centre(c).map((v, i) => v - game.spots[k].p[i]));
  const free = (c) => !wall[c] && game.spots.every((s, k) => k === a || k === b || near(c, k) > 20);
  const around = (k) => [...wall.keys()].filter((c) => free(c) && near(c, k) < 28 && near(c, k) > 10);
  const goals = new Set(around(b));
  const starts = around(a);
  for (const from of a === b ? starts.filter((_, i) => i % 4 === 0).map((c) => [c]) : [starts]) {
    const prior = new Map(from.map((c) => [c, -1]));
    const depth = new Map(from.map((c) => [c, 0]));
    const queue = [...from];
    let end = -1;
    for (let head = 0; head < queue.length && end < 0; head++) {
      const c = queue[head];
      if (goals.has(c) && !from.includes(c) && (a !== b || depth.get(c) > 8)) end = c;
      for (const d of [1, -1, COLS, -COLS]) {
        const n = c + d;
        const wrapped = Math.abs(d) === 1 && Math.floor(n / COLS) !== Math.floor(c / COLS);
        if (n < 0 || n >= CELLS || wrapped || prior.has(n) || !free(n)) continue;
        prior.set(n, c);
        depth.set(n, depth.get(c) + 1);
        queue.push(n);
      }
    }
    if (end < 0) continue;
    const cells = [];
    for (let c = end; c !== -1; c = prior.get(c)) cells.unshift(centre(c));
    cells.push(game.spots[b].p);
    const pts = [game.spots[a].p];
    for (let at = 0; at < cells.length;) {
      let far = at;
      for (let i = cells.length - 1; i > at; i--)
        if (open(game, old, a, b, pts, pts.at(-1), cells[i])) {
          far = i;
          break;
        }
      pts.push(cells[far]);
      at = far + 1;
    }
    if (legal(game, a, b, pts)) return pts;
  }
  return null;
}

function nextMove(game) {
  if (game.next !== undefined) return game.next;
  const pairs = [];
  game.spots.forEach((s, a) =>
    game.spots.forEach((t, b) => b >= a && s.lives && t.lives && pairs.push([a, b])),
  );
  const key = ([a, b]) => rnd(game.turn * 17 + a * 5 + b);
  pairs.sort((x, y) => key(x) - key(y));
  for (const [a, b] of pairs) {
    const pts = route(game, a, b);
    if (pts) return (game.next = { a, b, pts });
  }
  return (game.next = null);
}

function bot(game) {
  const m = nextMove(game);
  if (m) play(game, m.a, m.b, m.pts);
  return !!m;
}

export default ({ card }) => {
  let count = card ? 3 : 2;
  let game = newGame(count);
  let pen = null;
  let note = '';
  if (card) while (bot(game));
  else {
    const [a, b] = game.spots.map((s) => s.p);
    const bow = (depth) =>
      many(24, (u) => [mix(a[0], b[0], u), mix(a[1], b[1], u) + depth * Math.sin(u * Math.PI)]);
    play(game, 0, 1, bow(-90));
    play(game, 0, 1, bow(90));
  }
  const scale = (w, h) => Math.min(w / W, h / H);
  const toBoard = (x, y, w, h) => [(x - w / 2) / scale(w, h) + W / 2, (y - h / 2) / scale(w, h) + H / 2];
  const lives = () => game.spots.reduce((n, s) => n + s.lives, 0);
  return {
    drag: true,
    set(id, value) {
      note = '';
      const fresh = id === 'again' || (id === 'spots' && count !== Number(value));
      if (id === 'spots') count = Number(value);
      if (fresh) game = newGame(count);
      if (id === 'move') bot(game);
    },
    point(kind, x, y, w, h) {
      const p = toBoard(x, y, w, h);
      const spotAt = () =>
        game.spots.findIndex((s) => s.lives && Math.hypot(s.p[0] - p[0], s.p[1] - p[1]) < 26 / scale(w, h));
      if (kind === 'down') {
        const from = spotAt();
        pen = from < 0 ? null : { from, pts: [game.spots[from].p] };
        note = pen ? '' : 'Start the line on a spot that has lives left.';
      } else if (pen && kind === 'move') {
        if (Math.hypot(p[0] - pen.pts.at(-1)[0], p[1] - pen.pts.at(-1)[1]) > 8) pen.pts.push(p);
      } else if (pen && kind === 'up') {
        const to = spotAt();
        const pts = to < 0 ? [] : [...pen.pts, game.spots[to].p];
        const ok = to >= 0 && legal(game, pen.from, to, pts);
        if (ok) play(game, pen.from, to, pts);
        note = ok ? '' : 'That line crosses another or ends away from a spot, so it was not drawn.';
        pen = null;
      }
    },
    read() {
      if (note) return note;
      if (!nextMove(game))
        return `Game over. Player ${((game.turn + 1) % 2) + 1} made the last move and wins.`;
      return `Player ${(game.turn % 2) + 1} to move, ${lives()} lives left`;
    },
    draw(g, w, h, t, accent) {
      const k = scale(w, h);
      const shown = card ? Math.floor(t / 1.2) % (game.lines.length + 3) : Infinity;
      const lines = game.lines.slice(0, shown);
      g.save();
      g.translate(w / 2, h / 2);
      g.scale(k, k);
      g.translate(-W / 2, -H / 2);
      lines.forEach((line, i) =>
        path(
          g,
          line,
          (card ? i === lines.length - 1 : line === game.last) ? accent : INK,
          (card ? 2.6 : 2.2) / k,
        ),
      );
      if (pen) path(g, pen.pts, accent, 2.2 / k);
      game.spots.slice(0, card ? START[count].length + lines.length : Infinity).forEach((s) => {
        const live = s.lives > 0 || card;
        dot(g, s.p[0], s.p[1], (live ? 7 : 4) / k, live ? INK : DIM);
        if (!card)
          for (let i = 0; i < s.lives; i++) {
            const a = -TAU / 4 + ((i + 0.5 - s.lives / 2) * TAU) / 6;
            g.strokeStyle = DIM;
            g.lineWidth = 1.6 / k;
            g.beginPath();
            g.arc(s.p[0], s.p[1], 18 / k, a - 0.2, a + 0.2);
            g.stroke();
          }
      });
      g.restore();
    },
  };
};
