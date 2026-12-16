import { DIM, INK, LINE, clamp, label, mix, path, rnd, still } from './kit/draw.js';

export const about = {
  label: 'Two bars for a player rating and an image rating that move when a guess is scored',
  caption:
    'The player and the image are each rated, and a guess moves both by the same Elo update the game uses. A new player would move by more for their first 30 guesses.',
  controls: [
    { id: 'right', type: 'button', label: 'Guessed right' },
    { id: 'wrong', type: 'button', label: 'Guessed wrong' },
    { id: 'image', type: 'range', label: 'Image rating', min: 600, max: 1800, step: 50, value: 1200 },
    { id: 'reset', type: 'button', label: 'Reset you' },
  ],
};

const DEFAULT = 1200;
const K_USER = 32;
const K_IMAGE = 16;
const DECAY = 0.005;
const LOW = 400;
const HIGH = 2400;
const SPAN = [600, 1800];

const expected = (user, image) => 1 / (1 + Math.pow(10, (image - user) / 400));
const decayed = (elo, delta) => {
  const next = elo + delta + DECAY * (DEFAULT - (elo + delta));
  return delta > 0 ? Math.max(elo + 1, next) : delta < 0 ? Math.min(elo - 1, next) : next;
};
const update = (user, image, correct) => {
  const p = expected(user, image);
  const actual = correct ? 1 : 0;
  return {
    user: clamp(decayed(user, K_USER * (actual - p)), LOW, HIGH),
    image: clamp(decayed(image, K_IMAGE * (p - actual)), LOW, HIGH),
  };
};

export default ({ card }) => {
  let user = DEFAULT;
  let image = DEFAULT;
  let before = null;
  let said = '';
  let shown = null;
  let last = null;
  const play = (correct) => {
    before = { user, image };
    const next = update(user, image, correct);
    const gain = next.user - user;
    const loss = next.image - image;
    said = `${correct ? 'Right' : 'Wrong'}, with ${Math.round(expected(user, image) * 100)}% expected: you ${gain > 0 ? '+' : ''}${gain.toFixed(1)}, the image ${loss > 0 ? '+' : ''}${loss.toFixed(1)}`;
    ({ user, image } = next);
  };
  return {
    set(id, value) {
      if (id === 'right') play(true);
      if (id === 'wrong') play(false);
      if (id === 'image') {
        image = value;
        before = null;
        said = '';
      }
      if (id === 'reset') {
        user = DEFAULT;
        before = null;
        said = '';
      }
    },
    read() {
      return said || `You are expected to guess ${Math.round(expected(user, image) * 100)}% of these right`;
    },
    draw(g, w, h, t, accent) {
      let goal = { user, image };
      if (card) {
        goal = { user: DEFAULT, image: 1250 };
        for (let k = 0; k < Math.floor(t / 0.9) % 40; k++) {
          goal = update(goal.user, goal.image, rnd(k + 5) < expected(goal.user, goal.image));
        }
      }
      shown ??= { ...goal };
      const ease = still ? 1 : clamp(t - (last ?? t), 0, 0.05) * 8;
      last = t;
      for (const k of ['user', 'image']) shown[k] = mix(shown[k], goal[k], Math.min(1, ease));
      const base = h * (card ? 0.9 : 0.8);
      const room = base - (card ? 14 : 70);
      const level = (elo) => base - clamp((elo - SPAN[0]) / (SPAN[1] - SPAN[0])) * room;
      const bar = Math.min(card ? 34 : 90, w * 0.16);
      for (const [name, x, color] of [
        ['user', w * 0.32, accent],
        ['image', w * 0.68, INK],
      ]) {
        const top = level(shown[name]);
        g.fillStyle = color;
        g.fillRect(x - bar / 2, top, bar, base - top);
        if (!card) {
          if (before) {
            const old = level(before[name]);
            path(
              g,
              [
                [x - bar, old],
                [x + bar, old],
              ],
              DIM,
              1.4,
            );
          }
          label(g, String(Math.round(shown[name])), x, top - 14, { size: 38, color });
          label(g, name === 'user' ? 'You' : 'Image', x, base + 30, { size: 18, color: DIM });
        }
      }
      path(
        g,
        [
          [w * 0.1, base],
          [w * 0.9, base],
        ],
        LINE,
        1.6,
      );
    },
  };
};
