# AGENTS.md — SORA (racing5000)

Instructions for coding agents (Codex, Claude Code and others) working in this repo.

## What this is

SORA — Sunset Pass is a browser racing game built with plain JavaScript and Three.js r160 (WebGL). There's no framework, no bundler and no npm. `index.html` loads the scripts in this order:

`three.min.js` → `drive.js` → `game.js` → `leaderboard.js` → `effects.js` → `models.js` → `graphics.js` → `traffic.js` → `crash.js` → `play.js` → `controls.js`

All scripts share one global scope, so later files use globals defined by earlier ones. Keep that order in mind when moving code, and don't add `import`/`export` or modules.

## Files

| File | Role |
|---|---|
| `drive.js` | Driving physics: speed, steering, drift, boost, feedback cues. No DOM/WebGL, testable in Node |
| `game.js` | World, route, car, renderer |
| `play.js` | Race clock, camera, sound, game flow, practice sectors |
| `controls.js` | Keyboard and touch input |
| `traffic.js` | Oncoming cars and pedestrians at crossings |
| `crash.js` | Crash detection and crash camera/effects |
| `effects.js` | Sparks and boost streaks |
| `models.js` | Low-poly traffic models |
| `graphics.js` | Quality levels LOW/MEDIUM/HIGH: tone mapping, light palette, bloom pass, sky reflections on the car. Never touches the simulation |
| `leaderboard.js` | Local top-ten per route (localStorage only, nothing leaves the browser) |
| `three.min.js` | Vendored Three.js r160, MIT (`THREE-LICENSE.txt`). Don't edit |

## Build

```bash
python3 build.py
```

This creates `Sora.html` (the whole game as one offline file) and `Sora-source.zip` from the scripts `index.html` loads. Both are build outputs: never edit them by hand. They're committed for the playable download even though `.gitignore` lists them, so if a change touches game code, rebuild and commit them together with the source.

When you add a new `.js` file, add a `<script src="...">` tag to `index.html`, and `build.py` will pick it up.

## Tests

Run these before you call a change done:

```bash
cat drive.js drift.test.js | node        # prints the check count (426), must not go down
python3 build.py && python3 integration.test.py   # needs Chrome, Chromium or Edge
python3 layout.test.py                            # HUD layout at phone, tablet and desktop sizes
```

- If you change behavior in `drive.js`, add or update a scenario in `drift.test.js`. Don't loosen a check to make it pass.
- The integration test runs `?kort`, `?lang` and two practice modes headless in a temporary profile. If no browser is available, say so instead of skipping silently.
- The layout test loads the built game at touch and mouse sizes (320×568 up to 1280×720) and fails on overlapping HUD text or buttons, a drift meter within 6 px of the pedals, or touch targets under 44 px. Run it after any change to `index.html` CSS or markup.

## Conventions

- **Player-facing text is English** (`README.md`, on-screen messages like `RELEASED TOO EARLY`, `AT LEAST 69 KM/H`). Keep new UI text in the same short, uppercase style, with decimal points (`2.6 km`). The `?kort` and `?lang` URL parameters stay as they are so old links keep working.
- Keep physics frame-rate independent: everything takes `dt`, and the tests run at 30–240 Hz.
- Ranked runs must stay deterministic (fixed traffic per distance, replays must match). Practice runs may use random traffic and must never write to the ranking.
- Respect accessibility settings: reduced motion and the camera-motion slider should scale effects, not just switch them on/off.
- Keep the relaxed feel: the steering assist and soft rail are for beginners, so don't make the game harder without being asked.
- Small, focused changes. Match the existing compact code style and don't reformat whole files.

## Reviews

`AUDIT.md` and `SORA-review-f6399c2.md` contain open findings with file and line references. When fixing one, mention the finding number in the commit or PR.

## Working alongside other agents

Several agents work in this repo. Each task gets its own branch and pull request, and you shouldn't push straight to `main`. Before starting, pull the latest `main` so you don't redo or overwrite work from another agent.
