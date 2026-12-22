# SORA — Sunset Pass

Open index.html in a browser with WebGL. Or open Sora.html to play the game as a single file. The game works offline. At the top, choose the short ride (2.6 km) or the long ride (11.0 km). Your best time is saved per distance in your browser when local storage is available.

## Driving

Hold W or ↑ to accelerate. Let go to coast. The clock starts when you pull away. The standard steering assist stays on. Steer with A and D or the arrow keys. While turning in, hold Space until it turns green, then let go for a boost. Hold the down arrow or S to stop.

P pauses, R restarts, M toggles the sound and N controls the optional music.

## Practice and settings

Choose Practice and pick Sun Pass, Harbor City, Mountain Road, Light City or, on the long ride, Summit Road. Only that sector is driven. Practice rides have changing traffic and don't count for the leaderboard. On a full ride the traffic pattern is fixed per distance. After the finish you see your sector times.

In the settings you can adjust the camera motion and the graphics quality, and read how drifting works. LOW draws the same world in the same light, without sun shadows. MEDIUM adds shadows near the car, bloom, light shafts and reflections on the car; HIGH shows shadows far into the distance and mirrors the world in the sea and on wet roads.

## Project

drive.js calculates the driving behavior. world-sunset.js holds the route and its scenery (worlds.js explains the format), sky.js gives every world its light, its sky and its sea, materials.js makes the surfaces and scenery.js builds what stands along the road, road.js builds the road, car.js the car and terrain.js the land around the route. controls.js handles the keys. play.js runs the clock, camera, sound and game flow. With Python 3, `python3 build.py` rebuilds the offline HTML and the source zip. Three.js r160 is under the MIT license. See THREE-LICENSE.txt.

## Sounds

The engine, the tyre squeal and the bus are real recordings. `python3 tools/sounds.py <folder>` cuts, loops and levels them into sounds.js.

- Engine: "Car Engine Contact Recording-Mini Cooper S 2019_Gunning_it" by TheLittleCrow, freesound.org sound 669622, CC0.
- Tyre squeal: "Car tire squeal skid loop" by audible-edge (Tom Haigh), freesound.org sound 71739, shared on OpenGameArt by qubodup, CC BY 3.0 (creativecommons.org/licenses/by/3.0). Cut to one loop and levelled.
- Bus: "Bus Motor/Engine Sound Loop" by qubodup, freesound.org sound 54909, CC0.

## Traffic

Both rides go from the mountains through the first city, back into the mountains, and into the second city. The short ride ends there; the long ride crosses the bay at night on the Aurora Freeway and climbs Snow Peak to the finish. Keep right for oncoming cars. Slower cars, taxis, vans and trucks share your two lanes; some signal and change lanes as you close in. Bumping one costs 0.5 seconds but never ends the ride. Watch for crosswalks. When a pedestrian is crossing, brake below 90 km/h with the down arrow and they wait for you. Keep your speed and they step into your lane. After a crash with an oncoming car or a pedestrian you have to start again. The ride then doesn't count for the leaderboard, but the sectors you completed still do for your ideal ride and the daily goal.

## Ramps, boost pads and the bus

Boost pads on the road give a short boost. Ramps launch the car; with camera motion on, the jump plays in slow motion with its own camera. On a full ride a bus drives ahead of one big ramp: take the ramp at 151 km/h or more and the bus pulls in under you. You ride its roof for three seconds, then drive off its nose with a boost.

## Drifting and boost

Drive at least 69 km/h, steer into a bend and hold Space until it turns green. Once the meter is full, the sparks and the meter turn green and you hear two tones. Then let go for nitro. The car speeds up even without gas. The sharper the bend and the higher your speed, the faster the meter fills. If you let go as the bend opens up, the nitro lasts up to 2 seconds; in the middle of the bend, 1.2 seconds. The inside of a bend is shorter than the outside. Every tap against the guardrail costs 0.5 seconds. With reduced motion in your system settings, the extra camera motion and edge blur are turned off. Letting go too early, holding too long, steering the wrong way, braking or hitting the guardrail costs you the boost. You can't build a new drift during nitro. M also turns the effects off.

## Leaderboard

Open the trophy at the top right to choose a name and see the ten fastest times per distance. After the finish you can change the name for that ride. The result stays on screen until you start again. The ideal ride adds up your fastest time in every sector; the daily goal is 98% of your best in one of them. The leaderboard stays in this browser. If local storage isn't available, the times are only kept for this session.

## Tests

With Node.js on Linux or macOS, run the checks with `cat drive.js drift.test.js | node`. It then prints the number of passed checks. If a check fails, it prints the name of the scenario.

Build first with `python3 build.py`. Then run `python3 integration.test.py` with Edge, Chrome or Chromium installed. The test uses a temporary browser profile and checks both distances, crashes, restarting, pausing, times and practice sectors.

## Personal best line and drift chains

In Driving aids, turn on the personal best line to see the path of your fastest full ride and a live gap in seconds. A minus sign means you are ahead. Gold arrows mark where you released a charged drift during your record ride. Each route needs a new personal best recorded with this build before a line appears. Practice ignores the line. The line follows jumps but has no collisions, steering or effect on times.

During a charged drift, RELEASE previews the reward if you let go now. GOOD starts at 1.2 seconds, GREAT at 1.6 and PERFECT at 2. Wait for the bend to open without holding past the countdown. Chain GREAT and PERFECT exits together. A weaker exit, failed drift, rail hit or bump breaks the chain. Your best chain and perfect exits appear with the result.

Light City has rain and tyre spray on MEDIUM and HIGH. Set camera motion to zero to hide both. After a temporary graphics downgrade the game retries the chosen quality once the frame rate has been stable at full resolution.

## Snow Peak and suspension

On the long route a working cableway crosses Snow Peak, with six timber lodges further uphill. Set camera motion to zero to freeze the gondolas. The four tyres now follow the ramp surface individually and the nose levels out before landing. These are visual changes only. Ranked timing, traffic and collisions still use the same rules.
