import { DIM, INK, LINE, clamp, dot, ease, label, path, ring, still } from './kit/draw.js';

const OPERATORS = {
  N: { arity: 1, symbol: '¬' },
  K: { arity: 2, symbol: '∧', power: 40 },
  A: { arity: 2, symbol: '∨', power: 30 },
  C: { arity: 2, symbol: '→', power: 20, right: true },
  E: { arity: 2, symbol: '↔', power: 10, right: true },
  D: { arity: 2, symbol: '↑', power: 50 },
};
const PREFIX_POWER = 60;
const EXAMPLES = ['CCpqCCqrCpr', 'CCCpqpp', 'ENKpqANpNq', 'CpCqp', 'AKpqNr'];

export const about = {
  label:
    'A formula written in Polish notation, its tree drawn node by node, and the same formula written with brackets',
  caption:
    'Each letter that names an operator takes the next one or two formulas as its arguments, so no brackets are needed. The tree grows in the order the letters are read.',
  controls: [
    { id: 'formula', type: 'text', label: 'Formula', value: EXAMPLES[0], maxlength: 20 },
    { id: 'example', type: 'button', label: 'Another example' },
  ],
};

/* Reads a prefix formula; returns the tree in reading order or the first problem and where it is. */
function parse(text) {
  const chars = [...text.replace(/\s+/g, '')];
  const nodes = [];
  let at = 0;
  const fail = (message, position) => ({ error: message, position });
  const read = () => {
    const ch = chars[at];
    if (ch === undefined) return fail('the formula stops before it is complete', at);
    const index = nodes.length;
    if (/^[a-z]$/.test(ch)) {
      at++;
      nodes.push({ ch, kids: [], at: at - 1 });
      return { index };
    }
    const op = OPERATORS[ch];
    if (!op) return fail(`${ch} is not a variable or one of C, K, A, N, E, D`, at);
    nodes.push({ ch, op, kids: [], at });
    at++;
    for (let k = 0; k < op.arity; k++) {
      const kid = read();
      if (kid.error)
        return fail(`${ch} needs ${op.arity - k === 2 ? '2 arguments' : '1 more argument'}`, kid.position);
      nodes[index].kids.push(kid.index);
    }
    return { index };
  };
  if (!chars.length) return fail('type a formula', 0);
  const root = read();
  if (root.error) return root;
  if (at < chars.length) return fail('there is more after a complete formula', at);
  return { nodes, chars };
}

/* Brackets only where a looser operator sits inside a tighter one. */
function infix(nodes, index = 0, minimum = 0) {
  const { ch, op, kids } = nodes[index];
  if (!op) return ch;
  if (op.arity === 1) return `${op.symbol}${infix(nodes, kids[0], PREFIX_POWER)}`;
  const left = infix(nodes, kids[0], op.right || ch === 'D' ? op.power + 1 : op.power);
  const right = infix(nodes, kids[1], op.right && ch !== 'D' ? op.power : op.power + 1);
  const body = `${left} ${op.symbol} ${right}`;
  return op.power < minimum ? `(${body})` : body;
}

/* Leaves take consecutive columns and every other node sits above the middle of its children. */
function place(nodes) {
  let column = 0;
  let deepest = 0;
  const walk = (index, depth) => {
    const node = nodes[index];
    node.depth = depth;
    deepest = Math.max(deepest, depth);
    if (!node.kids.length) node.column = column++;
    else {
      node.kids.forEach((k) => walk(k, depth + 1));
      node.column = node.kids.reduce((s, k) => s + nodes[k].column, 0) / node.kids.length;
    }
  };
  walk(0, 0);
  return { columns: column, deepest };
}

export default ({ card }) => {
  let text = EXAMPLES[0];
  let example = 0;
  let since = null;
  return {
    set(id, value) {
      if (id === 'formula') text = value;
      else {
        example = (example + 1) % EXAMPLES.length;
        text = EXAMPLES[example];
      }
      since = null;
    },
    read() {
      const result = parse(text);
      if (!text.trim()) return 'Type a formula';
      return result.error ? `${result.error}, at character ${result.position + 1}` : infix(result.nodes);
    },
    draw(g, w, h, t, accent) {
      since ??= t;
      const result = parse(card ? EXAMPLES[Math.floor(t / 6) % EXAMPLES.length] : text);
      const clock = card ? t % 6 : still ? 1e3 : t - since;
      const shown = Math.floor(clock / 0.3) + 1;
      if (result.error) {
        const chars = [...text.replace(/\s+/g, '')];
        const step = Math.min(30, (w - 24) / Math.max(chars.length, 1));
        chars.forEach((ch, i) =>
          label(g, ch, w / 2 + (i - (chars.length - 1) / 2) * step, h / 2, {
            size: 22,
            color: i === result.position ? accent : INK,
          }),
        );
        if (result.position >= chars.length)
          label(g, '?', w / 2 + (chars.length / 2) * step + 10, h / 2, { size: 22, color: accent });
        return;
      }
      const { nodes, chars } = result;
      const { columns, deepest } = place(nodes);
      const top = card ? h * 0.14 : 70;
      const spread = Math.min(card ? 44 : 64, (w - (card ? 30 : 48)) / Math.max(columns, 1));
      const rise = Math.min(card ? 34 : 80, (h - top - (card ? 14 : 30)) / Math.max(deepest, 1));
      const radius = card ? 6 : clamp(spread * 0.4, 12, 20);
      const spot = (n) => [w / 2 + (n.column - (columns - 1) / 2) * spread, top + n.depth * rise];
      if (!card) {
        const gap = Math.min(30, (w - 24) / chars.length);
        chars.forEach((ch, i) => {
          const node = nodes.find((n) => n.at === i);
          const k = nodes.indexOf(node);
          label(g, ch, w / 2 + (i - (chars.length - 1) / 2) * gap, 34, {
            size: 22,
            color: k === shown - 1 ? accent : k < shown ? INK : LINE,
          });
        });
      }
      nodes.forEach((n, k) => {
        if (k >= shown) return;
        const u = ease(clamp((clock - k * 0.3) / 0.3));
        n.kids.forEach((kid) => {
          if (kid >= shown) return;
          const [x0, y0] = spot(n);
          const [x1, y1] = spot(nodes[kid]);
          path(
            g,
            [
              [x0, y0],
              [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u],
            ],
            LINE,
            card ? 1.2 : 1.6,
          );
        });
      });
      nodes.forEach((n, k) => {
        if (k >= shown) return;
        const [x, y] = spot(n);
        const root = k === 0;
        if (card) return dot(g, x, y, n.op ? 4.5 : 3, root ? accent : n.op ? INK : DIM);
        g.fillStyle = '#0b0d0c';
        g.beginPath();
        g.arc(x, y, radius, 0, 7);
        g.fill();
        ring(g, x, y, radius, root ? accent : n.op ? INK : DIM, 1.6);
        label(g, n.op ? n.op.symbol : n.ch, x, y + 5.5, {
          size: 16,
          color: root ? accent : n.op ? INK : DIM,
        });
      });
    },
  };
};
