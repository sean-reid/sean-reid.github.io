import { TAU, THETA, FONT, clamp, ease, mix, frac } from '../kit/draw.js';

export const about = {
  label: 'Powers of 2 and 3 on a logarithmic line that rolls up into a circle',
  steps: [
    {
      title: 'Powers of 2 and powers of 3',
      text: 'The scale is logarithmic, so each doubling is one unit. Powers of 2 are above the line and powers of 3 below.',
    },
    {
      title: 'The gap to the next power of 2',
      text: "From 27 to 32 is 5, which is 12 in base 3. From 81 to 128 is 47, which is 1202. Multiplication isn't definable here, but comparing a gap with powers of 3 reads off its leading digits.",
    },
    {
      title: 'Only the position matters',
      text: 'Wrap the line so each doubling is one turn. Then 3<sup>n</sup> sits at the fractional part of n log<sub>2</sub> 3. That position alone fixes the gap as a proportion of 3<sup>n</sup>, and so its leading digits.',
    },
    {
      title: 'The positions never repeat',
      text: 'Since log<sub>2</sub> 3 is irrational, no two powers of 3 share a position, and together they come arbitrarily close to every point on the circle.',
    },
    {
      title: 'Asking for digits',
      text: 'Prescribing the leading digits of the gap means prescribing a short interval. Some power of 3 lands in any interval. Move this one to see which is first.',
      controls: [
        {
          id: 'aim',
          type: 'range',
          label: 'Position of the interval, in thousandths',
          min: 0,
          max: 999,
          value: 640,
        },
      ],
    },
    {
      title: 'Writing down a run',
      text: 'The digits of one gap can hold the line number, the two counters, and a pointer to the previous power. A run that stops becomes a chain of powers of 3. These six intervals are only an illustration.',
    },
  ],
};

const HALF = 0.009;
const CODES = [0.12, 0.55, 0.31, 0.83, 0.44, 0.7];
const lands = (n, c) => {
  const d = Math.abs(frac(n * THETA) - c);
  return Math.min(d, 1 - d) < HALF;
};
const first = (c, from) => {
  for (let n = from; n < 5000; n++) if (lands(n, c)) return n;
  return -1;
};
const hits = [];
CODES.reduce((from, c) => {
  const n = first(c, from);
  hits.push(n);
  return n + 1;
}, 1);

export default () => {
  let aim = 0.64;
  return {
    set(id, value) {
      aim = value / 1000;
    },
    draw(g, w, h, t, p, phone) {
      const m = ease((p - 1.3) / 0.6),
        r = phone ? Math.min(w * 0.35, h * 0.25) : Math.min(h * 0.37, w * 0.25);
      const cx0 = phone ? w / 2 : w * 0.66,
        cy = phone ? h * 0.34 : h * 0.5;
      const span = phone ? w - 36 : w * 0.6,
        L = mix(span / 7.4, TAU * r, m),
        k = Math.max(m, 1e-4),
        R = L / (TAU * k);
      const y0 = mix(cy, cy - r, m),
        x0 = cx0 - (1 - m) * 0.5 * L;
      const pos = (s) => {
        const a = TAU * k * (s - 3);
        return [x0 + R * Math.sin(a), y0 + R * (1 - Math.cos(a)), a];
      };
      const font = (px, b = 400) => (g.font = `${b} ${px}px ${FONT}`);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.strokeStyle = '#565c55';
      g.lineWidth = 1.2;
      g.beginPath();
      for (let i = 0; i <= 420; i++) {
        const [x, y] = pos(-0.2 + (7.4 * i) / 420);
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
      const flat = 1 - ease((m - 0.02) * 5),
        gap = ease(p - 0.3) * (1 - ease((p - 1.9) * 2));
      for (const n of [3, 4]) {
        g.strokeStyle = '#ff6fa8';
        g.globalAlpha = n === 3 ? gap * (1 - m) : gap;
        g.lineWidth = 4;
        g.beginPath();
        for (let i = 0; i <= 60; i++) {
          const [x, y] = pos(mix(n * THETA, Math.ceil(n * THETA), i / 60));
          i ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
      }
      g.globalAlpha = 1;
      for (let i = 0; i <= 7; i++) {
        const [x, y, a] = pos(i);
        g.strokeStyle = '#f1f3ee';
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 13 * Math.sin(a), y - 13 * Math.cos(a));
        g.stroke();
        g.globalAlpha = flat;
        g.fillStyle = '#a5aaa2';
        font(phone ? 14 : 18);
        g.fillText(2 ** i, x, y - 28);
        g.globalAlpha = 1;
      }
      if (m > 0.9) {
        g.globalAlpha = (m - 0.9) * 10;
        g.fillStyle = '#a5aaa2';
        font(15);
        g.fillText('every power of 2', cx0, cy - r - 28);
        g.globalAlpha = 1;
      }
      const N = Math.round(4 + 10 * ease(p - 1.2) + 420 * Math.pow(clamp(p - 2.3), 2));
      const dim = 1 - 0.65 * ease(p - 3.4);
      for (let n = 0; n <= N; n++) {
        const s = n * THETA;
        if (n > 4 && m < 0.5) continue;
        const [x, y] = pos(m > 0.5 ? (n > 4 ? 3 + frac(s) : s) : s);
        g.globalAlpha = dim * (n > 4 ? ease((m - 0.5) * 3) : 1);
        g.fillStyle = '#ffd9e8';
        g.beginPath();
        g.arc(x, y, mix(5.5, N > 60 ? 2.2 : 4, m), 0, 7);
        g.fill();
        if (n < 5) {
          g.globalAlpha = flat;
          font(phone ? 16 : 22, 500);
          g.fillText(3 ** n, x, y + 30);
        }
      }
      g.globalAlpha = 1;
      const arc = (c, al, col) => {
        g.globalAlpha = al;
        g.strokeStyle = col;
        g.lineWidth = 12;
        g.beginPath();
        g.arc(cx0, cy, r + 12, (c - HALF) * TAU - Math.PI / 2, (c + HALF) * TAU - Math.PI / 2);
        g.stroke();
        g.globalAlpha = 1;
      };
      const xy = (c) => [cx0 + r * Math.cos(c * TAU - Math.PI / 2), cy + r * Math.sin(c * TAU - Math.PI / 2)];
      const pick = ease((p - 3.3) * 2) * (1 - ease((p - 4.35) * 3));
      if (pick > 0.01) {
        arc(aim, pick, '#ff6fa8');
        const n = first(aim, 1),
          [x, y] = xy(frac(n * THETA));
        g.globalAlpha = pick;
        g.fillStyle = '#ff6fa8';
        g.beginPath();
        g.arc(x, y, 7, 0, 7);
        g.fill();
        g.fillStyle = '#f1f3ee';
        font(phone ? 50 : 76, 500);
        g.fillText(n, cx0, cy - 6);
        font(15);
        g.fillStyle = '#a5aaa2';
        g.fillText('multiplications by 3', cx0, cy + (phone ? 34 : 48));
        g.globalAlpha = 1;
      }
      const run = clamp((p - 4.35) / 0.65);
      if (run > 0) {
        CODES.forEach((c) => arc(c, ease(run * 3), '#5d635c'));
        const q = run * (hits.length - 1) * 1.02;
        g.strokeStyle = '#ff6fa8';
        g.lineWidth = 2;
        g.beginPath();
        hits.forEach((n, i) => {
          const [x, y] = xy(frac(n * THETA));
          if (!i) return g.moveTo(x, y);
          const f = clamp(q - i + 1);
          if (f <= 0) return;
          const [a, b] = xy(frac(hits[i - 1] * THETA));
          g.lineTo(mix(a, x, f), mix(b, y, f));
        });
        g.stroke();
        hits.forEach((n, i) => {
          if (i > q + 0.01) return;
          const c = frac(n * THETA),
            [x, y] = xy(c),
            a = c * TAU - Math.PI / 2;
          g.fillStyle = '#ff6fa8';
          g.beginPath();
          g.arc(x, y, 6, 0, 7);
          g.fill();
          g.fillStyle = '#f1f3ee';
          font(15, 500);
          g.fillText(
            (phone ? '' : 'step ') + (i + 1),
            cx0 + (r + (phone ? 32 : 46)) * Math.cos(a),
            cy + (r + 34) * Math.sin(a),
          );
        });
      }
      g.textBaseline = 'alphabetic';
    },
  };
};
