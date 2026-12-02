// Builds the Wildlands meta report (markdown) from tools/wild_meta.json (written by wild_evolve.mjs --write).
// Usage: node tools/wild_meta.mjs > docs/WILD_META_vX.Y.Z.md
import { readFileSync } from 'node:fs';
import { MON, MONS, TRINKET, teamHp, VERSION } from '../js/wild/data.js';
import * as R from '../js/wild/run.js';
import { simulate } from '../js/wild/battle.js';

const M = JSON.parse(readFileSync(new URL('./wild_meta.json', import.meta.url), 'utf8'));
const out = [];
const p = (s = '') => out.push(s);
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const pc = (x) => `${Math.round(x * 100)}%`;
const name = (id) => MON[id].name;
const teamStr = (s) => s.team.filter(Boolean).map(m => `${name(m.id)} L${m.lvl}${m.shiny ? '★' : ''}${m.evo ? '⇧' : ''}`).join(', ');

p(`# Wildlands meta report, v${VERSION}`);
p();
p('Made by `tools/wild_evolve.mjs` (evolving smart bots on a ladder) and `tools/wild_meta.mjs`. The numbers are bot play, so treat them as a strong-player estimate, not gospel.');
p();
p('## Evolution, generation by generation');
p();
p('Smart bots: 96 per generation, evolved. Casual bots: 32 per generation, the old v0.8.1 bots (half of them "tryhard"), kept as a yardstick. Every bot climbs a ladder: each win makes the next opponent stronger (target strength percentile 30% + 7% per win).');
p();
p('| gen | smart champion % | casual champion % | smart avg wins | casual avg wins | archetypes of the top 25% |');
p('|---|---|---|---|---|---|');
for (const l of M.log) p(`| ${l.gen} | ${l.smartChamp}% | ${l.casualChamp}% | ${l.smartWins} | ${l.casualWins} | ${Object.entries(l.topArch).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')} |`);
p();

// --- last generation: archetypes
const last = M.last;
const smart = last.filter(x => x.smart);
const byArch = {};
for (const x of smart) (byArch[x.arch] = byArch[x.arch] || []).push(x);
p('## Last generation by starting plan');
p();
p('The plan is only the seed: genomes drift a lot by mutation and crossover, so the label is where the bot started, not what it ended up building.');
p();
p('| plan | bots | champions | avg wins |');
p('|---|---|---|---|');
for (const [a, l] of Object.entries(byArch).sort((x, y) => y[1].length - x[1].length)) p(`| ${a} | ${l.length} | ${l.filter(x => x.result === 'champion').length} | ${(l.reduce((s, x) => s + x.wins, 0) / l.length).toFixed(1)} |`);
p();

// --- kill times
p('## Kill times by day (last generation, all ladder fights)');
p();
p('| day | team HP | fights | median time | under 6s | over 30s (sudden death) | smart win % |');
p('|---|---|---|---|---|---|---|');
const fights = last.flatMap(x => x.fights.map(f => ({ ...f, smart: x.smart })));
const days = [...new Set(fights.map(f => f.day))].sort((a, b) => a - b);
for (const d of days) {
  const fs = fights.filter(f => f.day === d); if (fs.length < 5) continue;
  const sm = fs.filter(f => f.smart);
  p(`| ${d} | ${teamHp(d)} | ${fs.length} | ${med(fs.map(f => f.t)).toFixed(1)}s | ${pc(fs.filter(f => f.t < 6).length / fs.length)} | ${pc(fs.filter(f => f.t > 30).length / fs.length)} | ${sm.length ? pc(sm.filter(f => f.won).length / sm.length) : '-'} |`);
}
p();

// --- elite vs elite (Fibonacci HP check)
p('## Elite vs elite: does Fibonacci HP hold up?');
p();
p('The 10 strongest library teams of each day fight each other (both directions, 90 fights per day).');
p();
p('| day | team HP | median time | over 30s | over 45s |');
p('|---|---|---|---|---|');
const lib = M.library;
const eliteT = {};
for (const d of Object.keys(lib).map(Number).sort((a, b) => a - b)) {
  const top = lib[d].slice().sort((a, b) => b.pct - a.pct).slice(0, 10);
  const ts = [];
  for (let i = 0; i < top.length; i++) for (let j = 0; j < top.length; j++) if (i !== j) ts.push(simulate(R.battleTeamFromSnap(top[i]), R.battleTeamFromSnap(top[j]), { seed: i * 31 + j }).t);
  if (!ts.length) continue;
  eliteT[d] = med(ts);
  p(`| ${d} | ${teamHp(d)} | ${med(ts).toFixed(1)}s | ${pc(ts.filter(t => t > 30).length / ts.length)} | ${pc(ts.filter(t => t > 45).length / ts.length)} |`);
}
p();

// --- elite builds per day
p('## Strongest teams per day (library, top 3 by strength)');
p();
for (const d of Object.keys(lib).map(Number).sort((a, b) => a - b)) {
  if (d > 16) break;
  const top = lib[d].slice().sort((a, b) => b.pct - a.pct).slice(0, 3);
  p(`**Day ${d}**`);
  for (const s of top) p(`- ${teamStr(s)} · ${s.trinkets.length} trinkets · ${s.wins}W ${s.losses}L · beats ${Math.round((s.wr || 0) * 100)}% of the day's teams`);
  p();
}

// --- animals
p('## Animals');
p();
const strong = Object.values(lib).flat().filter(s => s.pct >= 0.7);
const all = Object.values(lib).flat();
const cnt = (list) => { const c = {}; for (const s of list) for (const id of new Set(s.team.filter(Boolean).map(m => m.id))) c[id] = (c[id] || 0) + 1; return c; };
const cs = cnt(strong), ca = cnt(all);
const wr = {}; for (const f of fights) for (const id of new Set(f.team)) { const w = (wr[id] = wr[id] || { n: 0, w: 0 }); w.n++; if (f.won) w.w++; }
const champs = last.filter(x => x.result === 'champion');
const cc = {}; for (const x of champs) { const t = x.fights[x.fights.length - 1].team; for (const id of new Set(t)) cc[id] = (cc[id] || 0) + 1; }
p(`Pick rate = share of strong library teams (top 30% of each day, ${strong.length} teams) that field the animal. Win rate = ladder fights won when the animal was on the team (last generation). Champion = on the final team of a last-generation champion (${champs.length} champions).`);
p();
p('| animal | tier | pick rate (strong) | pick rate (all) | win rate | fights | champion teams |');
p('|---|---|---|---|---|---|---|');
const rows = MONS.map(m => ({ m, ps: (cs[m.id] || 0) / Math.max(1, strong.length), pa: (ca[m.id] || 0) / Math.max(1, all.length), w: wr[m.id] }));
rows.sort((a, b) => b.ps - a.ps);
for (const r of rows) p(`| ${r.m.name} | T${r.m.tier} | ${pc(r.ps)} | ${pc(r.pa)} | ${r.w ? pc(r.w.w / r.w.n) : '-'} | ${r.w ? r.w.n : 0} | ${cc[r.m.id] || 0} |`);
p();
const unused = rows.filter(r => !ca[r.m.id]);
const rare = rows.filter(r => ca[r.m.id] && r.pa < 0.01);
p(`**Never in the library:** ${unused.map(r => r.m.name).join(', ') || 'none'}.`);
p();
p(`**Almost never (under 1% of teams):** ${rare.map(r => r.m.name).join(', ') || 'none'}.`);
p();

// --- trinkets
const tc = {}; for (const s of strong) for (const id of new Set(s.trinkets)) tc[id] = (tc[id] || 0) + 1;
p('## Trinkets on strong teams (top 15)');
p();
p(Object.entries(tc).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([id, n]) => `${TRINKET[id] ? TRINKET[id].name : id} ${pc(n / strong.length)}`).join(' · '));
p();
console.log(out.join('\n'));
export { eliteT };
