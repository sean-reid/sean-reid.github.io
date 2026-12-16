import { DIM, INK, LINE, clamp, dot, ease, still } from './kit/draw.js';
import { seeded } from './kit/seeded.js';

export const about = {
  label: 'A web address winding back and forth across the canvas as it grows longer',
  caption:
    'The destination is written into the address as hex, with a version byte and a checksum, in the bright stretch at the start. Random hex fills the rest of the length.',
  controls: [
    { id: 'length', type: 'range', label: 'Length, characters', min: 60, max: 2000, step: 10, value: 1200 },
    { id: 'to', type: 'text', label: 'Destination', value: 'https://example.com/menu', maxlength: 48 },
  ],
};

const ORIGIN = 'https://urls.dwainosaur.com';
const MOST = 2000;
const CHUNKS = [8, 12, 16, 16, 24, 32, 32, 40, 64];

const crcTable = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
const crc32 = (bytes) => {
  let crc = 0xffffffff;
  for (const b of bytes) crc = crcTable[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};

/* The hex carrier: a version byte, the destination, then a big-endian crc32 of both. */
function encode(url) {
  const body = [1, ...new TextEncoder().encode(url)];
  const sum = crc32(body);
  return [...body, sum >>> 24, (sum >>> 16) & 255, (sum >>> 8) & 255, sum & 255]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/* Segment lengths: the data cut into chunks, then filler chunks from a fixed sequence. */
function segments(dataLength, total) {
  const rng = seeded(7);
  const sizes = [];
  let used = 0;
  while (used < dataLength)
    (sizes.push(Math.min(rng.pick(CHUNKS), dataLength - used)), (used += sizes.at(-1)));
  while (used < total) (sizes.push(Math.min(rng.pick(CHUNKS), total - used)), (used += sizes.at(-1)));
  return sizes;
}

export default ({ card }) => {
  let target = 1200;
  let destination = 'https://example.com/menu';
  let shown = null;
  let last = 0;
  const hex = () => encode(destination).length;
  const floor = () => ORIGIN.length + 1 + hex() + 1;
  const length = () => Math.max(target, floor());
  return {
    set(id, value) {
      if (id === 'length') target = value;
      else destination = value.trim() || 'https://example.com';
    },
    read() {
      const n = length();
      const text = `${n.toLocaleString('en-US')} characters, and it still opens ${destination}`;
      return target < floor() ? `${text}. That is the shortest it can be.` : text;
    },
    draw(g, w, h, t, accent) {
      const goal = card ? 60 + (MOST - 60) * ease(0.5 - 0.5 * Math.cos(t * 0.45)) : length();
      shown = still || shown === null ? goal : shown + (goal - shown) * clamp((t - last) * 5);
      last = t;
      const n = shown;
      const pad = card ? 12 : 16;
      const gap = card ? 9 : 15;
      const rows = Math.floor((h - 2 * pad) / gap);
      const row = w - 2 * pad - gap;
      const turn = (Math.PI * gap) / 2;
      const perChar = (rows * (row + turn) * 0.96) / MOST;
      const point = (s) => {
        const k = Math.floor(s / (row + turn));
        const r = s - k * (row + turn);
        const y = pad + gap / 2 + k * gap;
        const forward = k % 2 === 0;
        if (r < row) return [forward ? pad + gap / 2 + r : pad + gap / 2 + row - r, y];
        const a = (r - row) / (gap / 2);
        const cx = pad + gap / 2 + (forward ? row : 0);
        return [cx + (forward ? 1 : -1) * (gap / 2) * Math.sin(a), y + (gap / 2) * (1 - Math.cos(a))];
      };
      const dataEnd = Math.min(hex() + ORIGIN.length + 1, n) * perChar;
      const end = n * perChar;
      const trace = (from, to, color, width) => {
        g.strokeStyle = color;
        g.lineWidth = width;
        g.beginPath();
        for (let s = from; s < to; s += 3) g[s === from ? 'moveTo' : 'lineTo'](...point(s));
        g.lineTo(...point(to));
        g.stroke();
      };
      trace(0, end, card ? LINE : DIM, card ? 1.2 : 1.4);
      trace(0, dataEnd, accent, card ? 2 : 2.6);
      if (!card) {
        const sizes = segments(hex(), Math.round(n) - ORIGIN.length - 1);
        let at = ORIGIN.length;
        for (const size of sizes.slice(0, 400)) {
          at += size + 1;
          const s = at * perChar;
          if (s >= end) break;
          const [x, y] = point(s);
          g.strokeStyle = s <= dataEnd ? accent : DIM;
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(x, y - 3);
          g.lineTo(x, y + 3);
          g.stroke();
        }
      }
      dot(g, ...point(Math.max(0.02, (t * 0.2) % 1) * end), card ? 2.5 : 4, INK);
    },
  };
};
