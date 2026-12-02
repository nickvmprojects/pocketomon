// Wildlands rule checks: the mechanics the user specified, tested directly. node tools/wild_rules.mjs
import { simulate } from '../js/wild/battle.js';
import * as R from '../js/wild/run.js';
import { makeRng } from '../js/rng.js';
let uid = 1, ok = 0;
const I = (id, lvl = 1, o = {}) => ({ uid: uid++, id, lvl, perm: {}, prog: {}, xtypes: [], ...o });
const team = (mons, o = {}) => ({ mons: [...mons, null, null, null, null, null, null].slice(0, 6), maxHp: 1e6, trinkets: [], ...o });
const eq = (a, b, msg) => { if (Math.abs(a - b) > 1e-6) { console.error('FAIL', msg, a, '!=', b); process.exit(1); } ok++; };
const hpAt = (res, side, t) => res.log.find(f => f.t >= t - 1e-9).s[side];
const lost = (res, side, t) => 1e6 - hpAt(res, side, t).hp;

// Burn 4 = 4+3+2+1 over 2s (ticks every 0.5s, loses 1 per tick). Bowerbird Chick casts at 5.0s.
{ const r = simulate(team([I('bowerchick')]), team([]), { log: true }); eq(lost(r, 1, 5.0), 0, 'no burn before tick'); eq(lost(r, 1, 7.0), 10, 'burn 4 = 10 over 2s'); }
// Poison never fades: Cone Snail poison 5 at 4s, ticks every 1s
{ const r = simulate(team([I('conesnail')]), team([]), { log: true }); eq(lost(r, 1, 7.0), 15, 'poison 5 for 3 ticks'); }
// Shield is hit first (burn too): Stonefish shields 30 at 5.0s; Red Fox burns 6 at 6.0s → 21 damage by 9.0s, all into shield
{ const r = simulate(team([I('stonefish')]), team([I('redfox')]), { log: true }); const s = hpAt(r, 0, 9.0); eq(s.hp, 1e6, 'burn goes into shield first'); eq(s.sh, 9, 'shield 30 − 21 burn'); }
// Multicast 2: Dragonfly 20 dmg ×2 = 40 at 3.5s
{ const r = simulate(team([I('dragonfly')]), team([]), { log: true }); eq(lost(r, 1, 3.5), 40, 'multicast 2'); }
// level 2 doubles numbers
{ const r = simulate(team([I('leveret', 2)]), team([]), { log: true }); eq(lost(r, 1, 4.5), 70, 'level 2 = ×2'); }
// shiny +25% stats, shiny −1s cooldown
{ const r = simulate(team([I('wombat', 1, { shiny: true })]), team([]), { log: true }); eq(lost(r, 1, 4.0), 62.5, 'shiny stats +25%'); }
{ const r = simulate(team([I('leveret', 1, { shiny: true })]), team([]), { log: true }); eq(lost(r, 1, 3.5), 35, 'shiny cd 4.5 → 3.5'); }
// Vampire Bat knocks out adjacent allies at battle start and gains +4 poison each
{ const r = simulate(team([I('vampbat'), I('leveret'), null, I('wombat')]), team([]), { log: true }); const f = r.log[0].s[0]; eq(f.ko[1] ? 1 : 0, 1, 'right neighbour KO'); eq(f.ko[3] ? 1 : 0, 1, 'below KO'); eq(lost(r, 1, 4.0), 9, 'poison 1+8 at first tick after 3.5s cast'); }
// Vulture knocks out the enemy opposite and takes its stats
{ const r = simulate(team([I('vulture')]), team([I('rhino')]), { log: true }); eq(hpAt(r, 1, 7.5).ko[0] ? 1 : 0, 1, 'opposite KO'); eq(lost(r, 1, 7.5), 0, 'vulture steals on its first cast'); eq(lost(r, 1, 15.0), 200, 'then hits with the stolen 200'); }
// Barn Owl revives knocked-out allies
{ const r = simulate(team([I('vampbat'), I('barnowl')]), team([]), { log: true }); eq(r.log[0].s[0].ko[1] ? 1 : 0, 1, 'owl KO at start'); eq(hpAt(r, 0, 3.6).ko[1] ? 1 : 0, 1, 'owl stays out (it can\'t revive itself)'); }
{ const r = simulate(team([I('barnowl'), I('vampbat', 1)]), team([]), { log: true }); eq(r.log[0].s[0].ko[0] ? 1 : 0, 1, 'owl KO by bat'); }
{ const r = simulate(team([I('leveret'), I('vampbat'), null, null, null, I('barnowl')]), team([]), { log: true }); eq(r.log[0].s[0].ko[0] ? 1 : 0, 1, 'leveret KO'); eq(hpAt(r, 0, 3.1).ko[0] ? 0 : 1, 1, 'barn owl revives leveret at 3s'); }
// merging: 3 copies → level 2, two level 2 → level 3; Duckling: 2 copies then +1 level per copy
{
  const run = R.newRun('normal', 1); run.phase = 'shop'; const r = makeRng(1);
  for (let k = 0; k < 3; k++) R.addMon(run, R.rollInst(run, 'leveret', r));
  eq(R.owned(run).filter(o => o.m.id === 'leveret')[0].m.lvl, 2, '3 copies → L2');
  for (let k = 0; k < 3; k++) R.addMon(run, R.rollInst(run, 'leveret', r));
  const lv = R.owned(run).filter(o => o.m.id === 'leveret'); eq(lv.length, 1, 'one leveret left'); eq(lv[0].m.lvl, 3, 'two L2 → L3'); eq(lv[0].m.evo ? 1 : 0, 1, 'leveret evolves at L3');
  for (let k = 0; k < 4; k++) R.addMon(run, R.rollInst(run, 'duckling', r));
  eq(R.owned(run).filter(o => o.m.id === 'duckling').length, 1, 'duckling 4 copies → one duck');
  eq(R.owned(run).filter(o => o.m.id === 'duckling')[0].m.lvl, 3, 'duckling 4 copies → L3 (1+1, 1+1, 2+2)');
  R.addMon(run, R.rollInst(run, 'duckling', r));
  eq(R.owned(run).filter(o => o.m.id === 'duckling').map(o => o.m.lvl).sort().join(','), '1,3', '5th copy waits at L1');
}
// v0.8.2: multicast repeats On Cast; Goat merges give +1 Multicast per level and +50% Shield per level
{ const r = simulate(team([I('goat', 3), I('tortoise', 1)]), team([]), { log: true });
  const f = r.log.find(x => x.t >= 6.5 - 1e-9); const casts = f.ev.filter(e => e.k === 'cast' && e.s === 0);
  eq(casts.filter(e => e.pos === 0).length, 3, 'L3 goat casts 3 times'); eq(casts.filter(e => e.pos === 1).length, 3, 'tortoise triggered 3 times');
  eq(Math.round(f.s[0].sh), 3 * 180 + (100 + 170 + 240), 'shield: 3 × 180 goat + tortoise 100/170/240'); }
{ const r = simulate(team([I('goat', 2)]), team([]), { log: true }); eq(Math.round(hpAt(r, 0, 6.5).sh), 270, 'L2 goat: 2 casts × 135'); }
{ const r = simulate(team([I('fireant'), null, null]), team([]), { log: true }); eq(hpAt(r, 1, 4.0).burn || 0, 5, 'fire ant single cast burn 5'); }
{ const lz = I('hornlizard', 1); const fa = I('fireant'); const r = simulate(team([lz, fa]), team([]), { log: true }); const f = r.log.find(x => x.t >= 8.0 - 1e-9); eq(f.s[0].lv[1], 1, 'sanity'); }
// v0.8.1 economy
import * as D from '../js/wild/data.js';
import * as B from '../js/wild/battle.js';
eq(D.oddsForDay(1)[0], 95, 'day 1 T1 95%'); eq(D.oddsForDay(4)[2], 5, 'T3 joins day 4'); eq(D.oddsForDay(7)[3], 5, 'T4 joins day 7');
eq(D.oddsForDay(10).join(','), '5,35,35,20,5'.split(',').join(','), 'day 10 odds'); eq(D.oddsForDay(30).join(','), '5,5,20,35,35', 'late odds');
for (let d = 1; d < 30; d++) eq(D.oddsForDay(d).reduce((a, b) => a + b, 0), 100, 'odds sum day ' + d);
eq(D.teamHp(1), 300, 'hp day 1'); eq(D.teamHp(10), 9100, 'hp day 10'); eq(D.income(1), 32, 'income day 1'); eq(D.income(20), 80, 'income cap');
{ const run = R.newRun('normal', 3); eq(run.phase, 'event', 'day 1 event'); R.chooseEvent(run, 0); run.day = 2; R.startDay(run); eq(run.phase, 'shop', 'no event on day 2');
  const seen = {};
  for (let k = 0; k < 200; k++) { const x = R.newRun('normal', 100 + k); R.chooseEvent(x, 0); x.day = 5; R.startDay(x); seen[x.event.title] = (seen[x.event.title] || 0) + 1; eq(x.event.choices.length, 3, 'day 5: 3 choices'); eq(x.event.choices[2].g, 20, 'day 5 gold 20'); }
  eq(Object.keys(seen).sort().join(','), 'Mysterious Nest,Old Trainer,Sparkle Spring', 'day 5 pool'); eq(seen['Old Trainer'] < seen['Sparkle Spring'] ? 1 : 0, 1, 'Old Trainer is rarer');
  run.day = 9; R.startDay(run); eq(run.event.choices.map(c => c.kind).join(','), 'mystery,pick,gold', 'placeholder event'); eq(run.event.choices[2].g, 30, 'day 9 gold 30');
  eq(R.eventGold(13), 40, 'day 13 gold 40'); eq(R.eventGold(17), 50, 'day 17 gold 50'); }
{ const run = R.newRun('normal', 4); R.chooseEvent(run, 0); const r = makeRng(2); for (let k = 0; k < 3; k++) R.addMon(run, R.rollInst(run, 'wombat', r)); eq(run.giftQueue.length, 1, 'merge gift'); eq(R.currentGift(run).tier, 1, 'merge gift tier = animal tier'); }
{ // v0.8.3: Golden Eagle +50 per win, battle only (never saved)
  const t = (w) => ({ mons: [null, null, { uid: 1, id: 'eagle', lvl: 2, perm: {}, prog: {}, xtypes: [] }, null, null, null], maxHp: 1000, trinkets: [], wins: w, livesLost: 0 });
  eq(B.previewTeam(t(4)).units[2].dmg, 50 * 2 + 50 * 2 * 4, 'eagle +50 per win per level');
  eq(Object.keys(simulate(t(4), t(0), { seed: 1 }).out[0].perm).length, 0, 'eagle bonus not saved');
}
{ // v0.8.4 Duckling: +1 Multicast per level, numbers stay at level 1; one tier-1 trinket per level-up
  const p = B.previewTeam({ mons: [null, null, { uid: 1, id: 'duckling', lvl: 4, perm: {}, prog: {}, xtypes: [] }, null, null, null], maxHp: 1000, trinkets: [], wins: 0, livesLost: 0 }).units[2];
  eq(p.dmg, 30, 'L4 duck dmg stays 30'); eq(p.multi, 4, 'L4 duck multicast 4');
  const run = R.newRun('normal', 8); R.chooseEvent(run, 0); const r = makeRng(3);
  for (let k = 0; k < 8; k++) { if (k === 7) R.beginAction(run); R.addMon(run, R.rollInst(run, 'duckling', r)); }
  eq(R.owned(run).filter(o => o.m.id === 'duckling')[0].m.lvl, 4, '8 copies → L4');
  eq(run.giftQueue.length, 2, 'one trinket per action (setup + final cascade)');
}
{ // v0.8.5: a merge chain from one action gives one trinket; sell value follows level; Rhino/Firefly multicast
  const run = R.newRun('normal', 9); R.chooseEvent(run, 0); run.giftQueue = []; const r = makeRng(5);
  for (let k = 0; k < 5; k++) { R.beginAction(run); R.addMon(run, R.rollInst(run, 'wombat', r)); }
  run.giftQueue = []; R.beginAction(run); R.addMon(run, R.rollInst(run, 'wombat', r));
  const w = R.owned(run).filter(o => o.m.id === 'wombat'); eq(w.length, 1, 'chain → one wombat'); eq(w[0].m.lvl, 3, 'chain → L3'); eq(run.giftQueue.length, 1, 'chain gives one trinket');
  eq(R.sellValue(run, { id: 'rhino', lvl: 2, perm: {} }), 45, 'L2 30-cost sells 45'); eq(R.sellValue(run, { id: 'rhino', lvl: 3, perm: {} }), 90, 'L3 sells 90');
  eq(R.sellValue(run, { id: 'duckling', lvl: 2, perm: {} }), 10, 'L2 duck sells 10'); eq(R.sellValue(run, { id: 'legegg', lvl: 1, perm: {} }), 0, 'egg sells 0');
  const u = (id, lvl, shiny) => B.previewTeam({ mons: [null, null, { uid: 1, id, lvl, shiny, perm: {}, prog: {}, xtypes: [] }, null, null, null], maxHp: 1000, trinkets: [], wins: 0, livesLost: 0 }).units[2];
  eq(u('rhino', 3).dmg, 200, 'L3 rhino dmg stays 200'); eq(u('rhino', 3).multi, 3, 'L3 rhino multicast 3');
  eq(u('firefly', 2).burn, 1, 'L2 firefly burn 1'); eq(u('firefly', 2).multi, 2, 'L2 firefly multi 2'); eq(u('firefly', 1, true).burn, 2, 'shiny firefly +1 burn');
}
{ // v0.8.5: mid-battle evolution (Raccoon junk trinket completes the Bowerbird Chick at battle start)
  const t = { mons: [null, { uid: 1, id: 'raccoon', lvl: 1, perm: {}, prog: {}, xtypes: [] }, { uid: 2, id: 'bowerchick', lvl: 1, perm: {}, prog: { trinkets: 4 }, xtypes: [] }, null, null, null], maxHp: 3000, trinkets: [], wins: 0, livesLost: 0 };
  const res = simulate(t, { mons: [null, null, { uid: 9, id: 'wombat', lvl: 1, perm: {}, prog: {}, xtypes: [] }, null, null, null], maxHp: 3000, trinkets: [], wins: 0, livesLost: 0 }, { seed: 1, log: true });
  const evo = res.log.flatMap(f => f.ev.filter(e => e.k === 'evo').map(e => f.t)); eq(evo.length, 1, 'chick evolves in battle'); eq(evo[0], 0, 'at battle start');
}
{ // v0.8.5: Legendary Egg hatches 2 days later; Prism Collar counts types
  const run = R.newRun('normal', 11); R.chooseEvent(run, 0); run.day = 5;
  run.event = { title: 't', choices: [{ kind: 'legegg', id: 'whale', needsRoom: true }] }; R.chooseEvent(run, 0);
  eq(R.owned(run).filter(o => o.m.id === 'legegg').length, 1, 'egg owned'); run.day = 6; R.startDay(run);
  eq(R.owned(run).filter(o => o.m.id === 'legegg').length, 1, 'still an egg on day 6'); run.day = 7; R.startDay(run);
  eq(R.owned(run).filter(o => o.m.id === 'whale').length, 1, 'hatched on day 7');
  const tm = (tr) => ({ mons: [{ uid: 1, id: 'wombat', lvl: 1, perm: {}, prog: {}, xtypes: [] }, { uid: 2, id: 'firefly', lvl: 1, perm: {}, prog: {}, xtypes: [] }, null, null, null, null], maxHp: 1000, trinkets: tr, wins: 0, livesLost: 0 });
  eq(B.previewTeam(tm(['prismcollar'])).units[0].dmg - B.previewTeam(tm([])).units[0].dmg, 15, 'prism: 3 types × 5');
}
// ---------------------------------------------------------------- v0.8.6 live totals match the engine
{
  const L = await import('../js/wild/live.js');
  const T = (mons, o = {}) => ({ mons: [...mons, null, null, null, null, null, null].slice(0, 6), maxHp: 1e6, trinkets: [], ...o });
  const pv = (t) => B.previewTeam(t).units;
  // Golden Eagle: +50 × level × wins (preview damage = base + live total)
  { const u = pv(T([I('eagle', 2)], { wins: 4 }))[0]; const lt = L.liveTotal({ id: 'eagle', lvl: 2 }, { wins: 4 }); eq(u.dmg - 100, lt.v, 'eagle live total = engine'); eq(lt.v, 400, 'eagle 50×2×4'); }
  // Hermit Crab: the ally behind gets +0.5% × level × trinkets speed
  { const tr = ['j_cap', 'j_cap', 'j_spoon', 'j_pebble']; const u = pv(T([I('wombat'), I('hermitcrab', 2)], { trinkets: tr }))[0]; const lt = L.liveTotal({ id: 'hermitcrab', lvl: 2 }, { ntrink: 4 }); eq(u.spd, lt.v, 'hermit crab live total = engine speed'); }
  // Blue Whale: +160 × level per ally of level 3+ (Chameleon behind doubles it)
  { const team = [I('wombat', 3), I('whale'), I('tortoise', 3)]; const u = pv(T(team))[1]; const lt = L.liveTotal({ id: 'whale', lvl: 1 }, { team, pos: 1 }); eq(u.dmg - 0, lt.v, 'whale live total = engine'); eq(lt.v, 320, 'whale 2 allies'); }
  { const team = [I('chameleon'), I('whale'), I('tortoise', 3)]; const u = pv(T(team))[1]; const lt = L.liveTotal({ id: 'whale', lvl: 1 }, { team, pos: 1, om: L.omOf(team, 1) }); eq(u.dmg, lt.v, 'whale with chameleon = engine'); }
  // Pangolin (battle start): +4 × level per trinket, damage after the battle starts
  { const tr = ['j_cap', 'j_cap', 'j_spoon']; const r = simulate(T([I('pangolin', 2)], { trinkets: tr }), T([]), { log: true }); eq(r.log[0].s[0].ef[0].split('|')[0] - 200, 24, 'pangolin start bonus'); eq(L.liveTotal({ id: 'pangolin', lvl: 2 }, { ntrink: 3 }).v, 24, 'pangolin live total'); eq(r.log[0].s[0].lt[0].split('|')[0], '+24', 'pangolin battle chip'); }
  // live totals change mid-battle: Cone Snail shield follows the enemy's poison
  { const r = simulate(T([I('conesnail')]), T([I('conesnail')]), { log: true }); const f = r.log.find(x => x.s[0].poison > 0); eq(Number(f.s[1].lt[0].split('|')[0]), f.s[0].poison, 'cone snail chip follows enemy poison'); }
  eq(L.liveTotal({ id: 'cockroach', lvl: 1 }, { zone: 'team', livesLost: 2 }), null, 'cockroach total only in the shop');
  eq(L.liveTotal({ id: 'cockroach', lvl: 1 }, { zone: 'shop', livesLost: 2 }).v, 60, 'cockroach 30 per life lost');
}
// ---------------------------------------------------------------- v0.8.6 battle steps (STEP mode, narrator, big moments)
{
  const S = await import('../js/wild/steps.js');
  const { LIBRARY } = await import('../js/wild/snapdata.js');
  let fights = 0;
  for (const d of [3, 8, 14]) for (let k = 0; k < 15; k++) {
    const pool = LIBRARY[d], a = R.battleTeamFromSnap(pool[k % pool.length]), b = R.battleTeamFromSnap(pool[(k * 5 + 2) % pool.length]);
    const res = simulate(a, b, { log: true, seed: k });
    const steps = S.buildSteps(res); fights++;
    // every event is in exactly one step, in order
    const all = res.log.flatMap(f => f.ev); eq(steps.reduce((n, sp) => n + sp.ev.length, 0), all.length, 'steps cover every event');
    // the rebuilt state matches the engine at the end of every frame
    for (const sp of steps) { const f = res.log[sp.fi]; if (steps.indexOf(sp) === steps.length - 1 || steps[steps.indexOf(sp) + 1].fi0 > sp.fi) for (let s = 0; s < 2; s++) { eq(sp.st[s].hp, f.s[s].hp, 'step hp = frame hp'); eq(sp.st[s].sh, f.s[s].sh, 'step shield = frame shield'); } }
    // one action per step: no step holds two top-level casts
    for (const sp of steps) { const tops = sp.ev.filter(e => e.k === 'cast' && !e.trig && !e.start && !(e.rep > 0)).length; if (tops > 1) { console.error('FAIL two actions in one step'); process.exit(1); } }
    if (res.hp[res.winner === 0 ? 1 : 0] <= 0) eq(steps.filter(s => s.star === 'FINAL BLOW').length, 1, 'one final blow on a K.O.');
    eq(steps.filter(s => s.star === 'BIG HIT').length <= 1 ? 1 : 0, 1, 'at most one big hit');
    for (const sp of steps) S.stepText(sp, [a.mons.map(m => (m ? m.id : '')), b.mons.map(m => (m ? m.id : ''))]);
  }
  // Multicast is condensed into one line: Dragonfly ×2
  { const r = simulate(T2([I('dragonfly')]), T2([]), { log: true }); const sp = S.buildSteps(r).find(s => s.kind === 'act'); eq(sp.main.n, 2, 'multicast in one step'); const t = S.stepText(sp, [['DRAGONFLY'], []]); eq(t.line.includes('×2') ? 1 : 0, 1, 'narrator shows ×2: ' + t.line); }
  function T2(mons) { return { mons: [...mons, null, null, null, null, null, null].slice(0, 6), maxHp: 1e6, trinkets: [] }; }
}
console.log(`rules ok: ${ok} checks`);
