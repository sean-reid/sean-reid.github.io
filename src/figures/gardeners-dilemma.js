import { DIM, INK, LINE, clamp, dot, label, many, path, rnd, still } from './kit/draw.js';

export const about = {
  label: 'Five vines of different heights, each topped with a number that takes a Collatz step on every tick',
  caption:
    'Every 2.5 seconds each number halves if it is even, or triples and gains one if it is odd. Harvest a vine to score its number, and a harvest whose number is within 25 steps of your last one chains and multiplies the score.',
  height: 360,
  controls: [
    { id: 'pick', type: 'range', label: 'Vine', min: 1, max: 5, value: 1 },
    { id: 'harvest', type: 'button', label: 'Harvest' },
  ],
};

const COUNT = 5;
const POWERS = [4, 8, 16];
const step = (n) => (n % 2 ? 3 * n + 1 : n / 2);
const targets = (value) => {
  const found = new Set();
  for (let i = 0, n = value; i < 25 && n > 1; i++) found.add((n = step(n)));
  return found;
};
const multiplier = (length) => 1 + length * 0.5;

export default ({ card }) => {
  const period = card ? 1.6 : 2.5;
  let seed = 0;
  const sprout = (taken) => {
    const pool = many(22, (_, i) => i + 3).filter((n) => !POWERS.includes(n) && !taken.includes(n));
    return pool[Math.floor(rnd(seed++) * pool.length)];
  };
  const grow = () => {
    const values = [];
    while (values.length < COUNT) values.push(sprout(values));
    return values;
  };
  let vines = grow();
  let shown = vines.map((v) => v);
  let chain = { last: null, length: 0 };
  let score = 0;
  let selected = 0;
  let note = 'Harvest a vine to start a chain';
  let spent = 0;
  let clock = null;
  let box = { x: 0, width: 1 };

  const tick = () => {
    const alive = vines.filter(Boolean);
    vines = vines.map((v) => (v === null ? sprout(alive) : v <= 1 ? sprout(alive) : step(v)));
  };
  const reap = (i) => {
    const value = vines[i];
    if (!value) return;
    const chained = chain.last !== null && targets(chain.last).has(value);
    const length = chained ? chain.length + 1 : 0;
    const gained = Math.round(value * (chained ? multiplier(length) : 1));
    score += gained;
    chain = { last: value, length };
    vines[i] = null;
    note = chained
      ? `${value} chained for ${gained}, a chain of ${length}`
      : `${value} harvested for ${gained}, no chain`;
    if (still) tick();
  };
  const best = () => {
    const open = vines.map((v, i) => [v, i]).filter(([v]) => v);
    const linked = open.filter(([v]) => chain.last !== null && targets(chain.last).has(v));
    return (linked.length ? linked : open).sort((a, b) => b[0] - a[0])[0]?.[1];
  };

  return {
    set(id, value) {
      if (id === 'pick') selected = value - 1;
      if (id === 'harvest') reap(selected);
    },
    point(kind, x) {
      if (kind !== 'down') return;
      selected = clamp(Math.floor(((x - box.x) / box.width) * COUNT), 0, COUNT - 1);
      reap(selected);
    },
    read() {
      const next = `Score ${score}. A chained harvest next scores x${multiplier(chain.length + 1)}`;
      return chain.last === null ? note : `${note}. ${next}`;
    },
    draw(g, w, h, t, accent) {
      const dt = clock === null ? 0 : clamp(t - clock, 0, 0.1);
      clock = t;
      spent += dt;
      for (; spent >= period; spent -= period) {
        tick();
        if (card && chain.length < 9 && best() !== undefined && rnd(seed++) < 0.7) reap(best());
      }
      const linked = chain.last === null ? new Set() : targets(chain.last);
      const [margin, floor, top] = [card ? 14 : 24, h - (card ? 18 : 74), card ? 24 : 54];
      box = { x: margin, width: w - 2 * margin };
      const lane = box.width / COUNT;
      path(
        g,
        [
          [margin, floor],
          [w - margin, floor],
        ],
        LINE,
        1.2,
      );
      const peak = Math.log2(170);
      vines.forEach((value, i) => {
        const x = margin + (i + 0.5) * lane;
        const target = value ? ((floor - top) * Math.log2(value + 1)) / peak : 0;
        shown[i] = still ? target : shown[i] + (target - shown[i]) * clamp(dt * 7);
        const tip = floor - shown[i];
        const sway = Math.sin(t * 0.8 + i * 1.7) * (card ? 3 : 5) * (shown[i] / (floor - top));
        const chained = value && linked.has(value);
        if (!card && i === selected)
          path(
            g,
            [
              [x - lane * 0.32, floor + 14],
              [x + lane * 0.32, floor + 14],
            ],
            accent,
            2.4,
          );
        if (!value) return dot(g, x, floor, 3, DIM);
        path(
          g,
          many(16, (u) => [x + sway * u * u, floor - shown[i] * u]),
          chained ? accent : INK,
          card ? 1.8 : 2.4,
        );
        dot(g, x + sway, tip, card ? 4 + Math.log2(value) * 0.6 : 6, chained ? accent : INK);
        if (card) return;
        label(g, String(value), x + sway, tip - 16, { size: 20, color: chained ? accent : INK });
        label(g, `then ${value <= 1 ? 1 : step(value)}`, x, floor + 40, { size: 14, color: DIM });
      });
      path(
        g,
        [
          [margin, floor + 1],
          [margin + box.width * clamp(spent / period), floor + 1],
        ],
        DIM,
        2,
      );
    },
  };
};
