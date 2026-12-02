// Wildlands Lab: run many simulated games and see what wins. Bots play in background workers against the same
// opponent library the game uses; the report lists builds, animals, trinkets and kill times.
// v0.8.6: a job keeps running while you play (progress pill in the GBC frame), progress is saved every few runs
// and picks up again after a reload or a Chrome pause, the screen stays awake on the Lab screen (Wake Lock),
// runs up to 10,000, and report icons open the animal's card. Results are counted as they arrive (no per-run list),
// so even 10,000 runs fit in a small save.
import { MON, TRINKET, RANKS, VERSION } from './data.js?v=0.8.6';
import { monImg } from './art.js?v=0.8.6';

const KEY = 'pocketomon.lab.v1', KEY_JOB = 'pocketomon.lab.job.v2';
const BOTS = { casual: 'Casual', tryhard: 'Tryhard', smart: 'Smart (evolved)' };
// rough seconds per run on a phone, for the time estimate (updated live once runs come back)
const GUESS = { casual: 0.08, tryhard: 0.12, smart: 4 };
const SIZES = [10, 100, 500, 2000, 10000];
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const loadK = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const saveK = (k, o) => { try { if (o == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(o)); } catch { /* full or private mode */ } };
const load = () => loadK(KEY) || {}, save = (o) => saveK(KEY, o);

const saved0 = load();
const st = { root: null, back: null, hooks: {}, opts: saved0.opts || { n: 100, bot: 'smart', mode: 'normal', rank: 0 }, job: null, report: saved0.report || null, rate: 0, wake: null };
const listeners = new Set();
const notify = () => { for (const f of listeners) { try { f(); } catch { /* */ } } };
export const onLabChange = (f) => { listeners.add(f); };
export const labStatus = () => (st.job ? { done: st.job.done, n: st.job.n } : null);

export function renderLab(root, back, hooks = {}) {
  st.root = root; st.back = back; st.hooks = hooks;
  draw(); wakeOn();
}
// the game calls this whenever another screen is shown: the job keeps going, only the screen is let go
export function leaveLab() {
  if (!st.root) return;
  st.root.onclick = null; st.root.onchange = null; st.root = null; wakeOff();
}
// on app start: pick up a saved, unfinished job (same game version only: other versions have other opponents)
export function resumeLab() {
  if (st.job) return;
  const j = loadK(KEY_JOB);
  if (!j) return;
  if (j.v !== VERSION || !j.doneBits || j.done >= j.n) { saveK(KEY_JOB, null); return; }
  startJob(j);
}

function draw() {
  if (!st.root) return;
  const o = st.opts, j = st.job;
  const sel = (k, list) => `<select data-lab-opt="${k}" ${j ? 'disabled' : ''}>${list.map(([v, t]) => `<option value="${v}" ${String(o[k]) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const eta = (n) => { const s = n * (st.rate || GUESS[o.bot]) / workerCount(); return s < 90 ? `~${Math.max(1, Math.round(s))}s` : s < 5400 ? `~${Math.round(s / 60)} min` : `~${(s / 3600).toFixed(1)} h`; };
  st.root.innerHTML = `<div class="lab scroll">
    <header class="gpanel lab-top"><button class="gbtn sq" data-lab="back" aria-label="Back">◀</button><b>THE LAB</b><small>SIMULATED RUNS</small></header>
    <section class="gdlg lab-card">
      <div class="lab-row"><label>RUNS</label>${sel('n', SIZES.map(v => [v, v.toLocaleString('en')]))}</div>
      <div class="lab-row"><label>PLAYER</label>${sel('bot', Object.entries(BOTS))}</div>
      <div class="lab-row"><label>MODE</label>${sel('mode', [['normal', 'Normal'], ['ranked', 'Ranked']])}</div>
      ${o.mode === 'ranked' ? `<div class="lab-row"><label>RANK</label>${sel('rank', RANKS.map((r, i) => [i, `${r.icon} ${r.name}`]))}</div>` : ''}
      <div class="lab-note">▶ Estimated: <b>${eta(j ? j.n - j.done : o.n)}</b> on ${workerCount()} core${workerCount() > 1 ? 's' : ''}. It keeps running while you play (the LAB pill up top shows how far it is) and picks up again after a reload.</div>
      ${j ? `<div class="lab-prog"><div style="width:${(j.done / j.n * 100).toFixed(1)}%"></div></div>
        <div class="lab-note">${j.done.toLocaleString('en')} / ${j.n.toLocaleString('en')} runs · ${j.left}${j.resumed ? ' · resumed' : ''}</div>
        <button class="gbtn" data-lab="stop">■ STOP AND SHOW REPORT</button>`
      : '<button class="gbtn red" data-lab="start">▶ RUN SIMULATION</button>'}
    </section>
    ${st.report ? reportHtml(st.report) : '<div class="gdlg lab-note center">No report yet. Smart players test every buy in simulation, so they are slow but play close to the best builds.</div>'}
  </div>`;
  st.root.onclick = (e) => {
    const m = e.target.closest('[data-lab-mon]');
    if (m && st.hooks.openCard) { st.hooks.openCard(m.dataset.labMon); return; }
    const a = e.target.closest('[data-lab]'); if (!a) return;
    if (a.dataset.lab === 'back') { const b = st.back; leaveLab(); b(); }
    else if (a.dataset.lab === 'start') { startJob(null); wakeOn(); }
    else if (a.dataset.lab === 'stop') stopJob();
  };
  st.root.onchange = (e) => {
    const k = e.target.dataset.labOpt; if (!k) return;
    st.opts[k] = k === 'n' || k === 'rank' ? Number(e.target.value) : e.target.value;
    save({ opts: st.opts, report: st.report }); draw();
  };
}

// ------------------------------------------------------------------ screen wake lock (Lab screen only, while a job runs)
async function wakeOn() {
  if (!st.root || !st.job || st.wake || !navigator.wakeLock || document.visibilityState !== 'visible') return;
  try { st.wake = await navigator.wakeLock.request('screen'); st.wake.addEventListener('release', () => { st.wake = null; }); } catch { st.wake = null; }
}
function wakeOff() { if (st.wake) { try { st.wake.release(); } catch { /* */ } st.wake = null; } }

const workerCount = () => Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
const seedOf = (j, i) => j.base + i * 13 + 1;

// ------------------------------------------------------------------ jobs
function startJob(savedJob) {
  const j = savedJob ? { ...savedJob, resumed: true } : (() => {
    const o = { ...st.opts }, n = o.n;
    return { v: VERSION, o, n, base: (Date.now() % 1e6) * 10, done: 0, doneBits: '0'.repeat(n), acc: newAcc(), elapsed: 0 };
  })();
  j.t0 = performance.now(); j.workers = []; j.left = 'starting…'; j.lastMsg = Date.now(); j.saveAt = 0; j.done0 = j.done;
  st.job = j;
  spawn(j);
  persist(true); draw(); notify();
}
function spawn(j) {
  for (const w of j.workers) w.terminate();
  j.workers = []; j.finished = 0;
  const todo = []; for (let i = 0; i < j.n; i++) if (j.doneBits[i] !== '1') todo.push(i);
  if (!todo.length) { finish(); return; }
  const k = Math.min(workerCount(), todo.length);
  j.k = k;
  for (let w = 0; w < k; w++) {
    const seeds = todo.filter((_, q) => q % k === w).map(i => seedOf(j, i));
    const wk = new Worker(new URL('./labworker.js?v=0.8.6', import.meta.url), { type: 'module' });
    wk.onmessage = (e) => onMsg(j, wk, e.data);
    wk.onerror = (e) => { j.acc.errors++; j.left = 'worker error: ' + (e.message || 'unknown'); j.finished++; if (j.finished >= j.k) finish(); else draw(); };
    wk.postMessage({ seeds, bot: j.o.bot, mode: j.o.mode, rank: j.o.rank });
    j.workers.push(wk);
  }
}
function onMsg(j, wk, m) {
  if (st.job !== j) return;
  j.lastMsg = Date.now();
  if (m.seed !== undefined && (m.run || m.error)) {
    const i = Math.round((m.seed - j.base - 1) / 13);
    if (i >= 0 && i < j.n && j.doneBits[i] !== '1') {
      j.doneBits = j.doneBits.slice(0, i) + '1' + j.doneBits.slice(i + 1); j.done++;
      if (m.run) addRun(j.acc, m.run); else j.acc.errors++;
    }
  }
  if (m.done) { j.finished++; wk.terminate(); }
  const sec = (performance.now() - j.t0) / 1000 + 0.001, did = j.done - j.done0;
  if (did > 0) { st.rate = sec / did * j.k; const rest = (j.n - j.done) * sec / did; j.left = rest < 90 ? `${Math.round(rest)}s left` : rest < 5400 ? `${Math.round(rest / 60)} min left` : `${(rest / 3600).toFixed(1)} h left`; }
  if (j.done >= j.n || j.finished >= j.k) { finish(); return; }
  persist(false);
  if (m.done || j.done % Math.max(1, Math.round(j.n / 200)) === 0) { draw(); notify(); }
}
// saved every ~3 seconds (and always on start/finish), so a reload loses only the runs in flight
function persist(force) {
  const j = st.job; if (!j) return;
  const now = Date.now(); if (!force && now - j.saveAt < 3000) return;
  j.saveAt = now;
  const { workers, t0, left, lastMsg, saveAt, finished, k, done0, resumed, ...keep } = j;
  keep.elapsed = (j.elapsed || 0) + (performance.now() - j.t0) / 1000;
  saveK(KEY_JOB, keep);
}
function stopJob() { if (!st.job) return; finish(); }
function finish() {
  const j = st.job; if (!j) return;
  st.job = null;
  for (const w of j.workers) w.terminate();
  saveK(KEY_JOB, null);
  if (j.done) { st.report = buildReport(j); save({ opts: st.opts, report: st.report }); }
  wakeOff(); draw(); notify();
}
// a frozen or killed tab: when it comes back, restart the workers if nothing arrived for a while
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') { persist(true); return; }
  const j = st.job;
  if (j && Date.now() - j.lastMsg > 20000) { j.lastMsg = Date.now(); j.resumed = true; spawn(j); draw(); }
  wakeOn();
});
window.addEventListener('pagehide', () => persist(true));

// ------------------------------------------------------------------ counting results as they arrive
function newAcc() { return { n: 0, wins: 0, champs: 0, errors: 0, tags: {}, animals: {}, champAnimals: {}, trinkets: {}, cores: {}, days: {}, best: [] }; }
const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
function addRun(A, r) {
  A.n++; A.wins += r.wins; if (r.champ) A.champs++;
  for (const t of r.tags) { const x = A.tags[t] || (A.tags[t] = [0, 0, 0]); x[0]++; x[1] += r.wins; x[2] += r.champ ? 1 : 0; }
  const ids = [...new Set(r.team.map(m => m.id))].sort();
  for (const id of ids) { A.animals[id] = (A.animals[id] || 0) + 1; if (r.champ) A.champAnimals[id] = (A.champAnimals[id] || 0) + 1; }
  for (const id of new Set(r.trinkets)) A.trinkets[id] = (A.trinkets[id] || 0) + 1;
  for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) for (let c = b + 1; c < ids.length; c++) { const k = ids[a] + '|' + ids[b] + '|' + ids[c]; A.cores[k] = (A.cores[k] || 0) + 1; }
  const keys = Object.keys(A.cores);
  if (keys.length > 600) { const keep = keys.sort((x, y) => A.cores[y] - A.cores[x]).slice(0, 300); const o = {}; for (const k of keep) o[k] = A.cores[k]; A.cores = o; }
  for (const [d, t, w] of r.fights) { const x = A.days[d] || (A.days[d] = { n: 0, w: 0, h: {} }); x.n++; x.w += w; if (w) { const k = Math.round(t); x.h[k] = (x.h[k] || 0) + 1; } }
  if (r.champ) {
    const t = med(r.fights.filter(f => f[2]).map(f => f[1]));
    A.best.push({ team: r.team, trinkets: r.trinkets.length, t }); A.best.sort((a, b) => a.t - b.t); A.best.length = Math.min(5, A.best.length);
  }
}
const histMed = (h) => { const e = Object.entries(h).map(([k, v]) => [Number(k), v]).sort((a, b) => a[0] - b[0]); const tot = e.reduce((a, x) => a + x[1], 0); if (!tot) return null; let c = 0; for (const [k, v] of e) { c += v; if (c * 2 >= tot) return k; } return null; };

// ------------------------------------------------------------------ report
function buildReport(j) {
  const A = j.acc, N = Math.max(1, A.n), o = j.o, top = (obj, n) => Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, n);
  return {
    v: VERSION, when: new Date().toISOString().slice(0, 16).replace('T', ' '), o, n: A.n, stopped: j.done < j.n, errors: A.errors,
    secs: Math.round((j.elapsed || 0) + (performance.now() - j.t0) / 1000),
    champ: A.champs / N, wins: A.wins / N,
    tags: Object.entries(A.tags).sort((a, b) => b[1][0] - a[1][0]).slice(0, 10).map(([t, x]) => [t, x[0], x[1] / x[0], x[2]]),
    animals: top(A.animals, 15).map(([id, c]) => [id, c, A.champAnimals[id] || 0]),
    unused: Object.keys(MON).filter(id => id !== 'legegg' && !A.animals[id]),
    trinkets: top(A.trinkets, 10), cores: top(A.cores, 8),
    days: Object.entries(A.days).map(([d, x]) => [Number(d), x.n, x.w / x.n, histMed(x.h)]).sort((a, b) => a[0] - b[0]),
    best: A.best, champs: A.champs,
  };
}
const pc = (x) => `${Math.round(x * 100)}%`;
const name = (id) => (MON[id] ? MON[id].name : id);
const icon = (m) => { const id = typeof m === 'string' ? m : m.id; return `<span class="lab-mon ${m.shiny ? 'sh' : ''}" data-lab-mon="${id}" role="button" title="${esc(name(id))}">${monImg(m)}</span>`; };
function reportHtml(r) {
  const o = r.o, mode = o.mode === 'ranked' ? `Ranked ${RANKS[o.rank].icon} ${RANKS[o.rank].name}` : 'Normal';
  const bar = (v, max) => `<i class="lab-bar" style="--w:${Math.round(v / Math.max(1, max) * 100)}%"></i>`;
  const amax = r.animals.length ? r.animals[0][1] : 1, tmax = r.tags.length ? r.tags[0][1] : 1;
  return `<section class="gdlg lab-card report">
    <div class="lab-h">REPORT · ${esc(BOTS[o.bot].toUpperCase())} · ${esc(mode.toUpperCase())}</div>
    <div class="lab-note">${r.n.toLocaleString('en')} runs${r.stopped ? ' (stopped early)' : ''} · ${r.secs < 120 ? r.secs + 's' : Math.round(r.secs / 60) + ' min'} · v${esc(r.v)} · ${esc(r.when)}${r.errors ? ` · ${r.errors} errors` : ''}</div>
    <div class="lab-stats"><div><b>${pc(r.champ)}</b><small>CHAMPIONS</small></div><div><b>${r.wins.toFixed(1)}</b><small>AVG WINS</small></div><div><b>${r.champs}</b><small>TITLES</small></div></div>
    <div class="lab-h2">MOST PLAYED BUILDS</div>
    <table class="lab-t"><tr><th>build</th><th>teams</th><th>wins</th><th>titles</th></tr>
      ${r.tags.map(([t, c, w, ch]) => `<tr><td>${esc(t)}${bar(c, tmax)}</td><td>${pc(c / r.n)}</td><td>${w.toFixed(1)}</td><td>${ch}</td></tr>`).join('')}</table>
    <div class="lab-h2">MOST USED ANIMALS <span class="dim">(TAP FOR CARD)</span></div>
    <table class="lab-t"><tr><th>animal</th><th>teams</th><th>titles</th></tr>
      ${r.animals.map(([id, c, ch]) => `<tr><td>${icon(id)}${esc(name(id))}${bar(c, amax)}</td><td>${pc(c / r.n)}</td><td>${ch}</td></tr>`).join('')}</table>
    <div class="lab-h2">FAVOURITE TRIOS</div>
    <div class="lab-list">${r.cores.map(([k, c]) => `<div>${k.split('|').map(id => icon(id)).join('')} <span>${k.split('|').map(name).map(esc).join(' + ')}</span> <b>${pc(c / r.n)}</b></div>`).join('')}</div>
    ${r.best.length ? `<div class="lab-h2">FASTEST CHAMPION TEAMS</div>
    <div class="lab-list">${r.best.map(b => `<div>${b.team.map(m => icon(m)).join('')} <span>median win ${b.t}s · ${b.trinkets} trinkets</span></div>`).join('')}</div>` : ''}
    <div class="lab-h2">TOP TRINKETS</div>
    <div class="lab-chips">${r.trinkets.map(([id, c]) => `<span>${TRINKET[id] ? TRINKET[id].icon + ' ' + esc(TRINKET[id].name) : esc(id)} <b>${pc(c / r.n)}</b></span>`).join('')}</div>
    <div class="lab-h2">BY DAY</div>
    <table class="lab-t"><tr><th>day</th><th>fights</th><th>win %</th><th>median win</th></tr>
      ${r.days.map(([d, n, w, t]) => `<tr><td>${d}</td><td>${n}</td><td>${pc(w)}</td><td>${t == null ? '–' : '~' + t + 's'}</td></tr>`).join('')}</table>
    <div class="lab-h2">NEVER ON A FINAL TEAM</div>
    <div class="lab-note">${r.unused.length ? r.unused.map(name).map(esc).join(', ') : 'Every animal showed up at least once.'}</div>
  </section>`;
}
