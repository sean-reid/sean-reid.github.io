import { DIM, INK, LINE, clamp, dot, label, path } from './kit/draw.js';

export const about = {
  height: 340,
  label:
    'Seven cable landing sites joined by submarine cables, with the shortest route from La Seyne drawn bright',
  caption:
    'Each line is a link and each thin strand a real cable on it, with lengths from the project. The route is the shortest path by distance over the cables that are left. Tap a link to cut or mend it. The map is stretched to fit.',
  controls: [
    {
      id: 'cut',
      type: 'choice',
      label: 'Cut',
      options: ['None', 'PEACE', 'SEACOM', 'Bab al-Mandab', 'Strait of Malacca'],
      value: 'None',
    },
    {
      id: 'to',
      type: 'choice',
      label: 'To',
      options: ['Mombasa', 'Mumbai', 'Tuas', 'Djibouti'],
      value: 'Mombasa',
    },
  ],
};

const SITES = {
  seyne: ['La Seyne', 43.09, 6.09, 'above'],
  suez: ['Suez', 29.54, 32.59, 'above'],
  djibouti: ['Djibouti', 11.58, 43.15, 'right'],
  mombasa: ['Mombasa', -4.02, 39.71, 'left'],
  mumbai: ['Mumbai', 19.08, 72.88, 'above'],
  chennai: ['Chennai', 13.06, 80.24, 'below'],
  tuas: ['Tuas', 1.33, 103.88, 'above'],
};
const DEST = { Mombasa: 'mombasa', Mumbai: 'mumbai', Tuas: 'tuas', Djibouti: 'djibouti' };

/* Landing-site pairs joined by cables in the project's data: kilometres and the cables on each link. */
const LINKS = [
  ['seyne', 'suez', 2793, ['2Africa', 'AAE-1', 'IMEWE', 'PEACE', 'SeaMeWe-4', 'SeaMeWe-5']],
  ['suez', 'mumbai', 4222, ['FALCON', 'FEA', 'SEACOM'], 0.06],
  ['suez', 'djibouti', 2277, ['SEACOM']],
  ['djibouti', 'mombasa', 1776, ['DARE1', 'EASSy']],
  ['mombasa', 'mumbai', 4446, ['SEACOM'], 0.12],
  ['seyne', 'mumbai', 6706, ['IMEWE'], -0.14],
  ['seyne', 'mombasa', 6230, ['PEACE']],
  ['mumbai', 'chennai', 1032, ['BBG', 'MIST', 'SeaMeWe-4']],
  ['seyne', 'chennai', 7738, ['SeaMeWe-4'], -0.3],
  ['chennai', 'tuas', 2911, ['i2i', 'Tata Indicom']],
];
const ALL = [...new Set(LINKS.flatMap((l) => l[3]))];
/* Cables that cross each chokepoint polygon in the project's data, by the project's endpoint-or-midpoint rule. */
const CUTS = {
  None: [],
  PEACE: ['PEACE'],
  SEACOM: ['SEACOM'],
  'Bab al-Mandab': ['SEACOM', 'DARE1', 'EASSy'],
  'Strait of Malacca': ['i2i', 'Tata Indicom'],
};

/* Dijkstra by kilometres over the links that still have a cable. Returns distances and the route to each site. */
function shortest(cut) {
  const alive = LINKS.filter((l) => l[3].some((c) => !cut.has(c)));
  const km = Object.fromEntries(Object.keys(SITES).map((s) => [s, Infinity]));
  const via = {};
  const done = new Set();
  km.seyne = 0;
  for (;;) {
    const from = Object.keys(km)
      .filter((s) => !done.has(s))
      .sort((a, b) => km[a] - km[b])[0];
    if (!from || km[from] === Infinity) break;
    done.add(from);
    for (const l of alive) {
      const to = l[0] === from ? l[1] : l[1] === from ? l[0] : null;
      if (to && km[from] + l[2] < km[to]) [km[to], via[to]] = [km[from] + l[2], l];
    }
  }
  return { km, via };
}

/* Points along a link, bowed to one side and shifted sideways so that strands run parallel. */
const along = ([ax, ay], [bx, by], bow = 0, shift = 0) => {
  const len = Math.hypot(bx - ax, by - ay);
  const [nx, ny] = [-(by - ay) / len, (bx - ax) / len];
  const side = bow * len + shift;
  const control = [(ax + bx) / 2 + nx * side, (ay + by) / 2 + ny * side];
  return Array.from({ length: 25 }, (_, i) => {
    const u = i / 24;
    const [p, q, r] = [(1 - u) ** 2, 2 * u * (1 - u), u * u];
    return [
      p * (ax + nx * shift) + q * control[0] + r * (bx + nx * shift),
      p * (ay + ny * shift) + q * control[1] + r * (by + ny * shift),
    ];
  });
};

const route = (via, to) => {
  const links = [];
  for (let at = to; via[at];) {
    links.push(via[at]);
    at = via[at][0] === at ? via[at][1] : via[at][0];
  }
  return links;
};

export default ({ card }) => {
  let cut = new Set();
  let to = 'mombasa';
  let where = null;
  const base = shortest(new Set());
  const state = (cuts, dest) => {
    const now = shortest(cuts);
    const off = Object.keys(SITES).filter((s) => now.km[s] === Infinity);
    return { now, off, links: route(now.via, dest) };
  };
  return {
    set(id, value) {
      if (id === 'cut') cut = new Set(CUTS[value]);
      else to = DEST[value];
    },
    read() {
      const { now, off } = state(cut, to);
      const names = off.map((s) => SITES[s][0]);
      const trip =
        now.km[to] === Infinity
          ? ''
          : `La Seyne to ${SITES[to][0]} is ${now.km[to].toLocaleString('en-US')} km${now.km[to] === base.km[to] ? '' : `, was ${base.km[to].toLocaleString('en-US')}`}.`;
      const gone = names.length ? `${names.join(' and ')} ${names.length > 1 ? 'are' : 'is'} cut off.` : '';
      return [trip, gone].filter(Boolean).join(' ');
    },
    point(kind, x, y) {
      if (kind !== 'down' || !where) return;
      let best = [28, null];
      for (const l of LINKS) {
        const d = Math.min(
          ...along(where[l[0]], where[l[1]], l[4]).map(([px, py]) => Math.hypot(x - px, y - py)),
        );
        if (d < best[0]) best = [d, l];
      }
      if (!best[1]) return;
      const cables = best[1][3];
      cut = new Set(
        cables.every((c) => cut.has(c)) ? [...cut].filter((c) => !cables.includes(c)) : [...cut, ...cables],
      );
    },
    draw(g, w, h, t, accent) {
      let shownCut = cut;
      let dest = to;
      if (card) {
        shownCut = new Set([[], ['PEACE'], ['SEACOM', 'DARE1', 'EASSy', 'PEACE'], []][Math.floor(t / 3) % 4]);
        dest = 'mombasa';
      }
      const { off, links } = state(shownCut, dest);
      const mx = card ? 14 : 44;
      const my = card ? 14 : 40;
      where = Object.fromEntries(
        Object.entries(SITES).map(([id, [, lat, lng]]) => [
          id,
          [mx + ((lng - 2) / 106) * (w - 2 * mx), my + ((45 - lat) / 51) * (h - 2 * my)],
        ]),
      );
      for (const l of LINKS) {
        const [from, to, , cables, bow] = l;
        const alive = cables.filter((c) => !shownCut.has(c));
        if (!alive.length) {
          const line = along(where[from], where[to], bow);
          g.setLineDash([4, 6]);
          path(g, line, LINE, 1.2);
          g.setLineDash([]);
          if (!card) {
            const [mx, my] = line[12];
            path(
              g,
              [
                [mx - 5, my - 5],
                [mx + 5, my + 5],
              ],
              INK,
              1.6,
            );
            path(
              g,
              [
                [mx - 5, my + 5],
                [mx + 5, my - 5],
              ],
              INK,
              1.6,
            );
          }
          continue;
        }
        alive.forEach((_, i) =>
          path(
            g,
            along(where[from], where[to], bow, (i - (alive.length - 1) / 2) * (card ? 2 : 3.5)),
            DIM,
            card ? 0.8 : 1.1,
          ),
        );
      }
      for (const l of links) path(g, along(where[l[0]], where[l[1]], l[4]), accent, card ? 2.2 : 3.2);
      for (const [id, [name, , , side]] of Object.entries(SITES)) {
        const [x, y] = where[id];
        const gone = off.includes(id);
        dot(g, x, y, card ? 3.5 : 6, gone ? LINE : id === 'seyne' || id === dest ? accent : INK);
        if (card) continue;
        const spot = {
          above: [x, y - 14, 'center'],
          below: [x, y + 24, 'center'],
          left: [x - 12, y + 5, 'right'],
          right: [x + 12, y + 5, 'left'],
        }[side];
        label(g, name, spot[0], spot[1], { size: 14, color: gone ? DIM : INK, align: spot[2] });
      }
    },
  };
};
