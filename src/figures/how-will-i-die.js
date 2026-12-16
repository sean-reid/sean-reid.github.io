import { DIM, INK, clamp, dot, label, ring, still } from './kit/draw.js';

const CAUSES = [
  'Dementia and Alzheimer disease',
  'Cancer',
  'Other heart and circulatory diseases',
  'Ischaemic heart disease',
  'Stroke',
  'Lower respiratory infections',
  'Diabetes',
  'Interpersonal violence',
  'Other digestive diseases',
  'Chronic obstructive pulmonary disease',
];
/* Per country and sex, for ages 0, 5, ..., 85: four pairs of (cause, share in tenths of a percent), from the project's lookup. */
const SHARES = {
  USA: {
    f: [
      [0, 274, 1, 147, 2, 114, 3, 93],
      [0, 275, 1, 148, 2, 114, 3, 94],
      [0, 274, 1, 149, 2, 114, 3, 94],
      [0, 273, 1, 150, 2, 114, 3, 94],
      [0, 272, 1, 151, 2, 114, 3, 94],
      [0, 272, 1, 152, 2, 114, 3, 94],
      [0, 271, 1, 154, 2, 114, 3, 94],
      [0, 270, 1, 155, 2, 114, 3, 94],
      [0, 270, 1, 157, 2, 114, 3, 95],
      [0, 269, 1, 158, 2, 113, 3, 95],
      [0, 269, 1, 159, 2, 113, 3, 96],
      [0, 270, 1, 159, 2, 113, 3, 97],
      [0, 272, 1, 158, 2, 114, 3, 99],
      [0, 275, 1, 153, 2, 114, 3, 101],
      [0, 280, 1, 146, 2, 116, 3, 104],
      [0, 287, 1, 134, 2, 119, 3, 109],
      [0, 295, 2, 123, 1, 118, 3, 117],
      [0, 297, 3, 132, 2, 130, 1, 100],
    ],
    m: [
      [1, 179, 0, 159, 3, 142, 2, 100],
      [1, 180, 0, 160, 3, 143, 2, 101],
      [1, 181, 0, 159, 3, 143, 2, 101],
      [1, 181, 0, 158, 3, 143, 2, 101],
      [1, 182, 0, 158, 3, 143, 2, 101],
      [1, 184, 0, 158, 3, 144, 2, 101],
      [1, 185, 0, 158, 3, 145, 2, 102],
      [1, 187, 0, 158, 3, 146, 2, 102],
      [1, 190, 0, 158, 3, 148, 2, 102],
      [1, 192, 0, 158, 3, 149, 2, 102],
      [1, 195, 0, 158, 3, 151, 2, 101],
      [1, 197, 0, 160, 3, 152, 2, 101],
      [1, 198, 0, 163, 3, 154, 2, 100],
      [1, 195, 0, 168, 3, 156, 2, 100],
      [1, 189, 0, 175, 3, 158, 2, 101],
      [0, 184, 1, 178, 3, 162, 2, 103],
      [0, 191, 3, 170, 1, 164, 2, 106],
      [0, 194, 3, 184, 1, 147, 2, 112],
    ],
  },
  JPN: {
    f: [
      [1, 234, 0, 144, 2, 137, 4, 106],
      [1, 236, 0, 144, 2, 137, 4, 107],
      [1, 236, 0, 144, 2, 136, 4, 106],
      [1, 237, 0, 144, 2, 136, 4, 106],
      [1, 238, 0, 143, 2, 136, 4, 106],
      [1, 239, 0, 143, 2, 136, 4, 106],
      [1, 241, 0, 142, 2, 136, 4, 106],
      [1, 242, 0, 142, 2, 135, 4, 106],
      [1, 243, 0, 141, 2, 135, 4, 106],
      [1, 244, 0, 141, 2, 135, 4, 106],
      [1, 244, 0, 140, 2, 135, 4, 106],
      [1, 243, 0, 139, 2, 135, 4, 107],
      [1, 240, 0, 138, 2, 135, 4, 108],
      [1, 236, 0, 137, 2, 136, 4, 110],
      [1, 229, 2, 137, 0, 135, 4, 113],
      [1, 219, 2, 138, 0, 131, 4, 119],
      [1, 206, 2, 140, 4, 128, 0, 125],
      [1, 190, 4, 142, 2, 142, 0, 115],
    ],
    m: [
      [1, 309, 5, 96, 2, 86, 4, 85],
      [1, 309, 5, 96, 2, 86, 4, 85],
      [1, 310, 5, 96, 2, 86, 4, 85],
      [1, 310, 5, 96, 2, 86, 4, 85],
      [1, 311, 5, 96, 2, 86, 4, 85],
      [1, 312, 5, 95, 2, 86, 4, 85],
      [1, 314, 5, 95, 2, 86, 4, 85],
      [1, 316, 5, 94, 2, 86, 4, 85],
      [1, 317, 5, 94, 4, 85, 2, 85],
      [1, 320, 5, 93, 4, 85, 2, 85],
      [1, 322, 5, 93, 4, 85, 2, 84],
      [1, 325, 5, 93, 4, 85, 2, 83],
      [1, 326, 5, 94, 4, 86, 2, 82],
      [1, 325, 5, 96, 4, 87, 2, 82],
      [1, 318, 5, 100, 4, 89, 2, 83],
      [1, 306, 5, 107, 4, 93, 2, 84],
      [1, 288, 5, 117, 4, 99, 2, 87],
      [1, 265, 5, 133, 4, 107, 2, 91],
    ],
  },
  MEX: {
    f: [
      [3, 264, 6, 119, 1, 91, 2, 67],
      [3, 267, 6, 120, 1, 93, 2, 68],
      [3, 266, 6, 121, 1, 93, 2, 68],
      [3, 266, 6, 121, 1, 93, 2, 68],
      [3, 266, 6, 121, 1, 94, 2, 68],
      [3, 266, 6, 122, 1, 94, 2, 68],
      [3, 265, 6, 122, 1, 95, 2, 68],
      [3, 265, 6, 123, 1, 96, 2, 68],
      [3, 265, 6, 124, 1, 96, 2, 68],
      [3, 265, 6, 124, 1, 95, 2, 68],
      [3, 266, 6, 125, 1, 94, 2, 68],
      [3, 267, 6, 125, 1, 92, 2, 68],
      [3, 271, 6, 125, 1, 88, 2, 69],
      [3, 276, 6, 123, 1, 84, 2, 70],
      [3, 285, 6, 120, 1, 78, 2, 71],
      [3, 296, 6, 115, 2, 73, 1, 70],
      [3, 313, 6, 105, 2, 75, 4, 71],
      [3, 333, 6, 92, 2, 77, 4, 74],
    ],
    m: [
      [3, 231, 6, 102, 1, 100, 7, 58],
      [3, 235, 6, 104, 1, 101, 7, 57],
      [3, 235, 6, 104, 1, 101, 8, 57],
      [3, 236, 6, 105, 1, 101, 8, 58],
      [3, 238, 6, 106, 1, 102, 8, 58],
      [3, 241, 6, 108, 1, 103, 8, 59],
      [3, 244, 6, 109, 1, 104, 8, 59],
      [3, 247, 6, 111, 1, 105, 8, 60],
      [3, 250, 6, 112, 1, 107, 8, 60],
      [3, 252, 6, 114, 1, 108, 8, 60],
      [3, 256, 6, 114, 1, 109, 8, 59],
      [3, 259, 6, 114, 1, 110, 8, 59],
      [3, 264, 6, 112, 1, 111, 9, 58],
      [3, 269, 1, 110, 6, 109, 9, 62],
      [3, 277, 1, 107, 6, 104, 9, 66],
      [3, 286, 1, 102, 6, 97, 9, 72],
      [3, 301, 1, 93, 6, 86, 9, 78],
      [3, 317, 9, 84, 1, 82, 6, 74],
    ],
  },
};

const COUNTRIES = { 'United States': 'USA', Japan: 'JPN', Mexico: 'MEX' };
const SHADES = [1, 0.85, 0.6, 0.4];

export const about = {
  label: 'One hundred dots grouped by the cause of death of people of the chosen age, sex and country',
  caption:
    "Of every hundred people of this age, sex and country, each dot is one who eventually dies of the cause beside it. Only the four most common causes are listed, from the project's projections.",
  controls: [
    { id: 'age', type: 'range', label: 'Age', min: 0, max: 85, step: 5, value: 40 },
    { id: 'sex', type: 'choice', label: 'Sex', options: ['Female', 'Male'], value: 'Female' },
    {
      id: 'country',
      type: 'choice',
      label: 'Country',
      options: Object.keys(COUNTRIES),
      value: 'United States',
    },
  ],
};

/* The four listed causes with their share, and the rest as one more row. */
function cohort(country, sex, age) {
  const row = SHARES[country][sex][age / 5];
  const shown = [0, 2, 4, 6].map((i) => ({ name: CAUSES[row[i]], share: row[i + 1] / 1000 }));
  const rest = 1 - shown.reduce((sum, c) => sum + c.share, 0);
  return [...shown, { name: 'Everything else', share: rest }];
}

/* Whole dots out of 100 for each row, by largest remainder. */
function dotsFor(rows) {
  const counts = rows.map((r) => Math.floor(r.share * 100));
  const order = rows
    .map((r, i) => i)
    .sort((a, b) => ((rows[b].share * 100) % 1) - ((rows[a].share * 100) % 1));
  for (let k = 0; counts.reduce((a, b) => a + b) < 100; k++) counts[order[k % rows.length]]++;
  return counts;
}

export default ({ card }) => {
  let state = { age: 40, sex: 'f', country: 'USA' };
  let since = null;
  const rows = () => cohort(state.country, state.sex, state.age);
  return {
    set(id, value) {
      if (id === 'age') state.age = value;
      if (id === 'sex') state.sex = value === 'Male' ? 'm' : 'f';
      if (id === 'country') state.country = COUNTRIES[value];
      since = null;
    },
    read() {
      const [top] = rows();
      return `${Math.round(top.share * 100)} in 100 die of ${top.name[0].toLowerCase() + top.name.slice(1)}`;
    },
    draw(g, w, h, t, accent) {
      since ??= t;
      const data = card ? cohort('USA', 'f', 5 * (2 + (Math.floor(t / 2.5) % 15))) : rows();
      const counts = dotsFor(data);
      const wide = w > 560 && !card;
      const grid = wide
        ? Math.min(h * 0.86, w * 0.42)
        : card
          ? Math.min(w * 0.8, h * 0.9)
          : Math.min(w, h * 0.5);
      const left = wide ? w * 0.04 : (w - grid) / 2;
      const top = card ? (h - grid) / 2 : wide ? (h - grid) / 2 : 6;
      const pitch = grid / 10;
      const reveal = card || still ? 100 : (t - since) * 160;
      let row = 0;
      let used = 0;
      for (let i = 0; i < 100; i++) {
        while (i >= used + counts[row]) used += counts[row++];
        const x = left + (i % 10) * pitch + pitch / 2;
        const y = top + Math.floor(i / 10) * pitch + pitch / 2;
        const radius = Math.min(pitch * 0.32, 10) * clamp(reveal - i, 0, 1);
        g.globalAlpha = row === 0 || row === 4 ? 1 : SHADES[row];
        if (row === 4) ring(g, x, y, radius * 0.8, DIM, 1.4);
        else dot(g, x, y, radius, row === 0 ? accent : INK);
      }
      g.globalAlpha = 1;
      if (card) return;
      const size = 16;
      const listX = wide ? left + grid + w * 0.06 : 8;
      const listY = wide ? (h - 5 * 40) / 2 + 20 : top + grid + 34;
      data.forEach((c, i) => {
        const y = listY + i * (wide ? 40 : 30);
        g.globalAlpha = i === 0 || i === 4 ? 1 : SHADES[i];
        if (i === 4) ring(g, listX + 6, y - 5, 5, DIM, 1.4);
        else dot(g, listX + 6, y - 5, 6, i === 0 ? accent : INK);
        g.globalAlpha = 1;
        label(g, `${counts[i]}`, listX + 36, y, {
          size,
          align: 'right',
          color: i === 0 ? accent : INK,
        });
        label(g, c.name, listX + 46, y, { size, align: 'left', color: i === 0 ? INK : DIM });
      });
    },
  };
};
