import { INK, DIM, LINE, still, clamp, ease, label, path, dot, ring } from './kit/draw.js';

/* Moves in units of the side, as [row, column] from the center. */
const ARM = [-1, 0];
const TURNS = [
  { move: [0, -1], blocks: [[-1, -1]] },
  { move: [0, 1], blocks: [[-1, 1]] },
  {
    move: [1, 0],
    blocks: [
      [1, -1],
      [1, 1],
    ],
  },
];

export const about = {
  label: 'A plus on a grid: a center, its four arms, and the corners they threaten',
  caption:
    'The position starts with the center and one arm already in place, and the four diagonal points empty.',
  height: 440,
  controls: [
    { id: 'next', type: 'button', label: 'Next move' },
    { id: 'again', type: 'button', label: 'Start over' },
    { id: 'side', type: 'choice', label: 'Side of the plus', options: ['1', '2', '3'], value: '1' },
  ],
};

export default () => {
  let side = 1;
  let step = 0;
  let since = null;
  const texts = [
    'The first player holds a center and one arm',
    'A second arm makes three corners of a square',
    'The second player has to block the fourth',
    'The opposite arm does it again',
    'Another forced block',
    'The last arm threatens two squares at once',
    'One block leaves the other, and the first player wins',
  ];
  return {
    set(id, value) {
      if (id === 'next') step = (step + 1) % texts.length;
      else step = 0;
      if (id === 'side') side = Number(value);
      since = null;
    },
    read: () => texts[step],
    draw(g, w, h, t, accent) {
      since ??= t;
      const fresh = still ? 1 : ease((t - since) / 0.35);
      const n = 7;
      const cell = Math.min(w, h) / n;
      const at = ([r, c], k = side) => [w / 2 + c * k * cell, h / 2 + r * k * cell];
      for (let r = -3; r <= 3; r++) for (let c = -3; c <= 3; c++) dot(g, ...at([r, c], 1), 2, '#5d635c');

      const square = ([r, c], color, width) =>
        path(
          g,
          [
            [0, 0],
            [r, 0],
            [r, c],
            [0, c],
            [0, 0],
          ].map((p) => at(p)),
          color,
          width,
        );
      const mine = [[0, 0], ARM, ...TURNS.slice(0, Math.ceil(step / 2)).map((turn) => turn.move)];
      const theirs = TURNS.slice(0, Math.floor(step / 2)).map((turn) => turn.blocks[0]);
      const turn = step % 2 ? TURNS[(step - 1) / 2] : null;
      for (const b of turn?.blocks ?? []) {
        square(b, accent, 2);
        ring(g, ...at(b), cell * 0.28, accent, 2);
      }
      if (step === 6) square([1, 1], accent, 5);

      const radius = cell * 0.3;
      mine.forEach((p, i) =>
        dot(g, ...at(p), radius * (turn && i === mine.length - 1 ? clamp(fresh) : 1), accent),
      );
      if (step === 6) dot(g, ...at([1, 1]), radius * clamp(fresh), accent);
      theirs.forEach((p, i) =>
        dot(g, ...at(p), radius * (!turn && i === theirs.length - 1 ? clamp(fresh) : 1), INK),
      );
      if (step === 0) label(g, 'center', at([0, 0])[0], h / 2 + cell * 0.3 + 22, { size: 15, color: DIM });
    },
  };
};
