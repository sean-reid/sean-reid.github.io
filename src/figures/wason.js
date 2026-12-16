import { DIM, INK, LINE, clamp, label, mix, still, wrapped } from './kit/draw.js';

export const about = {
  label: 'Four cards, a rule, and the cards you choose to turn over',
  caption:
    'Each card has a letter on one side and a number on the other. Pick the cards you must turn to check the rule, then turn them. A card is worth turning only if something behind it could break the rule.',
  controls: [
    { id: 'next', type: 'button', label: 'Next card' },
    { id: 'pick', type: 'button', label: 'Pick' },
    { id: 'turn', type: 'button', label: 'Turn' },
    { id: 'rule', type: 'button', label: 'Another rule' },
  ],
};

const LETTERS = ['A', 'E', 'K', 'T'];
const NUMBERS = [2, 3, 4, 7];
const isVowel = (c) => 'AEIOU'.includes(c);
const RULES = [
  {
    text: 'If a card has a vowel on one side, it has an even number on the other.',
    holds: (l, n) => !isVowel(l) || n % 2 === 0,
  },
  {
    text: 'If a card has an even number on one side, it has a vowel on the other.',
    holds: (l, n) => n % 2 !== 0 || isVowel(l),
  },
];
const FACES = [
  { shown: 'E', hidden: 4 },
  { shown: 'K', hidden: 4 },
  { shown: 4, hidden: 'E' },
  { shown: 7, hidden: 'A' },
];

const pair = (face, other) => (typeof face === 'string' ? [face, other] : [other, face]);
/* What could sit behind a card that would break the rule, or null when nothing could. */
const breaker = (rule, shown) => {
  const options = typeof shown === 'string' ? NUMBERS : LETTERS;
  return options.find((other) => !rule.holds(...pair(shown, other))) ?? null;
};

export default ({ card }) => {
  let rule = 0;
  let cursor = 0;
  let picked = new Set();
  let turned = new Set();
  let flip = [0, 0, 0, 0];
  let last = null;
  const toggle = (i) => {
    cursor = i;
    if (turned.size) return;
    picked.has(i) ? picked.delete(i) : picked.add(i);
  };
  const turn = () => {
    turned = new Set(picked);
  };
  const informative = () =>
    FACES.map((f, i) => (breaker(RULES[rule], f.shown) === null ? -1 : i)).filter((i) => i >= 0);
  return {
    set(id) {
      if (id === 'next') cursor = (cursor + 1) % 4;
      if (id === 'pick') toggle(cursor);
      if (id === 'turn') turn();
      if (id === 'rule') {
        rule = (rule + 1) % RULES.length;
        picked = new Set();
        turned = new Set();
      }
    },
    read() {
      const need = informative();
      const names = (list) => list.map((i) => FACES[i].shown).join(' and ');
      if (turned.size) {
        const broke = [...turned].find((i) => !RULES[rule].holds(...pair(FACES[i].shown, FACES[i].hidden)));
        if (broke !== undefined) return `${FACES[broke].hidden} behind ${FACES[broke].shown} breaks the rule`;
        return need.every((i) => turned.has(i))
          ? 'Nothing breaks the rule, and you turned every card that could'
          : `Nothing broke, but ${FACES[need.find((i) => !turned.has(i))].shown} was left unturned`;
      }
      if (!picked.size) return `Pick the cards that could break the rule`;
      const chosen = [...picked].sort();
      const useless = chosen.find((i) => !need.includes(i));
      if (useless !== undefined)
        return `${FACES[useless].shown} cannot break the rule, whatever is behind it`;
      const missing = need.find((i) => !picked.has(i));
      if (missing !== undefined) {
        const other = breaker(RULES[rule], FACES[missing].shown);
        return `${FACES[missing].shown} could hide ${other}, which breaks the rule`;
      }
      return `${names(chosen)} is exactly the set worth turning`;
    },
    draw(g, w, h, t, accent) {
      const dt = still || last === null ? 1 : clamp(t - last, 0, 0.05) * 7;
      last = t;
      const gap = Math.min(18, w * 0.03);
      const cw = Math.min(150, (w - gap * 5) / 4);
      const ch = cw * 1.45;
      if (!card) {
        const size = Math.min(24, w / 18);
        wrapped(g, RULES[rule].text, w / 2, h * 0.14, Math.min(w - 20, 620), { size, align: 'center' });
      }
      const x0 = (w - (cw * 4 + gap * 3)) / 2;
      const y0 = card ? (h - ch) / 2 : Math.max(h * 0.3, (h * 1.2 - ch) / 2);
      FACES.forEach((face, i) => {
        flip[i] = mix(flip[i], turned.has(i) ? 1 : 0, Math.min(1, dt));
        const back = flip[i] > 0.5;
        const squeeze = Math.abs(Math.cos(flip[i] * Math.PI));
        const cx = x0 + i * (cw + gap) + cw / 2;
        const on = picked.has(i);
        const broke = back && !RULES[rule].holds(...pair(face.shown, face.hidden));
        const wide = (cw / 2) * squeeze;
        g.beginPath();
        g.roundRect(cx - wide, y0, wide * 2, ch, 10);
        g.fillStyle = broke ? accent : back ? '#1a1e1b' : '#0b0d0c';
        g.fill();
        g.strokeStyle = on || broke ? accent : LINE;
        g.lineWidth = on ? 3 : 1.6;
        g.stroke();
        g.save();
        g.translate(cx, 0);
        g.scale(squeeze, 1);
        label(g, String(back ? face.hidden : face.shown), 0, y0 + ch * 0.62, {
          size: cw * 0.52,
          color: broke ? '#0b0d0c' : back ? DIM : INK,
        });
        g.restore();
        if (!card && i === cursor) {
          g.fillStyle = DIM;
          g.fillRect(cx - 12, y0 + ch + 12, 24, 3);
        }
      });
    },
    point(kind, x, y, w) {
      if (kind !== 'down') return;
      const gap = Math.min(18, w * 0.03);
      const cw = Math.min(150, (w - gap * 5) / 4);
      const x0 = (w - (cw * 4 + gap * 3)) / 2;
      const i = Math.floor((x - x0 + gap / 2) / (cw + gap));
      if (i >= 0 && i < 4) toggle(i);
    },
  };
};
