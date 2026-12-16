import { DIM, INK, clamp, ease, label, still } from './kit/draw.js';

const BANANA = 0.18;
const THINGS = [
  ['Hamster', 0.13, 'body length'],
  ['Giraffe', 5.5, 'height'],
  ['Humpback whale', 15, 'body length'],
  ['Niagara Falls', 51, 'height of Horseshoe Falls'],
  ['Giant sequoia', 84, 'height of General Sherman'],
  ['Empire State Building', 381, 'height to the roof'],
  ['Mount Everest', 8849, 'summit elevation'],
];

export const about = {
  label: 'A length laid out as bananas drawn end to end in rows',
  caption:
    'Each banana is 0.18 m, the length the project uses. Whole bananas fill the rows, and the last one is cut where the measurement ends.',
  controls: [
    {
      id: 'thing',
      type: 'choice',
      label: 'Measure',
      options: THINGS.map(([name]) => name),
      value: 'Giraffe',
    },
  ],
};

const count = (n) => (n < 10 ? n.toFixed(1) : Math.round(n).toLocaleString('en-US'));

/* The banana length that lets n of them fit in the box, and how many fit across. */
function pack(n, w, h) {
  let length = Math.min(w * 0.4, Math.sqrt((w * h * 0.8) / (n * 0.42)));
  for (;;) {
    const across = Math.max(1, Math.floor(w / length));
    const rows = Math.floor(h / (length * 0.42));
    if (across * rows >= Math.ceil(n) || length < 1.2) return { length, across };
    length *= 0.97;
  }
}

/* One banana, stem at the left, in a box of length by 0.42 length; share cuts it short. */
function banana(g, length, x, y, share) {
  if (length < 5) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + length * share * 0.8, y);
    return g.stroke();
  }
  const p = (u, v) => [x + u * length, y + (v - 0.3) * length];
  g.save();
  if (share < 1) {
    g.beginPath();
    g.rect(x, y - length, length * share, 2 * length);
    g.clip();
  }
  g.beginPath();
  g.moveTo(...p(0.06, 0.03));
  g.lineTo(...p(0.11, 0));
  g.bezierCurveTo(...p(0.2, 0.22), ...p(0.62, 0.26), ...p(0.9, 0.04));
  g.lineTo(...p(0.95, 0.08));
  g.bezierCurveTo(...p(0.78, 0.44), ...p(0.22, 0.48), ...p(0.06, 0.03));
  if (length > 24) {
    g.moveTo(...p(0.15, 0.14));
    g.bezierCurveTo(...p(0.3, 0.35), ...p(0.66, 0.34), ...p(0.88, 0.12));
  }
  g.stroke();
  g.restore();
}

export default ({ card }) => {
  let index = 1;
  let since = null;
  return {
    set(id, value) {
      index = THINGS.findIndex(([name]) => name === value);
      since = null;
    },
    read() {
      const [name, meters] = THINGS[index];
      return `${name}: ${meters.toLocaleString('en-US')} m, or ${count(meters / BANANA)} bananas`;
    },
    draw(g, w, h, t, accent) {
      since ??= t;
      const pick = card ? Math.floor(t / 3.2) % THINGS.length : index;
      const [name, meters, what] = THINGS[pick];
      const n = meters / BANANA;
      const reveal = still ? 1 : card ? ease(((t % 3.2) / 3.2) * 2.4) : ease((t - since) / 1.4);
      const head = card ? 6 : w < 500 ? 84 : 64;
      const box = [card ? 10 : 4, head + 10, w - (card ? 20 : 8), h - head - (card ? 12 : 40)];
      const { length, across } = pack(n, box[2], box[3]);
      const pitch = length * 0.42;
      const total = n * reveal;
      g.lineWidth = length > 14 ? 1.5 : 1;
      g.strokeStyle = length < 6 ? DIM : INK;
      const whole = Math.floor(total);
      if (length < 5) {
        g.setLineDash([length * 0.8, length * 0.2]);
        g.beginPath();
        for (let i = 0; i < whole; i += across) {
          const y = box[1] + length * 0.3 + (i / across) * pitch;
          g.moveTo(box[0], y);
          g.lineTo(box[0] + Math.min(across, whole - i) * length, y);
        }
        g.stroke();
        g.setLineDash([]);
      }
      for (let i = 0; i < whole && length >= 5; i++)
        banana(
          g,
          length,
          box[0] + (i % across) * length,
          box[1] + length * 0.3 + Math.floor(i / across) * pitch,
          1,
        );
      const partial = total - whole;
      if (partial > 0.01 && total <= n + 1e-9) {
        g.strokeStyle = accent;
        g.lineWidth = length > 14 ? 2 : 1.4;
        banana(
          g,
          length,
          box[0] + (whole % across) * length,
          box[1] + length * 0.3 + Math.floor(whole / across) * pitch,
          partial,
        );
      }
      if (card) return;
      g.strokeStyle = INK;
      g.lineWidth = 1.5;
      banana(g, 40, 4, h - 10, 1);
      label(g, 'one banana, 0.18 m', 54, h - 8, { size: 14, color: DIM, align: 'left' });
      label(g, name, 4, 30, { size: 26, align: 'left' });
      label(g, `${meters.toLocaleString('en-US')} m, ${what}`, 4, 54, {
        size: 14,
        color: DIM,
        align: 'left',
      });
      const at = w < 500 ? [4, 78] : [w - 4, 30];
      label(g, `${count(n * reveal)} bananas`, at[0], at[1], {
        size: 26,
        color: accent,
        align: w < 500 ? 'left' : 'right',
      });
    },
  };
};
