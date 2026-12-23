# What the scripts that model the cars share (car-*.blender.py): patches and tubes,
# solids cut out of smooth fields, baked occlusion and the file the game reads.
import bpy, bmesh, sys, base64, re
from math import sin, cos, pi, sqrt, exp, radians, atan, tan, acos
from pathlib import Path
from mathutils import Vector as V
from mathutils.geometry import tessellate_polygon
from mathutils.bvhtree import BVHTree
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
BODY = 'paint gloss matte metal glass lens lamp stop'.split()
WHEEL = 'tyre rim spokes brake'.split()
parts = {k: [] for k in BODY + WHEEL}
AXLES = []  # (side, z, wheel centre), filled by each car.
X,Y,Z = V((1,0,0)), V((0,1,0)), V((0,0,1))
WHITE, BLACK, RUBBER, SILVER = 0xffffff, 0x202235, 0x20212a, 0xc3c6d0

def mix(a,b,t):
    return a+(b-a)*t

def seq(a,b,n):
    return [mix(a,b,i/n) for i in range(n+1)]

def smooth(t):
    t = min(1,max(0,t))
    return t*t*(3-2*t)

def curve(*knots):
    # Cubic Hermite stations (distance, value, derivative).
    def value(s):
        for (a,x,m),(b,y,n) in zip(knots,knots[1:]):
            if s<=b: break
        t = (s-a)/(b-a)
        return mix(x,y,t*t*(3-2*t)) + (b-a)*t*(1-t)*(m*(1-t)-n*t)
    return value

# Design coordinates throughout are the game's x, height, distance aft in metres.
# A patch runs across its rows, then along them. Use a fresh patch for a crease.
def patch(part, rows, out, colour=WHITE, *, normals=None, cycle=False, mirror=True):
    rows = [[V(p) for p in row] for row in rows]
    h,w = len(rows),len(rows[0])
    def normal(j,i):
        if normals: return V(normals[j][i]).normalized()
        r = rows[j]
        a = r[(i+1)%w if cycle else min(w-1,i+1)]-r[i-1 if i or cycle else 0]
        b = rows[min(j+1,h-1)][i]-rows[max(j-1,0)][i]
        n = a.cross(b)
        if mirror and abs(r[i].x)<1e-6 and abs(n.y)+abs(n.z)>1e-8: n.x=0
        if not n.length and cycle:
            other = rows[1 if not j else -2]
            n = (other[(i+1)%w]-other[i-1]).cross(b)
        return n.normalized()
    ns = [[normal(j,i) for i in range(w)] for j in range(h)]
    for j in (0,h-1):
        for i,n in enumerate(ns[j]):
            if not n.length: ns[j][i]=ns[1 if not j else -2][i] if ns[1 if not j else -2][i].length else ns[j][max(0,i-1)]
    for row in ns:
        if not row[-1].length: row[-1]=row[-2]
    if isinstance(out,int): sign = out
    else:
        n = ns[(h-1)//2][(w-1)//2]
        sign = 1 if n.dot(out)>0 else -1
    for side in ([1,-1] if mirror else [1]):
        def vert(j,i):
            p,n = rows[j][i],ns[j][i]
            c = colour(j,i) if callable(colour) else colour
            return ((side*p.x,p.y,p.z),(side*n.x*sign,n.y*sign,n.z*sign),c)
        grid = [[vert(j,i) for i in range(w)] for j in range(h)]
        for a,b in zip(grid,grid[1:]):
            for i in range(w if cycle else w-1):
                k = (i+1)%w
                for tri in [(a[i],a[k],b[k]),(a[i],b[k],b[i])]:
                    if len(set(p[0] for p in tri))<3: continue
                    parts[part].append(tri if sign*side>0 else tri[::-1])

def surface_normals(rows):
    def tangent(r,i):
        # Weight by chord length so tiny bevel stations do not change the
        # highlight on a neighbouring large panel.
        if not i: return (r[1]-r[0]).normalized()
        if i==len(r)-1: return (r[i]-r[i-1]).normalized()
        a,b = r[i]-r[i-1],r[i+1]-r[i]
        return a.normalized()*b.length + b.normalized()*a.length
    cols = list(zip(*rows))
    result = []
    for j,r in enumerate(rows):
        line = []
        for i,p in enumerate(r):
            n = tangent(r,i).cross(tangent(cols[i],j)).normalized()
            if abs(p.x)<1e-6: n.x=0
            line.append(n.normalized() if n.length else line[-1])
        result.append(line)
    return result

def block(part,p,d,c,*,mirror=True,axes=(X,Y,Z)):
    p = V(p)
    a,b,e = (v*l*.5 for v,l in zip(axes,d))
    for u,v,w in [(a,b,e),(b,e,a),(e,a,b)]:
        for i in [-1,1]:
            patch(part,[[p+u*j+v*k+w*i for j in [-1,1]] for k in [-1,1]],w*i,c,mirror=mirror)

def tube(part,points,r,c,n=8,mirror=True):
    rows = []
    pts = list(map(V,points))
    for j,p in enumerate(pts):
        d = (pts[min(j+1,len(pts)-1)]-pts[max(j-1,0)]).normalized()
        a = d.orthogonal().normalized() if not rows else d.cross(b).normalized()
        b = a.cross(d)
        rows.append([p+(a*cos(t)+b*sin(t))*r for t in seq(0,2*pi,n)[:-1]])
    patch(part,rows,-1,c,mirror=mirror,cycle=True)
    if (pts[0]-pts[-1]).length<.0001: return
    for side in [0,-1]:
        patch(part,[rows[side],[pts[side]]*n],1 if not side else -1,c,mirror=mirror,cycle=True)

def spin(part,profile,colour,n=40):
    rows = [[(x,r*cos(a),r*sin(a)) for a in seq(0,2*pi,n)[:-1]] for x,r in profile]
    patch(part,rows,1,colour,cycle=True,mirror=False)

def tree(data,names,include_wheels=False):
    points,faces = [],[]
    def mesh(name,d=1,centre=(0,0,0)):
        p,n,c,f = data[name]
        faces.extend((f.astype(int)+len(points)).tolist())
        points.extend((p*[d,1,1]/10000+centre).tolist())
    for name in names: mesh(name)
    if include_wheels:
        for d,z,centre in AXLES:
            for name in WHEEL: mesh(name,d,centre)
    return BVHTree.FromPolygons(points,faces,all_triangles=True)

def occlude(data):
    # Equal-area Fibonacci hemisphere. Weight by cosine and fade each hit to
    # zero at the local search radius. A turning wheel keeps its own AO.
    rays = []
    for i in range(80):
        z = (i+.5)/80
        a = i*pi*(3-sqrt(5))
        r = sqrt(1-z*z)
        rays.append(V((r*cos(a),r*sin(a),z)))
    for names in [BODY,WHEEL]:
        bvh = tree(data,[k for k in names if k not in ('glass','lens')],names==BODY)
        for k in names:
            if k in ('lamp','stop','lens','glass'): continue
            p,n,c,f = data[k]
            radius = .18 if names==WHEEL else .39
            for j,(point,normal) in enumerate(zip(p/10000,n/32767)):
                axis = V(normal).normalized()
                # Clear the 5 mm flush appliques. Otherwise vertices under
                # their centres drag false black streaks across the doors.
                origin = V(point)+axis*(.009 if k=='paint' else .00065)
                rot = Z.rotation_difference(axis)
                occ = 0
                for ray in rays:
                    dist = bvh.ray_cast(origin,rot@ray,radius)[3]
                    if dist is not None: occ += ray.z*(1-dist/radius)**2
                c[j] = np.rint(c[j]*(1-.82*occ/40))
            if k=='paint':
                # Filter the samples across small connected faces only. Hard
                # edges and panel gaps have their own vertex indices.
                a,b = f.reshape(-1),np.roll(f,1,axis=1).reshape(-1)
                weights = np.exp(-np.sum(((p[a]-p[b])/275.)**2,axis=1))
                total = np.bincount(a,weights,minlength=len(p))
                value = c[:,0].astype(float)
                for _ in range(3):
                    value = (value+np.bincount(a,value[b]*weights,minlength=len(p)))/(1+total)
                c[:] = np.rint(value[:,None])
            print('AO',k,flush=True)

def pack(name):
    lut,faces = {},[]
    for tri in parts[name]:
        face = []
        for p,n,c in tri:
            v = tuple(round(v*10000) for v in p)+tuple(round(v*32767) for v in n)+tuple(c>>k&255 for k in (16,8,0))
            face.append(lut.setdefault(v,len(lut)))
        faces.append(face)
    a = np.array(list(lut)).reshape(-1,9)
    return [a[:,:3].astype('<i2'),a[:,3:6].astype('<i2'),a[:,6:].astype('u1'),np.array(faces,dtype='<u2').reshape(-1,3)]

def save(name,fixed,data):
    lines = [f'// Generated by tools/car-{name}.blender.py, do not edit. Base64 little-endian triples:',
             '// position i16 (0.1 mm), normal i16 / 32767, color u8 sRGB, index u16 CCW. Y up, nose -Z.',
             "'use strict';",f'const {name}={{',' '+fixed]
    for group,names in [('body',BODY),('wheel',WHEEL)]:
        lines.append(' '+group+':{')
        for k in names:
            arrays = data[k]
            v,t = len(arrays[0]),len(arrays[-1])
            print(k,v,t)
            fields = ','.join(key+":'"+base64.b64encode(a.tobytes()).decode()+"'" for key,a in zip(
                ['position','normal','color','index'],arrays))
            lines.append(f'  {k}:{{vertices:{v},tris:{t},{fields}}},')
        lines.append(' },')
    lines.append('};')
    buf = ('\n'.join(lines)+'\n').encode()
    print('bytes',len(buf),flush=True)
    print('Total tris',sum(len(data[k][3])*(4 if k in WHEEL else 1) for k in parts))
    file = ROOT/f'car-{name}.js'
    assert len(buf)<=1200000 or '--draft' in args
    file.write_bytes(buf)
    return file

# Solids. A body is a field: a function of points (n,3) that is below zero inside and
# grows by about a metre per metre, so f+d is the same body d smaller. Its skin is one
# smooth surface with the field's own gradient for normals, however it is cut later.
# Only the right half (x >= 0) is made; emit() adds the other.

def spline(*knots):
    # Through (x, y) points with a smooth curvature; straight on beyond the ends.
    x,y = np.array(knots,float).T
    n,h,d = len(x),np.diff(x),np.diff(y)/np.diff(x)
    a = np.zeros((n,n)); b = np.zeros(n)
    a[0,:2] = 2,1; a[-1,-2:] = 1,2; b[0],b[-1] = 3*d[0],3*d[-1]
    for i in range(1,n-1):
        a[i,i-1:i+2] = h[i],2*(h[i]+h[i-1]),h[i-1]
        b[i] = 3*(d[i-1]*h[i]+d[i]*h[i-1])
    m = np.linalg.solve(a,b)
    def value(s):
        s = np.asarray(s,float); c = np.clip(s,x[0],x[-1])
        i = np.clip(np.searchsorted(x,c)-1,0,n-2); t = (c-x[i])/h[i]
        v = y[i]+(y[i+1]-y[i])*t*t*(3-2*t)+h[i]*t*(1-t)*(m[i]*(1-t)-m[i+1]*t)
        return v+np.where(s<x[0],m[0],m[-1])*(s-c)
    return value

def step(a,b,s):
    t = np.clip((np.asarray(s,float)-a)/(b-a),0,1)
    return t*t*t*(t*(6*t-15)+10)

def bell(s,at,wide):
    return np.exp(-((s-at)/wide)**2)

def both(a,b,r):
    # Inside both, the edge between them rounded over about r.
    return np.maximum(a,b)+np.maximum(r-abs(a-b),0)**3/(6*r*r)

def either(a,b,r):
    return -both(-a,-b,r)

def gradient(f,p):
    e = 1.5e-4
    g = np.stack([f(p+e*np.eye(3)[i])-f(p-e*np.eye(3)[i]) for i in range(3)],1)
    g[abs(p[:,0])<1e-5,0] = 0
    return g/np.linalg.norm(g,axis=1)[:,None]

TAGS = []
def tag(part,colour=WHITE,normal=None,name=''):
    # What a face is made of. Its number goes through every cut as a material.
    TAGS.append((part,colour,normal,name))
    return len(TAGS)-1

HIDDEN = tag('matte')   # Backs that nobody sees; never sent out.

def thing(points,faces,tags):
    mesh = bpy.data.meshes.new('solid')
    mesh.from_pydata([tuple(p) for p in points],[],[list(map(int,f)) for f in faces])
    while len(bpy.data.materials)<120: bpy.data.materials.new('tag')
    for m in bpy.data.materials[:120]: mesh.materials.append(m)
    mesh.polygons.foreach_set('material_index',np.broadcast_to(tags,len(faces)).astype('i4'))
    ob = bpy.data.objects.new('solid',mesh)
    bpy.context.collection.objects.link(ob)
    return ob

def combine(a,b,how):
    # a DIFFERENCE, UNION or INTERSECT b; a takes the result, b is used up.
    m = a.modifiers.new('cut','BOOLEAN')
    m.object,m.solver,m.operation,m.material_mode = b,'MANIFOLD',how,'INDEX'
    mesh = bpy.data.meshes.new_from_object(a.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    a.modifiers.clear()
    old,a.data = a.data,mesh
    bpy.data.meshes.remove(old); bpy.data.meshes.remove(b.data)
    assert len(mesh.polygons),'nothing left of a '+how.lower()
    return a

def fan(core,n):
    # Stations along one axis: straight rays over the core, and n that turn 45 degrees
    # at each end, where the next side takes over.
    t = [tan(pi/4*i/n) for i in range(1,n+1)]
    return [(core[0],-v) for v in t[::-1]]+[(c,0) for c in core]+[(core[-1],v) for v in t]

class Skin:
    # The surface of a field, found along rays from a box inside it: x from 0 to its
    # last station, y and z along theirs. More stations make more triangles there.
    def __init__(self,field,x,y,z,turn=(5,5,5),reach=1.6):
        self.field,self.cache = field,{}
        ax = [(c,0) for c in x]+[(x[-1],tan(pi/4*i/turn[0])) for i in range(1,turn[0]+1)]
        ay,az = fan(y,turn[1]),fan(z,turn[2])
        n = [len(a)-1 for a in (ax,ay,az)]
        lut,faces = {},[]
        def at(*k): return lut.setdefault(k,len(lut))
        for j in range(n[1]):
            for k in range(n[2]): faces.append([at(n[0],j,k),at(n[0],j+1,k),at(n[0],j+1,k+1),at(n[0],j,k+1)])
        for i in range(n[0]):
            for k in range(n[2]):
                faces.append([at(i,n[1],k),at(i,n[1],k+1),at(i+1,n[1],k+1),at(i+1,n[1],k)])
                faces.append([at(i,0,k),at(i+1,0,k),at(i+1,0,k+1),at(i,0,k+1)])
            for j in range(n[1]):
                faces.append([at(i,j,n[2]),at(i+1,j,n[2]),at(i+1,j+1,n[2]),at(i,j+1,n[2])])
                faces.append([at(i,j,0),at(i,j+1,0),at(i+1,j+1,0),at(i+1,j,0)])
        self.faces = faces
        self.cap = [at(0,0,k) for k in range(n[2])]+[at(0,j,n[2]) for j in range(n[1])]+\
                   [at(0,n[1],k) for k in range(n[2],0,-1)]+[at(0,j,0) for j in range(n[1],0,-1)]
        self.start = np.array([(ax[i][0],ay[j][0],az[k][0]) for i,j,k in lut],float)
        way = np.array([(ax[i][1],ay[j][1],az[k][1]) for i,j,k in lut],float)
        self.way = way/np.linalg.norm(way,axis=1)[:,None]
        self.reach = reach
        self.points()

    def points(self,d=0):
        if d not in self.cache:
            f = lambda s: self.field(self.start+self.way*s[:,None])+d
            n = len(self.start); near = getattr(self,'far',None)
            if near is not None:
                # Close to the skin itself, which is known.
                lo,hi = near-abs(d)*4-.004,near+abs(d)*4+.004
                known = (f(lo)<0)&(f(hi)>0)
            if near is None or not known.all():
                hi = np.full(n,self.reach); found = np.zeros(n,bool)
                assert np.all(f(np.zeros(n))<0),('the core sticks out',self.start[f(np.zeros(n))>=0][:3])
                for s in np.linspace(0,self.reach,140)[1:]:
                    now = ~found&(f(np.full(n,s))>0)
                    hi[now] = s; found |= now
                assert found.all(),('no surface along',self.start[~found][:3],self.way[~found][:3])
                lo = hi-self.reach/139
            for _ in range(20):
                m = (lo+hi)/2; out = f(m)>0
                hi = np.where(out,m,hi); lo = np.where(out,lo,m)
            if not d: self.far = hi
            p = self.start+self.way*hi[:,None]
            p[self.way[:,0]*hi+self.start[:,0]<1e-7,0] = 0
            self.cache[d] = p
        return self.cache[d]

    def solid(self,number,d=0):
        return thing(self.points(d),self.faces+[self.cap],number)

def rounded(corners,n=5):
    # A closed outline of (a, b, radius) corners.
    out = []
    for i,(a,b,r) in enumerate(corners):
        p = np.array([a,b],float)
        u = np.array(corners[i-1][:2],float)-p; w = np.array(corners[(i+1)%len(corners)][:2],float)-p
        lu,lw = np.linalg.norm(u),np.linalg.norm(w); u /= lu; w /= lw
        half = acos(max(-1,min(1,u@w)))/2
        cut = min(r/tan(half),.49*lu,.49*lw); r = cut*tan(half)
        if r<1e-4: out.append(tuple(p)); continue
        s,e,c = p+u*cut,p+w*cut,p+(u+w)/np.linalg.norm(u+w)*(r/sin(half))
        t0 = np.arctan2(*(s-c)[::-1]); dt = (np.arctan2(*(e-c)[::-1])-t0+pi)%(2*pi)-pi
        out.extend(tuple(c+r*np.array([cos(t0+dt*k/n),sin(t0+dt*k/n)])) for k in range(n+1))
    return out

def box(a0,b0,a1,b1,r=0,n=5):
    return rounded([(a0,b0,r),(a1,b0,r),(a1,b1,r),(a0,b1,r)],n)

def disc(a,b,r,n=28,s=1):
    return [(a+r*cos(2*pi*(i+.5)/n),b+s*r*sin(2*pi*(i+.5)/n)) for i in range(n)]

def stroke(line,w):
    # The outline of a line w wide, for shut lines.
    p = np.array(line,float); t = np.gradient(p,axis=0); t /= np.linalg.norm(t,axis=1)[:,None]
    n = np.c_[-t[:,1],t[:,0]]*w/2
    return [tuple(v) for v in np.r_[p+n,(p-n)[::-1]]]

def through(points,n=6):
    # A smooth line through points.
    p = np.array(points,float); s = np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
    t = np.interp(np.linspace(0,len(p)-1,n*(len(p)-1)+1),range(len(p)),s)
    return list(zip(*(spline(*zip(s,p[:,i]))(t) for i in (0,1))))

class Look:
    # A way to look at the car: outlines are drawn across it and pushed along it.
    def __init__(self,origin,right,up,ahead):
        self.o,self.r,self.u,self.a = (np.array(v,float) for v in (origin,right,up,ahead))
    def prism(self,outline,near,far,number):
        q = np.array(outline,float)
        # The cut ends have to face out, whichever way round it was drawn.
        area = np.sum(q[:,0]*np.roll(q[:,1],-1)-np.roll(q[:,0],-1)*q[:,1])
        if (area<0)!=(np.dot(np.cross(self.r,self.u),self.a)<0): q = q[::-1]
        n = len(q); flat = self.o+q[:,:1]*self.r+q[:,1:]*self.u
        p = np.r_[flat+self.a*near,flat+self.a*far]
        return thing(p,[list(range(n))[::-1],list(range(n,2*n))]+[[i,(i+1)%n,(i+1)%n+n,i+n] for i in range(n)],number)

SIDE = Look((0,0,0),(0,0,1),(0,1,0),(1,0,0))   # (z, y), pushed along x
TOP = Look((0,0,0),(1,0,0),(0,0,1),(0,1,0))    # (x, z), pushed along y
BACK = Look((0,0,0),(1,0,0),(0,1,0),(0,0,1))   # (x, y), pushed along z
def slanted(x,z,out):
    # From behind (z > 0) or in front, turned outward by the angle out: (x, y) at z.
    return Look((x,0,z),(1,0,0),(0,1,0),(sin(out),0,cos(out)*(1 if z>0 else -1)))

def outline(look,shape,near,far,number):
    # shape: one outline, or a list of them of which all but the first are holes.
    if not isinstance(shape[0][0],(tuple,list,np.ndarray)): return look.prism(shape,near,far,number)
    solid = look.prism(shape[0],near,far,number)
    for hole in shape[1:]: combine(solid,look.prism(hole,near-.01,far+.01,number),'DIFFERENCE')
    return solid

def pocket(main,skin,look,shape,span,depth,floor,wall):
    # Cut an outline into a solid as far as `depth` below a skin; the floor follows it.
    cutter = outline(look,shape,*span,wall)
    combine(cutter,skin.solid(floor,depth),'DIFFERENCE')
    return combine(main,cutter,'DIFFERENCE')

def slab(skin,look,shape,span,top,bottom,face,wall):
    # What stands in an outline between two depths below a skin, such as a lamp.
    s = outline(look,shape,*span,wall)
    combine(s,skin.solid(face,top),'INTERSECT')
    combine(s,skin.solid(HIDDEN,bottom),'DIFFERENCE')
    return s

def sheet(skin,look,shape,span,depth,number):
    # Only the skin inside an outline: glass and lamp covers.
    s = outline(look,shape,*span,0)
    return combine(s,skin.solid(number,depth),'INTERSECT')

def read(ob):
    mesh = ob.data; mesh.calc_loop_triangles()
    n = len(mesh.vertices); p = np.empty(3*n,'f8'); mesh.vertices.foreach_get('co',p); p = p.reshape(-1,3)
    t = np.empty(3*len(mesh.loop_triangles),'i4'); mesh.loop_triangles.foreach_get('vertices',t); t = t.reshape(-1,3)
    m = np.empty(len(t),'i4'); mesh.loop_triangles.foreach_get('material_index',m)
    p[abs(p[:,0])<3e-5,0] = 0
    return p,t,m

def tidy(p,t,m,most=.005):
    # Cuts leave crumbs where they cross the grid of a skin. Joins corners closer than
    # `most` that touch the same kinds of faces, so every line between two stays.
    kinds = [set() for _ in p]
    for tri,k in zip(t,m):
        for v in tri: kinds[v].add(k)
    edges = np.unique(np.sort(np.r_[t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]],axis=1),axis=0)
    size = np.linalg.norm(p[edges[:,0]]-p[edges[:,1]],axis=1)
    to = np.arange(len(p)); moved = np.zeros(len(p),bool)
    for i in np.argsort(size,kind='stable'):
        if size[i]>most: break
        a,b = edges[i]
        if moved[a] or moved[b] or kinds[a]!=kinds[b] or (p[a][0]==0)!=(p[b][0]==0): continue
        to[b] = a; moved[a] = moved[b] = True
    t = to[t]; keep = (t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,2]!=t[:,0])
    return p,t[keep],m[keep]

def facing(p,t):
    return np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]])

def emit(ob,only=None,crease=38,mirror=True,sort=None):
    # The triangles of a solid by what they are made of, both halves. Fields give
    # their own normals; other faces are smooth across edges below `crease` degrees.
    p,t,m = read(ob)
    for _ in range(3): p,t,m = tidy(p,t,m)
    q = np.rint(p*1e4)
    area = facing(q,t); size = np.linalg.norm(area,axis=1)
    keep = (size>.5)&~np.all(p[t][:,:,0]==0,axis=1)
    if only is not None: keep &= np.isin(m,only)
    t,m,area,size = t[keep],m[keep],area[keep],size[keep]
    if '--draft' in args: print('  '.join(f'{TAGS[k][0]} {k}: {2*n}' for k,n in zip(*np.unique(m,return_counts=True))))
    if sort: m = sort(p[t].mean(1),area/size[:,None],m)
    unit = area/size[:,None]
    around = {}
    for i,tri in enumerate(t):
        for v in tri: around.setdefault((v,m[i]),[]).append(i)
    limit = cos(radians(crease)); normals = np.empty((len(t),3,3))
    for number in np.unique(m):
        part,colour,field,_ = TAGS[number]
        of = np.flatnonzero(m==number)
        if field:
            flat = p[t[of]].reshape(-1,3)
            g = gradient(field,flat).reshape(-1,3,3)
            g *= np.where((g.sum(1)*unit[of]).sum(1)<0,-1,1)[:,None,None]
            # A corner whose normal looks away from its own face keeps the face's.
            bad = (g*unit[of][:,None]).sum(2)<.05
            g[bad] = np.repeat(unit[of][:,None],3,1)[bad]
            normals[of] = g
        else:
            for i in of:
                for c,v in enumerate(t[i]):
                    near = [j for j in around[(v,number)] if unit[j]@unit[i]>limit]
                    n = area[near].sum(0)
                    if p[v][0]==0 and abs(unit[i][0])<.95: n[0] = 0
                    normals[i,c] = n/np.linalg.norm(n)
    for i,tri in enumerate(t):
        part,colour,*_ = TAGS[m[i]]
        rows = [(tuple(p[v]),tuple(n),colour(p[v],n) if callable(colour) else colour) for v,n in zip(tri,normals[i])]
        parts[part].append(tuple(rows))
        if mirror:
            parts[part].append(tuple(((-a,b,c),(-u,v,w),k) for (a,b,c),(u,v,w),k in rows[::-1]))

def seams(ob,a,b):
    # The lines where two kinds of faces meet, each a list of points.
    p,t,m = read(ob)
    edges = {}
    for tri,k in zip(t,m):
        for i in range(3): edges.setdefault(frozenset((tri[i],tri[i-1])),[]).append(k)
    link = {}
    for e,ks in edges.items():
        if len(ks)==2 and ((ks[0] in a and ks[1] in b) or (ks[1] in a and ks[0] in b)):
            u,v = e; link.setdefault(u,[]).append(v); link.setdefault(v,[]).append(u)
    lines = []
    while link:
        start = min(link,key=lambda v:(len(link[v]),v)); line = [start]
        while True:
            v = line[-1]
            if not link.get(v): break
            w = link[v].pop(); link[w].remove(v); line.append(w)
        for v in [k for k,n in link.items() if not n]: del link[v]
        if len(line)>2:
            pts = [V(p[line[0]])]
            for v in line[1:]:
                if (V(p[v])-pts[-1]).length>.004: pts.append(V(p[v]))
            if line[0]==line[-1]: pts[-1] = pts[0].copy()
            if len(pts)>2: lines.append(pts)
    return lines

def fewer(line,off,most=9):
    # The points of a line that matter: the others lie within `off` of what is left.
    p = np.array(line,float); keep = {0,len(p)-1}; todo = [(0,len(p)-1)]
    if np.linalg.norm(p[0]-p[-1])<1e-6: keep.add(len(p)//2); todo = [(0,len(p)//2),(len(p)//2,len(p)-1)]
    while todo:
        i,j = todo.pop()
        if j-i<2: continue
        d = p[j]-p[i]; q = p[i+1:j]-p[i]; l = d@d
        t = np.clip(q@d/l,0,1) if l else np.zeros(len(q))
        far = np.linalg.norm(q-t[:,None]*d,axis=1); k = i+1+int(far.argmax())
        if far.max()>off or l>most*most: keep.add(k); todo += [(i,k),(k,j)]
    return [line[k] for k in sorted(keep)]

def bead(part,line,r,colour=WHITE,n=6,mirror=True):
    # A round lip along a line, closed when the line is.
    pts = fewer(line,.0012,.16)
    closed = (pts[0]-pts[-1]).length<1e-4
    if closed: pts = pts[:-1]
    rows,b = [],None
    for j,p in enumerate(pts):
        d = pts[(j+1)%len(pts)]-pts[j-1] if closed or 0<j<len(pts)-1 else pts[min(j+1,len(pts)-1)]-pts[max(j-1,0)]
        d.normalize()
        # Rings that lie flat in the plane of symmetry leave no gap there.
        if abs(p.x)<1e-5: d = V((d.x>0)-(d.x<0) and (1 if d.x>0 else -1,0,0) or d)
        a = d.orthogonal().normalized() if b is None else d.cross(b).normalized()
        b = a.cross(d)
        rows.append([p+(a*cos(t)+b*sin(t))*r for t in seq(0,2*pi,n)[:-1]])
    if closed:
        # Turn the last ring to meet the first.
        k = min(range(n),key=lambda k:(rows[0][k]-rows[-1][0]).length)
        rows.append(rows[0][k:]+rows[0][:k])
    patch(part,rows,-1,colour,cycle=True,mirror=mirror)

def finish():
    # Pack every part, bake the occlusion and join what that left the same.
    data = {part:pack(part) for part in parts}
    for k,(p,n,c,f) in data.items():
        a,b,d = (p.astype(float)[f]).transpose(1,0,2)
        data[k][3] = f[np.linalg.norm(np.cross(b-a,d-a),axis=1)>0]
    if '--draft' not in args: occlude(data)
    for k,(p,n,c,f) in data.items():
        _,keep,back = np.unique(np.hstack((p,n,c)),axis=0,return_index=True,return_inverse=True)
        data[k] = p[keep],n[keep],c[keep],back.reshape(-1)[f].astype('<u2')
    return data

# The parts every car has: wheel arches, a cabin with seats, and wheels.
def arch(main,c,y,r,inner,wall,height=9):
    # A wheel's opening with a dark liner, no higher than height.
    combine(main,SIDE.prism([(z,min(h,height)) for z,h in disc(c,y,r,52)],inner,1.6,wall),'DIFFERENCE')

def lips(ob,skin,wall,r,part='paint',colour=WHITE,above=0):
    for line in seams(ob,skin,wall):
        line = [p for p in line if p.y>=above]
        if len(line)>3: bead(part,line,r,colour,7)

def tyre(r,rim,w,wall=0x24242c,groove=0x101017,mark=None):
    s,g = w/2,.010
    tread = [(-s+.004,rim+.004),(-s,rim+.35*(r-rim)),(-s+.004,rim+.7*(r-rim)),(-s+.013,r-.012),(-s+.028,r-.003),(-s+.041,r)]
    for x in np.linspace(-s*.48,s*.48,3): tread.extend([(x-.007,r),(x-.005,r-g),(x+.005,r-g),(x+.007,r)])
    tread.extend([(s-.041,r),(s-.025,r-.004),(s-.011,r-.014),(s-.002,rim+.65*(r-rim)),(s,rim+.36*(r-rim)),(s-.001,rim+.23*(r-rim)),(s-.004,rim+.004)])
    grooves = [7,8,11,12,15,16]
    spin('tyre',tread,lambda j,i:groove if j in grooves else mark if mark and j in (21,22) else wall,48)

def barrel(rim,w,colour,edge,shadow,flat=.004,depth=.03):
    s = w/2
    spin('rim',[(s-.005,rim+.006),(s+.001,rim+.004),(s+.002,rim-.004),(s,rim-.008)],edge,48)
    spin('rim',[(s,rim-.008),(s-depth*.8,rim-.011),(s-depth,rim-.017),(s-depth-.01,rim-.017),(-s+.013,rim-.017)],colour,48)
    spin('rim',[(-s+.013,rim-.017),(-s+.003,rim-.014),(-s+.003,rim+.004)],shadow,48)

def disc_brake(r,caliper,bright,x=.0):
    spin('brake',[(x+.013,r),(x+.04,r)],0x73717a,40)
    spin('brake',[(x+.04,r),(x+.04,r*.885)],0xb1aaa5,40)
    spin('brake',[(x+.04,r*.885),(x+.04,r*.86),(x+.04,r*.45),(x+.052,r*.4),(x+.052,.04)],0x8d8784,40)
    spin('brake',[(x+.013,0),(x+.013,r)],0x77737d,24)
    for dx,k,w,j,c in [(.006,.885,.095,.17,caliper),(.056,.88,.009,.11,bright)]:
        block('brake',(x+dx,.004,r*k),(w,j,.062 if w>.01 else .03),c,mirror=False)

def spoke(profile,a,colour,edge,shadow):
    # One spoke at angle a: rows of (radius, shift across, half width, height out).
    radial = Y*cos(a)+Z*sin(a); across = X.cross(radial)
    def row(r,offset,w,x,deep=.034):
        p = radial*r+across*offset+X*x
        return [p+across*(w*f)-X*h for f,h in [(-1,deep),(-1,.007),(-.7,0),(.7,0),(1,.007),(1,deep)]]
    grid = [row(*v) for v in profile]
    for i in range(6):
        patch('spokes',[[r[i],r[(i+1)%6]] for r in grid],-1,[shadow,edge,colour,edge,shadow,shadow][i],mirror=False)

def hub(r,x,colour,cap,nuts=0,nut=SILVER):
    spin('rim',[(x-.05,r),(x-.004,r),(x,r-.006),(x,.6*r)],colour,30)
    spin('rim',[(x,.6*r),(x+.006,.55*r),(x+.006,0)],cap,24)
    for i in range(nuts):
        a = 2*pi*(i+.5)/nuts; c = V((x,.8*r*cos(a),.8*r*sin(a)))
        ring = [c+.0075*(Y*cos(t)+Z*sin(t)) for t in seq(0,2*pi,6)[:-1]]
        patch('rim',[ring,[p+X*.007 for p in ring]],1,nut,cycle=True,mirror=False)
        patch('rim',[[p+X*.007 for p in ring],[c+X*.007]*6],1,nut,cycle=True,mirror=False)

def seat(x,z,y=.20,colour=0x342f3d,middle=0x4c4857,welt=0xc17a45,back=.52,head=True,rake=.22,wide=1):
    # A bucket seat: cushion, wrapped shell and head rest, its base at height y.
    def pad(levels):
        def ring(h,s,w,d,wing):
            return [(x+wide*w*cos(a),y+h,z+s+d*sin(a)-wing*cos(a)**4) for a in seq(0,2*pi,16)[:-1]]
        patch('matte',[ring(*r) for r in levels],-1,
              lambda j,i: welt if i in (0,8) else (middle if 10<=i<=14 else colour),cycle=True)
    pad([(.04,0,0,0,0),(.066,0,.205,.28,0),(.122,0,.237,.293,0),(.19,0,.215,.267,0),(.2,0,0,0,0)])
    b = lambda h: .207+rake*(h-.107)
    pad([(.107,b(.107),.18,.086,.06),(.27,b(.27),.227,.098,.129),(.107+.62*back,b(.107+.62*back),.214,.085,.104),
         (.107+.88*back,b(.107+.88*back),.24,.081,.062),(.107+back,b(.107+back),.225,.074,.05),
         (.17+back,b(.17+back),.16,.062,.017),(.185+back,b(.185+back),.115,.048,0),(.187+back,b(.187+back),0,0,0)])
    if head:
        t = .2+back
        for d in [-.07,.07]: tube('matte',[(x+d,y+t-.04,z+b(t-.04)),(x+d,y+t+.06,z+b(t+.06))],.012,0x848392,6)
        pad([(t+.02,b(t),0,0,0),(t+.03,b(t),.115,.062,0),(t+.05,b(t+.03),.135,.072,0),
             (t+.14,b(t+.14),.13,.068,0),(t+.165,b(t+.16),.1,.055,0),(t+.172,b(t+.16),0,0,0)])

def steering(x,y,z,r=.165,colour=RUBBER,spokes=0x817780,tilt=.28,thick=.016,back=.2):
    centre = V((x,y,z)); up = V((0,cos(tilt),-sin(tilt))); out = V((0,sin(tilt),cos(tilt)))
    tube('matte',[centre+X*r*cos(t)+up*r*sin(t) for t in seq(0,2*pi,28)],thick,colour,7,False)
    tube('matte',[centre-out*back,centre,centre+out*.02],.045,colour,12,False)
    for t in [.12,pi-.12,-pi/2]:
        tube('matte',[centre,centre+r*(X*cos(t)+up*sin(t))],.015,spokes,6,False)

def driver(x,y,z,wheel,coat,scarf,cap,face=0xd39b76):
    # Who drives an open car, seated at (x, y, z), with a hand on either side of the
    # steering wheel (its middle and radius): a coat, a scarf in the wind, a leather cap.
    def rings(levels,colour,n=14):
        patch('matte',[[(x+w*cos(a),y+h,z+s+d*sin(a)) for a in seq(0,2*pi,n+1)[:-1]] for h,s,w,d in levels],-1,colour,cycle=True,mirror=False)
    rings([(0,.10,.15,.10),(.18,.13,.165,.11),(.37,.16,.195,.112),(.46,.17,.185,.10),(.51,.175,.12,.08),(.54,.175,.055,.055)],coat)
    head = [(-1,.0),(-.92,.40),(-.7,.72),(-.4,.93),(-.08,1),(.2,.98),(.48,.87),(.75,.65),(.93,.36),(1,0)]
    rings([(.665+.118*h,.155,.090*r,.108*r) for h,r in head],lambda j,i: face if j<5 and 8<=i<=12 else cap)
    tube('matte',[(x+.082*cos(a),y+.55+.012*sin(a),z+.17+.078*sin(a)) for a in seq(0,2*pi,13)],.032,scarf,7,False)
    tube('matte',[(x+.05,y+.55,z+.24),(x+.09,y+.53,z+.33),(x+.10,y+.545,z+.43),(x+.13,y+.525,z+.52)],.026,scarf,6,False)
    tube('matte',[(x+.093*cos(a),y+.70,z+.155+.111*sin(a)) for a in seq(0,2*pi,15)],.010,0x17171d,5,False)
    for d in (-1,1):
        tube('metal',[(x+.040*d,y+.70,z+.055),(x+.040*d,y+.70,z+.030)],.032,0x9fb4bd,10,False)
        cx,cy,cz,r = wheel; hand = V((cx+d*r,cy+.03,cz+.01))
        shoulder,elbow = V((x+.175*d,y+.435,z+.165)),V((x+.235*d,y+.25,z-.03))
        tube('matte',[shoulder-(elbow-shoulder)*.12,shoulder,shoulder.lerp(elbow,.55),elbow,elbow.lerp(hand,.5),hand],.046,coat,8,False)
        tube('matte',[hand+V((0,-.035,.02)),hand+V((0,.045,-.012))],.040,cap,8,False)

def dashboard(z,y,w,colour=0x342f3d,trim=0xc17a45,floor=.2,dials=0x445661,x=-.36,deep=.42):
    # Its rear edge at z and top at y: pad, a hood over the dials, a screen and a console.
    patch('matte',[[(u,h-.03*(u/w)**2,s) for u in seq(0,w,10)] for s,h in
                   [(z-deep,y),(z-.2,y+.005),(z-.07,y-.005),(z-.015,y-.035),(z,y-.085),(z-.015,y-.2),(z-.11,y-.31),(z-.11,floor)]],-1,colour)
    tube('matte',[(-w+.01,y-.1,z+.002),(w-.01,y-.1,z+.002)],.009,trim,6,False)
    patch('matte',[[(x+.18*cos(t),y-.04+h*sin(t),s) for t in seq(0,pi,16)]
                   for s,h in [(z-.26,.04),(z-.13,.105),(z+.01,.12),(z+.06,.112),(z+.064,.1)]],Y,RUBBER,mirror=False)
    block('matte',(x,y-.045,z+.015),(.31,.12,.05),BLACK,mirror=False)
    for d in [-.075,.075]:
        tube('matte',[(x+d+.053*cos(t),y-.035+.053*sin(t),z+.045) for t in seq(0,2*pi,18)],.005,trim,5,False)
        tube('matte',[(x+d,y-.035,z+.041),(x+d+.03,y-.01,z+.043)],.003,0xff6a4a,4,False)
    block('matte',(0,y-.12,z),(.24,.13,.03),BLACK,mirror=False)
    block('matte',(0,y-.12,z+.016),(.21,.1,.004),dials,mirror=False)

def console(z0,z1,y=.40,floor=.2,colour=0x342f3d,trim=0xc17a45):
    block('matte',(0,(floor+y)/2,(z0+z1)/2),(.2,y-floor,z1-z0),colour,mirror=False)
    tube('matte',[(0,y,z0+.3),(0,y+.12,z0+.32)],.012,SILVER,8,False)
    patch('matte',[[(r*cos(t),h,z0+.32+r*sin(t)) for t in seq(0,2*pi,12)[:-1]]
                   for h,r in [(y+.1,.012),(y+.115,.026),(y+.14,.028),(y+.155,.018),(y+.158,0)]],-1,trim,cycle=True,mirror=False)

def limits(data,size,axles,track,radius,pipes):
    # Stops with an error when a car leaves the sizes it was given.
    p = np.concatenate([data[k][0] for k in BODY])/1e4; lo,hi = p.min(0),p.max(0)
    print('size',np.round(lo,3),np.round(hi,3))
    for a,(low,high) in zip([lo[2],hi[2],hi[0],hi[1],lo[1]],size): assert low<=a<=high,(a,low,high)
    total = sum(len(data[k][3])*(4 if k in WHEEL else 1) for k in parts)
    print(total,{k:len(data[k][3]) for k in parts})
    assert '--draft' in args or total<=60000 and sum(len(data[k][3]) for k in WHEEL)<=5000,total
    ring = np.concatenate([data[k][0] for k in WHEEL])/1e4
    assert abs(np.hypot(ring[:,1],ring[:,2]).max()-radius)<.001
    for k in BODY:
        # Nothing of the body where a wheel turns, steers or dives.
        q = data[k][0]/1e4
        for z in axles:
            for turn in (-.55,-.3,0,.3,.55) if z<0 else (0,):
                x,s = q[:,0]-track,q[:,2]-z
                u,v = x*cos(turn)-s*sin(turn),x*sin(turn)+s*cos(turn)
                hit = (q[:,0]>.3)&(abs(u)<ring[:,0].max()+.005)&(np.hypot(q[:,1]-radius,v)<radius+.02)
                assert not hit.any(),(k,'in the wheel at',z,turn,q[hit][:4])

FRONT = Look((0,0,0),(1,0,0),(0,1,0),(0,0,-1))   # (x, y), pushed forward

class Build:
    # The body being cut, with short ways to say where.
    def __init__(self,main,paint):
        self.main,self.paint = main,paint
        self.black,self.seal = tag('gloss',BLACK),tag('matte',0x14151b)
        self.extra = []
    def line(self,skin,look,points,span,w=.0065,depth=.011,mirror=False):
        # A shut line along points; closed when the last is the first.
        p = fewer([tuple(q) for q in points],.0012)
        if p[0]==p[-1]: shape = [grow(p[:-1],w/2),grow(p[:-1],-w/2)]
        else: shape = stroke(p,w)
        pocket(self.main,skin,look,shape,span,depth,self.seal,self.seal)
    def pocket(self,skin,look,shape,span,depth,floor,wall=None):
        pocket(self.main,skin,look,shape,span,depth,floor,self.black if wall is None else wall)
    def slab(self,skin,look,shape,span,top,bottom,part,colour=WHITE,wall=None):
        face = tag(part,colour,skin.field); side = tag(*(wall or ('gloss',BLACK)))
        ob = slab(skin,look,shape,span,top,bottom,face,side)
        self.extra.append((ob,[face,side])); return ob
    def sheet(self,skin,look,shape,span,depth,part,colour=WHITE):
        face = tag(part,colour,skin.field)
        self.extra.append((sheet(skin,look,shape,span,depth,face),[face]))
    def window(self,skin,look,shape,span,depth=.010,frame=None):
        combine(self.main,look.prism(shape,*span,self.seal if frame is None else frame),'DIFFERENCE')
        self.sheet(skin,look,shape,span,depth,'glass')
    def under(self,skin,y,colour=RUBBER):
        # The floor, up to a clean line at height y.
        self.pocket(skin,TOP,box(-.1,-3,2,3),(-.2,y),.003,tag('matte',colour,skin.field),self.seal)
    def livery(self,cuts,colour):
        # Paint in more colours: the faces of the paint split along planes, each (look,
        # a, b, where) through the points a and b of a look, for the faces where
        # where(middle, normal) holds; then colour(middle, normal) picks each one's tag.
        bm = bmesh.new(); bm.from_mesh(self.main.data)
        def mine(where): return [f for f in bm.faces if f.material_index==self.paint and where(f.calc_center_median(),f.normal)]
        bm.normal_update()
        for look,a,b,where in cuts:
            fs = mine(where); p,q = (V(look.o+look.r*u+look.u*v) for u,v in (a,b))
            geom = list({e for f in fs for e in (*f.verts,*f.edges)})+fs
            bmesh.ops.bisect_plane(bm,geom=geom,dist=1e-5,plane_co=p,plane_no=(q-p).cross(V(look.a)).normalized())
        bm.normal_update()
        for f in mine(lambda p,n: True):
            f.material_index = colour(f.calc_center_median(),f.normal) or self.paint
        bmesh.ops.triangulate(bm,faces=bm.faces)
        bm.to_mesh(self.main.data); bm.free()
    def emit(self,sort=None):
        emit(self.main,sort=sort)
        for ob,only in self.extra: emit(ob,only)

def grow(shape,d):
    # A closed outline moved out by d.
    p = np.array(shape,float); a,b = p-np.roll(p,1,0),np.roll(p,-1,0)-p
    a /= np.linalg.norm(a,axis=1)[:,None]; b /= np.linalg.norm(b,axis=1)[:,None]
    area = np.sum(p[:,0]*np.roll(p[:,1],-1)-np.roll(p[:,0],-1)*p[:,1])
    m = np.c_[a[:,1]+b[:,1],-a[:,0]-b[:,0]]*(1 if area>0 else -1)
    m /= np.maximum(1+(a*b).sum(1),.3)[:,None]
    return [tuple(v) for v in p+m*d]

def wing_mirror(x,y,z,w=.11,h=.062,foot=None,part='paint',colour=WHITE,arm=BLACK,lean=.0):
    # Its middle at (x, y, z), looking back; foot is where its arm leaves the car.
    if foot: tube('gloss',[foot,((foot[0]+x)/2,(foot[1]+y)/2-.012,(foot[2]+z)/2),(x-.02,y-.02,z)],.016,arm,8)
    def ring(s,r,q=1):
        return [(x+w*r*cos(t)*(1+.12*sin(t)),y+h*r*sin(t)+lean*r*cos(t),z+s+.022*r*cos(t)) for t in seq(0,2*pi,20)[:-1]]
    patch(part,[ring(-.085,0),ring(-.076,.45),ring(-.052,.79),ring(-.018,.965),ring(.026,1)],1,colour,cycle=True)
    patch('gloss',[ring(.026,1),ring(.036,.97),ring(.038,.90),ring(.029,.87)],1,BLACK,cycle=True)
    patch('metal',[ring(.029,.87),ring(.032,0)],1,0xc0d5e0,cycle=True)

def panel(part,x,shape,colour=WHITE,t=.012):
    # A flat plate along the car: an outline (z, y) from x to x+t.
    n = len(shape); a = [V((x,y,z)) for z,y in shape]; q = [p+X*t for p in a]
    turn = 1 if sum(shape[i-1][0]*shape[i][1]-shape[i][0]*shape[i-1][1] for i in range(n))>0 else -1
    for tri in tessellate_polygon([a]):
        for side,d in ((a,-X),(q,X)): patch(part,[[side[tri[0]],side[tri[1]]],[side[tri[2]]]*2],d,colour)
    for i in range(n):
        j = (i+1)%n; along = a[j]-a[i]
        patch(part,[[a[i],a[j]],[q[i],q[j]]],V((0,-along.z,along.y))*turn,colour)

def wing(z,y,chord,half,droop,colour=BLACK,part='gloss'):
    # A blade from tip to tip with a lip at the back; (z, y) is its front edge in the middle.
    line = [(0,.012),(.10,.030),(.30,.034),(.60,.018),(.85,.020),(1,.062),(1,.046),(.85,.002),(.60,-.004),(.30,.004),(.10,0),(0,.012)]
    rows = [[(x,y+h*chord/.36-droop*(x/half)**2,z+chord*u) for x in seq(0,half,6)] for u,h in line]
    for some,out in ((rows[:6],Y),(rows[5:7],Z),(rows[6:],-Y)): patch(part,some,out,colour)

def tailpipe(x,y,z,r,length=.16,colour=SILVER,s=1):
    # An exhaust whose rim ends at z.
    def ring(dz,k): return [(x+s*k*cos(a),y+k*sin(a),z+dz) for a in seq(0,2*pi,24)[:-1]]
    patch('metal',[ring(*v) for v in [(-length,r*.96),(-.012,r),(-.003,r*.985),(0,r*.93)]],1,0x8e8996,cycle=True)
    patch('metal',[ring(*v) for v in [(0,r*.93),(0,r*.84),(-.008,r*.80)]],1,colour,cycle=True)
    patch('metal',[ring(*v) for v in [(-.008,r*.80),(-.05,r*.78),(-length*.8,r*.7)]],1,0x171420,cycle=True)
    patch('matte',[ring(-length*.8,r*.7),ring(-length*.8,0)],1,0x0b0910,cycle=True)
