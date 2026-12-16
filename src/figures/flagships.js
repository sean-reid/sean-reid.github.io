import { TAU, INK, DIM, LINE, still, clamp, ease, mix, frac, rnd, dot, path, ring, many } from './draw.js';
import { weave } from './weave.js';
export default {
  relay(g, w, h, t, c) {
    const r = h * 0.44,
      m = ease(0.5 - 0.75 * Math.cos(t * 0.35));
    g.globalAlpha = 0.55;
    for (let i = 0; i < 90; i++)
      path(
        g,
        many(26, (u) => {
          const [a, b] = weave(i, 90, u, 1, t),
            [d, e] = weave(i, 90, u, 3, t);
          return [w / 2 + r * mix(a, d, m), h / 2 + r * mix(b, e, m)];
        }),
        c,
        0.8,
      );
    g.globalAlpha = 1;
    ring(g, w / 2, h / 2, r, INK, 1.2);
  },
  jamstream(g, w, h, t, c) {
    [0, 1, 2, 3].forEach((i) =>
      path(
        g,
        many(140, (u) => [
          w * (0.08 + 0.84 * u),
          h * (0.2 + 0.2 * i) +
            h *
              0.085 *
              Math.sin(u * 30 - t * 3 - i * 0.35) *
              Math.exp(-(((u - frac(t * 0.12) * 1.5 + 0.25 - i * 0.012) / 0.16) ** 2)),
        ]),
        i ? INK : c,
        i ? 1.4 : 2.4,
      ),
    );
  },
  ooooh(g, w, h, t, c) {
    const n = 58,
      at = still ? 1 : frac(t * 0.1) * 1.35;
    for (let i = 0; i < n; i++) {
      const u = i / n,
        talk = u < 0.56 ? 0.25 + 0.75 * Math.abs(Math.sin(i * 0.5) * Math.sin(i * 1.7 + 1)) : 0;
      if (u > at) break;
      const x = w * (0.08 + 0.84 * u),
        y = h * 0.32 * talk;
      talk
        ? path(
            g,
            [
              [x, h / 2 - y],
              [x, h / 2 + y],
            ],
            INK,
            3,
          )
        : dot(g, x, h / 2, 1.2, DIM);
    }
    if (at > 0.9) ring(g, w * 0.9, h / 2, h * 0.11 * ease((at - 0.9) * 8), c, 4);
  },
  randomify(g, w, h, t, c) {
    const k = still ? 3 : Math.floor(t / 2.4),
      L = [1, 4, 12, 36],
      Y = (i) => h * (0.1 + 0.265 * i),
      X = (l, i) => w * (0.06 + (0.88 * (i + 0.5)) / L[l]),
      f = clamp(frac(t / 2.4) * 2.2) * 3;
    let a = 0;
    const hit = [0];
    for (let l = 1; l < 4; l++) {
      a = a * (L[l] / L[l - 1]) + Math.floor((rnd(k * 7 + l) * L[l]) / L[l - 1]);
      hit.push(a);
    }
    for (let l = 1; l < 4; l++)
      for (let i = 0; i < L[l]; i++) {
        path(
          g,
          [
            [X(l - 1, Math.floor((i * L[l - 1]) / L[l])), Y(l - 1)],
            [X(l, i), Y(l)],
          ],
          LINE,
          1,
        );
      }
    for (let l = 0; l < 4; l++) for (let i = 0; i < L[l]; i++) dot(g, X(l, i), Y(l), l === 3 ? 2 : 3, DIM);
    for (let l = 1; l < 4; l++) {
      const q = clamp(f - l + 1),
        A = [X(l - 1, hit[l - 1]), Y(l - 1)],
        B = [X(l, hit[l]), Y(l)];
      if (q > 0) path(g, [A, [mix(A[0], B[0], q), mix(A[1], B[1], q)]], c, 2.6);
    }
    if (f > 2.95) dot(g, X(3, hit[3]), Y(3), 6, c);
  },
  words(g, w, h, t) {
    const N = 150,
      P = (i) => {
        const z = i < 46,
          r = h * (z ? 0.17 * Math.sqrt(rnd(i)) : 0.26 + 0.2 * rnd(i + 9)),
          a = rnd(i * 3 + 1) * TAU + t * (z ? 0.05 : 0.02);
        return [w / 2 + r * Math.cos(a) * 1.25, h / 2 + r * Math.sin(a)];
      };
    g.globalAlpha = 0.22;
    for (let i = 0; i < N; i++) {
      path(g, [P(i), P(Math.floor(rnd(i + 70) * 46))], INK, 0.8);
    }
    g.globalAlpha = 1;
    for (let i = 0; i < N; i++) dot(g, ...P(i), i < 46 ? 2 : 1.4, i < 46 ? INK : DIM);
  },
};
