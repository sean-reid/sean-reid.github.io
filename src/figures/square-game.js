import { INK, still, clamp, ease, rnd, path, dot, ring } from './kit/draw.js';
import { answer, cell, column, completed, row, threats } from './square/rule.js';

export const about = {
  label: 'A square board of dots with the stones of both players',
  caption:
    "You play second, against the strategy from the paper. Tap a point to place a stone. The ring marks the point you have to take to stop a square. Play for me takes that point, or a random one when you're free to choose.",
  height: 520,
  controls: [
    { id: 'play', type: 'button', label: 'Play for me' },
    { id: 'again', type: 'button', label: 'New game' },
    { id: 'size', type: 'choice', label: 'Board', options: ['6', '7', '8', '9'], value: '7' },
  ],
};

export default () => {
  let n = 7;
  let mine, theirs, line, won, placed;
  let games = 0;
  const rule = () => {
    const next = answer(n, mine, theirs, line);
    line = next.line;
    mine.push(next.move);
    won = completed(n, mine);
    placed = null;
  };
  const reset = () => {
    mine = [];
    theirs = [];
    line = null;
    games++;
    rule();
  };
  const open = (z) => !mine.includes(z) && !theirs.includes(z);
  const danger = () => (won ? [] : threats(n, mine, [...mine, ...theirs]));
  const reply = (z) => {
    theirs.push(z);
    rule();
  };
  reset();
  return {
    set(id, value) {
      if (id === 'size') n = Number(value);
      if (id !== 'play') return reset();
      if (won) return reset();
      const free = [];
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (open(cell(r, c))) free.push(cell(r, c));
      reply(danger()[0] ?? free[Math.floor(rnd(games * 31 + theirs.length * 7 + n) * free.length)]);
    },
    point(kind, x, y, w, h) {
      if (kind !== 'down' || won) return;
      const gap = Math.min(w, h) / n;
      const c = Math.floor((x - w / 2) / gap + n / 2);
      const r = Math.floor((y - h / 2) / gap + n / 2);
      if (r >= 0 && c >= 0 && r < n && c < n && open(cell(r, c))) reply(cell(r, c));
    },
    read() {
      if (won) return `The rule wins on move ${mine.length}`;
      const count = danger().length;
      if (count > 1) return 'Two squares are threatened, and you can stop one';
      if (count) return 'You have to take the ringed point';
      return theirs.length ? 'Your move, anywhere you like' : 'Your first move';
    },
    draw(g, w, h, t, accent) {
      placed ??= t;
      const gap = Math.min(w, h) / n;
      const at = (z) => [w / 2 + (column(z) - (n - 1) / 2) * gap, h / 2 + (row(z) - (n - 1) / 2) * gap];
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) dot(g, ...at(cell(r, c)), 2.5, '#5d635c');
      if (won)
        path(
          g,
          [0, 1, 3, 2, 0].map((i) => at(won[i])),
          accent,
          4,
        );
      const radius = gap * 0.32;
      const grow = still ? 1 : clamp(ease((t - placed) / 0.3));
      theirs.forEach((z) => dot(g, ...at(z), radius, INK));
      mine.forEach((z, i) => dot(g, ...at(z), radius * (i === mine.length - 1 ? grow : 1), accent));
      for (const z of danger()) ring(g, ...at(z), radius, INK, 2);
    },
  };
};
