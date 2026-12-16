import { DIM, FONT, INK, LINE, clamp, ease, path } from './kit/draw.js';
import { WORDS } from './kit/words.js';

export const about = {
  label:
    'Three plate letters and the shortest words that contain them in order, with those letters picked out',
  caption:
    'The shortest words that contain the three letters in order, with the letters they use lit up. The list is a small sample of the project’s word list.',
  controls: [{ id: 'letters', type: 'text', label: 'Plate letters', value: 'brn', maxlength: 3 }],
};

const ROWS = 5;
const plain = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z]/g, '')
    .slice(0, 3);

/* The first position of each letter, taken left to right, or null when the word doesn't contain them in order. */
const picks = (word, letters) => {
  const at = [];
  let from = 0;
  for (const c of letters) {
    const i = word.indexOf(c, from);
    if (i < 0) return null;
    at.push(i);
    from = i + 1;
  }
  return at;
};

const find = (letters) =>
  letters.length < 3
    ? []
    : WORDS.filter((w) => picks(w, letters)).sort((a, b) => a.length - b.length || (a < b ? -1 : 1));

const CARD_PLATES = ['brn', 'jzz', 'stm', 'plt'];

export default ({ card }) => {
  let letters = 'brn';
  let found = find(letters);
  let since = null;
  const letter = (g, text, x, y, size, color) => {
    g.font = `500 ${size}px ${FONT}`;
    g.fillStyle = color;
    g.textAlign = 'left';
    g.fillText(text, x, y);
  };
  const line = (g, word, at, cx, y, size, lit, fade) => {
    g.font = `500 ${size}px ${FONT}`;
    const widths = [...word].map((c) => g.measureText(c).width);
    const total = widths.reduce((a, b) => a + b, 0);
    let x = cx - total / 2;
    g.globalAlpha = fade;
    [...word].forEach((c, i) => {
      letter(g, c, x, y, size, at.includes(i) ? lit : DIM);
      if (at.includes(i))
        path(
          g,
          [
            [x, y + size * 0.16],
            [x + widths[i], y + size * 0.16],
          ],
          lit,
          2,
        );
      x += widths[i];
    });
    g.globalAlpha = 1;
  };
  return {
    set(id, value) {
      letters = plain(value);
      found = find(letters);
      since = null;
    },
    read() {
      if (letters.length < 3) return 'Type three letters';
      if (!found.length) return `${letters.toUpperCase()} is not inside any word on this list`;
      const n = found.length;
      return `${letters.toUpperCase()}: ${found[0]} is the shortest of ${n} ${n === 1 ? 'word' : 'words'}`;
    },
    draw(g, w, h, t, accent) {
      if (card) {
        const plate = CARD_PLATES[Math.floor(t / 3) % CARD_PLATES.length];
        const word = find(plate)[0];
        const size = Math.min(34, (w * 0.8) / Math.max(word.length * 0.62, 1));
        const fade = ease(clamp(Math.min((t % 3) * 2, (3 - (t % 3)) * 2)));
        line(g, word, picks(word, plate), w / 2, h / 2 + size * 0.3, size, accent, fade);
        return;
      }
      since ??= t;
      const top = Math.min(100, h * 0.26);
      const size = Math.min(54, w / 8);
      [...letters.padEnd(3, '–')].forEach((c, i) => {
        const x = w / 2 + (i - 1) * size * 1.7;
        g.font = `500 ${size}px ${FONT}`;
        g.fillStyle = letters[i] ? accent : LINE;
        g.textAlign = 'center';
        g.fillText(c.toUpperCase(), x, top - size * 0.2);
      });
      const shown = found.slice(0, ROWS);
      const pitch = Math.min(68, (h - top - 30) / ROWS);
      const rowSize = Math.min(50, pitch * 0.72, w / 9);
      shown.forEach((word, i) => {
        const fade = ease(clamp((t - since) * 3 - i * 0.5));
        const y = top + 34 + (i + 0.7) * pitch + (1 - fade) * 10;
        line(g, word, picks(word, letters), w / 2, y, rowSize, accent, fade);
      });
    },
  };
};
