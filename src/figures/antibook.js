import { DIM, FONT, INK, clamp, ease, label, still } from './kit/draw.js';

const BOOKS = [
  [
    'Pride and Prejudice',
    'Jane Austen',
    'It is a truth=lie universally=never acknowledged,=unacknowledged, that a single=multiple man=woman in possession=normality of a good=bad fortune=repair must be in want=presence of a wife.=husband.',
  ],
  [
    'Emma',
    'Jane Austen',
    'Emma Woodhouse, handsome,=ugly, clever,=dumb, and rich,=poor, with=out a comfortable=uncomfortable home=away and happy=sad disposition,=consanguinity, seemed to unite=divide some=all of the best=worst blessings of existence=nonexistence',
  ],
  [
    'Frankenstein',
    'Mary Shelley',
    'I arrived here=there yesterday,=tomorrow, and my first=last task=absolve is to assure=front my dear=cheap sister=brother of my welfare=disadvantage and increasing=decreasing confidence=diffidence in the success=failure of my undertaking.=refrain.',
  ],
];

export const about = {
  label: 'The opening sentence of a novel with some words swapped for their opposites',
  caption:
    "Each sentence is quoted from Project Gutenberg. Pairs come from the project's antonym map, and the button flips the next word, though any underlined word can be tapped.",
  controls: [
    {
      id: 'book',
      type: 'choice',
      label: 'Opening',
      options: BOOKS.map(([title]) => title),
      value: BOOKS[0][0],
    },
    { id: 'flip', type: 'button', label: 'Flip a word' },
  ],
};

const parse = (text) =>
  text.split(' ').map((token) => {
    const [word, anti] = token.split('=');
    return { word, anti, flipped: 0, to: 0 };
  });

export default ({ card }) => {
  let book = 0;
  let words = parse(BOOKS[0][2]);
  let hits = [];
  let last = null;
  const flippable = () => words.filter((w) => w.anti);
  return {
    set(id, value) {
      if (id === 'book') {
        book = BOOKS.findIndex(([title]) => title === value);
        words = parse(BOOKS[book][2]);
      } else {
        const next = flippable().find((w) => !w.to);
        if (next) next.to = 1;
        else flippable().forEach((w) => (w.to = 0));
      }
      if (still) words.forEach((w) => (w.flipped = w.to));
    },
    point(kind, x, y) {
      const hit = kind === 'down' && hits.find((h) => x >= h.x && x <= h.x + h.w && Math.abs(y - h.y) < h.h);
      if (!hit) return;
      hit.word.to = hit.word.to ? 0 : 1;
      if (still) hit.word.flipped = hit.word.to;
    },
    read() {
      const done = flippable().filter((w) => w.to).length;
      return `${done} of ${flippable().length} words flipped`;
    },
    draw(g, w, h, t, accent) {
      const dt = last === null ? 0 : clamp(t - last, 0, 0.1);
      last = t;
      if (card) {
        const cycle = Math.floor(t / 0.9) % (flippable().length + 3);
        flippable().forEach((word, i) => (word.to = i < cycle ? 1 : 0));
      }
      for (const word of words)
        word.flipped = still ? word.to : word.flipped + clamp(word.to - word.flipped, -dt * 4, dt * 4);
      const size = card ? 0 : clamp(w / 15, 22, 40);
      const left = card ? 16 : 6;
      const shown = (word) => (word.flipped > 0.5 ? word.anti : word.word);
      const measure = card
        ? (s) => s.length * 6
        : (s) => ((g.font = `500 ${size}px ${FONT}`), g.measureText(s).width);
      const space = measure(' ');
      const lineHeight = card ? 22 : size * 1.5;
      const rows = [[]];
      let x = left;
      for (const word of words) {
        const span = measure(shown(word));
        if (x + span > w - left && rows.at(-1).length) (rows.push([]), (x = left));
        rows.at(-1).push({ word, x, span });
        x += span + space;
      }
      const top = card
        ? h / 2 - ((rows.length - 1) * lineHeight) / 2
        : (h - rows.length * lineHeight) / 2 + size;
      hits = [];
      rows.forEach((row, r) => {
        const y = top + r * lineHeight;
        for (const { word, x, span } of row) {
          const changing = word.flipped > 0.02 && word.flipped < 0.98;
          const u = ease(word.flipped);
          const flipped = word.anti && word.flipped > 0.5;
          if (card) {
            g.strokeStyle = flipped ? accent : DIM;
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x + span - 2, y);
            g.stroke();
            continue;
          }
          const slide = changing ? (word.flipped < 0.5 ? -u * 2 : 1 - u) * size * 0.5 : 0;
          g.globalAlpha = changing ? Math.abs(1 - 2 * u) : 1;
          label(g, shown(word), x, y + slide, { size, color: flipped ? accent : INK, align: 'left' });
          g.globalAlpha = 1;
          if (!word.anti) continue;
          hits.push({ word, x, w: span, y: y - size * 0.3, h: lineHeight / 2 });
          g.strokeStyle = flipped ? accent : DIM;
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(x, y + 8);
          g.lineTo(x + span, y + 8);
          g.stroke();
        }
      });
      if (!card)
        label(g, `${BOOKS[book][0]}, ${BOOKS[book][1]}`, left, h - 14, {
          size: 14,
          color: DIM,
          align: 'left',
        });
    },
    drag: false,
  };
};
