// 20 dot arrangements, each shown in six variants. A variant changes grid size, speed and colour.
const TAU = Math.PI * 2;
const bump = (x, w) => Math.exp(-(x * x) / w);
const fract = (x) => x - Math.floor(x);
const hash = (a) => fract(Math.sin(a * 12.9898) * 43758.5453);
const disc = (x, y) => x * x + y * y <= 1.02;
const square = () => true;
const ring = (x, y) => { const d = Math.hypot(x, y); return d > 0.55 && d <= 1.02; };
const frame = (x, y) => Math.max(Math.abs(x), Math.abs(y)) > 0.6;
const tri = (x, y) => y > -1.02 && Math.abs(x) <= (y + 1) / 2 + 0.05;
const diamond = (x, y) => Math.abs(x) + Math.abs(y) <= 1.05;

// mask(x, y) decides which cells exist. light(x, y, t, i, j, n) returns brightness 0..1.
// x and y run from -1 to 1; i and j are the cell's column and row.
export const PATTERNS = [
  { name: 'Ring', mask: ring, light: (x, y, t) => Math.pow((Math.cos(Math.atan2(y, x) - t * 2) + 1) / 2, 6) },
  { name: 'Breathing disc', mask: disc, light: (x, y, t) => 0.5 + 0.5 * Math.sin(t * 2 - Math.hypot(x, y) * 3) },
  { name: 'Diagonal wave', mask: square, light: (x, y, t) => Math.pow(0.5 + 0.5 * Math.sin((x + y) * 2.2 - t * 2), 3) },
  { name: 'Horizontal sweep', mask: square, light: (x, y, t) => bump(x - Math.sin(t) * 1.3, 0.12) },
  { name: 'Vertical sweep', mask: square, light: (x, y, t) => bump(y - Math.sin(t * 1.1) * 1.3, 0.12) },
  { name: 'Checkerboard', mask: square, light: (x, y, t, i, j) => ((i + j + Math.floor(t * 1.5)) % 2 ? 1 : 0.12) },
  { name: 'Plus', mask: square, light: (x, y, t) => (Math.abs(x) < 0.2 || Math.abs(y) < 0.2 ? 0.5 + 0.5 * Math.sin(t * 3 - Math.hypot(x, y) * 2) : 0.07) },
  { name: 'Cross', mask: square, light: (x, y, t) => (Math.abs(Math.abs(x) - Math.abs(y)) < 0.2 ? 0.5 + 0.5 * Math.sin(t * 3 - Math.hypot(x, y) * 2) : 0.07) },
  { name: 'Spiral', mask: disc, light: (x, y, t) => Math.pow((Math.sin(Math.atan2(y, x) * 2 - Math.hypot(x, y) * 6 + t * 2) + 1) / 2, 4) },
  { name: 'Radar', mask: disc, light: (x, y, t) => Math.pow(1 - fract((Math.atan2(y, x) - t) / TAU), 6) },
  { name: 'Pulse row', mask: square, light: (x, y, t) => bump(x - (fract(t * 0.4) * 2.4 - 1.2), 0.08) * (Math.abs(y) < 0.25 ? 1 : 0.12) },
  { name: 'Equalizer', mask: square, light: (x, y, t) => { const h = 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + x * 4)); return y > 1 - 2 * h ? 1 : 0.08; } },
  { name: 'Triangle', mask: tri, light: (x, y, t) => 0.5 + 0.5 * Math.sin(t * 2 + y * 3) },
  { name: 'Diamond', mask: diamond, light: (x, y, t) => bump(Math.abs(x) + Math.abs(y) - fract(t * 0.4) * 1.1, 0.08) },
  { name: 'Frame', mask: frame, light: (x, y, t) => Math.pow(0.5 + 0.5 * Math.cos((fract((Math.atan2(y, x) + Math.PI) / TAU) - t * 0.15) * TAU * 2), 8) },
  { name: 'Twinkle', mask: disc, light: (x, y, t, i, j) => (hash(i * 7.1 + j * 13.3 + Math.floor(t * 3)) > 0.82 ? 1 : 0.1) },
  { name: 'Snake', mask: square, light: (x, y, t, i, j, n) => {
    const k = j % 2 === 0 ? j * n + i : j * n + (n - 1 - i), N = n * n;
    const d = ((t * n * 1.5) % N - k + N) % N;
    return d < 8 ? 1 - d / 8 : 0.07;
  } },
  { name: 'Rain', mask: square, light: (x, y, t, i, j, n) => {
    const pos = fract(t * (0.2 + hash(i * 3.7) * 0.3) + hash(i * 1.9)) * 1.4 - 0.2;
    const d = pos - j / (n - 1);
    return d >= 0 && d < 0.35 ? 1 - d / 0.35 : 0.07;
  } },
  { name: 'Ripple', mask: square, light: (x, y, t) => { const d = Math.hypot(x, y); return bump(d - fract(t * 0.4) * 1.5, 0.05) + 0.5 * bump(d - fract(t * 0.4 + 0.5) * 1.5, 0.05); } },
  { name: 'Fill', mask: square, light: (x, y, t, i, j, n) => ((i + j) / (2 * n - 2) < fract(t * 0.15) * 1.3 ? 1 : 0.06) },
];

export const VARIANTS = [
  { n: 5, speed: 1, color: '#ffffff', label: '5×5 white' },
  { n: 7, speed: 0.6, color: '#ffb14a', label: '7×7 amber, slow' },
  { n: 9, speed: 1.4, color: '#8fb8ff', label: '9×9 blue' },
  { n: 7, speed: 2, color: '#7ef0b4', label: '7×7 green, quick' },
  { n: 6, speed: 0.8, color: '#ff8fb1', label: '6×6 pink' },
  { n: 11, speed: 1, color: '#e6e6e6', label: '11×11 fine' },
];

const SIZE = 96;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const dpr = Math.min(devicePixelRatio || 1, 2);

function draw(ctx, pat, v, t) {
  ctx.clearRect(0, 0, SIZE, SIZE);
  const n = v.n, s = SIZE / n, r = s * 0.32;
  ctx.fillStyle = v.color;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n) * 2 - 1, y = ((j + 0.5) / n) * 2 - 1;
    if (!pat.mask(x, y)) continue;
    const k = Math.min(1, Math.max(0, pat.light(x, y, t, i, j, n)));
    ctx.globalAlpha = 0.1 + 0.9 * k;
    ctx.beginPath();
    ctx.arc((i + 0.5) * s, (j + 0.5) * s, r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

const live = new Set();
let running = false, last = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  for (const tile of live) {
    if (!tile.canvas.isConnected) { live.delete(tile); continue; }
    tile.rate += ((tile.paused ? 0 : tile.hovered ? 1.8 : 1) - tile.rate) * Math.min(1, dt * 6);
    tile.time += dt * tile.v.speed * tile.rate;
    if (tile.visible) draw(tile.ctx, tile.pat, tile.v, tile.time);
  }
  if (live.size) requestAnimationFrame(loop);
  else running = false;
}

function tile(pat, v) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'pt';
  b.setAttribute('aria-pressed', 'false');
  b.setAttribute('aria-label', `${pat.name}, ${v.label}. Press to pause`);
  const c = document.createElement('canvas');
  c.width = SIZE * dpr; c.height = SIZE * dpr;
  c.style.width = `${SIZE}px`; c.style.height = `${SIZE}px`;
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cap = document.createElement('span');
  cap.textContent = v.label;
  b.append(c, cap);

  const state = { canvas: c, ctx, pat, v, time: 0, rate: 1, paused: false, hovered: false, visible: true };
  b.addEventListener('click', () => {
    state.paused = !state.paused;
    b.setAttribute('aria-pressed', state.paused);
    b.setAttribute('aria-label', `${pat.name}, ${v.label}. ${state.paused ? 'Paused, press to play' : 'Press to pause'}`);
  });
  if (!still.matches) {
    b.addEventListener('pointerenter', () => { state.hovered = true; });
    b.addEventListener('pointerleave', () => { state.hovered = false; });
    new IntersectionObserver(([e]) => { state.visible = e.isIntersecting; }).observe(c);
    live.add(state);
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); }
  } else {
    draw(ctx, pat, v, 1.3);
  }
  return b;
}

export function buildPatterns() {
  const wrap = document.createElement('div');
  wrap.className = 'pat-wrap';
  PATTERNS.forEach((pat, p) => {
    const sec = document.createElement('section');
    sec.className = 'pat';
    const h = document.createElement('h2');
    h.textContent = `${p + 1}. ${pat.name}`;
    const row = document.createElement('div');
    row.className = 'row';
    for (const v of VARIANTS) row.append(tile(pat, v));
    sec.append(h, row);
    wrap.append(sec);
  });
  return wrap;
}
