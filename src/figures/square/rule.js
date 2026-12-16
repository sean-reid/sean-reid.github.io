/* The plus rule from the paper, for boards of at most 12 x 12. There the second player's
   hidden corner, which the rule tracks on larger boards, never occurs. A cell is row * 16 + column. */

export const cell = (r, c) => r * 16 + c;
export const row = (z) => z >> 4;
export const column = (z) => z & 15;

const REGION = 6;
const DEPTH = 3;
const OPENING = cell(2, 2);

const squares = (n) => {
  const out = [];
  for (let s = 1; s < n; s++)
    for (let r = 0; r + s < n; r++)
      for (let c = 0; c + s < n; c++)
        out.push([cell(r, c), cell(r, c + s), cell(r + s, c), cell(r + s, c + s)]);
  return out;
};
const known = {};
const squaresOf = (n) => (known[n] ??= squares(n));

export const completed = (n, stones) => squaresOf(n).find((q) => q.every((z) => stones.includes(z)));

/* Empty cells that would complete a square, in order. */
export const threats = (n, stones, taken) => {
  const out = new Set();
  for (const q of squaresOf(n)) {
    const missing = q.filter((z) => !stones.includes(z));
    if (missing.length === 1 && !taken.includes(missing[0])) out.add(missing[0]);
  }
  return [...out].sort((a, b) => a - b);
};

const secondMove = (reply) => {
  const among = (...cells) => cells.some(([r, c]) => cell(r, c) === reply);
  if (among([1, 3], [2, 3], [3, 3])) return cell(2, 1);
  if (among([2, 1], [4, 3])) return cell(2, 3);
  if (among([3, 1], [3, 2])) return cell(1, 2);
  return cell(3, 2);
};

/* Plays one move and its forced block. Returns 'wins', null when nothing is forced, or the new position. */
const force = (n, { mine, theirs }, move) => {
  const next = [...mine, move];
  const taken = [...next, ...theirs];
  if (threats(n, theirs, taken).length) return null;
  const made = threats(REGION, next, taken);
  if (made.length >= 2) return 'wins';
  return made.length ? { mine: next, theirs: [...theirs, made[0]] } : null;
};

const orders = (xs) =>
  xs.length ? xs.flatMap((x, i) => orders(xs.toSpliced(i, 1)).map((rest) => [x, ...rest])) : [[]];

const wins = (n, position, moves) => {
  for (const move of moves) {
    const next = force(n, position, move);
    if (next === 'wins') return true;
    if (!next) return false;
    position = next;
  }
  return false;
};

/* The best plus that can be completed by force: fewest arms to play, then smallest, then first in cell order. */
const bestPlus = (n, position) => {
  const { mine, theirs } = position;
  const found = [];
  for (const center of mine) {
    const [r, c] = [row(center), column(center)];
    for (const s of [1, 2]) {
      if (s > r || s > c || r + s >= REGION || c + s >= REGION) continue;
      const arms = [cell(r - s, c), cell(r + s, c), cell(r, c - s), cell(r, c + s)].filter(
        (z) => !mine.includes(z),
      );
      if (!arms.length || arms.some((z) => theirs.includes(z))) continue;
      const order = orders(arms).find((o) => wins(n, position, o));
      if (order) found.push({ moves: order, rank: arms.length * 1e6 + s * 1e3 + center });
    }
  }
  return found.sort((a, b) => a.rank - b.rank)[0];
};

/* At most three forcing moves, then a plus. */
const findLine = (n, root) => {
  let frontier = [{ position: root, before: [] }];
  for (let depth = 0; depth <= DEPTH; depth++) {
    let best = null;
    for (const { position, before } of frontier) {
      if (threats(n, position.theirs, [...position.mine, ...position.theirs]).length) continue;
      const plus = bestPlus(n, position);
      if (plus && (!best || plus.rank < best.rank))
        best = { rank: plus.rank, moves: [...before, ...plus.moves] };
    }
    if (best) return best.moves;
    const next = [];
    for (const { position, before } of frontier) {
      for (let r = 0; r < REGION; r++)
        for (let c = 0; c < REGION; c++) {
          const move = cell(r, c);
          if (position.mine.includes(move) || position.theirs.includes(move)) continue;
          const after = force(n, position, move);
          if (after && after !== 'wins') next.push({ position: after, before: [...before, move] });
        }
    }
    frontier = next;
  }
  return [];
};

/* The first player's move. `line` is null until the second reply fixes it; pass the returned line back in. */
export const answer = (n, mine, theirs, line) => {
  const taken = [...mine, ...theirs];
  const [win] = threats(REGION, mine, taken);
  if (win !== undefined) return { move: win, line };
  const [block] = threats(n, theirs, taken);
  if (block !== undefined) return { move: block, line };
  if (!mine.length) return { move: OPENING, line };
  const second = secondMove(theirs[0]);
  if (!mine.includes(second)) return { move: second, line };
  line ??= findLine(n, { mine, theirs });
  return { move: line.find((z) => !mine.includes(z)), line };
};
