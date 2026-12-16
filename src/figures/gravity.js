import { DIM, INK, LINE, TAU, clamp, dot, path, ring, still } from './kit/draw.js';

export const about = {
  label:
    'A ship launched from the left of a black hole, with its path drawn as it escapes, orbits or falls in',
  caption:
    'The ship starts 20 units from the hole and follows the same softened inverse-square gravity and velocity Verlet steps as the game. Speed is set against escape velocity at the start, and aim tilts the launch toward the hole.',
  controls: [
    { id: 'speed', type: 'range', label: 'Speed, percent of escape', min: 15, max: 130, value: 65 },
    { id: 'aim', type: 'range', label: 'Aim toward the hole, degrees', min: -40, max: 40, value: 0 },
  ],
};

const GM = 50;
const SOFT = 0.1;
const HORIZON = 3.15;
const ARENA = 50;
const START = 20;
const STEP = 0.02;
const LIMIT = 170;
const KEEP = 8;

function accelerate(x, y) {
  const soft = x * x + y * y + SOFT * SOFT;
  const k = -GM / (soft * Math.sqrt(soft));
  return [x * k, y * k];
}

/* Velocity Verlet from the launch point until the ship crosses the horizon or the arena edge, or time runs out. */
function launch(speed, aimDegrees) {
  const v = Math.sqrt((2 * GM) / START) * (speed / 100);
  const aim = (aimDegrees * Math.PI) / 180;
  let [x, y, vx, vy] = [-START, 0, Math.sin(aim) * v, -Math.cos(aim) * v];
  let [ax, ay] = accelerate(x, y);
  const points = [[x, y]];
  let end = 'orbit';
  let closest = START;
  for (let i = 1; i * STEP <= LIMIT; i++) {
    x += vx * STEP + 0.5 * ax * STEP * STEP;
    y += vy * STEP + 0.5 * ay * STEP * STEP;
    const [bx, by] = accelerate(x, y);
    vx += 0.5 * (ax + bx) * STEP;
    vy += 0.5 * (ay + by) * STEP;
    [ax, ay] = [bx, by];
    const r = Math.hypot(x, y);
    closest = Math.min(closest, r);
    if (i % KEEP === 0) points.push([x, y]);
    if (r <= HORIZON) end = 'fall';
    else if (r >= ARENA) end = 'escape';
    if (end !== 'orbit') {
      points.push([x, y]);
      const turned = Math.atan2(vy, vx) - Math.atan2(-Math.cos(aim), Math.sin(aim));
      return {
        points,
        end,
        seconds: i * STEP,
        closest,
        bend: Math.abs(Math.atan2(Math.sin(turned), Math.cos(turned))),
      };
    }
  }
  return { points, end, seconds: LIMIT, closest, bend: 0 };
}

export default ({ card }) => {
  let speed = card ? 62 : 65;
  let aim = 0;
  let flight = launch(speed, aim);
  let began = null;
  const cycle = [62, 112, 24];
  return {
    set(id, value) {
      if (id === 'speed') speed = value;
      if (id === 'aim') aim = value;
      flight = launch(speed, aim);
      began = null;
    },
    read() {
      const { end, seconds, closest, bend } = flight;
      if (end === 'fall') return `Falls past the horizon after ${Math.round(seconds)} s`;
      if (end === 'escape') return `Escapes, its path bent by ${Math.round((bend * 180) / Math.PI)} degrees`;
      return `Orbits, never closer than ${(closest / 3).toFixed(1)} horizon radii`;
    },
    draw(g, w, h, t, accent) {
      const k = Math.min(w / 90, h / 56);
      const at = ([x, y]) => [w / 2 + x * k, h / 2 + y * k];
      const length = 7;
      began ??= t;
      const lap = card ? Math.floor((t - began) / (length + 1.5)) : 0;
      if (card && lap !== (flight.lap ?? 0)) {
        flight = launch(cycle[lap % cycle.length], 0);
        flight.lap = lap;
      }
      const run = still ? 1 : clamp(((t - began) % (length + 1.5)) / length);
      const index = Math.min(flight.points.length - 1, Math.floor(run * (flight.points.length - 1)));
      ring(g, ...at([0, 0]), START * k, LINE, 1);
      path(g, flight.points.map(at), LINE, 1.2);
      path(g, flight.points.slice(0, index + 1).map(at), INK, card ? 1.8 : 2.2);
      const [sx, sy] = at(flight.points[index]);
      const [px, py] = at(flight.points[Math.max(0, index - 1)]);
      const turn = Math.atan2(sy - py, sx - px);
      const size = card ? 6 : 9;
      g.fillStyle = accent;
      g.beginPath();
      g.moveTo(sx + Math.cos(turn) * size * 1.3, sy + Math.sin(turn) * size * 1.3);
      g.lineTo(sx + Math.cos(turn + 2.6) * size, sy + Math.sin(turn + 2.6) * size);
      g.lineTo(sx + Math.cos(turn - 2.6) * size, sy + Math.sin(turn - 2.6) * size);
      g.fill();
      if (!card && index === 0) {
        const v = Math.sqrt((2 * GM) / START) * (speed / 100) * 12 * k;
        const a = (aim * Math.PI) / 180;
        path(g, [at([-START, 0]), [w / 2 - START * k + Math.sin(a) * v, h / 2 - Math.cos(a) * v]], DIM, 1.4);
      }
      g.fillStyle = '#0b0d0c';
      g.beginPath();
      g.arc(...at([0, 0]), HORIZON * k, 0, TAU);
      g.fill();
      ring(g, ...at([0, 0]), HORIZON * k, INK, 1.8);
      dot(g, ...at([-START, 0]), 2.5, DIM);
    },
  };
};
