import { DIM, FONT, INK, clamp, dot, label, path, rnd, LINE } from './kit/draw.js';

const TERMS = 24;
const NEIGHBORS = 3;

const nth = (f) => Array.from({ length: TERMS }, (_, i) => f(i + 1));
const recur = (start, next) => {
  const a = [...start];
  while (a.length < TERMS) a.push(next(a));
  return a;
};
const divisors = (n) => Array.from({ length: n }, (_, i) => i + 1).filter((d) => n % d === 0);
const isPrime = (n) => n > 1 && divisors(n).length === 2;
const factorial = (n) => (n < 2 ? 1 : n * factorial(n - 1));
const choose = (n, k) => factorial(n) / (factorial(k) * factorial(n - k));
const primes = [];
for (let n = 2; primes.length < TERMS; n++) if (isPrime(n)) primes.push(n);
const partitions = (() => {
  const p = [1];
  for (let n = 1; n <= TERMS; n++) {
    let sum = 0;
    for (let k = 1, g = 1; g <= n; k++, g = (k * (3 * k - 1)) / 2) {
      sum += (k % 2 ? 1 : -1) * p[n - g];
      if (n - g - k >= 0) sum += (k % 2 ? 1 : -1) * p[n - g - k];
    }
    p.push(sum);
  }
  return p.slice(1);
})();

const SEQUENCES = [
  ['Natural numbers', nth((n) => n)],
  ['Squares', nth((n) => n * n)],
  ['Cubes', nth((n) => n ** 3)],
  ['Triangular numbers', nth((n) => (n * (n + 1)) / 2)],
  ['Odd numbers', nth((n) => 2 * n - 1)],
  ['Primes', primes],
  ['Powers of 2', nth((n) => 2 ** n)],
  ['Powers of 3', nth((n) => 3 ** n)],
  ['Factorials', nth(factorial)],
  ['Catalan numbers', nth((n) => choose(2 * n, n) / (n + 1))],
  ['Central binomials', nth((n) => choose(2 * n, n))],
  ['Fibonacci numbers', recur([1, 1], (a) => a.at(-1) + a.at(-2))],
  ['Lucas numbers', recur([1, 3], (a) => a.at(-1) + a.at(-2))],
  ['Pell numbers', recur([1, 2], (a) => 2 * a.at(-1) + a.at(-2))],
  ['Jacobsthal numbers', recur([1, 1], (a) => a.at(-1) + 2 * a.at(-2))],
  ['Tribonacci numbers', recur([1, 1, 2], (a) => a.at(-1) + a.at(-2) + a.at(-3))],
  ['Padovan numbers', recur([1, 1, 1], (a) => a.at(-2) + a.at(-3))],
  ['Partition numbers', partitions],
  ['Number of divisors', nth((n) => divisors(n).length)],
  ['Sum of divisors', nth((n) => divisors(n).reduce((s, d) => s + d, 0))],
  [
    'Euler totient',
    nth((n) => Array.from({ length: n }, (_, i) => i + 1).filter((k) => gcd(n, k) === 1).length),
  ],
  ['Mersenne numbers', nth((n) => 2 ** n - 1)],
  ['Squares plus one', nth((n) => n * n + 1)],
  ['Even numbers', nth((n) => 2 * n)],
  ['Pentagonal numbers', nth((n) => (n * (3 * n - 1)) / 2)],
  ['Derangements', recur([0, 1], (a) => a.length * (a.at(-1) + a.at(-2)))],
  ['Powers of 10', nth((n) => 10 ** n)],
  ['Squarefree indicator', nth((n) => (divisors(n).some((d) => d > 1 && n % (d * d) === 0) ? 0 : 1))],
  ['Prime indicator', nth((n) => (isPrime(n) ? 1 : 0))],
  ['Digit sums of n', nth((n) => [...String(n)].reduce((s, d) => s + Number(d), 0))],
  ['n mod 7', nth((n) => n % 7)],
];
function gcd(a, b) {
  return b ? gcd(b, a % b) : a;
}

/* The smallest order up to 6 of a linear recurrence with constant coefficients that fits every term, else 7. */
function recurrenceOrder(a) {
  const n = 18;
  for (let k = 1; k <= 6; k++) {
    const rows = Array.from({ length: k }, (_, r) => [
      ...Array.from({ length: k }, (_, c) => a[r + c]),
      a[r + k],
    ]);
    for (let c = 0; c < k; c++) {
      let p = c;
      for (let r = c + 1; r < k; r++) if (Math.abs(rows[r][c]) > Math.abs(rows[p][c])) p = r;
      [rows[c], rows[p]] = [rows[p], rows[c]];
      if (Math.abs(rows[c][c]) < 1e-9) break;
      for (let r = 0; r < k; r++) {
        if (r === c) continue;
        const f = rows[r][c] / rows[c][c];
        for (let j = c; j <= k; j++) rows[r][j] -= f * rows[c][j];
      }
    }
    const coef = rows.map((r, i) => r[k] / r[i]);
    if (coef.every(Number.isFinite)) {
      const fits = a.slice(0, n).every((_, i) => {
        if (i + k >= n) return true;
        const predicted = coef.reduce((s, c, j) => s + c * a[i + j], 0);
        return Math.abs(predicted - a[i + k]) <= 1e-6 * Math.max(1, Math.abs(a[i + k]));
      });
      if (fits) return k;
    }
  }
  return 7;
}

/* Features read off the terms only: size, growth, recurrence order, and how the terms fall mod 2, 3, 5. */
const features = (a) => {
  const logs = a.map((x) => Math.log(1 + Math.abs(x)));
  const share = (test) => a.filter(test).length / a.length;
  return [
    logs.at(-1),
    (logs.at(-1) - logs.at(-9)) / 8,
    recurrenceOrder(a),
    share((x) => x % 2 === 0),
    share((x) => x % 3 === 0),
    share((x) => x % 5 === 0),
  ];
};

function buildMap() {
  const raw = SEQUENCES.map(([, terms]) => features(terms));
  const dims = raw[0].length;
  const mean = Array.from({ length: dims }, (_, d) => raw.reduce((s, r) => s + r[d], 0) / raw.length);
  const spread = Array.from(
    { length: dims },
    (_, d) => Math.sqrt(raw.reduce((s, r) => s + (r[d] - mean[d]) ** 2, 0) / raw.length) || 1,
  );
  const z = raw.map((r) => r.map((v, d) => ((v - mean[d]) / spread[d]) * (d < 3 ? 1 : 0.5)));
  const axes = [];
  for (let k = 0; k < 2; k++) {
    let v = Array.from({ length: dims }, (_, d) => rnd(d + 3 * k) - 0.5);
    for (let step = 0; step < 80; step++) {
      const next = Array(dims).fill(0);
      for (const r of z) {
        const s = r.reduce((sum, x, d) => sum + x * v[d], 0);
        r.forEach((x, d) => (next[d] += x * s));
      }
      for (const a of axes) {
        const s = next.reduce((sum, x, d) => sum + x * a[d], 0);
        a.forEach((x, d) => (next[d] -= x * s));
      }
      const norm = Math.hypot(...next) || 1;
      v = next.map((x) => x / norm);
    }
    axes.push(v);
  }
  const spot = z.map((r) => axes.map((a) => r.reduce((s, x, d) => s + x * a[d], 0)));
  const apart = z.map((r) => z.map((q) => Math.hypot(...r.map((x, d) => x - q[d]))));
  let pos = spot;
  for (let step = 0; step < 300; step++)
    pos = pos.map((p, i) => {
      const sum = [0, 0];
      pos.forEach((q, j) => {
        if (j === i) return;
        const gap = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1e-9;
        for (let k = 0; k < 2; k++) sum[k] += q[k] + (apart[i][j] * (p[k] - q[k])) / gap;
      });
      return sum.map((x) => x / pos.length);
    });
  const lows = [0, 1].map((k) => Math.min(...pos.map((p) => p[k])));
  const highs = [0, 1].map((k) => Math.max(...pos.map((p) => p[k])));
  const xy = pos.map((p) => p.map((x, k) => (x - lows[k]) / (highs[k] - lows[k])));
  const near = z.map((r, i) =>
    z
      .map((q, j) => [j, Math.hypot(...r.map((x, d) => x - q[d]))])
      .filter(([j]) => j !== i)
      .sort((a, b) => a[1] - b[1])
      .slice(0, NEIGHBORS)
      .map(([j]) => j),
  );
  const order = xy.map((_, i) => i).sort((a, b) => xy[a][0] - xy[b][0]);
  return { xy, near, order };
}

export const about = {
  label: 'A map of thirty integer sequences with lines to the three most similar to the chosen one',
  caption:
    'Each point is a sequence, placed from six numbers measured on its first 24 terms. The lines go to the three nearest sequences in those six numbers, which is not always the nearest on the page.',
  controls: [
    { id: 'pick', type: 'range', label: 'Sequence', min: 1, max: SEQUENCES.length, value: 12 },
    { id: 'next', type: 'button', label: 'Next' },
  ],
};

export default ({ card }) => {
  const { xy, near, order } = buildMap();
  const xs = xy.map((p) => p[0]);
  const ys = xy.map((p) => p[1]);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
  let selected = order[11];
  let rank = 12;
  return {
    set(id, value) {
      if (id === 'pick') rank = value;
      else rank = (rank % SEQUENCES.length) + 1;
      selected = order[rank - 1];
    },
    point(kind, x, y, w, h) {
      if (kind !== 'down') return;
      const at = layout(w, h);
      let best = 0;
      xy.forEach((_, i) => {
        const [px, py] = at(i);
        const [bx, by] = at(best);
        if (Math.hypot(px - x, py - y) < Math.hypot(bx - x, by - y)) best = i;
      });
      selected = best;
    },
    read: () => `${SEQUENCES[selected][0]}: ${near[selected].map((j) => SEQUENCES[j][0]).join(', ')}`,
    draw(g, w, h, t, accent) {
      let pick = selected;
      if (card) pick = order[Math.floor(t / 2.2) % order.length];
      const at = layout(w, h);
      const lit = new Set([pick, ...near[pick]]);
      near[pick].forEach((j) => path(g, [at(pick), at(j)], accent, card ? 1.4 : 1.8));
      xy.forEach((_, i) => {
        const [x, y] = at(i);
        dot(
          g,
          x,
          y,
          i === pick ? (card ? 4.5 : 6) : lit.has(i) ? (card ? 3 : 4.5) : card ? 2 : 3,
          i === pick ? accent : lit.has(i) ? INK : DIM,
        );
      });
      if (card) return;
      g.font = `500 15px ${FONT}`;
      const named = [...lit]
        .map((i) => ({ name: SEQUENCES[i][0], i, p: at(i) }))
        .sort((a, b) => a.p[1] - b.p[1]);
      const widest = Math.max(...named.map(({ name }) => g.measureText(name).width));
      const edge = Math.max(...named.map(({ p }) => p[0])) + 34;
      const right = edge + widest < w;
      const x = right ? edge : Math.max(widest, Math.min(...named.map(({ p }) => p[0])) - 34);
      const middle = named.reduce((sum, { p }) => sum + p[1], 0) / named.length;
      const top = clamp(middle - ((named.length - 1) / 2) * 26, 16, h - named.length * 26);
      g.globalAlpha = 0.85;
      g.fillStyle = '#0b0d0c';
      g.fillRect(right ? x - 4 : x - widest - 4, top - 18, widest + 8, named.length * 26);
      g.globalAlpha = 1;
      named.forEach(({ name, i, p }, k) => {
        const y = top + k * 26;
        path(g, [p, [x + (right ? -8 : 8), y - 5]], LINE, 1);
        label(g, name, x, y, { size: 15, align: right ? 'left' : 'right', color: i === pick ? accent : INK });
        dot(g, ...p, i === pick ? 6 : 4.5, i === pick ? accent : INK);
      });
    },
  };

  function layout(w, h) {
    const pad = card ? 14 : 28;
    return (i) => [
      pad + ((xy[i][0] - x0) / (x1 - x0)) * (w - 2 * pad),
      pad + ((xy[i][1] - y0) / (y1 - y0)) * (h - 2 * pad),
    ];
  }
};
