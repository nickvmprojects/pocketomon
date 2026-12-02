// Wildlands Lab worker: plays whole simulated runs off the main thread and reports one summary per run.
// Opponents come from the same library and pickOpponent the real game uses (normal or ranked at a chosen rank).
import { makeRng } from '../rng.js?v=0.7.7';
import * as R from './run.js?v=0.8.6';
import { simulate } from './battle.js?v=0.8.6';
import { makeProfile, botDay } from './bot.js?v=0.8.6';
import { daySmart, buildTags } from './brain.js?v=0.8.6';
import { LIBRARY } from './snapdata.js?v=0.8.6';
import { GENOMES } from './genomes.js?v=0.8.6';

const pool = (d) => { while (d > 1 && !LIBRARY[d]) d--; return LIBRARY[d] || []; };
let stop = false;

function playOne(bot, mode, rank, seed) {
  const r = makeRng(seed);
  const run = R.newRun(mode, seed);
  const prof = bot === 'smart' ? null : makeProfile(r, bot === 'tryhard');
  const g = bot === 'smart' ? GENOMES[seed % GENOMES.length] : null;
  const fights = []; let last = null;
  for (let k = 0; k < 30 && run.phase !== 'over'; k++) {
    const br = makeRng(seed + k * 7919);
    if (g) {
      const strong = pool(run.day).filter(x => (x.pct ?? 0.5) >= 0.6);
      daySmart(run, g, { id: `${seed}:${run.day}`, teams: br.shuffle(strong.slice()).slice(0, 3).map(R.battleTeamFromSnap) }, br);
    } else botDay(run, br, prof);
    const me = R.snapshot(run, 'bot');
    const opp = R.pickOpponent(run, LIBRARY, rank);
    const res = simulate(R.battleTeamFromSnap(me), R.battleTeamFromSnap(opp), { seed: seed + k });
    fights.push([run.day, Math.round(res.t * 10) / 10, res.winner === 0 ? 1 : 0]);
    last = me;
    R.finishBattle(run, res, opp);
  }
  const team = last ? last.team.filter(Boolean).map(m => ({ id: m.id, lvl: m.lvl, shiny: !!m.shiny, evo: !!m.evo })) : [];
  return {
    wins: run.wins, losses: run.losses, champ: run.result === 'champion', days: run.day, fights, team,
    trinkets: last ? last.trinkets : [], tags: last ? buildTags(last.team, last.trinkets) : ['Mixed'],
  };
}

self.onmessage = (e) => {
  const m = e.data;
  if (m.stop) { stop = true; return; }
  stop = false;
  const { seeds, bot, mode, rank } = m;
  let i = 0;
  // one run per macrotask so a stop message can get in between runs
  const step = () => {
    if (stop || i >= seeds.length) { self.postMessage({ done: true }); return; }
    try { self.postMessage({ seed: seeds[i], run: playOne(bot, mode, rank, seeds[i]) }); }
    catch (err) { self.postMessage({ seed: seeds[i], error: String(err && err.message || err) }); }
    i++; setTimeout(step, 0);
  };
  step();
};
