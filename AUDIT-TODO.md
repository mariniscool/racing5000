# AUDIT-2026-12-14 – what's left

`claude/audit-all` merges the five area branches (as of 2026-12-14). Delete this file before merging anything to `main`.

| Area | Branch | PR | State |
|---|---|---|---|
| Leaderboard & storage | `claude/audit-leaderboard` | #3 | Verified by the coordinator, PR open |
| Driving & coach | `claude/audit-driving` | #4 | Verified, PR open |
| Traffic & timing | `claude/audit-traffic` | #5 | Verified, PR open. Zebra decision still to implement (step 2) |
| Game loop & perf | `claude/audit-gameloop` | none yet | Both suites pass on the branch alone. Diff partly reviewed, final agent report lost in a restart |
| Layout & touch | `claude/audit-layout` | none yet | Pushed, NOT reviewed or tested by the coordinator. Final agent report lost |

## Test state of this combined branch

- `cat drive.js drift.test.js | node` → 384 checks, passes.
- `python3 integration.test.py`: `?kort` passes (47.59 s), `?lang` passes (141.64 s).
- **`?kort&practice=2` FAILS**: `held key after pause: held W dropped after pause: 53.07 → 53.40`.
  - The layout test (`tests/layout.js`, for the held-input fix in `controls.js`) assumes a standing practice start.
  - The game loop's practice rolling start (`rollingStart` in `play.js`, 45 m/s) breaks that assumption.
  - Both branches pass on their own. Fix the test so it doesn't depend on start speed (e.g. compare against a run without the pause), not the feature.
- `?practice=4` not reached because of the failure above.

## To do, in order

1. **Fix the combined failure above**, on `claude/audit-layout` (its test).
2. **Zebras, user decision "use every crossing":** in `traffic.js` `reset()`, ranked must also schedule walkers at the unused crossings: long route 2640 and 7100 m (`crossings[1]`, `crossings[3]`), short route 2220 m. The order must stay deterministic. The traffic agent tested this without committing it: 0 crashes, clean times unchanged. Add it to `tests/traffic.js` (every crossing gets a walker in ranked; the brake sweep still has no hits). Branch `claude/audit-traffic`, then update PR #5.
3. **Game loop (`claude/audit-gameloop`):** finish the review.
   - Check whether the audit low item "hazard banner stays on screen during PAUZE" reproduces; there is no commit for it. `index.html` already hides `#hazard` outside drive state.
   - Check `change()` writes `frames=budget=0` before `let frames` is declared (TDZ if `change` ever runs earlier).
   - Then open its PR with the audit items: critical 3, medium Perf/UX/Sound, low allocations, earlier review #5, #6, #7, #10.
4. **Layout (`claude/audit-layout`):** review the diff, run both suites and check screenshots at 360x640, 390x844, 640x360, 844x390 and 1280x720. Then open its PR: critical 5, medium Layout/touch targets/pause restart/held input/onboarding, earlier review #9, #11.
5. **Merge order:** leaderboard + driving together (RANKED_VERSION=4 moves v3 records to the archive), then traffic, game loop, layout. Each later PR conflicts on `Sora.html`/`Sora-source.zip`: resolve by running `python3 build.py`.
6. **Quick wins** (audit low table; only after everything above passes): medals (leaderboard.js), live sector deltas (leaderboard.js), audible engine, finish celebration, boost kick, skidmarks, rail-hit feedback (play.js), one-key retry, share time (controls.js), pass-by whoosh (traffic.js), ghost (play.js), daily target. Medal thresholds in the audit were measured on the old physics; recompute them for the new ranked times (bot: 47.59 / 141.64 s).

## Decisions already made by the user

- +0,5 s per rail contact: done (driving).
- Full drift skill-ceiling proposal: done (driving). It makes the simple-tap bot about 2–4 s slower; skilled play is faster.
- Zebras: use every crossing in ranked (step 2).
