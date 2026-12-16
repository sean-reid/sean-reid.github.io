import { INK, LINE, dot, label, path, ring, rnd } from './kit/draw.js';

export const about = {
  label: 'Wi-Fi access points as overlapping circles, each tinted by the channel it was assigned',
  caption:
    'Circles that overlap cannot share a channel. The channels are 1, 6 and 11, assigned by greedy graph coloring, and a bright line marks a pair that still had to share one.',
  controls: [
    { id: 'range', type: 'range', label: 'Range, percent', min: 20, max: 100, value: 55 },
    { id: 'shuffle', type: 'button', label: 'Move access points' },
  ],
};

const CHANNELS = [1, 6, 11];
const TINTS = [INK, '#a3c9a8', '#c9ab7c'];

/* Nodes are access points and two are joined when their circles overlap, as in the project's interference graph. */
function overlaps(points, radius) {
  const edges = [];
  for (let i = 0; i < points.length; i++)
    for (let j = i + 1; j < points.length; j++)
      if (Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]) < 2 * radius)
        edges.push([i, j]);
  return edges;
}

/* DSATUR: color the node whose neighbors use the most distinct channels, ties by degree. A channel no neighbor
   uses is taken if there is one, otherwise the channel the fewest neighbors use. */
function dsatur(count, edges) {
  const near = Array.from({ length: count }, () => []);
  for (const [a, b] of edges) {
    near[a].push(b);
    near[b].push(a);
  }
  const color = Array(count).fill(-1);
  const used = (n) => near[n].map((m) => color[m]).filter((c) => c >= 0);
  for (let done = 0; done < count; done++) {
    const [node] = color
      .map((c, n) => [n, c])
      .filter(([, c]) => c < 0)
      .sort(
        ([a], [b]) =>
          new Set(used(b)).size - new Set(used(a)).size || near[b].length - near[a].length || a - b,
      )[0];
    const taken = used(node);
    const count = (c) => taken.filter((x) => x === c).length;
    color[node] = CHANNELS.map((_, c) => c).sort((a, b) => count(a) - count(b) || a - b)[0];
  }
  return color;
}

export default ({ card }) => {
  let range = 55;
  let seed = 1;
  return {
    set(id, value) {
      if (id === 'range') range = value;
      else seed++;
    },
    read() {
      return this.summary;
    },
    summary: '',
    draw(g, w, h, t, accent) {
      const cols = card ? 4 : w > 600 ? 5 : 3;
      const rows = card ? 2 : 3;
      const reach = (card ? 0.2 : 0.16) * Math.min(w, h);
      const margin = card ? 10 : reach + 3;
      const cell = card
        ? [(w - 2 * margin) / cols, (h - 2 * margin) / rows]
        : [Math.min((w - 2 * margin) / cols, reach * 1.7), Math.min((h - 2 * margin) / rows, reach * 1.3)];
      const origin = [(w - cols * cell[0]) / 2, (h - rows * cell[1]) / 2];
      const points = Array.from({ length: cols * rows }, (_, i) => [
        origin[0] + ((i % cols) + 0.15 + 0.7 * rnd(seed * 50 + i)) * cell[0],
        origin[1] + (Math.floor(i / cols) + 0.15 + 0.7 * rnd(seed * 50 + i + 99)) * cell[1],
      ]);
      const shown = card ? 72 + 28 * Math.sin(t * 0.6) : range;
      const radius = (shown / 100) * reach;
      const edges = overlaps(points, radius);
      const color = dsatur(points.length, edges);
      const clashes = edges.filter(([a, b]) => color[a] === color[b]);
      this.summary = clashes.length
        ? `${clashes.length} overlapping ${clashes.length === 1 ? 'pair shares' : 'pairs share'} a channel`
        : `${points.length} access points, no pair shares a channel`;
      points.forEach(([x, y], i) => {
        g.globalAlpha = 0.07;
        dot(g, x, y, radius, TINTS[color[i]]);
        g.globalAlpha = 1;
        ring(g, x, y, radius, TINTS[color[i]], 1.2);
      });
      for (const [a, b] of edges) {
        const clash = color[a] === color[b];
        path(g, [points[a], points[b]], clash ? accent : LINE, clash ? 2.6 : 1);
      }
      points.forEach(([x, y], i) => {
        const clash = clashes.some((e) => e.includes(i));
        dot(g, x, y, card ? 4 : 14, TINTS[color[i]]);
        if (clash && !card) ring(g, x, y, 19, accent, 2);
        if (!card)
          label(g, String(CHANNELS[color[i]]), x, y + 5, { size: 14, color: '#0b0d0c', weight: 700 });
      });
    },
  };
};
