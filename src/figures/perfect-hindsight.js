import { DIM, LINE, clamp, dot, label, many, path, rnd } from './kit/draw.js';

export const about = {
  label:
    'Small price paths drawn faintly, and a bright line that hops each day to whichever stock rises most',
  caption:
    'The prices are generated random daily moves, not market data. Each day the dollar jumps into the stock about to rise most that day, and the gains compound, so the bright line leaves every single stock behind.',
  height: 360,
  controls: [
    { id: 'day', type: 'range', label: 'Day', min: 0, max: 60, value: 24 },
    { id: 'pool', type: 'choice', label: 'Stocks to choose from', options: ['3', '6', '12'], value: '6' },
  ],
};

const DAYS = 60;
const STOCKS = 12;
const VOLATILITY = 0.018;
const move = (day, stock) => {
  const n = day * STOCKS + stock;
  return ((rnd(n * 4 + 1) + rnd(n * 4 + 2) + rnd(n * 4 + 3) + rnd(n * 4 + 4) - 2) / 0.577) * VOLATILITY;
};

/* Price of each stock, and the dollar that hops to the day's best stock, for every day up to DAYS. */
function simulate(pool) {
  const prices = many(pool - 1, (_, s) => [1]);
  const hops = [{ wealth: 1, best: -1, options: [] }];
  for (let day = 0; day < DAYS; day++) {
    const rises = prices.map((_, s) => move(day, s));
    prices.forEach((p, s) => p.push(p[day] * (1 + rises[s])));
    const best = rises.indexOf(Math.max(...rises));
    const before = hops[day].wealth;
    hops.push({
      wealth: before * (1 + rises[best]),
      best,
      rise: rises[best],
      options: rises.map((r) => before * (1 + r)),
    });
  }
  return { prices, hops };
}

export default ({ card }) => {
  let pool = 6;
  let day = 24;
  let world = simulate(pool);
  return {
    set(id, value) {
      if (id === 'day') day = value;
      if (id === 'pool') {
        pool = Number(value);
        world = simulate(pool);
      }
    },
    read() {
      if (!day) return 'A dollar on day 0, before any stock has moved';
      const { wealth, rise } = world.hops[day];
      const held = Math.max(...world.prices.map((p) => p[day]));
      return `Day ${day}: the best stock rose ${(rise * 100).toFixed(1)}%. Hopping makes $${wealth.toFixed(2)}, the best single stock $${held.toFixed(2)}`;
    },
    draw(g, w, h, t, accent) {
      const top = Math.log(world.hops[DAYS].wealth) * 1.08;
      const shown = card ? Math.floor(clamp(((t * 5) % (DAYS + 14)) / DAYS) * DAYS) : day;
      const [left, right, up, down] = card ? [10, w - 10, 12, h - 12] : [48, w - 16, 20, h - 44];
      const X = (d) => left + (d / DAYS) * (right - left);
      const Y = (v) => down - (Math.log(v) / top) * (down - up);
      path(
        g,
        [
          [left, Y(1)],
          [right, Y(1)],
        ],
        LINE,
        1.2,
      );
      if (!card) {
        for (let v = 1; Math.log(v) < top; v *= 2)
          label(g, `$${v}`, left - 10, Y(v) + 5, { size: 14, color: DIM, align: 'right' });
        label(g, 'day 0', left, h - 12, { size: 14, color: DIM, align: 'left' });
        label(g, `day ${DAYS}`, right, h - 12, { size: 14, color: DIM, align: 'right' });
      }
      g.globalAlpha = 0.6;
      for (const prices of world.prices)
        path(
          g,
          prices.slice(0, shown + 1).map((p, d) => [X(d), Y(p)]),
          DIM,
          card ? 1 : 1.3,
        );
      g.globalAlpha = 1;
      const hops = world.hops.slice(0, shown + 1);
      for (const [d, hop] of hops.entries())
        hop.options.forEach((value, s) => s !== hop.best && dot(g, X(d), Y(value), card ? 1.4 : 2.2, DIM));
      path(
        g,
        hops.map((hop, d) => [X(d), Y(hop.wealth)]),
        accent,
        card ? 2 : 2.8,
      );
      dot(g, X(shown), Y(hops[shown].wealth), card ? 3.5 : 5.5, accent);
    },
  };
};
