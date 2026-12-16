import { INK, clamp, label, mix, rnd, still } from './kit/draw.js';

export const about = {
  label: 'A sentence whose letters slide between a scrambled order and the readable one',
  caption:
    'Every word is shuffled the way the game shuffles it, letter by letter. The range undoes the shuffle one swap at a time.',
  height: 320,
  controls: [{ id: 'amount', type: 'range', label: 'Readable', min: 0, max: 100, step: 1, value: 0 }],
};

const SENTENCE = 'Mount Everest is the highest mountain above sea level';

/* The swaps of a Fisher-Yates shuffle, last index first. Applying them all is the full shuffle. */
const swapsFor = (word, seed) =>
  Array.from({ length: word.length - 1 }, (_, k) => {
    const i = word.length - 1 - k;
    return [i, Math.floor(rnd(seed * 31 + k) * (i + 1))];
  });

/* order[slot] is the index in the word of the letter sitting in that slot after the first k swaps. */
const arrange = (swaps, n, k) => {
  const order = Array.from({ length: n }, (_, i) => i);
  for (const [i, j] of swaps.slice(0, k)) [order[i], order[j]] = [order[j], order[i]];
  return order;
};

const makeWords = (text) => text.split(' ').map((word, w) => ({ word, swaps: swapsFor(word, w + 1) }));

export default ({ card }) => {
  const words = makeWords(card ? 'Everest' : SENTENCE);
  let amount = 1;
  const shown = new Map();
  let last = null;
  const layout = (g, w, h, size) => {
    const pitch = size * 0.64;
    const perLine = Math.max(1, Math.floor(w / pitch));
    const lines = [[]];
    let used = 0;
    for (const entry of words) {
      const need = entry.word.length + (used ? 1 : 0);
      if (used && used + need > perLine) {
        lines.push([]);
        used = 0;
      }
      lines.at(-1).push({ entry, col: used ? used + 1 : 0 });
      used += entry.word.length + (used ? 1 : 0);
    }
    return { pitch, lines };
  };
  const fit = (g, w, h) => {
    for (let size = card ? 44 : 64; size > 14; size -= 2) {
      const { lines } = layout(g, w, h, size);
      if (lines.length * size * 1.55 <= h * 0.86) return size;
    }
    return 14;
  };
  return {
    set(id, value) {
      amount = 1 - value / 100;
    },
    read() {
      const readable = words.filter(({ word, swaps }) => {
        const k = Math.round(amount * swaps.length);
        return arrange(swaps, word.length, k).every((v, i) => v === i);
      }).length;
      return `${readable} of ${words.length} words are back in order`;
    },
    draw(g, w, h, t, accent) {
      const live = card ? 0.5 + 0.5 * Math.sin(t * 0.9) : amount;
      const size = fit(g, w, h);
      const { pitch, lines } = layout(g, w, h, size);
      const dt = still || last === null ? 1 : clamp(t - last, 0, 0.05) * 12;
      last = t;
      const lineHeight = size * 1.55;
      const top = (h - lines.length * lineHeight) / 2 + size * 1.05;
      lines.forEach((line, row) => {
        const cols = line.at(-1).col + line.at(-1).entry.word.length;
        const left = (w - cols * pitch) / 2;
        for (const { entry, col } of line) {
          const n = entry.word.length;
          const order = arrange(entry.swaps, n, Math.round(live * entry.swaps.length));
          order.forEach((letter, slot) => {
            const key = `${entry.word}${col}${row}${letter}`;
            const goal = left + (col + slot + 0.5) * pitch;
            const at = shown.get(key) ?? goal;
            const x = mix(at, goal, Math.min(1, dt));
            shown.set(key, x);
            const home = letter === slot;
            label(g, entry.word[letter], x, top + row * lineHeight, {
              size,
              color: home && Math.abs(goal - x) < 1.5 ? INK : accent,
            });
          });
        }
      });
    },
  };
};
