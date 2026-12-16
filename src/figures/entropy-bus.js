import { DIM, INK, LINE, TAU, clamp, dot, path, ring, still } from './kit/draw.js';

export const about = {
  label:
    'A line-drawn bus on a road, with a row of bars below it showing how often each typed character appears',
  caption:
    'The bus follows the Shannon entropy of what you type, in bits per character. One repeated key gives zero and a crawl, and a spread of different characters gives a fast bus. This figure uses the character counts of the text, not the timing of keystrokes.',
  controls: [{ id: 'text', type: 'text', label: 'Type here', value: 'hello world', maxlength: 80 }],
};

const PHRASES = ['aaaaaaaaaaaa', 'hello world', 'the quick brown fox jumps'];

function entropy(text) {
  const counts = new Map();
  for (const c of text) counts.set(c, (counts.get(c) ?? 0) + 1);
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  const bits = [...counts.values()].reduce((sum, n) => sum - (n / total) * Math.log2(n / total), 0);
  return { bits, counts: [...counts.values()].sort((a, b) => b - a), total };
}

export default ({ card }) => {
  let text = card ? PHRASES[0] : 'hello world';
  let speed = 0;
  let distance = 0;
  let clock = null;
  const target = (bits) => 30 + bits * 70;
  return {
    set(id, value) {
      text = value;
      if (still) speed = target(entropy(text).bits);
    },
    read() {
      const { bits, total } = entropy(text);
      return total
        ? `${bits.toFixed(2)} bits per character, from ${total} characters`
        : 'Nothing typed, no entropy';
    },
    draw(g, w, h, t, accent) {
      const dt = clock === null ? 0 : clamp(t - clock, 0, 0.1);
      clock = t;
      if (card) text = PHRASES[Math.floor(t / 3.5) % PHRASES.length];
      const { bits, counts, total } = entropy(text);
      speed = still ? target(bits) : speed + (target(bits) - speed) * clamp(dt * 1.6);
      distance += speed * dt;
      const long = Math.min(w * 0.5, card ? 130 : 230);
      const tall = long * 0.42;
      const road = card ? h * 0.74 : h * 0.55;
      const left = w * 0.55 - long / 2;
      const bob = Math.sin(distance * 0.12) * Math.min(2, speed / 60);
      const wheel = long * 0.1;
      const top = road - wheel - tall + bob;
      path(
        g,
        [
          [0, road + 3],
          [w, road + 3],
        ],
        LINE,
        1.4,
      );
      for (let x = -((distance * 1.1) % 90); x < w; x += 90)
        path(
          g,
          [
            [x, road + 20],
            [x + 36, road + 20],
          ],
          LINE,
          1.4,
        );
      for (const [i, drop] of [-0.55, -0.2, 0.15, 0.5].entries())
        path(
          g,
          [
            [left - 12, top + tall * (0.5 + drop * 0.7)],
            [Math.max(0, left - 12 - speed * 0.55 * (0.6 + 0.2 * i)), top + tall * (0.5 + drop * 0.7)],
          ],
          LINE,
          1.6,
        );
      g.strokeStyle = accent;
      g.lineWidth = card ? 2 : 2.6;
      g.beginPath();
      g.roundRect(left, top, long, tall, long * 0.06);
      g.stroke();
      const panes = 4;
      for (let i = 0; i < panes; i++) {
        const x = left + long * (0.07 + (i * 0.8) / panes);
        g.strokeRect(x, top + tall * 0.14, (long * 0.8) / panes - long * 0.03, tall * 0.34);
      }
      g.strokeRect(left + long * 0.86, top + tall * 0.14, long * 0.1, tall * 0.66);
      for (const x of [left + long * 0.22, left + long * 0.74]) {
        const y = road - wheel;
        g.fillStyle = '#0b0d0c';
        g.beginPath();
        g.arc(x, y, wheel, 0, TAU);
        g.fill();
        ring(g, x, y, wheel, INK, card ? 1.8 : 2.4);
        const turn = distance / wheel;
        for (const k of [0, 1, 2])
          path(
            g,
            [
              [x, y],
              [
                x + Math.cos(turn + (k * TAU) / 3) * wheel * 0.8,
                y + Math.sin(turn + (k * TAU) / 3) * wheel * 0.8,
              ],
            ],
            INK,
            1.4,
          );
        dot(g, x, y, 2, INK);
      }
      if (!total) return;
      const base = h - (card ? 10 : 24);
      const room = card ? h * 0.1 : h * 0.22;
      const gap = Math.min(18, (w - 40) / counts.length);
      counts.forEach((n, i) => {
        const x = w / 2 + (i - (counts.length - 1) / 2) * gap;
        path(
          g,
          [
            [x, base],
            [x, base - (n / counts[0]) * room],
          ],
          i === 0 && counts.length > 1 ? INK : DIM,
          card ? 3 : Math.min(6, gap * 0.5),
        );
      });
    },
  };
};
