# Pocketomon handoff — v0.8.2 (Goat/Multicast + evolved opponents)

Live: https://nickvmbox.duckdns.org/pocketomon/wild.html · Previous: `docs/HANDOFF_v0.8.1.md` (economy pass).
Full numbers: `docs/WILD_META_v0.8.2.md` (meta report).

When reading this handoff, also read `pocketomon.md` and `unsorted.md` in the private `nickvmprojects/ideas` repo
and transfer pending ideas here (the ideas repo still couldn't be attached: access denied).

## Rule changes (decided by the user, 2026-11-30)
- **Multicast repeats the whole cast**, On Cast included (`cast()` → `castOnce()` loop in `js/wild/battle.js`; each
  repetition has its own reaction chain, so a trigger can fire once per repetition).
- **Mountain Goat**: merging gives +1 Multicast per level (`lvlMulti`) and +50% Shield per level (`scale: {shield: 0.5}`
  → 90 / 135 / 180 via `castMult`). Each cast makes 1 Rock ally cast (strongest if shiny). L3 Goat + Tortoise =
  Tortoise casts 3 times. Covered by `tools/wild_rules.mjs` (77 checks).
- Not done: the Goat "On merge" cell in the user's sheet still has the old text (row 50, column I).

## Smarter opponents
- `tools/wild_brain.mjs`: the smart bot. A genome (starting plan = one of 13 archetypes, a priority per animal, merge
  eagerness, reroll count, gold to keep, event/egg values) plus simulation: every buy (top 3 candidates), gift, event
  choice and layout (hill-climb of swaps and bench swaps) is tested against 3 strong same-day opponents, scored by
  win and kill time (100 − seconds).
- `tools/wild_evolve.mjs <gens> [--fresh] [--write]`: 96 smart + 32 old bots per generation, 2 worker threads,
  checkpoint in `/home/claude/scratch/evo/state.json`. Ladder: next opponent's strength percentile = 30% + 7% per
  win. Keep top 40%, breed (crossover + mutation), 8 fresh seeds per generation. Each generation's daily teams are
  rated round-robin (10 fights each) and become the next library. Ran 24 generations (~40s each).
- `--write` builds the **shipped library** (`js/wild/snapdata.js`, 72 teams per day, each with `pct`) from a mixed
  field: 64 casual + 64 tryhard + 64 top evolved runs, so pct ≈ "stronger than this share of players".
  `tools/wild_meta.json` keeps the data for `tools/wild_meta.mjs` (report) and `tools/wild_modes.mjs` (mode test).
- `tools/wild_gen.mjs` is superseded (its output has no pct; pickOpponent treats missing pct as 0.5).

## Opponent selection (`pickOpponent` in js/wild/run.js)
- Ranked: target pct by rank `RANK_TARGET = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.97]` (Egg → Mythic), random among
  the 5 closest teams.
- Normal: uniform among teams with pct between `NORMAL_FLOOR` 0.3 and `NORMAL_CEIL` 0.65. **The ceiling is my
  addition**: with only the 30% floor, even the evolved bots averaged 4.6 wins and 0% champions in normal.
- Snapshots no longer compute a rating (faster end of day).

| mode | old casual bot avg wins | old tryhard avg wins | evolved bot avg wins / champion % |
|---|---|---|---|
| normal | 2.4 | 3.0 | 7.2 / 25% |
| ranked Egg | 4.0 | 5.2 | 9.2 / 65% |
| ranked Cub | 2.3 | 3.0 | 6.6 / 25% |
| ranked Apex | 1.1 | 1.2 | 3.5 / 5% |
| ranked Mythic | 0.2 | 0.2 | 1.0 / 0% |

Likely still too hard for new players. These are the knobs to discuss.

## Meta findings (24 generations)
- **Fibonacci HP holds up against strong play.** Elite vs elite kill time stays 9–18s on days 3–14, with almost no
  sudden death (0–9%). The late-game stall in v0.8.1 was weak bots, not the HP curve.
- **Strongest engines are scaling and trinket hoards, not the expected Rock/Poison combos.**
  - Duckling is on 58% of strong teams (levels without cap + a trinket every level; L10–L15 by day 9–13).
  - Golden Eagle (+60 damage per win) is on 8 of 12 champion teams. Six-Eagle teams exist.
  - Trinket hoards reach 40–78 trinkets by day 11–14: Hamster, Platypus, then Pangolin / Golden Eagle payoffs. That
    undercuts the v0.8.1 trinket scarcity.
  - Fire Ant, Pit Viper, Cone Snail and Mantis Shrimp show up regularly. Wombat, Grasshopper and Armadillo stay
    strong T1 picks all game.
- Tortoise + Goat and Cone Snail + poison (hand-built, L2) beat ~72% of day-10 teams but only 10–37% by day 12–14.
  The bots found stronger lines.
- Barely or never used: Crocodile, Grizzly Bear, Chameleon, Gorilla, Hyena, Poison Dart Frog, Rock Python, Peachick,
  Horned Lizard, Jewel Beetle. Most of tier 5 is under 1% of teams (often too late and too costly to level).
- Discussion points: cap or slow the Duckling's trinket-per-level; cap hoarder trinket generation; make tier 5 reach
  L2 sooner (or stronger at L1); look at the dead animals above.

## Also
- Back-to-back events (comeback + regular event on the same day) are now handled by both bot types.
- Version 0.8.2 everywhere in Wildlands (`?v=` keys, VERSION, changelog). The Rift stays 0.8.0.
- Tests: rules 77 ok, fuzz 1500 runs ok, headless UI (title→shop→battle, day 8) no errors.
