import { DIM, FONT, INK, clamp, dot, ease, label } from './kit/draw.js';

export const about = {
  label: 'A haiku in three lines with a dot under every syllable',
  caption:
    'Each line is written from a small grammar and a word list, and its words must add up to 5, 7 and 5 syllables. A dot marks each syllable, and the lit one steps along the line.',
  height: 330,
  controls: [
    { id: 'again', type: 'button', label: 'Write another' },
    { id: 'season', type: 'choice', label: 'Words', options: ['winter', 'spring', 'ocean'], value: 'winter' },
  ],
};

const THEMES = {
  winter: {
    noun: {
      1: 'snow ice frost moon star pine stone cave owl wind night sky breath mist ridge peak hearth',
      2: 'silence darkness winter midnight shadow mountain ember crystal stillness starlight cedar',
      3: 'solitude evergreen silhouette',
    },
    verb: {
      1: 'fall freeze drift sleep rest glow fade melt sink hide wait shine creep seep hold close watch',
      2: 'fading falling freezing drifting resting melting glowing sinking sleeping vanish whisper',
      3: 'vanishing darkening whispering',
    },
    adjective: {
      1: 'cold white still bare pale dark deep lone stark dim harsh crisp clear gray black bleak faint',
      2: 'frozen silent snowy icy bitter somber',
    },
    adverb: { 1: 'still slow soft far down', 2: 'gently softly slowly', 3: 'silently' },
    preposition: { 1: 'through in on', 2: 'beneath upon under above beyond' },
  },
  spring: {
    noun: {
      1: 'bloom bird dew bud rain sun breeze seed nest creek dawn song leaf vine wren lark stream',
      2: 'morning meadow garden blossom sparrow river petal flower robin seedling sunrise daybreak dewdrop songbird',
      3: 'butterfly harmony melody nightingale',
    },
    verb: {
      1: 'grow sing rise flow drift wake sprout soar hum call hatch sow',
      2: 'blooming singing rising flowing growing soaring sprouting waking unfold unfurl emerge return whisper thawing',
      3: 'opening blossoming awakening flowering',
    },
    adjective: {
      1: 'green new warm soft bright fresh young lush mild sweet',
      2: 'gentle tender golden vivid eager early leafy fertile',
    },
    adverb: { 1: 'near high forth', 2: 'gently softly slowly warmly freely lightly' },
    preposition: { 1: 'in on through from', 2: 'upon above along beside amid' },
  },
  ocean: {
    noun: {
      1: 'wave sea shore tide salt shell sand fin sail bay pearl cliff cove storm',
      2: 'ocean coral harbor island water current vessel river delta',
      3: 'horizon mystery',
    },
    verb: {
      1: 'flow rise fall rush pour wash drift swim roll break sweep',
      2: 'flowing rising falling rolling drifting rushing sweeping swirling emerge return descend erode',
      3: 'returning emerging',
    },
    adjective: {
      1: 'deep blue cold vast wide dark calm rough bold pale gray',
      2: 'coastal endless distant boundless misty foggy ancient hollow azure',
    },
    adverb: { 1: 'far slow out forth', 2: 'gently softly slowly onward away' },
    preposition: { 1: 'on in through', 2: 'beneath upon across over beyond along under' },
  },
};
const DETERMINERS = { 1: 'a the this', 2: 'every' };

const GRAMMAR = {
  line1: [['scene'], ['noun', 'preposition', 'noun']],
  line2: [
    ['scene', 'phrase'],
    ['adverb', 'scene', 'verb'],
    ['noun', 'verb', 'preposition', 'scene'],
    ['scene', 'verb', 'adverb'],
  ],
  line3: [['scene'], ['noun', 'verb', 'adverb'], ['close'], ['adverb', 'scene']],
  scene: [
    ['adjective', 'noun'],
    ['determiner', 'adjective', 'noun'],
    ['determiner', 'noun'],
  ],
  phrase: [['verb', 'adverb'], ['verb']],
  close: [
    ['verb', 'preposition', 'noun'],
    ['determiner', 'noun', 'verb'],
    ['adjective', 'noun', 'verb'],
  ],
};
const TERMINALS = ['noun', 'verb', 'adjective', 'adverb', 'preposition', 'determiner'];
const SHAPE = [5, 7, 5];

const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};

const expand = (symbol, random) => {
  if (TERMINALS.includes(symbol)) return [symbol];
  const rules = GRAMMAR[symbol];
  return rules[Math.floor(random() * rules.length)].flatMap((s) => expand(s, random));
};

const bank = (theme, pos) =>
  Object.entries(pos === 'determiner' ? DETERMINERS : THEMES[theme][pos]).flatMap(([syllables, list]) =>
    list.split(' ').map((word) => ({ word, syllables: Number(syllables) })),
  );

const stemClash = (word, used) =>
  used.some((u) => {
    const [short, long] = word.length <= u.length ? [word, u] : [u, word];
    return short.length >= 3 && long.startsWith(short);
  });

/* Fills a sequence of parts of speech with words whose syllables add up to the line's count, or returns null. */
const fill = (parts, target, theme, used, random) => {
  for (let attempt = 0; attempt < 150; attempt++) {
    const chosen = [];
    let left = target;
    for (let i = 0; i < parts.length; i++) {
      const after = parts.length - i - 1;
      const pool = bank(theme, parts[i]).filter(
        ({ word, syllables }) =>
          syllables <= left - after &&
          syllables >= left - after * 4 &&
          (parts[i] === 'preposition' ||
            (!stemClash(word, [...used, ...chosen.map((c) => c.word)]) &&
              !chosen.some((c) => c.word === word) &&
              !used.includes(word))),
      );
      if (!pool.length) break;
      const pick = pool[Math.floor(random() * pool.length)];
      chosen.push(pick);
      left -= pick.syllables;
    }
    if (chosen.length === parts.length && left === 0) return chosen;
  }
  return null;
};

const write = (theme, random) => {
  const used = [];
  return SHAPE.map((target, n) => {
    for (;;) {
      const line = fill(expand(`line${n + 1}`, random), target, theme, used, random);
      if (line) {
        line.forEach((c, i) => {
          if (c.word === 'a' && /^[aeiou]/.test(line[i + 1]?.word ?? '')) c.word = 'an';
        });
        used.push(...line.map((c) => c.word));
        return line;
      }
    }
  });
};

export default ({ card }) => {
  let theme = 'winter';
  let poem = null;
  let since = null;
  let count = 0;
  const compose = (fresh) => {
    count++;
    poem = write(theme, fresh ? Math.random : seeded(count * 977 + 13));
    since = null;
  };
  return {
    set(id, value) {
      if (id === 'season') theme = value;
      compose(id === 'again' || (id === 'season' && poem));
    },
    read() {
      return poem
        ? `${poem.map((line) => line.reduce((n, c) => n + c.syllables, 0)).join(', ')} syllables, from the ${theme} words`
        : '';
    },
    draw(g, w, h, t, accent) {
      if (!poem) compose(false);
      since ??= t;
      g.font = `500 100px ${FONT}`;
      const spans = poem.map((line) =>
        line.map((c) =>
          card ? c.syllables * 0.34 : Math.max(g.measureText(c.word).width / 100, c.syllables * 0.34),
        ),
      );
      const across = (line) => line.reduce((n, c) => n + c, 0) + 0.5 * (line.length - 1);
      const size = clamp((w * 0.92) / Math.max(...spans.map(across)), 16, card ? 28 : 54);
      const pitch = card ? h / 4 : Math.min(size * 2.3, h / 3.4);
      const beat = Math.floor(t * 3) % 20;
      const step = size * 0.34;
      let done = 0;
      poem.forEach((line, n) => {
        const y = h / 2 + (n - 1) * pitch;
        const gap = size * 0.5;
        const spread = spans[n].map((span) => span * size);
        let x = (w - (spread.reduce((a, b) => a + b, 0) + gap * (line.length - 1))) / 2;
        line.forEach((c, i) => {
          g.globalAlpha = ease(clamp((t - since) * 2.2 - n * 0.9 - i * 0.25));
          const mid = x + spread[i] / 2;
          if (!card) label(g, c.word, mid, y, { size });
          for (let s = 0; s < c.syllables; s++) {
            const lit = done++ === beat;
            const at = mid + (s - (c.syllables - 1) / 2) * step;
            dot(
              g,
              at,
              y + (card ? 0 : size * 0.6),
              card ? 3 : Math.max(3, size * 0.1),
              lit ? accent : card ? INK : DIM,
            );
          }
          x += spread[i] + gap;
        });
        g.globalAlpha = 1;
      });
    },
  };
};
