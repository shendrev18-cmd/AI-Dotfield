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

// ---- list rendering with a FLIP animation ----
// FLIP = First, Last, Invert, Play. Measure where each row is (First), change the DOM and
// measure again (Last), shift each row back to where it was (Invert), then let it glide
// to its new spot (Play). Rows are created once and reused, so they can be tracked.
const rows = new Map(resources.map((r) => {
  const li = document.createElement('li');
  li.innerHTML = `<a href="${r.url}" target="_blank" rel="noopener"><span class="name">${r.name}</span><span class="about">${r.about}</span><span class="meta">${r.meta}</span></a>`;
  return [r, li];
}));
const still = matchMedia('(prefers-reduced-motion: reduce)');
const GLIDE = { duration: 380, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' };

// Rows are reused, so taking one out must also undo its "leaving" look
function retire(li) {
  li.remove();
  li.classList.remove('leaving');
  li.style.top = '';
}

function renderList(found) {
  const wanted = new Set(found.map((r) => rows.get(r)));
  const animate = !still.matches;

  // First: where every visible row is right now (this includes any animation in progress)
  const first = new Map();
  for (const li of list.children) if (!li.classList.contains('leaving')) first.set(li, li.getBoundingClientRect().top);
  const origin = list.getBoundingClientRect().top + list.clientTop;

  for (const li of [...list.children]) {
    li.getAnimations().forEach((a) => a.cancel());
    if (li.classList.contains('leaving')) retire(li);       // a fade-out still running: drop it
  }

  // Rows that no longer match fade out in place, without taking up space
  for (const li of first.keys()) {
    if (wanted.has(li)) continue;
    if (!animate) { retire(li); continue; }
    li.classList.add('leaving');
    li.style.top = `${first.get(li) - origin}px`;
    li.animate({ opacity: [1, 0] }, { duration: 160, easing: 'ease-out', fill: 'forwards' }).onfinish = () => retire(li);
  }

  list.append(...wanted);

  // Last + Invert + Play
  let entering = 0;
  for (const li of wanted) {
    if (!animate) continue;
    if (first.has(li)) {
      const dy = first.get(li) - li.getBoundingClientRect().top;
      if (Math.abs(dy) > 1) li.animate({ transform: [`translateY(${dy}px)`, 'none'] }, GLIDE);
    } else {
      li.animate(
        { opacity: [0, 1], transform: ['translateY(8px)', 'none'] },
        { ...GLIDE, duration: 420, delay: Math.min(entering++, 10) * 24 },
      );
    }
  }
}

function render() {
  const found = matches();
  renderList(found);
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

render();

// The list works on its own; the 3D layer is an enhancement that may fail to load.
import('./field.js')
  .then(({ createField }) => { field = createField($('stage'), $('field'), $('matrix'), categories, current.id); })
  .catch((err) => { console.warn('3D layer unavailable', err); document.body.classList.add('no-gl'); });
