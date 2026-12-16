export const TAU = 2 * Math.PI;
export const THETA = Math.log2(3);
export const INK = '#f1f3ee';
export const DIM = '#7b827a';
export const LINE = '#3a403b';
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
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

/* Draws every frame while visible. t is seconds, fixed under reduced motion. */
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
}
