# SORA gameplay and engineering review

Reviewed build [f6399c2](https://github.com/mariniscool/racing5000/commit/f6399c27cfbcd925fb218b352528b0af1e818c86) · 14 December 2026

Three independent reviews covered play balance, engineering and presentation. The biggest fairness issue is a forced restart after the player has already stopped. Preserve the relaxed steering assist and the current reward for learning to drift.

## Gamer findings

| Scripted input | 2.6 km | 7.8 km |
|---|---:|---:|
| Gas alone | Crash at 897.8 m | Crash at 6197.9 m |
| Gas and constant left | Crash at 323.5 m | Crash at 492.9 m |
| Gas and constant right | 66.81 s | 196.44 s |
| Steer into bends | 51.99 s | 152.16 s |
| Steer and drift for 0.75 s per bend | 45.17 s | 134.73 s |

The bend driver steered with the sign of turn when its magnitude exceeded 0.1. Drifting saved 6.82 and 17.43 seconds, with 11 and 28 boosts. These were scripted runs using 10 ms steps. The constant-input results were also confirmed in the browser.

1. **High — A pedestrian can force a restart after the car stops.** On the short route, use the bend driver without drifts. When the first pedestrian spawns near 732 m, hold left, then brake after 201 steps while continuing to hold left. The car stops at 897.58 m. At 22.79 s the pedestrian hits its front corner after about 1.8 s at zero speed. Reproduced independently. Have the pedestrian wait before entering a stopped vehicle's footprint. Keep manual braking and mandatory resets for moving impacts. See traffic.js 55–57 and crash.js 85.
2. **Medium — Holding W+D clears both ranked routes.** The car takes five and six rail impacts respectively. Constant right input is slow enough that it poses little threat to records. Prefer rewarding clean driving to making the assist harder for beginners. Retest both distances after any traffic changes.

## Coder findings

3. **High for practice — Warnings can lead nowhere.** In 1,000 seeded short sector 2 runs at 50 m/s there were 407 oncoming alerts and zero encounters before the finish. Sector 3 had only 16 passes in 1,000 runs. A spawn near 1,200 ±35 m places the car 215 m ahead while sector 2 ends at 1,232 m. Short practice also picks one of two city crossings before filtering by sector, so either city can miss its pedestrian. Choose reachable events within the selected sector and test the approach distance at racing speeds. See traffic.js 25–26, 41–53 and index.html 231–235.
4. **Medium — First-frame stall.** A simulated 2.5 s interruption advanced 250 steps before the first driving frame because the pause guard requires positive elapsed race time. Apply the interruption rule from the start. See play.js 387–390.
5. **Medium — Crash camera ignores intermediate motion settings.** At 5% the cinematic camera still uses full movement. Zero disables it. Scale shake, tracking and field-of-view changes continuously. See crash.js 89, 151–157.
6. **Medium — The short route never reaches night.** Its 2,600 m finish comes before the 3,000 m lighting transition. Tie dusk to route progress so both final districts get the intended atmosphere. See play.js 297.
7. **Low — Practice clock inconsistency.** Holding gas and brake at rest for one second counted 1.00 s at 560 and 5,488 m but zero at the normal start. Track actual departure from the selected start. See drive.js 112 and play.js 211.

## Professional review

8. **High for onboarding — Drift coaching gives stale advice.** Hold DRIFT from rest on a straight. The message “MINSTENS 69 KM/U” persists at 108 km/h after two seconds and 148 km/h after seven. Reproduced independently. When speed is sufficient, explain that the player should release and try again. See drive.js 28–35, 71–87 and play.js 346–352.
9. **Medium — Small screens have overlapping text.** At 360 × 640 the touch hint collides with the timer and speed display. At 640 × 360 and 667 × 375 it overlaps REM and the record headline overlaps Oefenen. The latter was confirmed in a rendered 640 × 360 finish screen. Reserve separate instruction and result rows. The sampled 390 × 844, 844 × 390 and 1280 × 720 layouts passed these checks. See index.html 112–119, 159–175.
10. **Medium — Sector practice is hard to compare with ranked splits.** Later sectors start stationary, use randomized traffic and lack a ranked comparison. The first three have no physical finish line. Keep free practice and consider an optional rolling approach, visible sector gate and repeatable ranked traffic. See play.js 38–40, game.js 482–484 and leaderboard.js 104.
11. **Low — Sound settings reset on route changes.** Persist mute and music preferences alongside camera settings. See controls.js 21–30, 48–60 and play.js 2.

## Verification and recommended order

The existing 222 driving checks and four browser scenarios passed. The browser suite calls the simulation directly, stubs pointer capture and skips most of practice. Add regression cases for the stopped crossing, speed advice and reachable practice events first. Follow with viewport tests, frame interruptions, motion settings and route lighting. Recheck the clean-driving incentive and optional rehearsal mode last.

The review used scripted replays, source inspection and headless Edge. It did not measure physical phone handling or hardware GPU performance. No game code changed during this audit.
