// Ten status indicators: a small animated mark and a label. Press one to change its word.
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const box = (cls) => { const d = document.createElement('div'); d.className = cls; return d; };
const cell = (style = {}) => { const i = document.createElement('i'); for (const [k, v] of Object.entries(style)) i.style.setProperty(k, v); return i; };
function gridOf(rows, cols, cls, style = () => ({})) {
  const g = box(cls);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) g.append(cell({ '--r': r, '--c': c, '--d': r + c, ...style(r, c) }));
  return g;
}

const ICONS = {
  wave: () => gridOf(4, 4, 'g-wave'),
  scan: () => gridOf(5, 5, 'g-scan', (r, c) => ({ '--c': c })),
  bars: () => { const b = box('bars'); for (let i = 0; i < 4; i++) b.append(cell({ '--i': i })); return b; },
  orbit: () => { const b = box('orbit'); for (let a = 0; a < 3; a++) b.append(cell({ '--a': a })); return b; },
  checker: () => gridOf(4, 4, 'g-check', (r, c) => ({ '--p': (r + c) % 2 })),
  glow: () => gridOf(3, 3, 'g-glow'),
  ticks: () => { const b = box('ticks'); for (let i = 0; i < 24; i++) b.append(cell({ '--a': i * 15, '--o': (0.15 + 0.85 * ((i % 8) / 7)).toFixed(2) })); return b; },
  plus: () => { const g = box('g-plus'); for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) { const i = cell({ '--d': r + c }); i.classList.toggle('on', r === 2 || c === 2); g.append(i); } return g; },
  lines: () => { const b = box('lines'); for (let i = 0; i < 6; i++) b.append(cell({ '--i': i })); return b; },
  rings: () => {
    const b = box('rings');
    b.append(cell({ '--k': 0, left: '18.5px', top: '18.5px' }));
    [[1, 6, 5], [2, 12, 10], [3, 18, 15]].forEach(([k, n, rad]) => {
      for (let a = 0; a < n; a++) {
        const t = (a / n) * Math.PI * 2;
        b.append(cell({ '--k': k, left: `${(20 + Math.cos(t) * rad - 1.5).toFixed(1)}px`, top: `${(20 + Math.sin(t) * rad - 1.5).toFixed(1)}px` }));
      }
    });
    return b;
  },
};

export const STATES = [
  { key: 'wave', title: 'Dot wave', hint: 'A wave runs through the grid.', words: ['Thinking', 'Planning', 'Checking'], cls: 'st-wave', icon: 'wave' },
  { key: 'scan', title: 'Column scan', hint: 'Columns light up in turn.', words: ['Scanning', 'Indexing', 'Matching'], cls: 'st-scan', icon: 'scan' },
  { key: 'bars', title: 'Level bars', hint: 'Bars rise and fall out of step.', words: ['Reading', 'Summarising', 'Writing'], cls: 'st-bars', icon: 'bars' },
  { key: 'orbit', title: 'Orbit', hint: 'Three dots circle, fading as they go.', words: ['Sending', 'Connecting', 'Uploading'], cls: 'st-orbit', icon: 'orbit' },
  { key: 'checker', title: 'Checker shift', hint: 'Alternate cells swap back and forth.', words: ['Searching', 'Ranking', 'Comparing'], cls: 'st-checker', icon: 'checker' },
  { key: 'glow', title: 'Warm glow', hint: 'Amber dots glow, and the word shimmers.', words: ['Thinking', 'Analysing', 'Debugging'], cls: 'st-glow', icon: 'glow' },
  { key: 'ticks', title: 'Tick ring', hint: 'A ring of ticks turns, brighter on one side.', words: ['Agent thinking', 'Working', 'Almost there'], cls: 'st-ticks', icon: 'ticks' },
  { key: 'plus', title: 'Pixel cross', hint: 'A pixel cross flashes in steps.', words: ['Creating', 'Analysing', 'Posting'], cls: 'st-plus', icon: 'plus' },
  { key: 'lines', title: 'Scan lines', hint: 'A bright segment travels along each line.', words: ['Reading docs', 'Loading', 'Parsing'], cls: 'st-lines', icon: 'lines' },
  { key: 'rings', title: 'Pulse rings', hint: 'Concentric rings pulse outward.', words: ['Listening', 'Responding', 'Thinking'], cls: 'st-rings', icon: 'rings' },
];

// A pill with its mark and a word. Each press moves to the next word, with a short fade-in.
export function pill(s, buzz) {
  const n = el(`<button type="button" class="st ${s.cls}"><span class="ico" aria-hidden="true"></span><span class="word"></span></button>`);
  const word = n.querySelector('.word');
  n.querySelector('.ico').append(ICONS[s.icon]());
  let at = 0;
  const say = (text) => { n.setAttribute('aria-label', `${text}. Press to change`); word.textContent = text; };
  say(s.words[0]);
  n.addEventListener('click', () => {
    buzz();
    at = (at + 1) % s.words.length;
    say(s.words[at]);
    word.animate([{ opacity: 0, transform: 'translateY(6px)', filter: 'blur(3px)' }, { opacity: 1, transform: 'none', filter: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
  });
  return n;
}
