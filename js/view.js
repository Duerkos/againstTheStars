// Small tools the interface is built from: formatting, icons, and a DOM patcher
// that keeps elements alive so buttons never vanish from under a finger.
import { FX_TEXT, FLAT, RES } from './data.js';
export const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp'];
export function num(x) {
  const n = Math.abs(x); if (n < 1000) return n < 10 && n % 1 ? x.toFixed(n < 1 ? 2 : 1) : String(Math.round(x));
  const e = Math.min(SUF.length - 1, Math.floor(Math.log10(n * 1.0005) / 3)), v = x / 1000 ** e; return v.toFixed(Math.abs(v) < 10 ? 2 : Math.abs(v) < 100 ? 1 : 0) + SUF[e];
}
export const time = t => { t = Math.max(0, Math.ceil(t)); return t >= 3600 ? `${Math.floor(t / 3600)}h ${Math.floor(t % 3600 / 60)}m` : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
export const sign = x => (x > 0 ? '+' : x < 0 ? '−' : '') + num(Math.abs(x));

export function fxParts(fx) {
  return Object.keys(fx).filter(k => FX_TEXT[k] && fx[k]).map(k => { const [label, up] = FX_TEXT[k], v = fx[k], good = v > 0 === !!up; return { good, text: FLAT.has(k) ? `${sign(+v.toFixed(3))} ${label}` : `${v > 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}% ${label}` }; });
}
export const fxHtml = fx => fxParts(fx).map(p => `<span class="${p.good ? 'up' : 'dn'}">${p.text}</span>`).join(' ');

const I = {
  food: '<path d="M8 14V7M8 9C4 9 3 6 3 3c4 0 5 2 5 6zm0-2c0-4 2-5 5-5 0 4-1 6-5 6z"/>', ore: '<path d="M2 11l3-7 6-1 3 6-4 5H5zM5 4l3 5 6 0M8 9l-3 5"/>',
  crystal: '<path d="M8 1l4 5-4 9-4-9zM4 6h8"/>', alloy: '<path d="M4 5h8l3 7H1zM4 5l2 7M12 5l-2 7"/>', comfort: '<path d="M3 6h8v4a4 4 0 0 1-8 0zM11 7h2v3h-2M5 1v2M8 1v2"/>',
  circuit: '<path d="M4 4h8v8H4zM6 1v3M10 1v3M6 12v3M10 12v3M1 6h3M1 10h3M12 6h3M12 10h3"/>', insight: '<path d="M8 1a5 5 0 0 0-3 9v2h6v-2a5 5 0 0 0-3-9zM6 15h4"/>',
  relic: '<path d="M8 1l6 4v6l-6 4-6-4V5zM8 5v6M5 8h6"/>', credit: '<circle cx="8" cy="8" r="6"/><path d="M8 4v8M10 6H7a1 1 0 0 0 0 2h2a1 1 0 0 1 0 2H6"/>', energy: '<path d="M9 1L3 9h4l-1 6 6-8H8z"/>',
  echo: '<circle cx="8" cy="8" r="2"/><path d="M4 4a6 6 0 0 0 0 8M12 4a6 6 0 0 1 0 8"/>', shard: '<path d="M8 1l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>', people: '<circle cx="8" cy="5" r="3"/><path d="M2 15c0-8 12-8 12 0"/>',
  survey: '<circle cx="7" cy="7" r="4"/><path d="M10 10l5 5"/>', drop: '<path d="M8 1c3 4 5 6 5 9a5 5 0 0 1-10 0c0-3 2-5 5-9z"/>',
};
export const ico = r => `<svg class="i i-${r}" viewBox="0 0 16 16" aria-hidden="true">${I[r] || I.drop}</svg>`;
export const chips = (c, have) => Object.keys(c).map(r => `<span class="chip${have && have[r] + 1e-9 < c[r] ? ' lack' : ''}" title="${RES[r]?.name || r}">${ico(r)}${num(c[r])}</span>`).join('');

// ---------- patch: make `el` look like `html`, reusing nodes; data-k marks identity
let tpl;
export function patch(el, html) { if (el._h === html) return; el._h = html; tpl ??= document.createElement('template'); tpl.innerHTML = html; kids(el, tpl.content); }
function kids(a, b) {
  const keyed = new Map(); for (const n of a.childNodes) if (n.dataset?.k) keyed.set(n.dataset.k, n);
  let cur = a.firstChild;
  for (const n of [...b.childNodes]) {
    const k = n.dataset?.k; let m = k ? keyed.get(k) : cur;
    if (!k) while (m && m.dataset?.k && m.nodeName === n.nodeName) m = m.nextSibling; // never recycle a keyed node for an unkeyed one
    if (m && m.nodeName === n.nodeName && (m.dataset?.k || '') === (k || '')) { if (m !== cur) a.insertBefore(m, cur); else cur = cur.nextSibling; same(m, n); }
    else a.insertBefore(n, cur);
  }
  while (cur) { const x = cur.nextSibling; cur.remove(); cur = x; }
}
function same(m, n) {
  if (m.nodeType === 3) { if (m.data !== n.data) m.data = n.data; return; }
  if (m.nodeType !== 1) return;
  for (const { name, value } of [...n.attributes]) if (m.getAttribute(name) !== value) m.setAttribute(name, value);
  for (const { name } of [...m.attributes]) if (!n.hasAttribute(name) && !(name === 'open' && m.nodeName === 'DETAILS')) m.removeAttribute(name);
  if (m.nodeName === 'CANVAS' || m.nodeName === 'TEXTAREA') return;
  kids(m, n);
}
