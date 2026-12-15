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
        # Anchors: named three.js points (x, y, z) that game.js needs, written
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

def beam(a, b, w):
    # A unit cube stretched from point a to point b, w thick.
    a, b = Vector(a), Vector(b)
    turn = (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4()
    return Matrix.Translation((a + b) / 2) @ turn @ Matrix.Diagonal((w, w, (b - a).length, 1))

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
# frame, so game.js can spin it around `hub` (it faces -Y, the oncoming car).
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

# Billboard on the sea side: posts long enough to reach down the drop, a
# frame, a catwalk and three lamps. game.js lays the poster over `face`
# (centre, then width and height), facing -Y like the frame.
p = Prop(face=three(0, -.08, 4.75) + [9, 3])
for x in (-2.9, 2.9):
    p.add(cyl(.16, .16, 14, 6, False), 0x2a1b37, at(x, .4, -1))
p.add(cube, 0x2a1b37, at(0, .15, 4.75, 9.5, .24, 3.5))
p.add(cube, 0x3a2540, at(0, -.5, 2.95, 9.3, 1, .1))
for x in (-3, 0, 3):
    p.add(cube, 0x2a1b37, at(x, -.45, 6.65, .08, 1.1, .08))
    p.add(cube, 0xfff0c4, at(x, -1, 6.6, .5, .3, .16), 2.2)
props['billboard'] = p

# Lattice pylon for Pine Valley's power line: four tapered legs, braced faces,
# two cross arms with insulators. game.js strings wires between the `tips`.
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

# One metre of cable along X: game.js stretches it from point to point.
props['wire'] = Prop().add(cube, 0x2a1b37, at(sx=1, sy=.1, sz=.1))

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
