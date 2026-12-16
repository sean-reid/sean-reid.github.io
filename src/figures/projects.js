import { TAU, INK, DIM, LINE, mix, frac, rnd, dot, path, ring, many } from './draw.js';
export default {
  sprouts(g, w, h) {
    const a = [w * 0.25, h * 0.6],
      b = [w * 0.7, h * 0.68],
      cv = (p, q, k) =>
        many(40, (u) => [
          mix(p[0], q[0], u) + k * w * 0.1 * Math.sin(u * TAU),
          mix(p[1], q[1], u) - Math.abs(k) * h * 0.5 * Math.sin(u * Math.PI),
        ]);
    path(g, cv(a, b, 0.9));
    path(g, cv(a, b, -0.2));
    path(
      g,
      many(50, (u) => [b[0] + w * 0.13 * Math.sin(u * TAU), b[1] + h * 0.13 * (1 - Math.cos(u * TAU))]),
    );
    [a, b, [w * 0.475, h * 0.19], [w * 0.475, h * 0.54], [b[0], b[1] + h * 0.26]].forEach((p) =>
      dot(g, ...p, 5),
    );
  },
  kakeya(g, w, h, t) {
    const r = h * 0.72,
      x = w / 2,
      y = h * 0.86;
    for (let i = 0; i < 24; i++) {
      const a = -Math.PI / 2 + (i - 12) * 0.05;
      path(
        g,
        [
          [x + (i - 12) * 1.2, y],
          [x + r * Math.cos(a), y + r * Math.sin(a)],
          [x + r * Math.cos(a + 0.04), y + r * Math.sin(a + 0.04)],
          [x + (i - 12) * 1.2, y],
        ],
        DIM,
        0.8,
      );
    }
    const a = -Math.PI / 2 + 0.55 * Math.sin(t * 0.6);
    path(
      g,
      [
        [x, y],
        [x + r * Math.cos(a), y + r * Math.sin(a)],
      ],
      INK,
      3,
    );
  },
  string(g, w, h) {
    const r = h * 0.43;
    g.globalAlpha = 0.5;
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * TAU,
        b = a * 3;
      path(
        g,
        [
          [w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)],
          [w / 2 + r * Math.cos(b), h / 2 + r * Math.sin(b)],
        ],
        INK,
        0.6,
      );
    }
    g.globalAlpha = 1;
  },
  squares(g, w, h) {
    const s = (h * 0.88) / 32,
      x = (w - 33 * s) / 2,
      y = h * 0.06;
    [
      [0, 0, 18],
      [18, 0, 15],
      [18, 15, 7],
      [25, 15, 8],
      [0, 18, 14],
      [14, 18, 4],
      [14, 22, 10],
      [24, 22, 1],
      [24, 23, 9],
    ].forEach(([a, b, d], i) => {
      g.fillStyle = `rgba(241,243,238,${0.06 + 0.07 * ((i * 4) % 9)})`;
      g.fillRect(x + a * s, y + b * s, d * s - 1.5, d * s - 1.5);
    });
  },
  'sequence-atlas'(g, w, h) {
    for (let i = 0; i < 260; i++) {
      const k = i % 7,
        a = rnd(i) * TAU,
        r = h * 0.13 * Math.sqrt(rnd(i + 5));
      dot(
        g,
        w * (0.2 + 0.6 * rnd(k + 2)) + r * 1.5 * Math.cos(a),
        h * (0.2 + 0.6 * rnd(k + 40)) + r * Math.sin(a),
        1.3,
        k % 2 ? INK : DIM,
      );
    }
  },
  voting(g, w, h) {
    const P = (i) => [
      w / 2 + h * 0.33 * Math.cos((i * TAU) / 3 - Math.PI / 2),
      h * 0.56 + h * 0.33 * Math.sin((i * TAU) / 3 - Math.PI / 2),
    ];
    for (let i = 0; i < 3; i++) {
      const [a, b] = P(i),
        [c, d] = P(i + 1),
        u = 0.82,
        x = mix(a, c, u),
        y = mix(b, d, u),
        q = Math.atan2(d - b, c - a);
      path(
        g,
        [
          [mix(a, c, 0.18), mix(b, d, 0.18)],
          [x, y],
        ],
        INK,
        2,
      );
      path(
        g,
        [
          [x - 10 * Math.cos(q - 0.5), y - 10 * Math.sin(q - 0.5)],
          [x, y],
          [x - 10 * Math.cos(q + 0.5), y - 10 * Math.sin(q + 0.5)],
        ],
        INK,
        2,
      );
      dot(g, a, b, 8);
    }
  },
  pulse(g, w, h, t) {
    const f = (u) => {
      const x = frac(u * 3 - t * 0.4);
      return x < 0.1
        ? -0.08 * Math.sin(x * 31)
        : x > 0.2 && x < 0.24
          ? 0.12
          : x >= 0.24 && x < 0.3
            ? -0.75 * Math.sin((x - 0.24) * 52)
            : x >= 0.3 && x < 0.35
              ? 0.2
              : x > 0.5 && x < 0.65
                ? -0.13 * Math.sin((x - 0.5) * 21)
                : 0;
    };
    path(
      g,
      many(300, (u) => [w * (0.06 + 0.88 * u), h * (0.6 + 0.5 * f(u))]),
      INK,
      2,
    );
  },
  fourier(g, w, h, t) {
    let x = w * 0.28,
      y = h / 2;
    for (const n of [1, 3, 5]) {
      const r = (h * 0.25) / n;
      ring(g, x, y, r);
      const a = n * t * 0.7,
        X = x + r * Math.cos(a),
        Yy = y + r * Math.sin(a);
      path(
        g,
        [
          [x, y],
          [X, Yy],
        ],
        INK,
        1.4,
      );
      x = X;
      y = Yy;
    }
    dot(g, x, y, 3.5);
    const f = (s) => h / 2 + [1, 3, 5].reduce((z, n) => z + ((h * 0.25) / n) * Math.sin(n * s), 0);
    path(
      g,
      [
        [x, y],
        [w * 0.52, f(t * 0.7)],
      ],
      DIM,
      1,
    );
    path(
      g,
      many(160, (u) => [w * (0.52 + 0.42 * u), f(t * 0.7 - u * 10)]),
      INK,
      1.8,
    );
  },
  points(g, w, h) {
    const q = h / 8,
      x0 = w / 2,
      y0 = h / 2;
    for (let i = -6; i <= 6; i++) for (let j = -3; j <= 3; j++) dot(g, x0 + i * q, y0 + j * q, 1.4, DIM);
    const f = (x) => (x ** 3 - 7 * x) / 6;
    path(
      g,
      many(90, (u) => {
        const x = -3.35 + 6.7 * u;
        return [x0 + x * q, y0 - f(x) * q];
      }),
      INK,
      2,
    );
    [-3, -2, -1, 0, 1, 2, 3].forEach((x) => {
      if (Number.isInteger(f(x))) dot(g, x0 + x * q, y0 - f(x) * q, 5);
    });
  },
  tron(g, w, h) {
    const q = h / 10,
      A = [
        [2, 8],
        [2, 3],
        [6, 3],
        [6, 6],
        [10, 6],
        [10, 2],
      ],
      B = [
        [16, 1],
        [16, 7],
        [13, 7],
        [13, 4],
        [8, 4],
      ],
      m = (p) => p.map(([x, y]) => [w / 2 + (x - 9) * q, y * q + q * 0.5]);
    path(g, m(A), INK, 3);
    path(g, m(B), DIM, 3);
    dot(g, ...m(A).at(-1), 5);
    dot(g, ...m(B).at(-1), 5, DIM);
  },
  lasers(g, w, h) {
    const p = [
      [0.08, 0.75],
      [0.3, 0.2],
      [0.52, 0.8],
      [0.74, 0.2],
      [0.92, 0.64],
    ].map(([x, y]) => [x * w, y * h]);
    path(g, p, INK, 2);
    p.slice(1, 4).forEach(([x, y]) =>
      path(
        g,
        [
          [x - 22, y],
          [x + 22, y],
        ],
        DIM,
        5,
      ),
    );
    dot(g, ...p[0], 6);
  },
  rhythm(g, w, h, t) {
    const r = h * 0.37,
      k = Math.floor(t * 4) % 16,
      on = (i) => (i * 5) % 16 < 5;
    ring(g, w / 2, h / 2, r, LINE);
    const P = (i) => [
      w / 2 + r * Math.cos((i * TAU) / 16 - Math.PI / 2),
      h / 2 + r * Math.sin((i * TAU) / 16 - Math.PI / 2),
    ];
    const s = many(15, (_, i) => i).filter(on);
    path(g, [...s, s[0]].map(P), DIM, 1.2);
    for (let i = 0; i < 16; i++) dot(g, ...P(i), on(i) ? (i === k ? 9 : 6) : 2.4, on(i) ? INK : DIM);
  },
};
