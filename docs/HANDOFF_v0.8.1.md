# Pocketomon handoff — v0.8.1 (Wildlands economy pass)

Live: https://nickvmbox.duckdns.org/pocketomon/wild.html · Previous: `docs/HANDOFF_v0.8.0.md` (region system, roster, engine).

When reading this handoff, also read `pocketomon.md` and `unsorted.md` in the private `nickvmprojects/ideas` repo
and transfer pending ideas here (the ideas repo couldn't be attached in the v0.8.0/v0.8.1 sessions: access denied).

## Changes (all decided by the user, 2026-11-30)
- **Rerolls** cost 3. **Income** 25 + 7 per day, max 80 (day 1: 32, day 8+: 80).
- **Team HP** = 200 + 100 × Fibonacci(day): 300, 400, 500, 700, 1000, 1500, 2300, 3600, 5700, 9100, 14600...
- **Shop odds** (`oddsForDay` in `js/wild/data.js`): every day each unlocked tier above 1 gains 5% (cap 35%), taken
  from tier 1 (floor 5%), then from the next-lowest tier (floor 5%). Tier 3 unlocks day 4, tier 4 day 7, tier 5 day 10.
  Day 1 95/5 · day 4 75/20/5 · day 7 40/35/20/5 · day 10 5/35/35/20/5 · day 16+ 5/5/20/35/35.
  Market Permit = odds 1 day ahead. The shop label shows today's odds.
- **Events** only on days 1 (trainer), 5, 9, 13...: a trinket (tier 2, then 3, 4, 5), gold (day × 4), or a unique
  trinket one tier higher (falls back to a lower-tier unique if none are left).
- **Trinkets** only from events and merges (plus animals/trinkets that create them: Raccoon, Black Cat, Hamster,
  Platypus, Buried Bone, Treasure Burrow). No gift after battles. Every merge (L2, L3) offers 1 of 3 trinkets of the
  animal's tier; the Duckling gets one on every level up.
- **Comeback event** after the 4th loss (once, before the next day, ahead of a same-day event): mystery egg (random
  tier 4 animal at level 2, hidden until picked), 1 of 3 tier 4 trinkets, or Last Stand (new unique: +25% team HP).
- **Art**: sprites drawn smaller with more room in cards, battle cells, details, parade, run end.

## Balance report (300 bots × 3 generations, final generation)
| day | median fight | sudden death |
|---|---|---|
| 1 | 20.0s | 8% |
| 3-5 | 13.5-14s | 0-1% |
| 7 | 18s | 2% |
| 9 | 22s | 11% |
| 10 | 25s | 37% |
| 12 | 31s | 56% |
| 14 | 35s | 73% |
- No fights under 6s on any day (S grade is now out of reach). Champion rate 20% (tryhard 22%, casual 20%).
- Fibonacci HP grows ~×1.6/day; damage grows slower with the new economy, so late fights stall into sudden death.
  Options to discuss: flatten Fibonacci after ~day 8, raise late income, or more trinkets per merge/event.
- Magpie is no longer dominant. Most common on champion teams: Duckling (trinket every level), Fire-bellied Toad,
  Platypus, Magpie, Cockroach, Pit Viper. Never on champion teams: Bowerbird Chick, Firefly, Possum Kit, Vampire Bat,
  Stonefish, Armadillo, Cone Snail, Black Cat, Goldfish, Fire Ant.

## Tests
- `node tools/wild_rules.mjs`: 71 checks (adds odds table, HP, income, event days and tiers, merge gifts). Pass.
- `node tools/wild_fuzz.mjs 1500`: pass. Headless Chrome (390×844): shop, comeback event, hatch, gifts, battle,
  result, run end, Rift title. No console errors.
