import Fuse from 'fuse.js';
import { index } from './index.js';

const dialog = document.querySelector('#search');
const input = dialog.querySelector('input');
const list = dialog.querySelector('ul');
const status = dialog.querySelector('[role=status]');
let fuse;

const ready = () =>
  (fuse ??= index().then(
    (items) =>
      new Fuse(items, {
        keys: [
          { name: 'title', weight: 3 },
          { name: 'meta', weight: 2 },
          { name: 'body', weight: 1 },
        ],
        threshold: 0.3,
        ignoreLocation: true,
        minMatchCharLength: 2,
      }),
  ));

function open() {
  if (!dialog.open) dialog.showModal();
  input.select();
  ready();
}

function result({ item }) {
  const li = document.createElement('li');
  const a = document.createElement('a');
  const title = document.createElement('b');
  a.href = item.href;
  title.textContent = item.title;
  a.append(title, item.meta);
  li.append(a);
  return li;
}

async function search() {
  const query = input.value.trim();
  const found = query.length < 2 ? [] : (await ready()).search(query, { limit: 8 });
  if (query !== input.value.trim()) return;
  list.replaceChildren(...found.map(result));
  status.textContent = query.length < 2 || found.length ? '' : `Nothing matches "${query}".`;
}

input.addEventListener('input', search);
dialog.addEventListener('keydown', (e) => {
  const links = [...list.querySelectorAll('a')];
  const at = links.indexOf(document.activeElement);
  if (e.key === 'Enter' && document.activeElement === input) {
    e.preventDefault();
    links[0]?.click();
  } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    const next = at + (e.key === 'ArrowDown' ? 1 : -1);
    (links[Math.min(next, links.length - 1)] ?? input).focus();
  }
});
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) dialog.close();
});
document.querySelector('[data-search]').addEventListener('click', open);
document.addEventListener('keydown', (e) => {
  if (e.key !== '/' || e.target.matches('input, textarea')) return;
  e.preventDefault();
  open();
});

const query = new URLSearchParams(location.search).get('q');
if (query) {
  input.value = query;
  open();
  search();
}
