import { DIM, INK, LINE, TAU, clamp, dot, mix, path, ring } from './kit/draw.js';

export const about = {
  label: 'A side profile of a shape and the rounds of stitches that make it, drawn as rings of dots',
  caption:
    'Each ring is one round of crochet, and each dot a stitch. Where the profile widens a round gains stitches, and where it narrows a round loses them.',
  controls: [
    { id: 'belly', type: 'range', label: 'Belly', min: 1, max: 4, step: 0.5, value: 3.5 },
    { id: 'waist', type: 'range', label: 'Waist', min: 0.5, max: 4, step: 0.5, value: 1.5 },
    { id: 'top', type: 'range', label: 'Top', min: 0.5, max: 4, step: 0.5, value: 2.5 },
  ],
};

const STITCHES_PER_CM = 3;
const ROWS_PER_CM = 3;
const HEIGHT_CM = 6;
const ROWS = HEIGHT_CM * ROWS_PER_CM;

/* Radius in cm at height u in 0..1, a smooth curve through the four knots. */
const profile = (knots) => (u) => {
  const at = [0, 0.35, 0.65, 1];
  const k = at.findIndex((x, i) => u <= at[i + 1] || i === 2);
  const v = clamp((u - at[k]) / (at[k + 1] - at[k]));
  return mix(knots[k], knots[k + 1], (1 - Math.cos(v * Math.PI)) / 2);
};

/* The project's stitch counts: a magic ring of 6, then each round from its radius, at most doubling or halving. */
const countRows = (radius) => {
  const counts = [6];
  for (let i = 1; i < ROWS; i++) {
    const ideal = Math.max(6, Math.round(TAU * Math.max(0.1, radius(i / (ROWS - 1))) * STITCHES_PER_CM));
    const prev = counts[i - 1];
    counts.push(
      Math.max(6, ideal > prev ? Math.min(ideal, prev * 2) : Math.max(ideal, prev - Math.floor(prev / 2))),
    );
  }
  return counts;
};

/* The stitches a round makes, spreading increases or decreases evenly around the previous round. */
const stitchTypes = (prev, total) => {
  const delta = total - prev;
  const out = [];
  if (delta >= 0) {
    let done = 0;
    for (let i = 0; i < prev; i++) {
      const wanted = Math.ceil(((i + 1) * delta) / prev);
      if (done < wanted) {
        done++;
        out.push('inc', 'inc');
      } else out.push('sc');
    }
  } else {
    let done = 0;
    for (let i = 0; i < prev;) {
      const wanted = Math.ceil(((i + 1) * -delta) / prev);
      if (done < wanted && i + 1 < prev) {
        done++;
        out.push('dec');
        i += 2;
      } else {
        out.push('sc');
        i++;
      }
    }
  }
  return out;
};

export default ({ card }) => {
  const knots = [0.7, 3.5, 1.5, 2.5];
  const names = { belly: 1, waist: 2, top: 3 };
  const rows = () => {
    const counts = countRows(profile(knots));
    return counts.map((n, i) => (i ? stitchTypes(counts[i - 1], n) : Array(6).fill('sc')));
  };
  const current = (t) => Math.floor(t * 1.1) % ROWS;
  let now = 0;
  return {
    set(id, value) {
      knots[names[id]] = value;
    },
    read() {
      const types = rows()[now];
      const count = (kind) => types.filter((s) => s === kind).length / (kind === 'inc' ? 2 : 1);
      const parts = [`${types.length} stitches`];
      if (count('inc')) parts.push(`${count('inc')} increases`);
      if (count('dec')) parts.push(`${count('dec')} decreases`);
      return `Round ${now + 1} of ${ROWS}: ${parts.join(', ')}`;
    },
    draw(g, w, h, t, accent) {
      if (card) knots.splice(0, 4, 0.7, 2.5 + 1.5 * Math.sin(t * 0.5), 1.4 + 0.8 * Math.cos(t * 0.4), 2.2);
      now = current(t);
      const all = rows();
      const radius = profile(knots);
      const side = card ? w * 0.34 : Math.min(w * 0.36, 250);
      const reach = Math.min(w - side - 10, h) / 2 - (card ? 14 : 6);
      const scale = Math.min((side / 2 - 6) / 4.2, (h * 0.8) / HEIGHT_CM);
      const px = side / 2;
      const bottom = h / 2 + (HEIGHT_CM * scale) / 2;
      const silhouette = Array.from({ length: 41 }, (_, i) => [i / 40, radius(i / 40)]);
      const edge = (sign) =>
        silhouette.map(([u, r]) => [px + sign * r * scale, bottom - u * HEIGHT_CM * scale]);
      path(g, [...edge(-1), ...edge(1).reverse()], INK, 2);
      for (let i = 0; i < ROWS; i++) {
        const y = bottom - (i / (ROWS - 1)) * HEIGHT_CM * scale;
        const r = i ? radius(i / (ROWS - 1)) : 2 / STITCHES_PER_CM;
        path(
          g,
          [
            [px - r * scale, y],
            [px + r * scale, y],
          ],
          i === now ? accent : LINE,
          i === now ? 2.2 : 1,
        );
      }
      const cx = side + 10 + (w - side - 10) / 2;
      const gap = reach / (ROWS + 0.5);
      all.forEach((types, i) => {
        const r = (i + 1.2) * gap;
        const on = i === now;
        if (on) ring(g, cx, h / 2, r, accent, 1);
        types.forEach((kind, k) => {
          const a = (k / types.length) * TAU - Math.PI / 2;
          const size = clamp(((TAU * r) / types.length) * 0.32, 0.9, 3.4);
          const [x, y] = [cx + r * Math.cos(a), h / 2 + r * Math.sin(a)];
          if (kind === 'dec') ring(g, x, y, size + 0.4, on ? accent : INK, 1.2);
          else dot(g, x, y, kind === 'inc' ? size * 1.25 : size, on ? accent : kind === 'inc' ? INK : DIM);
        });
      });
    },
  };
};
