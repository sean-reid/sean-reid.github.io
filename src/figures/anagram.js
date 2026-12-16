import { DIM, INK, clamp, ease, label, mix, still } from './kit/draw.js';
import { WORDS } from './kit/words.js';

export const about = {
  label: 'The letters of a phrase flying into the words of an anagram',
  caption:
    "The letters of the top row rearrange into other words. Fewer, longer words rank first, and the search uses a small sample of the project's word list.",
  height: 300,
  controls: [
    { id: 'phrase', type: 'text', label: 'Phrase', value: 'dormitory', maxlength: 24 },
    { id: 'next', type: 'button', label: 'Next anagram' },
  ],
};

const LIMIT = 200000;
const counts = (text) => {
  const n = new Array(26).fill(0);
  for (const c of text) n[c.charCodeAt(0) - 97]++;
  return n;
};

/* The project's ranking: few words, long words, even lengths. */
const quality = (words) => {
  const mean = Math.floor(words.join('').length / words.length);
  const spread = words.length > 1 ? words.reduce((s, x) => s + Math.abs(x.length - mean), 0) * 5 : 0;
  return mean * 100 - words.length * 1000 - spread;
};

const solve = (phrase) => {
  const letters = phrase.replace(/ /g, '');
  const pool = WORDS.map((word) => ({ word, n: counts(word) }))
    .filter(({ word, n }) => word.length <= letters.length && n.every((c, i) => c <= counts(letters)[i]))
    .sort((a, b) => b.word.length - a.word.length);
  const found = [];
  const taken = new Set();
  let nodes = 0;
  const walk = (left, left_n, from, chosen) => {
    if (left === 0) {
      const key = [...chosen].sort().join(' ');
      if (!taken.has(key)) {
        taken.add(key);
        found.push([...chosen]);
      }
      return;
    }
    for (let i = from; i < pool.length && nodes++ < LIMIT && found.length < 3000; i++) {
      const { word, n } = pool[i];
      if (word.length > left || n.some((c, k) => c > left_n[k])) continue;
      chosen.push(word);
      walk(
        left - word.length,
        left_n.map((c, k) => c - n[k]),
        i,
        chosen,
      );
      chosen.pop();
    }
  };
  walk(letters.length, counts(letters), 0, []);
  const own = phrase.split(' ').sort().join(' ');
  return found
    .filter((words) => [...words].sort().join(' ') !== own)
    .sort((a, b) => quality(b) - quality(a))
    .map((words) => words.join(' '));
};

/* For each letter of the answer, the index in the phrase it came from. */
const sources = (phrase, answer) => {
  const free = [...phrase].map((c, i) => (c === ' ' ? -1 : i));
  return [...answer].map((c) => {
    if (c === ' ') return -1;
    const k = free.findIndex((i) => i >= 0 && phrase[i] === c);
    const from = free[k];
    free[k] = -1;
    return from;
  });
};

export default ({ card }) => {
  let phrase = 'dormitory';
  let results = solve(phrase);
  let pick = 0;
  let since = null;
  const restart = () => (since = null);
  return {
    set(id, value) {
      if (id === 'phrase') {
        phrase = value
          .toLowerCase()
          .replace(/[^a-z ]/g, '')
          .replace(/ +/g, ' ')
          .trim();
        results = phrase.replace(/ /g, '').length ? solve(phrase) : [];
        pick = 0;
      } else if (results.length) pick = (pick + 1) % results.length;
      restart();
    },
    read() {
      if (!phrase) return 'Type a phrase';
      return results.length
        ? `${pick + 1} of ${results.length}: ${results[pick]}`
        : 'No anagram of these letters in this word list';
    },
    draw(g, w, h, t, accent) {
      const text = card ? 'listen' : phrase;
      const answer = card ? 'silent' : results[pick];
      since ??= t;
      const cycle = card ? (t % 5) / 1.4 : (t - since) * 0.8;
      const chars = Math.max(text.length, answer?.length ?? 0, 4);
      const size = clamp((w * 0.92) / (chars * 0.66), 14, card ? 40 : 56);
      const pitch = size * 0.66;
      const left = (n) => (w - n * pitch) / 2;
      const top = card ? h * 0.3 : h * 0.3;
      const bottom = card ? h * 0.78 : h * 0.72;
      [...text].forEach((c, i) =>
        label(g, c, left(text.length) + (i + 0.5) * pitch, top, { size, color: DIM }),
      );
      if (!answer) {
        [...text].forEach((c, i) => {
          if (c === ' ') return;
          g.globalAlpha = 0.45 + 0.35 * Math.sin(t * 2 + i * 0.6);
          label(g, '-', left(text.length) + (i + 0.5) * pitch, bottom, { size, color: DIM });
          g.globalAlpha = 1;
        });
        return;
      }
      const from = sources(text, answer);
      [...answer].forEach((c, i) => {
        if (c === ' ') return;
        const u = still ? 1 : ease(clamp(cycle - i * 0.05));
        const x0 = left(text.length) + (from[i] + 0.5) * pitch;
        const x = mix(x0, left(answer.length) + (i + 0.5) * pitch, u);
        const lift = Math.sin(u * Math.PI) * size * 0.5;
        label(g, c, x, mix(top, bottom, u) - lift, { size, color: u < 1 ? accent : INK });
      });
    },
  };
};
