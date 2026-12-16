import { DIM, INK, clamp, still } from './kit/draw.js';
import { seeded } from './kit/seeded.js';

export const about = {
  label: 'A line from The Count of Monte Cristo settling out of random characters',
  caption:
    'Every letter flips to its true character with a fixed chance on each frame, counted at 60 frames a second. Lower the chance and the line takes much longer to settle.',
  controls: [
    {
      id: 'chance',
      type: 'range',
      label: 'Chance per frame, percent',
      min: 0.1,
      max: 10,
      step: 0.1,
      value: 3,
    },
    { id: 'restart', type: 'button', label: 'Restart' },
  ],
};

const PASSAGE = 'all human wisdom is summed up in these two words,\u2014\u2018Wait and hope.\u2019';
const NOISE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-=[]{}|;:,.<>?/~';
const FRAMES = 60;
const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";

export default ({ card }) => {
  let chance = 3;
  let round = 1;
  let since = null;
  let settled = 0;
  const luck = () => {
    const rng = seeded(round * 7919);
    return [...PASSAGE].map(() => rng());
  };
  let draws = luck();
  const frames = (i, p) => (p >= 1 ? 1 : Math.max(1, Math.ceil(Math.log(1 - draws[i]) / Math.log(1 - p))));
  const restart = () => {
    draws = luck();
    since = null;
  };
  return {
    set(id, value) {
      if (id === 'chance') chance = value;
      else round += 1;
      restart();
    },
    read() {
      const total = [...PASSAGE].filter((c) => c !== ' ').length;
      return `${settled} of ${total} letters in place, at ${chance}% a frame`;
    },
    draw(g, w, h, t, accent) {
      since ??= t;
      if (card && t - since > 7) ((round += 1), restart(), (since = t));
      const elapsed = still ? 20 : t - since;
      const p = card ? 0.03 : chance / 100;
      const size = card ? clamp(w / 12, 15, 22) : clamp(w / 21, 24, 46);
      const cell = size * 0.6;
      const cols = Math.max(4, Math.floor((w - 16) / cell));
      g.font = `600 ${size}px ${MONO}`;
      g.textAlign = 'center';
      const lines = [[]];
      let used = 0;
      let index = 0;
      for (const word of PASSAGE.split(' ')) {
        if (used && used + 1 + word.length > cols) (lines.push([]), (used = 0));
        if (used) (lines.at(-1).push({ c: ' ', i: -1 }), used++);
        for (const c of word) (lines.at(-1).push({ c, i: index++ }), used++);
        index++;
      }
      const top = (h - lines.length * size * 1.5) / 2 + size;
      settled = 0;
      lines.forEach((line, row) => {
        const left = (w - line.length * cell) / 2;
        line.forEach(({ c, i }, col) => {
          if (c === ' ') return;
          const at = frames(i, p) / FRAMES;
          const done = at <= elapsed;
          if (done) settled++;
          const x = left + (col + 0.5) * cell;
          const y = top + row * size * 1.5;
          if (done) {
            const fresh = !still && elapsed - at < 0.3;
            g.fillStyle = fresh ? accent : INK;
            return g.fillText(c, x, y);
          }
          const flicker = Math.floor(elapsed * 12) * 31 + i * 17 + round * 5;
          g.fillStyle = DIM;
          g.fillText(NOISE[Math.floor(Math.abs(Math.sin(flicker) * 10000)) % NOISE.length], x, y);
        });
      });
    },
  };
};
