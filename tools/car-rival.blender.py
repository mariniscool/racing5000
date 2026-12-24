# The opponents' cars: each of the player's (car-coupe.js and the others) with a tenth
# of its triangles, as one mesh for the body and one for a wheel, so five of them take
# two draw calls.
# blender -b --factory-startup --python tools/car-rival.blender.py
# Run it again after one of them has changed.
import base64
import re
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parent.parent
# Triangles to keep of each part. The number of a part, its place in this list, goes
# with every vertex: rivals.js gives each its own shine. The clear lens covers and
# the brakes are left out, and so is all that can't be seen from outside: the windows
# are dark, so there is no cabin behind them.
PARTS = {'paint': 2000, 'glass': 230, 'gloss': 680, 'matte': 340, 'metal': 110, 'lamp': 90, 'stop': 104,
         'tyre': 190, 'rim': 120, 'spokes': 130}
CASTS = 'paint', 'glass', 'tyre'  # Enough for a whole shadow, so they come first.
WHEEL = ['tyre', 'rim', 'spokes']


def read(name):
    """Each part as positions in metres, normals, colours and triangles."""
    parts = {}
    for line in (ROOT / f'car-{name}.js').read_text().splitlines():
        if 'vertices:' not in line:
            continue
        p, n, c, f = [np.frombuffer(base64.b64decode(b), dtype=d).reshape(-1, 3)
                      for b, d in zip(re.findall("'([^']*)'", line), ['<i2', '<i2', 'u1', '<u2'])]
        parts[line.strip().split(':')[0]] = p / 1e4, n / 32767, c.astype(float), f.astype(int)
    return parts


def tree(p, f):
    return BVHTree.FromPolygons([V(v) for v in p], f.tolist())


def outside(p, n, f, whole):
    """The triangles from which some direction, not far below level, is free."""
    i = np.arange(220) + .5
    y, a = 1 - 2 * i / 220, i * 2.399963
    ways = np.c_[np.sqrt(1 - y * y) * np.cos(a), y, np.sqrt(1 - y * y) * np.sin(a)]
    ways = ways[ways[:, 1] > -.3]
    keep = []
    for t in f:
        facing = n[t].sum(0)
        start = V(p[t].mean(0) + facing / np.linalg.norm(facing) * .003)
        keep.append(any(whole.ray_cast(start, V(w))[0] is None for w in ways[ways @ facing > .15]))
    return f[np.array(keep)]


def decimate(p, f, count, fill):
    """The vertices that belong together joined, then edges collapsed down to count
    triangles. What that leaves of a thin seam in the paint, a small hole, is filled."""
    q, back = np.unique(np.round(p, 4), axis=0, return_inverse=True)
    f = back.reshape(-1)[f]
    f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 2] != f[:, 0])]
    mesh = bpy.data.meshes.new('part')
    mesh.from_pydata(q.tolist(), [], f.tolist())
    mesh.validate()
    thing = bpy.data.objects.new('part', mesh)
    bpy.context.collection.objects.link(thing)
    fewer = thing.modifiers.new('fewer', 'DECIMATE')
    fewer.ratio = min(1, count / len(mesh.polygons))
    fewer.use_collapse_triangulate = True
    result, closed = bpy.data.meshes.new_from_object(thing.evaluated_get(bpy.context.evaluated_depsgraph_get())), bmesh.new()
    closed.from_mesh(result)
    if fill:
        bmesh.ops.holes_fill(closed, edges=closed.edges, sides=6)
    closed.to_mesh(result)
    result.calc_loop_triangles()
    return (np.array([v.co for v in result.vertices]),
            np.array([t.vertices for t in result.loop_triangles]))


def dress(p, f, part):
    """Normals and colours of the original, read just inside each corner so that both
    sides of a crease keep their own."""
    p0, n0, c0, f0, _ = part
    old, rows = tree(p0, f0), []
    for t in f:
        middle = p[t].mean(0)
        face = np.cross(p[t[1]] - p[t[0]], p[t[2]] - p[t[0]])
        size = np.linalg.norm(face)
        if size < 1e-9:
            continue
        face /= size
        for v in p[t]:
            spot = V(v * .86 + middle * .14)
            # The nearest original triangle that looks the same way.
            near = [(d, i, at) for at, _, i, d in old.find_nearest_range(spot, .06)
                    if n0[f0[i]].sum(0) @ face > .9]
            if not near:
                rows.append((v, face, c0[f0[old.find_nearest(spot)[2]]].mean(0)))
                continue
            _, i, at = min(near, key=lambda hit: hit[0])
            a, b, c = p0[f0[i]]
            m = np.array([a - c, b - c]).T
            u, w = np.linalg.lstsq(m, np.array(at) - c, rcond=None)[0]
            share = np.clip([u, w, 1 - u - w], 0, 1)
            n = share @ n0[f0[i]]
            rows.append((v, n / np.linalg.norm(n), share @ c0[f0[i]] / share.sum()))
    # Corners at one place that look nearly the same way share a normal and a colour.
    places = {}
    for i, (v, *_) in enumerate(rows):
        places.setdefault(tuple(v), []).append(i)
    for corners in places.values():
        while corners:
            first = rows[corners[0]][1]
            alike = [i for i in corners if rows[i][1] @ first > .82]
            n = sum(rows[i][1] for i in alike)
            c = sum(rows[i][2] for i in alike) / len(alike)
            for i in alike:
                rows[i] = rows[i][0], n / np.linalg.norm(n), c
            corners = [i for i in corners if i not in alike]
    return rows


def pack(names, parts):
    lut, index, casts = {}, [], 0
    for name in names:
        p, f = decimate(parts[name][0], parts[name][4], PARTS[name], name == 'paint')
        rows = dress(p, f, parts[name])
        print(name, len(f), 'triangles')
        for v, n, c in rows:
            key = (*np.round(v * 1e4).astype(int), *np.round(n * 127).astype(int), *np.round(c).astype(int),
                   list(PARTS).index(name))
            index.append(lut.setdefault(key, len(lut)))
        casts = len(index) if name in CASTS else casts
    a = np.array(list(lut))
    fields = {'position': a[:, :3].astype('<i2'), 'normal': a[:, 3:6].astype('i1'),
              'color': a[:, 6:9].astype('u1'), 'part': a[:, 9].astype('u1'), 'index': np.array(index, '<u2')}
    print(names[0], len(a), 'vertices', len(index) // 3, 'triangles')
    return '{' + ','.join(f"{k}:'{base64.b64encode(v.tobytes()).decode()}'" for k, v in fields.items()) + f',casts:{casts}' + '}'


def car(name):
    parts = read(name)
    body = [k for k in PARTS if k not in WHEEL]
    offsets = np.cumsum([0] + [len(parts[k][0]) for k in body])
    whole = tree(np.vstack([parts[k][0] for k in body]), np.vstack([parts[k][3] + o for k, o in zip(body, offsets)]))
    for k, (p, n, c, f) in parts.items():
        parts[k] = p, n, c, f, outside(p, n, f, whole) if k in body and k not in ('stop', 'lamp') else f
    if name == 'coupe':
        # The ring round the fuel cap is too thin for so few triangles: it falls into flecks.
        p, *_, f = parts['matte']
        ring = np.all(abs(p[f] - [1.02, .725, .825]) < [.02, .075, .075], axis=(1, 2))
        parts['matte'] = *parts['matte'][:4], f[~ring]
    return f" {name}:{{body:{pack(body, parts)},\n  wheel:{pack(WHEEL, parts)}}},"


# car-police.blender.py borrows the functions above.
if __name__ == '__main__':
    lines = ['// Generated by tools/car-rival.blender.py, do not edit. Base64, little-endian:',
             '// position i16 (0.1 mm), normal i8 / 127, color u8 sRGB, the number of its part u8, index u16.',
             '// The first `casts` of the index throw the shadow.',
             "'use strict';", 'const rivalCar={', f' parts:{list(PARTS)},',
             *[car(name) for name in ('coupe', 'hatch', 'cabrio', 'rally', 'hyper')], '};', '']
    (ROOT / 'car-rival.js').write_text('\n'.join(lines))
    print((ROOT / 'car-rival.js').stat().st_size, 'bytes')
