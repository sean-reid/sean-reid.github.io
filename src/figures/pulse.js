import { DIM, INK, LINE, TAU, clamp, frac, label, many, path, rnd } from './kit/draw.js';

const RATE = 30;
const LENGTH = 300;
const TRUE_BPM = 69;
const NOISE = 6;
const LOW = 40;
const HIGH = 200;

export const about = {
  label:
    'A noisy trace with a heartbeat in it, and below it the spectrum of that trace with its tallest peak marked',
  caption:
    'Every pixel sees the same beat plus its own noise. Averaging more pixels cancels the noise, and the spectrum shows the beat as one peak. The pixels here are simulated.',
  controls: [{ id: 'pixels', type: 'range', label: 'Pixels averaged', min: 1, max: 300, value: 1 }],
};

const beat = (i) => {
  const p = frac((i / RATE) * (TRUE_BPM / 60));
  return Math.exp(-(((p - 0.18) / 0.07) ** 2)) + 0.4 * Math.exp(-(((p - 0.5) / 0.09) ** 2)) - 0.3;
};
const gaussian = (i, k) =>
  Math.sqrt(-2 * Math.log(1 - rnd(i * 1013 + k * 7 + 1))) * Math.cos(TAU * rnd(i * 1013 + k * 7 + 2));

/* The beat plus the mean of that many independent noise traces. */
function average(pixels) {
  return Array.from({ length: LENGTH }, (_, i) => {
    let noise = 0;
    for (let k = 0; k < pixels; k++) noise += gaussian(i, k);
    return beat(i) + (NOISE * noise) / pixels;
  });
}

/* Amplitude at each beats-per-minute value from a Hann-windowed Fourier sum. */
function spectrum(series) {
  const mean = series.reduce((a, b) => a + b) / LENGTH;
  const window = series.map((x, i) => (x - mean) * (0.5 - 0.5 * Math.cos((TAU * i) / (LENGTH - 1))));
  return many(HIGH - LOW, (u, bpm) => {
    const f = (LOW + bpm) / 60 / RATE;
    let re = 0;
    let im = 0;
    window.forEach((x, i) => {
      re += x * Math.cos(TAU * f * i);
      im -= x * Math.sin(TAU * f * i);
    });
    return Math.hypot(re, im) / LENGTH;
  });
}

/* Tallest peak, refined by a parabola through its neighbors. */
function peak(power) {
  const top = power.indexOf(Math.max(...power));
  const [a, b, c] = [power[top - 1] ?? power[top], power[top], power[top + 1] ?? power[top]];
  const shift = a - 2 * b + c ? (0.5 * (a - c)) / (a - 2 * b + c) : 0;
  return LOW + top + clamp(shift, -0.5, 0.5);
}

export default ({ card }) => {
  const cache = new Map();
  const analyse = (pixels) => {
    if (!cache.has(pixels)) {
      const series = average(pixels);
      const power = spectrum(series);
      cache.set(pixels, { series, power, found: peak(power) });
    }
    return cache.get(pixels);
  };
  let pixels = 1;
  return {
    set(id, value) {
      pixels = value;
    },
    read() {
      const { found } = analyse(pixels);
      return `Recovered ${found.toFixed(0)} beats per minute, true rate ${TRUE_BPM}`;
    },
    draw(g, w, h, t, accent) {
      const count = card ? [1, 6, 25, 100, 300][Math.floor(t / 2) % 5] : pixels;
      const { series, power, found } = analyse(count);
      const traceH = card ? h : h * 0.48;
      const x = (i) => 8 + ((w - 16) * i) / LENGTH;
      const range = (3 * NOISE) / Math.sqrt(count) + 1;
      const y = (v) => clamp(traceH / 2 - ((v - 0.2) * traceH) / (2 * range), 3, traceH - 3);
      path(
        g,
        many(LENGTH, (u, i) => [x(i), y(series[i])]),
        INK,
        card ? 1.4 : 1.6,
      );
      if (card) return;

      const tallest = Math.max(...power);
      const base = h - 36;
      const rise = h * 0.3;
      const bpmX = (bpm) => 8 + ((w - 16) * (bpm - LOW)) / (HIGH - LOW);
      g.strokeStyle = LINE;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(8, base);
      g.lineTo(w - 8, base);
      g.stroke();
      path(
        g,
        power.map((p, i) => [bpmX(LOW + i), base - (p / tallest) * rise]),
        DIM,
        1.6,
      );
      path(
        g,
        [
          [bpmX(TRUE_BPM), base + 5],
          [bpmX(TRUE_BPM), base],
        ],
        INK,
        2,
      );
      path(
        g,
        [
          [bpmX(found), base],
          [bpmX(found), base - rise],
        ],
        accent,
        2.4,
      );
      for (const bpm of [60, 100, 140, 180]) label(g, bpm, bpmX(bpm), base + 26, { size: 14, color: DIM });
    },
  };
};
