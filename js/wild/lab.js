// Wildlands Lab: run many simulated games and see what wins. Bots play in background workers against the same
// opponent library the game uses; the report lists builds, animals, trinkets and kill times. Last report is saved.
import { MON, TRINKET, RANKS, VERSION } from './data.js?v=0.8.4';
import { monImg } from './art.js?v=0.8.4';

const KEY = 'pocketomon.lab.v1';
const BOTS = { casual: 'Casual', tryhard: 'Tryhard', smart: 'Smart (evolved)' };
// rough seconds per run on a phone, for the time estimate (updated live once runs come back)
const GUESS = { casual: 0.08, tryhard: 0.12, smart: 4 };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* full or private mode */ } };

let st = null; // { root, back, opts, job, report }

export function renderLab(root, back) {
  const saved = load();
  st = st && st.job ? st : { root, back, opts: saved.opts || { n: 100, bot: 'smart', mode: 'normal', rank: 0 }, job: null, report: saved.report || null };
  st.root = root; st.back = back;
  draw();
}

function draw() {
  const o = st.opts, j = st.job;
  const sel = (k, list) => `<select data-lab-opt="${k}" ${j ? 'disabled' : ''}>${list.map(([v, t]) => `<option value="${v}" ${String(o[k]) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const eta = (n) => { const s = n * (st.rate || GUESS[o.bot]) / workerCount(); return s < 90 ? `~${Math.max(1, Math.round(s))}s` : `~${Math.round(s / 60)} min`; };
  st.root.innerHTML = `<div class="lab scroll">
    <header class="lab-top"><button class="icon" data-lab="back" aria-label="Back">←</button><b>🧪 The Lab</b><span class="dim">simulated runs</span></header>
    <section class="lab-card">
      <div class="lab-row"><label>Runs</label>${sel('n', [[10, '10'], [100, '100'], [500, '500'], [2000, '2,000']])}</div>
      <div class="lab-row"><label>Player</label>${sel('bot', Object.entries(BOTS))}</div>
      <div class="lab-row"><label>Mode</label>${sel('mode', [['normal', 'Normal'], ['ranked', 'Ranked']])}</div>
      ${o.mode === 'ranked' ? `<div class="lab-row"><label>Rank</label>${sel('rank', RANKS.map((r, i) => [i, `${r.icon} ${r.name}`]))}</div>` : ''}
      <div class="lab-note">Estimated time: <b>${eta(o.n)}</b> on ${workerCount()} core${workerCount() > 1 ? 's' : ''}. Keep this screen open while it runs.</div>
      ${j ? `<div class="lab-prog"><div style="width:${(j.done / j.n * 100).toFixed(1)}%"></div></div>
        <div class="lab-note">${j.done} / ${j.n} runs · ${j.left}</div>
        <button class="big" data-lab="stop">■ Stop and show report</button>`
      : `<button class="primary big" data-lab="start">▶ Run simulation</button>`}
    </section>
    ${st.report ? reportHtml(st.report) : '<div class="lab-note center">No report yet. Smart players test every buy in simulation, so they are slow but play close to the best builds.</div>'}
  </div>`;
  st.root.onclick = (e) => {
    const a = e.target.closest('[data-lab]'); if (!a) return;
    if (a.dataset.lab === 'back') { if (st.job) stopJob(); st.root.onclick = null; st.root.onchange = null; st.back(); }
    if (a.dataset.lab === 'start') startJob();
    if (a.dataset.lab === 'stop') stopJob();
  };
  st.root.onchange = (e) => {
    const k = e.target.dataset.labOpt; if (!k) return;
    st.opts[k] = k === 'n' || k === 'rank' ? Number(e.target.value) : e.target.value;
    save({ opts: st.opts, report: st.report }); draw();
  };
}

const workerCount = () => Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));

function startJob() {
  const o = { ...st.opts }, n = o.n, k = workerCount();
  const base = (Date.now() % 1e6) * 10;
  const job = { o, n, done: 0, runs: [], errors: 0, t0: performance.now(), workers: [], left: 'starting…', finished: 0 };
  st.job = job;
  for (let w = 0; w < k; w++) {
    const seeds = []; for (let i = w; i < n; i += k) seeds.push(base + i * 13 + 1);
    const wk = new Worker(new URL('./labworker.js?v=0.8.4', import.meta.url), { type: 'module' });
    wk.onmessage = (e) => {
      const m = e.data;
      if (m.run) { job.runs.push(m.run); job.done++; }
      if (m.error) { job.errors++; job.done++; }
      if (m.done) { job.finished++; wk.terminate(); }
      const sec = (performance.now() - job.t0) / 1000;
      if (job.done) { st.rate = sec / job.done * k; const rest = (n - job.done) * sec / job.done; job.left = rest < 90 ? `${Math.round(rest)}s left` : `${Math.round(rest / 60)} min left`; }
      if (job.finished >= k || job.done >= n) finish();
      else if (st.job === job && (m.done || job.done % Math.max(1, Math.round(n / 100)) === 0)) draw();
    };
    wk.onerror = (e) => { job.errors++; job.left = 'worker error: ' + (e.message || 'unknown'); job.finished++; if (job.finished >= k) finish(); else draw(); };
    wk.postMessage({ seeds, bot: o.bot, mode: o.mode, rank: o.rank });
    job.workers.push(wk);
  }
  draw();
}
function stopJob() { const j = st.job; if (!j) return; for (const w of j.workers) w.terminate(); finish(); }
function finish() {
  const j = st.job; if (!j) return;
  st.job = null;
  for (const w of j.workers) w.terminate();
  if (j.runs.length) { st.report = buildReport(j); save({ opts: st.opts, report: st.report }); }
  if (st.root.isConnected) draw();
}

// ------------------------------------------------------------------ report
function buildReport(j) {
  const runs = j.runs, N = runs.length, o = j.o;
  const count = (keys) => { const c = {}; for (const k of keys) c[k] = (c[k] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]); };
  const champs = runs.filter(r => r.champ);
  const tagCount = count(runs.flatMap(r => r.tags));
  const tagWins = {}; for (const r of runs) for (const t of r.tags) { const x = tagWins[t] || (tagWins[t] = { n: 0, w: 0, c: 0 }); x.n++; x.w += r.wins; x.c += r.champ ? 1 : 0; }
  const animals = count(runs.flatMap(r => [...new Set(r.team.map(m => m.id))]));
  const champAnimals = Object.fromEntries(count(champs.flatMap(r => [...new Set(r.team.map(m => m.id))])));
  const trinkets = count(runs.flatMap(r => [...new Set(r.trinkets)]));
  const cores = count(runs.flatMap(r => { const ids = [...new Set(r.team.map(m => m.id))].sort(), out = []; for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) for (let c = b + 1; c < ids.length; c++) out.push(ids[a] + '|' + ids[b] + '|' + ids[c]); return out; }));
  const byDay = {};
  for (const r of runs) for (const [d, t, w] of r.fights) { const x = byDay[d] || (byDay[d] = { n: 0, w: 0, t: [] }); x.n++; x.w += w; if (w) x.t.push(t); }
  const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
  const best = champs.map(r => ({ team: r.team, trinkets: r.trinkets.length, t: med(r.fights.filter(f => f[2]).map(f => f[1])) }))
    .sort((a, b) => a.t - b.t).slice(0, 5);
  return {
    v: VERSION, when: new Date().toISOString().slice(0, 16).replace('T', ' '), o, n: N, stopped: N < j.n, errors: j.errors,
    secs: Math.round((performance.now() - j.t0) / 1000),
    champ: champs.length / N, wins: runs.reduce((a, r) => a + r.wins, 0) / N,
    tags: tagCount.slice(0, 10).map(([t, c]) => [t, c, tagWins[t].w / tagWins[t].n, tagWins[t].c]),
    animals: animals.slice(0, 15).map(([id, c]) => [id, c, champAnimals[id] || 0]),
    unused: Object.keys(MON).filter(id => !animals.some(([x]) => x === id)),
    trinkets: trinkets.slice(0, 10), cores: cores.slice(0, 8),
    days: Object.entries(byDay).map(([d, x]) => [Number(d), x.n, x.w / x.n, med(x.t)]).sort((a, b) => a[0] - b[0]),
    best, champs: champs.length,
  };
}
const pc = (x) => `${Math.round(x * 100)}%`;
const name = (id) => (MON[id] ? MON[id].name : id);
function reportHtml(r) {
  const o = r.o, mode = o.mode === 'ranked' ? `Ranked ${RANKS[o.rank].icon} ${RANKS[o.rank].name}` : 'Normal';
  const bar = (v, max) => `<i class="lab-bar" style="--w:${Math.round(v / Math.max(1, max) * 100)}%"></i>`;
  const amax = r.animals.length ? r.animals[0][1] : 1, tmax = r.tags.length ? r.tags[0][1] : 1;
  return `<section class="lab-card report">
    <div class="lab-h">Report · ${esc(BOTS[o.bot])} · ${esc(mode)}</div>
    <div class="lab-note">${r.n} runs${r.stopped ? ' (stopped early)' : ''} · ${r.secs}s · v${esc(r.v)} · ${esc(r.when)}${r.errors ? ` · ${r.errors} errors` : ''}</div>
    <div class="lab-stats"><div><b>${pc(r.champ)}</b><small>champions</small></div><div><b>${r.wins.toFixed(1)}</b><small>avg wins</small></div><div><b>${r.champs}</b><small>titles</small></div></div>
    <div class="lab-h2">Most played builds</div>
    <table class="lab-t"><tr><th>build</th><th>teams</th><th>avg wins</th><th>titles</th></tr>
      ${r.tags.map(([t, c, w, ch]) => `<tr><td>${esc(t)}${bar(c, tmax)}</td><td>${pc(c / r.n)}</td><td>${w.toFixed(1)}</td><td>${ch}</td></tr>`).join('')}</table>
    <div class="lab-h2">Most used animals <span class="dim">(on final teams)</span></div>
    <table class="lab-t"><tr><th>animal</th><th>teams</th><th>on titles</th></tr>
      ${r.animals.map(([id, c, ch]) => `<tr><td><span class="lab-mon">${monImg(id)}</span>${esc(name(id))}${bar(c, amax)}</td><td>${pc(c / r.n)}</td><td>${ch}</td></tr>`).join('')}</table>
    <div class="lab-h2">Favourite trios</div>
    <div class="lab-list">${r.cores.map(([k, c]) => `<div>${k.split('|').map(id => `<span class="lab-mon">${monImg(id)}</span>`).join('')} <span>${k.split('|').map(name).map(esc).join(' + ')}</span> <b>${pc(c / r.n)}</b></div>`).join('')}</div>
    ${r.best.length ? `<div class="lab-h2">Fastest champion teams</div>
    <div class="lab-list">${r.best.map(b => `<div>${b.team.map(m => `<span class="lab-mon ${m.shiny ? 'sh' : ''}">${monImg(m)}</span>`).join('')} <span>median win ${b.t}s · ${b.trinkets} trinkets</span></div>`).join('')}</div>` : ''}
    <div class="lab-h2">Top trinkets</div>
    <div class="lab-chips">${r.trinkets.map(([id, c]) => `<span>${TRINKET[id] ? TRINKET[id].icon + ' ' + esc(TRINKET[id].name) : esc(id)} <b>${pc(c / r.n)}</b></span>`).join('')}</div>
    <div class="lab-h2">By day</div>
    <table class="lab-t"><tr><th>day</th><th>fights</th><th>win %</th><th>median win time</th></tr>
      ${r.days.map(([d, n, w, t]) => `<tr><td>${d}</td><td>${n}</td><td>${pc(w)}</td><td>${t == null ? '–' : t + 's'}</td></tr>`).join('')}</table>
    <div class="lab-h2">Never on a final team</div>
    <div class="lab-note">${r.unused.length ? r.unused.map(name).map(esc).join(', ') : 'Every animal showed up at least once.'}</div>
  </section>`;
}
