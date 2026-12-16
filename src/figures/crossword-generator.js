import { INK, LINE, clamp, label, rnd, still } from './kit/draw.js';

export const about = {
  label: 'A five by five crossword grid being filled by a search that backs up when a word fails',
  caption:
    'A search fills the six long slots with words from a small list and backs up when a crossing letter fails. The project describes the same constraints to a SAT solver.',
  controls: [
    { id: 'step', type: 'button', label: 'Step' },
    { id: 'run', type: 'button', label: 'Run' },
    { id: 'shuffle', type: 'button', label: 'Shuffle words' },
  ],
};

const FIVES =
  'there other first after state being under world three while great right found still might place given order power small point group often never water large every again human later study table early think value level press using means based times child known court going least young whole words total taken local light class party terms major sense model south along field money short woman north force third quite clear trade thing lower cause close heart story space basis paper blood range needs union today basic works hands below front stage issue parts labor board alone river music heard final earth voice leave march costs legal truth bring image sound scale equal cross start civil rates staff write peace phase share built plant chief occur moral tried style green moved noted seven stock allow learn upper event speak brown daily stand eight begin offer round claim ready focus doubt wrong names urban heavy henry serve sales month prior hence fixed index avoid smith cover older trust steps reach carry shape exist apply speed glass ratio check spent visit stone error enter trial piece worth rural scene peter aware drive drawn mouth judge royal break happy maybe agent input guide roman sleep metal novel broad block build bound radio layer usual apart brief cycle plate youth forth limit steel solid store coast ideal inner spoke plane fresh false entry rapid grant watch shift agree sight minor curve depth motor grand prove touch frame dream'.split(
    ' ',
  );

const SIZE = 5;
const SEEDS = [8, 19, 71, 45, 14, 6, 34, 25, 57];
const SLOTS = [
  ['a', 0],
  ['d', 0],
  ['d', 2],
  ['d', 4],
  ['a', 2],
  ['a', 4],
];
const cellsOf = ([dir, k]) => Array.from({ length: SIZE }, (_, i) => (dir === 'a' ? [k, i] : [i, k]));
const block = (r, c) => r % 2 === 1 && c % 2 === 1;

/* Depth-first search, recorded as events: a word placed, or a word taken back off after its crossings dead-ended. */
const search = (seed) => {
  const order = FIVES.map((word, i) => [rnd(i + seed * 1000), word])
    .sort((a, b) => a[0] - b[0])
    .map(([, w]) => w);
  const grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(''));
  const events = [];
  const tried = [0];
  const put = [];
  const used = new Set();
  let depth = 0;
  while (depth >= 0 && depth < SLOTS.length) {
    const cells = cellsOf(SLOTS[depth]);
    let placed = false;
    while (tried[depth] < order.length) {
      const word = order[tried[depth]++];
      if (used.has(word) || !cells.every(([r, c], i) => !grid[r][c] || grid[r][c] === word[i])) continue;
      put[depth] = { word, before: cells.map(([r, c]) => grid[r][c]) };
      cells.forEach(([r, c], i) => (grid[r][c] = word[i]));
      used.add(word);
      events.push({ kind: 'place', slot: depth, word });
      tried[++depth] = 0;
      placed = true;
      break;
    }
    if (!placed) {
      depth--;
      const { word, before } = put[depth];
      used.delete(word);
      cellsOf(SLOTS[depth]).forEach(([r, c], i) => (grid[r][c] = before[i]));
      events.push({ kind: 'back', slot: depth, word });
    }
  }
  return events;
};

/* The grid, the words on it and the backtracks taken after the first n events. */
const replay = (events, n) => {
  const grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(''));
  const stack = [];
  let backs = 0;
  for (const { kind, slot, word } of events.slice(0, n)) {
    const cells = cellsOf(SLOTS[slot]);
    if (kind === 'place') {
      stack.push(cells.map(([r, c]) => grid[r][c]));
      cells.forEach(([r, c], i) => (grid[r][c] = word[i]));
    } else {
      backs++;
      const before = stack.pop();
      cells.forEach(([r, c], i) => (grid[r][c] = before[i]));
    }
  }
  return { grid, placed: stack.length, backs, last: events[n - 1] };
};

export default ({ card }) => {
  let round = 0;
  let events = search(SEEDS[0]);
  let at = card ? 0 : Math.min(7, events.length);
  let running = false;
  let carry = 0;
  let last = null;
  let ghost = null;
  const advance = (k) => {
    at = clamp(at + k, 0, events.length);
    if (at > 0 && events[at - 1].kind === 'back') ghost = { ...events[at - 1], when: null };
  };
  return {
    set(id) {
      if (id === 'step') advance(1);
      if (id === 'run') {
        running = !running;
        if (running) still ? advance(events.length) : advance(1);
      }
      if (id === 'shuffle') {
        round = (round + 1) % SEEDS.length;
        events = search(SEEDS[round]);
        at = 0;
        ghost = null;
      }
    },
    read() {
      const { placed, backs } = replay(events, at);
      return at === events.length
        ? `Filled: ${SLOTS.length} words placed after ${backs} backtracks`
        : `${placed} of ${SLOTS.length} words placed, ${backs} backtracks`;
    },
    draw(g, w, h, t, accent) {
      let index = at;
      if (card) index = Math.floor(t * 14) % (events.length + 30);
      else if (running && !still) {
        const rate = Math.max(30, events.length / 8);
        carry += clamp(t - (last ?? t), 0, 0.05) * rate;
        last = t;
        if (carry >= 1) {
          advance(Math.floor(carry));
          carry %= 1;
          if (at === events.length) running = false;
        }
        index = at;
      } else last = t;
      const { grid, last: event } = replay(events, Math.min(index, events.length));
      if (event?.kind === 'back') {
        ghost ??= { ...event };
        ghost.when ??= t;
      }
      const cell = Math.min(w, h) / (SIZE + 0.7);
      const x0 = (w - cell * SIZE) / 2;
      const y0 = (h - cell * SIZE) / 2;
      const filling =
        event?.kind === 'place'
          ? new Set(cellsOf(SLOTS[event.slot]).map(([r, c]) => r * SIZE + c))
          : new Set();
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          const [x, y] = [x0 + c * cell, y0 + r * cell];
          if (block(r, c)) {
            g.fillStyle = LINE;
            g.fillRect(x + 1, y + 1, cell - 2, cell - 2);
            continue;
          }
          g.strokeStyle = LINE;
          g.lineWidth = 1.4;
          g.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
          if (grid[r][c])
            label(g, grid[r][c].toUpperCase(), x + cell / 2, y + cell * 0.67, {
              size: cell * 0.5,
              color: filling.has(r * SIZE + c) ? accent : INK,
            });
        }
      }
      if (ghost && event?.kind === 'back' && ghost.when !== null) {
        const fade = 1 - clamp((t - ghost.when) / 0.5);
        g.globalAlpha = fade;
        cellsOf(SLOTS[ghost.slot]).forEach(([r, c], i) =>
          label(g, ghost.word[i].toUpperCase(), x0 + (c + 0.5) * cell, y0 + (r + 0.67) * cell, {
            size: cell * 0.5,
            color: accent,
          }),
        );
        g.globalAlpha = 1;
      }
    },
  };
};
