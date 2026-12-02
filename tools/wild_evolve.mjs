// Wildlands evolution: a population of smart bots (tools/wild_brain.mjs) plays whole runs on a ladder
// (each win makes the next opponent stronger). The fittest genomes breed; every generation's daily teams are
// rated by round-robin and become the next opponent library. Checkpoints to scratch so it can resume.
// Usage: node tools/wild_evolve.mjs <totalGens> [--fresh] [--write]
//   --write  writes js/wild/snapdata.js (with pct) and tools/wild_meta.json from the latest checkpoint
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { makeRng } from '../js/rng.js';
import * as R from '../js/wild/run.js';
import { simulate } from '../js/wild/battle.js';
import { makeProfile, botDay } from '../js/wild/bot.js';
import { BOT_NAMES } from '../js/wild/data.js';
import { seedGenome, mutate, cross, daySmart, ARCHES } from '../js/wild/brain.js';

const SMART = 96, CASUAL = 32, PANEL = 3, RATE_M = 10, KEEP = 72, MAX_DAY = 30;
const DIR = process.env.EVO_DIR || '/home/claude/scratch/evo';
const CK = `${DIR}/state.json`;

const dayPool = (lib, day) => { let d = day; while (d > 1 && !(lib[d] && lib[d].length)) d--; return lib[d] || []; };
export const ladderTarget = (wins) => Math.min(0.97, 0.3 + 0.07 * wins);

function playRun(item, library) {
  const r = makeRng(item.seed);
  const run = R.newRun('normal', item.seed);
  const prof = item.genome ? null : makeProfile(r, item.tryhard);
  const name = r.pick(BOT_NAMES);
  const fights = [], snaps = [];
  for (let day = 1; day <= MAX_DAY && run.phase !== 'over'; day++) {
    const pool = dayPool(library, run.day);
    const strong = pool.filter(x => x.pct >= 0.6);
    const pr = makeRng(item.seed * 31 + day);
    const pick = (strong.length >= PANEL ? strong : pool);
    const pteams = pr.shuffle(pick.slice()).slice(0, PANEL);
    const panel = { id: `${item.seed}:${day}`, teams: pteams.map(R.battleTeamFromSnap) };
    const br = makeRng(item.seed + day * 7919);
    if (item.genome) daySmart(run, item.genome, panel, br); else botDay(run, br, prof);
    const s = R.snapshot(run, name);
    s.src = item.genome ? item.genome.arch : (item.tryhard ? 'tryhard' : 'casual');
    snaps.push(s);
    // ladder: the more you win, the stronger the opponent
    const target = ladderTarget(run.wins);
    const near = pool.slice().sort((a, b) => Math.abs(a.pct - target) - Math.abs(b.pct - target)).slice(0, 5);
    const opp = near[Math.floor(pr() * near.length)];
    const res = simulate(R.battleTeamFromSnap(s), R.battleTeamFromSnap(opp), { seed: item.seed + day });
    fights.push({ day: run.day, t: Math.round(res.t * 10) / 10, won: res.winner === 0, opct: opp.pct, team: s.team.filter(Boolean).map(m => m.id) });
    R.finishBattle(run, res, opp);
  }
  return { idx: item.idx, smart: !!item.genome, arch: item.genome ? item.genome.arch : null, wins: run.wins, losses: run.losses, result: run.result || 'cut', fights, snaps };
}

// round-robin strength: each team fights RATE_M random same-day teams (both seeds); score = win share
function rateDay(pool, seed) {
  const r = makeRng(seed);
  const teams = pool.map(R.battleTeamFromSnap);
  return pool.map((s, i) => {
    let w = 0, n = 0;
    for (let k = 0; k < RATE_M && pool.length > 1; k++) {
      let j = r.int(pool.length); if (j === i) j = (j + 1) % pool.length;
      const res = simulate(teams[i], teams[j], { seed: seed + i * 13 + k });
      w += res.winner === 0 ? 1 : res.winner === 1 ? 0 : 0.5; n++;
    }
    return n ? w / n : 0.5;
  });
}

if (!isMainThread) {
  parentPort.on('message', (job) => {
    if (job.kind === 'runs') parentPort.postMessage(job.items.map(it => playRun(it, job.library)));
    else if (job.kind === 'rate') parentPort.postMessage(job.days.map(([d, pool, seed]) => [d, rateDay(pool, seed)]));
  });
} else {
  const args = process.argv.slice(2);
  const TOTAL = Number(args.find(a => /^\d+$/.test(a)) || 0);
  mkdirSync(DIR, { recursive: true });
  const workers = [0, 1].map(() => new Worker(new URL(import.meta.url)));
  const ask = (w, job) => new Promise(res => { w.once('message', res); w.postMessage(job); });
  const split = (arr) => [arr.filter((_, i) => i % 2 === 0), arr.filter((_, i) => i % 2 === 1)];

  async function rateLibrary(pools, seed) {
    const days = Object.entries(pools).map(([d, pool], k) => [d, pool, seed + k * 1009]);
    // balance by pool size
    days.sort((a, b) => b[1].length - a[1].length);
    const parts = [[], []]; const load = [0, 0];
    for (const d of days) { const k = load[0] <= load[1] ? 0 : 1; parts[k].push(d); load[k] += d[1].length; }
    const out = (await Promise.all(parts.map((p, k) => ask(workers[k], { kind: 'rate', days: p })))).flat();
    const lib = {};
    for (const [d, scores] of out) {
      const pool = pools[d];
      const order = pool.map((s, i) => [s, scores[i]]).sort((a, b) => a[1] - b[1]);
      const n = order.length;
      const rated = order.map(([s, sc], rank) => ({ ...s, pct: n > 1 ? Math.round(rank / (n - 1) * 1000) / 1000 : 0.5, wr: Math.round(sc * 100) / 100 }));
      // stratified keep: spread across the whole strength range
      const keep = [];
      for (let k = 0; k < Math.min(KEEP, n); k++) keep.push(rated[Math.round(k * (n - 1) / Math.max(1, Math.min(KEEP, n) - 1))]);
      lib[d] = [...new Map(keep.map(x => [x, x])).values()];
    }
    return lib;
  }

  let st;
  if (existsSync(CK) && !args.includes('--fresh')) st = JSON.parse(readFileSync(CK, 'utf8'));
  else {
    const { LIBRARY } = await import('../js/wild/snapdata.js');
    const r = makeRng(2024);
    const genomes = Array.from({ length: SMART }, (_, i) => seedGenome(r, ARCHES[i % ARCHES.length]));
    const pools = {}; for (const [d, l] of Object.entries(LIBRARY)) pools[d] = l.map(({ rating, pct, wr, ...s }) => s);
    const library = await rateLibrary(pools, 5);
    st = { gen: 0, genomes, library, log: [], last: null };
    console.log('seeded from v0.8.1 library');
  }
  while (st.gen < TOTAL) {
    const t0 = Date.now();
    const g = st.gen;
    const items = st.genomes.map((genome, i) => ({ idx: i, genome, seed: 100000 * (g + 1) + i * 7 + 1 }));
    for (let k = 0; k < CASUAL; k++) items.push({ idx: SMART + k, genome: null, tryhard: k % 2 === 0, seed: 100000 * (g + 1) + 50000 + k * 7 });
    const res = (await Promise.all(split(items).map((p, k) => ask(workers[k], { kind: 'runs', items: p, library: st.library })))).flat().sort((a, b) => a.idx - b.idx);
    // fitness: wins on the ladder first, then fast kills
    const fit = (x) => {
      const won = x.fights.filter(f => f.won);
      const speed = won.length ? won.reduce((a, f) => a + (30 - Math.min(30, f.t)), 0) / won.length / 3 : 0;
      return x.wins * 10 - x.losses * 3 + (x.result === 'champion' ? 15 : 0) + speed;
    };
    const smart = res.filter(x => x.smart).map(x => ({ ...x, fit: fit(x) })).sort((a, b) => b.fit - a.fit);
    const casual = res.filter(x => !x.smart);
    const champ = (l) => Math.round(l.filter(x => x.result === 'champion').length / Math.max(1, l.length) * 100);
    const avgW = (l) => (l.reduce((a, x) => a + x.wins, 0) / Math.max(1, l.length)).toFixed(1);
    const top = smart.slice(0, Math.round(SMART * 0.25));
    const archCount = {}; for (const x of top) archCount[x.arch] = (archCount[x.arch] || 0) + 1;
    const line = { gen: g + 1, smartChamp: champ(smart), casualChamp: champ(casual), smartWins: avgW(smart), casualWins: avgW(casual), topArch: archCount, secs: 0 };
    // next library from everyone's daily teams
    const pools = {};
    for (const x of res) for (const s of x.snaps) (pools[s.day] = pools[s.day] || []).push(s);
    for (const d of Object.keys(pools)) if (pools[d].length < 12 && st.library[d]) pools[d].push(...st.library[d].slice(-12).map(({ pct, wr, ...s }) => s));
    st.library = await rateLibrary(pools, 7000 + g);
    // selection: keep the top 40%, breed the rest, a few fresh seeds keep every archetype in play
    const r = makeRng(9000 + g);
    const elite = smart.slice(0, Math.round(SMART * 0.4)).map(x => st.genomes[x.idx]);
    const next = elite.slice();
    const fresh = 8;
    while (next.length < SMART - fresh) {
      const a = r.pick(elite.slice(0, Math.max(4, Math.floor(elite.length / 2)))), b = r.pick(elite);
      next.push(mutate(cross(a, b, r), r));
    }
    for (let k = 0; next.length < SMART; k++) next.push(seedGenome(r, ARCHES[(g * fresh + k) % ARCHES.length]));
    st.prevGenomes = st.genomes.map((x, i) => ({ ...x, fit: (smart.find(s => s.idx === i) || {}).fit }));
    st.genomes = next;
    st.last = res.map(x => ({ ...x, snaps: undefined, fit: x.smart ? fit(x) : null }));
    st.gen++;
    line.secs = Math.round((Date.now() - t0) / 1000);
    st.log.push(line);
    writeFileSync(CK, JSON.stringify(st));
    console.log(JSON.stringify(line));
  }
  if (args.includes('--write')) {
    // The shipped library mixes player-like skill levels: casual bots, tryhards and the evolved elite (a third each),
    // so pct means "stronger than this share of players", not "of the elite". Normal skips the weakest 30%;
    // ranked climbs from there to the very best evolved teams.
    const ranked = (st.prevGenomes || []).filter(x => x.fit != null).sort((a, b) => b.fit - a.fit).slice(0, 32);
    const items = [];
    for (let k = 0; k < 64; k++) items.push({ idx: k, genome: null, tryhard: false, seed: 900001 + k * 7 });
    for (let k = 0; k < 64; k++) items.push({ idx: 64 + k, genome: null, tryhard: true, seed: 910001 + k * 7 });
    for (let k = 0; k < 64; k++) { const { fit, ...g } = ranked[k % ranked.length]; items.push({ idx: 128 + k, genome: g, seed: 920001 + k * 7 }); }
    const res = (await Promise.all(split(items).map((p, k) => ask(workers[k], { kind: 'runs', items: p, library: st.library })))).flat();
    const pools = {};
    for (const x of res) for (const s of x.snaps) (pools[s.day] = pools[s.day] || []).push(s);
    const mixed = await rateLibrary(pools, 31337);
    const lib = {};
    for (const [d, l] of Object.entries(mixed)) lib[d] = l.map(({ src, wr, power, ...s }) => ({ ...s, power }));
    writeFileSync(new URL('../js/wild/snapdata.js', import.meta.url), `// Generated by tools/wild_evolve.mjs: evolved opponent teams per day. pct = strength percentile among that day's teams.\nexport const LIBRARY = ${JSON.stringify(lib)};\n`);
    // the Lab's smart players: the 32 fittest genomes of the last generation
    writeFileSync(new URL('../js/wild/genomes.js', import.meta.url), `// Generated by tools/wild_evolve.mjs: the fittest evolved bot genomes (used by the Lab's smart player).\nexport const GENOMES = ${JSON.stringify(ranked.map(({ fit, ...g }) => ({ ...g, mergeG: +g.mergeG.toFixed(2), priW: +g.priW.toFixed(2), thr: +g.thr.toFixed(2), save: Math.round(g.save), goldVal: +g.goldVal.toFixed(2), eggVal: +g.eggVal.toFixed(1), ecoEarly: +g.ecoEarly.toFixed(2) })))};\n`);
    writeFileSync(new URL('./wild_meta.json', import.meta.url), JSON.stringify({ log: st.log, last: st.last, library: st.library, shipped: mixed, genomes: st.prevGenomes }));
    console.log('wrote js/wild/snapdata.js and tools/wild_meta.json');
  }
  for (const w of workers) w.terminate();
}
