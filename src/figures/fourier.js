import { DIM, LINE, label } from './kit/draw.js';

const N = 64;

export const about = {
  label:
    'Two small shapes and a third picture built from the Fourier amplitude of one and the phase of the other',
  caption:
    'The third picture takes the strength of every wave from one shape and its timing from the other. It looks like the shape that supplies the phase.',
  controls: [
    { id: 'amplitude', type: 'choice', label: 'Amplitude from', options: ['A', 'B'], value: 'A' },
    { id: 'phase', type: 'range', label: 'Phase from B, percent', min: 0, max: 100, value: 90 },
  ],
};

/* In-place radix-2 transform of one row of N values. */
function transform(re, im, inverse) {
  for (let i = 1, j = 0; i < N; i++) {
    let bit = N >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let size = 2; size <= N; size *= 2) {
    const angle = ((inverse ? 2 : -2) * Math.PI) / size;
    for (let start = 0; start < N; start += size)
      for (let k = 0; k < size / 2; k++) {
        const [c, s] = [Math.cos(angle * k), Math.sin(angle * k)];
        const [a, b] = [start + k, start + k + size / 2];
        const tr = re[b] * c - im[b] * s;
        const ti = re[b] * s + im[b] * c;
        [re[b], im[b]] = [re[a] - tr, im[a] - ti];
        [re[a], im[a]] = [re[a] + tr, im[a] + ti];
      }
  }
  if (inverse) for (let i = 0; i < N; i++) [re[i], im[i]] = [re[i] / N, im[i] / N];
}

/* Two-dimensional transform of an N by N image stored row by row. */
function fft2(re, im, inverse = false) {
  const line = (get, set) => {
    const [r, i] = [new Float64Array(N), new Float64Array(N)];
    for (let a = 0; a < N; a++) {
      for (let b = 0; b < N; b++) [r[b], i[b]] = get(a, b);
      transform(r, i, inverse);
      for (let b = 0; b < N; b++) set(a, b, r[b], i[b]);
    }
  };
  const put = (a, b, x, y, flip) => {
    const at = flip ? b * N + a : a * N + b;
    [re[at], im[at]] = [x, y];
  };
  line(
    (a, b) => [re[a * N + b], im[a * N + b]],
    (a, b, x, y) => put(a, b, x, y, false),
  );
  line(
    (a, b) => [re[b * N + a], im[b * N + a]],
    (a, b, x, y) => put(a, b, x, y, true),
  );
}

/* Coverage of a shape at each pixel, from 16 samples per pixel. */
function draw(inside) {
  return Float64Array.from({ length: N * N }, (_, p) => {
    let hits = 0;
    for (let s = 0; s < 16; s++)
      hits += inside(
        ((p % N) + ((s % 4) + 0.5) / 4) / N,
        (Math.floor(p / N) + (Math.floor(s / 4) + 0.5) / 4) / N,
      )
        ? 1
        : 0;
    return hits / 16;
  });
}

const triangle = (x, y) => y > 0.2 && y < 0.8 && Math.abs(x - 0.5) < ((y - 0.2) / 0.6) * 0.32;
const target = (x, y) => {
  const d = Math.hypot(x - 0.5, y - 0.55);
  return (d > 0.19 && d < 0.3) || Math.hypot(x - 0.72, y - 0.28) < 0.07;
};

const pearson = (a, b) => {
  const [ma, mb] = [a.reduce((s, x) => s + x, 0) / a.length, b.reduce((s, x) => s + x, 0) / b.length];
  let [ab, aa, bb] = [0, 0, 0];
  a.forEach((x, i) => {
    ab += (x - ma) * (b[i] - mb);
    aa += (x - ma) ** 2;
    bb += (b[i] - mb) ** 2;
  });
  return ab / Math.sqrt(aa * bb);
};

export default ({ card }) => {
  const shapes = [draw(triangle), draw(target)];
  const spectra = shapes.map((pixels) => {
    const [re, im] = [Float64Array.from(pixels), new Float64Array(N * N)];
    fft2(re, im);
    return { re, im };
  });
  let source = 0;
  let blend = 0.9;
  let result = null;
  let canvases = null;

  const combine = () => {
    const amp = spectra[source];
    const [re, im] = [new Float64Array(N * N), new Float64Array(N * N)];
    for (let k = 0; k < N * N; k++) {
      const unit = (s) => {
        const m = Math.hypot(spectra[s].re[k], spectra[s].im[k]) || 1;
        return [spectra[s].re[k] / m, spectra[s].im[k] / m];
      };
      const [ar, ai] = unit(0);
      const [br, bi] = unit(1);
      let [ur, ui] = [(1 - blend) * ar + blend * br, (1 - blend) * ai + blend * bi];
      const m = Math.hypot(ur, ui);
      [ur, ui] = m > 1e-9 ? [ur / m, ui / m] : [ar, ai];
      const a = Math.hypot(amp.re[k], amp.im[k]);
      [re[k], im[k]] = [a * ur, a * ui];
    }
    fft2(re, im, true);
    result = re;
  };
  combine();

  const paint = (index, pixels) => {
    canvases ??= [0, 1, 2].map(() =>
      Object.assign(document.createElement('canvas'), { width: N, height: N }),
    );
    const [lo, hi] = [Math.min(...pixels), Math.max(...pixels)];
    const g = canvases[index].getContext('2d');
    const data = g.createImageData(N, N);
    pixels.forEach((v, i) => {
      const u = (v - lo) / (hi - lo || 1);
      data.data.set([11 + u * 230, 13 + u * 230, 12 + u * 226, 255], i * 4);
    });
    g.putImageData(data, 0, 0);
  };

  return {
    set(id, value) {
      if (id === 'amplitude') source = value === 'B' ? 1 : 0;
      else blend = value / 100;
      combine();
    },
    read() {
      const [a, b] = [pearson(result, shapes[0]), pearson(result, shapes[1])];
      return `The result matches A at ${a.toFixed(2)} and B at ${b.toFixed(2)}`;
    },
    draw(g, w, h, t, accent) {
      if (card) {
        blend = 0.5 - 0.5 * Math.cos(t * 0.6);
        combine();
      }
      paint(0, shapes[0]);
      paint(1, shapes[1]);
      paint(2, result);
      const wide = w >= 600 || card;
      const size = card
        ? Math.min(w * 0.3, h * 0.7)
        : wide
          ? Math.min((w - 40) / 3, h - 90)
          : Math.min((w - 20) / 2, (h - 90) / 2);
      const gap = (w - 3 * size) / 4;
      const spots = wide
        ? [
            [gap, (h - size - 50) / 2],
            [2 * gap + size, (h - size - 50) / 2],
            [3 * gap + 2 * size, (h - size - 50) / 2],
          ]
        : [
            [(w - 2 * size) / 3, 4],
            [((w - 2 * size) / 3) * 2 + size, 4],
            [(w - size) / 2, size + 56],
          ];
      const names = ['A', 'B', 'Result'];
      g.imageSmoothingEnabled = true;
      spots.forEach(([x, y], i) => {
        g.drawImage(canvases[i], x, y, size, size);
        g.strokeStyle = i === 2 ? accent : LINE;
        g.lineWidth = i === 2 ? 2 : 1;
        g.strokeRect(x - 0.5, y - 0.5, size + 1, size + 1);
        if (card) return;
        label(g, names[i], x + size / 2, y + size + 22, { size: 16 });
        const tag =
          i === 2
            ? ''
            : [
                source === i ? 'amplitude' : '',
                blend < 1 && i === 0
                  ? `phase ${Math.round((1 - blend) * 100)}%`
                  : blend > 0 && i === 1
                    ? `phase ${Math.round(blend * 100)}%`
                    : '',
              ]
                .filter(Boolean)
                .join(', ');
        if (tag) label(g, tag, x + size / 2, y + size + 42, { size: 14, color: DIM });
      });
    },
  };
};
