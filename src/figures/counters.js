import { INK, DIM, LINE, label, path, dot } from './kit/draw.js';

const PROGRAM = ['1. If A is 0, stop. Otherwise take 1 from A.', '2. Add 1 to B. Go to line 1.'];

export const about = {
  label: 'A record of a two-counter program, one column for each step',
  caption:
    'Each column records one step: the line about to run, A above and B below. The columns together are the whole run, and checking it only means comparing each column with the one before.',
  height: 400,
  controls: [
    { id: 'step', type: 'button', label: 'Step' },
    { id: 'again', type: 'button', label: 'Start over' },
    { id: 'start', type: 'range', label: 'Starting value of A', min: 1, max: 5, value: 3 },
  ],
};

export default () => {
  let start = 3;
  let run = [];
  let stopped = false;
  const reset = () => {
    run = [{ line: 1, a: start, b: 0 }];
    stopped = false;
  };
  const step = () => {
    const { line, a, b } = run.at(-1);
    if (line === 2) run.push({ line: 1, a, b: b + 1 });
    else if (a > 0) run.push({ line: 2, a: a - 1, b });
    else stopped = true;
  };
  reset();
  return {
    set(id, value) {
      if (id === 'step') step();
      else {
        if (id === 'start') start = value;
        reset();
      }
    },
    read() {
      const { line, a, b } = run.at(-1);
      return stopped
        ? `Stopped after ${run.length} steps, with A ${a} and B ${b}`
        : `Line ${line} is next, with A ${a} and B ${b}`;
    },
    draw(g, w, h, t, accent) {
      const now = run.at(-1);
      const columns = 2 * start + 1;
      const gap = Math.min(64, (w - 26) / columns);
      const left = w < 500 ? 0 : (w - 26 - gap * columns) / 2;
      PROGRAM.forEach((text, i) =>
        label(g, text, left, 18 + i * 28, {
          size: w < 500 ? 15 : 19,
          align: 'left',
          color: !stopped && now.line === i + 1 ? INK : DIM,
        }),
      );
      const bead = Math.min(22, gap * 0.8, (h - 150) / 11);
      const middle = 90 + (h - 120) / 2;
      const x = (i) => left + 26 + gap * (i + 0.5);
      path(
        g,
        [
          [left + 20, middle],
          [left + 26 + gap * columns, middle],
        ],
        LINE,
        1.5,
      );
      label(g, 'A', left, middle - 12, { size: 17, align: 'left', color: DIM });
      label(g, 'B', left, middle + 26, { size: 17, align: 'left', color: DIM });
      run.forEach(({ line, a, b }, i) => {
        const latest = i === run.length - 1;
        g.globalAlpha = latest ? 1 : 0.55;
        for (let k = 0; k < a; k++) dot(g, x(i), middle - bead * (k + 0.8), bead * 0.4, INK);
        for (let k = 0; k < b; k++) dot(g, x(i), middle + bead * (k + 0.8), bead * 0.4, accent);
        g.globalAlpha = 1;
        const end = latest && stopped;
        label(g, end ? 'stop' : line, x(i), h - 6, { size: 15, color: end ? accent : latest ? INK : DIM });
      });
    },
  };
};
