import { DIM, FONT, INK, LINE, clamp, label, path, still } from './kit/draw.js';
import { seeded } from './kit/seeded.js';

export const about = {
  label: 'A page of a paper with a generated title, bars for text, and a small figure',
  caption:
    "The title comes from a subset of the project's title rules, with the system name made up of syllables. The page itself is a drawing, not typeset text.",
  controls: [{ id: 'another', type: 'button', label: 'Another' }],
};

/* Title rules from the project's grammar. N* before an expansion is its weight. */
// prettier-ignore
const RULES = {
  TITLE_X: ['TITLE_PREFIX ACT', 'TITLE_PREP the ACT', 'a ACT TITLE_POSTFIX',
    'THING TITLE_NOT considered harmful', 'deconstructing THING TITLE_POSTFIX',
    'decoupling THING from THING in THING', 'TITLE_PREFIX a methodology for the ACT', 'a case for THING',
    'VERBING THING using BUZZWORD_ADJ BUZZWORD_NOUN', 'VERBING THING and THING TITLE_POSTFIX',
    'TITLE_PREFIX BUZZWORD_ADJ_MULTI BUZZWORD_NOUN', 'TITLE_COMPARE THING and THING TITLE_POSTFIX',
    'the TITLE_IMPACT BUZZWORD_ADJ BUZZWORD_NOUN on FIELD', 'BUZZWORD_ADJ_MULTI BUZZWORD_NOUN for THING'],
  TITLE_PREFIX: ['SYSNAME:', ''],
  TITLE_POSTFIX: ['using SYSNAME', 'with SYSNAME', '2*'],
  TITLE_NOT: ['no longer', '3*'],
  TITLE_PREP: ['on', 'towards'],
  TITLE_COMPARE: ['comparing', 'contrasting', 'the relationship between', 'VERBING'],
  TITLE_IMPACT: ['impact of', 'effect of', 'influence of'],
  ACT: ['50*ACT_A THING', 'ACT_A THING that EFFECT'],
  ACT_A: ['understanding of', 'ADJ unification of THING and', '15*VERBION of'],
  EFFECT: ['made VERBING and possibly VERBING THING a reality', 'would allow for further study into THING',
    'paved the way for the ACT_A THING', 'would make VERBING THING a real possibility'],
  THING: ['THING_P', 'THING_S'],
  THING_P: ['DHTs', 'robots', 'agents', 'Markov models', 'SMPs', 'kernels', 'suffix trees', 'spreadsheets',
    'operating systems', 'systems', 'interrupts', 'Web services',
    'massive multiplayer online role-playing games', 'Byzantine fault tolerance', 'sensor networks',
    'online algorithms', 'object-oriented languages', 'information retrieval systems', 'web browsers',
    'thin clients', 'B-trees', 'hierarchical databases'],
  THING_S: ['courseware', 'e-commerce', 'IPv4', 'IPv6', 'IPv7', 'the memory bus',
    'the location-identity split', 'extreme programming', 'Scheme', 'DNS', '802.11b', 'architecture',
    'the Turing machine', 'the Internet', 'consistent hashing', 'the transistor', 'the UNIVAC computer',
    'Boolean logic', 'voice-over-IP', 'the World Wide Web', 'Moore\'s Law', 'e-business'],
  BUZZWORD_ADJ: ['peer-to-peer', 'game-theoretic', 'knowledge-based', 'relational', 'compact',
    'ubiquitous', 'linear-time', 'embedded', 'constant-time', 'client-server', 'efficient', 'reliable',
    'replicated', 'low-energy', 'omniscient', 'wireless', 'modular', 'autonomous', 'introspective',
    'distributed', 'flexible', 'extensible', 'amphibious', 'metamorphic', 'ambimorphic', 'permutable'],
  BUZZWORD_ADJ_MULTI: ['5*BUZZWORD_ADJ', '10*BUZZWORD_ADJ, BUZZWORD_ADJ',
    'BUZZWORD_ADJ, BUZZWORD_ADJ, BUZZWORD_ADJ'],
  BUZZWORD_NOUN: ['technology', 'communication', 'algorithms', 'theory', 'methodologies', 'information',
    'models', 'archetypes', 'configurations', 'modalities', 'symmetries', 'epistemologies'],
  VERBING: ['harnessing', 'enabling', 'exploring', 'controlling', 'developing', 'refining', 'architecting',
    'investigating', 'improving', 'analyzing', 'constructing', 'simulating'],
  VERBION: ['exploration', 'development', 'refinement', 'investigation', 'analysis', 'improvement',
    'emulation', 'simulation', 'construction', 'evaluation'],
  ADJ: ['important', 'significant', 'key', 'unfortunate', 'robust', 'typical', 'unproven', 'confusing',
    'extensive', 'appropriate', 'confirmed', 'theoretical', 'technical', 'structured'],
  FIELD: ['hardware and architecture', 'networking', 'operating systems', 'programming languages',
    'theory', 'algorithms', 'complexity theory', 'artificial intelligence', 'machine learning', 'robotics',
    'electrical engineering', 'e-voting technology', 'cryptography', 'cryptoanalysis', 'cyberinformatics',
    'steganography', 'software engineering'],
};

const SMALL = new Set([
  'a',
  'an',
  'the',
  'of',
  'on',
  'in',
  'for',
  'and',
  'to',
  'with',
  'from',
  'that',
  'using',
]);
const SYLLABLES = [
  'ba',
  'ke',
  'lo',
  'mi',
  'na',
  'po',
  'ri',
  'su',
  'ta',
  'vo',
  'zi',
  'dre',
  'fla',
  'gri',
  'pho',
  'tra',
];

function title(rng) {
  const name = Array.from({ length: 2 + rng.int(2) }, () => rng.pick(SYLLABLES)).join('');
  const expand = (rule) => {
    if (rule === 'SYSNAME') return name[0].toUpperCase() + name.slice(1);
    const options = RULES[rule].map((text) => {
      const [, weight = 1, body] = text.match(/^(?:(\d+)\*)?(.*)$/);
      return [body, Number(weight)];
    });
    return rng
      .weighted(options)
      .replace(/\b[A-Z][A-Z_]{2,}\b/g, (token) =>
        RULES[token] || token === 'SYSNAME' ? expand(token) : token,
      );
  };
  return expand('TITLE_X')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .map((word, i) => (i && SMALL.has(word) ? word : word[0].toUpperCase() + word.slice(1)))
    .join(' ');
}

/* One figure: axes and data in a box. */
function figure(g, data, x, y, w, h, color, reveal) {
  path(
    g,
    [
      [x, y],
      [x, y + h],
      [x + w, y + h],
    ],
    DIM,
    1.2,
  );
  const { kind, ys } = data;
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = 2;
  const pts = ys.map((v, i) => [x + 6 + (i * (w - 12)) / 8, y + h - 6 - v * (h - 12)]);
  g.beginPath();
  if (kind === 0) {
    pts
      .slice(0, Math.max(2, Math.round(reveal * 9)))
      .forEach(([px, py], i) => g[i ? 'lineTo' : 'moveTo'](px, py));
    g.stroke();
  } else if (kind === 1) {
    pts.forEach(([px, py], i) => i < reveal * 9 && g.rect(px - 3, py, 6, y + h - py));
    g.fill();
  } else {
    pts.forEach(([px, py], i) => {
      if (i >= reveal * 9) return;
      g.moveTo(px + 3, py);
      g.arc(px, py, 3, 0, 6.3);
    });
    g.stroke();
  }
}

export default ({ card }) => {
  let count = 0;
  let since = null;
  let made = null;
  const make = (index) => {
    const rng = seeded(index * 2654435761 + 99);
    return {
      title: title(rng),
      figure: (() => {
        const r = seeded(index * 40503 + 7);
        return { kind: r.int(3), ys: Array.from({ length: 9 }, () => 0.15 + 0.7 * r()) };
      })(),
      bars: Array.from({ length: 60 }, () => 0.55 + rng() * 0.45),
    };
  };
  return {
    set() {
      count += 1;
      since = null;
      made = null;
    },
    read() {
      made ??= make(count);
      return made.title;
    },
    draw(g, w, h, t, accent) {
      since ??= t;
      const index = card ? Math.floor(t / 3.2) : count;
      if (!made || card) made = make(index);
      const reveal = still ? 1 : clamp((t - since) / 1.4);
      const pageH = h - (card ? 14 : 16);
      const pageW = Math.min(w - 16, pageH * 0.74);
      const x = (w - pageW) / 2;
      const y = (h - pageH) / 2;
      const pad = pageW * 0.09;
      g.strokeStyle = LINE;
      g.lineWidth = 1;
      g.strokeRect(x - 5, y + 5, pageW, pageH);
      g.strokeRect(x, y, pageW, pageH);
      const bar = (bx, by, bw, color = DIM, width = card ? 1.5 : 2) =>
        path(
          g,
          [
            [bx, by],
            [bx + bw, by],
          ],
          color,
          width,
        );
      const inner = pageW - 2 * pad;
      let at = y + pad + (card ? 4 : 10);
      if (card) {
        [0.8, 0.55].forEach((f, i) => bar(x + (pageW - inner * f) / 2, at + i * 8, inner * f, INK, 3));
        at += 26;
        bar(x + pageW * 0.3, at, pageW * 0.4);
        at += 14;
      } else {
        const size = clamp(pageW / 17, 14, 21);
        g.font = `700 ${size}px ${FONT}`;
        const lines = [];
        let line = '';
        for (const word of made.title.split(' ')) {
          if (line && g.measureText(`${line} ${word}`).width > inner) (lines.push(line), (line = word));
          else line = line ? `${line} ${word}` : word;
        }
        lines.push(line);
        lines.forEach((text, i) =>
          label(g, text, x + pageW / 2, at + size + i * size * 1.3, { size, weight: 700 }),
        );
        at += size * 1.3 * lines.length + 8;
        bar(x + pageW * 0.3, at, pageW * 0.4);
        bar(x + pageW * 0.38, at + 12, pageW * 0.24);
        at += 34;
      }
      const row = card ? 7 : 11;
      const rows = Math.floor((y + pageH - pad - at) / row);
      const figureTop = Math.floor(rows * 0.38);
      const figureRows = Math.floor(rows * 0.3);
      for (let i = 0; i < rows; i++) {
        if (i / rows > reveal) break;
        const over = i >= figureTop && i < figureTop + figureRows;
        if (over) continue;
        const cols = i < 3 ? [inner] : [inner * 0.47, inner * 0.47];
        cols.forEach((cw, c) =>
          bar(
            x + pad + c * (inner - cw),
            at + i * row,
            cw * made.bars[(i * 2 + c) % 60],
            i < 3 ? INK : DIM,
            card ? 1.5 : 2,
          ),
        );
      }
      figure(
        g,
        made.figure,
        x + pad + inner * 0.1,
        at + figureTop * row,
        inner * 0.8,
        figureRows * row - 4,
        accent,
        reveal,
      );
    },
  };
};
