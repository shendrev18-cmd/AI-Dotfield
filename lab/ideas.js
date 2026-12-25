// Feature ideas for Dotfield, each a small working prototype. All data here is sample data.
const R = {
  Models: ['Hugging Face Models', 'Claude', 'Gemini API', 'OpenAI models', 'Ollama library'],
  Tools: ['llama.cpp', 'PyTorch', 'vLLM', 'LlamaIndex'],
  Papers: ['arXiv cs.LG', 'Attention Is All You Need', 'Transformer Circuits', 'Distill'],
  Datasets: ['HF Datasets', 'Common Crawl', 'Kaggle Datasets', 'OpenML'],
  Courses: ['Zero to Hero', 'fast.ai', '3Blue1Brown', 'HF LLM Course', 'CS231n'],
};
const ALL = Object.values(R).flat();
const $ = (s, n) => n.querySelector(s);
const $$ = (s, n) => [...n.querySelectorAll(s)];
const dots = (n) => '<i></i>'.repeat(n);

export const IDEAS = [
  { key: 'palette', title: 'Command palette', effort: 'small', why: 'Jump to any resource without scrolling.',
    hint: 'type, use the up and down arrows, press Enter.', build({ el, buzz }) {
    const n = el(`<div class="palette"><input type="text" aria-label="Jump to a resource" placeholder="Jump to…" autocomplete="off"><ul></ul><output></output></div>`);
    const input = $('input', n), ul = $('ul', n), out = $('output', n);
    let at = 0, hits = [];
    const mark = () => { $$('li', ul).forEach((li, i) => li.classList.toggle('on', i === at)); ul.style.setProperty('--at', at); ul.classList.toggle('none', !hits.length); };
    const draw = () => {
      hits = ALL.filter((x) => x.toLowerCase().includes(input.value.toLowerCase())).slice(0, 4);
      at = 0;
      ul.replaceChildren(...hits.map((h, i) => { const li = el(`<li><button type="button">${h}</button></li>`); li.onclick = () => { at = i; open(); }; li.onpointerenter = () => { at = i; mark(); }; return li; }));
      mark();
    };
    const open = () => { buzz(); mark(); out.textContent = hits[at] ? `Opened ${hits[at]}` : 'Nothing to open'; };
    input.addEventListener('input', () => { out.textContent = ''; draw(); });
    input.addEventListener('keydown', (e) => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (step && hits.length) { e.preventDefault(); at = (at + step + hits.length) % hits.length; mark(); }
      if (e.key === 'Enter') open();
    });
    draw();
    return n;
  } },

  { key: 'surprise', title: 'Surprise me', effort: 'small', why: 'Helps people who don’t know what to search for.',
    hint: 'press the button a few times.', build({ el, buzz, still }) {
    const n = el(`<div class="surprise"><div class="grid" aria-hidden="true">${dots(49)}</div><output aria-live="polite">Not sure where to start?</output><button type="button" class="btn">Surprise me</button></div>`);
    const cells = $$('.grid i', n), out = $('output', n), btn = $('button', n);
    let last = -1;
    btn.addEventListener('click', () => {
      buzz(); btn.disabled = true;
      let pick; do { pick = Math.floor(Math.random() * ALL.length); } while (pick === last);
      last = pick;
      const end = () => {
        cells.forEach((c, i) => { const d = Math.hypot((i % 7) - 3, Math.floor(i / 7) - 3); c.style.transitionDelay = `${d * 60}ms`; c.className = d > 1.6 && d < 3.2 ? 'on' : d < 0.5 ? 'on' : ''; });
        out.textContent = ALL[pick]; btn.disabled = false;
      };
      if (still.matches) return end();
      let ticks = 0;
      const timer = setInterval(() => {
        cells.forEach((c) => { c.style.transitionDelay = '0ms'; c.className = Math.random() > 0.65 ? 'on' : ''; });
        out.textContent = ALL[Math.floor(Math.random() * ALL.length)];
        if (++ticks > 9) { clearInterval(timer); end(); }
      }, 70);
    });
    return n;
  } },

  { key: 'swipe', title: 'Swipe to shortlist', effort: 'medium', why: 'A fast way to triage many resources on a phone.',
    hint: 'drag the card left or right, or use the buttons.', build({ el, buzz, still }) {
    const n = el(`<div class="swipe"><div class="deck"></div><div class="acts"><button type="button" class="btn">Skip</button><output aria-live="polite">0 saved</output><button type="button" class="btn">Save</button></div></div>`);
    const deck = $('.deck', n), out = $('output', n);
    let next = 0, saved = 0, busy = false;
    const make = () => { const name = ALL[next++ % ALL.length]; return el(`<div class="swipecard"><strong>${name}</strong><span>Drag to decide</span><b class="yes">Save</b><b class="no">Skip</b></div>`); };
    const fill = () => { while (deck.children.length < 3) deck.prepend(make()); };
    const top = () => deck.lastElementChild;
    const tilt = (card, x) => { card.style.transform = `translateX(${x}px) rotate(${x / 18}deg)`; card.style.setProperty('--yes', Math.max(0, Math.min(1, x / 70))); card.style.setProperty('--no', Math.max(0, Math.min(1, -x / 70))); };
    const decide = (dir) => {
      if (busy) return;
      busy = true; buzz();
      const card = top();
      if (dir > 0) out.textContent = `${++saved} saved`;
      card.classList.add('away'); tilt(card, dir * 360);
      setTimeout(() => { card.remove(); fill(); busy = false; }, still.matches ? 0 : 240);
    };
    let start = null;
    deck.addEventListener('pointerdown', (e) => { if (busy) return; start = e.clientX; top().classList.add('held'); deck.setPointerCapture(e.pointerId); });
    deck.addEventListener('pointermove', (e) => { if (start !== null) tilt(top(), e.clientX - start); });
    const release = (e) => {
      if (start === null) return;
      const x = e.type === 'pointerup' ? e.clientX - start : 0;
      start = null; top().classList.remove('held');
      if (Math.abs(x) > 80) decide(Math.sign(x)); else tilt(top(), 0);
    };
    deck.addEventListener('pointerup', release);
    deck.addEventListener('pointercancel', release);
    const [skip, save] = $$('button', n);
    skip.onclick = () => decide(-1); save.onclick = () => decide(1);
    fill();
    return n;
  } },

  { key: 'compare', title: 'Compare two', effort: 'medium', why: 'Answers “which of these should I use?”.',
    hint: 'choose any two.', build({ el, buzz }) {
    const data = { 'llama.cpp': ['Your computer', 'Yes', 'C++ tool'], 'Ollama': ['Your computer', 'Yes', 'Local app'], 'vLLM': ['Your server', 'Yes', 'Model server'], 'Gemini API': ['Google’s cloud', 'No', 'Web API'] };
    const n = el(`<div class="vs"><div class="chips">${Object.keys(data).map((k) => `<button type="button" aria-pressed="false">${k}</button>`).join('')}</div><div class="table" aria-live="polite"><p>Choose two to compare.</p></div></div>`);
    let chosen = [];
    $$('.chips button', n).forEach((b) => b.addEventListener('click', () => {
      const k = b.textContent;
      chosen = chosen.includes(k) ? chosen.filter((x) => x !== k) : [...chosen, k].slice(-2);
      buzz();
      $$('.chips button', n).forEach((x) => x.setAttribute('aria-pressed', chosen.includes(x.textContent)));
      const t = $('.table', n);
      if (chosen.length < 2) { t.innerHTML = `<p>${chosen.length ? 'Choose one more.' : 'Choose two to compare.'}</p>`; return; }
      t.innerHTML = `<table><tr><th></th>${chosen.map((c) => `<th>${c}</th>`).join('')}</tr>${['Runs on', 'Open source', 'Kind'].map((row, i) =>
        `<tr style="--i:${i}"><th>${row}</th>${chosen.map((c) => `<td>${data[c][i]}</td>`).join('')}</tr>`).join('')}</table>`;
    }));
    return n;
  } },

  { key: 'path', title: 'Learning path builder', effort: 'medium', why: 'Turns a list of links into a plan you can follow.',
    hint: 'reorder with the arrows and tick steps off.', build({ el, buzz, still }) {
    const n = el(`<div class="path"><div class="bar" aria-hidden="true">${dots(16)}</div><ol></ol></div>`);
    const ol = $('ol', n), bar = $$('.bar i', n);
    const progress = () => { const done = $$('input:checked', ol).length; bar.forEach((d, i) => d.classList.toggle('on', i < done * 4)); };
    ['3Blue1Brown', 'fast.ai', 'Zero to Hero', 'HF LLM Course'].forEach((name) => {
      const li = el(`<li><label><input type="checkbox"> <span>${name}</span></label><button type="button" aria-label="Move ${name} up">↑</button><button type="button" aria-label="Move ${name} down">↓</button></li>`);
      $('input', li).addEventListener('change', () => { buzz(); progress(); });
      $$('button', li).forEach((b, i) => b.addEventListener('click', () => {
        const other = i ? li.nextElementSibling : li.previousElementSibling;
        if (!other) return;
        buzz();
        const before = new Map([...ol.children].map((x) => [x, x.getBoundingClientRect().top]));
        ol.insertBefore(i ? other : li, i ? li : other);
        b.focus();
        if (!still.matches) for (const x of ol.children) {
          const dy = before.get(x) - x.getBoundingClientRect().top;
          if (dy) x.animate({ transform: [`translateY(${dy}px)`, 'none'] }, { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
        }
      }));
      ol.append(li);
    });
    return n;
  } },

  { key: 'guide', title: 'Two-question guide', effort: 'small', why: 'Gives beginners one clear starting point.',
    hint: 'answer both questions.', build({ el, buzz }) {
    const tree = { 'Learn how it works': { 'From scratch': 'Zero to Hero', 'By building first': 'fast.ai' }, 'Build something': { 'On my computer': 'Ollama library', 'With a web API': 'Gemini API' }, 'Follow research': { 'Newest work': 'arXiv cs.LG', 'Deep explanations': 'Transformer Circuits' } };
    const n = el(`<div class="guide"><div class="steps" aria-hidden="true">${dots(3)}</div><div class="pane"></div></div>`);
    const pane = $('.pane', n);
    const show = (step, title, options, pick) => {
      $$('.steps i', n).forEach((d, i) => d.classList.toggle('on', i <= step));
      const box = el(`<div class="q"><h3>${title}</h3></div>`);
      options.forEach((o) => { const b = el(`<button type="button" class="btn">${o}</button>`); b.onclick = () => { buzz(); pick(o); $('button', pane)?.focus(); }; box.append(b); });
      pane.replaceChildren(box);
    };
    const start = () => show(0, 'What do you want to do?', Object.keys(tree), (a) =>
      show(1, 'How would you like to start?', Object.keys(tree[a]), (b) =>
        show(2, `Start with ${tree[a][b]}`, ['Ask me again'], start)));
    start();
    return n;
  } },

  { key: 'map', title: 'Resource constellation', effort: 'large', why: 'Shows the whole collection at once, grouped by kind. A natural next job for Three.js.',
    hint: 'move over the dots, or press a group name.', build({ el, buzz, still }) {
    const n = el(`<div class="map"><canvas role="img" aria-label="Resources shown as clusters of dots"></canvas><output aria-live="polite">Point at a dot</output><div class="legend">${Object.keys(R).map((k) => `<button type="button" aria-pressed="false">${k}</button>`).join('')}</div></div>`);
    const canvas = $('canvas', n), ctx = canvas.getContext('2d'), out = $('output', n);
    const centres = [[0.18, 0.3], [0.5, 0.24], [0.82, 0.34], [0.3, 0.74], [0.7, 0.72]];
    const stars = Object.entries(R).flatMap(([group, names], g) => names.map((name, i) => {
      const a = (i / names.length) * Math.PI * 2 + g;
      return { group, name, x: centres[g][0] + Math.cos(a) * 0.09, y: centres[g][1] + Math.sin(a) * 0.17, p: i + g * 1.7 };
    }));
    let W = 0, H = 0, near = null, group = null, raf = 0, seen = false;
    const draw = (t = 0) => {
      ctx.clearRect(0, 0, W, H);
      for (const s of stars) {
        s.px = s.x * W + (still.matches ? 0 : Math.sin(t / 900 + s.p) * 3);
        s.py = s.y * H + (still.matches ? 0 : Math.cos(t / 1100 + s.p) * 3);
        const lit = s === near || s.group === group;
        if (lit) for (const o of stars) if (o.group === s.group && o.px) { ctx.strokeStyle = '#ffffff22'; ctx.beginPath(); ctx.moveTo(s.px, s.py); ctx.lineTo(o.px, o.py); ctx.stroke(); }
        ctx.beginPath(); ctx.arc(s.px, s.py, s === near ? 6.5 : 3.8, 0, 7);
        ctx.fillStyle = lit ? '#fff' : '#666'; ctx.shadowColor = '#fff'; ctx.shadowBlur = lit ? 10 : 0; ctx.fill(); ctx.shadowBlur = 0;
      }
    };
    const loop = (t) => { draw(t); raf = seen && !still.matches && canvas.isConnected ? requestAnimationFrame(loop) : 0; };
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
    new ResizeObserver(() => {
      W = canvas.clientWidth; H = canvas.clientHeight;
      const k = Math.min(devicePixelRatio, 2);
      canvas.width = W * k; canvas.height = H * k; ctx.setTransform(k, 0, 0, k, 0, 0); kick();
    }).observe(canvas);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; kick(); }).observe(canvas);
    const point = (e) => {
      const b = canvas.getBoundingClientRect();
      let best = null, d = 28;
      for (const s of stars) { const k = Math.hypot(s.px - (e.clientX - b.left), s.py - (e.clientY - b.top)); if (k < d) { d = k; best = s; } }
      if (best !== near) { near = best; out.textContent = best ? `${best.name}, ${best.group}` : 'Point at a dot'; kick(); }
    };
    canvas.addEventListener('pointermove', point);
    canvas.addEventListener('pointerdown', (e) => { point(e); if (near) buzz(); });
    $$('.legend button', n).forEach((b) => b.addEventListener('click', () => {
      group = group === b.textContent ? null : b.textContent; buzz();
      $$('.legend button', n).forEach((x) => x.setAttribute('aria-pressed', x.textContent === group));
      out.textContent = group ? `${group}: ${R[group].length} resources` : 'Point at a dot';
      kick();
    }));
    return n;
  } },

  { key: 'peek', title: 'Press and hold to peek', effort: 'medium', why: 'Lets people preview before leaving the page.',
    hint: 'hold a row, then let go. A quick press keeps it open.', build({ el, buzz }) {
    const items = { 'llama.cpp': 'Run language models locally in C and C++.', 'CS231n': 'Stanford’s course on deep learning for computer vision.', 'Common Crawl': 'An open archive of web crawl data.' };
    const n = el(`<div class="peek">${Object.keys(items).map((k) => `<button type="button" class="hold"><span>${k}</span><i aria-hidden="true"></i></button>`).join('')}<div class="pop" aria-live="polite" hidden><strong></strong><p></p></div></div>`);
    const pop = $('.pop', n);
    let timer = 0, held = false;
    const open = (name) => { $('strong', pop).textContent = name; $('p', pop).textContent = items[name]; pop.hidden = false; };
    const close = () => { pop.hidden = true; };
    $$('.hold', n).forEach((b) => {
      const name = b.textContent.trim();
      b.addEventListener('pointerdown', (e) => { if (e.button) return; held = false; b.classList.add('holding'); timer = setTimeout(() => { held = true; buzz(); open(name); }, 380); });
      const end = () => { clearTimeout(timer); b.classList.remove('holding'); if (held) close(); };
      b.addEventListener('pointerup', end); b.addEventListener('pointerleave', end); b.addEventListener('pointercancel', end);
      b.addEventListener('click', () => { if (held) { held = false; return; } pop.hidden ? open(name) : close(); });
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      b.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    });
    pop.addEventListener('click', close);
    return n;
  } },

  { key: 'time', title: 'How long have you got?', effort: 'small', why: 'Filters by the time someone really has. Needs a new time field in the data.',
    hint: 'move between the three lengths. The times are made up.', build({ el, buzz }) {
    const sets = [['3Blue1Brown, one video', 'Transformer Circuits, skim'], ['HF LLM Course, one chapter', 'Ollama, first local model'], ['Zero to Hero, several videos', 'fast.ai, first lessons', 'Build with LlamaIndex']];
    const n = el(`<div class="time"><div class="seg" role="radiogroup" aria-label="Time available">${['10 min', '1 hour', 'A weekend'].map((t, i) => `<button type="button" role="radio" aria-checked="${!i}">${t}</button>`).join('')}</div><div class="clock" aria-hidden="true">${dots(24)}</div><ul></ul></div>`);
    const show = (i) => {
      $$('.seg button', n).forEach((b, k) => b.setAttribute('aria-checked', k === i));
      $$('.clock i', n).forEach((d, k) => { d.style.transitionDelay = `${k * 18}ms`; d.classList.toggle('on', k < [4, 10, 24][i]); });
      $('ul', n).replaceChildren(...sets[i].map((t, k) => el(`<li style="--i:${k}">${t}</li>`)));
    };
    $$('.seg button', n).forEach((b, i) => b.addEventListener('click', () => { buzz(); show(i); }));
    show(0);
    return n;
  } },

  { key: 'undo', title: 'Remove with undo', effort: 'small', why: 'Safer than a “are you sure?” box for a saved list.',
    hint: 'remove something, then undo it within five seconds.', build({ el, buzz }) {
    const n = el(`<div class="shelf"><ul></ul><div class="toast" role="status" hidden><span></span><button type="button" class="btn">Undo</button><i aria-hidden="true"></i></div></div>`);
    const ul = $('ul', n), toast = $('.toast', n);
    let undo = null, timer = 0;
    ['PyTorch', 'OpenML', 'Distill'].forEach((name) => {
      const li = el(`<li><span>${name}</span><button type="button" aria-label="Remove ${name}">×</button></li>`);
      $('button', li).onclick = () => {
        buzz();
        const after = li.nextSibling;
        li.remove();
        undo = () => ul.insertBefore(li, after?.isConnected ? after : null);
        $('span', toast).textContent = `Removed ${name}`;
        toast.hidden = true; void toast.offsetWidth; toast.hidden = false;
        clearTimeout(timer); timer = setTimeout(() => { toast.hidden = true; }, 5000);
      };
      ul.append(li);
    });
    $('.toast button', n).onclick = () => { buzz(); undo?.(); toast.hidden = true; clearTimeout(timer); };
    return n;
  } },

  { key: 'tags', title: 'Stack several tags', effort: 'medium', why: 'Narrows faster than one category at a time. Needs tags in the data.',
    hint: 'turn on two or three. The tags are made up.', build({ el, buzz }) {
    const tags = ['Free', 'Runs locally', 'Beginner', 'Has code'];
    const rule = [(i) => i % 4 !== 3, (i) => i % 3 === 0, (i) => i % 2 === 0, (i) => i % 5 < 3];
    const n = el(`<div class="tags"><div class="chips">${tags.map((t) => `<button type="button" aria-pressed="false">${t}</button>`).join('')}</div><div class="field" aria-hidden="true">${dots(22)}</div><output aria-live="polite">22 of 22 match</output></div>`);
    const chips = $$('.chips button', n);
    chips.forEach((b) => b.addEventListener('click', () => {
      buzz();
      b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
      let count = 0;
      $$('.field i', n).forEach((d, i) => {
        const ok = chips.every((c, k) => c.getAttribute('aria-pressed') !== 'true' || rule[k](i));
        count += ok; d.classList.toggle('off', !ok); d.style.transitionDelay = `${i * 12}ms`;
      });
      $('output', n).textContent = `${count} of 22 match`;
    }));
    return n;
  } },

  { key: 'fresh', title: 'New since your last visit', effort: 'medium', why: 'Gives people a reason to come back. Needs dates in the data.',
    hint: 'press the badge.', build({ el, buzz }) {
    const n = el(`<div class="fresh"><button type="button" class="btn" aria-expanded="false">What’s new <b>3</b></button><ul inert>${['A new course', 'A new dataset', 'A new tool'].map((t, i) => `<li style="--i:${i}"><i></i>${t} (example)</li>`).join('')}</ul></div>`);
    const b = $('button', n);
    b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') !== 'true';
      buzz(); b.setAttribute('aria-expanded', open); n.classList.toggle('open', open); $('ul', n).inert = !open;
      if (open) n.classList.add('read');
    });
    return n;
  } },
];
