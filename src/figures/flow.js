import { DIM, FONT, INK, LINE, clamp, dot, label, path, still } from './kit/draw.js';

export const about = {
  height: 300,
  label:
    'One word shown at a time with its pivot letter held on a fixed line, above a curve of reading speed',
  caption:
    'The words appear one at a time with the pivot letter on the line. The first words come at 120 a minute and the pace climbs on a cubic curve to the target, over the first 60 percent of this short passage.',
  controls: [
    {
      id: 'target',
      type: 'range',
      label: 'Target, words a minute',
      min: 200,
      max: 1000,
      step: 50,
      value: 650,
    },
    { id: 'restart', type: 'button', label: 'Restart' },
    { id: 'step', type: 'button', label: 'Next word' },
  ],
};

const PASSAGE =
  'Most adults read silent text at about two hundred and forty words a minute. Skimming gets through a page faster, but readers who skim remember less of what they read. Rapid serial visual presentation shows one word at a time in the same spot, so your eyes never travel across a line. That saves the time spent moving them, though it does not make the words any easier to follow. A slow start gives your mind a moment to settle in. Then the pace climbs until it reaches the speed you chose.';
const WORDS = PASSAGE.split(/\s+/).map((word) => word.replace(/[^\w']/g, ''));
const START = 120;
const RAMP = Math.max(Math.min(10, WORDS.length), Math.min(80, Math.floor(WORDS.length * 0.6)));

/* The ramp from the project: cubic ease-in from START to the target, then flat. */
const speed = (i, target) => (i >= RAMP ? target : START + (target - START) * (i / RAMP) ** 3);
const split = (word) => {
  const cut = Math.ceil(word.length / 2);
  return [word.slice(0, cut), word[cut] ?? '', word.slice(cut + 1)];
};

export default ({ card }) => {
  let target = 650;
  const lead = still ? 0 : 0.6;
  let elapsed = -lead;
  let last = null;
  let at = 0;
  let size = 0;
  let sizedFor = 0;
  /* Seconds at which each word appears: every word stays for 60 / wpm seconds. */
  let starts = [];
  const plan = () => {
    starts = [];
    WORDS.reduce((time, _, i) => (starts.push(time), time + 60 / speed(i, target)), 0);
  };
  plan();
  const wordAt = (time) =>
    Math.max(
      0,
      starts.findLastIndex((s) => s <= time),
    );
  return {
    set(id, value) {
      if (id === 'target') {
        const keep = wordAt(elapsed);
        target = value;
        plan();
        if (elapsed >= 0) elapsed = starts[keep];
      } else if (id === 'restart') elapsed = -lead;
      else elapsed = elapsed < 0 ? 0 : starts[Math.min(wordAt(elapsed) + 1, WORDS.length - 1)];
    },
    read() {
      return elapsed < 0
        ? `Starting at ${START} words a minute`
        : `${Math.round(speed(at, target))} words a minute, word ${at + 1} of ${WORDS.length}`;
    },
    draw(g, w, h, t, accent) {
      if (last !== null) elapsed += clamp(t - last, 0, 0.1);
      last = t;
      const end = starts.at(-1) + 60 / target;
      if (card && elapsed > end + 1.5) elapsed = -lead;
      at = wordAt(clamp(elapsed, 0, end));
      const [left, pivot, right] = split(WORDS[at]);
      if (sizedFor !== w) {
        g.font = `500 100px ${FONT}`;
        const reach = Math.max(
          ...WORDS.map((word) => {
            const [l, p, r] = split(word);
            return (
              Math.max(g.measureText(l).width, g.measureText(r).width) + g.measureText(p || 'm').width / 2
            );
          }),
        );
        [size, sizedFor] = [Math.min(card ? 40 : 72, (0.46 * w * 100) / reach), w];
      }
      const cx = w / 2;
      const wordY = card ? h * 0.42 : h * 0.4;
      g.font = `500 ${size}px ${FONT}`;
      const half = g.measureText(pivot || 'm').width / 2;
      const drawn = elapsed < 0 ? 1 + elapsed / lead : 1;
      const [above, below] = [size * 0.75 + size * 0.2 * drawn, size * 0.3 + size * 0.3 * drawn];
      path(
        g,
        [
          [cx, wordY - size * 0.75],
          [cx, wordY - above],
        ],
        LINE,
        1.5,
      );
      path(
        g,
        [
          [cx, wordY + size * 0.3],
          [cx, wordY + below],
        ],
        LINE,
        1.5,
      );
      if (elapsed >= 0) {
        label(g, left, cx - half, wordY, { size, align: 'right' });
        label(g, pivot, cx, wordY, { size, color: accent });
        label(g, right, cx + half, wordY, { size, align: 'left' });
      }
      const [x0, x1] = [card ? 14 : 20, w - (card ? 14 : 20)];
      const [top, bottom] = [h * 0.7, h * 0.92];
      const spot = (i) => [
        x0 + (i / (WORDS.length - 1)) * (x1 - x0),
        bottom - (speed(i, target) / 1000) * (bottom - top),
      ];
      path(
        g,
        WORDS.map((_, i) => spot(i)),
        LINE,
        1.6,
      );
      path(
        g,
        WORDS.slice(0, at + 1).map((_, i) => spot(i)),
        INK,
        1.6,
      );
      dot(g, ...spot(at), card ? 3.5 : 5.5, accent);
      if (!card) {
        label(g, '120', x0, bottom + 18, { size: 14, color: DIM, align: 'left' });
        label(g, String(target), x1, spot(WORDS.length - 1)[1] - 10, {
          size: 14,
          color: DIM,
          align: 'right',
        });
      }
    },
  };
};
