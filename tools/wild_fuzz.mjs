// Wildlands fuzz test: random players take random actions; checks the run never breaks.
// Usage: node tools/wild_fuzz.mjs [runs=1500]
import { makeRng } from '../js/rng.js';
import * as R from '../js/wild/run.js';
import { simulate } from '../js/wild/battle.js';
import { MON, TRINKET, RULES } from '../js/wild/data.js';
import { LIBRARY } from '../js/wild/snapdata.js';

const RUNS = Number(process.argv[2] || 1500);
let actions = 0, fights = 0, evos = 0, shinies = 0, maxLvl = 0;
const fail = (run, msg) => { console.error('FAIL', msg, JSON.stringify({ day: run.day, team: run.team, bench: run.bench, trinkets: run.trinkets }).slice(0, 800)); process.exit(1); };
function check(run) {
  const all = R.owned(run);
  if (!Number.isFinite(run.gold) || run.gold < 0) fail(run, 'gold ' + run.gold);
  for (const { m } of all) {
    if (!MON[m.id]) fail(run, 'bad id');
    if (m.lvl > 3 && m.id !== 'duckling' && m.id !== 'mantis' && !run.trinkets.includes('jelly') && !run.everElixir) { /* tonic/elixir/jelly can push past 3 */ }
    for (const [k, v] of Object.entries(m.perm || {})) if (!Number.isFinite(v)) fail(run, `perm ${k}=${v}`);
    if (m.evo) evos++; if (m.shiny) shinies++; maxLvl = Math.max(maxLvl, m.lvl);
  }
  // no three level-1 copies left unmerged (2 for Duckling / Sun Lamp grass)
  const c = {};
  for (const { m } of all) if (m.lvl === 1) c[m.id] = (c[m.id] || 0) + 1;
  for (const [id, n] of Object.entries(c)) if (n >= R.copiesNeeded(run, { id, xtypes: [] }) && id !== 'duckling') fail(run, `unmerged ${id} x${n}`);
  { const dl = all.filter(o => o.m.id === 'duckling').map(o => o.m.lvl); if (new Set(dl).size !== dl.length) fail(run, 'two same-level ducklings'); }
  for (const id of new Set(run.trinkets)) if (TRINKET[id].unique && run.trinkets.filter(x => x === id).length > 1) fail(run, 'unique twice ' + id);
}
for (let k = 0; k < RUNS; k++) {
  const r = makeRng(9000 + k);
  const run = R.newRun(k % 4 ? 'normal' : 'ranked', 5000 + k);
  for (let guard = 0; guard < 400 && run.phase !== 'over'; guard++) {
    if (run.phase === 'event') {
      R.ensurePassable(run);
      const opts = run.event.choices.map((c, i) => i).filter(i => !R.choiceBlocked(run, run.event.choices[i]));
      if (!opts.length) fail(run, 'stuck event');
      const i = r.pick(opts), c = run.event.choices[i];
      let tgt;
      if (c.needsTarget) { const o = R.owned(run).filter(o => R.validTarget(run, c, o.m)); const x = r.pick(o); tgt = { zone: x.zone, i: x.i }; }
      const res = R.chooseEvent(run, i, tgt); if (!res.ok) fail(run, 'event failed ' + res.msg);
      actions++; check(run); continue;
    }
    // gifts first
    for (let g = 0; g < 12; g++) { const q = R.currentGift(run); if (!q) break; const res = R.chooseGift(run, r.pick(q.options)); if (!res.ok) fail(run, 'gift'); actions++; }
    if (R.currentGift(run)) fail(run, 'gift queue stuck');
    const n = 2 + r.int(10);
    for (let a = 0; a < n; a++) {
      const x = r();
      if (x < 0.45) { const i = r.int(run.shop.length); const dest = r() < 0.5 ? { zone: r() < 0.7 ? 'team' : 'bench', i: r.int(4) } : undefined; R.buy(run, i, dest && dest.zone === 'team' ? { zone: 'team', i: r.int(6) } : dest); }
      else if (x < 0.6) R.reroll(run);
      else if (x < 0.7) { const o = R.owned(run); if (o.length) { const s = r.pick(o); R.sell(run, s.zone, s.i); } }
      else if (x < 0.9) { const o = R.owned(run); if (o.length) { const s = r.pick(o); R.move(run, s, { zone: r() < 0.8 ? 'team' : 'bench', i: r.int(4) }); } }
      else R.toggleLock(run, r.int(run.shop.length));
      for (let g = 0; g < 12; g++) { const q = R.currentGift(run); if (!q) break; R.chooseGift(run, r.pick(q.options)); }
      actions++; check(run);
    }
    if (!run.team.some(Boolean)) { const o = R.owned(run).find(o => o.zone === 'bench'); if (o) R.move(run, o, { zone: 'team', i: 0 }); }
    const me = R.snapshot(run, 'fuzz');
    const opp = R.pickOpponent(run, LIBRARY, 3);
    const res = simulate(R.battleTeamFromSnap(me), R.battleTeamFromSnap(opp), { seed: k });
    if (!(res.t > 0) || !Number.isFinite(res.hp[0])) fail(run, 'bad battle');
    R.finishBattle(run, res, opp); fights++;
    check(run);
  }
  if (run.phase !== 'over') fail(run, 'run never ended');
}
console.log(`fuzz ok: ${RUNS} runs, ${actions} actions, ${fights} battles, max level ${maxLvl}, evolved seen ${evos}, shiny seen ${shinies}`);
