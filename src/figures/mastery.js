import { DIM, INK, LINE, TAU, dot, ease, label, path, ring, still } from './kit/draw.js';

export const about = {
  label: 'Two skills drawn as shapes on 19 spokes, one spoke for each axis the skills were scored on',
  caption:
    'Each spoke is one of the 19 axes, scored from 0 at the centre to 10 at the rim. The two skills in each pair have nearly the same weighted total and very different shapes.',
  controls: [
    {
      id: 'pair',
      type: 'choice',
      label: 'Pair',
      options: ['Mathematics and Parkour', 'Go and Calcio Storico', 'Diplomacy and Static Apnea'],
      value: 'Mathematics and Parkour',
    },
    { id: 'show', type: 'choice', label: 'Show', options: ['Both', 'First', 'Second'], value: 'Both' },
  ],
};

const AXES = [
  'Competence',
  'Mastery',
  'Feedback',
  'Failure',
  'Cognitive',
  'Physical',
  'Prerequisites',
  'Measurable',
  'Perishable',
  'Precision',
  'Ambiguity',
  'Instruction',
  'Environment',
  'Multitask',
  'Plateaus',
  'Evolution',
  'Observable',
  'Luck',
  'Social',
];
const WEIGHTS = [
  0.06, 0.08, 0.05, 0.04, 0.07, 0.05, 0.05, 0.04, 0.05, 0.06, 0.04, 0.05, 0.04, 0.06, 0.06, 0.03, 0.05, 0.04,
  0.03,
];
/* Scores from the project's skill files, in the order of AXES. */
const SKILLS = {
  'Pure Mathematics': [7, 10, 9, 3, 10, 0, 9, 3, 4, 10, 7, 7, 2, 7, 8, 3, 1, 3, 3],
  Parkour: [4, 8, 1, 9, 7, 9, 2, 5, 6, 9, 4, 4, 10, 7, 6, 5, 9, 3, 3],
  Go: [4, 10, 3, 2, 10, 1, 2, 9, 5, 8, 3, 5, 1, 7, 8, 6, 2, 1, 2],
  'Calcio Storico': [5, 6, 1, 9, 5, 10, 3, 5, 5, 3, 5, 4, 3, 7, 4, 2, 10, 3, 8],
  Diplomacy: [3, 6, 4, 2, 7, 1, 1, 3, 3, 4, 8, 2, 8, 8, 5, 1, 6, 4, 10],
  'Static Apnea': [4, 7, 1, 7, 5, 5, 3, 10, 6, 3, 1, 5, 2, 3, 7, 2, 7, 2, 2],
};
const PAIRS = {
  'Mathematics and Parkour': ['Pure Mathematics', 'Parkour'],
  'Go and Calcio Storico': ['Go', 'Calcio Storico'],
  'Diplomacy and Static Apnea': ['Diplomacy', 'Static Apnea'],
};
const total = WEIGHTS.reduce((a, b) => a + b, 0);
const composite = (name) =>
  Math.round((SKILLS[name].reduce((sum, v, i) => sum + v * WEIGHTS[i], 0) / total) * 100) / 10 / 10;

export default ({ card }) => {
  let pair = PAIRS['Mathematics and Parkour'];
  let show = 'Both';
  let changed = null;
  let fresh = false;
  const shown = () => (show === 'Both' ? pair : [pair[show === 'First' ? 0 : 1]]);
  return {
    set(id, value) {
      if (id === 'pair') pair = PAIRS[value];
      else show = value;
      fresh = true;
    },
    read() {
      const names = shown();
      const totals = names.map((n) => `${n} ${composite(n).toFixed(1)}`).join(', ');
      if (names.length === 2) {
        const gap = AXES.map((_, i) => Math.abs(SKILLS[names[0]][i] - SKILLS[names[1]][i]));
        const i = gap.indexOf(Math.max(...gap));
        return `${totals}. Widest gap is ${AXES[i]}, ${SKILLS[names[0]][i]} against ${SKILLS[names[1]][i]}.`;
      }
      const best = SKILLS[names[0]].indexOf(Math.max(...SKILLS[names[0]]));
      return `${totals}. Highest on ${AXES[best]}, ${SKILLS[names[0]][best]}.`;
    },
    draw(g, w, h, t, accent) {
      if (fresh) [fresh, changed] = [false, t];
      const grow = still || card || changed === null ? 1 : ease((t - changed) / 0.7);
      const top = card ? 0 : 56;
      const R = Math.min(w * (card ? 0.4 : 0.3), (h - top - 20) / 2);
      const [cx, cy] = [w / 2, top + (h - top) / 2];
      const at = (i, r) => [
        cx + r * Math.cos((i / 19) * TAU - TAU / 4),
        cy + r * Math.sin((i / 19) * TAU - TAU / 4),
      ];
      ring(g, cx, cy, R, LINE, 1);
      ring(g, cx, cy, R / 2, LINE, 0.8);
      AXES.forEach((_, i) => path(g, [at(i, 0), at(i, R)], LINE, 0.8));
      const names = card ? pair : shown();
      const colors = names.length === 2 ? [INK, accent] : [accent];
      names.forEach((name, k) => {
        const wobble = card ? 0.94 + 0.06 * Math.sin(t * 0.8 + k * 2) : 1;
        const pts = SKILLS[name].map((v, i) => at(i, (v / 10) * R * grow * wobble));
        path(g, [...pts, pts[0]], colors[k], card ? 1.6 : 2);
        if (!card) pts.forEach(([x, y]) => dot(g, x, y, 3.5, colors[k]));
      });
      if (card) return;
      names.forEach((name, k) => {
        dot(g, 6, 14 + k * 24, 5, colors[k]);
        label(g, `${name} ${composite(name).toFixed(1)}`, 18, 19 + k * 24, { size: 16, align: 'left' });
      });
      if (names.length === 2) {
        const gap = AXES.map((_, i) => [Math.abs(SKILLS[names[0]][i] - SKILLS[names[1]][i]), i]).sort(
          (a, b) => b[0] - a[0],
        );
        const marked = [];
        for (const [, i] of gap.slice(0, 4)) {
          const [x, y] = at(i, R + 12);
          const side = Math.cos((i / 19) * TAU - TAU / 4);
          const align = side > 0.3 ? 'left' : side < -0.3 ? 'right' : 'center';
          g.font = '500 14px sans-serif';
          const width = g.measureText(AXES[i]).width;
          const left = align === 'left' ? x : align === 'right' ? x - width : x - width / 2;
          if (
            left < 2 ||
            left + width > w - 10 ||
            marked.some(([a, b, at]) => left < b + 6 && left + width > a - 6 && Math.abs(y - at) < 18)
          )
            continue;
          marked.push([left, left + width, y]);
          label(g, AXES[i], x, y + 5 + (Math.sin((i / 19) * TAU - TAU / 4) > 0.5 ? 10 : 0), {
            size: 14,
            color: DIM,
            align,
          });
        }
      }
    },
  };
};
