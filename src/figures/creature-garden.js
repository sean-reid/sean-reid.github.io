import { DIM, INK, LINE, TAU, clamp, dot, label, path, still } from './kit/draw.js';
import { seeded } from './kit/seeded.js';

export const about = {
  label: 'Creatures with tentacles chasing scattered food, with a line of their number over time',
  caption:
    "The creatures follow the project's rules for hunger, eating and arrivals, in a scaled copy of its world. The line below is the number of creatures over the last minute.",
  controls: [
    { id: 'food', type: 'range', label: 'Food per second', min: 0, max: 6, step: 0.1, value: 2.5 },
    { id: 'restart', type: 'button', label: 'Restart' },
  ],
};

const WIDTH = 1200;
const STEP = 1 / 60;
const MOST = { creatures: 70, food: 140 };
const WINDOW = 60;

function world(height, seed) {
  const rng = seeded(seed);
  const spawn = () => {
    const size = 15 + rng() * 10;
    return {
      x: rng() * WIDTH,
      y: rng() * height,
      vx: rng() - 0.5,
      vy: rng() - 0.5,
      size,
      age: 0,
      maxAge: 5000 + rng() * 2000,
      hunger: 0,
      arms: 6 + rng.int(3),
      phase: rng() * TAU,
    };
  };
  const state = { creatures: Array.from({ length: 3 }, spawn), food: [], history: [], clock: 0, since: 0 };
  /* One frame of the project's rules at 60 frames a second. */
  state.step = (foodPerSecond) => {
    const { creatures, food } = state;
    state.clock += STEP;
    if (rng() < 0.01 && creatures.length < MOST.creatures) creatures.push(spawn());
    if (rng() < foodPerSecond * STEP && food.length < MOST.food)
      food.push({ x: rng() * WIDTH, y: rng() * height, size: 5 + rng() * 5, age: 0 });
    for (const c of creatures) {
      c.age++;
      c.hunger += 0.001;
      let near = null;
      let best = Infinity;
      for (const f of food) {
        const d = Math.hypot(f.x - c.x, f.y - c.y);
        if (d < best) [near, best] = [f, d];
      }
      if (near) {
        c.vx += ((near.x - c.x) / best) * 0.05;
        c.vy += ((near.y - c.y) / best) * 0.05;
        if (best < c.size + near.size) {
          food.splice(food.indexOf(near), 1);
          c.size = Math.min(c.size + 0.5, 34);
          c.hunger = Math.max(0, c.hunger - 0.5);
        }
      }
      for (const o of creatures) {
        const d = Math.hypot(c.x - o.x, c.y - o.y);
        const gap = c.size + o.size + 4;
        if (o !== c && d < gap && d > 0) {
          c.vx += ((c.x - o.x) / d) * ((gap - d) / gap) * 0.05;
          c.vy += ((c.y - o.y) / d) * ((gap - d) / gap) * 0.05;
        }
      }
      c.vx *= 0.95;
      c.vy *= 0.95;
      c.x = clamp(c.x + c.vx, c.size, WIDTH - c.size);
      c.y = clamp(c.y + c.vy, c.size, height - c.size);
    }
    state.creatures = creatures.filter((c) => c.age <= c.maxAge && c.hunger < 1);
    for (const f of food) f.age++;
    state.food = food.filter((f) => f.age <= 300);
    if (state.clock - state.since >= 0.5) {
      state.since = state.clock;
      state.history.push(state.creatures.length);
      if (state.history.length > WINDOW * 2) state.history.shift();
    }
  };
  return state;
}

export default ({ card }) => {
  let food = 2.5;
  let seed = 1;
  let sim = null;
  let height = 0;
  let last = null;
  const settle = () => {
    if (!sim) return;
    for (let i = 0; i < 1800; i++) sim.step(food);
  };
  return {
    set(id, value) {
      if (id === 'food') food = value;
      else seed += 1;
      if (id === 'restart') sim = null;
      if (still) settle();
    },
    read() {
      return sim ? `${sim.creatures.length} creatures and ${sim.food.length} pieces of food` : '';
    },
    draw(g, w, h, t, accent) {
      const chart = card ? 22 : 70;
      const k = Math.min(1, w / WIDTH) * (card ? 1.1 : 1);
      const worldHeight = (h - chart - 6) / k;
      if (!sim || Math.abs(worldHeight - height) > 1) {
        const fresh = !sim;
        height = worldHeight;
        sim = world(height, seed);
        if (fresh || still) settle();
        else for (let i = 0; i < 1200; i++) sim.step(food);
      }
      const dt = last === null ? 0 : clamp(t - last, 0, 0.1);
      last = t;
      if (!still) for (let acc = dt; acc > 0; acc -= STEP) sim.step(food);
      for (const f of sim.food) dot(g, f.x * k, f.y * k, Math.max(1.5, f.size * k * 0.6), DIM);
      for (const c of sim.creatures) {
        const color = c.hunger > 0.7 ? DIM : INK;
        g.strokeStyle = color;
        g.lineWidth = card ? 1 : 1.3;
        g.beginPath();
        g.arc(c.x * k, c.y * k, c.size * k, 0, TAU);
        for (let i = 0; i < c.arms; i++) {
          const a = c.phase + (i * TAU) / c.arms + Math.sin(t * 1.5 + i + c.phase) * 0.25;
          const r = c.size * k;
          g.moveTo(c.x * k + Math.cos(a) * r, c.y * k + Math.sin(a) * r);
          g.quadraticCurveTo(
            c.x * k + Math.cos(a + 0.4) * r * 1.7,
            c.y * k + Math.sin(a + 0.4) * r * 1.7,
            c.x * k + Math.cos(a + 0.2) * r * 2.3,
            c.y * k + Math.sin(a + 0.2) * r * 2.3,
          );
        }
        g.stroke();
      }
      const top = h - chart;
      const peak = Math.max(40, ...sim.history);
      const [x0, x1] = [4, w - 4];
      g.strokeStyle = LINE;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x0, h - 4);
      g.lineTo(x1, h - 4);
      g.stroke();
      path(
        g,
        sim.history.map((n, i) => [
          x0 + (i / (WINDOW * 2 - 1)) * (x1 - x0),
          h - 4 - (n / peak) * (chart - 8),
        ]),
        accent,
        card ? 1.6 : 2,
      );
      if (!card)
        label(g, `${sim.creatures.length} creatures`, w - 4, top + 14, {
          size: 14,
          color: DIM,
          align: 'right',
        });
    },
  };
};
