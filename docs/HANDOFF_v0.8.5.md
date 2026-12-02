# Pocketomon handoff — v0.8.5 (one trinket per action, mid-battle evolutions, day 5 events, battle chips)

Live: https://nickvmbox.duckdns.org/pocketomon/wild.html · Previous: `docs/HANDOFF_v0.8.4.md`.
Meta report: `docs/WILD_META_v0.8.5.md`. When reading this handoff, also read `pocketomon.md` and `unsorted.md` in the
private `nickvmprojects/ideas` repo (still not attachable here: access denied).

## Decisions (user, 2026-12-01)
- **One player action = at most one trinket.**
  - `beginAction(run)` is called at the start of buy, chooseEvent, chooseGift and startDay. `onLevelUp` queues a merge
    gift only if the action hasn't given one yet (`run.actGift`).
  - Merge chains, Elixir and Duckling cascades give 1. Every merging Duckling buy gives 1 (the old "new best level"
    rule is gone).
  - Tier = the animal's tier; the Old Map still adds +1.
  - Trinkets from animal abilities (Hamster, Raccoon, …) are not player actions and are unlimited.
- **Mid-battle evolutions:**
  - Bowerbird Chick (trinkets), Possum Kit (KOs), Panda Cub (burns, now counted per burn instead of at battle end)
    and Peachick (damage).
  - `evoCheck(u)` in battle.js uses `prog0` (the instance's progress, now kept in snapshots) plus this battle's
    progress. It flips `u.evo` and emits `{k:'evo'}`: the UI swaps the sprite and shows "🧬 EVOLVED!". The run evolves
    the animal after the battle as before.
- **Rhinoceros and Firefly:** `lvlMulti: 1` and zero number scaling (level 1 numbers, +1 Multicast per level, cap 3).
  The Firefly shiny is now unique: +1 Burn per cast.
- **Sell value by level:** `levelCopies` gives normal animals 1 / 3 / 6, then +3 per extra level, and the Duckling
  2^(level−1). An animal sells for half its cost × max(copies, levelCopies). The Legendary Egg sells for 0.
- **Events:**
  - Day 1 trainer and the comeback event are unchanged.
  - Day 5 (`eventNumber === 1`) rolls one of:
    - **Sparkle Spring** 40%: Polish (target, not shiny) / Prism Collar / 20 gold
    - **Mysterious Nest** 40%: Legendary Egg / Iron Feed / 20 gold
    - **Old Trainer** 20%: Coaching (target level 1 → 2; re-added through addMon so it can merge, Duckling included)
      / Pocket Watch / 20 gold
  - New unique trinkets are marked `special` (only from events):
    - `prismcollar`: +5 damage per distinct type, counted per battle; the egg type doesn't count.
    - `ironfeed`: +20 damage.
    - `pocketwatch`: +5% speed.
  - Days 9 / 13 / 17…: placeholder until the user designs those pools:
    - Mystery animal of `shopRank` tier (hidden)
    - Pick 1 of 3 trinkets at top tier − 2
    - Gold `eventGold(day)`: 20 / 30 / 40, then +10 per event
  - Glitter Day (all shop animals shiny for a day) is designed but waits for the day 9/13 pools.
- **Legendary Egg** (`EGG` in data.js, id `legegg`, type `egg`, not in MONS):
  - Holds `hatch` (a T5 id) and `hatchDay` (day + 2). It fights with 1 damage on a 10s cooldown and never merges.
  - `startDay` hatches it into a level 1 animal in the same slot.
  - The event choice hides the animal. Cards show a small preview of it, and the detail card shows "Hatches into X
    on day N".
  - Kept out of the Wilddex. Pixel sprite: `eggPixels()` in art.js.

## Battle screen
- **Stat chips** (`.efx`) on every battle card. The log frame carries `ef` per unit: "dmg|heal|shield|burn|poison|
  multi|evo". Chips: ⚔ 💚 🛡 🔥 ☠ ×N, only for stats it has, updating live; the ×N chip pops when Multicast changes.
- **Multicast display:** repetitions are grouped per step.
  - ≤3: separate lunges and numbers 0.12s apart.
  - >3: 3 light lunges 0.06s apart plus one number "×N".
  - Light effects mode: always one lunge plus ×N.
  - Display only; results unchanged.
- **Results screen:** cast count per animal for both teams. The result row sprites were invisible (zero size), fixed.

## Meta after the changes (24 fresh generations, mixed library)
- Strong teams (top 10%, day 6+): Brawler 24% · Mixed 22% · Poison 20% · Rock 16% · Eagle stack 14% · Flying 12% ·
  Big Duckling 8% · Goat + Rock 6%. Wombat is on 63% of them.
- **Watch:** with fewer trinkets (median 8, was 13), strong-vs-strong kill times now climb late: 16s on day 11, 25s on
  day 14, with 27% sudden death on day 14. Fibonacci HP is starting to outpace scaling: worth discussing.

## Tests
Rules 505 checks (incl. 200 sampled day 5 events), fuzz 1500 runs, headless UI (run, day 8, Lab, day 5 event,
egg card, high-Multicast battle and results): all ok.
