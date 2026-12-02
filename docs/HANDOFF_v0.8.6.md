# Pocketomon handoff — v0.8.6 "Game Boy Color" (GBC restyle, live totals, STEP battles, key moments, Lab upgrades)

Live: https://nickvmbox.duckdns.org/pocketomon/wild.html · Previous: `docs/HANDOFF_v0.8.5.md` · Checklist: `docs/NEXT_v0.8.6.md`.
Meta report: `docs/WILD_META_v0.8.6.md`. When reading this handoff, also read `pocketomon.md` and `unsorted.md` in
`nickvmprojects/ideas`.

## What was built (everything on the v0.8.6 checklist, plus the Key moments strip the user approved)

### Game Boy Color restyle
- **New stylesheet `css/gbc.css`, standalone.** wild.html no longer loads style.css; the Rift still does. `css/wild.css`
  was only used by Wildlands and is deleted.
- **Frame:** `wild.html` wraps `#app` in `.gb`: POWER LED, bezel, rainbow label.
  - The LED blinks while a Lab job runs and pulses on your hits.
  - `#app[data-scr]` picks the screen pattern: title, shop/event, dex/over/lab or battle.
- **Font:** Press Start 2P at `fonts/PressStart2P.ttf` (from the mockup canvas asset; OFL notice in
  `fonts/OFL-PressStart2P.txt`).
  - The font has no ✦, ♥ or −. The sparkle, hearts and lock are inline pixel SVGs, and the minus sign is a plain "-".
- **Sprites:** `art.js gbcPixels()`.
  - Saturation ×1.35, k-means 3 shades lifted −28 / +4 / +40, snapped to 15-bit colour.
  - The outline and near-black pixels become ink #181818. `spritePixels` now also returns `ink`.
  - Contact sheet: `node tools/gbc_sheet.mjs`.
- **Cards (`card()` in ui.js):**
  - The fill is the type colour (`GBT`), and an inset band shows the tier (`TIERC`).
  - Team cards show the name (`SHORT` map, max 8 characters), level pips (L4+ shows "L5") and one main number. The
    main number is the animal's own stat first, then whatever trinkets added.
  - Shop cards show the art, a short name (7px) and the price (9px). Bench cards show the art only.
- **Tap card (`tcard()`):** a full-screen trading card.
  - Name and pips, art window, "TYPE · T4 / EVERY 4.5s".
  - The ability reads as an attack line (`MOVE` map: "TALON 650 ×2"), then the rule text, the live total box, the
    shiny line and the price.
  - Tabs for Now / Lv 2 / Lv 3 / Evo. Buttons: WILDDEX ▶ (opens the dex at that animal, × returns), Sell or
    Buy + Lock, and ×.
  - Used for the shop, team, bench, event picks, the dex, the battle inspector and Lab report icons
    (`reveal: true`, so uncaught animals still show).
- **Shiny:** a ~25% alpha diagonal rainbow band (`--rainbow`) over the type colour. It slides slowly outside battle and
  stays still in battle. The art window gets a pastel tint.
- **Title:** GBC menu with a blinking ▶ cursor. Items: Continue, New run, Ranked, Wilddex, How to play, What's new and a
  new Options screen (sound, effects, battle mode). The Rift link and LAB are in the footer.
- **Flair:** a one-per-session cartridge boot screen with the logo dropping in. Tap to skip.

### Live totals (`js/wild/live.js`, `liveTotal(m, ctx)`)
- **Animals:** Eagle (wins), Hermit Crab (trinkets → speed for the ally behind), Pangolin (trinkets), Whale (allies Lv3+,
  Lv2+ if shiny), Vampire Bat and Rock Python (adjacent allies), Cockroach (lives lost, shop only), evolved Bowerbird
  (distinct trinkets), King Cobra (allies' Poison), Cone Snail and Salamander (enemy stacks, battle only).
- **Chameleon:** its multiplier is included (`omOf`).
- **Where it shows:** a gold chip on shop and team cards and the "NOW" box on the tap card, not in the Wilddex.
- **In battle:** `battle.js` adds `lt` per unit to every log frame (display only), so the chips update mid-battle.
  Battle-start ones (Pangolin, Vampire Bat, Cobra) are fixed at the start.
- **Engine check:** 764 library fights, old vs new engine: identical results (`/home/claude/scratch/determinism.mjs`,
  not committed). `wild_rules.mjs` checks that the live totals match the engine.

### Battle: STEP mode, narrator, big moments, replay
- **`js/wild/steps.js buildSteps(res)`** turns the log into steps.
  - A step is one top-level cast with its Multicast repeats and every reaction it caused (triggered casts, K.O.,
    evolve, level, trinkets).
  - Battle-start abilities each get a step.
  - Burn / poison / sudden death ticks between actions are bundled into one `tick` step.
  - Each step carries the team state at its end (HP, shield, stacks, K.O., level), rebuilt from events and snapped to
    every frame end, with zero drift.
  - `stepText()` writes the narrator lines ("GOLDEN EAGLE attacked ×2 for 1300!", "FOE …", "Burn and poison: RIA -18,
    YOU -6.").
- **Big moments (★):** biggest hit, mid-battle K.O.s, evolutions, sudden death, comeback and final blow.
  - Comeback means the HP lead flips after 5s, with the new leader having trailed by 15%+, at most twice.
- **LIVE / STEP switch:** `prof.bmode`, remembered (also in Options).
  - STEP: NEXT ▶ for one step; hold it to fast-forward (110ms per step after 380ms). Tick steps auto-advance after
    0.5s, sudden death after 0.9s.
  - Switching modes mid-battle continues from the same point.
  - LIVE keeps the speed toggle and pause; the narrator follows playback.
- **Narrator box:** fills the free space. Header "4.5s · STEP 10/40" plus the ★ tag, up to 3 earlier lines fading, and
  ▼ when waiting.
- **The battle timer now counts up** (elapsed seconds, like KO times and key moments) and turns red after 30s.
- **Big-moment effect** (both modes): ★ banner, flash, gold burst and rings, shake and a 0.42s pause in LIVE.
- **Results screen:**
  - REPLAY LIVE / REPLAY STEP replay without simulating again or touching the run.
  - KEY MOMENTS strip: up to 6 ★ chips in time order. A tap replays from that moment: LIVE starts ~1.5s before it,
    STEP jumps straight to it (`seekTo` fast-forwards numbers, evolved sprites and sudden death silently).

### Lab (`js/wild/lab.js`, `labworker.js`)
- **A job keeps running when you leave the Lab.** `leaveLab()` only lets go of the screen.
  - The LAB pill in the GBC top strip shows the % and opens the Lab (ignored mid-battle or mid-drag).
- **Saving and resuming:**
  - Results are counted as they arrive (`addRun` accumulator: tags, animals, trios capped at 300, day histograms,
    best 5) instead of kept per run.
  - The job (`pocketomon.lab.job.v2`: options, seed base, a done bitstring, accumulator) is saved every 3s and on
    hide.
  - `resumeLab()` on app start picks it up for the same VERSION. A tab that comes back after 20s+ of silence
    respawns its workers.
- **Wake Lock** on the Lab screen while a job runs, re-acquired when the tab comes back.
- **Runs:** 10 / 100 / 500 / 2,000 / **10,000**, and the time estimate shows hours.
- **Report animal icons open the animal's basic card.**

## Housekeeping
- Opponent library regenerated: `node tools/wild_evolve.mjs 24 --fresh --write`, 13.7 min, from a frozen copy of the
  starting code. Engine results are unchanged, so the library is valid.
- `tools/wild_meta.mjs` now prints the real VERSION.
- VERSION 0.8.6, every `?v=` cache key bumped, changelog entry added.

## Meta (24 fresh generations)
- **Strong-team pick rates:** Wombat 69%, Grasshopper 43%, Duckling 35%, Armadillo 22%, Wasp 20%, Golden Eagle 20%
  (on 3 of the 5 champion teams).
- **Late game looks better than v0.8.5:**
  - Elite vs elite median kill time is 9–19s on days 8–14, with 0% over 30s.
  - Ladder fights on day 14: 18.5s median, 0% sudden death (v0.8.5: 25s, 27%).
  - Day 14 has only 6 fights, so it's noisy. Worth watching before acting on Fibonacci HP.

## Tests
- `node tools/wild_rules.mjs`: 7206 checks. The new ones cover live totals vs the engine, steps covering every event,
  step state = frame state, one action per step, one final blow, and Multicast condensed.
- `node tools/wild_fuzz.mjs 1500`: ok.
- `node tools/wild_ui_test.mjs`: needs `python3 -m http.server 8765 --bind 127.0.0.1` running.
  - Headless Chrome, 15 checks plus screenshots.
  - Covers the title, trainer pick, shop with injected live-total animals, shiny and egg cards, the level tab,
    LIVE → STEP, NEXT and hold-to-fast-forward, the inspector, the result, key-moment replay in STEP and LIVE, replay
    live, the dex, a Lab job running in the background, report icon cards, and Lab resume after a reload.
  - Also checked at 360×640 and 412×915.

## From the ideas repo (transferred to this handoff)
Three entries were still pending in `pocketomon.md`:
- 82 trinket reference shots
- 51 tier 2–5 monster shots
- 9 tier 1 trinket shots

All from Pocket Parrot, 2026-11-29/30, in `nickvmprojects/refs`. They are the region 2 reference batches the user
already turned into the region 2 spreadsheet that v0.8.0 "Wildlands" was built from, so nothing is left to build from
them. Marked "transferred to handoff" in the ideas repo.

## Still parked
- Day 9 / 13 event pools (the user designs them). Glitter Day waits for them.
- Late-game Fibonacci HP vs scaling: see the meta note above, which looks better now.
- The "real ranked" bot tournament (1000 bots, eliminations, placement): needs discussion and an offline prototype.

## Ideas for next time (not discussed with the user yet)
- **Narrator:** the step lines could name the trinket or keyword that caused a reaction.
- **Key moments:** a K.O. could show the animal's portrait in the chip.
- **Sprites:** a "GBC palette off" toggle in Options, for comparing with the original colours.
