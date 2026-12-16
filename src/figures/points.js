import { DIM, INK, dot, rnd } from './kit/draw.js';

const PRESETS = {
  circle: [
    [1, 2],
    [2, 1],
    [-1, 2],
    [-2, 1],
    [1, -2],
    [2, -1],
    [-1, -2],
    [-2, -1],
  ],
  cubic: [-3, -2, -1, 0, 1, 2, 3].map((x) => [x, (x ** 3 - 7 * x) / 6]),
};

export const about = {
  label:
    'A grid of lattice points where tapped points get the curve with the smallest integer equation through them',
  caption:
    'Tap grid points. The curve has the fewest terms and whole-number coefficients that pass through every point, up to degree three, and the equation is solved exactly.',
  height: 400,
  controls: [
    { id: 'add', type: 'button', label: 'Add a point' },
    { id: 'circle', type: 'button', label: 'Circle' },
    { id: 'cubic', type: 'button', label: 'Cubic' },
    { id: 'clear', type: 'button', label: 'Clear' },
  ],
};

const gcd = (a, b) => (b ? gcd(b, a % b) : a < 0n ? -a : a);
const monomials = (degree) =>
  Array.from({ length: degree + 1 }, (_, total) =>
    Array.from({ length: total + 1 }, (_, j) => [total - j, j]),
  ).flat();

/* The integer vector spanning the null space of the matrix, if that null space is a line with every entry nonzero. */
function nullLine(rows, columns) {
  const m = rows.map((r) => r.map(BigInt));
  const pivots = [];
  let r = 0;
  for (let c = 0; c < columns && r < m.length; c++) {
    const at = m.findIndex((row, i) => i >= r && row[c] !== 0n);
    if (at < 0) continue;
    [m[r], m[at]] = [m[at], m[r]];
    for (let i = 0; i < m.length; i++) {
      if (i === r || m[i][c] === 0n) continue;
      const [a, b] = [m[r][c], m[i][c]];
      m[i] = m[i].map((x, k) => a * x - b * m[r][k]);
      const g = m[i].reduce((s, x) => gcd(s, x), 0n);
      if (g > 1n) m[i] = m[i].map((x) => x / g);
    }
    pivots.push(c);
    r++;
  }
  if (pivots.length !== columns - 1) return null;
  const free = [...Array(columns).keys()].find((c) => !pivots.includes(c));
  const lcm = pivots.reduce((l, c, i) => (l * m[i][c]) / gcd(l, m[i][c]), 1n);
  const line = Array(columns).fill(0n);
  line[free] = lcm < 0n ? -lcm : lcm;
  pivots.forEach((c, i) => (line[c] = (-m[i][free] * line[free]) / m[i][c]));
  const g = line.reduce((s, x) => gcd(s, x), 0n);
  const out = line.map((x) => x / g);
  return out.every((x) => x !== 0n) ? out : null;
}

/* Lowest degree with a curve through every point; within it the fewest terms, then the smallest coefficients. */
function solve(points) {
  if (points.length < 2) return null;
  for (let degree = 1; degree <= 3; degree++) {
    const terms = monomials(degree);
    let best = null;
    for (let mask = 1; mask < 1 << terms.length; mask++) {
      const columns = terms.map((_, i) => i).filter((i) => (mask >> i) & 1);
      if (columns.length < 2 || columns.length - 1 > points.length) continue;
      const line = nullLine(
        points.map(([x, y]) => columns.map((i) => x ** terms[i][0] * y ** terms[i][1])),
        columns.length,
      );
      if (!line || !columns.some((i) => terms[i][0] + terms[i][1] === degree)) continue;
      const size = line.reduce((s, x) => s + (x < 0n ? -x : x), 0n);
      const fit = { terms: columns.map((i) => terms[i]), line, size };
      const smaller =
        !best ||
        fit.line.length < best.line.length ||
        (fit.line.length === best.line.length && fit.size < best.size);
      if (smaller && (degree === 1 || !hasLineFactor(fit))) best = fit;
    }
    if (best) return best;
  }
  return null;
}

/* Whether the polynomial has a factor ax + by + c with whole-number coefficients up to 8 in size. */
function hasLineFactor(fit) {
  const power = (x, n) => x ** BigInt(n);
  const vanishes = (at) =>
    [0n, 1n, 2n, 3n].every(
      (s) => fit.terms.reduce((sum, [i, j], k) => sum + fit.line[k] * at(s, i, j), 0n) === 0n,
    );
  for (let a = -8n; a <= 8n; a++)
    for (let b = -8n; b <= 8n; b++)
      for (let c = -8n; c <= 8n; c++) {
        if (!a && !b) continue;
        const along = b
          ? (s, i, j) => power(s, i) * power(-(a * s + c), j) * power(b, 3 - j)
          : (s, i, j) => power(-c, i) * power(a, 3 - i) * power(s, j);
        if (vanishes(along)) return true;
      }
  return false;
}

const SUPER = ['', '', '²', '³'];
function equation(fit) {
  const word = ([i, j]) => `${i ? 'x' + SUPER[i] : ''}${j ? 'y' + SUPER[j] : ''}`;
  const order = fit.terms
    .map((term, k) => ({ term, k }))
    .sort((p, q) => q.term[0] + q.term[1] - p.term[0] - p.term[1] || q.term[0] - p.term[0]);
  const side = (sign) =>
    order
      .map(({ term, k }) => ({ term, c: fit.line[k] * sign }))
      .filter(({ c }) => c > 0n)
      .map(({ term, c }) => (word(term) ? (c === 1n ? '' : c) + word(term) : String(c)))
      .join(' + ');
  const first = fit.line[order[0].k] > 0n ? 1n : -1n;
  return `${side(first) || '0'} = ${side(-first) || '0'}`;
}

/* Line segments of the zero set of the curve over the canvas, found on a grid of small cells. */
function trace(fit, toLattice, w, h, cell) {
  const value = (px, py) => {
    const [x, y] = toLattice(px, py);
    return fit.terms.reduce((sum, [i, j], k) => sum + Number(fit.line[k]) * x ** i * y ** j, 0);
  };
  const segments = [];
  const cols = Math.ceil(w / cell);
  let previous = Array.from({ length: cols + 1 }, (_, c) => value(c * cell, 0));
  for (let r = 0; r < Math.ceil(h / cell); r++) {
    const next = Array.from({ length: cols + 1 }, (_, c) => value(c * cell, (r + 1) * cell));
    for (let c = 0; c < cols; c++) {
      const [x, y] = [c * cell, r * cell];
      const edges = [
        [previous[c], previous[c + 1], (u) => [x + u * cell, y]],
        [previous[c + 1], next[c + 1], (u) => [x + cell, y + u * cell]],
        [next[c], next[c + 1], (u) => [x + u * cell, y + cell]],
        [previous[c], next[c], (u) => [x, y + u * cell]],
      ];
      const hits = edges.filter(([a, b]) => a * b < 0).map(([a, b, at]) => at(a / (a - b)));
      for (let k = 0; k + 1 < hits.length; k += 2) segments.push([hits[k], hits[k + 1]]);
    }
    previous = next;
  }
  return segments;
}

export default ({ card }) => {
  let points = [...PRESETS.circle];
  let added = 0;
  const cache = new Map();
  const fitFor = (list) => {
    const key = list.map((p) => p.join(',')).join(';');
    if (!cache.has(key)) cache.set(key, solve(list));
    return cache.get(key);
  };
  const frame = (w, h) => {
    const pitch = card ? h / 8 : w < 500 ? 44 : 52;
    return { pitch, across: Math.floor((w / 2 - 10) / pitch), up: Math.floor((h / 2 - 10) / pitch) };
  };
  const toggle = (x, y) => {
    const at = points.findIndex((p) => p[0] === x && p[1] === y);
    points = at < 0 ? [...points, [x, y]] : points.filter((_, i) => i !== at);
  };
  return {
    set(id) {
      if (id === 'clear') points = [];
      if (id === 'circle' || id === 'cubic') points = [...PRESETS[id]];
      if (id === 'add') {
        const { across, up } = frame(...(this.size ?? [335, 400]));
        for (let tries = 0; tries < 60; tries++) {
          const x = Math.floor(rnd(added * 3 + tries) * (2 * Math.min(across, 3) + 1)) - Math.min(across, 3);
          const y = Math.floor(rnd(added * 3 + tries + 91) * (2 * Math.min(up, 3) + 1)) - Math.min(up, 3);
          if (!points.some((p) => p[0] === x && p[1] === y)) {
            toggle(x, y);
            break;
          }
        }
        added++;
      }
    },
    point(kind, px, py, w, h) {
      if (kind !== 'down') return;
      const { pitch, across, up } = frame(w, h);
      const x = Math.round((px - w / 2) / pitch);
      const y = Math.round((h / 2 - py) / pitch);
      if (Math.abs(x) <= across && Math.abs(y) <= up) toggle(x, y);
    },
    read() {
      if (points.length < 2) return 'Tap two or more points';
      const fit = fitFor(points);
      return fit ? equation(fit) : 'No curve of degree three or less passes through all of them';
    },
    draw(g, w, h, t, accent) {
      this.size = [w, h];
      const { pitch, across, up } = frame(w, h);
      let shown = points;
      if (card) {
        const list = [PRESETS.cubic, PRESETS.circle][Math.floor(t / 8) % 2];
        shown = list.slice(0, Math.min(list.length, 2 + Math.floor((t % 8) * 1.1)));
      }
      for (let i = -across; i <= across; i++)
        for (let j = -up; j <= up; j++) dot(g, w / 2 + i * pitch, h / 2 - j * pitch, card ? 1.3 : 2, DIM);
      const fit = shown.length > 1 ? fitFor(shown) : null;
      if (fit) {
        const lattice = (px, py) => [(px - w / 2) / pitch, (h / 2 - py) / pitch];
        g.strokeStyle = accent;
        g.lineWidth = card ? 1.8 : 2.6;
        g.beginPath();
        for (const [[x0, y0], [x1, y1]] of trace(fit, lattice, w, h, card ? 3 : 5)) {
          g.moveTo(x0, y0);
          g.lineTo(x1, y1);
        }
        g.stroke();
      }
      for (const [x, y] of shown) dot(g, w / 2 + x * pitch, h / 2 - y * pitch, card ? 3.2 : 7, INK);
    },
  };
};
