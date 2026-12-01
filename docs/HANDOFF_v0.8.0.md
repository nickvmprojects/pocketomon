# Pocketomon handoff — v0.8.0 (Region 2: Wildlands)

Live: https://nickvmbox.duckdns.org/pocketomon/ (Rift) · https://nickvmbox.duckdns.org/pocketomon/wild.html (Wildlands)

When reading this handoff, also read `pocketomon.md` and `unsorted.md` in the private `nickvmprojects/ideas` repo:
add any Pending ideas here, then mark them Done there as "transferred to handoff" (see that repo's README, rule 5).
Note: in the v0.8.0 session the ideas repo couldn't be attached (access was denied), so it was not checked.

## What shipped
- **Region system**: a region switch at the top of both title screens (🌀 Rift / 🌿 Wildlands). The last region is
  remembered (`localStorage pocketomon.region`; `index.html` redirects to `wild.html`, `?rift=1` goes back).
  Each region has its own saved run, profile, rank ladder and opponent library (`pocketomon.wild.*` keys).
- **Wildlands** is self-contained under `js/wild/` and shares only `css/style.css`, `js/rng.js`, `js/sfx.js`,
  `js/fx.js`, `js/icons.js` and the fonts with the Rift. The Rift's code is untouched except the region switch.
  - `data.js` roster (64 animals, 5 tiers, 11 types), trinkets (77 + 5 junk), trainers (8), ranks, rules
  - `abil.js` shared On Victory / On Bought abilities and evolution checks (used by shop and battle)
  - `battle.js` engine, `run.js` run logic, `bot.js` bots (1/3 "tryhard" that test buys and layouts by simulation)
  - `art.js` procedural pixel sprites (20×20, archetype + parameters per animal, auto-outline + shading)
  - `ui.js` UI, `snapdata.js` generated opponents, `css/wild.css`, `wild.html`
- **Source of truth**: the user's sheet "Pocketomon Region 2 – Mon & Trinket Reference" (Claude Sheets artifact
  https://claude.ai/artifact/SRf9ovoiocbucLBFCNSRMR). Mechanics/numbers follow the Batomon Showdown refs
  (`nickvmprojects/refs`), names/art/flavor are original (plain animal theme, decided 2026-11-30).

## Rules decided by the user (2026-11-30)
- Plain animal theme. Trainers are the first event of every run (pick 1 of 3).
- An effect (e.g. evolution reward) buffs only the animal itself unless stated. Trinkets gained mid-battle are kept.
- Merging: +100% numbers per level (×1/×2/×3). Shiny per animal: +25% numbers, −1s cooldown, or a unique twist.
- Badges (Golden Eagle) = wins this run. Legendaries being very strong is intended (Platypus).
- Burn ticks every 0.5s and loses 1 per tick; Poison ticks every 1s and never fades; both hit Shield first.
- Evolution rewards from the sheet: Jackrabbit (On Victory +120 dmg), Bullfrog (+50 dmg/+50 heal when any animal
  levels up from a merge), Bowerbird (extra Burn = level × different trinkets), Possum (moved from the Rattleghast row:
  when knocked out, +level Multicast permanently, no cap). Claude drafts: Red Panda (On Cast +2 Burn permanently),
  Peacock (Flying and Grass allies +1 Multicast).

## Choices Claude made (open to change)
- Grid: slot = row × 3 + column, the right column is the front. In battle both teams face right and are stacked
  (opponent on top), so each slot sits over the enemy slot opposite it (Vulture). The damage pot sits between them.
- Merges: 3 copies → L2, two L2 → L3 (cap). Duckling: 2 copies, then +1 level per copy, no cap. Mantis: +1 level per win.
  Sun Lamp: Grass needs 2 copies for L2 (also merges pairs you already own).
- Triggered casts ("also casts when...") don't reset the cooldown; each animal reacts once per chain.
- Gifts: pick 1 of 3 trinkets after every battle (tier from shop rank; Mythical only at rank 5). Shop rank = highest
  tier the shop stocks: 1 + floor(day / 2), max 5.
- Items are not in the game: the item trinkets (Power Pouch, Membership Card, Fool's Gold, Echo Bell) were left out.
- Shiny chance 3% per offer. Team HP is a table fitted to bot damage (`teamHp`), rerolls cost 2, 5 lives, 10 wins.
- Events (days 2+): gold, wild animal, egg (tier above shop rank), dice, market day, horseshoe, trinket, big feast
  (+30% numbers on one animal), mud bath (make one shiny), coin toss.

## Tests (before push)
- `node tools/wild_rules.mjs`: 25 rule checks (burn/poison math, shield first, multicast, levels, shiny, knockouts,
  revive, Vulture, merges incl. Duckling, evolution). Pass.
- `node tools/wild_fuzz.mjs 3000`: 3,000 random runs, 147k actions, 17.6k battles, no broken state. Found and fixed:
  Sun Lamp didn't merge pairs you already owned.
- `node tools/wild_gen.mjs 300 3 --write`: median fight 13.5s on days 1-5, ~11s later, S-grade (<6s) 3-12% from day 8,
  tryhard bots win ~55% vs others, champion rate tryhard 36% / casual 28%.
- Headless Chrome on a 390×844 phone viewport: title, trainer pick, shop, details, gifts, battle, result, run end,
  and the Rift title. No console errors.
- `node tools/wild_sheet.mjs out.png` exports a contact sheet of every sprite.

## Open / watch
- Magpie is on ~45% of champion teams (trinket gifts every battle feed it). Kept the reference numbers; consider
  fewer gifts, a smaller per-trinket gain, or a cap if it feels dominant in real play.
- Never on a champion team in sims: Leveret, Bowerbird Chick, Firefly, Possum Kit, Raccoon, Stonefish, Armadillo,
  Tortoise, Golden Scarab, Hamster, Baboon, Fire Ant (mostly tier 1-2, expected late; watch Tortoise/Fire Ant).
- Items and a richer region-2 event pool are future work. Sprites are procedural placeholders, good enough to read.

## Previous plans still open (from v0.7.7)
- Rift battle presentation: pixel sprites (B) + chain pot prototype under discussion; 10 hand-drawn beings need sprites.
- Rift: sudden death ~6% of fights; >25s fights 10-30% on later days.
- Workshop (friends' contributions) is still planned for the Rift.
