import { DIM, INK, LINE, ease, label, still } from './kit/draw.js';

const BASES = {
  2: { value: 2, top: 1, name: '2' },
  3: { value: 3, top: 2, name: '3' },
  10: { value: 10, top: 9, name: '10' },
  φ: { value: (1 + Math.sqrt(5)) / 2, top: 1, name: 'φ' },
  '√2': { value: Math.SQRT2, top: 1, name: '√2' },
};

export const about = {
  label:
    'Columns of blocks whose heights are powers of a base, stacking into one tall bar for the value of the digits',
  caption:
    'Each digit counts that many blocks of its place, and a place is worth the base to the power of its position. Slide the blocks together and the bar is the value.',
  controls: [
    { id: 'digits', type: 'text', label: 'Digits', value: '1101', maxlength: 8 },
    { id: 'base', type: 'choice', label: 'Base', options: Object.keys(BASES), value: 'φ' },
  ],
};

const format = (x) => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : x.toFixed(3));

export default ({ card }) => {
  let digits = '1101';
  let base = 'φ';
  let since = null;
  const bad = () => [...digits].find((d) => Number(d) > BASES[base].top);
  const places = () =>
    [...digits].map((d, i) => ({ digit: Number(d), weight: BASES[base].value ** (digits.length - 1 - i) }));
  const total = () => places().reduce((sum, p) => sum + p.digit * p.weight, 0);
  return {
    set(id, value) {
      if (id === 'digits') digits = value.replace(/\D/g, '');
      else base = value;
      since = null;
    },
    read() {
      if (!digits) return 'Type some digits';
      const wrong = bad();
      if (wrong) return `${wrong} is not a digit in base ${base}, which uses 0 to ${BASES[base].top}`;
      return `${digits} in base ${base} is ${format(total())}`;
    },
    draw(g, w, h, t, accent) {
      since ??= t;
      const demo = card ? ['1101', '2021', '1011'][Math.floor(t / 6) % 3] : null;
      const used = card ? demo : digits;
      const baseValue = BASES[card ? 'φ' : base].value;
      const cells = [...used].map((d, i) => ({
        digit: Number(d),
        weight: baseValue ** (used.length - 1 - i),
      }));
      if (!cells.length) return;
      if (!card && bad()) {
        const size = Math.min(40, (w - 20) / cells.length);
        cells.forEach((c, i) =>
          label(g, c.digit, w / 2 + (i - (cells.length - 1) / 2) * size * 1.2, h / 2, {
            size,
            color: c.digit > BASES[base].top ? accent : INK,
          }),
        );
        return;
      }
      const sum = cells.reduce((s, c) => s + c.digit * c.weight, 0) || 1;
      const margin = card ? 10 : 14;
      const floor = h - (card ? 14 : 62);
      const scale = (floor - margin - 24) / sum;
      const barW = Math.min(w * 0.18, 96);
      const barX = w - margin - barW;
      const colW = Math.min((barX - margin - 20) / cells.length, 100);
      const left = margin + 4;
      const cycle = card ? t % 8 : still ? 4 : (t - since) % 9;
      const slide = ease(
        cycle < 1.5
          ? 0
          : cycle < 3
            ? (cycle - 1.5) / 1.5
            : cycle < 6.5
              ? 1
              : cycle < 8
                ? 1 - (cycle - 6.5) / 1.5
                : 0,
      );
      let stacked = 0;
      cells.forEach((c, i) => {
        const x = left + i * colW;
        const height = c.weight * scale;
        for (let k = 0; k < c.digit; k++) {
          const y0 = floor - (k + 1) * height;
          const yStack = floor - (stacked + height);
          const bx = x + (barX - x) * slide;
          const by = y0 + (yStack - y0) * slide;
          const bw = colW - 4 + (barW - colW + 4) * slide;
          g.strokeStyle = LINE;
          g.lineWidth = 1;
          g.strokeRect(x + 2, y0 + 0.5, colW - 4, Math.max(0.6, height - 1));
          g.fillStyle = INK;
          g.globalAlpha = 0.14 + 0.1 * (i % 2);
          g.fillRect(bx + 2, by + 0.5, bw, Math.max(0.6, height - 1));
          g.globalAlpha = 1;
          g.strokeStyle = INK;
          g.lineWidth = 1.2;
          g.strokeRect(bx + 2, by + 0.5, bw, Math.max(0.6, height - 1));
          stacked += height;
        }
        if (card) return;
        label(g, c.digit, x + colW / 2, floor + 24, { size: 16 });
        if (colW >= 40) label(g, format(c.weight), x + colW / 2, floor + 44, { size: 14, color: DIM });
      });
      g.strokeStyle = LINE;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(margin, floor);
      g.lineTo(w - margin, floor);
      g.stroke();
      g.globalAlpha = slide;
      if (!card)
        label(g, format(sum), barX + barW / 2, floor - sum * scale - 10, {
          size: 16,
          color: accent,
        });
      g.globalAlpha = 1;
    },
  };
};
