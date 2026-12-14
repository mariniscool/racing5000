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
    def __init__(self):
        self.tris = []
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
def pane(bm):
    # A single quad facing +X, for windows.
    v = [bm.verts.new(p) for p in ((0, -.5, -.5), (0, .5, -.5), (0, .5, .5), (0, -.5, .5))]
    bm.faces.new(v)
def band(bm):
    # The four sides of a box, for window bands wrapped round a block.
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if abs(f.normal.z) > .5], context='FACES')
def gable(bm):
    # Triangular prism along Y: two roof slopes and two gable ends.
    v = [bm.verts.new(p) for p in ((-.5, -.5, 0), (.5, -.5, 0), (0, -.5, 1), (-.5, .5, 0), (.5, .5, 0), (0, .5, 1))]
    for f in ((0, 1, 2), (5, 4, 3), (1, 4, 5, 2), (3, 0, 2, 5)):
        bm.faces.new([v[i] for i in f])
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

# Quay house: terracotta walls reaching 8 m below ground for hillside rows,
# pitched roof, chimney and lit windows.
p = Prop().add(open_cube, 0xb36a60, at(z=-2.125, sx=6, sy=8, sz=11.75))
p.add(gable, 0x833649, at(z=3.75, sx=7, sy=8.8, sz=2.8))
p.add(open_cube, 0x5b2d45, at(1.5, 2.2, 5.2, .7, .7, 1.8))
for side in (-1, 1):
    for y in (-2.4, 0, 2.4):
        for z in (.9, 2.6):
            p.add(pane, 0xffab79, at(side * 3.02, y, z, 1, .9, 1.05), 1.6)
props['house'] = p

# City block for the skyline behind Lichtstad, sunk 12 m: window bands, roof box.
p = Prop().add(open_cube, 0x392c59, at(z=3, sx=10, sy=10, sz=30))
for z in (3, 6, 9, 12, 15):
    p.add(band, 0xffab79 if z % 2 else 0xa194d5, at(z=z, sx=10.08, sy=10.08, sz=.55), 1.5)
p.add(cube, 0x21182e, at(z=18.1, sx=10.6, sy=10.6, sz=.4))
p.add(open_cube, 0x4a304c, at(1.5, -1, 18.3, 3, 3.5, 1.6))
props['block'] = p

# Weathered boulder, tinted per instance in the game.
p = Prop().add(ball, 0x6a4056, at(z=.35, sx=1, sy=1.2, sz=.75), jitter=wobble(3, .35))
props['rock'] = p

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
    lines.append(f' {name}:{{tris:{len(prop.tris)},position:[{",".join(map(num, pos))}],')
    lines.append(f'  color:[{",".join(map(num, col))}]}},')
lines.append('};')
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with open(os.path.join(root, 'props.js'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('\n'.join(lines) + '\n')
print('props:', ', '.join(f'{n} {p.tris.__len__()} tris' for n, p in props.items()))
