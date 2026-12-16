import { DIM, INK, clamp, ease } from './kit/draw.js';

export const about = {
  label: 'A line of TeX source above the same formula set with fractions, roots and scripts',
  caption:
    'This is a small typesetter written for the page, not pdfTeX. It lays out fractions, roots, powers, subscripts and sums as boxes with a width, a height and a depth.',
  controls: [
    {
      id: 'source',
      type: 'text',
      label: 'Formula',
      value: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}',
      maxlength: 70,
    },
    {
      id: 'example',
      type: 'choice',
      label: 'Example',
      options: ['Quadratic', 'Euler', 'Basel'],
      value: 'Quadratic',
    },
  ],
};

const EXAMPLES = {
  Quadratic: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}',
  Euler: 'e^{i\\pi} + 1 = 0',
  Basel: '\\sum_{n=1}^{\\infty} \\frac{1}{n^2} = \\frac{\\pi^2}{6}',
};
const SERIF = "'STIX Two Text Variable', Georgia, serif";
const NAMED = {
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  theta: 'θ',
  lambda: 'λ',
  mu: 'μ',
  pi: 'π',
  sigma: 'σ',
  phi: 'φ',
  omega: 'ω',
  infty: '∞',
  partial: '∂',
  pm: '±',
  times: '×',
  cdot: '·',
  leq: '≤',
  geq: '≥',
  neq: '≠',
  to: '→',
};
const BINARY = new Set(['+', '−', '±', '×', '·']);
const RELATION = new Set(['=', '<', '>', '≤', '≥', '≠', '→']);
const BIG = { sum: '∑', prod: '∏', int: '∫' };

function parse(source) {
  const tokens = source.match(/\\[a-zA-Z]+|\\.|[{}^_]|\S/g) ?? [];
  let at = 0;
  const row = () => {
    const items = [];
    while (at < tokens.length && tokens[at] !== '}') {
      let node = atom();
      for (let s = node && tokens[at]; s === '^' || s === '_'; s = tokens[at]) {
        at++;
        const script = atom();
        node =
          node.t === 'scr'
            ? { ...node, [s === '^' ? 'up' : 'down']: script }
            : { t: 'scr', base: node, [s === '^' ? 'up' : 'down']: script };
      }
      if (node) items.push(node);
    }
    return { t: 'row', items };
  };
  const group = () => {
    if (tokens[at] !== '{') return atom() ?? { t: 'row', items: [] };
    at++;
    const inner = row();
    at++;
    return inner;
  };
  const atom = () => {
    const token = tokens[at++];
    if (token === undefined) return null;
    if (token === '{') return (at--, group());
    if (token === '}' || token === '^' || token === '_') return null;
    if (token[0] !== '\\')
      return { t: 'sym', s: token === '-' ? '−' : token, italic: /[a-zA-Z]/.test(token) };
    const name = token.slice(1);
    if (name === 'frac') return { t: 'frac', a: group(), b: group() };
    if (name === 'sqrt') return { t: 'sqrt', a: group() };
    if (BIG[name]) return { t: 'big', s: BIG[name], limits: name !== 'int' };
    if (NAMED[name]) return { t: 'sym', s: NAMED[name], italic: /[α-ω]/.test(NAMED[name]) };
    return { t: 'sym', s: name, italic: false, muted: true };
  };
  const tree = row();
  return { tree, balanced: at >= tokens.length };
}

const count = (node, kind) =>
  node.items
    ? node.items.reduce((n, x) => n + count(x, kind), 0)
    : (node.t === kind ? 1 : 0) +
      [node.a, node.b, node.base, node.up, node.down].reduce((n, x) => n + (x ? count(x, kind) : 0), 0);

/* Every box has a width, a height above the baseline and a depth below it. */
function glyphs(g, s, size, italic, color = INK) {
  const font = `${italic ? 'italic ' : ''}500 ${size}px ${SERIF}`;
  g.font = font;
  const m = g.measureText(s);
  return {
    w: m.width,
    h: m.actualBoundingBoxAscent,
    d: m.actualBoundingBoxDescent,
    paint(g, x, y) {
      g.font = font;
      g.fillStyle = color;
      g.textAlign = 'left';
      g.fillText(s, x, y);
    },
  };
}
const gap = (w) => ({ w, h: 0, d: 0, paint() {} });
const line = (g, x1, y1, x2, y2, width, color) => {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
};

function layout(g, node, size, accent) {
  const lay = (n, s = size) => layout(g, n, s, accent);
  if (node.t === 'sym') return glyphs(g, node.s, size, node.italic, node.muted ? DIM : INK);
  if (node.t === 'big') return glyphs(g, node.s, size * (node.limits ? 1.5 : 1.8), false);
  if (node.t === 'row') {
    const parts = [];
    node.items.forEach((item, i) => {
      const s = item.t === 'sym' ? item.s : '';
      const pad = i && BINARY.has(s) ? size * 0.22 : RELATION.has(s) ? size * 0.28 : 0;
      const wide = i && (BINARY.has(s) || RELATION.has(s));
      if (wide) parts.push(gap(pad));
      parts.push(lay(item));
      if (wide) parts.push(gap(pad));
    });
    return {
      w: parts.reduce((a, b) => a + b.w, 0),
      h: Math.max(0, ...parts.map((p) => p.h)),
      d: Math.max(0, ...parts.map((p) => p.d)),
      paint(g, x, y) {
        for (const p of parts) (p.paint(g, x, y), (x += p.w));
      },
    };
  }
  if (node.t === 'frac') {
    const [a, b] = [lay(node.a, size * 0.9), lay(node.b, size * 0.9)];
    const [axis, bar, pad] = [size * 0.27, size * 0.055, size * 0.2];
    const w = Math.max(a.w, b.w) + size * 0.3;
    return {
      w,
      h: axis + bar / 2 + pad + a.d + a.h,
      d: Math.max(0, b.h + b.d + pad + bar / 2 - axis),
      paint(g, x, y) {
        a.paint(g, x + (w - a.w) / 2, y - axis - bar / 2 - pad - a.d);
        b.paint(g, x + (w - b.w) / 2, y - axis + bar / 2 + pad + b.h);
        g.fillStyle = accent;
        g.fillRect(x + size * 0.05, y - axis - bar / 2, w - size * 0.1, bar);
      },
    };
  }
  if (node.t === 'sqrt') {
    const r = lay(node.a);
    const [k, rule, rise] = [size * 0.62, size * 0.055, size * 0.16];
    const h = r.h + rise + rule;
    return {
      w: k + r.w + size * 0.12,
      h,
      d: r.d,
      paint(g, x, y) {
        const [top, bottom] = [y - h + rule / 2, y + r.d];
        g.lineJoin = 'miter';
        g.strokeStyle = accent;
        g.lineWidth = rule;
        g.beginPath();
        g.moveTo(x + k * 0.02, bottom - (bottom - top) * 0.42);
        g.lineTo(x + k * 0.2, bottom - (bottom - top) * 0.46);
        g.lineTo(x + k * 0.5, bottom);
        g.lineTo(x + k, top);
        g.lineTo(x + k + r.w + size * 0.1, top);
        g.stroke();
        r.paint(g, x + k + size * 0.03, y);
      },
    };
  }
  const base = lay(node.base);
  const small = size * 0.7;
  const [up, down] = [node.up && lay(node.up, small), node.down && lay(node.down, small)];
  const stacked = node.base.t === 'big' && node.base.limits;
  if (stacked) {
    const w = Math.max(base.w, up?.w ?? 0, down?.w ?? 0);
    const [lift, drop] = [up ? up.d + size * 0.12 : 0, down ? size * 0.12 : 0];
    return {
      w,
      h: base.h + lift + (up?.h ?? 0),
      d: base.d + drop + (down ? down.h + down.d : 0),
      paint(g, x, y) {
        base.paint(g, x + (w - base.w) / 2, y);
        up?.paint(g, x + (w - up.w) / 2, y - base.h - lift);
        down?.paint(g, x + (w - down.w) / 2, y + base.d + drop + down.h);
      },
    };
  }
  const raise = Math.max(size * 0.42, base.h - size * 0.25);
  const lower = Math.max(size * 0.16, base.d + (down ? down.h * 0.45 : 0));
  const w = base.w + Math.max(up?.w ?? 0, down?.w ?? 0) + size * 0.04;
  return {
    w,
    h: Math.max(base.h, up ? raise + up.h : 0),
    d: Math.max(base.d, down ? lower + down.d : 0),
    paint(g, x, y) {
      base.paint(g, x, y);
      up?.paint(g, x + base.w + size * 0.04, y - raise);
      down?.paint(g, x + base.w + size * 0.04, y + lower);
    },
  };
}

export default ({ card }) => {
  let source = EXAMPLES.Quadratic;
  let typed = true;
  return {
    set(id, value) {
      source = id === 'example' ? EXAMPLES[value] : value;
      typed = id === 'source';
    },
    values: () => ({ source }),
    read() {
      const { tree, balanced } = parse(source);
      if (!balanced) return 'A brace is not closed';
      const parts = [
        ['fraction', 'frac'],
        ['root', 'sqrt'],
        ['power or subscript', 'scr'],
      ]
        .map(([word, kind]) => [word, count(tree, kind)])
        .filter(([, n]) => n);
      return parts.length
        ? parts.map(([word, n]) => `${n} ${word}${n > 1 ? 's' : ''}`).join(', ')
        : 'Set from the source above';
    },
    draw(g, w, h, t, accent) {
      document.fonts?.load(`500 20px ${SERIF}`);
      document.fonts?.load(`italic 500 20px ${SERIF}`);
      const text = card ? Object.values(EXAMPLES)[Math.floor(t / 3.5) % 3] : source;
      const age = card ? t % 3.5 : 1;
      g.globalAlpha = card ? ease(Math.min(age / 0.4, (3.5 - age) / 0.4)) : 1;
      g.textBaseline = 'alphabetic';
      const box = layout(g, parse(text).tree, card ? 40 : 56, accent);
      const fit = clamp(
        Math.min((w - (card ? 20 : 24)) / box.w, ((card ? 0.8 : 0.55) * h) / (box.h + box.d)),
        0.2,
        1,
      );
      g.save();
      g.translate(w / 2 - (box.w * fit) / 2, (card ? h / 2 : h * 0.62) + ((box.h - box.d) / 2) * fit);
      g.scale(fit, fit);
      box.paint(g, 0, 0);
      g.restore();
      if (!card) {
        g.font = '500 16px ui-monospace, Menlo, Consolas, monospace';
        const chars = Math.max(10, Math.floor((w - 20) / g.measureText('M').width));
        const lines = text.match(new RegExp(`.{1,${chars}}(\\s|$)|.{1,${chars}}`, 'g')) ?? [''];
        lines.slice(0, 3).forEach((s, i) => {
          g.fillStyle = DIM;
          g.textAlign = 'center';
          g.fillText(s.trim(), w / 2, 30 + i * 22);
        });
      }
      g.globalAlpha = 1;
    },
  };
};
