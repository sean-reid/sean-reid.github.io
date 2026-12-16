import { DIM, clamp, ease, label, mix } from './kit/draw.js';

export const about = {
  label: 'Two words trading their opening consonants',
  caption:
    'The opening consonants of two words trade places. A word that opens on a vowel has nothing to trade.',
  height: 260,
  controls: [{ id: 'words', type: 'text', label: 'Two words', value: 'ham sandwich', maxlength: 24 }],
};

const split = (word) => {
  const at = word.match(/^(qu|[^aeiou])*/i)[0].length;
  return [word.slice(0, at), word.slice(at)];
};

export default ({ card }) => {
  let words = ['ham', 'sandwich'];
  let since = null;
  return {
    set(id, value) {
      words = value.trim().split(/\s+/).slice(0, 2);
      since = null;
    },
    read() {
      if (words.length < 2) return 'Type two words';
      const [[a, b], [c, d]] = words.map(split);
      return a && c ? `${words.join(' ')} becomes ${c}${b} ${a}${d}` : `${words.join(' ')} stays as it is`;
    },
    draw(g, w, h, t, accent) {
      since ??= t;
      const size = Math.min(card ? 30 : 68, w / 9);
      if (words.length < 2) return label(g, words[0] ?? '', w / 2, h / 2, { size });
      const [[a, b], [c, d]] = words.map(split);
      const trades = a && c;
      const u = trades ? ease(clamp(1.6 * Math.sin((t - since) * 0.9 - 1.2) + 0.5)) : 0;
      g.font = `500 ${size}px 'Schibsted Grotesk Variable', system-ui, sans-serif`;
      const W = (s) => g.measureText(s).width;
      const gap = size * 0.5;
      const first = mix(W(a), W(c), u);
      const second = mix(W(c), W(a), u);
      const x = (w - (first + W(b) + gap + second + W(d))) / 2;
      const x2 = x + first + W(b) + gap;
      const y = h / 2 + size * 0.3;
      const lift = Math.sin(u * Math.PI) * size * 0.95;
      const left = { size, align: 'left' };
      label(g, b, x + first, y, { ...left, color: card ? DIM : undefined });
      label(g, d, x2 + second, y, { ...left, color: card ? DIM : undefined });
      label(g, a, mix(x, x2, u), y - lift, { ...left, color: accent });
      label(g, c, mix(x2, x, u), y + lift, { ...left, color: accent });
    },
  };
};
