# Pocketomon handoff — v0.7.7 (balance pass: no sub-second fights, same-level merges, player-like bots)

Live: https://nickvmbox.duckdns.org/pocketomon/ · classic v0.7: /pocketomon/classic/

When reading this handoff, also read `pocketomon.md` and `unsorted.md` in the private `nickvmprojects/ideas` repo:
add any Pending ideas here, then mark them Done there as "transferred to handoff" (see that repo's README, rule 5).

## Decisions (user, 2026-11-28)
- Levels past 3: two copies at the SAME level merge into the next (L3+L3 → L4, L4+L4 → L5...), like L2+L2 → L3.
  Copies: L3 = 6, L4 = 12, L5 = 24. Each merge past 3 = tier 6 trinket pick. Level 4+ is meant to be a special
  occasion (shop weight for owned L3+ beings stays 25%). Beings fed past 3 in v0.7.6 keep their level.
- Event where every choice is blocked gets a "Pass: +10 gold" choice (`R.ensurePassable`).
- Trinkets: ONE shop purchase per day; rerolls no longer restock the trinket slot (`rollShop(..., keepTrinket)`,
  `run.tBought`, `R.trinketBuysLeft`). New T5 Merchant's Satchel (+1/day, max 1).
- Pocket Watch: max 1; readied first cast deals 90% less damage (effects full strength).
- Trinkets never grant extra casts. Repeats come from combinations of beings only. Reworked: Mirror of Echoes
  (beings' echoes/copies +50%), Paragon's Laurel (highest-level being +15% speed per level above 2), Glass Cannon
  (first cast +50% damage), Twin Fates (twin gains 1s charge), Metronome (every 5th cast: others +0.3s charge).
- Permanent growth by tier (`TIER_GROWTH`): T1 50%, T2 65%, T3 80%, T4-5 100% (shop-trigger grow/plus, battle gains).
- Reaper Drone (T2 Necro): 50 → 36 damage, self-hurt 3% → 4% (it carried most early S-grade wins alone).
- Bots: new "tryhard" profile (1/3 of bots): picks dimensions from learned strength, rerolls hard, buys the daily
  trinket when it fits, scores rewards for synergy, and tests buys and layouts by simulating against 3 strong teams
  from the previous day. Tryhard win rate ~59% vs casual ~48%; champion rate ~38% vs ~12%.

## Test results (before push)
- Fuzz: 3,000 random runs / 273k actions, no merge-rule or trinket-limit violations, no stuck events.
- Library fights: no fight under 3s on any day; under 6s (S grade) 0-6% per day; S-grade damage ~79% from T4-T5.
- Abuse test (top teams + best tempo trinket stacks, even the old 5-watch exploit): fastest win 4.0s, none under 3s.
- Tools: tests are in chat-session scratch (levels/speed/abuse), not in the repo.

## Open
- Battle presentation: pixel sprites (B) + chain pot prototype under discussion; 10 hand-drawn beings need sprites.
- Sudden death ~6% of fights; >25s fights 10-30% on later days (watch the "slog" feeling).

## Planned: Region 2 references (from the ideas repo, 2026-11-29)
- Refs live in the private `nickvmprojects/refs` repo. Not designed yet; discuss with the user before building.
- `pocketomon/2026-11-29-general-art-reference/` (1 shot): run-end screen reference. Trainer art on the left,
  win trophies (10 slots), final team of 6 with level badges and each being's damage total, trinkets list on the
  right, Day number + lives left, share/camera button, New Run / Main Menu.
- `pocketomon/2026-11-29-tier-1-mons-new-region/` (13 shots): tier 1 roster for the new region, Pokedex-style;
  each mon's details are on the left side of the shot. More batches for higher tiers will follow.
  - Beetbud ($10, Fighting/Grass, 4.5s): deal 35. Evolves at level 3.
  - Bunchop ($15, Fighting, 4.0s): deal 50. Ongoing: team +50 HP. On victory: this HP bonus +50.
  - Frillet ($10, Water, 4.0s): deal 10, heal 10. Evolves at level 3.
  - Kindlepot ($10, Fire/Curio, 5.0s): burn 4. Evolves after collecting 5 more trinkets.
  - Lamplet ($5, Bug/Fire, 4.0s): burn 1.
  - Leafleap ($15, Bug/Grass, 4.0s): deal 40. On bought: all mons in the shop +5 damage for the run.
  - Pipskull ($10, Ghost, 4.0s): deal 20. Evolves after being knocked out 3 times.
  - Rattleghast ($15, Ghost/Toxic, 3.5s): poison 1. On battle start: knock out adjacent allies, +4 poison this
    battle per ally knocked out.
  - Rubbin ($15, Curio, 6.5s): deal 40. On battle start: gain a Junk trinket.
  - Scorubble ($10, Rock/Toxic, 5.0s): shield 30, poison 2.
  - Shellter ($10, Rock, 6.5s): shield 120. On cast: -20 shield for this battle (decays).
  - Swoonet ($10, Water/Flying, 6.5s): deal 30, heal 30. Needs only 2 copies to level, levels up forever.
  - Toximoth ($15, Bug/Toxic, 3.5s): deal 2, poison 2. On bought: Toxic mons in the shop +1 poison for the run.
- Decided (user, 2026-11-29 23:12):
  - The refs are a source for mechanics and balance ONLY: use each mon's cooldown, damage and effect values as a
    direct reference. Do NOT reuse their names or art; this region gets original names and designs.
  - Evolution is a special mechanic for a few mons only. On evolving, the mon's ability text updates with new
    abilities, but it mostly keeps its level and stats.
  - Burn ticks every 0.5s and loses 1 stack per tick. Poison ticks every 1s and does NOT decay (corrected
    23:15). Nothing bypasses shield: burn and poison damage hit shield first like any other damage.
  - Each tick deals damage equal to the current stacks (Burn 4 = 4+3+2+1 = 10 over 2s; Poison 2 = 2/s, growing
    with each recast).
  - Trinket references for this region are coming in a later batch from the user.
- New systems these imply: dual types; Burn/Poison/Heal/Shield statuses; evolution with conditions (level 3,
  trinkets collected, times knocked out); Knockout as a keyword allies can be sacrificed to; Junk trinkets;
  per-mon merge rules (2 copies, endless levels); shop-wide run buffs on buy.

## Planned: Regions (with the pixel art rework)
- Idea from the user (2026-11-29, ideas repo `pocketomon.md`), not designed yet. Do it alongside the planned
  pixel art rework, not as a separate version.
- Regions are alternate roster sets. Each region has its own beings AND its own trinkets.
- The player picks a region when starting a new run, all inside the same Pocketomon app.
- Goal: test very different rosters without building separate apps for them.
- Decided (user, 2026-11-29):
  - The multiverse/dimensions concept belongs ONLY to the first region. Other regions can be completely different,
    with their own themes and mechanics.
  - Because of that, ranked and snapshots are separate per region.
  - The first region is the roster the pixel art rework produces (not the current v0.7.7 roster as-is).
- Still to design: how region-specific mechanics plug into the engine, and the region picker UI.
