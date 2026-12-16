import { DIM, LINE, still, clamp, mix, frac, rnd, dot, path } from './kit/draw.js';

export default () => ({
  draw(g, w, h, t, c) {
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
});
