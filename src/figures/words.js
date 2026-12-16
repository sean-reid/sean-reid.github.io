import { TAU, INK, DIM, FONT, still, rnd, many, ease, label, dot, path } from './kit/draw.js';

/* From Webster's Revised Unabridged Dictionary (1913): part of a definition, and the word in it to follow. */
const WEBSTER = {
  hill: ['an eminence less than a mountain', 'mountain'],
  mountain: ['an eminence higher than a hill', 'hill'],
  big: ['of great size', 'great'],
  great: ['Large in space', 'large'],
  large: ['big; great; capacious; extensive', 'big'],
  period: ['A portion of time as limited and determined by some recurring phenomenon', 'portion'],
  portion: ['a part from a whole', 'part'],
  part: ['One of the portions, equal or unequal, into which anything is divided', 'portion'],
  dictionary: ['a lexicon; a vocabulary; a wordbook', 'vocabulary'],
  vocabulary: ['a dictionary or lexicon', 'dictionary'],
  duration: ['continuance in time', 'continuance'],
  continuance: [
    'permanence, as of condition, habits, abode, etc.; perseverance; constancy; duration; stay',
    'duration',
  ],
};

export const about = {
  label: 'Words joined by arrows, each to a word used in its definition',
  caption:
    "The definitions are excerpts from Webster's 1913 dictionary. Each has many more words to follow, and the figure takes one that leads back.",
  height: 440,
  controls: [
    { id: 'follow', type: 'button', label: 'Follow' },
    {
      id: 'start',
      type: 'choice',
      label: 'Start from',
      options: ['Hill', 'Big', 'Period', 'Dictionary', 'Duration'],
      value: 'Period',
    },
  ],
};

const map = (g, w, h, t) => {
  const at = (i) => {
    const inner = i < 46;
    const r = h * (inner ? 0.17 * Math.sqrt(rnd(i)) : 0.26 + 0.2 * rnd(i + 9));
    const a = rnd(i * 3 + 1) * TAU + t * (inner ? 0.05 : 0.02);
    return [w / 2 + r * Math.cos(a) * 1.25, h / 2 + r * Math.sin(a)];
  };
  g.globalAlpha = 0.22;
  for (let i = 0; i < 150; i++) path(g, [at(i), at(Math.floor(rnd(i + 70) * 46))], INK, 0.8);
  g.globalAlpha = 1;
  for (let i = 0; i < 150; i++) dot(g, ...at(i), i < 46 ? 2 : 1.4, i < 46 ? INK : DIM);
};

export default ({ card }) => {
  let chain = ['period'];
  let back = null;
  let since = null;
  const next = () => WEBSTER[chain.at(-1)][1];
  return {
    set(id, value) {
      since = null;
      if (id === 'start') chain = [value.toLowerCase()];
      else if (back !== null) chain = [chain[0]];
      else if (chain.includes(next())) {
        back = chain.indexOf(next());
        return;
      } else chain.push(next());
      back = null;
    },
    read() {
      if (back === null) return `${chain.at(-1)}: "${WEBSTER[chain.at(-1)][0]}"`;
      const size = chain.length - back;
      return `${chain.at(-1)} leads back to ${next()}, a loop of ${size} words`;
    },
    draw(g, w, h, t, accent) {
      if (card) return map(g, w, h, t);
      since ??= t;
      const grow = still ? 1 : ease((t - since) / 0.5);
      const size = w < 500 ? 24 : 38;
      const step = Math.min(h / 4.2, 110);
      const x = (i) => w / 2 + (i % 2 ? 1 : -1) * Math.min(w * 0.2, 170);
      const y = (i) => h / 2 + (i - (chain.length - 1) / 2) * step * 1.15;
      g.font = `500 ${size}px ${FONT}`;
      const spots = chain.map((word, i) => ({ x: x(i), y: y(i), half: g.measureText(word).width / 2 }));
      const covers = (spot, [px, py]) =>
        Math.abs(px - spot.x) < spot.half + 14 &&
        py > spot.y - size * 0.8 - 12 &&
        py < spot.y + size * 0.25 + 12;
      /* Every arrow bends to the left of its direction, so a loop stays open in the middle. */
      const arrow = (from, to, u) => {
        const a = [from.x, from.y - size * 0.3];
        const b = [to.x, to.y - size * 0.3];
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        const mid = [(a[0] + b[0]) / 2 + dy * 0.45, (a[1] + b[1]) / 2 - dx * 0.45];
        const clear = many(160, (s) =>
          [0, 1].map((k) => (1 - s) ** 2 * a[k] + 2 * s * (1 - s) * mid[k] + s * s * b[k]),
        ).filter((q) => !covers(from, q) && !covers(to, q));
        const pts = clear.slice(0, Math.max(8, Math.ceil(clear.length * u)));
        path(g, pts, accent, 2);
        const [tip, before] = [pts.at(-1), pts.at(-8)];
        const turn = Math.atan2(tip[1] - before[1], tip[0] - before[0]);
        const barb = (d) => [tip[0] + 11 * Math.cos(turn + d), tip[1] + 11 * Math.sin(turn + d)];
        path(g, [barb(2.6), tip, barb(-2.6)], accent, 2);
      };
      spots
        .slice(1)
        .forEach((spot, i) => arrow(spots[i], spot, i === spots.length - 2 && back === null ? grow : 1));
      if (back !== null) arrow(spots.at(-1), spots[back], grow);
      chain.forEach((word, i) => {
        g.globalAlpha = i && i === chain.length - 1 && back === null ? grow : 1;
        label(g, word, x(i), y(i), { size, color: INK });
        g.globalAlpha = 1;
      });
    },
  };
};
