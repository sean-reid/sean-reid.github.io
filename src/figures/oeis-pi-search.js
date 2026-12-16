import { DIM, FONT, INK, LINE, clamp, dot, label, still } from './kit/draw.js';

const DIGITS = 5000;
const MAX_LENGTH = 8;

export const about = {
  label:
    'The first five thousand digits of pi as a field of dots, with a scan line stopping where the typed digits first appear',
  caption:
    'The dots are the first 5,000 digits after the decimal point, in reading order. A string of k digits usually needs about 10 to the power k digits of pi before it shows up.',
  controls: [{ id: 'digits', type: 'text', label: 'Digits to find', value: '1776', maxlength: MAX_LENGTH }],
};

/* Digits of pi after the point, from Machin's formula in big integers. */
function piDigits(count) {
  const scale = 10n ** BigInt(count + 10);
  const arctanInverse = (x) => {
    const square = BigInt(x * x);
    let term = scale / BigInt(x);
    let sum = term;
    for (let k = 1n, sign = -1n; term > 0n; k += 2n, sign = -sign) {
      term /= square;
      sum += (sign * term) / (k + 2n);
    }
    return sum;
  };
  return (4n * (4n * arctanInverse(5) - arctanInverse(239))).toString().slice(1, count + 1);
}

let cached;
const pi = () => (cached ??= piDigits(DIGITS));

/* Zero-based starts of every occurrence of the digits, overlapping ones included. */
function occurrences(digits) {
  const found = [];
  for (let at = pi().indexOf(digits); at >= 0; at = pi().indexOf(digits, at + 1)) found.push(at);
  return found;
}

export default ({ card }) => {
  let query = '1776';
  let since = null;
  const sampleCard = ['9999', '7777', '1776', '2026'];
  return {
    set(id, value) {
      query = value.replace(/\D/g, '').slice(0, MAX_LENGTH);
      since = null;
    },
    read() {
      if (!query) return 'Type some digits';
      const found = occurrences(query);
      if (!found.length)
        return `${query} does not appear in the first ${DIGITS.toLocaleString('en-US')} digits of pi`;
      const more = found.length > 1 ? `, ${found.length} times in all` : '';
      return `${query} first appears at digit ${(found[0] + 1).toLocaleString('en-US')}${more}`;
    },
    draw(g, w, h, t, accent) {
      since ??= t;
      const text = card ? sampleCard[Math.floor(t / 5) % sampleCard.length] : query;
      const found = text ? occurrences(text) : [];
      const top = card ? 0.08 * h : 14;
      const field = h - top - (card ? 0.08 * h : 78);
      const pitch = Math.sqrt(((w - 16) * field) / DIGITS);
      const cols = Math.floor((w - 16) / pitch);
      const place = (i) => [
        8 + (i % cols) * pitch + pitch / 2,
        top + Math.floor(i / cols) * pitch + pitch / 2,
      ];
      const clock = card ? t % 5 : still ? 1e3 : t - since;
      const reach = found.length ? Math.min(found[0] + 1, (clock * 2600) | 0) : (clock * 2600) | 0;
      for (let i = 0; i < DIGITS; i++) {
        const [x, y] = place(i);
        const inFirst = found.length && i >= found[0] && i < found[0] + text.length;
        const inLater = found.some((f) => i >= f && i < f + text.length);
        const radius = pitch * (0.1 + 0.32 * (Number(pi()[i]) / 9));
        if (inFirst && reach > found[0]) dot(g, x, y, Math.max(radius * 1.5, pitch * 0.45), accent);
        else if (inLater && reach > i) dot(g, x, y, Math.max(radius * 1.3, pitch * 0.4), INK);
        else dot(g, x, y, radius, i < reach ? DIM : LINE);
      }
      const scan = Math.min(reach, DIGITS - 1);
      if (reach < DIGITS && (!found.length || reach <= found[0])) {
        const [, y] = place(scan);
        g.strokeStyle = INK;
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(8, y);
        g.lineTo(w - 8, y);
        g.stroke();
      }
      if (card || !text) return;
      const strip = found.length ? pi().slice(Math.max(0, found[0] - 6), found[0] + text.length + 6) : '';
      if (!strip) return label(g, 'Not within these digits', w / 2, h - 32, { size: 18, color: DIM });
      const before = pi().slice(Math.max(0, found[0] - 6), found[0]);
      g.font = `500 22px ${FONT}`;
      const total = g.measureText(strip).width;
      const x = clamp((w - total) / 2, 4, w);
      const widthOf = (s) => g.measureText(s).width;
      label(g, before, x, h - 32, { size: 22, color: DIM, align: 'left' });
      label(g, text, x + widthOf(before), h - 32, { size: 22, color: accent, align: 'left' });
      label(g, strip.slice(before.length + text.length), x + widthOf(before + text), h - 32, {
        size: 22,
        color: DIM,
        align: 'left',
      });
    },
  };
};
