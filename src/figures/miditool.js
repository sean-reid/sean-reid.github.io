import { DIM, INK, LINE, dot, label, path, ring, still } from './kit/draw.js';
import { createPlayer } from './kit/sound.js';

export const about = {
  height: 320,
  label: 'A piano keyboard with the notes one effect produces for a pressed key, laid out in time above it',
  caption:
    'Pressing a key runs it through one effect. Echo here repeats three times, 0.7 as loud and two semitones higher each time. Negative harmony in C adds the mirror note, and tintinnabuli adds the next C major triad note above.',
  controls: [
    {
      id: 'effect',
      type: 'choice',
      label: 'Effect',
      options: ['Echo', 'Negative harmony', 'Tintinnabuli'],
      value: 'Echo',
    },
    { id: 'key', type: 'choice', label: 'Key', options: ['C4', 'D4', 'E4', 'F4'], value: 'C4' },
    { id: 'play', type: 'button', label: 'Play' },
  ],
};

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const KEYS = { C4: 60, D4: 62, E4: 64, F4: 65 };
const WHITE = [0, 2, 4, 5, 7, 9, 11, 12];
const LOW = 60;
const GAP = 0.34;
const name = (k) => `${NAMES[k % 12]}${Math.floor(k / 12) - 1}`;

/* Each effect returns { key, at, level } events for one note-on, following the project's rules. */
const EFFECTS = {
  Echo: (key) => [0, 1, 2, 3].map((k) => ({ key: key + 2 * k, at: k * GAP, level: 0.7 ** k })),
  'Negative harmony': (key) => {
    const pc = (7 - (key % 12) + 12) % 12;
    const mirror = [...Array(12).keys()]
      .map((d) => [key - d, key + d])
      .flat()
      .find((k) => k % 12 === pc);
    return [
      { key, at: 0, level: 1 },
      { key: mirror, at: 0, level: 0.7 },
    ];
  },
  Tintinnabuli: (key) => {
    let above = key + 1;
    while (![0, 4, 7].includes(above % 12)) above++;
    return [
      { key, at: 0, level: 1 },
      { key: above, at: 0, level: 0.7 },
    ];
  },
};

export default ({ card }) => {
  let effect = 'Echo';
  let key = 'C4';
  let events = EFFECTS.Echo(60);
  let pending = false;
  let started = null;
  let drawn = false;
  const player = createPlayer(() => player.time > endAt && player.stop());
  let endAt = 0;
  const press = () => {
    events = EFFECTS[effect](KEYS[key]);
    pending = true;
    player.stop();
    player.start(() => (endAt = player.time + 0.1 + events.at(-1).at + 1.2));
    for (const e of events)
      player.note(440 * 2 ** ((e.key - 69) / 12), player.time + 0.05 + e.at, 0.9, {
        gain: 0.16 * e.level,
        type: 'triangle',
      });
  };
  return {
    set(id, value) {
      if (id === 'effect') effect = value;
      if (id === 'key') key = value;
      if (!drawn) events = EFFECTS[effect](KEYS[key]);
      else press();
    },
    read() {
      return `${effect} on ${key} gives ${[...new Set(events.map((e) => name(e.key)))].join(', ')}`;
    },
    point(kind, x, y, w, h) {
      if (kind !== 'down') return;
      const column = Math.floor((x / w) * 8);
      const keyHeight = Math.min(120, h * 0.3);
      const near = Object.keys(KEYS).find((k) => WHITE.indexOf(KEYS[k] - LOW) === column);
      if (near && y > h - keyHeight) key = near;
      press();
    },
    draw(g, w, h, t, accent) {
      drawn = true;
      if (!card) player.watch(g.canvas);
      const keyHeight = card ? h * 0.3 : Math.min(120, h * 0.3);
      const top = h - keyHeight;
      const unit = w / 8;
      const x = (k) => {
        const i = WHITE.indexOf(k - LOW);
        return i >= 0 ? (i + 0.5) * unit : (WHITE.indexOf(k - LOW - 1) + 1) * unit;
      };
      let shown = events;
      let since = Infinity;
      let lit = new Set();
      if (card) {
        const slot = Math.floor(t / 4);
        const names = Object.keys(EFFECTS);
        shown = EFFECTS[names[slot % 3]](Object.values(KEYS)[slot % 4]);
        since = t % 4;
      } else if (!still) {
        if (pending) [pending, started] = [false, t];
        since = started === null ? Infinity : t - started;
      }
      for (let i = 0; i < 8; i++) {
        const input = shown[0].key === LOW + WHITE[i] && since < 0.4;
        g.fillStyle = input ? accent : 'rgba(0,0,0,0)';
        g.strokeStyle = LINE;
        g.lineWidth = 1.2;
        g.beginPath();
        g.rect(i * unit + 1, top, unit - 2, keyHeight - 1);
        input && g.fill();
        g.stroke();
      }
      for (const b of [1, 3, 6, 8, 10]) {
        g.fillStyle = LINE;
        g.fillRect(x(LOW + b) - unit * 0.22, top, unit * 0.44, keyHeight * 0.6);
      }
      const ground = top - (card ? 14 : 26);
      const scale = Math.min(200, (ground - (card ? 8 : 24)) / 1.1);
      const places = shown.map((e) => [x(e.key), ground - e.at * scale, e]);
      if (shown.length > 1 && shown[1].at > 0)
        path(
          g,
          places.filter(([, , e]) => since >= e.at).map(([px, py]) => [px, py]),
          LINE,
          1,
        );
      const pair = shown.length === 2;
      for (const [px, py, e] of places) {
        if (since < e.at) continue;
        const sounding = since - e.at < 0.45;
        path(
          g,
          [
            [px, py],
            [px, top],
          ],
          LINE,
          1,
        );
        dot(g, px, py, (card ? 4 : 8) * (0.6 + e.level * 0.4), sounding ? accent : INK);
        if (sounding) dot(g, px, top + (card ? 6 : 12), card ? 2.5 : 5, accent);
        if (sounding) {
          g.globalAlpha = 1 - (since - e.at) / 0.45;
          ring(g, px, py, (card ? 6 : 12) + (since - e.at) * (card ? 12 : 24), accent, 1.4);
          g.globalAlpha = 1;
        }
        if (!card && pair) {
          const left = px < places.find(([, , o]) => o !== e)[0];
          label(g, name(e.key), px + (left ? -14 : 14), py + 5, {
            size: 14,
            color: DIM,
            align: left ? 'right' : 'left',
          });
        } else if (!card) label(g, name(e.key), px, py - 16, { size: 14, color: DIM });
      }
      if (shown.length === 2 && since >= 0)
        path(
          g,
          [
            [places[0][0], places[0][1]],
            [places[1][0], places[1][1]],
          ],
          accent,
          1.5,
        );
    },
  };
};
