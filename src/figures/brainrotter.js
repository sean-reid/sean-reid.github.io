import { DIM, INK, LINE, clamp, dot, label, path, still } from './kit/draw.js';
import { seeded } from './kit/seeded.js';

export const about = {
  label: 'A generated sentence drawn as a tree of grammar rules with the words on the right',
  caption:
    'The sentence comes from weighted rules and a short word list taken from the project, with the tree of rules drawn beside it. The project does the same over a lexicon of 2,277 terms.',
  controls: [
    {
      id: 'rule',
      type: 'choice',
      label: 'Sentence type',
      options: ['Weighted', 'Simple', 'Compound', 'Question'],
      value: 'Weighted',
    },
    { id: 'another', type: 'button', label: 'Another' },
  ],
};

const LEXICON = {
  N: [
    'Tralalero Tralala',
    'Bombardiro Crocodilo',
    'Tung Tung Tung Sahur',
    'Chimpanzini Bananini',
    'Ballerina Cappuccina',
    'Trippi Troppi',
    'Lirili Larila',
    'Frigo Camelo',
    'Bobrito Bandito',
    'the Cameraman',
    'Titan Cameraman',
    'the Speakerman',
  ],
  Adj: ['sus', 'sigma', 'based', 'goated', 'mid', 'unhinged', 'delulu', 'zesty'],
  V: [
    'mogs',
    'mews at',
    'bodies',
    'clears',
    'roasts',
    'drags',
    'cooks',
    'yaps at',
    'locks in with',
    'collabs with',
  ],
  Vi: [
    'is bussin',
    'is locked in',
    'is yapping',
    'is tweaking',
    'is cooked',
    'is mewing',
    'has no chill',
    'is farming aura',
  ],
  PP: [
    'in Ohio',
    'in the backrooms',
    'at 3am',
    'in the void',
    'in the trenches',
    'in a liminal space',
    'in the uncanny valley',
  ],
  Conj: ['and', 'but', 'because', 'so', 'and then'],
  Rel: ['who', 'that', 'which', 'who allegedly', 'that apparently'],
  Adv: ['fr fr', 'no cap', 'lowkey', 'unironically', 'literally'],
  Intj: ['Bruh.', 'Bet.', 'Facts.', 'Nah.', 'Oof.', 'Yikes.'],
  Attr: ['According to my FYP,', 'As the prophecy foretold,'],
  Q: ['Why is', 'How is', 'Bro why is', 'Hold up why is'],
};

/* A tree is { rule, kids } for a rule and { tag, text } for a word. */
function sentence(type, rng) {
  const word = (tag, text = rng.pick(LEXICON[tag])) => ({ tag, text });
  const maybe = (p, make) => (rng() < p ? [make()] : []);
  const noun = () => {
    const name = word('N');
    return name.text.startsWith('the ') || rng() > 0.22 ? name : { rule: 'NP', kids: [word('Adj'), name] };
  };
  const place = (p) => maybe(p, () => word('PP'));
  const clause = () =>
    rng() < 0.6
      ? { rule: 'Clause', kids: [noun(), { rule: 'VP', kids: [word('V'), noun(), ...place(0.25)] }] }
      : { rule: 'Clause', kids: [noun(), { rule: 'VP', kids: [word('Vi'), ...place(0.3)] }] };
  const fragment = () =>
    rng() < 0.6
      ? { rule: 'VP', kids: [word('V'), noun(), ...place(0.2)] }
      : { rule: 'VP', kids: [word('Vi'), ...place(0.25)] };
  const kids = {
    Simple: () => [clause(), ...maybe(0.18, () => word('Adv'))],
    Compound: () => [clause(), word('Conj'), clause()],
    'Complex subject': () => [noun(), word('Rel'), fragment(), fragment()],
    'Complex object': () => [noun(), word('V'), noun(), word('Rel'), fragment()],
    Interjected: () => [word('Intj'), clause()],
    Attributed: () => [word('Attr'), clause()],
    Question: () => [word('Q'), noun(), word('Vi', rng.pick(LEXICON.Vi).replace(/^is /, ''))],
  }[type]();
  return { rule: 'S', type, kids };
}

const WEIGHTS = [
  ['Simple', 10],
  ['Compound', 9],
  ['Complex subject', 5],
  ['Complex object', 5],
  ['Interjected', 6],
  ['Attributed', 5],
  ['Question', 4],
];

/* Leaves get rows from top to bottom; every rule sits at the mean of its children. */
function layout(tree) {
  let rows = 0;
  let deepest = 0;
  const walk = (node, depth) => {
    if (node.kids) deepest = Math.max(deepest, depth);
    if (!node.kids) return Object.assign(node, { depth, row: rows++ });
    node.kids.forEach((kid) => walk(kid, depth + 1));
    return Object.assign(node, { depth, row: node.kids.reduce((s, k) => s + k.row, 0) / node.kids.length });
  };
  walk(tree, 0);
  return { rows, deepest };
}

export default ({ card }) => {
  let rule = 'Weighted';
  let count = 0;
  let since = null;
  let made = null;
  const make = (index) => {
    const rng = seeded(index * 2654435761 + 12345);
    const type = rule === 'Weighted' ? rng.weighted(WEIGHTS) : rule;
    const tree = sentence(type, rng);
    return { tree, ...layout(tree) };
  };
  const words = (node) => (node.kids ? node.kids.flatMap(words) : [node.text]);
  return {
    set(id, value) {
      if (id === 'rule') rule = value;
      else count += 1;
      made = null;
      since = null;
    },
    read() {
      made ??= make(count);
      return words(made.tree)
        .join(' ')
        .replace(/ ([.,?])/g, '$1')
        .replace(/^./, (c) => c.toUpperCase());
    },
    draw(g, w, h, t, accent) {
      since ??= t;
      const index = card ? Math.floor(t / 3.2) : count;
      if (!made || card) made = make(index);
      const { tree, rows, deepest } = made;
      const reveal = still ? 99 : (t - since) * 14;
      const tags = card ? 0 : w < 500 ? 38 : 46;
      const leafX = card ? w * 0.62 : w * (w < 500 ? 0.3 : 0.34);
      const pitch = Math.min(card ? 18 : 44, (h - 40) / Math.max(rows - 1, 1));
      const top = (h - (rows - 1) * pitch) / 2;
      const size = card ? 0 : clamp(pitch * 0.5, 15, w < 500 ? 16 : 22);
      const x0 = card ? 10 : 12;
      const place = (n) => [
        n.kids ? x0 + (n.depth * (leafX - 34 - x0)) / Math.max(deepest, 1) : leafX - 8,
        top + n.row * pitch,
      ];
      let order = 0;
      const render = (node) => {
        const at = order++;
        const [x, y] = place(node);
        if (node.kids) {
          node.kids.forEach((kid) => {
            if (at + 1 < reveal)
              path(g, [[x, y], [x, place(kid)[1]], place(kid)], card ? DIM : LINE, card ? 1.4 : 1.2);
            render(kid);
          });
          if (at < reveal) dot(g, x, y, card ? 2.5 : 3.5, INK);
          if (!card && at < reveal)
            label(g, node.rule, x + 6, y - 7, { size: 14, color: DIM, align: 'left' });
          return;
        }
        if (at > reveal) return;
        dot(g, x, y, card ? 2.5 : 3.5, accent);
        if (card) {
          g.strokeStyle = accent;
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(leafX, y);
          g.lineTo(leafX + node.text.length * 4.5, y);
          g.stroke();
          return;
        }
        label(g, node.tag, leafX, y + size * 0.35, { size: 14, color: DIM, align: 'left' });
        label(g, node.text, leafX + tags, y + size * 0.35, { size, color: INK, align: 'left' });
      };
      render(tree);
    },
  };
};
