// Three ways to find a resource: command palette, "Surprise me" and a two-question guide.
// Each opens in a <dialog>, which handles Escape and keyboard focus for us.

// Two answers lead to one or a few resources, named exactly as in data.js
export const GUIDE = {
  'Learn how AI works': {
    'From scratch, in code': ['Neural Networks: Zero to Hero'],
    'By building something first': ['Practical Deep Learning for Coders'],
    'With pictures, before code': ['Neural networks by 3Blue1Brown'],
  },
  'Build something': {
    'Running on my own computer': ['Ollama library', 'llama.cpp'],
    'Calling a web API': ['Claude', 'Gemini API', 'OpenAI models'],
  },
  'Follow research': {
    'The newest work': ['arXiv, machine learning'],
    'Deep explanations': ['Transformer Circuits'],
  },
};

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const button = (text, onclick, className = 'pillbtn') => el('button', { type: 'button', textContent: text, onclick, className });
const link = (r, className, ...children) => el('a', { href: r.url, target: '_blank', rel: 'noopener', className }, ...children);

export function initFeatures({ resources, categories, pool, selectCategory, haptic, pulse }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const byName = new Map(resources.map((r) => [r.name, r]));
  const dialog = el('dialog', { id: 'sheet' });
  const body = el('div', { className: 'sheet-body' });
  const title = el('h2', { id: 'sheet-title' });
  const close = button('×', () => dialog.close(), 'sheet-close');
  close.setAttribute('aria-label', 'Close');
  dialog.setAttribute('aria-labelledby', 'sheet-title');
  dialog.append(el('header', {}, title, close), body);
  document.body.append(dialog);

  let timer = 0;
  dialog.addEventListener('close', () => clearInterval(timer));
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });   // tap outside

  function open(name, heading) {
    clearInterval(timer);
    dialog.dataset.view = name;
    title.textContent = heading;
    body.replaceChildren();
    if (!dialog.open) dialog.showModal();
  }

  const resourceCard = (r) => link(r, 'found-card', el('strong', { textContent: r.name }), el('span', { textContent: r.about }), el('em', { textContent: r.meta }));

  // ---- command palette ----
  function palette() {
    open('palette', 'Jump to');
    const input = el('input', { type: 'text', placeholder: 'Type a resource or a category', autocomplete: 'off', spellcheck: false, autofocus: true });
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-expanded', 'true');
    input.setAttribute('aria-controls', 'options');
    input.setAttribute('aria-label', 'Jump to a resource, category or action');
    const options = el('div', { id: 'options' });
    options.setAttribute('role', 'listbox');
    body.append(input, options);

    const commands = [
      { label: 'Help me choose', kind: 'Action', run: () => guide() },
      { label: 'Surprise me', kind: 'Action', run: () => surprise() },
      ...categories.map((c) => ({ label: c.label, kind: 'Category', run: () => { dialog.close(); selectCategory(c); document.getElementById('list').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' }); } })),
      ...resources.map((r) => ({ label: r.name, kind: r.meta, resource: r, text: `${r.name} ${r.about} ${r.meta} ${r.cat}` })),
    ];
    let items = [], at = 0;
    const mark = () => {
      items.forEach((x, i) => x.node.setAttribute('aria-selected', i === at));
      if (!items.length) return input.removeAttribute('aria-activedescendant');
      input.setAttribute('aria-activedescendant', items[at].node.id);
      items[at].node.scrollIntoView({ block: 'nearest' });
    };
    const draw = () => {
      const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
      items = commands.filter((c) => words.every((w) => (c.text ?? `${c.label} ${c.kind}`).toLowerCase().includes(w))).map((command, i) => {
        const parts = [el('span', { textContent: command.label }), el('em', { textContent: command.kind })];
        const node = command.resource ? link(command.resource, 'option', ...parts) : el('button', { type: 'button', className: 'option' }, ...parts);
        node.id = `option-${i}`;
        node.tabIndex = -1;
        node.setAttribute('role', 'option');
        node.addEventListener('pointermove', () => { if (at !== i) { at = i; mark(); } });
        node.addEventListener('click', () => { haptic(); command.run ? command.run() : setTimeout(() => dialog.close()); });
        return { command, node };
      });
      at = 0;
      options.replaceChildren(...(items.length ? items.map((x) => x.node) : [el('p', { textContent: 'Nothing matches. Try a shorter word.' })]));
      mark();
    };
    input.addEventListener('input', draw);
    input.addEventListener('keydown', (e) => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (step && items.length) { e.preventDefault(); at = (at + step + items.length) % items.length; mark(); }
      if (e.key === 'Enter' && !e.isComposing && items.length) { e.preventDefault(); items[at].node.click(); }
    });
    draw();
    input.focus();
  }

  // ---- surprise me ----
  let last = null;
  function surprise() {
    open('surprise', 'Surprise me');
    const cells = Array.from({ length: 49 }, () => el('i'));
    const grid = el('div', { className: 'shuffle' }, ...cells);
    grid.setAttribute('aria-hidden', 'true');
    const result = el('div', { className: 'result' });
    result.setAttribute('aria-live', 'polite');
    const again = button('Another one', () => { haptic(); roll(); });
    body.append(grid, result, again);

    function roll() {
      clearInterval(timer);
      // picks from what the list is showing, never the same one twice running
      let from = pool();
      if (from.length < 2) from = resources;
      const choices = from.filter((r) => r !== last);
      last = choices[Math.floor(Math.random() * choices.length)];
      const land = () => {
        cells.forEach((c, i) => {
          const d = Math.hypot((i % 7) - 3, Math.floor(i / 7) - 3);
          c.style.transitionDelay = `${d * 55}ms`;
          c.className = d < 0.5 || (d > 1.6 && d < 3.2) ? 'on' : '';
        });
        result.replaceChildren(resourceCard(last));
        pulse();
      };
      if (still.matches) return land();
      result.replaceChildren();
      let ticks = 0;
      timer = setInterval(() => {
        cells.forEach((c) => { c.style.transitionDelay = '0ms'; c.className = Math.random() > 0.65 ? 'on' : ''; });
        if (++ticks > 8) { clearInterval(timer); land(); }
      }, 70);
    }
    roll();
    again.focus();
  }

  // ---- two-question guide ----
  function guide() {
    open('guide', 'Help me choose');
    const steps = el('div', { className: 'steps' }, el('i'), el('i'), el('i'));
    steps.setAttribute('aria-hidden', 'true');
    const pane = el('div', { className: 'pane' });
    pane.setAttribute('aria-live', 'polite');
    body.append(steps, pane);

    function show(step, question, content, back) {
      [...steps.children].forEach((d, i) => d.classList.toggle('on', i <= step));
      const box = el('div', { className: 'question' }, el('h3', { textContent: question }), ...content);
      if (back) box.append(button('Back', () => { haptic(); back(); }, 'textbtn'));
      pane.replaceChildren(box);
      box.querySelector('button, a')?.focus();
    }
    const choose = (options, next) => Object.keys(options).map((o) => button(o, () => { haptic(); next(o); }));
    const first = () => show(0, 'What do you want to do?', choose(GUIDE, second));
    const second = (a) => show(1, 'How would you like to start?', choose(GUIDE[a], (b) => answer(a, b)), first);
    const answer = (a, b) => {
      const picks = GUIDE[a][b].map((name) => byName.get(name)).filter(Boolean);
      show(2, picks.length > 1 ? 'Start with one of these' : 'Start here', picks.map(resourceCard), () => second(a));
    };
    first();
  }

  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  const jump = document.getElementById('jump');
  jump.querySelector('kbd').textContent = mac ? '⌘K' : 'Ctrl K';
  const trigger = (id, fn) => document.getElementById(id).addEventListener('click', () => { haptic(); fn(); });
  trigger('jump', palette);
  trigger('surprise', surprise);
  trigger('guide', guide);
  addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      dialog.open && dialog.dataset.view === 'palette' ? dialog.close() : palette();
    }
  });
}
