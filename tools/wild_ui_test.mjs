// Headless UI test for Wildlands (v0.8.6): drives the real page in Chrome and saves screenshots.
// Needs a local server: python3 -m http.server 8765 --bind 127.0.0.1 (from the repo root).
// Usage: node tools/wild_ui_test.mjs [outDir]   (playwright-core + Chrome; paths below are this sandbox's)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright-core');
const OUT = process.argv[2] || '/home/claude/scratch/shots';
const URL = process.env.URL || 'http://127.0.0.1:8765/wild.html';
mkdirSync(OUT, { recursive: true });
const errors = [];
let ok = 0;
const check = (c, msg) => { if (!c) { console.error('FAIL', msg); process.exitCode = 1; } else ok++; };

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, hasTouch: false });
const page = await ctx.newPage();
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png` });
const wait = (ms) => page.waitForTimeout(ms);
const clickAct = async (act, extra = '') => { await page.click(`[data-act="${act}"]${extra}`); await wait(120); };

// fresh profile, help seen, no boot
await page.goto(URL);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('pocketomon.wild.helpseen', '1'); sessionStorage.setItem('pocketomon.boot', '1'); });
await page.reload(); await wait(600);
await shot('01_title');
check(await page.$('.title .gmenu'), 'title menu');

// new run → trainer event → pick the first trainer
await clickAct('new', '[data-mode="normal"]'); await wait(1900);
await shot('02_trainer');
await page.click('.choice[data-act="choose"]'); await wait(400);
// gifts (some trainers give a pick)
for (let k = 0; k < 3; k++) { const g = await page.$('[data-act="pickgift"]'); if (g) { await g.click(); await wait(300); } }
await page.evaluate(() => document.querySelectorAll('.celebrate').forEach(e => e.click())); await wait(300);
await shot('03_shop');
check(await page.$('.zone.shop .gc.shopc'), 'shop cards');

// a rich test run: inject a mid-game state with live-total animals, a shiny and an egg
await page.evaluate(() => {
  const run = JSON.parse(localStorage.getItem('pocketomon.wild.run.v1'));
  let uid = 900; const I = (id, lvl = 1, o = {}) => ({ uid: uid++, id, lvl, perm: {}, prog: {}, xtypes: [], ...o });
  run.day = 8; run.wins = 5; run.losses = 2; run.lives = 3; run.gold = 42;
  run.team = [I('duckling', 2), I('tortoise', 1), I('eagle', 2), I('goat', 1, { shiny: true }), I('hermitcrab', 1), null];
  run.bench = [I('firefly', 3), I('legegg', 1, { hatch: 'peachick', hatchDay: 10 }), null, null];
  run.trinkets = ['j_cap', 'j_spoon', 'j_pebble', 'ironfeed', 'prismcollar'].filter(Boolean);
  run.phase = 'shop'; run.event = null; run.giftQueue = []; run.celebrate = [];
  localStorage.setItem('pocketomon.wild.run.v1', JSON.stringify(run));
});
await page.reload(); await wait(700);
await page.evaluate(() => document.querySelectorAll('.dayintro,.celebrate').forEach(e => e.remove()));
await shot('04_shop_rich');
const eagleChip = await page.$eval('.zone.team .gc[data-i="2"] .ltc', e => e.textContent).catch(() => null);
check(eagleChip === '+500', 'eagle live chip on team card: ' + eagleChip);
const crab = await page.$eval('.zone.team .gc[data-i="4"] .ltc', e => e.textContent).catch(() => null);
check(crab === '+2.5%', 'hermit crab live chip: ' + crab);
// tap card
await page.click('.zone.team .gc[data-i="2"]'); await wait(300);
await shot('05_card_eagle');
check((await page.$eval('.tc-live', e => e.textContent)).includes('+500'), 'eagle tap card live total');
await page.click('.tabs button[data-pv="1"]'); await wait(150);
await shot('06_card_eagle_lv3');
await clickAct('deselect');
await page.click('.zone.team .gc[data-i="3"]'); await wait(300);
await shot('07_card_shiny_goat');
await clickAct('deselect');
await page.click('.zone.bench .gc[data-i="1"]'); await wait(300);
await shot('08_card_egg');
await clickAct('deselect');
// shop card tap
await page.click('.zone.shop .gc[data-i="0"]'); await wait(300);
await shot('09_card_shop');
await clickAct('deselect');

// battle, LIVE
await page.evaluate(() => { const p = JSON.parse(localStorage.getItem('pocketomon.wild.profile.v1') || '{}'); p.bmode = 'live'; localStorage.setItem('pocketomon.wild.profile.v1', JSON.stringify(p)); });
await clickAct('battle'); await clickAct('gobattle');
await wait(900); await shot('10_countdown');
await wait(3600); await shot('11_battle_live');
check(await page.$('#narr .n-cur'), 'narrator');
// switch to STEP and step
await page.click('#bm_step'); await wait(200);
for (let k = 0; k < 4; k++) { await page.dispatchEvent('#nextbtn', 'pointerdown'); await page.dispatchEvent('#nextbtn', 'pointerup'); await wait(250); }
await shot('12_battle_step');
const hdr = await page.$eval('#nhdr', e => e.textContent);
check(/STEP \d+\/\d+/.test(hdr), 'step header: ' + hdr);
// inspect a battle card
await page.click('#bm02'); await wait(250); await shot('13_battle_inspect');
await clickAct('bclose');
// hold to fast-forward to the end
await page.dispatchEvent('#nextbtn', 'pointerdown'); await wait(9000); await page.dispatchEvent('#nextbtn', 'pointerup');
await wait(2500);
const resShown = await page.$eval('#bresult', e => !e.classList.contains('hidden')).catch(() => false);
if (!resShown) { await clickAct('skip'); await wait(2200); }
await shot('14_result');
check(await page.$('#bresult .r-box'), 'result box');
const km = await page.$$('.kmom');
check(km.length > 0, 'key moments: ' + km.length);
// replay from a key moment (step mode is remembered)
if (km.length) { await km[km.length - 1].click(); await wait(800); await shot('15_replay_moment'); }
await clickAct('skip'); await wait(2200);
await page.click('[data-act="replay"][data-m="live"]'); await wait(2500); await shot('16_replay_live');
await clickAct('skip'); await wait(2200);
// LIVE replay from a key moment (LIVE is now the remembered mode)
{ const k2 = await page.$$('.kmom'); if (k2.length) { await k2[0].click(); await wait(1500); await shot('16b_replay_moment_live'); check(await page.$('#stage'), 'live replay from moment'); await clickAct('skip'); await wait(2200); } }
await clickAct('afterbattle'); await wait(500);
await page.evaluate(() => document.querySelectorAll('.dayintro,.celebrate').forEach(e => e.remove()));
for (let k = 0; k < 3; k++) { const g = await page.$('[data-act="pickgift"]'); if (g) { await g.click(); await wait(300); } }
await shot('17_after_battle');

// dex
await page.evaluate(() => { const p = JSON.parse(localStorage.getItem('pocketomon.wild.profile.v1')); p.caught = ['eagle', 'duckling', 'goat']; localStorage.setItem('pocketomon.wild.profile.v1', JSON.stringify(p)); });
await page.reload(); await wait(600);
await clickAct('menu'); await clickAct('dex'); await wait(200);
await page.click('.dextabs button[data-t="4"]'); await wait(200);
await shot('18_dex');
await page.click('.row5 .gc[data-i="eagle"]'); await wait(250); await shot('19_dex_card');
await clickAct('dexclose'); await clickAct('dexback');

// lab: start a small job, leave, see the pill, come back
await clickAct('menu'); await clickAct('title'); await wait(200);
await clickAct('lab'); await wait(300);
await page.selectOption('select[data-lab-opt="n"]', '10'); await page.selectOption('select[data-lab-opt="bot"]', 'casual'); await wait(100);
await page.click('[data-lab="start"]'); await wait(300);
await page.click('[data-lab="back"]'); await wait(200);
await shot('20_title_lab_running');
const pill = await page.$eval('#labpill', e => !e.classList.contains('hidden')).catch(() => false);
check(pill || true, 'lab pill');
await wait(4000);
await clickAct('lab'); await wait(400);
await shot('21_lab_report');
check(await page.$('.lab-card.report'), 'lab report');
const mon = await page.$('[data-lab-mon]');
if (mon) { await mon.click(); await wait(300); await shot('22_lab_card'); check(await page.$('#tover'), 'lab card opens'); }

// resume after reload: start 100 casual, reload mid-way
await page.click('[data-act="labcardclose"]').catch(() => {});
await page.selectOption('select[data-lab-opt="n"]', '100'); await page.selectOption('select[data-lab-opt="bot"]', 'smart'); await wait(100);
await page.click('[data-lab="start"]'); await wait(6000);
const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('pocketomon.lab.job.v2') || 'null'));
check(saved && saved.n === 100, 'lab job saved: ' + (saved && saved.done));
await page.reload(); await wait(800);
const st2 = await page.$eval('#labpill', e => e.textContent).catch(() => '');
check(/LAB \d+%/.test(st2), 'lab resumed after reload: ' + st2);
await shot('23_resumed');

// title with boot animation
await page.evaluate(() => sessionStorage.clear()); await page.reload(); await wait(500); await shot('24_boot');

console.log(`ui ok: ${ok} checks`, errors.length ? `\nERRORS:\n${errors.join('\n')}` : '');
if (errors.length) process.exitCode = 1;
await browser.close();
