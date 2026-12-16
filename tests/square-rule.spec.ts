import { expect, test } from '@playwright/test';
import { answer, cell, completed, threats } from '../src/figures/square/rule.js';

/* The second player is free twice; after that every reply is a forced block, or the game is lost. */
for (const n of [6, 7]) {
  test(`the plus rule beats every pair of replies on ${n} x ${n}`, () => {
    test.skip(test.info().project.name !== 'desktop', 'does not use the browser');
    test.setTimeout(120_000);
    const cells: number[] = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) cells.push(cell(r, c));
    const play = (mine: number[], theirs: number[], line: number[] | null, free: number) => {
      const { move, line: next } = answer(n, mine, theirs, line);
      expect(cells.filter((z) => ![...mine, ...theirs].includes(z))).toContain(move);
      mine = [...mine, move];
      if (completed(n, mine)) return;
      const taken = [...mine, ...theirs];
      const must = threats(n, mine, taken);
      const replies = must.length ? [must[0]] : free ? cells.filter((z) => !taken.includes(z)) : [];
      expect(replies.length, `stuck after ${taken}`).toBeGreaterThan(0);
      for (const z of replies) play(mine, [...theirs, z], next, free - 1);
    };
    play([], [], null, 2);
  });
}
