import { DIM, INK, clamp, dot, mix, path, still } from './kit/draw.js';
import { createTransport } from './kit/transport.js';

export const about = {
  label: 'A line of terrain with notes rising from it as a dot sweeps along',
  caption:
    'The line is the terrain of the biome, using its base height and height variation. Each beat a note rises from it, drawn from the scale of that biome. Speed moves the tempo between the least and most the biome allows.',
  controls: [
    {
      id: 'biome',
      type: 'choice',
      label: 'Terrain',
      options: ['Deep ocean', 'Meadow', 'Dunes', 'Volcanic peaks'],
      value: 'Dunes',
    },
    { id: 'speed', type: 'range', label: 'Speed, percent', min: 0, max: 100, value: 50 },
    { id: 'play', type: 'button', label: 'Play' },
  ],
};

/* Height, variation, scale, root note and tempo range as set for each biome in the project. */
const BIOMES = {
  'Deep ocean': {
    base: 38,
    spread: 6,
    scale: 'lydian',
    steps: [0, 2, 4, 6, 7, 9, 11],
    root: 65,
    tempo: [35, 60],
  },
  Meadow: {
    base: 68,
    spread: 6,
    scale: 'pentatonic major',
    steps: [0, 2, 4, 7, 9],
    root: 62,
    tempo: [70, 110],
  },
  Dunes: {
    base: 66,
    spread: 8,
    scale: 'phrygian dominant',
    steps: [0, 1, 4, 5, 7, 8, 10],
    root: 52,
    tempo: [60, 100],
  },
  'Volcanic peaks': {
    base: 85,
    spread: 30,
    scale: 'locrian',
    steps: [0, 1, 3, 5, 6, 8, 10],
    root: 48,
    tempo: [90, 140],
  },
};
const BEATS = 16;
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export default ({ card }) => {
  let name = 'Dunes';
  let speed = 50;
  const biome = () => BIOMES[name];
  const bpm = () => mix(biome().tempo[0], biome().tempo[1], speed / 100);
  const degrees = [];
  const degree = (i) => {
    while (degrees.length <= i) {
      const k = degrees.length;
      const last = k ? degrees[k - 1] : 4;
      degrees.push(clamp(last + Math.floor(hash(k + name.length * 100) * 5) - 2, 0, 11));
    }
    return degrees[i];
  };
  const pitch = (i) => {
    const { steps, root } = biome();
    const d = degree(i);
    return root + 12 + 12 * Math.floor(d / steps.length) + steps[d % steps.length];
  };
  const transport = createTransport(
    () => 60 / bpm(),
    (beat, when, player) => {
      player.note(440 * 2 ** ((pitch(beat % BEATS) - 69) / 12), when, 60 / bpm(), {
        gain: 0.14,
        type: 'triangle',
      });
      if (beat % 4 === 0)
        player.note(440 * 2 ** ((biome().root - 12 - 69) / 12), when, (60 / bpm()) * 4, { gain: 0.1 });
    },
  );
  const { player } = transport;
  let shownAt = 0;
  return {
    set(id, value) {
      if (id === 'play') return transport.toggle();
      transport.retime(() => {
        if (id === 'biome') {
          name = value;
          degrees.length = 0;
        } else speed = value;
      });
    },
    read() {
      const { scale } = biome();
      return `${name}, ${scale}, ${Math.round(bpm())} beats a minute${player.playing ? '' : ', silent'}`;
    },
    draw(g, w, h, t, accent) {
      if (!card) player.watch(g.canvas);
      const pos = (shownAt = still ? BEATS - 0.5 : transport.at(t));
      const { base, spread } = biome();
      const unit = ((card ? 0.34 : 0.4) * h) / 90;
      const ground = (x) => {
        const s = x / w;
        const bumps =
          0.55 * Math.sin(s * 9 + base) + 0.3 * Math.sin(s * 23 + base * 2) + 0.15 * Math.sin(s * 41);
        return h * 0.95 - (base - 30) * unit - bumps * spread * unit;
      };
      const margin = card ? 12 : 28;
      const xs = Array.from({ length: Math.ceil(w / 6) + 1 }, (_, i) => Math.min(w, i * 6));
      path(
        g,
        xs.map((x) => [x, ground(x)]),
        INK,
        card ? 1.6 : 2,
      );
      const sweep = Math.floor(pos / BEATS);
      const where = (b) => margin + ((b % BEATS) / BEATS) * (w - 2 * margin);
      for (let b = sweep * BEATS; b <= pos; b++) {
        const age = pos - b;
        const x = where(b);
        const p = pitch(b % BEATS) - biome().root - 12;
        const top = ground(x) - h * 0.1 - (p / 24) * h * 0.3;
        const fresh = age < 1;
        g.globalAlpha = clamp(1 - age / 14, 0.25, 1);
        path(
          g,
          [
            [x, ground(x) - 4],
            [x, top],
          ],
          fresh ? accent : DIM,
          1,
        );
        dot(g, x, top, (card ? 3 : 5) * (fresh ? 1.4 : 1), fresh ? accent : INK);
        g.globalAlpha = 1;
      }
      const px = where(pos);
      dot(g, px, ground(px), card ? 4 : 6, accent);
      if (!player.playing && !card) dot(g, px, ground(px), 3, '#0b0d0c');
    },
  };
};
