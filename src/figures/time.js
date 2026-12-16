import { DIM, INK, LINE, TAU, dot, label, path, ring } from './kit/draw.js';

export const about = {
  label:
    'A black hole with a ship on a circular orbit, and two clock faces whose hands turn at different rates',
  caption:
    'The Earth clock is far from any mass. A full turn of its hand is one day, and the ship clock covers less of the turn. The orbit is circular and the black hole does not spin.',
  controls: [
    {
      id: 'radius',
      type: 'range',
      label: 'Orbit radius, in Schwarzschild radii',
      min: 3,
      max: 12,
      step: 0.5,
      value: 6,
    },
  ],
};

const DAY = 86400;
const CYCLE = 12;

/* Rate of a clock on a circular orbit at r Schwarzschild radii, gravity and speed together: sqrt(1 - 3 / (2r)). */
const shipRate = (radii) => Math.sqrt(1 - 1.5 / radii);

const lostText = (radii) => {
  const seconds = DAY * (1 - shipRate(radii));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds - hours * 3600) / 60);
  return hours ? `${hours} h ${minutes} min` : `${minutes} min`;
};

/* Draws a clock face with one hand and returns the hand's angle. */
function dial(g, x, y, r, turn, color) {
  ring(g, x, y, r, LINE, 1.4);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU;
    path(
      g,
      [
        [x + Math.cos(a) * r * 0.88, y + Math.sin(a) * r * 0.88],
        [x + Math.cos(a) * r, y + Math.sin(a) * r],
      ],
      DIM,
      1.2,
    );
  }
  const a = turn * TAU - TAU / 4;
  path(
    g,
    [
      [x, y],
      [x + Math.cos(a) * r * 0.84, y + Math.sin(a) * r * 0.84],
    ],
    color,
    2.6,
  );
  dot(g, x, y, 3, color);
  return a;
}

export default ({ card }) => {
  let radii = 6;
  return {
    set(id, value) {
      radii = value;
    },
    read: () => `At ${radii} Schwarzschild radii the ship clock loses ${lostText(radii)} each day`,
    draw(g, w, h, t, accent) {
      const r = card ? 3 + 4.5 * (1 + Math.sin(t * 0.4)) : radii;
      const rate = shipRate(r);
      const local = (t % CYCLE) / CYCLE;
      const cy = card ? h / 2 : h * 0.46;
      const dialR = Math.min(w * 0.14, h * 0.3);
      const earthX = dialR + 8;
      const shipX = w - earthX;
      const orbitScale = Math.min(h * 0.34, w / 2 - earthX - dialR - 8) / 12;
      const middle = w / 2;

      const ea = dial(g, earthX, cy, dialR, local, INK);
      const sa = dial(g, shipX, cy, dialR, local * rate, accent);
      g.strokeStyle = accent;
      g.lineWidth = card ? 2 : 3;
      g.beginPath();
      g.arc(shipX, cy, dialR * 0.84, sa, ea);
      g.stroke();

      dot(g, middle, cy, Math.max(2, orbitScale), INK);
      ring(g, middle, cy, r * orbitScale, LINE, 1.2);
      const angle = t * 0.9 * (6 / r) ** 1.5;
      dot(
        g,
        middle + Math.cos(angle) * r * orbitScale,
        cy + Math.sin(angle) * r * orbitScale,
        card ? 3 : 4.5,
        accent,
      );

      if (card) return;
      label(g, 'Earth', earthX, cy + dialR + 30, { size: 16 });
      label(g, 'Ship', shipX, cy + dialR + 30, { size: 16, color: accent });
    },
  };
};
