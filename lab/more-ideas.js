// Four more feature ideas. Sample data only.
const TOPICS = { 'language models': 9, 'open source': 7, 'courses': 6, 'datasets': 5, 'vision': 4, 'papers': 4, 'local': 3, 'API': 3, 'beginner': 3 };

export const MORE = [
  { key: 'cloud', title: 'Topic cloud', effort: 'small', why: 'Lets people explore by theme, not by category.',
    hint: 'press a word. Bigger words have more resources.', build({ el, buzz }) {
    const n = el(`<div class="cloud"><div class="words" role="group" aria-label="Topics"></div><output aria-live="polite">Press a topic</output></div>`);
    const box = n.querySelector('.words'), out = n.querySelector('output');
    const max = Math.max(...Object.values(TOPICS));
    let on = null;
    for (const [word, count] of Object.entries(TOPICS)) {
      const b = el(`<button type="button" aria-pressed="false">${word}</button>`);
      b.style.setProperty('--s', (0.85 + (count / max) * 0.7).toFixed(2));
      b.addEventListener('click', () => {
        buzz();
        on = on === word ? null : word;
        box.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x.textContent === on));
        out.textContent = on ? `${TOPICS[on]} resources tagged “${on}”` : 'Press a topic';
      });
      box.append(b);
    }
    return n;
  } },

  { key: 'flip', title: 'Flip for details', effort: 'small', why: 'Keeps a card short until someone asks for more.',
    hint: 'press the card to flip it, press again to flip back.', build({ el, buzz, still }) {
    const n = el(`<button type="button" class="flip" aria-pressed="false" aria-label="Flip card for details">
      <span class="face front"><strong>llama.cpp</strong><em>Open source</em></span>
      <span class="face back"><strong>Run it on your own machine</strong><span>C and C++ code. No account or cloud needed to start.</span></span></button>`);
    n.addEventListener('click', () => {
      buzz();
      const on = n.getAttribute('aria-pressed') !== 'true';
      n.setAttribute('aria-pressed', on);
      n.classList.toggle('turned', on);
    });
    return n;
  } },

  { key: 'ring', title: 'Progress ring', effort: 'small', why: 'Shows how far someone is through a course.',
    hint: 'press the steps to tick them off.', build({ el, buzz }) {
    const steps = ['Watch lesson 1', 'Watch lesson 2', 'Build a small model', 'Share what you made'];
    const n = el(`<div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50"/><circle class="bar" cx="60" cy="60" r="50"/></svg>
      <output>0 of 4</output><ul></ul></div>`);
    const ul = n.querySelector('ul'), out = n.querySelector('output'), bar = n.querySelector('.bar');
    const C = 2 * Math.PI * 50;
    bar.style.strokeDasharray = C;
    steps.forEach((s) => {
      const li = el(`<li><label><input type="checkbox"> <span>${s}</span></label></li>`);
      li.querySelector('input').addEventListener('change', () => {
        buzz();
        const done = ul.querySelectorAll('input:checked').length;
        bar.style.strokeDashoffset = C * (1 - done / steps.length);
        out.textContent = `${done} of ${steps.length}`;
      });
      ul.append(li);
    });
    bar.style.strokeDashoffset = C;
    return n;
  } },

  { key: 'stars', title: 'Rate a resource', effort: 'small', why: 'Helps the next person pick. Needs saved ratings to be useful.',
    hint: 'press a star. Ratings here are not saved.', build({ el, buzz, still }) {
    const n = el(`<div class="rate"><div class="stars" role="radiogroup" aria-label="Your rating">${[1, 2, 3, 4, 5].map((v) => `<button type="button" role="radio" aria-checked="false" aria-label="${v} star${v > 1 ? 's' : ''}">★</button>`).join('')}</div>
      <output aria-live="polite">Not rated yet</output></div>`);
    const stars = [...n.querySelectorAll('button')], out = n.querySelector('output');
    stars.forEach((s, i) => s.addEventListener('click', () => {
      buzz();
      stars.forEach((x, k) => { x.setAttribute('aria-checked', k === i); x.classList.toggle('on', k <= i); if (!still.matches) x.style.transitionDelay = `${Math.abs(k - i) * 50}ms`; });
      out.textContent = `You rated it ${i + 1} of 5`;
    }));
    return n;
  } },
];
