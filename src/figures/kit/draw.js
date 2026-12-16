export const TAU = 2 * Math.PI;
export const THETA = Math.log2(3);
export const INK = '#f1f3ee';
export const DIM = '#7b827a';
export const LINE = '#3a403b';
export const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
export const mix = (a, b, t) => a + (b - a) * t;
export const frac = (x) => x - Math.floor(x);
/* Repeatable pseudo-random value in [0, 1) for an index. */
export const rnd = (n) => frac(Math.sin(n * 127.1 + 11.7) * 43758.5453);
export const many = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));
export const dot = (g, x, y, r, c = INK) => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
};
export const ring = (g, x, y, r, c = DIM, w = 1.2) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.stroke();
};
export const path = (g, pts, c = INK, w = 1.6) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
};

export const FONT = "'Schibsted Grotesk Variable', system-ui, sans-serif";
/* One line of text. align is left, center or right; y is the baseline. */
export const label = (g, text, x, y, { size = 16, color = INK, align = 'center', weight = 500 } = {}) => {
  g.font = `${weight} ${size}px ${FONT}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.fillText(text, x, y);
};
/* Text wrapped to a width, starting at baseline y. Returns the baseline after the last line. */
export const wrapped = (g, text, x, y, width, options = {}) => {
  const size = options.size ?? 16;
  g.font = `${options.weight ?? 500} ${size}px ${FONT}`;
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && g.measureText(next).width > width) {
      label(g, line, x, y, options);
      y += size * 1.4;
      line = word;
    } else line = next;
  }
  if (line) label(g, line, x, y, options);
  return y + size * 1.4;
};

/* Draws every frame while visible. t is seconds, fixed under reduced motion. Returns a function that asks for one more frame. */
export function canvas(el, draw) {
  const g = el.getContext('2d');
  let w = 0,
    h = 0,
    seen = false,
    running = false;
  const frame = (ms) => {
    running = false;
    if (!seen) return;
    if (w) {
      g.clearRect(0, 0, w, h);
      g.lineJoin = g.lineCap = 'round';
      g.globalAlpha = 1;
      draw(g, w, h, still ? 20 : ms / 1000);
    }
    if (!still) ask();
  };
  const ask = () => {
    if (!running) {
      running = true;
      requestAnimationFrame(frame);
    }
  };
  new ResizeObserver(() => {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = el.clientWidth;
    h = el.clientHeight;
    el.width = w * d;
    el.height = h * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    ask();
  }).observe(el);
  new IntersectionObserver((e) => {
    seen = e[0].isIntersecting;
    if (seen) ask();
  }).observe(el);
  return ask;
}
