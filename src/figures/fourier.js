import { LINE, mix } from './kit/draw.js';

const N = 64;

export const about = {
  label: 'Two small pictures whose Fourier amplitudes are pushed toward their average',
  caption:
    'A picture is a sum of waves, each with a strength and a position. The slider moves the strengths of both pictures toward one shared average, and each keeps its own positions. Swap trades the positions.',
  controls: [
    { id: 'shared', type: 'range', label: 'Shared amplitude, percent', min: 0, max: 100, value: 60 },
    { id: 'swap', type: 'button', label: 'Swap phases' },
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
  const size2 = N * N;
  const amplitude = spectra.map(({ re, im }) => Float64Array.from(re, (x, i) => Math.hypot(x, im[i])));
  let shared = 0.6;
  let swapped = false;
  let pictures;
  let canvases = null;

  const build = () => {
    pictures = [0, 1].map((own) => {
      const phase = swapped ? 1 - own : own;
      const [re, im] = [new Float64Array(size2), new Float64Array(size2)];
      for (let i = 0; i < size2; i++) {
        const mean = (amplitude[0][i] + amplitude[1][i]) / 2;
        const scale = mix(amplitude[own][i], mean, shared) / (amplitude[phase][i] || 1);
        [re[i], im[i]] = [spectra[phase].re[i] * scale, spectra[phase].im[i] * scale];
      }
      fft2(re, im, true);
      return re;
    });
  };
  build();

  const paint = (index, pixels) => {
    canvases ??= [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: N, height: N }));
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
      if (id === 'shared') shared = value / 100;
      else swapped = !swapped;
      build();
    },
    read() {
      const match = pictures.map((p) => shapes.map((s) => pearson(p, s)));
      const closest = match.map(([a, b]) => (a > b ? 'triangle' : 'ring'));
      return `The left picture is closest to the ${closest[0]}, at ${Math.max(...match[0]).toFixed(2)}, and the right to the ${closest[1]}, at ${Math.max(...match[1]).toFixed(2)}`;
    },
    draw(g, w, h, t, accent) {
      if (card) {
        shared = 0.5 - 0.5 * Math.cos(t * 0.6);
        build();
      }
      const gap = card ? 14 : 24;
      const size = Math.min((w - gap) / 2, h - 8);
      pictures.forEach((pixels, i) => {
        paint(i, pixels);
        const x = w / 2 + (i ? gap / 2 : -gap / 2 - size);
        const y = (h - size) / 2;
        g.imageSmoothingEnabled = true;
        g.drawImage(canvases[i], x, y, size, size);
        g.strokeStyle = swapped ? accent : LINE;
        g.lineWidth = swapped ? 2 : 1;
        g.strokeRect(x, y, size, size);
      });
    },
  };
};
