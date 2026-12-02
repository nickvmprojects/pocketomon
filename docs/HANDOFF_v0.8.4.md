# Pocketomon handoff — v0.8.4 (Duckling rework, previews, shinies, shop lock, smoother battles, the Lab)

Live: https://nickvmbox.duckdns.org/pocketomon/wild.html · Previous: `docs/HANDOFF_v0.8.3.md`, `docs/HANDOFF_v0.8.2.md`.
Meta report: `docs/WILD_META_v0.8.4.md`. When reading this handoff, also read `pocketomon.md` and `unsorted.md` in the
private `nickvmprojects/ideas` repo (still not attachable here: access denied).

## Decisions (user, 2026-12-01)
- **Duckling** (`js/wild/run.js` addMon, `data.js` duckling):
  - Merges only with a copy of the same level (1+1 → 2, 2+2 → 3, …), no cap. Merges cascade.
  - Each level gives +1 Multicast (`lvlMulti: 1`); numbers stay at level 1 (`scale: {dmg: 0, heal: 0}`).
  - One tier-1 trinket gift only when a Duckling reaches a new best level this run (`run.duckBest`), so a level 4
    Duckling has given 3. Merged copies keep the strongest of each earned stat (unchanged `mergeInsts`).
  - All other animals unchanged: 3× L1 → L2, 2× L2 → L3.
- **Preview tabs** on the animal card (`detail()` in ui.js): Now / next levels (Duckling: next 2) / Evo 🧬.
  Panes are pre-rendered and switched by the `pv` action. Hidden in the battle inspector (it re-renders every 250ms).
- **Shiny**: gameplay bonuses unchanged. The art is recoloured in the sprite itself (`shinyColor` in art.js: hue +50°,
  pale/grey pixels tinted gold), plus a foil border (`::after`, static in battle). The old filter pulse is gone.
- **Shop lock** covers the whole shop (`setShopLock`/`toggleLock`, `run.shopLocked`): lock button left of Reroll.
  A locked shop carries over one day, then unlocks. Reroll on a locked shop only unlocks it (no cost).
- **The Lab** (small "lab" link next to the version on the title screen):
  - Runs 10 / 100 / 500 / 2,000; player Casual / Tryhard / Smart (evolved); mode Normal or Ranked at any rank.
  - Runs in module Web Workers (`js/wild/labworker.js`, cores − 1, max 4) against the real library and
    `pickOpponent`.
  - Report: champions, avg wins, build tags (`buildTags` in brain.js), animals, trios, fastest champion teams,
    trinkets, by-day win % and kill time, unused animals. The last report and settings are saved (`pocketomon.lab.v1`).
  - Stop shows a report of the runs so far. 10 smart runs took 6s on one core in headless Chrome.

## Performance pass (battle)
- Screen written once per animation frame (events still processed per log step).
- DOM references cached per battle; values written only when they change.
- Effect positions measured once at battle start (`rel()` cache, cleared on resize). No layout reads mid-fight.
- Cast/trigger/hit/bump animations moved to the Web Animations API with transform/opacity only, plus a white/gold
  flash overlay (`.fov`) instead of animated `filter`. No more forced reflows.
- Floating numbers capped at 14 (6 in light mode). Canvas effects capped at 110 items (50 light), canvas pixel
  density capped at 1.5 (1 light). `js/fx.js` takes options; the Rift is unchanged.
- **Light effects** mode turns on by itself when a battle averages under 40 fps over 90 frames (toast once, saved in
  the profile). There's a toggle in the in-run menu. Light mode removes shake, glow shadows and long animations.

## Code moves
- The smart bot moved from `tools/wild_brain.mjs` to `js/wild/brain.js` (shared by the Lab and the tools).
- `tools/wild_evolve.mjs --write` now also writes `js/wild/genomes.js` (top 32 genomes for the Lab).
- Library regenerated under v0.8.4 rules: 24 fresh generations, the mixed-skill shipped library, about 16 minutes.

## Meta after the rework (top 10% teams, day 6+)
- Brawler 31% · Poison 27% · Rock 22% · Eagle stack 16% · Goat + Rock 14% · Grass 12% · Flying 12%.
  Trinket hoard 6%, Big Duckling 2% (was 47% in the v0.8.3 rerun). Top Duckling levels seen: 2–4.
- Most used: Wombat 47%, Grasshopper 37%, Leveret 35%, Golden Eagle 35%, Tortoise 24%, Cone Snail 22%.
- Elite vs elite kill time stays 11–16s from day 2 to 14, almost no sudden death: Fibonacci HP still holds.
- Mode difficulty barely moved (evolved bots: normal 7.8 wins / 35% champions; old casual bots 2.9 wins).

## Tests
Rules 86 ok (Duckling merges/multicast/gifts, Eagle), fuzz 1500 runs ok, headless UI (title → shop → battle, day 8,
lock/unlock, preview tabs, shiny sheet, Lab with 10 smart runs): no errors.
