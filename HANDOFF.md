# Handoff: map upgrade and longer road

> **Delete this file when you're done with the work below.** It's only a note between sessions and is useless after.

Branch: `claude/fervent-cerf-0o3fbu`. All game code changes are in commit `e715125`.

## Done

- Sky: three low-poly mountain ranges with snow caps, sunlit faces and a notch where the sun sets (`notch`/`crest` in the sky shader, `game.js`).
- Harbor City and Light City skylines: `skyline()` builds one mesh per city at load (towers up to 330 m, lit windows at dusk, blinking aviation lights, haze thinning with height, far towers sink below the horizon).
- Harbor City bay freeway: `freeway(s,e)` puts a deck on piers out over the bay, with `trails` (additive light ribbons that move with `skyTime*motion`).
- Light City overpasses: `overpass(s)` at 6304/6944/7472 (`?kort`: 1936/2432). Buildings and street towers inside `underpass()` step aside.
- Highway gantries: `gantry(s)` and `roadSign()` sit at 56/696/3672/4216/5080 (`?kort`: 56/1592).
- The city's left street towers and the quay towers are removed; the skylines replace them.
- Tests on `e715125`: physics 456 checks, integration identical to the baseline (738/1505/775/1533 checks, times 48.16/140.14), layout ok at all three sizes.

## Fix first

- **`?kort` gantry at s 1592 reads `STAR BRIDGE 2.9 KM`.** In `gantries` (`game.js`), the destination list is unsorted and includes long-ride-only stops (4500, 4750), so `find(([x])=>x>s)` picks 4500. Filter the stops to `x<=total` and sort them by `x`.
- The review of `e715125` (one code reviewer and one visual sweep of both routes at LOW, MEDIUM and HIGH, each checked by a skeptic) was stopped before it finished. Run it again.

## Next: longer long ride (the owner OK'd resetting the leaderboard)

Plan: add a 5th sector after Light City and take the long ride from 7.8 km to 11.0 km (`total` 7800 → 11000). The short ride stays as it is.

- **7800–8950 "Neon Freeway"**: a causeway over the bay at night. Generalize `freeway(s,e)` to `freeway(s,e,m,n,y)`, mirrored by `Math.sign(m)` so its near side, lamps and white/red lanes face the road. Put elevated decks on both sides, swinging out at the ends like `bayway`. Add lamps on both sides and 2–3 gantries (`SNOW PEAK` / `FINISH`).
- **8950–11000 "Snow Peak"**: a climb of about 100 m (add a smooth term to `centers` y). Car pitch and camera already follow the slope.
  - Snow palette for the cliff strips, trees, bushes and rocks.
  - A deep right-side drop down to the water (`-8-at(s).y`).
  - A tunnel (e.g. `[9632,9792]`).
  - An observatory on the ridge at the finish.
  - No falling leaves; optional snowfall.

Touchpoints found:

- `game.js`:
  - Add bends for 7800–10820, keeping the heading within ±0.8 rad (the route must stay monotonic in z).
  - The water plane (`PlaneGeometry(7000,14000)` at z −3700) ends at z −10700, so enlarge it.
  - Add `cityEnd`/`snowIn` (1e5 on `?kort`), bound `town()` by `cityEnd`, and update `district()` and `tunnelRanges`.
  - Pavement shader city factor: add `-smoothstep(cityEnd…)`.
  - `skyline(finalCity, shortRide?total+300:cityEnd-40, …)`.
  - Spire at `min(cityEnd,total)-80`.
  - `makeSection`: `cliff=d<0&&!causeway(s)` and lamps on both sides in the causeway.
  - `detailItems`: no ridge items in the causeway, pines in the snow, and no islands, boats, gulls or balloons in the snow.
  - The `leaves.onBeforeRender` condition.
- `index.html`:
  - `sectorStarts` long → `[0,1344,3296,5488,7800]`.
  - `practiceIndex<4` → `sectorStarts.length`.
  - `practiceEnd` fallback 7800 → 11000.
  - Leaderboard tab `data-length="7800"` "7.8 km" → 11000 "11.0 km".
  - The `#length` text.
- `play.js`:
  - `const span=shortRide?total/7800:1,dusk=3000*span`, and night over `4350*span`, so both rides keep their current night timing.
  - `shore()` 0 in the snow.
  - Add a 5th progression to the music `sections`.
  - The switch label `Long ride · 7.8 km`.
- `leaderboard.js`:
  - `valid()` length 4, the daily `%4`, and the `nextSector>4`, `<4`, `===3` checks in `progress()` → use `sectorStarts.length`.
  - Recalibrate the long `targets`: run the autopilot (the integration test prints the time) and scale by 1.2094 / 1.0596 / 1.019 / 1.00257.
- `controls.js`: add `'Summit Road'` to the sector names.
- Tests:
  - `tests/leaderboard.js`: splits `[10,10,10,10]`, the loop to 4, `i===3` and the long tier times.
  - `integration.test.py`: `.sectors span` length 4 → `sectorStarts.length`. The `drive()` loop simulates 260 s, enough for about 200 s on 11 km.
- `README.md`: the 7.8 km mentions and the practice list.

Finish: `python3 build.py`, run all three test commands from `AGENTS.md`, commit `Sora.html` and `Sora-source.zip` together with the source. Then delete this file.
