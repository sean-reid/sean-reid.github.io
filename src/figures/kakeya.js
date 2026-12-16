import { INK, TAU, clamp, dot, ease, mix, path } from './kit/draw.js';

export const about = {
  label: 'A triangle cut into slivers that slide over each other, with a needle turning inside',
  caption:
    'The triangle is cut from its top corner into equal slivers, and neighbors slide together in pairs, then in pairs of pairs. Each sliver keeps its directions, so the needle loses none.',
  controls: [
    { id: 'cuts', type: 'range', label: 'Rounds of cutting', min: 0, max: 6, value: 4 },
    { id: 'slide', type: 'range', label: 'Overlap, percent', min: 0, max: 100, value: 70 },
  ],
};

/* Left edge on the unit base of each of 2^rounds slivers after the slides. */
function shifts(rounds, amount) {
  const n = 2 ** rounds;
  const left = Array.from({ length: n }, (_, i) => i / n);
  for (let size = 1; size < n; size *= 2)
    for (let i = 0; i < n; i += 2 * size) {
      const move = (amount * size) / n / 2;
      for (let k = 0; k < size; k++) {
        left[i + k] += move;
        left[i + size + k] -= move;
      }
    }
  return left;
}

/* The share of the original triangle still covered, from 240 horizontal slices. */
function covered(left) {
  const n = left.length;
  let sum = 0;
  for (let s = 0; s < 240; s++) {
    const y = (s + 0.5) / 240;
    const spans = left
      .map((x, i) => {
        const apex = 0.5 + x - i / n;
        return [mix(x, apex, y), mix(x + 1 / n, apex, y)];
      })
      .sort((a, b) => a[0] - b[0]);
    let end = -Infinity;
    for (const [a, b] of spans) {
      sum += Math.max(0, b - Math.max(a, end));
      end = Math.max(end, b);
    }
  }
  return sum / 240 / 0.5;
}

export default ({ card }) => {
  let rounds = 4;
  let amount = 0.7;
  let left = shifts(rounds, amount);
  let area = covered(left);
  return {
    set(id, value) {
      if (id === 'cuts') rounds = value;
      if (id === 'slide') amount = value / 100;
      left = shifts(rounds, amount);
      area = covered(left);
    },
    read: () => `${2 ** rounds} slivers cover ${Math.round(area * 100)}% of the triangle's area`,
    draw(g, w, h, t, accent) {
      const tall = h * 0.82;
      const base = Math.min(w * 0.8, tall * 1.15);
      const X = (x) => w / 2 + (x - 0.5) * base;
      const y0 = h * 0.92;
      const n = left.length;
      const corners = (i) => [
        [X(left[i]), y0],
        [X(left[i] + 1 / n), y0],
        [X(0.5 + left[i] - i / n), y0 - tall],
      ];
      for (let i = 0; i < n; i++) {
        const [a, b, c] = corners(i);
        g.globalAlpha = 0.16;
        g.fillStyle = INK;
        g.beginPath();
        g.moveTo(...a);
        g.lineTo(...b);
        g.lineTo(...c);
        g.fill();
        g.globalAlpha = card ? 0.4 : 0.55;
        path(g, [a, b, c, a], INK, 0.8);
      }
      g.globalAlpha = 1;
      const at = (0.5 - 0.5 * Math.cos((t * TAU) / 16)) * n;
      const i = Math.min(n - 1, Math.floor(at));
      const [a, b, c] = corners(i);
      const foot = [mix(a[0], b[0], ease(clamp(at - i))), y0];
      path(g, [foot, c], accent, card ? 2.4 : 3);
      dot(g, ...foot, card ? 3 : 4, accent);
    },
  };
};
