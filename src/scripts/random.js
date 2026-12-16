import { index } from './index.js';

const KEY = 'seen';
const read = () => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY)) ?? [];
  } catch {
    return [];
  }
};

document.querySelector('[data-random]').addEventListener('click', async () => {
  const posts = (await index()).map((p) => p.href);
  let seen = read();
  let left = posts.filter((p) => !seen.includes(p));
  if (!left.length) {
    seen = [];
    left = posts;
  }
  const pick = left[Math.floor(Math.random() * left.length)];
  try {
    sessionStorage.setItem(KEY, JSON.stringify([...seen, pick]));
  } catch {
    /* storage can be blocked */
  }
  location.href = pick;
});
