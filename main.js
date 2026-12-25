import { categories, resources } from './data.js';
import { initFeatures } from './features.js';

const $ = (id) => document.getElementById(id);
const q = $('q'), list = $('list'), empty = $('empty'), rail = $('rail');
const fromHash = () => categories.find((c) => c.id === location.hash.slice(1)) ?? categories[0];

let current = fromHash();
let field = null;

// ---- haptics: only after a deliberate touch, never while typing or scrolling ----
let touching = false;
addEventListener('pointerdown', (e) => { touching = e.pointerType !== 'mouse'; }, true);
addEventListener('keydown', () => { touching = false; }, true);
const haptic = () => { if (touching) navigator.vibrate?.(8); };    // no-op where unsupported (e.g. iPhone)

// ---- category filters ----
const pill = document.createElement('span');
pill.className = 'pill';
pill.setAttribute('aria-hidden', 'true');
rail.append(pill);

const buttons = new Map(categories.map((c) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'cat';
  b.dataset.id = c.id;
  b.innerHTML = `<span class="glyph" data-glyph="${c.id}"></span><span class="label">${c.label} <span class="n"></span></span>`;
  b.addEventListener('click', () => { if (c !== current) haptic(); select(c); });
  b.addEventListener('pointerenter', () => field?.hover(c.id));
  b.addEventListener('pointerleave', () => { field?.hover(null); field?.press(c.id, false); });
  b.addEventListener('pointerdown', () => field?.press(c.id, true));
  b.addEventListener('pointerup', () => field?.press(c.id, false));
  b.addEventListener('pointercancel', () => field?.press(c.id, false));
  b.addEventListener('focus', () => field?.hover(c.id));
  b.addEventListener('blur', () => field?.hover(null));
  rail.append(b);
  return [c, b];
}));

rail.addEventListener('keydown', (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const from = categories.findIndex((c) => buttons.get(c) === document.activeElement);
  const next = categories[(from + step + categories.length) % categories.length];
  buttons.get(next).focus();
  select(next);
});

// one highlight that slides to whichever filter is active
function movePill() {
  const b = buttons.get(current);
  pill.style.width = `${b.offsetWidth}px`;
  pill.style.height = `${b.offsetHeight}px`;
  pill.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
}
new ResizeObserver(movePill).observe(rail);

const words = () => q.value.toLowerCase().split(/\s+/).filter(Boolean);
const hits = (r, list) => {
  const text = `${r.name} ${r.about} ${r.meta} ${r.cat}`.toLowerCase();
  return list.every((w) => text.includes(w));
};
function matches() {
  const w = words();
  return resources.filter((r) => (current.id === 'all' || r.cat === current.id) && hits(r, w));
}

// wrap the typed words in <mark>, using text nodes so input is never read as HTML
function highlight(el, text, list) {
  const lower = text.toLowerCase(), on = new Array(text.length).fill(false);
  for (const w of list) for (let i = lower.indexOf(w); i >= 0; i = lower.indexOf(w, i + 1)) on.fill(true, i, i + w.length);
  const out = [];
  for (let i = 0, j = 0; i < text.length; i = j) {
    for (j = i + 1; j < text.length && on[j] === on[i]; j++);
    const piece = text.slice(i, j);
    out.push(on[i] ? Object.assign(document.createElement('mark'), { textContent: piece }) : piece);
  }
  el.replaceChildren(...out);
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
  li.getAnimations().forEach((x) => x.cancel());   // a finished fade-out would keep it invisible
  li.remove();
  li.classList.remove('leaving');
  li.style.top = '';
}

function renderList(found, quick) {
  const wanted = new Set(found.map((r) => rows.get(r)));
  const shown = [...list.children].filter((li) => !li.classList.contains('leaving'));

  // Same rows as before (common while typing): leave any running animation alone
  if (shown.length === wanted.size && [...wanted].every((li, i) => li === shown[i])) return;

  const animate = !still.matches;

  // First: where every row is right now, and how visible it is, mid-animation or not
  const first = new Map();
  for (const li of list.children) {
    first.set(li, {
      top: li.getBoundingClientRect().top,
      opacity: Number(getComputedStyle(li).opacity),
      leaving: li.classList.contains('leaving'),
    });
  }
  const origin = list.getBoundingClientRect().top + list.clientTop;

  for (const li of [...list.children]) {
    li.getAnimations().forEach((a) => a.cancel());
    if (li.classList.contains('leaving')) retire(li);
  }

  // Rows that no longer match fade out in place, without taking up space
  for (const [li, was] of first) {
    if (wanted.has(li)) continue;
    if (!animate || was.opacity < 0.05) { retire(li); continue; }
    li.classList.add('leaving');
    li.style.top = `${was.top - origin}px`;
    list.append(li);
    li.animate({ opacity: [was.opacity, 0] }, { duration: 140, easing: 'ease-out', fill: 'forwards' }).onfinish = () => retire(li);
  }

  list.append(...wanted);

  // Last + Invert + Play
  const duration = quick ? 240 : 380;
  let entering = 0;
  for (const li of wanted) {
    if (!animate) continue;
    const was = first.get(li);
    if (was) {
      const dy = was.leaving ? 0 : was.top - li.getBoundingClientRect().top;
      if (Math.abs(dy) > 1 || was.opacity < 1) {
        li.animate({ transform: [`translateY(${dy}px)`, 'none'], opacity: [was.opacity, 1] }, { ...GLIDE, duration });
      }
    } else {
      li.animate(
        { opacity: [0, 1], transform: ['translateY(8px)', 'none'] },
        { ...GLIDE, duration, delay: quick ? 0 : Math.min(entering++, 10) * 24 },
      );
    }
  }
}

function render({ quick = false } = {}) {
  const found = matches(), w = words();
  renderList(found, quick);
  for (const r of found) {
    const li = rows.get(r);
    highlight(li.querySelector('.name'), r.name, w);
    highlight(li.querySelector('.about'), r.about, w);
  }
  empty.hidden = found.length > 0;
  $('emptyText').textContent = `Nothing here matches “${q.value.trim()}”. Try a shorter word, or look in every category.`;
  $('caption').textContent = `${current.label}, ${found.length} ${found.length === 1 ? 'resource' : 'resources'}`;

  // each filter shows how many results it holds for the current search
  for (const [c, b] of buttons) {
    const n = resources.filter((r) => (c.id === 'all' || r.cat === c.id) && hits(r, w)).length;
    const el = b.querySelector('.n');
    if (el.textContent !== String(n)) {
      if (el.textContent && !still.matches) el.animate({ opacity: [0, 1], transform: ['translateY(5px)', 'none'] }, { duration: 220, easing: 'ease-out' });
      el.textContent = n;
    }
    b.classList.toggle('none', n === 0);
    b.setAttribute('aria-pressed', String(c === current));
  }
  q.parentElement.classList.toggle('has', q.value !== '');
  $('clear').tabIndex = q.value ? 0 : -1;
  movePill();
}

function select(c) {
  if (c === current) { field?.select(c.id); return; }   // tapping again still answers
  current = c;
  history.replaceState(null, '', `#${c.id}`);
  render();
  field?.select(c.id);
}

// However fast the typing, redraw at most once per frame
let queued = 0;
function queueRender() {
  if (queued) return;
  queued = requestAnimationFrame(() => { queued = 0; render({ quick: true }); });
}
function clearSearch() {
  q.value = '';
  render();
}

q.addEventListener('input', () => { queueRender(); field?.pulse(); });
q.addEventListener('keydown', (e) => { if (e.key === 'Enter') q.blur(); });   // closes the phone keyboard
$('clear').addEventListener('click', () => { haptic(); clearSearch(); q.focus(); field?.pulse(); });
$('reset').addEventListener('click', () => { haptic(); q.value = ''; select(categories[0]); render(); });
addEventListener('hashchange', () => { if (fromHash() !== current) select(fromHash()); });
addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;          // a dialog has its own keys
  if (e.key === '/' && document.activeElement !== q) { e.preventDefault(); q.focus(); }
  if (e.key === 'Escape' && document.activeElement === q) { q.blur(); clearSearch(); }
});

// a soft light follows the finger or cursor across a row
function track(e) {
  const a = e.target.closest?.('#list a');
  if (a) a.style.setProperty('--mx', `${e.clientX - a.getBoundingClientRect().left}px`);
}
list.addEventListener('pointermove', track);
list.addEventListener('pointerdown', track);
document.addEventListener('touchstart', () => {}, { passive: true });   // lets iOS show :active styles

render();

initFeatures({
  resources, categories, haptic,
  pool: matches,
  selectCategory: select,
  pulse: () => field?.pulse(),
});

// The list works on its own; the 3D layer is an enhancement that may fail to load.
import('./field.js')
  .then(({ createField }) => { field = createField($('stage'), $('field'), $('matrix'), categories, current.id); })
  .catch((err) => { console.warn('3D layer unavailable', err); document.body.classList.add('no-gl'); });
