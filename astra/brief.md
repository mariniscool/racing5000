# Brief: the new player car for SORA

You design and model the player's car for SORA, a stylised browser racing game (Three.js r160, WebGL). It replaces the boxy car in `astra/car-today.jpg` (chase view, rear 3/4, side, front 3/4, rear, front). The player looks at the back of this car for the whole game, and at all of it in a garage later. It must be a clear leap forward: someone who sees one frame of the old and the new car should not need to look twice.

Read `AGENTS.md` first (the section "The overhaul" replaces the keep-it-small rule), then `car.js` and `tools/props.blender.py` for how the repo generates models.

## What you deliver

Two files, nothing else in the repo changes:

1. `tools/car-coupe.blender.py`: a Blender 5.3.1 script that models the car from code and writes `car-coupe.js`. Run from the repo root as `blender -b --factory-startup --python tools/car-coupe.blender.py`.
2. `car-coupe.js`: its output. Never edit it by hand.

The same script gives the same bytes every time (fixed seeds, no dates). Only bpy, bmesh, mathutils, numpy (Blender has it) and the standard library. No downloads, no existing models, no brand: the shape, the lamp signature and the details are your own, and no real car should come to mind by name.

## The car

A low two-door sports coupé: long bonnet, cabin set back, fastback roofline falling into a short tail, wide hips. Stylised with rich materials: proportions a little exaggerated, big calm surfaces with a few crisp creases, true detail where the eye rests. Not photoreal, not flat low-poly, no facets, not a soap bar either.

- **Body:** flowing surfaces with a clear shoulder line that swells over the rear wheels. The cabin is clearly narrower than the hips, with tumblehome. Integrated ducktail. Shut lines of the doors, bonnet and boot as real narrow grooves, flush door handles, a fuel flap, sills.
- **Wheel arches:** real round openings with a rolled lip and a dark liner inside, so you see depth above and behind the tyre.
- **Rear (the most important view):** a lamp signature of your own that reads at 10 m: lamps set in a recess, with inner elements that have depth, behind a clear or smoked cover. Diffuser with fins, two round exhaust tips with a dark inside, a flat recess for the number plate, a rear window with the rear deck and seats visible through it.
- **Front:** slim lamps with depth: housing, projector or light blades, clear cover. Main intake with a grille of real bars or mesh, side intakes, splitter.
- **Interior:** visible through the glass: dashboard with instrument hood, steering wheel on the left, two bucket seats with headrests, centre tunnel, door cards, headliner, rear shelf.
- **Mirrors** on slim arms with a mirror face. Wipers. A small aerial or shark fin only if it helps.
- **Wheels:** tyre with rounded shoulders, a sidewall and grooves in the tread; a rim with real depth (barrel, lip) and spokes that catch the light, in a warm bronze; brake disc and a caliper behind them.

Where the budget goes: rear and rear three-quarter first, then side, front, cabin.

## Axes, sizes and fixed points

Model in metres. Blender: X = right, Y = forward, Z = up, origin on the ground in the middle of the car. Export to three.js as (x, z, -y), so in the game the nose points to -z and the tail to +z. Below, all points are in **game** axes (x right, y up, z to the rear).

| What | Value |
|---|---|
| Length | nose at z between -2.24 and -2.18, tail at z between 2.14 and 2.20 (exhaust tips included) |
| Width | body between 2.04 and 2.12 at the hips; mirrors may reach x = ±1.14 |
| Height | roof between 1.24 and 1.32 |
| Lowest point of the body | y between .11 and .16 |
| Wheel centres | x = ±.90, y = .36, z = -1.40 (front) and 1.37 (rear) |
| Tyre | radius .36, total width .27 (x from -.135 to .135 around its centre) |
| Exhaust tips | centre at x = ±.69, y = .23, ending near z = 2.18, inner radius at least .05. The game puts the nitro flames there |
| Tail lamps | the brightest part of each side near x = ±.68, y about .70 to .82 |

Clearances, because the wheels move separately from the body (they are not part of the body mesh):

- The front wheels steer 32 degrees either way: nothing of the body inside the tyre's swept volume, so the liner leaves free x > .58 within .47 m of the wheel centre in the side view. The tyre may come out of the arch opening when steered.
- The body rolls and dives: keep .05 m free between tyre and arch lip all round, and the liner's roof at least .10 m above the tyre.
- Opening radius about .43 around the wheel centre.

## Parts and materials

The game draws each part as one mesh with one material of its own. You choose the part, the vertex colours, the shape and the normals; the material is the game's:

| Part | Material in the game | Vertex colour |
|---|---|---|
| `paint` | car paint with clearcoat, colour picked by the player | grey only: baked occlusion |
| `gloss` | smooth near-black: roof panel or pillars, splitter, diffuser, lamp housings, mirror feet | colour times occlusion |
| `matte` | rough: tyres' look, rubber seals, grille, liners, underbody, the whole interior | colour times occlusion |
| `metal` | metallic: exhaust tips, badges, mirror faces, trim | colour times occlusion |
| `glass` | transparent, dark tint: windows only | white |
| `lens` | transparent, almost clear: lamp covers | white |
| `lamp` | glows white: light elements at the front | brightness |
| `stop` | glows red, brighter when braking: light elements at the rear | brightness |

And for one wheel, origin in its centre, axle along x, outside at +x (the game mirrors it for the left side): `tyre` (matte), `rim` (metallic: barrel, lip, nuts; everything that is round), `spokes` (metallic: only the spokes, because the game swaps them for a blur at speed) and `brake` (metallic: disc and caliper; the game keeps this one from spinning, so the caliper stays in place, on the rear side of the wheel).

Rules that follow from how it is drawn:

- **Single-sided:** back faces are invisible. All outside faces point out; what you see from the inside (headliner, door cards, liner, inside of an exhaust tip) needs its own faces pointing in. `glass` is one outer skin, no thickness.
- **Smooth shaded with your normals**, exported per vertex. Vertices are split at hard edges. Reflections of a bright horizon run over the paint, so every ripple, pinch or dark triangle shows. Trouble comes above all round the arch cut-outs and shut lines: keep the normals of the untouched surface there, or build the topology round them.
- Nothing floats, no holes to look through, no two surfaces in the same place (z-fighting), nothing pokes through the paint or the glass.
- **Occlusion** is baked per vertex: cast rays with a BVH from each vertex (at least 48, spread evenly over the hemisphere), from dark in seams, wells and grille to 1 in the open. Large panels need enough vertices to carry it softly.

## File format

```js
// Generated by tools/car-coupe.blender.py, do not edit. <one or two lines on the format>
'use strict';
const coupe={
 tail:[x,y,z],plate:[y,z,tilt],
 body:{paint:PART,gloss:PART,matte:PART,metal:PART,glass:PART,lens:PART,lamp:PART,stop:PART},
 wheel:{tyre:PART,rim:PART,spokes:PART,brake:PART}
};
```

`tail` is the centre of the right tail lamp on its outer surface. `plate` is the middle of the plate recess, which holds a flat plate of .44 x .135 facing back, with its lean in radians (0 is upright, positive leans the top forward). PART is

`{vertices:N,tris:M,position:'…',normal:'…',color:'…',index:'…'}`

with base64 of little-endian arrays: `position` Int16 x3 in tenths of a millimetre, `normal` Int16 x3 (unit length = 32767), `color` Uint8 x3 in sRGB (0 to 255, already times occlusion), `index` Uint16 x3 per triangle, counter-clockwise seen from outside in game axes. Weld vertices that share position, normal and colour.

## Limits

- The whole car, body plus four wheels, at most 60,000 triangles. Aim for about 32,000 to 38,000 for the body and at most 5,000 for one wheel.
- At most 65,535 vertices per part. `car-coupe.js` at most 1.2 MB.

## How to check yourself

You can look at your work, and you must: the shape is judged on how it looks, not on the code.

- Give the script a preview: `... --python tools/car-coupe.blender.py -- --preview scratch/preview`. It reads back the arrays it just wrote (not the Blender objects), builds meshes from them with exactly those normals and colours, back faces culled, wheels in place on both sides, and renders 960x540 PNGs with Eevee under a warm low sun and a soft sky with a bright horizon. Cameras in game axes: chase (0, 2.38, 7.5) looking at (0, .6, -6) with 54 degrees vertical; rear 3/4 (3.1, 1.7, 4.6); rear (0, 1, 6.2); side (6, 1, 0); front 3/4 (-3.2, 1.35, -4.7); front (0, .95, -6.4); top; close-ups of a tail lamp, a head lamp, a wheel and the cabin through the rear window. `scratch/` stays out of git.
- Add one preview in flat black on white from the side and from behind: the outline alone must look like a sports car.
- Open the images and judge them as a strict art director would. Start with the big shape: proportions, stance, roofline, hips. Only go on to details when that is right, and go back when it isn't. Expect to go round this loop many times.
- Let the script stop with an error when the sizes, clearances, triangle limits, normals (unit length, no zero-area triangles, winding agrees with the normals) or fixed points above are off.
- Render only with Eevee or Workbench on the graphics card, never Cycles, one Blender at a time, with `-t 4`. This is somebody's own PC, and it has to stay usable.

When you are done, report: the triangle and vertex counts per part, the file size, what you are still not happy with, and what you did not do. Say it plainly if something from this brief is missing.
