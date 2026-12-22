# Low-poly roadside props for SORA (graphics item 7), modelled in Blender.
# Regenerate props.js from the repo root with:
#   blender -b --factory-startup --python tools/props.blender.py
# Every prop is built from bmesh primitives, triangulated and written as
# non-indexed triangles: Blender X = lateral, Y = along the road, Z = up,
# exported to three.js as (x, z, -y) with the origin on the ground.
# Colours come from the game palette, stored as linear RGB per vertex; a
# glow factor above 1 keeps windows and lamp heads bright at dusk.
import bmesh, math, os, sys
from mathutils import Matrix, Vector

def linear(hexcolor, glow=1.0):
    out = []
    for shift in (16, 8, 0):
        c = (hexcolor >> shift & 255) / 255
        c = c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
        out.append(c * glow)
    return out

class Prop:
    def __init__(self, **anchors):
        # Anchors: named three.js points (x, y, z) that scenery.js needs, written
        # next to the triangles.
        self.tris, self.anchors = [], anchors
    def add(self, build, color, matrix=Matrix(), glow=1.0, jitter=None):
        bm = bmesh.new()
        build(bm)
        bmesh.ops.transform(bm, matrix=matrix, verts=bm.verts)
        if jitter:
            for i, v in enumerate(bm.verts):
                v.co += jitter(i, v.co)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        bm.faces.ensure_lookup_table()
        rgb = linear(color, glow)
        for f in bm.faces:
            self.tris.append(([tuple(l.vert.co) for l in f.loops], rgb))
        bm.free()
        return self
    def arrays(self):
        pos, col = [], []
        for verts, rgb in self.tris:
            for x, y, z in verts:
                pos += [x, z, -y]
                col += rgb
        return pos, col

def at(x=0, y=0, z=0, sx=1, sy=1, sz=1, rz=0, rx=0):
    return (Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X')
            @ Matrix.Diagonal((sx, sy, sz, 1)))

def beam(a, b, w, h=None):
    # A unit cube stretched from point a to point b, w wide and h (or w) thick.
    a, b = Vector(a), Vector(b)
    turn = (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4()
    return Matrix.Translation((a + b) / 2) @ turn @ Matrix.Diagonal((w, h or w, (b - a).length, 1))

def three(x, y, z):
    return [x, z, -y]

def cyl(r1, r2, depth, seg, caps=True):
    return lambda bm: bmesh.ops.create_cone(bm, cap_ends=caps, cap_tris=False, segments=seg,
                                            radius1=r1, radius2=r2, depth=depth)
def ball(bm):
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1)
def cube(bm):
    bmesh.ops.create_cube(bm, size=1)
def open_cube(bm):
    # A box without its hidden bottom face.
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -.5], context='FACES')
def wobble(seed, amount):
    # Deterministic per-vertex offsets, no random module.
    def f(i, co):
        h = lambda k: math.sin((i + 1) * (12.9898 + k) + seed * 78.233) * 43758.5453 % 1 - .5
        return Vector((h(1), h(2), h(3) * .6)) * amount
    return f

props = {}

# Round crown tree in the pass's pink and purple tiers (tree() palette 0).
p = Prop().add(cyl(.2, .12, 4.4, 6, False), 0x422039, at(z=2.1, rx=.05))
for x, y, z, r, c in ((.05, .1, 3.7, 1.75, 0x562040), (-.75, -.35, 4.6, 1.45, 0xa43e53),
                      (.8, -.25, 4.9, 1.35, 0xa43e53), (0, .35, 5.8, 1.3, 0xe47569)):
    p.add(ball, c, at(x, y, z, r, r * .95, r * .9, rz=x + z))
props['round'] = p

# Pine for Dennenvallei, four stacked cones like tree()'s tall variant.
p = Prop().add(cyl(.26, .2, 2.2, 6, False), 0x382037, at(z=.9))
for j, c in enumerate((0x23182e, 0x32203f, 0x4c2854, 0x72365b)):
    r = 1.9 - j * .38
    p.add(cyl(r, 0, 3.6 - j * .3, 7), c, at(z=2.9 + j * 1.45, rz=j * .9))
props['pine'] = p

# Slim cypress for the cliff tops, two stretched crowns.
p = Prop().add(cyl(.17, .12, 1.6, 6, False), 0x382037, at(z=.6))
p.add(ball, 0x3c1b42, at(z=3.1, sx=.95, sy=.95, sz=2.6))
p.add(ball, 0x742956, at(.1, -.05, 5.2, .62, .62, 1.6, rz=.7))
props['cypress'] = p

# Promenade lamp: plinth, hexagonal pole, lantern and cap.
p = Prop().add(open_cube, 0x2a1b37, at(z=0, sx=.34, sy=.34, sz=.5))
p.add(cyl(.07, .055, 3, 6, False), 0x2a1b37, at(z=1.75))
p.add(cube, 0xfff0c4, at(z=3.42, sx=.3, sy=.3, sz=.36), 2.2)
p.add(cyl(.3, 0, .26, 4), 0x281935, at(z=3.73, rz=math.pi / 4))
props['lamp'] = p

# Kerb bollard with a glowing band.
p = Prop().add(cyl(.11, .09, .78, 6, False), 0x392340, at(z=.39))
p.add(cyl(.105, .105, .12, 6, False), 0xffbd66, at(z=.62), 2)
p.add(cyl(.1, .02, .14, 6, False), 0x392340, at(z=.85))
props['bollard'] = p

# Weathered boulder, tinted per instance in the game.
p = Prop().add(ball, 0x6a4056, at(z=.35, sx=1, sy=1.2, sz=.75), jitter=wobble(3, .35))
props['rock'] = p

# Wind turbine for the ridges of Sun Pass and Lighthouse Bay: tapered mast,
# nacelle and a red night light. The rotor is its own prop, built in the same
# frame, so scenery.js can spin it around `hub` (it faces -Y, the oncoming car).
hub = (0, -1.25, 24.6)
p = Prop().add(cyl(.85, .4, 24, 8, False), 0xe6cfd6, at(z=12))
p.add(cube, 0xe6cfd6, at(0, .6, 24.6, 1.3, 3.2, 1.3))
p.add(cube, 0xff2d4a, at(0, 1.7, 25.35, .3, .3, .2), 2.5)
props['mill'] = p
p = Prop(hub=three(*hub)).add(cyl(.55, .08, 1.3, 8), 0xf0dde2, at(*hub, rx=math.pi / 2))
for j in range(3):
    a = j * 2 * math.pi / 3
    p.add(cyl(.5, .1, 11, 4), 0xe6cfd6, Matrix.Translation(Vector(hub) + Vector((math.sin(a), 0, math.cos(a))) * 5.9)
          @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Diagonal((1, .3, 1, 1)))
props['rotor'] = p

# Lattice pylon for Pine Valley's power line: four tapered legs, braced faces,
# two cross arms with insulators. scenery.js strings wires between the `tips`.
steel = 0x3a2a4a
half = lambda z: 2.3 - z * .068
corners = ((1, 1), (1, -1), (-1, -1), (-1, 1))
pt = lambda c, z: (c[0] * half(z), c[1] * half(z), z)
p = Prop(tips=[three(x, 0, z) for x, z in ((-5.6, 16.6), (5.6, 16.6), (-4, 21.1), (4, 21.1), (0, 27))])
levels = (0, 9, 17, 24)
for i, a in enumerate(corners):
    b = corners[(i + 1) % 4]
    p.add(cube, steel, beam(pt(a, 0), pt(a, 24), .24))
    p.add(cube, steel, beam(pt(a, 24), (0, 0, 27), .12))
    for j in range(1, len(levels)):
        p.add(cube, steel, beam(pt(a, levels[j]), pt(b, levels[j]), .12))
        lo, hi = (a, b) if j % 2 else (b, a)
        p.add(cube, steel, beam(pt(lo, levels[j - 1]), pt(hi, levels[j]), .1))
for x, z in ((6, 17.8), (4.4, 22.3)):
    p.add(cube, steel, beam((-x, 0, z), (x, 0, z), .32))
    for s in (-1, 1):
        p.add(cube, steel, beam((s * x, 0, z), (s * half(z + 2.4), 0, z + 2.4), .1))
        p.add(cyl(.15, .15, 1.1, 6, False), 0xd8b8c4, at(s * (x - .4), 0, z - .65))
props['pylon'] = p

# One metre of cable along X: scenery.js stretches it from point to point.
props['wire'] = Prop().add(cube, 0x2a1b37, at(sx=1, sy=.1, sz=.1))

# Roadside diner on a deck over the sea drop. The origin is the deck's front
# edge at the shoulder, X runs away from the road. Pillars reach down into the
# water, a railing runs round the sea sides and parasols stand on the terrace.
dark = 0x2a1b37
p = Prop().add(cube, 0x5a3448, at(7.5, 0, -.25, 15, 16, .5))
for x in (1.5, 7.5, 13.5):
    for y in (-7, 7):
        p.add(cube, dark, at(x, y, -15.5, .6, .6, 30))
for a, b, n in (((15, -8), (15, 8), 7), ((.3, -8), (15, -8), 6), ((.3, 8), (15, 8), 6)):
    p.add(cube, 0xcf8691, beam((*a, 1), (*b, 1), .09))
    for i in range(n + 1):
        x, y = (Vector(a).lerp(Vector(b), i / n))
        p.add(cube, dark, at(x, y, .5, .08, .08, 1))
# The diner: plinth, walls, a lit window band towards the road and the oncoming
# car, a door, an awning, the roof with a pink neon edge and a roof unit.
p.add(cube, 0x3a2540, at(11.25, 0, .3, 6.5, 13, .6))
p.add(cube, 0xd9b9c9, at(11.25, 0, 2.3, 6.1, 12.6, 3.4))
p.add(cube, 0xffc98f, at(8.15, -1.2, 2.3, .1, 8.8, 1.6), 1.9)
p.add(cube, 0xffc98f, at(11.25, -6.35, 2.3, 4.6, .1, 1.6), 1.9)
for y in (-3.4, -1.2, 1):
    p.add(cube, dark, at(8.1, y, 2.3, .1, .14, 1.7))
p.add(cube, dark, at(8.15, 4.6, 1.7, .12, 1.2, 2.2))
p.add(cube, 0x36616b, at(8.15, 0, 1.05, .12, 12.6, .3))
p.add(cube, 0x36616b, at(7.5, -1.2, 3.6, 1.4, 9.2, .1))
p.add(cube, dark, at(11.25, 0, 4.2, 7.1, 13.6, .4))
p.add(cube, 0xff5d9e, at(7.68, 0, 4.42, .1, 13.6, .12), 2.2)
p.add(cube, 0xff5d9e, at(11.25, -6.82, 4.42, 7.1, .1, .12), 2.2)
p.add(cube, 0x9b7b8e, at(12.5, 2.5, 4.9, 1.6, 2.2, 1))
# Terrace tables with parasols, alternating the pass's coral and teal.
for j, y in enumerate((-3.5, 1, 5.5)):
    p.add(cyl(.06, .06, .75, 6, False), dark, at(3.4, y, .38))
    p.add(cyl(.55, .55, .08, 8), 0xd9b9c9, at(3.4, y, .79))
    p.add(cyl(.04, .04, 1.7, 6, False), dark, at(3.4, y, 1.65))
    p.add(cyl(1.5, 0, .55, 8), (0xe47569, 0x4fc9c4)[j % 2], at(3.4, y, 2.6))
props['diner'] = p

# Lights drawn unlit by scenery.js (its `lit` material) so they shine at night.
# They use the window colours exactly, which `lit` brightens further at night.
window_a, window_b = 0xffab79, 0xfa886b

# Low lamp for the sea side of the road: plinth, pole and cap; the globe is a
# light of its own.
p = Prop().add(open_cube, dark, at(sx=.3, sy=.3, sz=.4))
p.add(cyl(.05, .04, 2.3, 6, False), dark, at(z=1.3))
p.add(cyl(.22, 0, .2, 6), 0x281935, at(z=2.98))
props['lantern'] = p
props['globe'] = Prop().add(ball, window_a, at(z=2.62, sx=.25, sy=.25, sz=.25))

# Whitewashed village on an island across the bay: a rocky island, houses of
# varied size facing the road (-X), a church with a dome and a few cypresses.
# Its lit windows are the `windows` light.
h = lambda i, k: math.sin(i * 12.9898 + k * 78.233) * 43758.5453 % 1
p = Prop().add(cyl(34, 22, 7, 10), 0x563044, at(z=1.5, rz=.3))
p.add(cyl(12, 7, 3, 8), 0x5a3448, at(6, 2, 6.5))
lights = Prop()
houses = ((-17, -10), (-16, -3.5), (-18, 3), (-15, 9.5), (-12, -15), (-11, 15), (-10, -8), (-9.5, 6),
          (-6, -13), (-5, 12), (1, -14), (2, 13), (3, 6.5), (4, -4))
for i, (x, y) in enumerate(houses):
    w, l, ht = 3.5 + h(i, 1) * 2, 4 + h(i, 2) * 3, 3 + h(i, 3) * 3
    z = 8 if (x - 6) ** 2 + (y - 2) ** 2 < 49 else 5
    p.add(cube, (0xf2e4e8, 0xe8d2d6, 0xf0d9c4, 0xd9b9c9)[i % 4], at(x, y, z + ht / 2, w, l, ht))
    p.add(cube, 0x9b6a78, at(x, y, z + ht + .1, w + .3, l + .3, .2))
    for n in range(1 + i % 2):
        if h(i, 4 + n) < .75:
            lights.add(cube, (window_a, window_b)[(i + n) % 2],
                       at(x - w / 2 - .04, y + (n - i % 2 / 2) * 1.6, z + ht * .5, .06, .7, .9))
p.add(cube, 0xf2e4e8, at(-3, 0, 11, 3, 3, 12))
p.add(ball, 0xf2e4e8, at(-3, 0, 17.6, 1.7, 1.7, 1.7))
lights.add(cube, window_a, at(-4.54, 0, 14, .06, .8, 1.4))
for x, y in ((-8, -1), (-20, -7), (-13, 1), (5, 10)):
    p.add(ball, 0x3c1b42, at(x, y, 7.5, .9, .9, 2.6))
props['village'] = p
props['windows'] = lights

# Sailing boat out on the bay: hull, cabin, mast, main and jib (single faces,
# the material is double sided); its masthead light is the `mastlight` light.
def face(*pts):
    return lambda bm: bm.faces.new([bm.verts.new(v) for v in pts])
p = Prop().add(cyl(.9, .15, 7, 4), 0xe6d6dc, Matrix.Translation((0, 0, .3)) @ Matrix.Rotation(-math.pi / 2, 4, 'X')
               @ Matrix.Diagonal((1, .5, 1, 1)) @ Matrix.Rotation(math.pi / 4, 4, 'Z'))
p.add(cube, 0xe6d6dc, at(0, -.8, 1, 1.1, 2.2, .6))
p.add(cyl(.07, .05, 10, 6, False), dark, at(0, .6, 5.7))
p.add(face((0, .7, 1.4), (0, .7, 10.4), (0, -2.8, 1.5)), 0xfff1ea)
p.add(face((0, .8, 9.4), (0, 3.4, 1.2), (0, .8, 1.3)), 0xffd7cf)
props['boat'] = p
props['mastlight'] = Prop().add(cube, window_a, at(0, .6, 10.75, .2, .2, .2))

# Life that scenery.js moves in the vertex shader (noses point +Y, wings along X).
# A gull with dark wing tips, 1.9 m across before scaling, flaps its wings
# by their distance from the body.
white = 0xf6ecef
p = Prop().add(cube, white, at(0, 0, 0, .18, .8, .16))
p.add(cube, white, at(0, .42, .05, .12, .18, .12))
for s in (-1, 1):
    p.add(face((s * .09, .16, 0), (s * .5, .12, .06), (s * .5, -.12, .06), (s * .09, -.18, 0)), white)
    p.add(face((s * .5, .12, .06), (s * .95, -.22, 0), (s * .5, -.12, .06)), 0x4a3a4e)
props['gull'] = p

# Paraglider: an arched wing of seven cells in two colours and four lines down
# to the pilot at the origin.
p = Prop().add(cube, dark, at(0, 0, .3, .45, .5, .9))
arc = [Vector((4.8 * math.cos(a), 0, 6 + 1.9 * math.sin(a))) for a in (math.pi * (.14 + .72 * i / 7) for i in range(8))]
for i in range(7):
    p.add(cube, (0xff5d9e, 0xffe6c1)[i % 2], beam(arc[i], arc[i + 1], 2.6, .22))
for i in (0, 2, 5, 7):
    p.add(cube, dark, beam((0, 0, .7), arc[i], .04))
props['glider'] = p

# Hot-air balloon: a basket at the origin on four ropes, an envelope of eight
# bands and its burner (`burner`, a light) in the mouth.
p = Prop().add(open_cube, 0x6b4a3a, at(0, 0, .5, 1.3, 1.3, 1))
bands = ((3.4, 1), (4.8, 2.6), (7.2, 4.8), (10.2, 6.4), (13.2, 7), (15.8, 6.5), (17.9, 5), (19.4, 2.8), (20, 0))
for i in range(len(bands) - 1):
    (z0, r0), (z1, r1) = bands[i], bands[i + 1]
    p.add(cyl(r0, r1, z1 - z0, 12, False), (0xe47569, 0xffe6c1)[i % 2], at(z=(z0 + z1) / 2))
for x, y in ((1, 1), (1, -1), (-1, -1), (-1, 1)):
    p.add(cube, dark, beam((x * .6, y * .6, 1), (x * .7, y * .7, 3.4), .05))
props['balloon'] = p
props['burner'] = Prop().add(cube, window_a, at(0, 0, 2.3, .4, .4, .5))

# Lighthouse beam: two cones from the lamp that fade to black, drawn additive
# by scenery.js (black adds nothing) and turned about the lamp.
p = Prop()
for d in (-1, 1):
    for i, c in enumerate((0xd9b48c, 0x7a5c42, 0x3c2e22, 0x14100c)):
        p.add(cyl(.4 + i * .8, 1.2 + i * .8, 10, 8, False), c, Matrix.Rotation(d * math.pi / 2, 4, 'Y') @ at(z=5 + i * 10))
props['beam'] = p

# A falling leaf, tinted per instance.
props['leaf'] = Prop().add(face((0, -.28, 0), (.17, 0, .03), (0, .28, 0), (-.17, 0, .03)), 0xe47569)

def num(v):
    s = f'{v:.3f}'.rstrip('0').rstrip('.')
    if s in ('-0', ''):
        s = '0'
    return s.replace('0.', '.', 1) if s.startswith(('0.', '-0.')) else s

lines = ['// Generated by tools/props.blender.py, do not edit. Low-poly roadside props:',
         '// non-indexed triangles, Y up, metres, linear RGB per vertex.',
         "'use strict';", 'const props={']
for name, prop in props.items():
    pos, col = prop.arrays()
    extra = ''.join(f'{k}:[{",".join(map(num, sum(v, []) if isinstance(v[0], list) else v))}],'
                    for k, v in prop.anchors.items())
    lines.append(f' {name}:{{tris:{len(prop.tris)},{extra}position:[{",".join(map(num, pos))}],')
    lines.append(f'  color:[{",".join(map(num, col))}]}},')
lines.append('};')
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with open(os.path.join(root, 'props.js'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('\n'.join(lines) + '\n')
print('props:', ', '.join(f'{n} {p.tris.__len__()} tris' for n, p in props.items()))
