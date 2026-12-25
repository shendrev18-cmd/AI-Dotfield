import * as THREE from 'three';

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const bump = (x, w) => Math.exp(-(x * x) / w);

// Lattices in a [-1, 1] box, y pointing down. `step` is the spacing between neighbours.
function disc(n) {
  const half = (n - 1) / 2, out = [];
  for (let row = 0; row < n; row++)
    for (let col = 0; col < n; col++) {
      const x = col - half, y = row - half;
      if (Math.hypot(x, y) <= half + 0.6) out.push({ x: x / half, y: y / half, col, row });
    }
  return { points: out, step: 1 / half };
}
function triangle(rows) {
  const step = 2 / (rows - 1), h = step * 0.866, out = [];
  for (let row = 0; row < rows; row++)
    for (let col = 0; col <= row; col++)
      out.push({ x: (col - row / 2) * step, y: (row - (rows - 1) / 2) * h, col, row });
  return { points: out, step };
}

// Brightness (0..1) of one dot at time t.
const patterns = {
  halo: (p, t) => bump(Math.hypot(p.x, p.y) - ((t * 0.55) % 1) * 1.5, 0.03),
  radar: (p, t) => {
    const phase = (((Math.atan2(p.y, p.x) / TAU - t * 0.42) % 1) + 1) % 1;
    return Math.pow(phase, 3.5);
  },
  checker: (p, t) => {
    const s = clamp(Math.sin(t * 2.4) * 2.2, -1, 1) * 0.5 + 0.5;
    return (p.col + p.row) % 2 ? 0.08 + 0.9 * s : 0.98 - 0.9 * s;
  },
  rail: (p, t) => bump(p.x - Math.sin(t * 1.5) * 1.05, 0.035),
  wave: (p, t) => Math.pow(0.5 + 0.5 * Math.sin(p.y * 4.2 + p.x * 2.4 - t * 2.8), 3),
  updraft: (p, t) => Math.pow((((p.y * 0.62 + t * 0.7) % 1) + 1) % 1, 3),
};

const vertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aLight;
  attribute float aAlpha;
  uniform float uRatio;
  uniform float uDist;
  varying float vLight;
  varying float vAlpha;
  varying float vPx;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float diameter = aSize * uDist / -mv.z * uRatio;
    gl_PointSize = diameter * 3.0;
    vPx = diameter;
    vLight = aLight;
    vAlpha = aAlpha;
  }
`;
const fragmentShader = /* glsl */ `
  varying float vLight;
  varying float vAlpha;
  varying float vPx;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 6.0;   // 1.0 = edge of the dot
    float aa = 2.0 / max(vPx, 2.0);
    float core = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, d);
    float halo = exp(-max(d - 1.0, 0.0) * 2.4) * (1.0 - smoothstep(2.4, 3.0, d));
    halo *= vLight * vLight * 0.3 * (1.0 - core);
    float a = (core + halo) * vAlpha;
    if (a < 0.004) discard;
    vec3 colour = mix(vec3(0.17), vec3(0.96), vLight);
    colour = (colour * core + vec3(halo)) / max(core + halo, 0.001);   // white glow, no rim on dim dots
    gl_FragColor = vec4(colour, a);
  }
`;

function cloud(count, material) {
  const geo = new THREE.BufferGeometry();
  const attr = (name, size) => {
    const a = new THREE.BufferAttribute(new Float32Array(count * size), size);
    a.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a.array;
  };
  const data = { pos: attr('position', 3), size: attr('aSize', 1), light: attr('aLight', 1), alpha: attr('aAlpha', 1) };
  const mesh = new THREE.Points(geo, material);
  mesh.frustumCulled = false;
  data.mesh = mesh;
  data.commit = () => { for (const k in geo.attributes) geo.attributes[k].needsUpdate = true; };
  return data;
}

export function createField(stage, canvas, matrixEl, categories, initialId) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const ratio = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(ratio);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 20000);
  const material = new THREE.ShaderMaterial({
    vertexShader, fragmentShader, transparent: true, depthTest: false,
    uniforms: { uRatio: { value: ratio }, uDist: { value: 1 } },
  });

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const byId = Object.fromEntries(categories.map((c) => [c.id, c]));

  // ---- the large matrix ----
  const big = { disc: disc(19), triangle: triangle(18) };
  const COUNT = Math.max(big.disc.points.length, big.triangle.points.length);
  const hero = cloud(COUNT, material);
  scene.add(hero.mesh);

  // every particle starts scattered in depth, then assembles once
  const parts = Array.from({ length: COUNT }, (_, i) => {
    const a = i * 2.39996, rad = 1.1 + ((i * 37) % 100) / 100;
    return { x: Math.cos(a) * rad, y: Math.sin(a) * rad, z: ((i * 53) % 100) / 50 - 1, size: 0.02, alpha: 0, light: 0 };
  });

  let active = byId[initialId];
  let morph = null;

  function morphTo(cat, origin, now, duration = 0.95) {
    const lattice = big[cat.shape];
    morph = {
      start: now,
      duration,
      items: parts.map((p, i) => {
        const to = lattice.points[i];
        const delay = clamp(Math.hypot(p.x - origin.x, p.y - origin.y) / 3) * 0.4;
        return {
          from: { ...p }, delay, to,
          x: to ? to.x : p.x * 0.4, y: to ? to.y : p.y * 0.4,
          size: to ? lattice.step * 0.56 : 0,
          alpha: to ? 1 : 0,
        };
      }),
    };
  }

  // ---- the six category glyphs ----
  const small = { disc: disc(5), triangle: triangle(4) };
  const glyphs = categories.map((c) => ({
    cat: c,
    el: stage.querySelector(`[data-glyph="${c.id}"]`),
    lattice: small[c.shape],
    energy: 0,
    pop: 0,       // 1 right after selection, decays to 0
    down: 0,      // 1 while the button is held
    squash: 0,
  }));
  const rail = cloud(glyphs.reduce((n, g) => n + g.lattice.points.length, 0), material);
  scene.add(rail.mesh);

  // ---- layout: one world unit is one CSS pixel on the z = 0 plane ----
  let box = { x: 0, y: 0, r: 100 };
  function measure() {
    const s = stage.getBoundingClientRect();
    renderer.setSize(s.width, s.height, false);
    const dist = s.height / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.aspect = s.width / s.height;
    camera.position.set(s.width / 2, -s.height / 2, dist);
    camera.far = dist * 3;
    camera.updateProjectionMatrix();
    material.uniforms.uDist.value = dist;
    const centre = (el) => {
      const b = el.getBoundingClientRect();
      return { x: b.left - s.left + b.width / 2, y: b.top - s.top + b.height / 2, r: b.width / 2 };
    };
    box = centre(matrixEl);
    box.r *= 0.86;
    for (const g of glyphs) g.at = centre(g.el);
    if (still.matches) requestAnimationFrame(frame);
  }

  // ---- pointer: the matrix leans toward it and lights the dots underneath ----
  const pointer = { x: 0, y: 0, inside: 0, near: 0 };
  const lean = { x: 0, y: 0 };
  stage.addEventListener('pointermove', (e) => {
    const s = stage.getBoundingClientRect();
    pointer.x = (e.clientX - s.left - box.x) / box.r;
    pointer.y = (e.clientY - s.top - box.y) / box.r;
    pointer.inside = 1;
  });
  stage.addEventListener('pointerleave', () => { pointer.inside = 0; });

  let hovered = null, pulseAt = -10, last = 0, running = false, visible = true;

  function frame(ms) {
    const now = ms / 1000;
    const dt = Math.min(now - last, 0.05);
    last = now;
    const calm = still.matches;
    const t = calm ? 1.3 : now;
    const follow = calm ? 1 : 1 - Math.exp(-dt * 6);

    pointer.near += (pointer.inside - pointer.near) * follow;
    lean.x += ((calm ? 0 : clamp(pointer.x, -1.5, 1.5) * pointer.inside) - lean.x) * follow * 0.6;
    lean.y += ((calm ? 0 : clamp(pointer.y, -1.5, 1.5) * pointer.inside) - lean.y) * follow * 0.6;
    const yaw = lean.x * 0.24 + (calm ? 0 : Math.sin(now * 0.45) * 0.07);
    const pitch = lean.y * 0.2;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);

    const light = patterns[active.pattern];
    const sincePulse = now - pulseAt;

    for (let i = 0; i < COUNT; i++) {
      const p = parts[i];
      let lift = 0;
      if (morph) {
        const m = morph.items[i];
        const k = calm ? 1 : clamp((now - morph.start - m.delay) / morph.duration);
        const e = ease(k), arc = Math.sin(Math.PI * e);
        const dx = m.x - m.from.x, dy = m.y - m.from.y;
        p.x = m.from.x + dx * e - dy * arc * 0.22;
        p.y = m.from.y + dy * e + dx * arc * 0.22;
        p.z = m.from.z * (1 - e) + arc * (0.18 + Math.hypot(dx, dy) * 0.25);
        p.size = m.from.size + (m.size - m.from.size) * e;
        p.alpha = m.from.alpha + (m.alpha - m.from.alpha) * e;
        const target = m.to ? 0.09 + 0.91 * light(m.to, t) : 0;
        p.light = m.from.light + (target - m.from.light) * e + arc * 0.2;
      } else {
        const to = big[active.shape].points[i];
        p.light = to ? 0.09 + 0.91 * light(to, t) : 0;
      }
      if (pointer.near > 0.01 && p.alpha > 0) {
        const hit = bump(Math.hypot(p.x - pointer.x, p.y - pointer.y), 0.05) * pointer.near;
        p.light += hit * 0.8;
        lift += hit * 0.16;
      }
      if (sincePulse < 0.9 && !calm) {
        const hit = bump(Math.hypot(p.x, p.y) - sincePulse * 1.8, 0.02) * (1 - sincePulse / 0.9);
        p.light += hit * 0.7;
        lift += hit * 0.1;
      }
      const z = p.z + lift;
      const x1 = p.x * cy + z * sy, z1 = -p.x * sy + z * cy;
      const y1 = p.y * cp - z1 * sp, z2 = p.y * sp + z1 * cp;
      hero.pos[i * 3] = box.x + x1 * box.r;
      hero.pos[i * 3 + 1] = -(box.y + y1 * box.r);
      hero.pos[i * 3 + 2] = z2 * box.r;
      hero.size[i] = p.size * box.r;
      hero.light[i] = clamp(p.light);
      hero.alpha[i] = p.alpha;
    }
    if (morph && (calm || now - morph.start > morph.duration + 0.4)) morph = null;

    let n = 0;
    for (const g of glyphs) {
      const want = g.cat === active ? 1 : g.cat.id === hovered ? 0.75 : 0;
      g.energy += (want - g.energy) * follow;
      g.pop *= Math.exp(-dt * 7);
      g.squash += (g.down - g.squash) * (calm ? 1 : 1 - Math.exp(-dt * 24));
      const bounce = calm ? 0 : g.pop * 0.24 - g.squash * 0.14;
      const spread = g.at.r * 0.74 * (1 + bounce), size = (g.cat.shape === 'disc' ? 6.4 : 7.4) * (1 + bounce);
      for (const pt of g.lattice.points) {
        const wave = patterns[g.cat.pattern](pt, t);
        rail.pos[n * 3] = g.at.x + pt.x * spread;
        rail.pos[n * 3 + 1] = -(g.at.y + pt.y * spread);
        rail.pos[n * 3 + 2] = g.energy * wave * 14;
        rail.size[n] = size;
        rail.light[n] = 0.02 + wave * (0.22 + 0.76 * g.energy) + 0.06 * g.energy;
        rail.alpha[n] = 1;
        n++;
      }
    }

    hero.commit();
    rail.commit();
    renderer.render(scene, camera);
  }

  function play() {
    const should = visible && !document.hidden && !still.matches;
    if (should !== running) {
      running = should;
      renderer.setAnimationLoop(should ? frame : null);
    }
    if (!should) requestAnimationFrame(frame);
  }

  new ResizeObserver(measure).observe(stage);
  document.fonts?.ready.then(measure);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; play(); }).observe(stage);
  document.addEventListener('visibilitychange', play);
  still.addEventListener('change', play);

  measure();
  morphTo(active, { x: 0, y: 0 }, performance.now() / 1000, 1.5);
  play();

  return {
    select(id) {
      active = byId[id];
      // the rearrangement ripples out from the side of the chosen category
      const g = glyphs.find((x) => x.cat === active);
      g.pop = 1;
      const origin = { x: (g.at.x - box.x) / box.r, y: (g.at.y - box.y) / box.r };
      const len = Math.max(Math.hypot(origin.x, origin.y), 1);
      morphTo(active, { x: origin.x / len, y: origin.y / len }, performance.now() / 1000);
      if (still.matches) requestAnimationFrame(frame);
    },
    hover(id) { hovered = id; if (still.matches) requestAnimationFrame(frame); },
    press(id, isDown) { const g = glyphs.find((x) => x.cat.id === id); if (g) g.down = isDown ? 1 : 0; },
    // let a ripple finish before starting another, so fast typing doesn't stutter
    pulse() { const now = performance.now() / 1000; if (now - pulseAt > 0.4) pulseAt = now; },
  };
}
