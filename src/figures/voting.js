import { DIM, INK, TAU, dot, label, mix, path } from './kit/draw.js';

const ORDERS = ['ABC', 'ACB', 'BAC', 'BCA', 'CAB', 'CBA'];

export const about = {
  label: 'Three candidates with an arrow from the winner to the loser of each pairing',
  caption:
    'Each arrow runs from the candidate that most voters prefer. When the arrows form a loop, every candidate loses to another one.',
  controls: [
    { id: '0', type: 'choice', label: 'First voter', options: ORDERS, value: 'ABC' },
    { id: '1', type: 'choice', label: 'Second voter', options: ORDERS, value: 'BCA' },
    { id: '2', type: 'choice', label: 'Third voter', options: ORDERS, value: 'CAB' },
  ],
};

export default ({ card }) => {
  const voters = ['ABC', 'BCA', 'CAB'];
  const beats = (a, b) => voters.filter((v) => v.indexOf(a) < v.indexOf(b)).length >= 2;
  const wins = (a) => [...'ABC'].filter((b) => b !== a && beats(a, b)).length;
  return {
    set(id, value) {
      voters[id] = value;
    },
    read() {
      const winner = [...'ABC'].find((a) => wins(a) === 2);
      return winner ? `${winner} beats both of the others` : 'A loop: nobody beats both of the others';
    },
    draw(g, w, h, t, accent) {
      const r = h * (card ? 0.32 : 0.34);
      const at = (i) => [
        w / 2 + r * 1.15 * Math.cos((i * TAU) / 3 - TAU / 4),
        h * 0.58 + r * Math.sin((i * TAU) / 3 - TAU / 4),
      ];
      const loop = !'ABC'.split('').some((a) => wins(a) === 2);
      const color = loop ? accent : INK;
      const inset = card ? 0.2 : 0.17;
      for (const [i, j] of [
        [0, 1],
        [1, 2],
        [2, 0],
      ]) {
        const [from, to] = beats('ABC'[i], 'ABC'[j]) ? [at(i), at(j)] : [at(j), at(i)];
        const p = (u) => [mix(from[0], to[0], u), mix(from[1], to[1], u)];
        const [x, y] = p(1 - inset);
        const q = Math.atan2(to[1] - from[1], to[0] - from[0]);
        const s = card ? 9 : 15;
        path(g, [p(inset), [x, y]], color, card ? 2 : 3);
        path(
          g,
          [
            [x - s * Math.cos(q - 0.5), y - s * Math.sin(q - 0.5)],
            [x, y],
            [x - s * Math.cos(q + 0.5), y - s * Math.sin(q + 0.5)],
          ],
          color,
          card ? 2 : 3,
        );
        if (!card) dot(g, ...p(mix(inset, 1 - inset, (t * 0.35) % 1)), 4, color);
      }
      [...'ABC'].forEach((name, i) => {
        const [x, y] = at(i);
        dot(g, x, y, card ? 9 : 26, wins(name) === 2 ? accent : card ? INK : '#262b27');
        if (!card)
          label(g, name, x, y + 8, {
            size: 24,
            color: wins(name) === 2 ? '#0b0d0c' : wins(name) ? INK : DIM,
          });
      });
    },
  };
};
