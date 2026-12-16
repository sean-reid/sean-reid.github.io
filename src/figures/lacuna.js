import { DIM, INK, LINE, TAU, dot, label, path, ring, rnd } from './kit/draw.js';

export const about = {
  label: 'A circle with twelve anchor points on its rim, joined by straight strands that close off regions',
  caption:
    'Tap one anchor and then another to draw a strand, taking turns. Each anchor holds two strands, strands cannot cross, and a region bounded only by strands of one color seals and scores its strand count. This version has straight strands between anchors and no new nodes.',
  controls: [
    { id: 'move', type: 'button', label: 'Make a move' },
    { id: 'again', type: 'button', label: 'New game' },
  ],
};

const ANCHORS = 12;
const SOCKETS = 2;
const angleOf = (i) => -TAU / 4 + (i * TAU) / ANCHORS;
const crossing = (a, b, c, d) => {
  const inside = (x) => (x > Math.min(a, b) && x < Math.max(a, b) ? 1 : 0);
  return ![a, b].includes(c) && ![a, b].includes(d) && inside(c) !== inside(d);
};
const newGame = () => ({ strands: [], turn: 0 });
const used = (game, i) => game.strands.filter((s) => s.a === i || s.b === i).length;
const legal = (game, a, b) =>
  a !== b &&
  used(game, a) < SOCKETS &&
  used(game, b) < SOCKETS &&
  !game.strands.some((s) => (s.a === Math.min(a, b) && s.b === Math.max(a, b)) || crossing(s.a, s.b, a, b));
const moves = (game) => {
  const all = [];
  for (let a = 0; a < ANCHORS; a++)
    for (let b = a + 1; b < ANCHORS; b++) if (legal(game, a, b)) all.push([a, b]);
  return all;
};
const extend = (game, a, b) => ({
  strands: [...game.strands, { a: Math.min(a, b), b: Math.max(a, b), owner: game.turn % 2 }],
  turn: game.turn + 1,
});

/* Traces every face of the rim plus the strands. Faces made only of strands are the interior regions. */
function regions(game) {
  const edges = [];
  for (let i = 0; i < ANCHORS; i++)
    edges.push({ from: i, to: (i + 1) % ANCHORS, rim: true }, { from: (i + 1) % ANCHORS, to: i, rim: true });
  game.strands.forEach(({ a, b, owner }) => edges.push({ from: a, to: b, owner }, { from: b, to: a, owner }));
  const direction = (e) => {
    const [x0, y0] = [Math.cos(angleOf(e.from)), Math.sin(angleOf(e.from))];
    if (e.rim) return angleOf(e.from) + (e.to === (e.from + 1) % ANCHORS ? 1 : -1) * (TAU / 4);
    return Math.atan2(Math.sin(angleOf(e.to)) - y0, Math.cos(angleOf(e.to)) - x0);
  };
  const out = Array.from({ length: ANCHORS }, (_, i) =>
    edges.filter((e) => e.from === i).sort((p, q) => direction(p) - direction(q)),
  );
  const seen = new Set();
  const found = [];
  for (const start of edges) {
    if (seen.has(start)) continue;
    const loop = [];
    for (let e = start; !seen.has(e);) {
      seen.add(e);
      loop.push(e);
      const around = out[e.to];
      const back = around.findIndex((f) => f.to === e.from && f.rim === e.rim);
      e = around[(back + 1) % around.length];
    }
    found.push(loop);
  }
  return found
    .filter((loop) => loop.every((e) => !e.rim))
    .map((loop) => ({
      corners: loop.map((e) => e.from),
      owners: new Set(loop.map((e) => e.owner)),
      size: loop.length,
    }));
}

function tally(game) {
  const score = [0, 0];
  const sealed = regions(game).filter((r) => r.owners.size === 1 && r.size >= 3);
  for (const r of sealed) score[[...r.owners][0]] += r.size;
  return { score, sealed };
}

/* Pairs of one owner's strands meeting at an anchor whose far ends can still be joined. */
const threats = (game, owner) => {
  const mine = game.strands.filter((s) => s.owner === owner);
  let n = 0;
  for (const [i, s] of mine.entries())
    for (const u of mine.slice(i + 1)) {
      const shared = [s.a, s.b].find((x) => x === u.a || x === u.b);
      if (shared !== undefined && legal(game, s.a + s.b - shared, u.a + u.b - shared)) n++;
    }
  return n;
};

/* Picks the move that scores, or else builds toward a region of the mover's own strands. */
function best(game) {
  const player = game.turn % 2;
  const rated = moves(game).map(([a, b], i) => {
    const next = extend(game, a, b);
    return [tally(next).score[player] * 10 + threats(next, player) * 2 + rnd(game.turn * 13 + i), [a, b]];
  });
  return rated.sort((x, y) => y[0] - x[0])[0]?.[1];
}

export default ({ card }) => {
  let game = newGame();
  for (let i = 0; i < 5; i++) game = extend(game, ...best(game));
  let picked = null;
  let scene = tally(game);
  const self = [newGame()];
  if (card) while (best(self.at(-1))) self.push(extend(self.at(-1), ...best(self.at(-1))));
  const place = (a, b) => {
    game = extend(game, a, b);
    scene = tally(game);
  };
  return {
    set(id) {
      picked = null;
      if (id === 'again') [game, scene] = [newGame(), tally(newGame())];
      if (id === 'move' && moves(game).length) place(...best(game));
    },
    point(kind, x, y, w, h) {
      if (kind !== 'down') return;
      const [cx, cy, r] = [w / 2, h / 2, Math.min(w, h) / 2 - 30];
      const hit = Array.from({ length: ANCHORS }, (_, i) => i).find(
        (i) => Math.hypot(cx + r * Math.cos(angleOf(i)) - x, cy + r * Math.sin(angleOf(i)) - y) < 24,
      );
      if (hit === undefined) picked = null;
      else if (picked === null) picked = used(game, hit) < SOCKETS ? hit : null;
      else {
        if (legal(game, picked, hit)) place(picked, hit);
        picked = null;
      }
    },
    read() {
      const [colored, white] = scene.score;
      const left = moves(game).length;
      const names = ['Colored', 'White'];
      return `${left ? `${names[game.turn % 2]} to draw` : 'No strand can be drawn, game over'}. Sealed: colored ${colored}, white ${white}`;
    },
    draw(g, w, h, t, accent) {
      const view = card ? self[Math.min(self.length - 1, Math.floor(t / 1.1) % (self.length + 4))] : game;
      const shown = card ? tally(view) : scene;
      const [cx, cy, r] = [w / 2, h / 2, Math.min(w, h) / 2 - (card ? 8 : 30)];
      const at = (i) => [cx + r * Math.cos(angleOf(i)), cy + r * Math.sin(angleOf(i))];
      const colors = [accent, INK];
      ring(g, cx, cy, r, LINE, 1.4);
      for (const region of shown.sealed) {
        g.globalAlpha = 0.22;
        g.fillStyle = colors[[...region.owners][0]];
        g.beginPath();
        region.corners.forEach((i, k) => (k ? g.lineTo(...at(i)) : g.moveTo(...at(i))));
        g.fill();
      }
      g.globalAlpha = 1;
      for (const s of view.strands) path(g, [at(s.a), at(s.b)], colors[s.owner], card ? 2 : 2.8);
      for (let i = 0; i < ANCHORS; i++) {
        const open = used(view, i) < SOCKETS;
        dot(g, ...at(i), card ? 2.8 : open ? 5 : 3.5, open ? INK : DIM);
        if (!card) {
          const [x, y] = [cx + (r + 20) * Math.cos(angleOf(i)), cy + (r + 20) * Math.sin(angleOf(i))];
          label(g, String(i + 1), x, y + 5, { size: 14, color: DIM });
        }
      }
      if (picked !== null) {
        ring(g, ...at(picked), 11, accent, 2);
        for (let i = 0; i < ANCHORS; i++) if (legal(game, picked, i)) ring(g, ...at(i), 9, DIM, 1.4);
      }
    },
  };
};
