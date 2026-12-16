import {} from './kit/draw.js';

export default () => ({
  draw(g, w, h) {
    const s = (h * 0.88) / 32,
      x = (w - 33 * s) / 2,
      y = h * 0.06;
    [
      [0, 0, 18],
      [18, 0, 15],
      [18, 15, 7],
      [25, 15, 8],
      [0, 18, 14],
      [14, 18, 4],
      [14, 22, 10],
      [24, 22, 1],
      [24, 23, 9],
    ].forEach(([a, b, d], i) => {
      g.fillStyle = `rgba(241,243,238,${0.06 + 0.07 * ((i * 4) % 9)})`;
      g.fillRect(x + a * s, y + b * s, d * s - 1.5, d * s - 1.5);
    });
  },
});
