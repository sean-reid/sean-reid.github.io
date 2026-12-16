import { DIM, INK, LINE, clamp, dot, path, still } from './kit/draw.js';

export const about = {
  label:
    'Two light cycles on a grid leaving walls behind them, with the cells each could reach first shown as dots',
  caption:
    'Tap to the left or right of your cycle to turn, or use the buttons. The bot turns toward whichever move leaves it the most cells it can reach before you can, which is the Voronoi count the game uses.',
  height: 340,
  controls: [
    { id: 'left', type: 'button', label: 'Turn left' },
    { id: 'right', type: 'button', label: 'Turn right' },
    { id: 'again', type: 'button', label: 'New round' },
  ],
};

const COLS = 22;
const ROWS = 14;
const TICK = 0.2;
const AHEAD = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

const fresh = () => ({
  occ: new Uint8Array(COLS * ROWS),
  you: { x: 3, y: 3, d: 0, trail: [[3, 3]], queued: 0 },
  bot: { x: 18, y: 10, d: 2, trail: [[18, 10]], queued: 0 },
  over: '',
  waiting: true,
});
const free = (occ, x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS && !occ[y * COLS + x];

/* Breadth-first claim from two heads at once: each cell goes to whoever reaches it first, ties to the first head. */
function territory(occ, first, second) {
  const owner = new Int8Array(COLS * ROWS);
  const queue = [];
  for (const [who, [x, y]] of [first, second].entries()) {
    owner[y * COLS + x] = who + 1;
    queue.push([x, y, who + 1]);
  }
  for (let i = 0; i < queue.length; i++) {
    const [x, y, who] = queue[i];
    for (const [dx, dy] of AHEAD) {
      const [nx, ny] = [x + dx, y + dy];
      if (!free(occ, nx, ny) || owner[ny * COLS + nx]) continue;
      owner[ny * COLS + nx] = who;
      queue.push([nx, ny, who]);
    }
  }
  return owner;
}

function choose(game, me, other) {
  let best = me.d;
  let bestScore = -1;
  for (const turn of [0, 1, 3]) {
    const d = (me.d + turn) % 4;
    const [x, y] = [me.x + AHEAD[d][0], me.y + AHEAD[d][1]];
    if (!free(game.occ, x, y)) continue;
    const mine = territory(game.occ, [x, y], [other.x, other.y]).reduce((n, v) => n + (v === 1), 0);
    if (mine > bestScore) [best, bestScore] = [d, mine];
  }
  return best;
}

function step(game, botPlaysYou) {
  const { you, bot, occ } = game;
  game.waiting = false;
  you.d = botPlaysYou ? choose(game, you, bot) : (you.d + you.queued) % 4;
  you.queued = 0;
  bot.d = choose(game, bot, you);
  const next = [you, bot].map((c) => [c.x + AHEAD[c.d][0], c.y + AHEAD[c.d][1]]);
  const dead = next.map(
    ([x, y]) => !free(occ, x, y) || (next[0][0] === next[1][0] && next[0][1] === next[1][1]),
  );
  [you, bot].forEach((c, i) => {
    if (dead[i]) return;
    [c.x, c.y] = next[i];
    occ[c.y * COLS + c.x] = 1;
    c.trail.push([c.x, c.y]);
  });
  if (dead[0] || dead[1]) game.over = dead[0] && dead[1] ? 'draw' : dead[0] ? 'bot' : 'you';
}

export default ({ card }) => {
  let game = fresh();
  game.occ[3 * COLS + 3] = game.occ[10 * COLS + 18] = 1;
  const score = { you: 0, bot: 0 };
  let clock = null;
  let spent = 0;
  let box = { x: 0, y: 0, q: 1 };
  const restart = () => {
    game = fresh();
    game.occ[3 * COLS + 3] = game.occ[10 * COLS + 18] = 1;
    spent = 0;
  };
  const advance = () => {
    step(game, card);
    if (game.over && (game.over === 'you' || game.over === 'bot')) score[game.over]++;
  };
  if (card && still) for (let i = 0; i < 40 && !game.over; i++) advance();
  const turn = (side) => {
    if (game.over) return;
    game.you.queued = side === 'left' ? 3 : 1;
    if (still) advance();
    game.waiting = false;
  };
  return {
    set(id) {
      if (id === 'again') restart();
      if (id === 'left' || id === 'right') turn(id);
    },
    point(kind, x, y) {
      if (kind !== 'down') return;
      if (game.over) return restart();
      const [dx, dy] = AHEAD[game.you.d];
      const side =
        dx * (y - (box.y + (game.you.y + 0.5) * box.q)) - dy * (x - (box.x + (game.you.x + 0.5) * box.q));
      turn(side > 0 ? 'right' : 'left');
    },
    read() {
      if (game.over) {
        const text = {
          you: 'The bot hit a wall. You win the round',
          bot: 'You hit a wall. The bot wins the round',
          draw: 'Both hit at once, a draw',
        };
        return `${text[game.over]}. Score ${score.you} to ${score.bot}`;
      }
      const owner = territory(game.occ, [game.you.x, game.you.y], [game.bot.x, game.bot.y]);
      const count = (who) => owner.reduce((n, v) => n + (v === who), 0);
      return `${game.waiting ? 'Turn to start. ' : ''}You reach first ${count(1)} cells, the bot ${count(2)}`;
    },
    draw(g, w, h, t, accent) {
      const dt = clock === null ? 0 : clamp(t - clock, 0, 0.1);
      clock = t;
      if (!game.over && (!game.waiting || card)) spent += dt;
      for (; spent >= TICK && !game.over; spent -= TICK) advance();
      if (card && game.over && (spent += dt) > TICK * 12) restart();
      const q = Math.min((w - 8) / COLS, (h - 8) / ROWS);
      box = { x: (w - q * COLS) / 2, y: (h - q * ROWS) / 2, q };
      const at = ([x, y]) => [box.x + (x + 0.5) * q, box.y + (y + 0.5) * q];
      g.strokeStyle = LINE;
      g.lineWidth = 1.2;
      g.strokeRect(box.x, box.y, q * COLS, q * ROWS);
      const owner = territory(game.occ, [game.you.x, game.you.y], [game.bot.x, game.bot.y]);
      owner.forEach((who, i) => {
        if (!who || game.over) return;
        g.globalAlpha = who === 1 ? 0.4 : 0.3;
        dot(g, ...at([i % COLS, Math.floor(i / COLS)]), q * 0.07, who === 1 ? accent : DIM);
      });
      g.globalAlpha = 1;
      const width = Math.max(2, q * 0.2);
      path(g, game.bot.trail.map(at), DIM, width);
      path(g, game.you.trail.map(at), accent, width);
      for (const c of [game.bot, game.you]) {
        const [x, y] = at([c.x, c.y]);
        path(
          g,
          [
            [x, y],
            [x + AHEAD[c.d][0] * q * 0.7, y + AHEAD[c.d][1] * q * 0.7],
          ],
          c === game.you ? accent : DIM,
          width,
        );
      }
      dot(g, ...at([game.bot.x, game.bot.y]), width * 1.4, INK);
      dot(g, ...at([game.you.x, game.you.y]), width * 1.4, INK);
    },
  };
};
