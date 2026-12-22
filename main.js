import { categories, resources } from './data.js';

const $ = (id) => document.getElementById(id);
const q = $('q'), list = $('list'), empty = $('empty'), rail = $('rail');
const fromHash = () => categories.find((c) => c.id === location.hash.slice(1)) ?? categories[0];

let current = fromHash();
let field = null;

for (const c of categories) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'cat';
  b.dataset.id = c.id;
  b.innerHTML = `<span class="glyph" data-glyph="${c.id}"></span><span>${c.label}</span>`;
  b.addEventListener('click', () => select(c));
  b.addEventListener('pointerenter', () => field?.hover(c.id));
  b.addEventListener('pointerleave', () => field?.hover(null));
  b.addEventListener('focus', () => field?.hover(c.id));
  b.addEventListener('blur', () => field?.hover(null));
  rail.append(b);
}

function matches() {
  const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
  return resources.filter((r) => {
    const text = `${r.name} ${r.about} ${r.meta} ${r.cat}`.toLowerCase();
    return (current.id === 'all' || r.cat === current.id) && words.every((w) => text.includes(w));
  });
}

function render() {
  const found = matches();
  list.replaceChildren(...found.map((r, i) => {
    const li = document.createElement('li');
    li.style.setProperty('--i', Math.min(i, 12));
    li.innerHTML = `<a href="${r.url}" target="_blank" rel="noopener"><span class="name">${r.name}</span><span class="about">${r.about}</span><span class="meta">${r.meta}</span></a>`;
    return li;
  }));
  empty.hidden = found.length > 0;
  $('emptyText').textContent = `Nothing here matches “${q.value.trim()}”. Try a shorter word, or look in every category.`;
  $('caption').textContent = `${current.label}, ${found.length} ${found.length === 1 ? 'resource' : 'resources'}`;
  for (const b of rail.children) b.setAttribute('aria-pressed', String(b.dataset.id === current.id));
}

function select(c) {
  if (c === current) return;
  current = c;
  history.replaceState(null, '', `#${c.id}`);
  render();
  field?.select(c.id);
}

q.addEventListener('input', () => { render(); field?.pulse(); });
$('reset').addEventListener('click', () => { q.value = ''; select(categories[0]); render(); });
addEventListener('hashchange', () => select(fromHash()));
addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement !== q) { e.preventDefault(); q.focus(); }
  if (e.key === 'Escape' && document.activeElement === q) { q.value = ''; q.blur(); render(); }
});

// keep the search text when the page is republished
const hot = window.claude?.hot;
hot?.snapshot(() => ({ q: q.value }));
const start = (saved) => { if (saved?.q) q.value = saved.q; render(); };
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});

// The list works on its own; the 3D layer is an enhancement that may fail to load.
import('./field.js')
  .then(({ createField }) => { field = createField($('stage'), $('field'), $('matrix'), categories, current.id); })
  .catch((err) => { console.warn('3D layer unavailable', err); document.body.classList.add('no-gl'); });
