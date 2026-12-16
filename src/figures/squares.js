import { INK, LINE, clamp, ease, label, still } from './kit/draw.js';

/* Simple perfect squared rectangles as [x, y, side], found by solving Kirchhoff's laws on planar networks. */
const RECTANGLES = {
  9: [
    33,
    32,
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
    ],
  ],
  10: [
    65,
    47,
    [
      [0, 0, 25],
      [25, 0, 17],
      [42, 0, 23],
      [25, 17, 11],
      [36, 17, 6],
      [36, 23, 5],
      [41, 23, 24],
      [0, 25, 22],
      [22, 25, 3],
      [22, 28, 19],
    ],
  ],
  11: [
    177,
    176,
    [
      [0, 0, 99],
      [99, 0, 78],
      [99, 78, 21],
      [120, 78, 57],
      [0, 99, 77],
      [77, 99, 43],
      [120, 135, 16],
      [136, 135, 41],
      [77, 142, 34],
      [111, 142, 9],
      [111, 151, 25],
    ],
  ],
  12: [
    99,
    96,
    [
      [0, 0, 55],
      [55, 0, 44],
      [55, 44, 12],
      [67, 44, 11],
      [78, 44, 21],
      [0, 55, 41],
      [41, 55, 14],
      [67, 55, 1],
      [68, 55, 10],
      [55, 56, 13],
      [68, 65, 31],
      [41, 69, 27],
    ],
  ],
  13: [
    513,
    415,
    [
      [0, 0, 266],
      [266, 0, 247],
      [266, 247, 19],
      [285, 247, 60],
      [345, 247, 168],
      [0, 266, 149],
      [149, 266, 61],
      [210, 266, 34],
      [244, 266, 41],
      [210, 300, 27],
      [237, 300, 7],
      [237, 307, 108],
      [149, 327, 88],
    ],
  ],
};

export const about = {
  label: 'A rectangle tiled by squares of different sizes, dropping into place one at a time',
  caption:
    'Every square has a different size and no group of them forms a smaller rectangle. The program counts the cells to check that the squares cover the rectangle with no gaps and no overlaps.',
  controls: [
    { id: 'order', type: 'choice', label: 'Number of squares', options: Object.keys(RECTANGLES), value: '9' },
    { id: 'again', type: 'button', label: 'Drop again' },
  ],
};

/* Fills a grid with the squares and reports whether every cell is covered exactly once. */
function tilesExactly(width, height, squares) {
  const cells = new Uint8Array(width * height);
  for (const [x, y, side] of squares) {
    if (x + side > width || y + side > height) return false;
    for (let j = y; j < y + side; j++) for (let i = x; i < x + side; i++) cells[j * width + i]++;
  }
  return cells.every((count) => count === 1);
}

const ORDERS = Object.keys(RECTANGLES);
const FALL = 0.55;
const GAP = 0.32;

export default ({ card }) => {
  let order = '9';
  let since = null;
  const rectangle = () => RECTANGLES[order];
  return {
    set(id, value) {
      if (id === 'order') order = value;
      since = null;
    },
    read() {
      const [width, height, squares] = rectangle();
      const ok =
        tilesExactly(width, height, squares) && new Set(squares.map((s) => s[2])).size === squares.length;
      return `${squares.length} different squares, ${width} by ${height}${ok ? ', covered exactly' : ', does not tile'}`;
    },
    draw(g, w, h, t, accent) {
      since ??= t;
      let key = order;
      let clock = still ? 1e3 : t - since;
      if (card) {
        const slot = Math.floor(t / 7);
        key = ORDERS[slot % ORDERS.length];
        clock = t - slot * 7;
      }
      const [width, height, squares] = RECTANGLES[key];
      const unit = Math.min((w * (card ? 0.86 : 0.9)) / width, (h * (card ? 0.86 : 0.9)) / height);
      const x0 = (w - width * unit) / 2;
      const y0 = (h - height * unit) / 2;
      const smallest = Math.min(...squares.map((q) => q[2]));
      const drop = [...squares.keys()].sort(
        (a, b) => squares[a][1] - squares[b][1] || squares[a][0] - squares[b][0],
      );
      drop.forEach((index, rank) => {
        const [x, y, side] = squares[index];
        const u = clamp((clock - rank * GAP) / FALL);
        if (u <= 0) return;
        const lift = (1 - ease(u)) * unit * 40;
        const px = x0 + x * unit;
        const py = y0 + y * unit - lift;
        const s = side * unit;
        g.globalAlpha = Math.min(1, u * 3);
        g.fillStyle = INK;
        g.globalAlpha *= 0.05 + 0.2 * (side / Math.max(...squares.map((q) => q[2])));
        g.fillRect(px, py, s, s);
        g.globalAlpha = Math.min(1, u * 3);
        g.strokeStyle = u < 1 || side === smallest ? accent : INK;
        g.lineWidth = card ? 1 : 1.6;
        g.strokeRect(px, py, s, s);
        if (!card && u >= 1 && s > 30) label(g, side, px + s / 2, py + s / 2 + 5, { size: 14, color: INK });
      });
      g.globalAlpha = 1;
      if (!card) {
        g.strokeStyle = LINE;
        g.lineWidth = 1;
        g.strokeRect(x0 - 5, y0 - 5, width * unit + 10, height * unit + 10);
      }
    },
  };
};
