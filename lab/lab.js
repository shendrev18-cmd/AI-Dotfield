import { IDEAS as BASE_IDEAS } from './ideas.js';
import { MORE } from './more-ideas.js';
const IDEAS = [...BASE_IDEAS, ...MORE];
import { STATES, pill } from './states.js';
import { buildPatterns } from './patterns.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

let touching = false;
addEventListener('pointerdown', (e) => { touching = e.pointerType !== 'mouse'; }, true);
addEventListener('keydown', () => { touching = false; }, true);

const STYLES = {
  dm: { name: 'Dot matrix', buzz: 7, note: 'Dotfield’s own language: every state is drawn in dots. Haptic: one light tick.' },
  pop: { name: 'Playful', buzz: [8, 30, 12], note: 'Bright, round and bouncy, with squash and overshoot. Haptic: two soft ticks.' },
  br: { name: 'Brutalist', buzz: 16, note: 'Thick borders, hard shadows and instant snaps. Haptic: one heavy tick.' },
  hw: { name: 'Hardware', buzz: 12, note: 'Short, firm travel with hard stops. Haptic: one solid tick.' },
  gl: { name: 'Liquid glass', buzz: 6, note: 'Slow, elastic movement that stretches and settles. Haptic: one faint tick.' },
  ed: { name: 'Editorial', buzz: 8, note: 'Type does the work: wipes, rules and masked reveals. Haptic: one short tick.' },
  px: { name: 'Pixel', buzz: [5, 35, 5], note: 'Motion moves in visible steps, close to Dotfield’s dots. Haptic: a double tick.' },
};
const buzz = (s) => { if (touching) navigator.vibrate?.(STYLES[s].buzz); };

const CATS = ['All', 'Models', 'Tools', 'Papers'];
const ITEMS = ['Hugging Face Models', 'llama.cpp', 'PyTorch', 'Common Crawl', 'CS231n', 'vLLM', 'Distill', 'OpenML'];
const LEVELS = ['Beginner', 'Easy', 'Medium', 'Hard', 'Advanced'];
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const later = (node, ms, fn) => { clearTimeout(node._t); node._t = setTimeout(fn, still.matches ? 0 : ms); };
const retrigger = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };

// pointer position inside an element as CSS variables (--x, --y from 0 to 1)
function follow(node) {
  const move = (e) => {
    const b = node.getBoundingClientRect();
    node.style.setProperty('--x', ((e.clientX - b.left) / b.width).toFixed(3));
    node.style.setProperty('--y', ((e.clientY - b.top) / b.height).toFixed(3));
  };
  node.addEventListener('pointermove', move);
  node.addEventListener('pointerdown', move);
  node.addEventListener('pointerleave', () => { node.style.removeProperty('--x'); node.style.removeProperty('--y'); });
}

function confetti(node) {
  if (still.matches) return;
  const colours = ['#ff5d8f', '#ffd23f', '#3ddc97', '#4d7cff', '#ff8a3d'];
  for (let i = 0; i < 16; i++) {
    const bit = el('<b class="bit" aria-hidden="true"></b>'), a = (i / 16) * Math.PI * 2, r = 50 + (i % 3) * 18;
    bit.style.background = colours[i % 5];
    node.append(bit);
    bit.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px) rotate(${i * 50}deg) scale(.4)`, opacity: 0 }],
      { duration: 620, easing: 'cubic-bezier(.1,.8,.3,1)' }).onfinish = () => bit.remove();
  }
}

const SAMPLES = [
  { key: 'search', title: 'Search', hint: 'Type “py” or “c”, then clear it.', build(s) {
    const n = el(`<div class="search"><div class="field"><span class="led" aria-hidden="true"></span>
      <input type="text" aria-label="Search" placeholder="${s === 'px' ? 'type to search' : 'Search'}" autocomplete="off" spellcheck="false">
      <button type="button" class="x" aria-label="Clear">×</button></div>
      <div class="found"><b></b><span></span></div></div>`);
    const input = $('input', n), field = $('.field', n);
    const draw = () => {
      const q = input.value.toLowerCase().trim();
      const hits = q ? ITEMS.filter((i) => i.toLowerCase().includes(q)) : [];
      $('b', n).textContent = q ? hits.length : '';
      const names = $('.found span', n);
      names.textContent = q ? hits.slice(0, 3).join(', ') || 'No match' : '';
      field.classList.toggle('has', !!q);
      retrigger(names, 'in');
    };
    input.addEventListener('input', () => { retrigger(field, 'typed'); draw(); });
    $('.x', n).addEventListener('click', () => { buzz(s); input.value = ''; draw(); input.focus(); });
    field.addEventListener('click', () => input.focus());
    return n;
  } },

  { key: 'filters', title: 'Category filters', hint: 'Switch quickly between far-apart choices.', build(s) {
    const n = el(`<div class="filters" role="radiogroup" aria-label="Category"><span class="ind" aria-hidden="true"></span>
      ${CATS.map((c, i) => `<button type="button" role="radio" aria-checked="${!i}">${c}</button>`).join('')}</div>`);
    const ind = $('.ind', n), buttons = $$('button', n);
    let at = 0;
    const place = () => {
      const b = buttons[at];
      ind.style.left = `${b.offsetLeft}px`;
      ind.style.right = `${n.clientWidth - b.offsetLeft - b.offsetWidth}px`;
    };
    buttons.forEach((b, i) => b.addEventListener('click', () => {
      if (i === at) return;
      ind.dataset.dir = i > at ? 'r' : 'l';
      at = i; buzz(s);
      buttons.forEach((x, j) => x.setAttribute('aria-checked', j === at));
      place();
    }));
    new ResizeObserver(place).observe(n);
    document.fonts?.ready.then(place);
    return n;
  } },

  { key: 'row', title: 'Resource row', hint: 'Hover or press and move across it.', build(s) {
    const n = el(`<a class="row" href="https://github.com/ggml-org/llama.cpp" target="_blank" rel="noopener">
      <span class="mark" aria-hidden="true"></span><span class="txt"><strong>llama.cpp</strong><em>Run language models on your own machine.</em></span>
      <span class="kind">Tool</span></a>`);
    follow(n);
    n.addEventListener('click', (e) => { e.preventDefault(); buzz(s); retrigger(n, 'hit'); });
    return n;
  } },

  { key: 'save', title: 'Save', hint: 'Press to save, press again to undo.', build(s) {
    const n = el(`<button type="button" class="save" aria-pressed="false"><span class="icon" aria-hidden="true">${
      (s === 'px' || s === 'dm') ? Array.from({ length: 30 }, (_, i) => `<i style="--r:${Math.floor(i / 6)}" class="${'011011' + '111111' + '111111' + '011110' + '001100'}"></i>`).join('') : '<i></i>'
    }</span><span class="words"><span>Save</span><span>Saved</span></span></button>`);
    if (s === 'px' || s === 'dm') $$('.icon i', n).forEach((dot, i) => { dot.className = dot.className[i] === '1' ? 'on' : ''; });
    n.addEventListener('click', () => { buzz(s); n.setAttribute('aria-pressed', n.getAttribute('aria-pressed') !== 'true'); retrigger(n, 'go');
      if (s === 'pop' && n.getAttribute('aria-pressed') === 'true') confetti(n); });
    return n;
  } },

  { key: 'toggle', title: 'Free only switch', hint: 'Flip it on and off.', build(s) {
    const n = el(`<button type="button" class="toggle" role="switch" aria-checked="false">
      <span class="name">Free only</span><span class="track"><span class="thumb"></span></span><span class="state">Off</span></button>`);
    n.addEventListener('click', () => {
      const on = n.getAttribute('aria-checked') !== 'true';
      buzz(s); n.setAttribute('aria-checked', on); $('.state', n).textContent = on ? 'On' : 'Off'; retrigger(n, 'go');
    });
    return n;
  } },

  { key: 'level', title: 'Difficulty control', hint: 'Drag left and right, or use arrow keys.', build(s) {
    const n = el(`<div class="level"><output>Medium</output><div class="ctl"><div class="face" aria-hidden="true">
      ${(s === 'px' || s === 'dm') ? '<i></i><i></i><i></i><i></i><i></i>' : '<span class="fill"></span><span class="grip"></span>'}</div>
      <input type="range" min="0" max="4" step="1" value="2" aria-label="Difficulty"></div></div>`);
    const input = $('input', n);
    const set = () => {
      const v = +input.value;
      n.style.setProperty('--v', v / 4);
      $('output', n).textContent = LEVELS[v];
      input.setAttribute('aria-valuetext', LEVELS[v]);
      $$('.face i', n).forEach((i, k) => i.classList.toggle('on', k <= v));
    };
    input.addEventListener('input', () => { buzz(s); set(); retrigger(n, 'go'); });
    set();
    return n;
  } },

  { key: 'copy', title: 'Copy link', hint: 'Press and watch the confirmation.', build(s) {
    const n = el(`<div class="copy"><code>dotfield/llama.cpp</code><button type="button"><span class="words"><span>Copy link</span><span>Copied</span></span></button></div>`);
    const b = $('button', n);
    b.addEventListener('click', async () => {
      buzz(s);
      let ok = true;
      try { await navigator.clipboard.writeText('https://github.com/ggml-org/llama.cpp'); } catch { ok = false; }
      $('.words span + span', n).textContent = ok ? 'Copied' : 'Blocked';
      n.classList.add('done');
      later(n, 1600, () => n.classList.remove('done'));
      if (still.matches) setTimeout(() => n.classList.remove('done'), 1600);
    });
    return n;
  } },

  { key: 'load', title: 'Loading', hint: 'Press “Load more”. It takes two seconds.', build(s) {
    const n = el(`<div class="load"><div class="meter" aria-hidden="true">${'<i></i>'.repeat(12)}</div><output>0%</output>
      <button type="button">Load more</button></div>`);
    const b = $('button', n), out = $('output', n), bars = $$('.meter i', n);
    const show = (p) => {
      n.style.setProperty('--p', p);
      out.textContent = `${Math.round(p * 100)}%`;
      bars.forEach((x, i) => x.classList.toggle('on', i < Math.round(p * 12)));
    };
    b.addEventListener('click', () => {
      buzz(s); b.disabled = true; n.classList.add('busy'); b.textContent = 'Loading';
      const start = performance.now();
      const step = (now) => {
        const p = Math.min((now - start) / (still.matches ? 1 : 2000), 1);
        show(p);
        if (p < 1) return requestAnimationFrame(step);
        n.classList.remove('busy'); b.disabled = false; b.textContent = 'Load again';
      };
      requestAnimationFrame(step);
    });
    return n;
  } },

  { key: 'details', title: 'Show details', hint: 'Open and close it, even mid-animation.', build(s) {
    const n = el(`<div class="details"><button type="button" aria-expanded="false"><span>Attention Is All You Need</span><span class="plus" aria-hidden="true"></span></button>
      <div class="body" inert><div><p>The 2017 paper that introduced the Transformer.</p><p>Paper, on arXiv.</p></div></div></div>`);
    const b = $('button', n);
    b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') !== 'true';
      buzz(s); b.setAttribute('aria-expanded', open); n.classList.toggle('open', open); $('.body', n).inert = !open;
    });
    return n;
  } },

  { key: 'empty', title: 'No results', hint: 'Press the reset button.', build(s) {
    const n = el(`<div class="empty"><div class="art" aria-hidden="true">${s === 'ed' ? '0' : '<i></i><i></i><i></i><i></i><i></i>'}</div>
      <p role="status">No match for “quantum cats”</p><button type="button">Show everything</button></div>`);
    const b = $('button', n), p = $('p', n), art = $('.art', n);
    let back = false;
    b.addEventListener('click', () => {
      buzz(s); back = !back; n.classList.toggle('back', back);
      p.textContent = back ? '22 resources are back' : 'No match for “quantum cats”';
      b.textContent = back ? 'Empty it again' : 'Show everything';
      if (s !== 'ed') return;
      const start = performance.now(), from = +art.textContent, to = back ? 22 : 0;
      const step = (now) => {
        const k = Math.min((now - start) / (still.matches ? 1 : 600), 1);
        art.textContent = Math.round(from + (to - from) * (1 - (1 - k) ** 3));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    return n;
  } },
];

// ---- page ----
const picks = new Set();
try { JSON.parse(localStorage.getItem('lab-picks') || '[]').forEach((p) => picks.add(p)); } catch {}

function card(sample, i, s, label) {
  const id = `${STYLES[s].name} ${i + 1} (${sample.title})`, key = `${s}-${sample.key}`;
  const c = el(`<section class="card s-${s}"><div class="head"><h2>${label}</h2>
    <label class="pick"><input type="checkbox"> <span>Pick</span></label></div><div class="stage"></div><p>${sample.hint}</p></section>`);
  const box = $('.pick input', c);
  box.checked = picks.has(key);
  box.setAttribute('aria-label', `Pick ${id}`);
  box.addEventListener('change', () => { box.checked ? picks.add(key) : picks.delete(key); tally(); });
  $('.stage', c).append(sample.build(s));
  return c;
}
function stateCard(s, i) {
  const key = `state-${s.key}`;
  const c = el(`<section class="card st-card"><div class="head"><h2>${i + 1}. ${s.title}</h2><label class="pick"><input type="checkbox"> <span>Pick</span></label></div><div class="stage"></div><p>${s.hint}</p></section>`);
  const box = $('.pick input', c);
  box.checked = picks.has(key);
  box.setAttribute('aria-label', `Pick state: ${s.title}`);
  box.addEventListener('change', () => { box.checked ? picks.add(key) : picks.delete(key); tally(); });
  $('.stage', c).append(pill(s, () => buzz('dm')));
  return c;
}
const pickNames = () => [
  ...IDEAS.filter((d) => picks.has(`idea-${d.key}`)).map((d) => `Idea: ${d.title}`),
  ...STATES.filter((s) => picks.has(`state-${s.key}`)).map((s) => `State: ${s.title}`),
  ...Object.keys(STYLES).flatMap((s) => SAMPLES.map((m, i) => picks.has(`${s}-${m.key}`) ? `${STYLES[s].name} ${i + 1}: ${m.title}` : null).filter(Boolean)),
];

function ideaCard(idea) {
  const key = `idea-${idea.key}`;
  const c = el(`<section class="card idea s-dm"><div class="head"><h2>${idea.title}</h2>
    <label class="pick"><input type="checkbox"> <span>Pick</span></label></div><div class="stage"></div>
    <p>${idea.why}</p><p class="meta">Try it: ${idea.hint} Build effort (my estimate): ${idea.effort}.</p></section>`);
  const box = $('.pick input', c);
  box.checked = picks.has(key);
  box.setAttribute('aria-label', `Pick idea: ${idea.title}`);
  box.addEventListener('change', () => { box.checked ? picks.add(key) : picks.delete(key); tally(); });
  $('.stage', c).append(idea.build({ el, still, buzz: () => buzz('dm') }));
  return c;
}
function tally() {
  const n = pickNames().length;
  $('#count').textContent = n ? `${n} picked` : 'No picks yet';
  $('#copy').disabled = !n;
  $('#out').textContent = '';
  try { localStorage.setItem('lab-picks', JSON.stringify([...picks])); } catch {}
}
$('#copy').addEventListener('click', async () => {
  const text = `My Dotfield picks: ${pickNames().join('; ')}`;
  try { await navigator.clipboard.writeText(text); $('#out').textContent = 'Copied. Paste it into the chat.'; }
  catch { $('#out').textContent = text; }
});

const views = ['ideas', ...Object.keys(STYLES), 'states', 'patterns', 'side'];
function show(v) {
  if (!views.includes(v)) v = 'ideas';
  $$('#tabs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v));
  const side = v === 'side';
  $('#compare').hidden = !side;
  const grid = $('#grid');
  grid.className = side ? 'four' : '';
  if (v === 'patterns') {
    grid.className = 'wide';
    grid.replaceChildren(buildPatterns());
    $('#note').textContent = '20 dot patterns, six variants each. Press a tile to pause it; hover to speed it up.';
  } else if (v === 'states') {
    grid.replaceChildren(...STATES.map(stateCard));
    $('#note').textContent = 'Ten status indicators in the style of the references. Press one to change its word.';
  } else if (v === 'ideas') {
    grid.replaceChildren(...IDEAS.map(ideaCard));
    $('#note').textContent = `${IDEAS.length} feature ideas for finding AI resources, in Dotfield’s own look. Data inside them is sample data.`;
  } else if (side) {
    const i = +$('#which').value;
    grid.replaceChildren(...Object.keys(STYLES).map((s) => card(SAMPLES[i], i, s, `${STYLES[s].name} ${i + 1}`)));
    $('#note').textContent = `${SAMPLES[i].title}, the same job in all ${Object.keys(STYLES).length} styles.`;
  } else {
    grid.replaceChildren(...SAMPLES.map((m, i) => card(m, i, v, `${i + 1}. ${m.title}`)));
    $('#note').textContent = STYLES[v].note;
  }
}
for (const v of views) {
  const b = el(`<button type="button" data-v="${v}">${STYLES[v]?.name ?? ({ ideas: 'Ideas', states: 'States', patterns: 'Patterns' }[v] ?? 'Side by side')}</button>`);
  b.addEventListener('click', () => { history.replaceState(null, '', `#${v}`); show(v); });
  $('#tabs').append(b);
}
$('#which').append(...SAMPLES.map((m, i) => new Option(`${i + 1}. ${m.title}`, i)));
$('#which').addEventListener('change', () => show('side'));
addEventListener('hashchange', () => show(location.hash.slice(1)));
document.addEventListener('touchstart', () => {}, { passive: true });
show(location.hash.slice(1));
tally();
