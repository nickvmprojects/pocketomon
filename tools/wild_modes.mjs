// How hard is each mode? Bots play full runs with the game's own pickOpponent (normal, and ranked at every rank).
// Usage: node tools/wild_modes.mjs [runs=40]
import { readFileSync } from 'node:fs';
import { makeRng } from '../js/rng.js';
import * as R from '../js/wild/run.js';
import { simulate } from '../js/wild/battle.js';
import { makeProfile, botDay } from '../js/wild/bot.js';
import { RANKS } from '../js/wild/data.js';
import { LIBRARY } from '../js/wild/snapdata.js';
import { daySmart } from '../js/wild/brain.js';

const N = Number(process.argv[2] || 40);
const meta = JSON.parse(readFileSync(new URL('./wild_meta.json', import.meta.url), 'utf8'));
const genomes = meta.genomes.filter(g => g.fit != null).sort((a, b) => b.fit - a.fit);
const pool = (d) => { while (d > 1 && !LIBRARY[d]) d--; return LIBRARY[d]; };

function play(kind, mode, rank, seed) {
  const r = makeRng(seed);
  const run = R.newRun(mode, seed);
  const prof = makeProfile(r, kind === 'tryhard');
  const g = kind === 'smart' ? genomes[seed % genomes.length] : null;
  for (let k = 0; k < 30 && run.phase !== 'over'; k++) {
    const br = makeRng(seed + k * 7919);
    if (g) {
      const strong = pool(run.day).filter(x => x.pct >= 0.6);
      daySmart(run, g, { id: `${seed}:${run.day}`, teams: br.shuffle(strong.slice()).slice(0, 3).map(R.battleTeamFromSnap) }, br);
    } else botDay(run, br, prof);
    const opp = R.pickOpponent(run, LIBRARY, rank);
    const res = simulate(R.battleTeamFromSnap(R.snapshot(run, 'me')), R.battleTeamFromSnap(opp), { seed: seed + k });
    R.finishBattle(run, res, opp);
  }
  return run;
}
const rows = [['normal', 'normal', 0], ...RANKS.map((rk, i) => [`ranked ${rk.name}`, 'ranked', i])];
console.log('| mode | casual avg wins | casual champ | tryhard avg wins | tryhard champ | smart avg wins | smart champ |');
console.log('|---|---|---|---|---|---|---|');
for (const [label, mode, rank] of rows) {
  const cells = [];
  for (const kind of ['casual', 'tryhard', 'smart']) {
    const runs = Array.from({ length: kind === 'smart' ? Math.ceil(N / 2) : N }, (_, i) => play(kind, mode, rank, 500 + i * 17));
    cells.push((runs.reduce((a, x) => a + x.wins, 0) / runs.length).toFixed(1), `${Math.round(runs.filter(x => x.result === 'champion').length / runs.length * 100)}%`);
  }
  console.log(`| ${label} | ${cells.join(' | ')} |`);
}
