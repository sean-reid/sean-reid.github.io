import { INK, DIM, LINE, still, mix, ease, rnd, label, path } from './kit/draw.js';

export const about = {
  label: 'A budget drawn as a row of strokes, with some spent and some held',
  caption:
    'The gateway holds the most a request could cost, and keeps only the real cost when the reply arrives. The budget and the costs here are invented.',
  height: 240,
  controls: [
    { id: 'send', type: 'button', label: 'Send a request' },
    { id: 'again', type: 'button', label: 'Start over' },
    { id: 'most', type: 'range', label: 'Most a request could cost, in cents', min: 4, max: 40, value: 18 },
  ],
};

const BUDGET = 100;

export default () => {
  let most = 18;
  let spent, sent, request, refused;
  const reset = () => {
    spent = 0;
    sent = 0;
    request = null;
    refused = false;
  };
  const settle = () => {
    if (request) spent += request.cost;
    request = null;
  };
  reset();
  return {
    set(id, value) {
      if (id === 'again') reset();
      if (id === 'most') {
        most = value;
        refused = false;
      }
      if (id === 'send') {
        settle();
        refused = spent + most > BUDGET;
        if (!refused)
          request = {
            held: most,
            cost: Math.max(1, Math.round(most * mix(0.2, 0.8, rnd(sent++ + 5)))),
            since: null,
          };
      }
    },
    read() {
      if (refused) return `Not sent: it could cost ${most}¢, and ${BUDGET - spent}¢ is left`;
      if (request)
        return `Held ${request.held}¢, cost ${request.cost}¢, so ${BUDGET - spent - request.cost}¢ is left`;
      return `${BUDGET - spent}¢ left`;
    },
    draw(g, w, h, t, accent) {
      const gap = w / BUDGET;
      const top = h * 0.3;
      const bottom = h * 0.72;
      let held = 0;
      if (request) {
        request.since ??= t;
        const age = t - request.since;
        held = still
          ? request.cost
          : mix(request.held * ease(age / 0.4), request.cost, ease((age - 1.2) / 0.8));
      }
      for (let i = 0; i < BUDGET; i++) {
        const x = (i + 0.5) * gap;
        const used = i < spent;
        const kept = !used && request && i < spent + request.cost && i < spent + held;
        const waiting = !used && !kept && i < spent + held;
        const tall = used || kept || waiting;
        path(
          g,
          [
            [x, tall ? top : h * 0.44],
            [x, tall ? bottom : h * 0.58],
          ],
          used || kept ? accent : waiting ? INK : LINE,
          Math.min(3, gap * 0.5),
        );
      }
      const from = (spent + (request?.cost ?? 0)) * gap;
      const to = Math.min(w, from + most * gap);
      path(
        g,
        [
          [from, h * 0.18],
          [to, h * 0.18],
        ],
        refused ? INK : DIM,
        2,
      );
      label(g, 'next', Math.min(from, w - 40), h * 0.18 - 10, {
        size: 15,
        align: 'left',
        color: refused ? INK : DIM,
      });
      label(g, 'spent', 0, h - 10, { size: 15, align: 'left', color: accent });
      label(g, '$1.00', w, h - 10, { size: 15, align: 'right', color: DIM });
    },
  };
};
