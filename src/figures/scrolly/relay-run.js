import { TAU, INK, FONT, still, clamp, ease, mix, frac, rnd, many, dot, ring, path } from '../kit/draw.js';
import { weave } from '../kit/weave.js';

export const about = {
  label:
    'A cord of threads enters a ring, tangles, is checked, is sent back, comes out ordered and leaves as one cord',
  steps: [
    {
      title: 'A plan goes in',
      text: "A brief, a list of tasks, the checks each one has to pass, and the most I'm willing to spend. Nothing runs until I say yes.",
    },
    {
      title: 'The agent works inside a wall',
      text: 'It gets a copy of the files in a container with no internet. The one way out leads to the model, and the gateway there holds the real API key.',
    },
    {
      title: 'The first attempt fails',
      text: "The agent doesn't get to say it's finished. Its commit goes to checks in fresh containers. Here some pass and some don't.",
    },
    {
      title: 'It goes back',
      text: 'The next attempt is told what failed. Three attempts by default, all within the budget.',
    },
    {
      title: 'Everything is checked together',
      text: 'Relay puts each finished task on one branch by itself. Once every task has passed, all the checks run again on the combined result.',
    },
    {
      title: 'A pull request',
      text: 'Only the whole piece of work comes to me, and merging it into main is my job.',
      controls: [{ id: 'merge', type: 'button', label: 'Merge' }],
    },
  ],
};

const N = 168;
const BLUE = '#7cc7ff';
const FAIL = (i) => rnd(i + 400) < 0.26;
const smooth = (a, b, x) => ease((x - a) / (b - a));

/* Strand i at distance u along it, in state s. W is the right edge in units of the ring's radius. */
function at(i, u, s, t, W, merged) {
  const a = i / N,
    lane = (a - 0.5) * 1.7,
    tw = 0.085 * Math.sin(u * 9 + a * TAU - t * 0.6),
    r = (k) => rnd(i * 3.1 + k);
  if (s === 0) return [mix(-W, -1, u), tw + 0.02 * (r(1) - 0.5)];
  if (s === 1 || s === 3) return weave(i, N, u, s, t);
  if (s === 2) {
    const wob = 0.34 * (r(5) - 0.5) + 0.16 * Math.sin(u * 7 + r(6) * 6 + t * 0.3);
    if (!FAIL(i)) {
      const x = mix(-1.25, W, u);
      return [x, lane + wob * (1 - smooth(-1, 0, x))];
    }
    const v = u * 1.5;
    if (v < 1) return [mix(-1.25, -0.015, v), lane + wob * (1 - v)];
    const q = (v - 1) * 2,
      k = r(7) > 0.5 ? 1 : -1;
    return [-0.015 - 0.3 * r(8) * Math.sin(q * 2.6), lane + k * 0.17 * (1 - Math.cos(q * 2.6))];
  }
  if (s === 4) {
    const x = mix(-1.3, W, u),
      b = (Math.floor(a * 3) - 1) * 0.62 + 0.05 * Math.sin(u * 14 + a * 60 - t * 0.6);
    return [x, mix(b, lane, smooth(-1, 0, x))];
  }
  const e = mix(1, W, merged),
    x = mix(-1.1, e, u);
  return [x, mix(lane, 0.085 * Math.sin(x * 7 + a * TAU - t * 0.6), smooth(-0.9, 0.25, x))];
}

export default () => {
  let merged = 0,
    go = false,
    since = null;
  return {
    set() {
      go = true;
    },
    draw(g, w, h, t, p, phone) {
      const R = phone ? Math.min(w * 0.38, h * 0.25) : Math.min(h * 0.37, w * 0.24),
        cx = phone ? w / 2 : w * 0.66,
        cy = phone ? h * 0.34 : h * 0.5,
        W = (w - cx) / R + 0.1;
      if (go) {
        since ??= t;
        merged = still ? 1 : clamp((t - since) / 0.9);
      }
      const s = Math.min(4, Math.floor(p)),
        f = p - s,
        inn = Math.max(1 - Math.abs(p - 1), 1 - Math.abs(p - 3)),
        gate = Math.max(1 - Math.abs(p - 2), 1 - Math.abs(p - 4));
      const cord = Math.max(1 - p, p - 4, 0);
      const X = (x) => cx + x * R,
        Y = (y) => cy + y * R;
      g.lineCap = 'round';
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < N; i++) {
        const m = ease((f - 0.22 - 0.22 * rnd(i + 90)) / 0.36),
          bad = FAIL(i) ? ease(1 - Math.abs(p - 2) * 1.7) : 0,
          n = 44;
        const pts = many(n, (u) => {
          const a = at(i, u, s, t, W, merged),
            b = m > 0 ? at(i, u, s + 1, t, W, merged) : a;
          return [X(mix(a[0], b[0], m)), Y(mix(a[1], b[1], m))];
        });
        g.globalAlpha = (phone ? 0.22 : 0.34) * mix(1, 0.5, cord) + 0.16 * bad;
        path(g, pts, bad > 0.5 ? '#ff7a66' : i % 5 ? '#4f9fe0' : '#d9efff', 1);
      }
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      const wall = ease(0.25 + inn * 1.2) * (p > 4.4 ? ease((5 - p) * 1.6) : 1);
      g.globalAlpha = wall;
      g.strokeStyle = INK;
      g.lineWidth = 2;
      const o = 0.07 * ease((1 - Math.abs(p - 1)) * 2);
      g.beginPath();
      g.arc(cx, cy, R * 1.03, -Math.PI / 4 + o, -Math.PI / 4 + TAU - o);
      g.stroke();
      const out = ease((1 - Math.abs(p - 1)) * 2 - 0.6);
      if (out > 0) {
        g.globalAlpha = out;
        const q = 1.03 * Math.SQRT1_2,
          e = q + (phone ? 0.24 : 0.42);
        path(
          g,
          [
            [X(q * 0.72), Y(-q * 0.72)],
            [X(e), Y(-e)],
          ],
          BLUE,
          2,
        );
        const z = still ? 0.5 : frac(t * 0.5);
        dot(g, X(mix(q * 0.72, e, z)), Y(-mix(q * 0.72, e, z)), 4, INK);
        dot(g, X(e), Y(-e), 7, BLUE);
        g.fillStyle = INK;
        g.font = `500 16px ${FONT}`;
        g.textAlign = 'right';
        g.fillText('the model', X(e) + 8, Y(-e) - 16);
      }
      const pl = ease(gate * 2 - 0.7);
      if (pl > 0) {
        g.globalAlpha = pl;
        g.setLineDash([2, 7]);
        path(
          g,
          [
            [cx, Y(-1.12)],
            [cx, Y(1.12)],
          ],
          INK,
          3,
        );
        g.setLineDash([]);
        g.fillStyle = INK;
        g.font = `500 16px ${FONT}`;
        g.textAlign = 'center';
        g.fillText('checks', cx, Y(-1.12) - 14);
      }
      const end = ease((p - 4.4) * 2);
      if (end > 0) {
        const x = X(phone ? 1.14 : 1.22);
        g.globalAlpha = end;
        ring(g, x, cy, 11, merged > 0.3 ? BLUE : INK, 2.5);
        if (merged > 0.3) dot(g, x, cy, 6, BLUE);
        if (merged < 0.05) {
          g.fillStyle = INK;
          g.font = `500 16px ${FONT}`;
          g.textAlign = 'center';
          g.fillText('main', x, cy + 36);
        }
      }
      g.globalAlpha = 1;
      if (!phone) {
        const k = g.createLinearGradient(w * 0.3, 0, w * 0.43, 0);
        k.addColorStop(0, '#0b0d0c');
        k.addColorStop(1, 'rgba(11,13,12,0)');
        g.fillStyle = k;
        g.fillRect(0, 0, w * 0.43, h);
      }
    },
  };
};
