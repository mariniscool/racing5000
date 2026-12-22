# SORA fastback. blender -b --factory-startup --python tools/car-coupe.blender.py
# Append -- --preview scratch/preview to inspect the actual packed meshes.
import bpy, sys, base64, re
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
WHITE, BLACK, RUBBER, SILVER = 0xffffff, 0x202235, 0x20212a, 0xc3c6d0
F, R = -1.40, 1.37
AXLES = [(d,z,(.90*d,.36,z)) for d in (-1,1) for z in (F,R)]
NOSE, TAIL = -2.199, 2.155
X,Y,Z = V((1,0,0)), V((0,1,0)), V((0,0,1))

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

width = curve((NOSE,.936,.40),(-1.91,.996,.12),(F,1.034,0),(-.21,.963,0),
              (.38,.982,.081),(1.29,1.048,0),(1.86,1.019,-.13),(TAIL,.944,-.49))
belt = curve((NOSE,.592,.65),(-1.95,.733,.49),(-1.44,.897,0),(-.46,.762,0),
             (.15,.782,.081),(1.27,.925,0),(1.9,.844,-.105),(TAIL,.829,-.02))
base = curve((NOSE,.675,.52),(-1.425,.858,0),(-.92,.804,.01),
             (0,.795,-.006),(1.36,.855,0),(1.65,.847,.018),
             (1.84,.846,0),(2.12,.924,.17),(TAIL,.925,-.15))
rail = curve((NOSE,.614,.18),(-.92,.815,.035),(-.12,.821,0),(1.05,.787,-.077),
             (1.65,.71,-.18),(TAIL,.638,-.14))
roof = curve((-.92,.804,.57),(-.23,1.174,.40),(.07,1.248,.093),
             (.36,1.262,0),(.72,1.228,-.174),(1.23,1.039,-.452),(1.65,.847,-.43))
def foot(s):
    if s>1.8: return .323
    if s< -1.8: return .231
    return .213

def floor_height(s):
    # Ramp the inner floor up with each valance. Otherwise a low horizontal
    # closing panel would still hide the daylight behind the rear tyre.
    if s>.892: return mix(.158,.312,(s-.892)/.956)
    if s<-.922: return mix(.158,.22,(-s-.922)/.956)
    return .158

def side(s,t):
    y = mix(.166,belt(s),t)
    waist = smooth((s+.922)/.38)*smooth((.892-s)/.52)
    # A sharp fold climbs towards the rear wheel. Below it the door turns
    # back out into a small reverse curve above the sill.
    h = crease(s)
    f = (y-.217)/(h-.217)
    x = width(s)-(.055+.061*smooth((abs(s)-1.44)/.40))*(1-t)**3
    x += waist*(.018*exp(-abs((y-h)/.078))-.077*sin(pi*min(1,max(0,f)))**2
                -.013*(1-t)+.014*exp(-((y-.254)/.047)**2))
    return V((x,y,s))

def crease(s):
    return .556+.118*s+.049*s*s

def skin_normal(s,t):
    return (side(s,t+.001)-side(s,t-.001)).cross(side(s+.001,t)-side(s-.001,t)).normalized()

FLANK = [0,.16,.34,.54,.73,.87,.96,1]
def door_heights(s):
    h = crease(s)
    stop = min(.463,h-.05)
    return [.213,.242,.267,.285,.288,.291,.304,.317,.338,.36]+seq(.36,stop,5)[1:]+seq(stop,h-.021,2)[1:]+[
            h-.006,h,h+.006,h+.022]+seq(h+.022,belt(s),4)[1:]

def flares(c):
    # The outer lip rolls back towards the body as it reaches the sill.
    # At the outer ends it stops higher, uncovering the trailing tyre.
    # Include the stations of the deck grooves in the arch sampling, so
    # every belt vertex has a matching one on the shoulder above it.
    angles = seq(pi,0,32)
    cut = angles[28 if c==F else 23]
    angles.extend(acos(cos(cut)+ds/.478) for ds in (-.004,.004))
    arc = [(cos(a),sin(a)) for a in sorted(angles,reverse=True)]
    ss = [round(c+.478*u,10) for u,v in arc]
    # Match the actual edge vertices of the bumper and door, including the
    # stations below axle height. Stitch different row counts at the ends.
    def heights(s):
        if abs(s)<1: return door_heights(s)
        end = End(1 if s>0 else -1)
        return [end.height(1.14,j) for j in range(len(end.levels))]
    def lower(d):
        ys = heights(c+d*.478)
        if c==R and d>0: ys = [.323,.326,.332,.342,.351]
        return [(d,(y-.36)/.478) for y in ys if y<.35999]
    path = lower(-1)+arc+lower(1)[::-1]
    def column(s):
        if s in (ss[0],ss[-1]):
            return [(y-.166)/(belt(s)-.166) for y in heights(s) if y>=.35999]
        t = (.194+sqrt(max(0,.478**2-(s-c)**2)))/(belt(s)-.166)
        return [mix(t,1,u) for u in FLANK]
    for a,b in zip(ss,ss[1:]):
        left,right = column(a),column(b)
        i=j=0
        while i<len(left)-1 or j<len(right)-1:
            l = (left[i+1]-left[0])/(1-left[0]) if i+1<len(left) else 2
            r = (right[j+1]-right[0])/(1-right[0]) if j+1<len(right) else 2
            k,m = i+int(l<=r+.02),j+int(r<=l+.02)
            v = [[(a,left[i]),(a,left[k])],[(b,right[j]),(b,right[m])]]
            patch('paint',[[side(*st) for st in row] for row in v],1,
                  normals=[[skin_normal(*st) for st in row] for row in v])
            i,j=k,m
    def ring(r,d,dx=0):
        points = []
        for u,v in path:
            s = c+.478*u
            y = .36+.478*v
            skin = side(s,(y-.166)/(belt(s)-.166))
            # Keep the wheel opening, but lose the raised bead before the
            # hem. At the ends all the visible rows follow the parent skin.
            edge = foot(c+(.478 if u>0 else -.478))
            weight = smooth((y-edge-.04)/.235)
            radius = mix(.442+(r-.442)*.16,r,weight) if 0<d<1 else r
            curl = max(0,1-(y-foot(s))/.048)**2
            if c==R and s>1.8:
                curl = 1-sqrt(1-max(0,1-(y-.323)/.037)**2)
            z = c+u*mix(radius,.478,.86*curl)
            h = .36+v*(radius if v>=0 else .478)
            flush = side(z,(h-.166)/(belt(z)-.166)).x
            crown = mix(skin.x,1.046 if c==R else 1.038,d)
            x = mix(flush,crown,weight*(weight if 0<d<1 else 1))-dx
            points.append(V((x,h,z)))
        return points
    border = [ring(.478,0),ring(.459,.56),ring(.448,.91),ring(.442,1),
              ring(.437,1,.004),ring(.435,1,.009),ring(.435,1,.023)]
    for outer,band in [(True,border[:4]),(False,border[3:])]:
        if c==R:
            # Turn the valance around the back of the lip at axle height.
            patch('gloss',[row[-6:] for row in band],1,BLACK)
            band = [row[:-5] for row in band]
        if outer:
            normals = surface_normals(band)
            for j,(row,ns) in enumerate(zip(band,normals)):
                for i,p in enumerate(row):
                    skin = skin_normal(p.z,(p.y-.166)/(belt(p.z)-.166))
                    edge = foot(c+(.478 if p.z>c else -.478))
                    taper = smooth((p.y-edge-.04)/.235) if j else 0
                    ns[i] = skin.lerp(ns[i],taper).normalized()
            patch('paint',band,1,normals=normals)
        else:
            patch('paint',band,1)
    tub = [p-X*.037 for p in border[0]]
    patch('gloss',[border[-1],tub],1,RUBBER)
    patch('matte',[tub,[V((.56,p.y,p.z)) for p in tub]],1,RUBBER)
    for i in [0,-1]:
        pts = [r[i] for r in border]+[tub[i]]
        for j,k,l in tessellate_polygon([pts]):
            patch('matte',[[pts[j],pts[k]],[pts[l],pts[l]]],-Y,RUBBER)
    for d in [-1,1]:
        s = c+d*.478
        p = side(s,(foot(s)-.166)/(belt(s)-.166))
        patch('matte',[[V((.56,floor_height(s),s)),p],[V((.56,foot(s),s)),p]],-Z*d,RUBBER)
    # Close the inner wall against the floor.
    patch('matte',[[(.56,floor_height(s),s) for s in ss],
                   [(.56,.36+.478*v,c+.478*u) for u,v in arc]],X,RUBBER)
    return ss,round(c+.478*cos(cut),10)

def doors():
    # The long sides of the gaps follow the door rake. Retain the skin
    # normals right up to each cut so it doesn't bend the reflected horizon.
    cuts = [-.922,-.84,-.785,-.758,-.755,-.752,-.73,-.68,-.58,-.48,-.38,-.29,-.21,
            -.162,-.124,-.07,0,.1,.23,.38,.49,.60,.625,.647,.65,.653,.673,.708,.74,.775,.81,.89,.892]
    rows,ns = [],[]
    for z in cuts:
        data = []
        for y in door_heights(z):
            # Concentric quarter circles for the two bevels and the bottom
            # of the groove. The same rake applies right down to the sill.
            a,b = z-.60,.338-y
            k = 1
            if a>0 and b>0:
                k = mix(1,max(a,b)/sqrt(a*a+b*b),.82)
                k = mix(k,1,smooth((max(a,b)-.053)/.068))
            y = .338-b*k
            s = .60+a*k+(.04*smooth((.53-y)/.28)*exp(-((z+.755)/.105)**4)
                   -.074*smooth((.655-y)/.36)*exp(-((z-.65)/.18)**4))
            if z in (cuts[0],cuts[-1]): s=z
            data.append((s,(y-.166)/(belt(s)-.166)))
        rows.append([side(*st) for st in data])
        ns.append([skin_normal(*st) for st in data])
    panel(rows,ns,1,lambda j,i: (j in (4,24) and i>=4) or (i==4 and 4<=j<=24),door=True)
    return cuts

def furniture():
    def skin(s,y,depth):
        return side(s,(y-.166)/(belt(s)-.166))+X*depth
    for d,c,h in [(.003,BLACK,.016),(.005,0xaf9e92,.007)]:
        ss = [.421,.432,.452,.51,.562,.577,.583]
        cover = [[skin(s,.671+.106*(s-.5)+k*h*scale,d)
                  for s,scale in zip(ss,[.37,.89,1,1,1,.75,.22])] for k in [-1,1]]
        patch('gloss' if d<.005 else 'metal',cover,X,c)
        rim = cover[0]+cover[1][::-1]
        patch('matte',[rim,[p-X*.008 for p in rim]],-1,RUBBER,cycle=True)
    def fuel(r,d):
        return [skin(.825+r*cos(a),.724+r*sin(a),d) for a in seq(0,2*pi,32)[:-1]]
    patch('matte',[fuel(.069,.004),fuel(.062,.004)],-1,RUBBER,cycle=True,mirror=False)
    patch('matte',[fuel(.069,-.005),fuel(.069,.004)],1,RUBBER,cycle=True,mirror=False)
    patch('paint',[fuel(.063,.005),fuel(.031,.005),fuel(0,.005)],-1,cycle=True,mirror=False)
    tube('gloss',[(.829,.777,-.61),(.89,.874,-.568),(.956,.902,-.54)],.019,BLACK,10)
    tube('gloss',[(.828,.778,-.609),(.85,.823,-.592)],.033,BLACK,10)
    def mirror(z,r):
        return [(1.018+.115*r*cos(a),.941+.054*r*sin(a)+.008*r*cos(a),
                 z+.023*r*cos(a)) for a in seq(0,2*pi,20)[:-1]]
    patch('paint',[mirror(-.633,0),mirror(-.622,.49),mirror(-.598,.806),
                   mirror(-.562,.978),mirror(-.516,1)],1,cycle=True)
    patch('gloss',[mirror(-.516,1),mirror(-.505,.982),mirror(-.498,.883),mirror(-.499,.817),
                   mirror(-.51,.78)],1,BLACK,cycle=True)
    patch('metal',[mirror(-.51,.78),mirror(-.506,0)],1,0xc0d5e0,cycle=True)

def panel(rows,ns,sign,cut,door=False):
    # Keep the tangent field of the uncut surface on the broad panels.
    # Along each gap roll the paint down to a dark, deeper V. Clip at the
    # same fraction of each crossing edge, even where the groove turns.
    for j in range(len(rows)-1):
        for i in range(len(rows[0])-1):
            ids = [(j,i),(j,i+1),(j+1,i+1),(j+1,i)]
            gap = [cut(*v) for v in ids]
            if not any(gap):
                patch('paint',[r[i:i+2] for r in rows[j:j+2]],sign,
                      normals=[r[i:i+2] for r in ns[j:j+2]])
                continue
            start = next(k for k in range(4) if not gap[k] and gap[k-1])
            ids = ids[start:]+ids[:start]
            a,b,c,d = [rows[h][k] for h,k in ids]
            na,nb,nc,nd = [ns[h][k]*sign for h,k in ids]
            def roll(p,q,n):
                return p.lerp(q,.48)-n*.0008
            count = sum(gap)
            left = roll(a,d,nd)
            dd = d-nd*.005
            if count==1:
                right = roll(c,d,nd)
                patch('paint',[[a,b],[left,c]],sign,normals=[[na*sign,nb*sign],[nd*sign,nc*sign]])
                patch('paint',[[left,c],[right,right]],sign)
                patch('matte',[[left,right],[dd,dd]],sign,RUBBER)
            elif count==2:
                right = roll(b,c,nc)
                bevel = None
                if door and max(a.y,b.y)<.57:
                    # Preserve the scoop tangent on the outside of the bevel.
                    # A shallow roll into the groove avoids a mirror flash.
                    l = na.lerp(nd,.48)+(d-a).normalized()*.075
                    r = nb.lerp(nc,.48)+(c-b).normalized()*.075
                    bevel = [[na,nb],[l,r]]
                patch('paint',[[a,b],[left,right]],sign,normals=bevel)
                patch('matte',[[left,right],[dd,c-nc*.005]],sign,RUBBER)
            else:
                right = roll(a,b,nb)
                patch('paint',[[a,right],[left,left]],sign)
                patch('matte',[[left,right],[dd,b-nb*.005]],sign,RUBBER)
                patch('matte',[[dd,b-nb*.005],[c-nc*.005,c-nc*.005]],sign,RUBBER)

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

def body():
    a,bonnet = flares(F)
    b,boot = flares(R)
    middle = doors()
    furniture()
    def sill(s):
        # Both ends turn up and in to the body, clear of the wheels.
        k = smooth(min(s-middle[0],middle[-1]-s)/.17)
        x = side(s,.047/(belt(s)-.166)).x
        return [(x+mix(a,b,k),mix(h,y,k),s) for a,h,b,y in
                [(-.03,.216,-.03,.216),(-.005,.213,.017,.213),(-.004,.205,.021,.19),
                 (-.006,.188,.024,.154),(-.016,.174,.012,.132),(-.22,.16,-.22,.132)]]
    length = [mix(middle[0],middle[-1],t) for t in
              (0,.013,.028,.045,.063,.085,.11,.2,.3,.4,.5,.6,.7,.8,.89,.915,.937,.955,.972,.987,1)]
    for i in range(5):
        patch('paint' if i<2 else 'gloss',[sill(s)[i:i+2] for s in length], -1, WHITE if i<2 else BLACK)
    patch('gloss',[[sill(s)[5],(sill(s)[5][0],.16,s)] for s in length],-X,BLACK)
    for s,k in [(middle[0],-1),(middle[-1],1)]:
        p = sill(s)
        patch('gloss',[p[:3],p[5:2:-1]],Z*k,BLACK)
    # A little under the side strip: their vertices don't match along .56.
    patch('matte',[[(0,floor_height(s),s),(.565,floor_height(s),s)] for s in [-1.878,-.922,.892,1.848]],-Y,RUBBER)
    patch('matte',[[V((.56,.158,s)),side(s,.047/(belt(s)-.166))] for s in middle],-Y,RUBBER)

    def shoulder(s):
        h = belt(s)
        bulge = .046+.018*exp(-((s-1.28)/.56)**2)
        pts = [(0,base(s)),(.24,mix(base(s),h,.48)+bulge*.65),
               (.51,h+bulge),(.7,h+bulge*.92),(.865,h+bulge*.67),(.957,h+bulge*.36),(1,h)]
        return [V((mix(rail(s),width(s),t),y,s)) for t,y in pts]
    front = a+[-.92]
    rear = [1.65]+[s for s in b if s>1.65]
    stations = sorted(set(front+[s for s in a+middle+b if -.92<s<1.65]+rear))
    us = seq(0,.84,7)+[.924,.956,.985,1]
    across = us[:8]+[.941,.947,.953,1]
    def section(s):
        return [V((rail(s)*u,base(s)+(.031+.018*smooth(-s))*(1-u*u),s))
                for u in (us if s in (-.92,1.65) else across)]+shoulder(s)[1:]
    skins = [shoulder(s) for s in stations if -.92<=s<=1.65]
    ns = surface_normals(skins)
    for r,n in zip(skins,ns):
        n[-1] = -skin_normal(r[-1].z,1)
    # Take the slope through both sides of the windscreen/haunch joins.
    joins = {}
    for d,k,s in [(-1,0,-.92),(1,-1,1.65)]:
        near = surface_normals([shoulder(s+ds) for ds in (-.001,0,.001)])[1]
        near[0] = near[0].lerp(-Y,.46).normalized()
        ns[k][:-1] = near[:-1]
        joins[d] = ns[k]
    panel(skins,ns,-1,lambda j,i: round(skins[j][0].z,4) in (-.755,.65))

    # From the windscreen and backlight to the lips. The last part of the
    # grid fans around the circular perimeter. Match both slope and position
    # to the deck and the haunch at the start of this fan.
    cols = [0,2,4,6,8,10,12,14,16,17,18,19,23,27,30,33,36,39]
    def spread(pts):
        row = []
        for i,k,p,q in zip(cols,cols[1:],pts,pts[1:]):
            row.extend(p.lerp(q,t) for t in seq(0,1,k-i)[:-1])
        return row+[pts[-1]]
    for d,ss in [(-1,front),(1,rear)]:
        end = End(d)
        under,top = end.shell()
        lid = [section(s) for s in ss[::d]]
        start = spread(lid[-1])
        ns = surface_normals(lid)
        for r,n in zip(lid,ns):
            n[-1] = -d*skin_normal(r[-1].z,1)
        ns[0][len(across)-1:] = [n*d for n in joins[d]]
        # Fair the change of slope across the small crown beside each lid.
        # The panel gaps are cut only after computing the smooth field.
        for j,n in enumerate(ns[1:],1):
            a,b = n[8],n[12]
            for i in range(8,13):
                n[i] = n[i].lerp(a.lerp(b,[0,.06,.12,.58,1][i-8]),.60).normalized()
            blend = 1-smooth(abs(lid[j][0].z-lid[0][0].z)/.17)
            n[11] = n[11].lerp(ns[0][11],blend).normalized()
        initial = [n.normalized()*(-d) for n in spread(ns[-1])]
        grid = [start]
        times = [0,.15,.30,.45,.60,.72,.799,.817,.835,.90,.956,1]
        if d<0:
            times = [0,.16,.34,.52,.70,.84,.916,.931,.946,.965,.983,1]
        for t in times[1:]:
            line=[]
            for i,(p,q,n) in enumerate(zip(start,top,initial)):
                v=p.lerp(q,t)
                slope = -((q-p).dot(n))/max(.25,n.y)
                curl = (-.022 if d>0 else .02)*smooth((39-i)/12)
                v.y += t*(1-t)*(slope*(1-t)-curl*t)
                line.append(v if i<39 else q)
            grid.append(line)
        gn = surface_normals(grid)
        gn[0] = [n*(-d) for n in initial]
        for j,t in enumerate(times[1:],1):
            for i,n in enumerate(gn[j]):
                edge = end.edge_normals[i]
                goal = initial[i].lerp(edge,t)
                n = (n*(-d)).lerp(goal,smooth((i-22)/17))
                # Continue the highlight right over the rolled perimeter.
                n = n.lerp(edge,smooth((t-.93)/.07))
                gn[j][i] = n.normalized()*(-d)
        # Diffuse changes in curvature over neighbouring stations, leaving
        # the two boundary curves locked to their adjoining fields.
        for _ in range(3):
            previous = [r[:] for r in gn]
            for j in range(1,len(grid)-1):
                for i in range(14,len(top)-2):
                    n = previous[j]
                    gn[j][i] = (n[i]*4+n[i-1]+n[i+1]+previous[j-1][i]+previous[j+1][i]).normalized()
        # Carry the extra perimeter vertices into the last strip of the
        # lid. Fan triangles meet the same packed vertices on both sides.
        cut = ss[::d].index(bonnet if d<0 else boot)
        panel(lid[:-1],ns[:-1],-d,lambda j,i: (i==9 and j>=cut) or (j==cut and i<=9))
        for i,(lo,hi) in enumerate(zip(cols,cols[1:])):
            m = hi-lo
            a = [lid[-2][i]]*m+[lid[-2][i+1]]
            b = [ns[-2][i]]*m+[ns[-2][i+1]]
            panel([a,start[lo:hi+1]],[b,gn[0][lo:hi+1]],-d,lambda j,k: lo+k==17)
        panel(grid,gn,-d,lambda j,i: (i==17 and j<=7) or (j==7 and i<=17))
        bridge = V((.56,floor_height(end.s),end.s))
        patch('matte',[under,[bridge]*len(under)],-Y,RUBBER)
        patch('matte',[[under[0],bridge],[V((0,bridge.y,end.s)),bridge]],-Y,RUBBER)
    exhaust()
    canopy(us,stations)

def canopy(us,stations):
    ss = [-.92,-.84,-.755,-.68,-.58,-.48,-.38,-.29,-.184,-.162,-.124,-.07,0,.1,.23,
          .38,.49,.59,.65,.674,.74,.81,.89,.98,1.08,1.16,1.22,1.28,1.34,1.44,1.56,1.625,1.65]
    def glass_top(s,u):
        rise = roof(s)-base(s)
        w = rail(s)-.438*rise
        drop = .043*smooth(rise/.24)*u**18
        return V((u*w,roof(s)+(.031+.018*smooth(-s))*(1-u*u)-drop,s))
    def window(s,t):
        p = glass_top(s,1)
        a = max(t for t in stations if t<=s)
        b = min(t for t in stations if t>=s)
        bottom = V((rail(a),base(a),a))
        if a!=b: bottom = bottom.lerp(V((rail(b),base(b),b)),(s-a)/(b-a))
        if s in (-.92,1.65): return bottom
        return bottom.lerp(p,t)+X*(.12*t*(1-t)*(roof(s)-base(s)))
    for j,k,part in [(0,1,'gloss'),(1,8,'glass'),(8,9,'gloss'),(9,18,'paint'),
                     (18,19,'gloss'),(19,31,'glass'),(31,32,'gloss')]:
        for first,last,mat in [(0,8,part),(8,9,'gloss' if part=='glass' else part),
                               (9,11,'paint')]:
            strips = ss[j:k+1]
            if j==0:
                # The wiper pivots sit in the painted cowl just outside the seal.
                patch('paint',[[glass_top(s,u) for u in us[first:last+1]] for s in [-.92,-.864]],Y)
                strips = [-.864,-.84]
            patch(mat,[[glass_top(s,u) for u in us[first:last+1]] for s in strips],Y,
                  0x070810 if mat=='gloss' else WHITE)
    def trims(s):
        q = smooth((s-.55)/.71)
        top = .873-.64*q-.24*smooth((-.32-s)/.42)
        bot = .055+.135*q
        return [0,bot, mix(bot,top,.33),mix(bot,top,.69),top,top+.06,1]
    for j,k,part in [(0,2,'paint'),(2,3,'gloss'),(3,24,'glass'),(24,25,'gloss'),(25,32,'paint')]:
        for i in range(6):
            mat = part
            if part=='glass' and i in (0,4): mat='gloss'
            if i==5: mat='paint'
            strips = [-.92,-.864,-.84,-.755] if j==0 else ss[j:k+1]
            rows = [[window(s,t) for t in trims(s)[i:i+2]] for s in strips]
            patch(mat,rows,1,BLACK if mat=='gloss' else WHITE)
    # Headliner, window surrounds and wipers conform to the glass.
    for j,k,u in [(0,1,0),(8,19,0),(31,32,0),(1,8,8),(19,31,8)]:
        patch('matte',[[glass_top(s,t)-Y*.011 for t in us[u:]] for s in ss[j:k+1]],-Y,RUBBER)
    for j,k in [(0,3),(24,32)]:
        patch('matte',[[window(s,t)-X*.013 for t in [0,.5,1]] for s in ss[j:k+1]],-1,RUBBER)
    for i in [0,4,5]:
        patch('matte',[[window(s,t)-X*.011 for t in trims(s)[i:i+2]] for s in ss[3:25]],-1,RUBBER)
    for x in [-.347,.347]:
        def screen(x,s):
            return glass_top(s,x/(rail(s)-.438*(roof(s)-base(s))))
        def wiper(t):
            s = -.831+.057*(1-t*t)+.014*t
            return screen(x+.291*t,s)+Y*.014
        tube('matte',[wiper(t) for t in seq(-1,1,9)],.009,RUBBER,6,False)
        tube('matte',[screen(x+.217,-.883)-Y*.006,screen(x+.217,-.877)+Y*.021,
                      screen(x+.153,-.804)+Y*.027,wiper(0)+Y*.007],.008,BLACK,8,False)
    interior(ss)

def interior(ss):
    fabric,leather,welt = 0x4c4857,0x342f3d,0xc17a45
    # Inner door panels, armrests and narrow brushed pulls
    for i in range(5):
        def card(s):
            b = base(s)
            return [(rail(s),b,s),(.712,b-.014,s),(.682,b-.056,s),(.685,.59,s),(.659,.55,s),(.69,.19,s)]
        patch('matte',[card(s)[i:i+2] for s in ss if -.92<=s<=.89],-X,[BLACK,leather,fabric,leather,RUBBER][i])
    tube('matte',[(.668,.66,-.34),(.65,.631,-.23),(.657,.603,.19)],.014,welt)
    block('matte',(.637,.512,.125),(.083,.068,.49),leather)
    patch('matte',[[(0,.202,s),(.711,.202,s)] for s in [-.92,.89]],Y,RUBBER)
    # Close off the quarter trim behind the seats.
    patch('matte',[[(.541,.69,s),(.553,base(s)-.012,s),(rail(s)-.008,base(s)-.003,s)]
                   for s in ss if s>=.81],-X,leather)
    # Raised parcel shelf over rear tubs
    patch('matte',[[(0,h,s),(.52,h-.003,s),(min(rail(s),.764),h-.004,s)] for s,h in
                   [(.765,.204),(.83,.735),(.907,.798),(1.17,.836),(1.38,.843),(1.65,.839)]],-1,leather)
    for i in range(5):
        block('matte',(.371,.814+i*.004,.996+i*.027),(.265,.01,.012),RUBBER)
    # Dashboard, instrument binnacle, centre stack and tunnel
    patch('matte',[[(x,h-.036*(x/.756)**2,s) for x in seq(0,.756,12)] for s,h in
                   [(-.925,.84),(-.63,.842),(-.496,.832),(-.438,.8),(-.402,.753),(-.417,.63),(-.52,.524),(-.52,.204)]],-1,leather)
    block('matte',(0,.67,-.39),(.26,.256,.11),BLACK,mirror=False)
    block('matte',(0,.714,-.329),(.206,.117,.014),0x445661,mirror=False)
    block('matte',(0,.31,.152),(.22,.204,1.26),leather,mirror=False)
    block('matte',(0,.432,.318),(.206,.094,.405),fabric,mirror=False)
    tube('matte',[(0,.401,-.09),(0,.535,-.063)],.026,BLACK,10,False)
    knob = [[(r*cos(t),y,-.061+r*sin(t)) for t in seq(0,2*pi,14)[:-1]]
            for y,r in [(.494,.022),(.52,.037),(.547,.034),(.556,.026),(.559,0)]]
    patch('matte',knob,-1,welt,cycle=True,mirror=False)
    # Vent slats and the two climate knobs under the centre screen.
    for i in range(3):
        block('matte',(.382,.692+.012*i,-.396),(.376,.006,.029),0x6a6270)
    for x in [-.075,.075]:
        tube('matte',[(x,.596,-.338),(x,.596,-.311)],.022,0x948486,12,False)
        block('matte',(x,.596,-.313),(.032,.032,.01),BLACK,mirror=False)
    block('matte',(0,1.157,-.134),(.286,.082,.046),RUBBER,mirror=False)
    block('matte',(0,1.157,-.109),(.267,.069,.008),0x77758a,mirror=False)
    tube('matte',[(0,1.168,-.144),(0,1.235,-.107)],.014,RUBBER,8,False)
    patch('matte',[[(-.356+.189*cos(t),.787+h*sin(t),s) for t in seq(0,pi,18)]
                   for s,h in [(-.688,.041),(-.552,.117),(-.423,.134),(-.353,.125),(-.346,.109)]],Y,RUBBER,mirror=False)
    block('matte',(-.356,.788,-.391),(.317,.128,.057),BLACK,mirror=False)
    for x in [-.432,-.28]:
        tube('matte',[(x+.057*cos(t),.793+.057*sin(t),-.359) for t in seq(0,2*pi,20)],.005,welt,5,False)
    hub = V((-.356,.775,-.224))
    up = V((0,.961,-.277))
    tube('matte',[hub+X*.161*cos(t)+up*.161*sin(t) for t in seq(0,2*pi,36)],.018,RUBBER,8,False)
    tube('matte',[(-.356,.716,-.446),hub,hub+Z*.038],.053,leather,16,False)
    block('matte',hub,(.115,.086,.084),RUBBER,mirror=False)
    for t in [.15,pi-.15,-pi/2]:
        tube('matte',[hub,hub+.161*(X*cos(t)+up*sin(t))],.018,0x817780,6,False)
    # Sculpted two-tone bucket shells. Sections run from the cushion to the
    # shoulder wings. The upper pads stand off on twin posts.
    def pad(levels):
        def ring(y,z,w,d,wing):
            return [(.35+w*cos(a),y,z+d*sin(a)-wing*cos(a)**4)
                    for a in seq(0,2*pi,20)[:-1]]
        patch('matte',[ring(*r) for r in levels],-1,
              lambda j,i: welt if i in (0,10) else (fabric if 12<=i<=18 else leather),cycle=True)
    pad([(.242,.214,0,0,0),(.268,.214,.205,.28,0),(.324,.214,.237,.293,0),
         (.398,.214,.215,.267,0),(.406,.214,0,0,0)])
    pad([(.309,.421,.18,.086,.06),(.47,.467,.227,.098,.129),(.629,.513,.214,.085,.104),
         (.764,.552,.25,.081,.062),(.83,.563,.241,.077,.055),(.901,.59,.167,.067,.017),
         (.918,.599,.127,.053,0),(.919,.599,0,0,0)])
    for x in [.279,.421]: tube('matte',[(x,.875,.604),(x,.988,.635)],.014,0x848392)
    pad([(.936,.626,0,0,0),(.948,.626,.12,.068,0),(.965,.63,.142,.079,0),
         (1.072,.666,.138,.074,0),(1.102,.67,.113,.063,0),(1.112,.67,0,0,0)])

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

class End:
    # u runs along the bumper, from the centre to the tangent at the wheel
    # opening. Begin with a shallow parabola, then turn on a circular arc.
    # Solve both tangencies using the width and slope at the arch.
    def __init__(self,d):
        self.d = d
        self.z = 1.848 if d>0 else 1.878
        self.tip = TAIL if d>0 else -NOSE
        self.s = d*self.z
        self.a = .125
        self.b = pi/2+atan(d*(width(self.s+.001)-width(self.s-.001))/.002)
        k = tan(self.a)/2
        dx = sin(self.b)-sin(self.a)
        self.r = (self.tip-self.z-width(self.s)*k)/(cos(self.a)-cos(self.b)-dx*k)
        self.x = width(self.s)-dx*self.r
        assert self.r>=.25
        self.levels = ([.153,.266,.348,.383,.392,.432,.476,.515,.56,.594,.625,.65,
                        .837,.848,.857,.878,.893,.909,.921,.926] if d>0 else
                       [.178,.206,.255,.339,.411,.434,.45,.465,.576,.588,.599,.606])
        self.profile = (curve((.15,-.096,.49),(.35,-.014,.29),(.476,.009,0),
                              (.65,-.018,-.22),(.837,-.033,0),(.86,-.03,.33),
                              (.883,-.023,.29),(.901,-.020,0),(.918,-.025,-.72),(.926,-.038,-3.3))
                        if d>0 else curve((.16,-.013,.16),(.30,.005,0),(.44,-.009,-.224),
                                           (.58,-.049,-.34),(.606,-.063,-1.7)))

    def plan(self,u):
        if u<=.74:
            x = self.x*u/.74
            slope = tan(self.a)*u/.74
            return x,self.tip-x*slope/2,atan(slope)
        angle = mix(self.a,self.b,(u-.74)/.40)
        return (self.x+self.r*(sin(angle)-sin(self.a)),self.z+self.r*(cos(angle)-cos(self.b)),angle)

    def point(self,u,y,depth=0):
        x,z,a = self.plan(u)
        fade = smooth((u-.83)/.31)
        t = (y-.166)/(belt(self.s)-.166)
        inset = side(self.s,t).x-width(self.s)
        # Translate the crown of the profile up the wing as the lamp sweeps up.
        lift = self.height(u,len(self.levels)-1)-self.levels[-1]
        local = y-lift*smooth((y-(.76 if self.d>0 else .36))/(.105 if self.d>0 else .22))
        profile = self.profile(local)
        if self.d>0 and local>.837:
            # From the last quarter metre of arc, roll the projecting crest
            # back onto the shoulder. Keep the lamp aperture fixed.
            flat = -.033-.015*smooth((local-.889)/.037)
            profile = mix(profile,flat,smooth((u-.887)/.235))
        off = mix(profile,inset,fade)
        # Recess along the local inward normal, including on the sides.
        return V((x+(off-depth)*sin(a)+fade*inset*(1-sin(a)),y,self.d*(z+((1-fade)*off-depth)*cos(a))))

    def height(self,u,j):
        rear = self.d>0
        y = self.levels[j]
        bend = smooth((u-.64)/.50)
        if rear:
            y += [.12,.061,.012,.03,.025,.02,.018,.016,.017,.024,.044,.086,
                  -.018,-.022,-.024,-.034,-.04,-.048,-.053,-.053][j]*bend
            join = [.323,.342,.36,.434,.449,.476,.515,.555,.603,.642,.674,.708,
                    .779,.79,.799,.81,.82,.83,.84,belt(self.s)]
        else:
            y += [.052,.049,.044,.052,.044,.044,.047,.060,.093,.095,.099,.106][j]*bend
            join = [.231,.27,.325,.36,.47,.488,.509,.532,.679,.716,.74,belt(self.s)]
        y = mix(y,join[j],smooth((u-.96)/.18))
        if rear:
            if j==0:
                y = .153+.025*smooth((u-.39)/.10)+.145*smooth((u-.46)/.207)
                y += .005*sin(pi*smooth((u-.667)/.473))
            if j==1: y = .266+.076*smooth((u-.465)/.202)
        # Pinch the opening to a swept tip facing out along the wing.
        if rear and j==11: y += .032*smooth((u-1)/.10)*smooth((1.14-u)/.04)
        if not rear and j==7: y += .091*smooth((u-.932)/.17)*smooth((1.14-u)/.04)
        if not rear and j==8: y -= .012*smooth((u-.95)/.15)*smooth((1.14-u)/.04)
        return y

    def shell(self):
        rear = self.d>0
        us = [0,.068,.14,.204,.257,.293,.311,.335,.37,.407,.457,.5,.534,.561,.59,.62,
              .676,.68,.684,.74]+seq(.74,1.14,20)[1:]
        def station(i,j):
            u = us[i]
            if not rear:
                if j in range(1,5):
                    u += [.022,.009,-.028,-.076][j-1]*smooth(u/.534)*(1-smooth((u-.59)/.23))
                if j in (6,9) and 9<=i<=15:
                    u = [.382,.388,.396,.412,.448,.513,.60][i-9]
                if j in (7,8) and 9<=i<=15:
                    u = [.407,.410,.419,.432,.448,.513,.60][i-9]
            # Narrow the shut line gently toward the nose and tail.
            if i<25 and j>=(12 if rear else 8):
                seam = .591 if rear else .605
                target = (u*(seam-.004)/.676 if i<=16 else seam if i==17 else
                          mix(seam+.004,us[25],(i-18)/7))
                u = mix(u,target,smooth((j-(12 if rear else 8))/(7 if rear else 3)))
            return u
        rows = [[self.point(u,self.height(u,j)) for u in (station(i,j) for i in range(len(us)))]
                for j in range(len(self.levels))]
        if not rear:
            # A slim centre opening on the same grid as the two lamps.
            # Sample both quarter rounds of the inboard lamp corners.
            for j,h,sgn in [(7,.495,1),(8,.547,-1)]:
                for i in range(9):
                    rows[j][i] = self.point(us[i],h+sgn*.008*smooth(us[i]/.335))
                for i,offset in enumerate([.041,.025,.012,.003,0],9):
                    rows[j][i] = self.point(station(i,j),self.levels[j]+sgn*offset)
        normals = []
        for j,row in enumerate(rows):
            ns = []
            for i,p in enumerate(row):
                u = station(i,j)
                tangent = (self.point(u+.0002,p.y)-self.point(u-.0002,p.y))
                up = self.point(u,p.y+.0002)-self.point(u,p.y-.0002)
                n = tangent.cross(up).normalized()
                if not i: n.x=0
                if i==len(us)-1: n = skin_normal(self.s,(p.y-.166)/(belt(self.s)-.166))*self.d
                if j==len(rows)-1:
                    n = (n+Y*(.16*self.d*smooth((u-.97)/.11)*smooth((1.14-u)/.04))).normalized()
                ns.append(n)
            normals.append(ns)
        def field(lo,hi,j,k,part='paint',c=WHITE):
            patch(part,[r[lo:hi+1] for r in rows[j:k+1]],self.d,c,
                  normals=[r[lo:hi+1] for r in normals[j:k+1]])
        def pocket(lo,hi,j,k,depth,cover=False,base='matte'):
            a = [r[lo:hi+1] for r in rows[j:k+1]]
            # A consistent wall depth, independent of the vertical rake.
            b = [[V((p.x-depth*sin(self.plan(station(i,h))[2]),p.y,p.z-self.d*depth*cos(self.plan(station(i,h))[2])))
                  for i,p in enumerate(r,lo)] for h,r in enumerate(a,j)]
            if cover:
                # A continuous chamfer stands 4 mm proud. Its inside edge
                # carries the lens and runs back into the housing wall.
                lip=[]
                for h,r in enumerate(a,j):
                    line=[]
                    for i,p in enumerate(r,lo):
                        u = station(i,h)
                        inset = .004 if h==j else -.004
                        du = -.004*smooth((i-hi+2)/2)
                        if lo: du += .004*smooth((lo+4-i)/4)
                        line.append(self.point(u+du,p.y+inset,-.004))
                    lip.append(line)
                for l,m in [(a[0],lip[0]),(lip[1],a[1]),([r[-1] for r in a],[r[-1] for r in lip])]:
                    patch('gloss',[l,m],self.d,0x444653)
                if lo: patch('gloss',[[r[0] for r in lip],[r[0] for r in a]],self.d,0x444653)
                a = lip
                patch('lens',a,self.d)
            patch('gloss' if cover else base,b,self.d,0x151522)
            for l,m in [(a[0],b[0]),(b[-1],a[-1]),([r[-1] for r in a],[r[-1] for r in b])]:
                patch('gloss',[l,m],self.d,0x292837)
            if lo: patch('gloss',[[r[0] for r in b],[r[0] for r in a]],self.d,BLACK)
        if rear:
            field(0,39,0,2,'gloss',BLACK)
            field(0,39,2,4)
            field(6,39,4,8)
            edge = [r[:7] for r in rows[4:9]]
            seat = [[V((x,y,2.088)) for x in [0,.056,.112,.166,.212,.232,.248]]
                    for y in [.399,.437,.476,.515,.553]]
            patch('matte',seat,Z,RUBBER)
            for i in [0,4]: patch('paint',[edge[i],seat[i]],1 if not i else -1)
            patch('paint',[[r[-1] for r in edge],[r[-1] for r in seat]],1)
            field(0,39,8,11)
            pocket(0,37,11,12,.088,True)
            field(37,39,11,12)
            field(0,39,12,len(rows)-1)
        else:
            field(0,39,0,1)
            pocket(0,12,1,4,.09)
            field(12,15,1,4)
            pocket(15,24,1,4,.079)
            field(24,39,1,4)
            field(0,39,4,7)
            pocket(0,7,7,8,.029,base='gloss')
            field(7,9,7,8)
            self.blade('metal',[(.021*sin(t),.518,.518+.020*cos(t)) for t in seq(0,1.52,8)],
                       .005,.028,SILVER)
            self.blade('metal',[(0,.506,.512),(.034,.506,.512),(.038,.508,.51)],.005,.028,SILVER)
            pocket(9,37,7,8,.079,True)
            field(37,39,7,8)
            field(0,39,8,len(rows)-1)
        self.lights()
        self.edge_normals = [n*self.d for n in normals[-1]]
        return rows[0],rows[-1]

    def blade(self,part,profile,depth,thick,c=WHITE,join=None):
        d = self.d
        face,back = [[[self.point(p[0],p[k],h) for p in profile] for k in (1,2)]
                     for h in (depth,depth+thick)]
        patch(part,face,d,c)
        for i in [0,1]:
            wall = 0x813043 if d>0 else 0x999eae
            end = -1 if i==join else None
            patch('gloss',[face[i][:end],back[i][:end]],-d if not i else d,wall if part in ('stop','lamp') else BLACK)
        for i in ([0,-1] if profile[0][0] else [-1]):
            patch('metal',[[row[i] for row in plane] for plane in [face,back]],d if not i else -d,0x686475)

    def lights(self):
        if self.d<0:
            sweep = curve((.451,.523,.23),(.62,.543,.069),(.72,.554,.165),
                          (.9,.595,.222),(1,.61,.163),(1.085,.639,.445))
            profile = []
            for t in seq(0,1,40):
                u = mix(.451,1.085,t)
                w = .0008+.008*sin(pi*t)**.73
                profile.append((u,sweep(u)-w,sweep(u)+w))
            self.blade('lamp',profile,.009,.073)
            for i in range(3):
                self.projector(.535+.081*i,.496+.006*i)
            self.intakes()
            return
        self.blade('stop',[(.145,.778,.781),(.304,.773,.792),(.51,.776,.806),(.68,.781,.812),
                    (.74,.782,.811),(.8,.783,.81),(.86,.782,.807),(.91,.781,.804),(.96,.778,.801),
                    (1,.77,.795),(1.035,.760,.784),(1.085,.755,.765)],.012,.079,join=0)
        self.blade('stop',[(.548,.681,.685),(.683,.682,.698),(.74,.689,.708),(.8,.699,.72),
                    (.86,.712,.734),(.91,.725,.748),(.96,.738,.761),(1,.744,.764),
                    (1.035,.744,.760),(1.085,.748,.755)],.012,.079,0xf5f5f5,join=1)
        for i in range(3):
            x=.404+i*.103
            y=.699+i*.009
            self.blade('stop',[(x,y,y+.003),(x+.063,y+.015,y+.063),(x+.091,y+.059,y+.064)],
                  .038-i*.004,.062,0xd4d4d4)
        for i in range(8):
            x = .277+.031*i
            self.blade('metal',[(x,.664,.675),(x+.019,.666,.676)],.074,.019,0x73324a)
        self.blade('gloss',[(.536,.392,.412),(.692,.394,.43),(.775,.411,.439),(.851,.428,.454)],-.009,.021,0x301c29)
        self.blade('metal',[(.565,.399,.406),(.699,.405,.42),(.775,.419,.43),(.832,.433,.445)],-.012,.009,0xc22336)
        for y in [.417,.535]:
            tube('metal',[(.235,y,2.081),(.235,y,2.095)],.006,0x878386,8)
        # SORA sunset: a half disc above a short, detached horizon.
        self.blade('metal',[(.048*sin(t),.745,.745+.048*cos(t)) for t in seq(0,1.51,12)],.039,.054,SILVER)
        self.blade('metal',[(0,.722,.734),(.076,.722,.734),(.087,.726,.73)],.039,.054,SILVER)

    def projector(self,u,y):
        centre = self.point(u,y,.023)
        def ring(r,z):
            return [centre+V((r*cos(a),r*sin(a),z)) for a in seq(0,2*pi,20)[:-1]]
        # Rolled barrel, dark bore and a convex light recessed behind the rim.
        mouth,inner = ring(.025,0),ring(.0195,-.001)
        seat = ring(.018,.012)
        patch('gloss',[ring(.026,.063),mouth],-1,BLACK,cycle=True)
        patch('gloss',[mouth,inner],-1,0x585666,cycle=True)
        patch('gloss',[inner,seat],-1,0x0c0c14,cycle=True)
        patch('lamp',[seat,ring(0,.008)],-1,0xe5e5e5,cycle=True)

    def intakes(self):
        for i in range(6):
            x = .04+.071*i
            block('matte',(x,.31,-2.131),(.009,.211,.059),0x323340)
        for i in range(6):
            y = .221+i*.034
            half = .575-.021*i
            rows = [[self.point(u,y+dy,depth) for u in seq(0,half,8)]
                    for dy,depth in [(0,.098),(0,.039),(.01,.039),(.01,.098)]]
            for j in range(3): patch('gloss',rows[j:j+2],-1,0x31303d)
        for i in range(4):
            rows = [[self.point(u,.241+i*.05+dy+.042*smooth((u-.64)/.5),depth)
                     for u in seq(.60,.833,6)]
                    for dy,depth in [(0,.083),(.003,.026),(.017,.024),(.02,.083)]]
            patch('gloss',rows,-1,0x39394a)
        split = [[self.point(u,y+.045*smooth((u-.68)/.44),h) for u in seq(0,1.14,26)]
                 for y,h in [(.191,.116),(.18,-.034),(.166,-.044),(.139,-.04),(.13,.121)]]
        for j in range(5): patch('gloss',[split[j],split[(j+1)%5]],1,BLACK)
        patch('gloss',[[r[-1] for r in split[:3]],[r[-1] for r in split[4:1:-1]]],X,BLACK)

def exhaust():
    def ring(z,r):
        return [(.69+r*cos(a),.23+r*sin(a),z) for a in seq(0,2*pi,32)[:-1]]
    # Blend the inboard edge of the valance into the back of the outlet.
    # effects.js hangs its flames at x .69, y .23.
    socket = [V((x-.069,y+.052,1.885)) for x,y,z in ring(1.955,.074)]
    patch('gloss',[socket,ring(1.955,.084)],1,BLACK,cycle=True)
    patch('gloss',[socket,[(.621,.282,1.885)]*len(socket)],-1,BLACK,cycle=True)
    # Only the tip is bright: from the side the rest hangs dark under the bumper.
    patch('matte',[ring(1.955,.084),ring(2.085,.084)],1,0x15151b,cycle=True)
    for prof,c in [([(2.085,.084),(2.173,.079),(2.18,.075)],0x8e8996),
                   ([(2.18,.075),(2.18,.064),(2.173,.061)],SILVER),
                   ([(2.173,.061),(2.136,.061),(2.04,.056)],0x171420)]:
        patch('metal',[ring(*r) for r in prof],1,c,cycle=True)
    patch('matte',[ring(2.128,.062),ring(2.128,0)],1,0x0b0910,cycle=True)
    for x in [.092,.27,.469]:
        h = .319+.029*x
        profile = [(1.89,.165),(2.105,.121),(2.171,.167),(2.162,h-.015),(2.116,h),(1.89,.28)]
        for sign in [-1,1]:
            patch('gloss',[[(x+.012*sign,y,z) for z,y in profile[:3]],
                           [(x+.012*sign,y,z) for z,y in profile[5:2:-1]]],X*sign,BLACK)
        patch('gloss',[[(u,y,z) for z,y in profile] for u in [x-.012,x+.012]],-1,0x404052,cycle=True)
    End(1).blade('gloss',[(0,.323,.35),(.44,.327,.357),(.54,.312,.354),(.58,.314,.35),
                        (.63,.32,.346),(.687,.323,.34),(.74,.325,.335),(.79,.328,.331)],-.039,.087,0x242531)

def spin(part,profile,colour,n=40):
    rows = [[(x,r*cos(a),r*sin(a)) for a in seq(0,2*pi,n)[:-1]] for x,r in profile]
    patch(part,rows,1,colour,cycle=True,mirror=False)

def wheel():
    bronze,edge,shadow = 0xc48147,0xf5c17f,0x714832
    # Positive x faces out. Cross section goes up the inside wall, across the
    # tread and down the letter band to the bead.
    tread = [(-.131,.264),(-.135,.306),(-.131,.331),(-.123,.347),(-.107,.357),(-.094,.36)]
    for x in [-.065,0,.065]:
        tread.extend([(x-.007,.36),(x-.005,.35),(x+.005,.35),(x+.007,.36)])
    tread.extend([(.094,.36),(.11,.355),(.124,.345),(.133,.326),(.135,.30),(.134,.29),
                  (.131,.287),(.131,.268)])
    spin('tyre',tread,lambda j,i:0x101017 if j in [7,8,11,12,15,16] else 0x24242c,48)
    spin('rim',[(.13,.273),(.136,.271),(.137,.263),(.135,.259)],edge,48)
    spin('rim',[(.135,.259),(.11,.256),(.103,.251),(.092,.251),(-.122,.251)],bronze,48)
    spin('rim',[(-.122,.251),(-.132,.254),(-.132,.271)],shadow,48)
    spin('rim',[(.04,.073),(.088,.076),(.096,.065),(.096,.027)],bronze,30)
    spin('rim',[(.096,.027),(.101,.025),(.101,0)],0x443335,24)
    spin('brake',[(.013,.217),(.04,.217)],0x73717a,40)
    spin('brake',[(.04,.217),(.04,.194)],0xb1aaa5,40)
    spin('brake',[(.04,.194),(.04,.19)],0x6a6770,40)
    spin('brake',[(.04,.19),(.04,.099),(.052,.085),(.052,.042)],
         lambda j,i:0x575360 if j>1 else 0xa39b98,40)
    spin('brake',[(.013,0),(.013,.217)],0x77737d,40)
    # Six concave bifurcated spokes, with a planed highlight on each branch.
    for a in seq(0,2*pi,6)[:-1]:
        radial = Y*cos(a)+Z*sin(a)
        across = X.cross(radial)
        def spoke(profile):
            def row(r,offset,w,x):
                p = radial*r+across*offset+X*x
                return [p+across*(w*f)-X*h for f,h in
                        [(-1,.035),(-1,.008),(-.67,.001),(.54,0),(1,.007),(1,.035)]]
            grid = [row(*v) for v in profile]
            for i in [0,1,3,4,5]:
                patch('spokes',[[r[i],r[(i+1)%6]] for r in grid],-1,
                      [shadow,edge,bronze,bronze,shadow,shadow][i],mirror=False)
            patch('spokes',[r[2:4] for r in grid],-1,bronze,mirror=False)
        spoke([(.06,0,.028,.088),(.106,.002,.023,.106),(.153,.009,.017,.127)])
        for k in [-1,1]:
            spoke([(.132,.006,.014,.116),(.187,.017+k*.026,.012,.135),(.263,.028+k*.061,.016,.119)])
        hub = .045*(radial*cos(pi/6)+across*sin(pi/6))
        for x,r,l,col in [(.095,.012,.101,0x3e3030),(.1,.008,.109,SILVER)]:
            ring = [hub+r*(Y*cos(t)+Z*sin(t)) for t in seq(0,2*pi,6)[:-1]]
            patch('rim',[[p+X*x for p in ring],[p+X*l for p in ring]],1,col,cycle=True,mirror=False)
            patch('rim',[[p+X*l for p in ring],[hub+X*l]*6],1,col,cycle=True,mirror=False)
    # Fixed caliper, on the trailing edge.
    for x,r,w,j,c in [(.006,.193,.101,.185,0xd94728),(.058,.191,.009,.124,0xfa6234),
                      (.063,.191,.006,.072,0x77202a)]:
        block('brake',(x,.004,r),(w,j,.065 if w>.01 else .03),c,mirror=False)

def refine(name,splits,conform=False):
    # Split long edges for the occlusion field without changing the surface.
    limit = .152 if name=='paint' else .39 if name=='matte' else .32
    result = []
    def add(tri):
        p = [V(v[0]) for v in tri]
        lengths = [(p[i]-p[i-1]).length for i in range(3)]
        i = lengths.index(max(lengths))
        local = limit
        if name=='matte' and max(v.y for v in p)<.33:
            local = .72  # Underside of the floor
        if name=='paint':
            centre = (p[0]+p[1]+p[2])/3
            x,y,z = centre
            if abs(x)>.505 and z>1.99 and .373<y<.46:
                local = .044
        def edge(j):
            return tuple(sorted((tri[j-1][0],tri[j][0])))
        if conform:
            # Even a sub-pixel mismatch can let the sky through a rounded
            # midpoint. Carry the split across adjoining material boundaries.
            split = [j for j in range(3) if edge(j) in splits]
            if not split:
                result.append(tri)
                return
            i = max(split,key=lambda j:lengths[j])
        elif lengths[i]<=local or min(lengths)<min(.014,local*.17):
            result.append(tri)
            return
        else:
            splits.add(edge(i))
        a,b,c = tri[i-1],tri[i],tri[(i+1)%3]
        mid = (tuple((p[i]+p[i-1])*.5),tuple((V(a[1])+V(b[1])).normalized()),a[2])
        add((a,mid,c))
        add((mid,b,c))
    for tri in parts[name]: add(tri)
    parts[name] = result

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

def clearances(data):
    # Even the steered tyre fits inside a sphere of radius hypot(.36,.135).
    # Check the whole projected triangle at x > .58, including edge interiors.
    for name in BODY:
        p,_,_,f = data[name]
        tri = (p.astype(float)/10000)[f]
        for z in [F,R]:
            test = tri[(np.abs(tri[:,:,0]).max(axis=1)>.58) &
                       (tri[:,:,2].min(axis=1)<z+.48) & (tri[:,:,2].max(axis=1)>z-.48)]
            # The rolled painted lip and return sit outboard of the liner.
            limit = .47 if name=='matte' else .41
            for a,b,c in test:
                # The tub's back wall and the floor run inboard of the sweep.
                pts = []
                for v,w in [(a,b),(b,c),(c,a)]:
                    if abs(v[0])>.58: pts.append(v)
                    if (abs(v[0])>.58)!=(abs(w[0])>.58):
                        pts.append(v+(w-v)*((.58-abs(v[0]))/(abs(w[0])-abs(v[0]))))
                if not pts: continue
                q = [V((v[1]-.36,v[2]-z)) for v in pts]
                signs = [v.cross(q[i-1]) for i,v in enumerate(q)]
                assert not (min(signs)>0 or max(signs)<0), (name,'wheel centre',a,b,c)
                for i,v in enumerate(q):
                    d = q[i-1]-v
                    h = min(1,max(0,-v.dot(d)/(d.length_squared or 1)))
                    assert (v+d*h).length>=limit, (name,z,limit,a,b,c)

def check(data):
    def points(names):
        return np.concatenate([data[n][0] for n in names])/10000
    p = points(BODY)
    lo,hi = p.min(axis=0),p.max(axis=0)
    assert -2.24<=lo[2]<=-2.18 and 2.14<=hi[2]<=2.20
    assert .11<=lo[1]<=.16 and 1.24<=hi[1]<=1.32
    assert max(-lo[0],hi[0])<=1.14
    hips = p[(p[:,2]>1)&(p[:,2]<1.7)]
    assert 2.04<=np.ptp(hips[:,0])<=2.12
    assert [p for d,z,p in AXLES]==[(x,.36,z) for x in (-.90,.90) for z in (-1.40,1.37)]
    tyre = points(['tyre'])
    assert tyre[:,0].min()==-.135 and tyre[:,0].max()==.135
    assert abs(np.linalg.norm(tyre[:,1:],axis=1).max()-.36)<.0001
    tips = points(['metal'])
    for side in (-1,1):
        end = tips[(tips[:,2]==2.18)&(tips[:,0]*side>0)]
        assert len(end)>=32 and np.allclose(end[:,:2].mean(axis=0),[side*.69,.23])
        assert np.linalg.norm(end[:,:2]-[side*.69,.23],axis=1).min()>=.05
    assert sum(len(data[k][3])*(4 if k in WHEEL else 1) for k in parts)<=60000
    assert sum(len(data[k][3]) for k in WHEEL)<=5000
    for k,(p,n,c,f) in data.items():
        assert 0<len(p)<=65535 and f.max()<len(p),k
        assert np.max(abs(np.linalg.norm(n/32767,axis=1)-1))<.00004,k
        a,b,d = (p.astype(float)[f]).transpose(1,0,2)
        face = np.cross(b-a,d-a)
        assert np.all(np.linalg.norm(face,axis=1)>0),k
        assert np.all((face[:,None]*n[f]).sum(axis=2)>0),k
        assert len(set(tuple(sorted(map(tuple,t))) for t in p[f]))==len(f),k
    clearances(data)
    # Sample the insides as well. A missing tub should fail like a low one.
    liners = tree(data,['matte'])
    for d,z,centre in AXLES:
        for x in [.60,.75,.9]:
            ceiling = liners.ray_cast((d*x,.36,z),Y,.53)[0]
            assert ceiling and ceiling.y>=.82,(centre,x)
        lip = tree(data,['paint']).ray_cast((d*1.03,.36,z),Y,.5)[0]
        assert lip and .77<=lip.y<=.815,centre
    lamps = tree(data,['lens'])
    tail = lamps.ray_cast((.68,.765,2.4),-Z,.5)[0]
    assert tail and tail.z>2 and tree(data,['stop']).ray_cast((.68,.79,2.35),-Z,.4)[0]
    # A side view must see the actual light through the lens on each end.
    skin = tree(data,['paint','gloss','matte'])
    for name,height,z in [('lamp',.63,-1.98),('stop',.757,1.924)]:
        light = tree(data,[name])
        def visible(y,z):
            start = (1.3,y,z)
            cover = lamps.ray_cast(start,-X,.5)[3]
            blade = light.ray_cast(start,-X,.5)[3]
            wall = skin.ray_cast(start,-X,.5)[3]
            return cover and blade and cover<blade<(wall or .5)
        assert any(visible(height+i*.004,z+j*.005)
                   for i in range(-4,5) for j in range(-12,13)), name
    for a,b in [('glass','matte'),('lens','lamp'),('lens','stop'),('spokes','brake')]:
        assert not tree(data,[a]).overlap(tree(data,[b])), (a,b)
    seat = tree(data,['matte','gloss','paint','metal'])
    for x in [-.22,0,.22]:
        for y in [.4085,.476,.5435]:
            assert abs(seat.ray_cast((x,y,2.25),-Z,.3)[0].z-2.088)<.0001
    return [round(v,5) for v in tail]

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

def write():
    splits = set()
    for part in ['paint','gloss','metal','matte']: refine(part,splits)
    for part in BODY: refine(part,splits,True)
    data = {part:pack(part) for part in parts}
    occlude(data)
    for k,(p,n,c,f) in data.items():
        # AO can quantise two different shades to the same byte.
        _,keep,inverse = np.unique(np.hstack((p,n,c)),axis=0,return_index=True,return_inverse=True)
        data[k] = p[keep],n[keep],c[keep],inverse.reshape(-1)[f].astype('<u2')
    tail = check(data)
    lines = ['// Generated by tools/car-coupe.blender.py, do not edit. Base64 little-endian triples:',
             '// position i16 (0.1 mm), normal i16 / 32767, color u8 sRGB, index u16 CCW. Y up, nose -Z.',
             "'use strict';",'const coupe={',f' tail:{tail},plate:[0.476,2.088,0],']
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
    file = ROOT/'car-coupe.js'
    assert len(buf)<=1200000
    file.write_bytes(buf)
    return file

def blender(v):
    x,y,z = v
    return V((x,-z,y))

def material(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = True
    tree = mat.node_tree
    bs = tree.nodes.get('Principled BSDF').inputs
    col = tree.nodes.new('ShaderNodeVertexColor')
    col.layer_name = 'tint'
    tint = {'paint':(.009,.294,.31),'glass':(.009,.015,.029),'lens':(.09,.11,.15),
            'lamp':(.75,.91,1),'stop':(1,.002,.033)}.get(name,(1,1,1))
    mul = tree.nodes.new('ShaderNodeMixRGB')
    mul.name = 'Finish'
    mul.blend_type = 'MULTIPLY'
    mul.inputs[0].default_value = 1
    tree.links.new(col.outputs[0],mul.inputs[1])
    mul.inputs[2].default_value = (*tint,1)
    tree.links.new(mul.outputs[0],bs['Base Color'])
    if name in ['stop','lamp']:
        tree.links.new(mul.outputs[0],bs['Emission Color'])
        bs['Emission Strength'].default_value = 3.2 if name=='stop' else 6
    bs['Roughness'].default_value = .59 if name in ('matte','tyre') else .24
    if name in ('metal','rim','spokes','brake'): bs['Metallic'].default_value = .76
    if name in ['glass','lens']:
        mat.surface_render_method = 'BLENDED'
        bs['Alpha'].default_value = .55 if name=='glass' else .15
        bs['Roughness'].default_value = .12
    if name=='paint':
        bs['Metallic'].default_value = .39
        bs['Coat Weight'].default_value = .55
        bs['Coat Roughness'].default_value = .13
    return mat

def unpack(file):
    for line in file.read_text().splitlines():
        if 'vertices:' not in line: continue
        name = line.strip().split(':')[0]
        p,n,c,f = [np.frombuffer(base64.b64decode(b),dtype=d).reshape(-1,3)
                   for b,d in zip(re.findall("'([^']*)'",line),['<i2','<i2','u1','<u2'])]
        if not len(f): continue
        mat = material(name)
        rgb = c.astype(float)/255
        rgb = np.where(rgb<.04045,rgb/12.92,((rgb+.055)/1.055)**2.4)
        for side in ([1,-1] if name in WHEEL else [1]):
            scale = np.array([side,1,1])
            mesh = bpy.data.meshes.new(name)
            mesh.from_pydata([blender(v) for v in p*scale/10000],[],f[:,::side].tolist())
            mesh.polygons.foreach_set('use_smooth',[True]*len(f))
            mesh.normals_split_custom_set_from_vertices([blender(v) for v in n*scale/32767])
            layer = mesh.color_attributes.new(name='tint',type='FLOAT_COLOR',domain='POINT')
            layer.data.foreach_set('color',np.c_[rgb,np.ones(len(p))].astype('f').ravel())
            mesh.materials.append(mat)
            for centre in ([p for d,z,p in AXLES if d==side] if name in WHEEL else [(0,0,0)]):
                ob = bpy.data.objects.new(name,mesh)
                bpy.context.collection.objects.link(ob)
                ob.location = blender(centre)

def studio(scene):
    world = scene.world
    world.use_nodes = True
    nodes,links = world.node_tree.nodes,world.node_tree.links
    bg = nodes.get('Background')
    bg.inputs[1].default_value = .85
    xyz = nodes.new('ShaderNodeSeparateXYZ')
    links.new(nodes.new('ShaderNodeTexCoord').outputs['Generated'],xyz.inputs[0])
    remap = nodes.new('ShaderNodeMath')
    remap.operation = 'MULTIPLY_ADD'
    links.new(xyz.outputs[2],remap.inputs[0])
    remap.inputs[1].default_value = .5
    remap.inputs[2].default_value = .5
    ramp = nodes.new('ShaderNodeValToRGB')
    stops = ramp.color_ramp.elements
    stops[0].color = (.055,.042,.08,1)
    stops[1].color = (.26,.39,.68,1)
    for pos,c in [(.49,(.13,.1,.17)),(.514,(3.4,2.4,1.9)),(.56,(1.6,1.38,1.6)),(.68,(.61,.8,1.18))]:
        stops.new(pos).color = (*c,1)
    links.new(remap.outputs[0],ramp.inputs[0])
    strength = nodes.new('ShaderNodeMath')
    strength.operation = 'MULTIPLY_ADD'
    links.new(nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray'],strength.inputs[0])
    strength.inputs[1].default_value = -.64
    strength.inputs[2].default_value = .95
    links.new(strength.outputs[0],bg.inputs[1])
    links.new(ramp.outputs[0],bg.inputs[0])
    def light(kind,p,e,col,size):
        bpy.ops.object.light_add(type=kind,location=blender(p))
        ob = bpy.context.object
        ob.rotation_euler = (-ob.location).to_track_quat('-Z','Y').to_euler()
        ob.data.energy,ob.data.color = e,col
        if kind=='SUN': ob.data.angle = .13
        else:
            ob.data.shape = 'RECTANGLE'
            ob.data.size,ob.data.size_y = size,.85
    light('SUN',(4,2,2),3.7,(1,.63,.39),0)
    light('AREA',(-3,4,-1),510,(.79,.88,1),6)
    light('AREA',(1,5,1),360,(1,.9,.81),5)
    # A contact shadow on the studio floor, separate from the car meshes.
    mesh = bpy.data.meshes.new('floor')
    xs,ys = [-100]+seq(-3,3,100)+[100],[-100]+seq(-4,4,126)+[100]
    w = len(xs)
    mesh.from_pydata([(x,y,-.001) for y in ys for x in xs],[],
                     [(i,i+1,i+1+w,i+w) for i in range(w*(len(ys)-1)) if i%w<w-1])
    layer = mesh.color_attributes.new(name='tint',type='FLOAT_COLOR',domain='POINT')
    for j,vert in enumerate(mesh.vertices):
        x,y,_ = vert.co
        strength = 1-.89*exp(-((x/1.065)**6+(y/2.09)**8))
        for z in [F,R]:
            strength *= 1-.99*exp(-((abs(x)-.9)/.261)**2-((y+z)/.343)**2)
        layer.data[j].color = (.091*strength,.084*strength,.115*strength,1)
    floor = bpy.data.objects.new('floor',mesh)
    bpy.context.collection.objects.link(floor)
    mat = material('floor')
    bs = mat.node_tree.nodes.get('Principled BSDF').inputs
    bs['Roughness'].default_value = .82
    bs['Specular IOR Level'].default_value = .04
    mesh.materials.append(mat)
    return floor

def preview(file,dest,only):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.eevee.taa_render_samples = 32
    sc.render.resolution_x,sc.render.resolution_y,sc.render.resolution_percentage = 960,540,100
    sc.render.image_settings.file_format = 'PNG'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    unpack(file)
    floor = studio(sc)
    bpy.ops.object.camera_add()
    cam = sc.camera = bpy.context.object
    cam.data.clip_start = .025
    target = (0,.61,0)
    # Inspect reflections at grazing angles before the regular beauty shots.
    paint = bpy.data.materials['paint'].node_tree.nodes
    surface = paint.get('Principled BSDF').inputs
    colour = paint['Finish'].inputs[2]
    original = tuple(colour.default_value)
    close = [
        ('diffuser',(1.66,.35,3.37),(.66,.32,2.073),42),
        ('rear-edge',(2.77,.35,1.6),(.89,.34,1.89),35),
        ('profile',(2.95,.89,1.65),(.88,.81,1.92),29),
        ('valance',(2.56,.36,2.21),(.87,.285,1.94),38),
        ('lip',(2.37,1.01,2.37),(.82,.823,2.02),35),
        ('arch',(2.50,.46,1.48),(.94,.38,1.36),55),
        ('front-arch',(-2.51,.49,-1.62),(-.95,.36,-1.39),54),
        ('scoop',(2.61,.44,.78),(.923,.393,.24),38),
        ('projector',(-1.27,.727,-3.04),(-.677,.563,-2.083),40),
        ('slot',(.43,.849,-3.72),(0,.55,-2.12),66),
        ('covers',(1.29,.908,3.15),(.636,.74,2.069),46)]
    for name,p,aim,angle in close+[('chrome-'+n,p,q,a) for n,p,q,a in close]+[
        ('chrome',(3.7,1.27,4.52),(0,.64,.19),50),
        ('chrome-front',(-3.56,1.17,-4.59),(0,.595,-.22),50),
        ('chrome-side',(5.8,1.45,.17),target,52),
        ('chrome-tail',(1.43,.97,3.54),(.43,.64,2),58),
        ('rear-right',(2.48,.53,3.54),(.68,.57,1.67),61),
        ('rear-left',(-2.87,.49,2.77),(-.74,.54,1.63),61),
        ('front-right',(2.87,.45,-2.77),(.74,.49,-1.62),61),
        ('front-left',(-2.51,.49,-3.55),(-.69,.55,-1.69),61),
        ('side',(6,1,0),target,50),('rear34',(3.1,1.7,4.6),target,55),
        ('front34',(-3.2,1.35,-4.7),target,55),('rear',(0,1,6.2),target,39),
        ('front',(0,.95,-6.4),target,39),('chase',(0,2.38,7.5),(0,.6,-6),54),
        ('top',(0,7,0),(0,0,0),45),('tail',(1.31,1.02,3.04),(.61,.752,2.07),49),
        ('head',(-1.24,.97,-3.11),(-.643,.56,-2.09),47),('wheel',(2.58,.65,1.97),(.91,.36,R),48),
        ('cabin',(.27,2.08,2.7),(0,.84,.59),47),
        ('outline-side',(6,.63,0),target,50),('outline-rear',(0,.63,6),target,39)]:
        if only and name not in only: continue
        chrome = name.startswith('chrome')
        colour.default_value = (.77,.8,.83,1) if chrome else original
        surface['Metallic'].default_value = 1 if chrome else .39
        surface['Roughness'].default_value = .05 if chrome else .24
        surface['Coat Weight'].default_value = 0 if chrome else .55
        cam.location = blender(p)
        cam.rotation_euler = (blender(aim)-cam.location).to_track_quat('-Z','Y').to_euler()
        cam.data.lens = 18/tan(radians(angle)/2)*(9/16 if name=='chase' else 1)
        if name=='top': cam.rotation_euler.z = -pi/2
        if name.startswith('outline'):
            cam.data.type = 'ORTHO'
            cam.data.ortho_scale = 5.2 if name=='outline-side' else 2.85
            floor.hide_render = True
            sc.view_settings.view_transform = 'Standard'
            sc.view_settings.look = 'None'
            bg = sc.world.node_tree.nodes.get('Background')
            sc.world.node_tree.links.clear()
            sc.world.node_tree.links.new(bg.outputs[0],sc.world.node_tree.nodes.get('World Output').inputs[0])
            bg.inputs[0].default_value = (1,1,1,1)
            bg.inputs[1].default_value = 2
            for m in bpy.data.meshes:
                if not m.materials: continue
                tree = m.materials[0].node_tree
                black = tree.nodes.new('ShaderNodeEmission')
                black.inputs[1].default_value = 0
                tree.links.new(black.outputs[0],tree.nodes.get('Material Output').inputs['Surface'])
        sc.render.filepath = str((ROOT/dest/(name+'.png')).resolve())
        bpy.ops.render.render(write_still=True)

body()
wheel()
output = write()
if '--preview' in args:
    i = args.index('--preview')
    preview(output,args[i+1],args[i+2:])
