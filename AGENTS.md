# SORA (racing5000)

Browser racing game in plain JavaScript and Three.js r160. No framework, bundler or npm.

## Code

- All scripts share one global scope and load in the order `index.html` lists them. Don't use `import`/`export`. A new `.js` file needs a `<script src="...">` tag there.
- `drive.js` must stay free of DOM and WebGL so it runs in Node.
- `terrain.js` and `graphics.js` are visual only and must never touch the simulation.
- Don't hand-edit generated or vendored files:
  - `props.js`: `blender -b --factory-startup --python tools/props.blender.py`
  - `sounds.js`: `python3 tools/sounds.py <folder>` (needs ffmpeg and numpy)
  - `Sora.html`, `Sora-source.zip`: `python3 build.py`. Rebuild and commit both with any game code change, even though `.gitignore` lists them.
  - `three.min.js`

| File | Role |
|---|---|
| `drive.js` | Driving physics |
| `game.js` | World, route, pads and ramps, sky, sea, car, renderer |
| `terrain.js` | Land around the route |
| `props.js`, `models.js` | Roadside props, traffic models |
| `traffic.js` | Oncoming and same-direction cars, pedestrians, bus jump |
| `crash.js` | Crash detection, camera and effects |
| `play.js` | Race clock, camera, sound, game flow, practice |
| `controls.js` | Keyboard input |
| `sounds.js`, `effects.js` | Recorded loops; sparks, streaks, skid and jump sounds |
| `graphics.js` | Quality levels, bloom, reflections |
| `leaderboard.js` | Local top ten per route |

## Tests

Run before calling a change done:

```bash
cat drive.js drift.test.js | node                 # check count must not go down
python3 build.py && python3 integration.test.py   # needs Chrome, Chromium or Edge; also runs tests/*.js
python3 layout.test.py                            # HUD layout, same browsers; for index.html CSS or markup changes
```

- Changed behavior in `drive.js` needs a new or updated scenario in `drift.test.js`. Never loosen a check to make it pass.
- If no browser is available, say so instead of skipping silently.

## Rules

- Player-facing text is English, short and uppercase, with decimal points (`2.6 km`). Keep the `?kort` and `?lang` URL parameters so old links work.
- Physics must be frame-rate independent: everything takes `dt`.
- Ranked runs must be deterministic: fixed traffic per distance, replays must match. Practice may be random but must never write to the ranking.
- Reduced motion and the camera-motion slider scale effects, not just switch them on or off.
- Desktop only: no touch controls.
- Match the existing compact style and don't reformat whole files.
- Never send player names or scores anywhere: the leaderboard is localStorage only.
- When fixing a finding from `AUDIT*.md` or `SORA-review-f6399c2.md`, put its number in the commit or PR.
- Several agents work here: start from the latest `main`, use one branch and PR per task, and never push straight to `main`.
