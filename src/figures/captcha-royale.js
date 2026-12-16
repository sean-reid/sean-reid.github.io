import { DIM, INK, LINE, TAU, clamp, dot, label, ring } from './kit/draw.js';
import { seeded } from './kit/seeded.js';

export const about = {
  label: 'A ring of sixteen players beside a distorted code that each player must type',
  caption:
    'Players are knocked out for a wrong code or for running out of time. The other fifteen are simulated, and the code and time limit follow the project at level 50.',
  controls: [
    { id: 'code', type: 'text', label: 'Type the code', value: '', maxlength: 8 },
    { id: 'restart', type: 'button', label: 'Restart' },
  ],
};

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PLAYERS = 16;
const BETWEEN = 1.3;
const OVER = 3.5;

/* One round: the code, how hard it is drawn, and when each simulated player answers. */
function round(number, seed) {
  const rng = seeded(seed * 7919 + number);
  const complexity = Math.min(1, 0.25 + (0.25 + number * 0.025) * 0.75);
  const length = Math.min(8, 4 + Math.floor(complexity * 4));
  const code = Array.from({ length }, () => rng.pick(CHARS)).join('');
  const limit = 5 + 5 * complexity;
  const warp = 10 + complexity * 25;
  const wave = [0.5 + rng() * 1.5, rng() * TAU];
  const glyphs = [...code].map((ch, i) => ({
    ch,
    lift: Math.sin(wave[0] * i + wave[1]) * warp * 0.6 + rng() * warp * 0.8 - warp * 0.4,
    turn: ((rng() * warp * 1.5 - warp * 0.75) * Math.PI) / 180,
    skew: ((rng() * complexity * 15 - complexity * 7.5) * Math.PI) / 180,
    size: 34 + rng() * 14,
  }));
  const strokes = Array.from(
    { length: 3 + Math.floor(complexity * 5) + 2 + Math.floor(complexity * 4) },
    () => [
      [rng(), 0.5 + (rng() - 0.5) * 0.5],
      [rng(), rng()],
      [rng(), 0.5 + (rng() - 0.5) * 0.5],
    ],
  );
  const specks = Array.from({ length: 12 + Math.floor(complexity * 20) }, () => [rng(), rng()]);
  const answers = Array.from({ length: PLAYERS }, () => ({
    time: limit * (0.15 + rng()),
    right: rng() < 0.9,
  }));
  return { number, code, limit, glyphs, strokes, specks, answers };
}

export default ({ card }) => {
  let seed = 1;
  let typed = '';
  let game = null;
  let last = null;

  const start = () => {
    game = {
      number: 1,
      round: round(1, seed),
      time: 0,
      clock: 0,
      phase: 'play',
      wait: 0,
      alive: Array(PLAYERS).fill(true),
      out: Array(PLAYERS).fill(-9),
      done: Array(PLAYERS).fill(false),
    };
    game.done[0] = false;
  };
  const alive = () => game.alive.filter(Boolean).length;
  const knock = (i) => {
    if (game.alive[i]) ((game.alive[i] = false), (game.out[i] = game.clock));
  };
  const answer = (i, right) => {
    game.done[i] = true;
    if (!right) knock(i);
  };
  const youTyped = () => !card && typed.trim().toUpperCase() === game.round.code;
  const step = (dt) => {
    game.clock += dt;
    if (game.phase === 'over') return (game.wait -= dt) <= 0 && ((seed += 1), start());
    if (game.phase === 'between') {
      if ((game.wait -= dt) > 0) return;
      game.round = round(++game.number, seed);
      game.time = 0;
      game.phase = 'play';
      game.done.fill(false);
      return;
    }
    game.time += dt;
    game.round.answers.forEach((a, i) => {
      if (game.alive[i] && !game.done[i] && a.time <= game.time && (i > 0 || card)) answer(i, a.right);
    });
    if (youTyped() && game.alive[0] && !game.done[0]) game.done[0] = true;
    if (game.time >= game.round.limit) {
      game.alive.forEach((on, i) => on && !game.done[i] && knock(i));
      game.phase = alive() <= 1 ? 'over' : 'between';
      game.wait = game.phase === 'over' ? OVER : BETWEEN;
    }
  };

  return {
    set(id, value) {
      if (id === 'code') typed = value;
      else ((seed += 1), (last = null), start());
      if (!game) start();
    },
    read() {
      if (!game) start();
      if (!game.alive[0]) return `You are out in round ${game.number}, ${alive()} left`;
      if (alive() === 1) return `You won in round ${game.number}`;
      return `Round ${game.number}, ${alive()} of ${PLAYERS} left`;
    },
    draw(g, w, h, t, accent) {
      if (!game) start();
      const dt = last === null ? 0 : clamp(t - last, 0, 0.1);
      last = t;
      step(dt);
      const wide = w > h * 1.3 && !card;
      const ringCenter = wide ? [w * 0.24, h / 2] : [w / 2, card ? h * 0.36 : h * 0.27];
      const ringRadius = wide ? Math.min(h * 0.36, w * 0.2) : card ? h * 0.27 : Math.min(w * 0.34, h * 0.2);
      for (let i = 0; i < PLAYERS; i++) {
        const a = -Math.PI / 2 + (i * TAU) / PLAYERS;
        const [x, y] = [ringCenter[0] + ringRadius * Math.cos(a), ringCenter[1] + ringRadius * Math.sin(a)];
        const base = card ? 5 : wide ? 9 : 7;
        const size = game.alive[i] ? base : base * clamp(1 - (game.clock - game.out[i]) * 3) ** 2;
        const mine = i === 0 && !card;
        if (game.alive[i]) {
          dot(g, x, y, base, mine ? accent : game.done[i] ? DIM : INK);
          if (game.done[i] && !mine) ring(g, x, y, base + 4, DIM, 1);
          if (mine) ring(g, x, y, base + 5, accent, 1.5);
        } else if (size > 0.3) dot(g, x, y, size, LINE);
        if (!game.alive[i]) ring(g, x, y, base * 0.55, LINE, 1);
      }
      const area = wide ? [w * 0.5, w * 0.98, h * 0.5] : [w * 0.04, w * 0.96, card ? h * 0.84 : h * 0.74];
      const [x0, x1, cy] = area;
      const width = x1 - x0;
      const { glyphs, strokes, specks } = game.round;
      const scale = card ? 0.62 : clamp(width / 300, 0.9, 1.5);
      const sway = (k) => Math.sin(t * 0.5 + k) * 6 * scale;
      g.lineWidth = card ? 1 : 1.5;
      strokes.forEach(([[ax, ay], [bx, by], [cx, cyy]], k) => {
        g.strokeStyle = k % 2 ? LINE : DIM;
        g.beginPath();
        g.moveTo(x0 + ax * width, cy + (ay - 0.5) * 90 * scale + sway(k));
        g.quadraticCurveTo(
          x0 + bx * width,
          cy + (by - 0.5) * 120 * scale,
          x0 + cx * width,
          cy + (cyy - 0.5) * 90 * scale,
        );
        g.stroke();
      });
      specks.forEach(([px, py]) => dot(g, x0 + px * width, cy + (py - 0.5) * 120 * scale, 1.4, DIM));
      glyphs.forEach(({ ch, lift, turn, skew, size }, i) => {
        g.save();
        g.translate(x0 + (width * (i + 1)) / (glyphs.length + 1), cy + lift * scale);
        g.rotate(turn);
        g.transform(1, 0, Math.tan(skew), 1, 0, 0);
        label(g, ch, 0, size * scale * 0.35, { size: size * scale, weight: 700, color: INK });
        g.restore();
      });
      const left = clamp(1 - game.time / game.round.limit);
      if (game.phase === 'play') {
        g.strokeStyle = accent;
        g.lineWidth = card ? 2 : 3;
        g.beginPath();
        g.moveTo(x0 + width * 0.1, cy + 62 * scale + (card ? 8 : 18));
        g.lineTo(x0 + width * (0.1 + 0.8 * left), cy + 62 * scale + (card ? 8 : 18));
        g.stroke();
      }
    },
  };
};
