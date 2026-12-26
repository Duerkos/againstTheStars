// The skyline above the panels: every building you own stands somewhere on it.
import { BIOMES, BUILDINGS } from './data.js';
const hash = (a, b) => { let h = Math.imul(a ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(b + 77, 0xC2B2AE35); h ^= h >>> 15; h = Math.imul(h, 0x27D4EB2F); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const mix = (a, b, t) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const still = matchMedia('(prefers-reduced-motion: reduce)');
let storm = 0, wx = 0, last = 0, pop = 0, seenRun = null, ships = [];

function ridge(c, w, h, base, amp, seed, off) {
  c.beginPath(); c.moveTo(0, h);
  for (let x = 0; x <= w + 12; x += 12) { const u = (x + off) / 150; c.lineTo(x, base - amp * (Math.sin(u + seed) * 0.55 + Math.sin(u * 2.3 + seed * 3) * 0.3 + Math.sin(u * 5.1 + seed) * 0.15)); }
  c.lineTo(w, h); c.closePath(); c.fill();
}
const SHAPES = {
  Colony(c, s, r, lit) { const w = 13 + r * 9, h = 12 + r * 16; c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(-w / 2, -h); c.quadraticCurveTo(0, -h - w * 0.7, w / 2, -h); c.lineTo(w / 2, 0); c.fill(); c.fillStyle = lit; for (let y = 5; y < h; y += 6) for (let x = -w / 2 + 3; x < w / 2 - 3; x += 5) if ((x * 7 + y * 13 + r * 99) % 3 < 1.6) c.fillRect(x, -y, 2, 2.6); },
  Raw(c, s, r, lit) { const h = 20 + r * 16; c.lineWidth = 2; c.strokeStyle = c.fillStyle; c.beginPath(); c.moveTo(-7, 0); c.lineTo(0, -h); c.lineTo(7, 0); c.moveTo(-5, -h * 0.35); c.lineTo(5, -h * 0.35); c.moveTo(-3, -h * 0.65); c.lineTo(3, -h * 0.65); c.stroke(); c.fillRect(-10, -5, 20, 5); c.fillStyle = lit; c.fillRect(-1, -h - 2, 2.5, 2.5); },
  Power(c, s, r, lit) { const h = 12 + r * 9; c.fillRect(-1, -h, 2, h); c.beginPath(); c.moveTo(-13, -h + 5); c.lineTo(9, -h - 7); c.lineTo(13, -h - 4); c.lineTo(-9, -h + 8); c.fill(); c.fillStyle = lit; c.globalAlpha *= 0.6; c.fillRect(-6, -h, 6, 1.5); },
  Industry(c, s, r, lit, t) { const w = 22 + r * 8, h = 11 + r * 6; c.fillRect(-w / 2, -h, w, h); c.fillRect(-w / 2 + 3, -h - 16, 5, 17); c.fillRect(-w / 2 + 11, -h - 11, 5, 12); c.fillStyle = lit; c.fillRect(-w / 2 + 4, -5, w - 8, 2); c.globalAlpha *= 0.16; for (let i = 0; i < 3; i++) { const k = (t / 4 + i / 3 + r) % 1; c.beginPath(); c.arc(-w / 2 + 5 + k * 16, -h - 18 - k * 24, 2 + k * 6, 0, 7); c.fill(); } },
  Knowledge(c, s, r, lit) { const h = 11 + r * 12; c.fillRect(-8, -h, 16, h); c.beginPath(); c.arc(0, -h, 9, Math.PI, 0); c.fill(); c.save(); c.translate(0, -h - 6); c.rotate(-0.7); c.fillRect(-2, -13, 4, 12); c.restore(); c.fillStyle = lit; c.fillRect(-4, -h + 3, 8, 2); },
  Stability(c, s, r, lit, t) { const h = 38 + r * 26; c.beginPath(); c.moveTo(-6, 0); c.lineTo(-3, -h); c.lineTo(0, -h - 8); c.lineTo(3, -h); c.lineTo(6, 0); c.fill(); c.fillStyle = lit; c.globalAlpha *= 0.6 + 0.4 * Math.sin(t * 2 + r * 9); c.fillRect(-1, -h, 2, h - 6); },
};

export function drawScene(cv, s, now) {
  const w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
  const dpr = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext('2d'), dt = Math.min(0.2, (now - last) / 1000); last = now;
  const t = still.matches ? 0 : now / 1000; storm += ((s.storming ? 1 : 0) - storm) * Math.min(1, dt * 1.2); wx += dt;
  const P = BIOMES[s.biome].pal, seed = s.node + s.traits.length * 7 + s.name.length;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const dim = storm * 0.45, g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, mix(mix(P.sea, P.bg, 0.55), P.bg, dim)); g.addColorStop(0.75, mix(mix(P.sky, P.land[1], 0.35), P.bg, dim + 0.1)); g.addColorStop(1, mix(P.sky, P.bg, dim));
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { c.globalAlpha = (1 - storm) * 0.5 * hash(i, 5); const z = hash(i, 9) > 0.8 ? 2 : 1.2; c.fillRect(hash(i, 1) * w, hash(i, 2) * h * 0.45, z, z); } c.globalAlpha = 1;
  // the sun crosses once a year; the planet's own ring hangs behind it
  const yr = s.phase === 'run' ? Math.min(1, s.t / s.year) : 0.08, sx = w * (0.04 + yr * 0.92), sy = h * (0.52 - 0.4 * Math.sin(Math.PI * (0.12 + yr * 0.76)));
  c.save(); c.globalAlpha = 0.9 - storm * 0.6; const gl = c.createRadialGradient(sx, sy, 0, sx, sy, h * 0.5); gl.addColorStop(0, mix(P.acc, '#ffffff', 0.6)); gl.addColorStop(0.09, P.acc); gl.addColorStop(0.12, P.acc + '55'); gl.addColorStop(1, P.acc + '00'); c.fillStyle = gl; c.fillRect(sx - h * 0.5, sy - h * 0.5, h, h); c.restore();
  c.save(); c.globalAlpha = 0.28 - storm * 0.15; c.strokeStyle = mix(P.sky, '#ffffff', 0.5); for (const k of [0, 7, 11]) { c.lineWidth = k === 7 ? 1 : 2.5; c.beginPath(); c.ellipse(w * 0.62, h * 1.25, w * 0.62 + k, h * 1.12 + k, -0.12, Math.PI, 0); c.stroke(); } c.restore();
  // a moon with a shadow side
  const mx = w * (0.16 + 0.1 * hash(seed, 3)), my = h * 0.33, mr = Math.min(46, h * 0.2);
  c.save(); c.globalAlpha = 1 - storm * 0.6; c.beginPath(); c.arc(mx, my, mr, 0, 7); c.clip(); c.fillStyle = mix(P.sky, '#ffffff', 0.35); c.fillRect(mx - mr, my - mr, 2 * mr, 2 * mr); c.fillStyle = mix(P.sky, P.sea, 0.45); c.beginPath(); c.arc(mx - mr * 0.42, my + mr * 0.25, mr * 1.05, 0, 7); c.fill(); c.restore();
  c.fillStyle = mix(P.land[2], P.sky, 0.45 + dim * 0.3); ridge(c, w, h, h * 0.62, h * 0.12, seed, 0);
  c.fillStyle = mix(P.land[1], P.sky, 0.15); ridge(c, w, h, h * 0.75, h * 0.08, seed + 2, 300);
  // buildings, back row first
  const items = []; for (const id in s.b) for (let i = 0; i < Math.min(12, s.b[id]); i++) items.push([BUILDINGS[id].group, hash(id.length * 131 + id.charCodeAt(0) * 7 + id.charCodeAt(1), i), hash(id.charCodeAt(1) * 31 + id.length, i + 50), id]);
  items.sort((a, b) => a[2] - b[2]);
  const lit = storm > 0.5 ? P.acc : mix(P.acc, '#ffffff', 0.4), k0 = Math.min(1.7, h / 155) * (1 + 0.08 * s.epoch);
  // ships: arrivals come down, leavers go up
  if (seenRun !== s.seed + s.phase) { seenRun = s.seed + s.phase; pop = s.pop; ships = []; }
  if (s.pop !== pop) { for (let i = 0; i < Math.min(4, Math.abs(s.pop - pop)); i++) ships.push({ t: now + i * 90, up: s.pop < pop, x: hash(ships.length + s.pop, i) }); pop = s.pop; }
  let n = 0;
  for (const [grp, a, z] of items) {
    const spread = 0.34 + Math.min(0.62, items.length / 75), x = w * (0.56 + (a - 0.5) * spread), y = h * (0.8 + z * 0.14), k = k0 * (0.7 + z * 0.55), fall = s.phase === 'run' ? Math.max(0, 1 - Math.max(0, s.t - n++ * 1.1 / items.length) / 0.7) : 0;
    c.save(); c.translate(x, y - fall * fall * h * 0.9); c.scale(k, k); if (fall > 0) { c.fillStyle = P.acc; c.globalAlpha = 0.75; c.beginPath(); c.moveTo(-4, 0); c.lineTo(4, 0); c.lineTo(0, 16 + fall * 26); c.fill(); c.globalAlpha = 1; } c.fillStyle = mix(P.land[1], P.bg, 0.35 + z * 0.55); (SHAPES[grp] || SHAPES.Colony)(c, s, a, lit, t); c.restore();
  }
  ships = ships.filter(q => now < q.t + 1100);
  for (const q of ships) { const k = Math.max(0, (now - q.t) / 1100), e = q.up ? k * k : 1 - (1 - k) ** 2, x = w * (0.35 + q.x * 0.5) + (q.up ? k * 60 : (1 - e) * -70), y = q.up ? h * (0.8 - e) : h * (e * 0.82); c.globalAlpha = still.matches ? 0 : 1; c.fillStyle = '#ffffff'; c.fillRect(x - 2, y - 3, 4, 6); c.fillStyle = q.up ? P.acc : mix(P.acc, '#ffffff', 0.5); c.globalAlpha *= 0.55; c.fillRect(x - 1, q.up ? y + 3 : y - 25, 2, 22); c.globalAlpha = 1; }
  c.fillStyle = mix(P.land[0], P.bg, 0.45); ridge(c, w, h, h * 0.95, h * 0.035, seed + 5, 90);
  if (storm > 0.03) {
    c.strokeStyle = P.land[2]; c.lineWidth = 1.3; c.globalAlpha = storm * 0.5; c.beginPath();
    for (let i = 0; i < 90; i++) { const sp = 260 + 380 * hash(i, 7), x = ((hash(i, 8) * w + (still.matches ? 0 : wx * sp)) % (w + 80)) - 40, y = hash(i, 9) * h; c.moveTo(x, y); c.lineTo(x - 16 - sp / 22, y - 5); } c.stroke();
    c.globalAlpha = storm * 0.18; c.fillStyle = P.land[1]; c.fillRect(0, 0, w, h); c.globalAlpha = 1;
  }
}
