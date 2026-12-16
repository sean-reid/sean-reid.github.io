import { INK, DIM, LINE, still, clamp, label, path, dot, ring } from './kit/draw.js';

/* Speed of sound in air at room temperature. */
const FEET_PER_MS = 1.125;
const WIDEST = 180;
const PLACES = { 'Same network': 14.7, 'Same region': 24.3, 'Across the country': 69.8, 'A video call': 150 };

export const about = {
  label: 'Two musicians drawn as far apart as sound would travel in the time the connection takes',
  caption:
    'The first three are medians measured over a simulated network, from one musician playing to the other hearing it. A video call is 150 milliseconds at best. The drawing turns each delay into the distance sound covers in air.',
  height: 320,
  controls: [
    { id: 'place', type: 'choice', label: 'Connection', options: Object.keys(PLACES), value: 'Same region' },
  ],
};

export default () => {
  let ms = PLACES['Same region'];
  let shown = ms;
  return {
    set(id, value) {
      ms = PLACES[value];
    },
    read: () => `${ms} ms, like standing ${Math.round(ms * FEET_PER_MS)} feet apart`,
    draw(g, w, h, t, accent) {
      shown += (ms - shown) * (still ? 1 : 0.12);
      const left = 24;
      const scale = (w - 48) / WIDEST;
      const x = (delay) => left + delay * FEET_PER_MS * scale;
      const y = h * 0.46;
      const limit = x(30);
      g.setLineDash([2, 7]);
      path(
        g,
        [
          [limit, y - h * 0.34],
          [limit, y + h * 0.3],
        ],
        DIM,
        2,
      );
      g.setLineDash([]);
      label(g, '30 ms', limit, y + h * 0.3 + 22, { size: 15, color: DIM });
      path(
        g,
        [
          [left, y],
          [w - 24, y],
        ],
        LINE,
        1.5,
      );

      const reach = x(shown) - left;
      const count = 4;
      g.save();
      g.beginPath();
      g.rect(left, 0, Math.max(0, reach), h);
      g.clip();
      for (let i = 0; i < count; i++) {
        const u = ((still ? 0.5 : t * 0.35) + i / count) % 1;
        g.globalAlpha = clamp(1.1 - u) * 0.9;
        g.strokeStyle = accent;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(left, y, Math.max(1, u * reach), -0.6, 0.6);
        g.stroke();
      }
      g.restore();
      dot(g, left, y, 10, accent);
      dot(g, x(shown), y, 10, INK);
      ring(g, x(shown), y, 17, INK, 1.5);
    },
  };
};
