import { INK, DIM, LINE, label, path, dot, ring } from './kit/draw.js';
import session from '../data/figures/ooooh-session.json';

const { speech, checks } = session;
const END = checks.at(-1)[0];
const WARM_UP = 45;

export const about = {
  label: 'Nine minutes of talking as a broken line, with a dot for each time the app considered speaking',
  caption:
    'One of the scripted test sessions, in which somebody decides between two apartments. Each dot is a moment when the app checked, as high as its score for a question there. It also waits at least 30 seconds after asking, and up to 2 minutes when the talk is flowing.',
  controls: [
    { id: 'sure', type: 'range', label: 'Score needed to speak, percent', min: 50, max: 100, value: 90 },
  ],
};

const asked = (sure) => {
  const out = [];
  let last = null;
  for (const check of checks) {
    const [at, score, wait] = check;
    if (score * 100 < sure || at < WARM_UP || (last !== null && at - last < wait)) continue;
    last = at;
    out.push(check);
  }
  return out;
};

export default () => {
  let sure = 90;
  return {
    set(id, value) {
      sure = value;
    },
    read() {
      const n = asked(sure).length;
      return `It considers speaking ${checks.length} times and speaks ${n === 1 ? 'once' : n === 2 ? 'twice' : n ? `${n} times` : 'never'}`;
    },
    draw(g, w, h, t, accent) {
      const x = (at) => 4 + (at / END) * (w - 8);
      const base = h - 46;
      const y = (score) => base - 24 - ((score - 0.3) / 0.7) * (base - 60);
      for (const [from, to] of speech)
        path(
          g,
          [
            [x(from), base],
            [x(to), base],
          ],
          INK,
          3,
        );
      path(
        g,
        [
          [0, y(sure / 100)],
          [w, y(sure / 100)],
        ],
        LINE,
        1.5,
      );
      const chosen = asked(sure);
      for (const check of checks) {
        const [at, score] = check;
        const speaks = chosen.includes(check);
        if (speaks)
          path(
            g,
            [
              [x(at), y(score)],
              [x(at), base - 8],
            ],
            accent,
            2,
          );
        if (speaks) ring(g, x(at), y(score), 11, accent, 2);
        dot(g, x(at), y(score), speaks ? 5 : 3, speaks ? accent : DIM);
      }
      label(g, 'talking', 2, h - 14, { size: 15, align: 'left', color: DIM });
      label(g, '9 minutes', w - 2, h - 14, { size: 15, align: 'right', color: DIM });
    },
  };
};
