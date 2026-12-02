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
{ const run = R.newRun('normal', 3); eq(run.phase, 'event', 'day 1 event'); R.chooseEvent(run, 0); run.day = 2; R.startDay(run); eq(run.phase, 'shop', 'no event on day 2'); run.day = 5; R.startDay(run); eq(run.phase, 'event', 'event on day 5'); eq(D.TRINKET[run.event.choices[0].id].tier, 2, 'first event trinket tier 2'); eq(run.event.choices[1].g, 20, 'gold day×4'); eq(D.TRINKET[run.event.choices[2].id].tier, 3, 'unique tier 3'); }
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
  for (let k = 0; k < 8; k++) R.addMon(run, R.rollInst(run, 'duckling', r));
  eq(R.owned(run).filter(o => o.m.id === 'duckling')[0].m.lvl, 4, '8 copies → L4');
  eq(run.giftQueue.length, 3, 'L4 duck = 3 trinkets'); eq(run.giftQueue.filter(q => q.tier === 1).length, 3, 'duck gifts are tier 1');
}
console.log(`rules ok: ${ok} checks`);
