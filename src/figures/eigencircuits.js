import { DIM, FONT, INK, LINE, clamp, label, still } from './kit/draw.js';
import { seedOf, seeded } from './kit/seeded.js';

export const about = {
  label: 'A generated theorem with its hypothesis and conclusion underlined',
  caption:
    'The theorem comes from a small grammar with a few rules and a short word list, run from the seed. Highlighted words are the ones the lexicon supplied.',
  controls: [
    { id: 'seed', type: 'text', label: 'Seed', value: 'k3f', maxlength: 8 },
    { id: 'another', type: 'button', label: 'Another' },
  ],
};

const OBJECTS = [
  'Noetherian ring',
  'local ring',
  'regular local ring',
  'Gorenstein ring',
  'polynomial ring',
  'graded ring',
  'monomial ideal',
  'prime ideal',
  'Koszul complex',
  'canonical module',
  'Rees algebra',
  'Dedekind domain',
  'toric ring',
  'semigroup ring',
  'simplicial complex',
];
const PROPS = [
  'Noetherian',
  'Artinian',
  'regular',
  'normal',
  'reduced',
  'integral',
  'Cohen–Macaulay',
  'Gorenstein',
  'Koszul',
  'graded',
  'flat',
  'free',
  'projective',
  'torsion-free',
  'reflexive',
  'saturated',
  'perfect',
  'exact',
  'local',
  'complete',
];
const INVARIANTS = [
  'Krull dimension',
  'depth',
  'codimension',
  'height',
  'embedding dimension',
  'multiplicity',
  'Hilbert series',
  'projective dimension',
  'global dimension',
  'graded Betti numbers',
  'a-invariant',
  'reduction number',
];
const PREDICATES = [
  'finite',
  'nonzero',
  'trivial',
  'bounded',
  'well-defined',
  'explicitly computable',
  'stable under deformation',
  'additive',
];
const SYMBOLS = ['R', 'M', 'I', 'A', 'S', 'X'];

const an = (word) => (/^[aeiou]/i.test(word) ? 'an' : 'a');

/* A segment is [text, kind]: kind 'lex' for a lexicon word, 'sym' for the symbol, otherwise plain. */
function theorem(seed) {
  const rng = seeded(seed);
  const sym = [rng.pick(SYMBOLS), 'sym'];
  const lex = (list) => [rng.pick(list), 'lex'];
  const prop = () => lex(PROPS);
  const [x, y] = [rng.pick(OBJECTS), rng.pick(PROPS)];
  const thing = [[`${an(y)} `], [`${y} `, 'lex'], [x, 'lex']];
  const inv = () => lex(INVARIANTS);
  const hypothesis = rng.weighted([
    [() => [sym, [' is '], prop(), [' and '], prop()], 3],
    [() => [sym, [' is '], prop()], 2],
    [
      () => [['the '], inv(), [' of '], sym, [' is '], [rng.pick(['finite', 'nonzero', 'bounded']), 'lex']],
      2,
    ],
    [() => [sym, [' is '], ...thing], 1],
  ])();
  const conclusion = rng.weighted([
    [() => [['the '], inv(), [' of '], sym, [' is '], lex(PREDICATES)], 3],
    [() => [sym, [' is '], prop(), [' if and only if it is '], prop()], 2],
    [() => [sym, [' admits '], ...thing], 2],
    [() => [['the '], inv(), [' of '], sym, [' coincides with the '], inv(), [' of '], ...thing], 2],
    [() => [sym, [' is determined by its '], inv()], 1],
  ])();
  const form = rng.weighted([
    [0, 3],
    [1, 2],
    [2, 3],
  ]);
  const parts =
    form === 0
      ? [
          [[['Suppose that ']], ''],
          [hypothesis, 'Hypothesis'],
          [[['. Then ']], ''],
          [conclusion, 'Conclusion'],
          [[['.']], ''],
        ]
      : form === 1
        ? [
            [[['If ']], ''],
            [hypothesis, 'Hypothesis'],
            [[[', then ']], ''],
            [conclusion, 'Conclusion'],
            [[['.']], ''],
          ]
        : [
            [[['With the notation above, ']], ''],
            [conclusion, 'Conclusion'],
            [[['.']], ''],
          ];
  const tokens = [];
  for (const [segments, rule] of parts)
    for (const [text, kind = ''] of segments)
      for (const word of text.match(/\s*\S+\s*/g) ?? []) tokens.push({ word, kind, rule });
  return { tokens, number: `${1 + rng.int(5)}.${1 + rng.int(9)}` };
}

export default ({ card }) => {
  let text = 'k3f';
  let bump = 0;
  let since = null;
  let made = null;
  const seed = () => (/^[0-9a-z]+$/i.test(text) ? parseInt(text, 36) : seedOf(text)) + bump * 7919;
  return {
    set(id, value) {
      if (id === 'seed') ((text = value.trim() || '0'), (bump = 0));
      else bump++;
      since = null;
    },
    read() {
      made ??= theorem(seed());
      return made.tokens
        .map((t) => t.word)
        .join('')
        .replace(/\s+/g, ' ');
    },
    draw(g, w, h, t, accent) {
      since ??= t;
      made = theorem(seed() + (card ? Math.floor(t / 3) : 0) * 104729);
      const shown = still ? Infinity : (t - since) * 16;
      const size = card ? 0 : clamp(w / 15, 20, 34);
      const width = card
        ? (s) => s.length * 5.2
        : (s) => ((g.font = `500 ${size}px ${FONT}`), g.measureText(s).width);
      const left = card ? 14 : 4;
      const lineHeight = card ? 24 : size * 2.5;
      const lines = [[]];
      let x = left;
      for (const token of made.tokens) {
        let word = token.word;
        if (x + width(word.trimEnd()) > w - left && lines.at(-1).length) (lines.push([]), (x = left));
        if (x === left) word = word.trimStart();
        const [lead, body, span] = [
          width(word) - width(word.trimStart()),
          width(word.trimEnd()),
          width(word),
        ];
        lines.at(-1).push({ ...token, word, x: x + lead, end: x + body, next: x + span });
        x += span;
      }
      const top = card
        ? h / 2 - ((lines.length - 1) * lineHeight) / 2
        : Math.max(size * 3.2, (h - lines.length * lineHeight) / 2 + size * 1.5);
      if (!card)
        label(g, `Theorem ${made.number}`, left, top - size * 1.9, { size: 16, color: DIM, align: 'left' });
      let count = 0;
      const labelled = new Set();
      lines.forEach((line, row) => {
        const y = top + row * lineHeight;
        for (const token of line) {
          if (count++ >= shown) return;
          const color = token.kind ? accent : INK;
          if (card) {
            g.strokeStyle = color;
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(token.x, y);
            g.lineTo(token.end - 3, y);
            g.stroke();
          } else
            label(g, token.word.trim(), token.x, y, {
              size,
              color,
              align: 'left',
              weight: token.kind === 'sym' ? 700 : 500,
            });
        }
        for (let i = 0; i < line.length; i++) {
          const rule = line[i].rule;
          if (!rule) continue;
          let j = i;
          while (j + 1 < line.length && line[j + 1].rule === rule) j++;
          const [from, to] = [line[i].x, line[j].end];
          g.strokeStyle = LINE;
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(from, y + (card ? 8 : 10));
          g.lineTo(to, y + (card ? 8 : 10));
          g.stroke();
          if (!card && !labelled.has(rule)) {
            labelled.add(rule);
            g.font = `500 14px ${FONT}`;
            label(g, rule, Math.min(from, w - left - g.measureText(rule).width), y + 32, {
              size: 14,
              color: DIM,
              align: 'left',
            });
          }
          i = j;
        }
      });
    },
  };
};
