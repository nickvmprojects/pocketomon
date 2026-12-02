# Next build — v0.8.6 checklist (agreed with the user, 2026-12-02)

Build only after the user says go. Read `docs/HANDOFF_v0.8.5.md` first.
Mockup (Game Boy Color look): https://claude.ai/artifact/4CBfv2acsXbXBKB7rEZHEj
— screens Title, Shop, Card, Battle (+ BattleMon component). Font: Press Start 2P (the user uploaded it; it's an
asset of the mockup canvas: copy it into the repo as `fonts/PressStart2P.ttf`).

## Gameplay
1. **Live totals** on every "for each X" animal (Hermit Crab "Now: +6% (12 trinkets)", Golden Eagle "Now: +250 (5 wins)",
   and the rest). Shown in the shop, on the team and in battle (updates mid-battle). Not in the Wilddex.

## Game Boy Color restyle (as in the mockup)
2. Frame: purple GBC body, POWER LED, dark screen bezel, rainbow italic POCKETOMON label at the bottom.
   Press Start 2P everywhere, 3px ink borders (#181818), white dialogue panels (#f8f8f8, inner blue ring #3858a8),
   ▶ cursor, patterned screen backgrounds.
3. Sprites converted to GBC palettes: 3 shades (k-means) + ink outline, saturation ×1.35, shades lifted −28 / +4 / +40,
   snapped to 15-bit colour (`/home/claude/scratch/gbc/sprites.mjs` did this for the mockup).
4. Cleaner cards:
   - Fill = type colour; tier = inset band inside the ink outline (T1 #b8b8b8, T2 #58c858, T3 #4890f8, T4 #b060f0,
     T5 #f8c030).
   - Team cards: art, name, level pips, one main number. Shop cards: art, short name (7px), price (9px).
   - Everything else goes to the tap card or the Wilddex.
5. Animal card in trading-card style:
   - Name + pips, art window, "TYPE · T4 / EVERY 4.5s" line.
   - Ability as an attack ("TALON 50 ×2"), one rule line, the live total box, shiny line, price.
   - Now / Lv 2 / Lv 3 / Evo tabs; Wilddex ▶ and Sell buttons.
6. Shiny: a subtle diagonal rainbow sheen (~25% alpha band) over the type colour, slowly sliding outside battle,
   still in battle. Pastel hint in the picture window.

## Battle
7. STEP mode:
   - LIVE / STEP switch plus NEXT ▶ (hold to fast-forward); the mode is remembered.
   - One step per animal action, repeats condensed ("FIREFLY attacked ×9 for 9 Burn"); reactions it caused
     (triggers, evolutions) go on a second line of the same step.
   - Burn/poison ticks between actions are bundled into one line ("Burn and poison: RIA −18, YOU −6") that
     auto-advances after ~0.5s.
   - Narrator box (fixed size, fills the free space): a header row with "12.4s · STEP 31" and the ★ tag, the previous
     step faded, ▼ bottom right.
8. Big moments (biggest hit, KOs, evolutions, sudden death start, comeback = HP lead flips, final blow): ★ tag in the
   narrator, a flash, a bigger burst and a short pause (both modes).
9. Results screen: a **Replay** button (LIVE or STEP). *Undecided:* a "Key moments" strip (★ 4.2s big hit · ★ 9.0s KO…)
   that replays from that moment. Ask the user.

## Lab
10. Lab job keeps running while you play (don't stop it on leaving the Lab). Also:
    - A progress pill on other screens.
    - Progress saved every few runs, resumed after a Chrome pause or reload.
    - Wake Lock while on the Lab screen.
    - A 10,000 runs option.
    - Report animal icons open the animal's basic card.

## Housekeeping
11. Regenerate the opponent library (`node tools/wild_evolve.mjs 24 --fresh --write`, ~16 min) and the meta report.
    Run rules, fuzz and headless UI tests. Write `HANDOFF_v0.8.6.md`. Bump VERSION, the cache keys and the changelog.
    Push.

## Parked (not in this build)
- Day 9 / 13 event pools (the user will design them). Glitter Day (all shop animals shiny for a day, normal prices)
  waits for those.
- Late-game Fibonacci HP vs scaling (strong fights 25s on day 14, 27% sudden death in v0.8.5).
- "Real ranked" bot tournament (1000 bots, eliminations, placement): needs discussion and an offline prototype first.
