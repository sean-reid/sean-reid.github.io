import { DIM, INK, LINE, clamp, path, ring, rnd, still } from './kit/draw.js';

export const about = {
  label:
    'An ultimate tic-tac-toe board, nine small boards in a grid, with the board you must play in outlined',
  caption:
    'Where you play inside a small board decides which small board the other side must play in next. The reply comes from an alpha-beta search of the depth you choose, and the readout counts the positions it looked at.',
  controls: [
    { id: 'depth', type: 'range', label: 'Search depth, moves ahead', min: 1, max: 6, value: 4 },
    { id: 'move', type: 'button', label: 'Make a move' },
    { id: 'again', type: 'button', label: 'New game' },
  ],
};

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];
const BUDGET = 120000;
const win = (get, p) => LINES.some((l) => l.every((i) => get(i) === p));
const fresh = () => ({ cells: new Int8Array(81), won: new Int8Array(9), next: -1, turn: 1, last: -1 });

function moves(s) {
  const out = [];
  for (let b = 0; b < 9; b++)
    if (s.next === b || (s.next < 0 && s.won[b] === 0))
      for (let c = 0; c < 9; c++) if (!s.cells[b * 9 + c]) out.push(b * 9 + c);
  return out;
}

function play(s, m) {
  const [b, c] = [Math.floor(m / 9), m % 9];
  const undo = { won: s.won[b], next: s.next, last: s.last };
  s.cells[m] = s.turn;
  if (!s.won[b]) {
    if (win((i) => s.cells[b * 9 + i], s.turn)) s.won[b] = s.turn;
    else if (s.cells.slice(b * 9, b * 9 + 9).every(Boolean)) s.won[b] = 3;
  }
  s.next = s.won[c] ? -1 : c;
  s.last = m;
  s.turn = 3 - s.turn;
  return undo;
}
function undoPlay(s, m, undo) {
  s.cells[m] = 0;
  s.won[Math.floor(m / 9)] = undo.won;
  [s.next, s.last] = [undo.next, undo.last];
  s.turn = 3 - s.turn;
}
const winner = (s) => (win((i) => s.won[i], 1) ? 1 : win((i) => s.won[i], 2) ? 2 : !moves(s).length ? 3 : 0);

/* Positive favors player 1: won boards, lines of won boards, and open lines inside live boards. */
function evaluate(s) {
  let v = 0;
  for (let b = 0; b < 9; b++) {
    if (s.won[b] === 1 || s.won[b] === 2) v += s.won[b] === 1 ? 30 : -30;
    else if (!s.won[b])
      for (const l of LINES) {
        const mine = l.filter((i) => s.cells[b * 9 + i] === 1).length;
        const theirs = l.filter((i) => s.cells[b * 9 + i] === 2).length;
        if (!theirs) v += mine * mine;
        if (!mine) v -= theirs * theirs;
      }
  }
  for (const l of LINES) {
    const mine = l.filter((i) => s.won[i] === 1).length;
    const theirs = l.filter((i) => s.won[i] === 2).length;
    if (!theirs) v += mine * mine * 10;
    if (!mine) v -= theirs * theirs * 10;
  }
  return s.turn === 1 ? v : -v;
}

function negamax(s, depth, alpha, beta, search) {
  search.nodes++;
  const end = winner(s);
  if (end) return end === 3 ? 0 : end === 3 - s.turn ? -10000 - depth : 10000 + depth;
  if (!depth || search.nodes > BUDGET) return evaluate(s);
  for (const m of moves(s)) {
    const undo = play(s, m);
    const v = -negamax(s, depth - 1, -beta, -alpha, search);
    undoPlay(s, m, undo);
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return alpha;
}

/* Iterative deepening: keeps the last depth that finished inside the node budget. */
function think(s, limit, salt) {
  const search = { nodes: 0 };
  let choice = null;
  let depth = 0;
  const options = moves(s).sort((a, b) => rnd(salt + a) - rnd(salt + b));
  for (let d = 1; d <= limit && search.nodes < BUDGET; d++) {
    let best = -Infinity;
    let pick = options[0];
    for (const m of options) {
      const undo = play(s, m);
      const v = -negamax(s, d - 1, -Infinity, -best, search);
      undoPlay(s, m, undo);
      if (v > best) [best, pick] = [v, m];
    }
    if (search.nodes <= BUDGET) [choice, depth] = [pick, d];
    options.sort((a, b) => (a === choice ? -1 : b === choice ? 1 : 0));
  }
  return { move: choice ?? options[0], depth, nodes: search.nodes };
}

export default ({ card }) => {
  let game = fresh();
  let limit = card ? 2 : 4;
  let note = 'You are X and move first, anywhere';
  const geometry = (w, h) => {
    const size = Math.min(w, h) - (card ? 8 : 16);
    return { size, x: (w - size) / 2, y: (h - size) / 2 };
  };
  const reply = () => {
    if (winner(game)) return;
    const { move, depth, nodes } = think(game, limit, game.turn * 100);
    play(game, move);
    note = `O replied in board ${Math.floor(move / 9) + 1}, cell ${(move % 9) + 1}, after ${nodes.toLocaleString('en-US')} positions to depth ${depth}`;
  };
  const humanMove = (m) => {
    if (winner(game) || game.turn !== 1 || !moves(game).includes(m)) return;
    play(game, m);
    reply();
  };
  let clock = null;
  let spent = 0;
  if (card && still) for (let i = 0; i < 24 && !winner(game); i++) play(game, think(game, 2, i * 100).move);
  return {
    set(id, value) {
      if (id === 'depth') limit = value;
      if (id === 'again') [game, note] = [fresh(), 'New game, you are X'];
      if (id === 'move' && !winner(game)) humanMove(think(game, limit, 7).move);
    },
    point(kind, x, y, w, h) {
      if (kind !== 'down') return;
      const { size, x: ox, y: oy } = geometry(w, h);
      const [u, v] = [Math.floor(((x - ox) / size) * 9), Math.floor(((y - oy) / size) * 9)];
      if (u < 0 || v < 0 || u > 8 || v > 8) return;
      humanMove((Math.floor(v / 3) * 3 + Math.floor(u / 3)) * 9 + (v % 3) * 3 + (u % 3));
    },
    read() {
      const end = winner(game);
      if (end) return end === 3 ? 'A draw' : `${end === 1 ? 'You win' : 'O wins'} the big board`;
      return `${note}. ${game.next < 0 ? 'Play in any open board' : `Play in board ${game.next + 1}`}. Search limit ${limit}`;
    },
    draw(g, w, h, t, accent) {
      const dt = clock === null ? 0 : clamp(t - clock, 0, 0.1);
      clock = t;
      spent += dt;
      if (card && spent > 0.7) {
        spent = 0;
        if (winner(game)) game = fresh();
        else play(game, think(game, 2, game.last + 5).move);
      }
      const { size, x: ox, y: oy } = geometry(w, h);
      const cell = size / 9;
      const at = (m) => {
        const [b, c] = [Math.floor(m / 9), m % 9];
        return [
          ox + ((b % 3) * 3 + (c % 3) + 0.5) * cell,
          oy + (Math.floor(b / 3) * 3 + Math.floor(c / 3) + 0.5) * cell,
        ];
      };
      for (let k = 1; k < 3; k++) {
        path(
          g,
          [
            [ox + (k * size) / 3, oy],
            [ox + (k * size) / 3, oy + size],
          ],
          DIM,
          card ? 1.2 : 1.8,
        );
        path(
          g,
          [
            [ox, oy + (k * size) / 3],
            [ox + size, oy + (k * size) / 3],
          ],
          DIM,
          card ? 1.2 : 1.8,
        );
      }
      for (let b = 0; b < 9; b++) {
        const [bx, by] = [ox + (b % 3) * (size / 3), oy + Math.floor(b / 3) * (size / 3)];
        const pad = cell * 0.25;
        g.globalAlpha = game.won[b] ? 0.3 : 1;
        for (let k = 1; k < 3; k++) {
          path(
            g,
            [
              [bx + k * cell, by + pad],
              [bx + k * cell, by + 3 * cell - pad],
            ],
            LINE,
            1,
          );
          path(
            g,
            [
              [bx + pad, by + k * cell],
              [bx + 3 * cell - pad, by + k * cell],
            ],
            LINE,
            1,
          );
        }
        for (let c = 0; c < 9; c++) {
          const who = game.cells[b * 9 + c];
          if (!who) continue;
          const [x, y] = at(b * 9 + c);
          const r = cell * 0.24;
          if (who === 1) {
            path(
              g,
              [
                [x - r, y - r],
                [x + r, y + r],
              ],
              INK,
              card ? 1.4 : 2,
            );
            path(
              g,
              [
                [x - r, y + r],
                [x + r, y - r],
              ],
              INK,
              card ? 1.4 : 2,
            );
          } else ring(g, x, y, r, INK, card ? 1.4 : 2);
        }
        g.globalAlpha = 1;
        const who = game.won[b];
        if (who === 1 || who === 2) {
          const [x, y] = [bx + 1.5 * cell, by + 1.5 * cell];
          const r = cell * 1.05;
          if (who === 1) {
            path(
              g,
              [
                [x - r, y - r],
                [x + r, y + r],
              ],
              INK,
              card ? 2.4 : 3.2,
            );
            path(
              g,
              [
                [x - r, y + r],
                [x + r, y - r],
              ],
              INK,
              card ? 2.4 : 3.2,
            );
          } else ring(g, x, y, r, INK, card ? 2.4 : 3.2);
        }
        const target = !winner(game) && !game.won[b] && (game.next === b || game.next < 0);
        if (target) {
          g.globalAlpha = game.next < 0 ? 0.45 : 1;
          g.strokeStyle = accent;
          g.lineWidth = card ? 1.6 : 2.4;
          g.strokeRect(bx + 3, by + 3, 3 * cell - 6, 3 * cell - 6);
          g.globalAlpha = 1;
        }
      }
    },
  };
};
