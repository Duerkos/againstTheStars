import { BIOMES, CARGO, COMMANDS, SYSTEMS } from './data.js';
import * as E from './engine.js';
import * as M from './meta.js';
import { patch, num } from './view.js';
import { planHtml, runHtml } from './landing.js';
import { homeHtml, summaryHtml, menuHtml } from './home.js';
import { drawScene } from './scene.js';

const KEY = 'against-the-stars-3', OLD_KEY = 'against-the-stars-2', app = document.getElementById('app'), toastEl = document.getElementById('toast');
let m, run, ui, fc = null, lastSave = 0;
const freshUi = () => ({ home: 'sector', node: null, depth: 0, species: 'terran', cargo: [], trial: null, charter: 'industry', menu: false });

// ---------- saving
const pack = () => JSON.stringify({ m, run: run && { ...run, d: null }, ui: { ...ui, menu: false, jumpAsk: false, leaveAsk: false, wipeAsk: false }, at: Date.now() });
function unpack(str) {
  fc = null;
  const o = JSON.parse(str); if (o?.m?.v === 2 && o.m.sector?.nodes) { m = M.upgradeSave(o.m); run = null; ui = { ...freshUi(), depth: M.depthLimit(m) }; toast('Landings are new: plan first, then a short run. Your worlds and upgrades came along, and Ark spending was refunded.'); return; }
  if (o?.m?.v !== 3 || !o.m.sector?.nodes) throw new Error('not a save');
  const base = M.newMeta(1); m = { ...base, ...o.m, stats: { ...base.stats, ...o.m.stats } }; ui = { ...freshUi(), ...o.ui }; ui.cargo = ui.cargo.filter(c => CARGO[c]);
  M.tidy(m);
  run = o.run?.v === 3 ? o.run : null; if (run) { run.d = E.derive(run); run.d = E.derive(run); if (run.phase === 'run') run.speed = 0; }
  const away = Math.min(M.awayCap(m), Math.max(0, (Date.now() - (o.at || Date.now())) / 60000));
  if (away > 2) { const g = M.earn(m, away); if (g.echo >= 1) toast(`While you were away your colonies sent ${num(g.echo)} echoes.`); }
}
let mem = null;
function save() { lastSave = Date.now(); mem = pack(); try { localStorage.setItem(KEY, mem); } catch { /* private windows: play on without saving */ } }
function start() { let s = null; try { s = localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY); } catch { /* none */ } if (s) try { unpack(s); return; } catch (e) { console.warn('Could not read the save', e); try { localStorage.setItem(KEY + '-broken', s); } catch { /* full */ } } m = M.newMeta(); run = null; ui = freshUi(); }

let toastT; function toast(t) { toastEl.textContent = t; toastEl.className = 'show'; clearTimeout(toastT); toastT = setTimeout(() => (toastEl.className = ''), 4000 + t.length * 45); }

// ---------- a short guide, shown until the first world is settled, and once for every new system
function advice(s) {
  const lv = M.levelOf(m).lv;
  if (s.phase === 'plan') {
    if (!m.stats.runs) return '<b>One year to stand on its own.</b> Pick two blueprints and a doctrine, spend your matter on buildings, then land. There is no hurry: the clock only starts when you do.';
    const k = Object.keys(SYSTEMS).filter(x => +x <= lv && +x > (m.seenLv || 1)); if (k.length) return k.map(x => `<b>New: ${SYSTEMS[x][1].toLowerCase()}.</b> ${SYSTEMS[x][2]}`).join('<br>');
    return m.stats.wins ? null : '<b>Your last plan is still here.</b> Look for the goal that fell short, and move matter or crew towards it.';
  }
  return m.stats.wins || s.t > 9 ? null : '<b>Tap Rally</b> to double the crew for a moment. Save Brace for the storm.';
}

// ---------- drawing
function render() {
  let html;
  if (run && (run.won || run.lost)) html = summaryHtml(m, run, ui);
  else if (run?.phase === 'plan') { fc ??= E.forecast(run); const a = m.again; html = planHtml(run, fc, { tip: advice(run), last: a?.node === run.node && a.last?.depth === run.depth ? a.last : null, oracle: m.ark.oracle || 0 }); }
  else if (run) html = runHtml(run, advice(run));
  else html = homeHtml(m, ui);
  const P = run && !run.d ? null : run ? BIOMES[run.biome].pal : null, st = document.documentElement.style;
  for (const [k, v] of [['--bg', P?.bg], ['--panel', P?.panel], ['--line', P?.line], ['--acc', P?.acc]]) P ? st.setProperty(k, v) : st.removeProperty(k);
  patch(app, `<div class="${run ? (run.won || run.lost ? 'over' : 'landing') : 'home'}" data-k="${run ? (run.won || run.lost ? 'over' : run.phase) : 'home'}">${html}</div>${ui.menu ? `<div data-k="menu">${menuHtml(m, ui, run?.phase === 'run' && !run.won && !run.lost)}</div>` : ''}`);
}

// ---------- input
const click = {
  pause: () => { run.speed = run.speed ? 0 : 1; }, menu: () => { ui.menu = !ui.menu; ui.leaveAsk = ui.wipeAsk = false; },
  home: t => { if (run && (run.won || run.lost)) { const out = M.finish(m, run, ui.charter); run = null; ui.home = 'sector'; ui.trial = null; ui.jumpAsk = false; ui.depth = M.depthLimit(m); if (t !== 'again') toast(out.miles.length ? `Milestone reached. +${2 * out.miles.length}% production for good.` : `+${num(out.echo)} echoes.`); scrollTo(0, 0); } else if (t) { ui.home = t; ui.jumpAsk = false; } save(); },
  node: i => { ui.node = +i; ui.depth = Math.min(ui.depth, M.depthLimit(m)); if (innerWidth < 1000) requestAnimationFrame(() => app.querySelector('.plan')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); },
  depth: d => { ui.depth = Math.max(0, Math.min(M.depthLimit(m), Math.min(ui.depth, M.depthLimit(m)) + +d)); },
  species: k => { ui.species = k; }, trial: k => { ui.trial = ui.trial === k ? null : k; },
  cargo: k => { ui.cargo = ui.cargo.includes(k) ? ui.cargo.filter(x => x !== k) : [...ui.cargo, k].slice(-M.cargoSlots(m)); },
  again: () => { const id = run.node, d = run.depth, trial = run.lost ? run.trial : null; click.home('again'); ui.node = id; ui.depth = Math.min(d, M.depthLimit(m)); ui.trial = trial; if (M.reachable(m, m.sector.nodes[id])) click.land(); },
  land: () => { const n = m.sector.nodes[ui.node]; if (!n || !M.reachable(m, n)) return; run = M.launch(m, ui.node, { species: ui.species, cargo: ui.cargo, depth: Math.min(ui.depth, M.depthLimit(m)), trial: M.systems(M.levelOf(m).lv).includes('trials') ? ui.trial : null }); fc = null; ui.charter = n.charter || 'industry'; scrollTo(0, 0); save(); },
  cancel: () => { if (run?.phase === 'plan') { M.cancel(m, run); run = null; scrollTo(0, 0); save(); } },
  start: () => { if (run?.phase !== 'plan' || !E.ready(run)) return; M.keepPlan(m, run); m.seenLv = M.levelOf(m).lv; E.ACT.start(run); run.speed = 1; acc = 0; scrollTo(0, 0); save(); },
  charter: k => { ui.charter = k; }, ark: id => M.buyArk(m, id), garden: id => M.buyGarden(m, id), mastery: b => M.buyMastery(m, b), shard: id => M.buyShard(m, id),
  jump: () => { if (!ui.jumpAsk) { ui.jumpAsk = true; return; } ui.jumpAsk = false; M.jump(m); ui.node = null; ui.depth = M.depthLimit(m); save(); },
  leave: () => { if (!ui.leaveAsk) { ui.leaveAsk = true; return; } ui.menu = ui.leaveAsk = false; E.ACT.leave(run); },
  export: async () => { const t = document.getElementById('save'); t.value = btoa(unescape(encodeURIComponent(pack()))); t.select(); try { await navigator.clipboard.writeText(t.value); toast('Save copied.'); } catch { toast('Select the text and copy it.'); } },
  import: () => { const keep = pack(); try { unpack(decodeURIComponent(escape(atob(document.getElementById('save').value.trim())))); ui.menu = false; save(); toast('Save loaded.'); } catch { unpack(keep); toast('That text is not a save from this game.'); } },
  wipe: () => { if (!ui.wipeAsk) { ui.wipeAsk = true; return; } m = M.newMeta(); run = null; ui = freshUi(); save(); },
};
function act(str) {
  const [a, x, y] = str.split(':');
  if (click[a]) return click[a](x, y);
  if (!run || run.won || run.lost) return;
  const num2 = z => (z !== undefined && z !== '' && !isNaN(z) ? +z : z);
  if (E.ACT[a]) { fc = null; return E.ACT[a](run, num2(x), num2(y)); }
}
app.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.getAttribute('aria-disabled') === 'true') return; act(b.dataset.a); render(); });
app.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g[data-a]')) { e.preventDefault(); act(e.target.dataset.a); render(); } });
addEventListener('keydown', e => { if (e.target.matches?.('textarea,input')) return; if (e.key === 'Escape' && ui.menu) { ui.menu = false; render(); } if (run?.phase !== 'run' || run.won || run.lost || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'p' || (e.key === ' ' && !e.target.closest?.('button,summary'))) { e.preventDefault(); run.speed = run.speed ? 0 : 1; render(); } const c = Object.keys(COMMANDS)[+e.key - 1]; if (c) { act('command:' + c); render(); } });

// ---------- time
let last = performance.now(), acc = 0;
function step() {
  const now = performance.now(), dt = Math.min(120, (now - last) / 1000); last = now; M.earn(m, dt / 60);
  // a run is short, so it waits while nobody is looking
  if (run?.phase === 'run' && !run.won && !run.lost && run.speed && !ui.menu && !document.hidden) {
    acc = Math.min(1, acc + dt); while (acc >= E.TICK && !run.won && !run.lost) { E.tick(run); acc -= E.TICK; }
    if (run.won || run.lost) { ui.menu = false; scrollTo(0, 0); save(); }
  }
  if (!document.hidden) render();
  if (Date.now() - lastSave > 10000) save();
}
function frame(now) { const cv = document.getElementById('scene'); if (cv && run && !document.hidden) drawScene(cv, run, now); }
start(); render(); setInterval(step, 100); setInterval(() => requestAnimationFrame(frame), 50);
addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
// for the curious, and for tests
globalThis.game = { get m() { return m; }, get run() { return run; }, act, render, save };
