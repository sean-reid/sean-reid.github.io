import { DIM, INK, LINE, clamp, dot, label, mix, still, wrapped } from './kit/draw.js';

const CATEGORIES = {
  Planets: [
    15,
    [
      'Planet',
      'Definition of planet',
      'Equatorial bulge',
      'Geophysical definition of planet',
      'Giant impacts phase of planetary formation',
      'Habitability of G-type main-sequence star systems',
      'IAU definition of planet',
      'Nebular hypothesis',
      'Photo-erosion',
      'Planetary-mass moon',
    ],
  ],
  Dinosaurs: [
    13,
    [
      'Dinosaur',
      'Dinosaur classification',
      'Bristol Dinosaur Project',
      'Chicxulub crater',
      'Cretaceous–Paleogene extinction event',
      'Dinosaur biostratigraphy',
      'Mokele-mbembe',
      'Opisthotonic death pose',
      'Origin of birds',
      'Ornithoscelida',
    ],
  ],
  Birds: [
    27,
    [
      'Bird',
      'Avian sleep',
      'Bird house',
      'Bird migration',
      'Broken-wing display',
      'Birdcage',
      'Chorioallantoic membrane',
      'Climate change and birds',
      'Clutch (eggs)',
      'Crippled-bird act',
    ],
  ],
};
const QUESTION = ['Why?', 'What if?', 'Are you going to eat that?', 'Did I leave the stove on?'];
const WORD = ['Crisp', 'Lurk', 'Wobble', 'Defenestration'];

export const about = {
  label: 'A tree of two questions with four answers each, ending at one entry from a Wikipedia category',
  caption:
    'The answers add up to a number that picks one entry from the category, as in the project. The project asks ten questions, so these two reach only the first ten entries.',
  controls: [
    { id: 'category', type: 'choice', label: 'Category', options: Object.keys(CATEGORIES), value: 'Planets' },
    { id: 'first', type: 'choice', label: 'Your question', options: QUESTION, value: QUESTION[0] },
    { id: 'second', type: 'choice', label: 'Your word', options: WORD, value: WORD[0] },
  ],
};

export default ({ card }) => {
  const picked = { category: 'Planets', first: 0, second: 0 };
  const result = (c, a, b) => {
    const [total, titles] = CATEGORIES[c];
    const sum = a + 2 * b;
    return { sum, total, title: titles[sum % total] };
  };
  return {
    set(id, value) {
      picked[id] = id === 'category' ? value : (id === 'first' ? QUESTION : WORD).indexOf(value);
    },
    read() {
      const { sum, total, title } = result(picked.category, picked.first, picked.second);
      return `${picked.category}: ${picked.first} + 2 × ${picked.second} = ${sum}, entry ${sum} of ${total}. You are ${title}`;
    },
    draw(g, w, h, t, accent) {
      const pick = card ? Math.floor(t / 2.2) : 0;
      const [a, b] = card ? [pick % 4, Math.floor(pick / 4 + pick * 0.7) % 4] : [picked.first, picked.second];
      const category = card ? Object.keys(CATEGORIES)[pick % 3] : picked.category;
      const { sum, title } = result(category, a, b);
      const pad = card ? 14 : 18;
      const rows = card ? [h * 0.14, h * 0.5, h * 0.86] : [h * 0.08, h * 0.3, h * 0.52];
      const leaf = (i) => [pad + ((i + 0.5) * (w - 2 * pad)) / 16, rows[2]];
      const mid = (i) => [(leaf(4 * i)[0] + leaf(4 * i + 3)[0]) / 2, rows[1]];
      const root = [w / 2, rows[0]];
      const line = (p, q, on) => {
        g.strokeStyle = on ? accent : LINE;
        g.lineWidth = on ? 2.4 : 1;
        g.beginPath();
        g.moveTo(...p);
        g.lineTo(...q);
        g.stroke();
      };
      for (let i = 0; i < 4; i++) {
        line(root, mid(i), i === a);
        for (let j = 0; j < 4; j++) line(mid(i), leaf(4 * i + j), i === a && j === b);
      }
      for (let i = 0; i < 4; i++) {
        dot(g, ...mid(i), i === a ? (card ? 5 : 7) : 4, i === a ? accent : INK);
        for (let j = 0; j < 4; j++)
          dot(
            g,
            ...leaf(4 * i + j),
            i === a && j === b ? (card ? 5 : 8) : 2.6,
            i === a && j === b ? accent : DIM,
          );
      }
      dot(g, ...root, card ? 5 : 7, INK);
      if (!still) {
        const u = (t * 0.5) % 2;
        const [p, q, v] = u < 1 ? [root, mid(a), u] : [mid(a), leaf(4 * a + b), u - 1];
        dot(g, mix(p[0], q[0], v), mix(p[1], q[1], v), card ? 2.5 : 3.5, INK);
      }
      if (card) return;
      const size = w < 500 ? 22 : 30;
      label(g, `${category}, entry ${sum}`, w / 2, rows[2] + 46, { size: 14, color: DIM });
      wrapped(g, title, w / 2, rows[2] + 46 + size * 1.5, w - 16, { size, color: accent, align: 'center' });
    },
  };
};
