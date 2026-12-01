# Pocketomon handoff — v0.8.3 (Golden Eagle nerf)

Previous: `docs/HANDOFF_v0.8.2.md` (evolved opponents, meta report). Read that one for the full picture.

## Change (decided by the user, 2026-12-01)
- Golden Eagle: **+50 Damage per win** per level (was +60). Still battle-only: computed at battle start from the
  current win count, never saved on the animal (2 new checks in `tools/wild_rules.mjs`, 79 total).
- User rejected the other options (flat bonus ignoring level, removing Multicast, win-streak-only).

## Notes
- The opponent library (`js/wild/snapdata.js`) was not regenerated: library Eagle teams get the nerf automatically
  because the bonus is computed in battle. Re-run `node tools/wild_evolve.mjs 24 --fresh --write` (~20 min) if the
  meta report should reflect the nerf.
- Tests: rules 79 ok, fuzz 1500 runs ok, headless UI no errors.
