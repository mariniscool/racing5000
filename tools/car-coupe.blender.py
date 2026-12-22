# SORA fastback. blender -b --factory-startup -t 4 --python tools/car-coupe.blender.py
# Append -- --preview scratch/preview to inspect the actual packed meshes.
import bpy, sys, base64, re
from math import sin, cos, pi, sqrt, exp, radians, tan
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
def wrap(x,s):
    depth = .135*max(0,(-s-1.88)/.319) - .132*max(0,(s-1.85)/.305)
    return s + depth*(x/width(s))**4

def side(s,t):
    # t runs from the rocker to the shoulder. A hollow underneath the belt
    # washes out as the surface turns into the wheel surrounds.
    waist = exp(-((s+.03)/.845)**4)
    x = width(s)-(.044+.065*smooth((abs(s)-1.9)/.26))*(1-t)**3 - waist*(.049*sin(pi*t)**2+.03*(1-t))
    rake = smooth((abs(s)-1.89)/.285) * (.078*(1-t)**2-.018*sin(pi*t))
    return V((x,mix(.166,belt(s),t),wrap(x,s)+(-rake if s>0 else rake)))

def skin_normal(s,t):
    return (side(s,t+.001)-side(s,t-.001)).cross(side(s+.001,t)-side(s-.001,t)).normalized()

def flank(ss, bottom):
    ts = [0,.16,.34,.54,.73,.87,.96,1]
    def height(s,t): return mix(bottom(s),1,t)
    rows = [[side(s,height(s,t)) for t in ts] for s in ss]
    ns = [[skin_normal(s,height(s,t)) for t in ts] for s in ss]
    patch('paint',rows,X,normals=ns)

def flares(c):
    # Stationary, tangent normals at the cut. Rolled return then a separate
    # deep wheel tub. Vertical tails below axle height.
    arc = [(cos(a),sin(a)) for a in seq(pi,0,28)]
    lower = [.166,.26,.267,.285,.288,.291,.312]
    path = [(-1,(y-.36)/.478) for y in lower]+arc+[(1,(y-.36)/.478) for y in reversed(lower)]
    def edge(u,v,r=.478):
        s = c+r*u
        t = (.194+v*(r if v>=0 else .478))/(belt(s)-.166)
        return side(s,t)
    ss = [c+.478*u for u,v in arc]
    flank(ss, lambda s: (.194+sqrt(max(0,.478**2-(s-c)**2)))/(belt(s)-.166))
    def ring(r,d):
        return [V((mix(edge(u,v).x,1.046 if c==R else 1.037,d),
                   .36+v*(r if v>=0 else .478),c+u*r)) for u,v in path]
    patch('paint',[ring(.478,0),ring(.459,.56),ring(.448,.91),ring(.442,1)],X)
    def inner(x,r): return [V((x,.36+v*(r if v>=0 else .478),c+u*r)) for u,v in path]
    patch('paint',[ring(.442,1),inner(1.038,.437),inner(1.035,.435),inner(1.022,.435)],1)
    tub = [p-X*.037 for p in ring(.478,0)]
    patch('gloss',[inner(1.022,.435),tub],1,RUBBER)
    patch('matte',[tub,inner(.56,.478)],1,RUBBER)
    for i in [0,-1]:
        a,b = ring(.478,0)[i],tub[i]
        border = [a,ring(.459,.56)[i],ring(.448,.91)[i],ring(.442,1)[i],
                  inner(1.038,.437)[i],inner(1.035,.435)[i],inner(1.022,.435)[i],b]
        for j,k,l in tessellate_polygon([border]):
            patch('matte',[[border[j],border[k]],[border[l],border[l]]],-Y,RUBBER)
    for d in [-1,1]:
        s = c+d*.478
        patch('matte',[[V((.56,.158,s)),side(s,0)],[V((.56,.166,s)),side(s,0)]],-Z*d,RUBBER)
    # Back wall
    patch('matte',[[(.56,.166,c+.478*u) for u,v in arc],
                   [(.56,.36+.478*v,c+.478*u) for u,v in arc]],X,RUBBER)
    return ss

def doors():
    # The long sides of the gaps follow the door rake. Retain the skin
    # normals right up to each cut so it doesn't bend the reflected horizon.
    cuts = [-.922,-.84,-.785,-.758,-.755,-.752,-.73,-.68,-.58,-.48,-.38,-.29,-.21,
            -.162,-.124,-.07,0,.1,.23,.38,.49,.59,.63,.647,.65,.653,.673,.74,.81,.89,.892]
    rows,ns = [],[]
    for z in cuts:
        ys = [.166,.26,.267,.285,.288,.291,.312]+[mix(.36,belt(z),t) for t in [0,.16,.34,.54,.73,.87,.96,1]]
        data = []
        for y in ys:
            s = z+(.04*smooth((.53-y)/.28)*exp(-((z+.755)/.105)**4)
                   -.074*smooth((.655-y)/.36)*exp(-((z-.65)/.18)**4))
            s = mix(s,z,smooth((.291-y)/.05))
            if z in (cuts[0],cuts[-1]): s=z
            data.append((s,(y-.166)/(belt(s)-.166)))
        rows.append([side(*st) for st in data])
        ns.append([skin_normal(*st) for st in data])
    for j in range(len(rows)):
        for i in range(len(rows[j])):
            if (j in (4,24) and i>=4) or (i==4 and 4<=j<=24):
                rows[j][i] -= ns[j][i]*.006
    for j,k in [(0,3),(3,5),(5,23),(23,25),(25,len(rows)-1)]:
        for i,l in [(0,3),(3,5),(5,len(rows[0])-1)]:
            gap = (j in (3,23) and i>=3) or (i==3 and j==5)
            patch('matte' if gap else 'paint',[r[i:l+1] for r in rows[j:k+1]],1,
                  RUBBER if gap else WHITE,normals=[r[i:l+1] for r in ns[j:k+1]])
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

def panel(ss,deck):
    # Rolled-down shut lines around the bonnet and hatch.
    rows = [deck(s) for s in ss]
    w,n = len(rows[0]),len(rows)
    for j,k in [(0,1),(1,3),(3,n-4),(n-4,n-2),(n-2,n-1)]:
        for a,b in [(0,w-4),(w-4,w-2),(w-2,w-1)]:
            gap = (j in [1,n-4] and not a) or (a==w-4 and j not in [0,n-2])
            grid = [[p-Y*(.006 if (i==w-3 and 2<=h<=n-3) or
                    (h in [2,n-3] and i<=w-3) else 0)
                    for i,p in enumerate(rows[h]) if a<=i<=b] for h in range(j,k+1)]
            patch('matte' if gap else 'paint',grid,-1,RUBBER if gap else WHITE,
                  normals=[[-Y]*len(grid[0]) for r in grid] if gap else None)

def body():
    a,b = flares(F),flares(R)
    ends = [seq(NOSE,a[0],8),doors(),seq(b[-1],TAIL,8)]
    # Use the same stations at the bumper corners on both sides of the
    # shoulder. Even a small mismatch makes a pinhole in the silhouette.
    ends[0] = [NOSE]+seq(NOSE+.037,NOSE+.045,2)+ends[0][2:]
    ends[2] = ends[2][:-2]+seq(TAIL-.045,TAIL-.037,2)+[TAIL]
    furniture()
    for ss in ends[::2]:
        flank(ss,lambda s:.194/(belt(s)-.166))
        patch('paint',[[side(s,y/(belt(s)-.166)) for y in [0,.094,.194]] for s in ss],X,
              normals=[[skin_normal(s,y/(belt(s)-.166)) for y in [0,.094,.194]] for s in ss])
    rocker = [F+.478,-.815,-.72,-.4,0,.4,.6,.74,R-.478]
    def sill(s):
        q = smooth((s-.42)/.51)
        x = width(s)-.011+.04*q
        return [(x-.15,.216,s),(x,.219+.067*q,s),(x+.012,.198+.046*q,s),
                (x+.008,.154,s),(x-.014,.132,s),(x-.22,.132,s)]
    for i in range(5):
        patch('paint' if i<2 else 'gloss',[sill(s)[i:i+2] for s in rocker], -1, WHITE if i<2 else BLACK)
    for s,k in [(rocker[0],-1),(rocker[-1],1)]:
        p = sill(s)
        patch('gloss',[p[:3],p[5:2:-1]],Z*k,BLACK)
    patch('matte',[[(0,.158,s),(.56,.158,s)] for s in [-1.878,-.922,.892,1.848]],-Y,RUBBER)
    patch('matte',[[V((.56,.158,s)),side(s,0)] for s in ends[1]],-Y,RUBBER)

    stations = ends[0][:-1]+a[:-1]+ends[1][:-1]+b[:-1]+ends[2]
    def shoulder(s):
        h = belt(s)
        bulge = .046+.018*exp(-((s-1.28)/.56)**2)+.043*smooth((s-1.91)/.235)
        pts = [(0,base(s)),(.24,mix(base(s),h,.48)+bulge*.65),
               (.51,max(h+bulge,base(s)-.008)),(.7,max(h+bulge*.92,base(s)-.021)),(.865,h+bulge*.67),(.957,h+bulge*.36),(1,h)]
        # Ease out the shoulder at the tips where it joins the lid.
        end = max(smooth((-s-1.93)/.264),smooth((s-1.888)/.267))
        pts = [(t,mix(y,mix(base(s),h,.18*t+.82*t**3),end)) for t,y in pts]
        return [V((x,y,wrap(x,s))) for t,y in pts for x in [mix(rail(s),width(s),t)]]
    front = [NOSE]+seq(NOSE+.037,NOSE+.045,2)+[s for s in stations if NOSE+.05<s<-.97]+seq(-.965,-.957,2)+[-.92]
    rear = [1.65]+seq(1.687,1.695,2)+[s for s in stations if 1.7<s<TAIL-.05]+seq(TAIL-.045,TAIL-.037,2)+[TAIL]
    stations = sorted(set(front+[s for s in stations if -.92<s<1.65]+rear))
    for j,k in [(-3,-.758),(-.758,-.752),(-.752,.647),(.647,.653),(.653,3)]:
        gap = k-j<.01
        rr = [shoulder(s) for s in stations if j<=s<=k]
        if gap:
            rr[1] = [p-Y*.005 for p in rr[1]]
            rr[1][-1] = side(rr[1][-1].z,1)-X*.006
        patch('matte' if gap else 'paint',rr,Y,RUBBER if gap else WHITE)
    us = seq(0,.84,7)+[.91,.956,.985,1]
    def deck(s):
        return [V((rail(s)*u,base(s)+(.031+.018*smooth(-s))*(1-u*u),wrap(rail(s)*u,s))) for u in us[:8]+[.942,.947,.952,1]]
    for ss in [front,rear]: panel(ss,deck)
    for s in [TAIL,NOSE]:
        under = fascia(s,deck(s)[:-1]+shoulder(s))
        ss = ends[0] if s<0 else ends[2][::-1]
        # Close the floor between the swept bumper and the wheel tub.
        bridge = V((.56,.158,ss[-1]))
        path = under+[side(z,0) for z in ss[1:]]
        patch('matte',[path,[bridge]*len(path)],-Y,RUBBER)
        patch('matte',[[path[0],bridge],[V((0,.158,ss[-1])),bridge]],-Y,RUBBER)
    tail_lights()
    nose_lights()
    exhaust()
    canopy(us,stations)

def canopy(us,stations):
    ss = [-.92,-.84,-.755,-.68,-.58,-.48,-.38,-.29,-.21,-.162,-.124,-.07,0,.1,.23,
          .38,.49,.59,.65,.696,.74,.81,.89,.98,1.08,1.16,1.22,1.28,1.34,1.44,1.54,1.615,1.65]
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
    for j,k,part in [(0,1,'gloss'),(1,9,'glass'),(9,18,'paint'),(18,19,'gloss'),
                     (19,30,'glass'),(30,32,'gloss')]:
        for first,last,mat in [(0,8,part),(8,9,'gloss' if part=='glass' else part),
                               (9,11,'paint')]:
            patch(mat,[[glass_top(s,u) for u in us[first:last+1]] for s in ss[j:k+1]],Y,
                  BLACK if mat=='gloss' else WHITE)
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
            rows = [[window(s,t) for t in trims(s)[i:i+2]] for s in ss[j:k+1]]
            patch(mat,rows,1,BLACK if mat=='gloss' else WHITE)
    # Headliner, window surrounds and wipers conform to the glass.
    for j,k,u in [(0,1,0),(9,19,0),(30,32,0),(1,9,8),(19,30,8)]:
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

def join(part,a,b,out,c=WHITE,vertical=False):
    # Zip two monotonic cross sections with different station counts.
    i=j=0
    def coord(p): return p.y if vertical else p.x
    normals = {}
    for row in [a,b]:
        for k,v in enumerate(row):
            u = row[min(k+1,len(row)-1)]-row[max(0,k-1)]
            n = (X.cross(u) if vertical else u.cross(Y)).normalized()
            if n.dot(out)<0: n=-n
            if v.x==0: n=Z*out.z
            normals[tuple(v)] = n
    while i<len(a)-1 or j<len(b)-1:
        if j==len(b)-1 or (i<len(a)-1 and coord(a[i+1])<coord(b[j+1])):
            p,q,r = a[i],a[i+1],b[j]
            i+=1
        else:
            p,q,r = a[i],b[j+1],b[j]
            j+=1
        if (q-p).cross(r-p).dot(out)<0: q,r = r,q
        for sign in [1,-1]:
            tri = [((v.x*sign,v.y,v.z),(n.x*sign,n.y,n.z),c) for v in (p,q,r) for n in [normals[tuple(v)]]]
            parts[part].append(tri[::sign])

def fascia(s,top):
    rear = s>0
    d = 1 if rear else -1
    # Bands run up from the undertray to the lip of the boot / bonnet.
    if rear:
        xs = [0,.12,.238,.307,.36,.43,.50,.565,.62,.68,.735,.79,.84,.88,.90,.922,.944]
        levels = [.166,.26,.36,.389,.476,.564,.618,.655,.837,.875]
    else:
        xs = [0,.10,.21,.312,.40,.472,.52,.562,.612,.655,.703,.755,.807,.852,.892,.917,.936]
        levels = [.166,.205,.26,.36,.442,.469,.64,.656]
    def band(j,i):
        x,y = xs[i],levels[j]
        f = x/xs[-1]
        if rear:
            y += [0,.025,.02,.024,0,-.013,-.009,-.017,-.004,-.012][j]*smooth((x-.28)/.56)
            off = [-.12,-.067,-.023,.008,.017,.007,-.017,-.011,-.011,.001][j]
            x *= 1-[.12,.06,.025,.016,.009,.005,.002,0,0,0][j]*f**5
            if j in (7,8): x -= (.036 if j==7 else 0)*f**5
        else:
            y += [0,0,.0,.0,.026,.026,.003,.004][j]*smooth((x-.37)/.49)
            off = [-.004,0,.004,.011,.005,-.008,-.008,.002][j]
            x *= 1-[.132,.101,.052,.022,.007,.004,0,0][j]*f**5
            if j in (1,2,3,4):
                x += [.039,.024,-.024,-.061][j-1]*smooth(x/.52)*(1-smooth((x-.59)/.22))
            if j in (5,6): x += (.051 if j==5 else 0)*(1-smooth((x-.41)/.31))*min(1,x/.4)
        corner = smooth((f-.88)/.12) if rear else smooth((f-.685)/.315)
        limit = (mix(y,belt(s),corner) if j==len(levels)-1 else
                 mix(y,.79 if rear else .566,corner) if j==len(levels)-2 else y)
        t = (limit-.166)/(belt(s)-.166)
        edge = side(s,t)
        if i==len(xs)-1: return edge
        a = smooth((f-.87)/.13)
        x += (edge.x-x-(xs[-1]-xs[i]))*a
        if j==0: x = f*edge.x
        z = wrap(x,s)+mix(d*off,edge.z-wrap(edge.x,s),a)
        return V((x,limit,z))
    rows = [[band(j,i) for i in range(len(xs))] for j in range(len(levels))]
    # Meet the side panels on their exact polygonal boundary.
    border = [side(s,y/(belt(s)-.166)) for y in [0,.094]]+[
        side(s,mix(.194/(belt(s)-.166),1,t)) for t in [0,.16,.34,.54,.73,.87,.96,1]]
    join('paint',[r[-2] for r in rows],border,Z*d,vertical=True)
    def field(lo,hi,j,k,part='paint',c=WHITE):
        patch(part,[r[lo:min(15,hi)+1] for r in rows[j:k+1]],d,c)
    def pocket(lo,hi,j,k,depth,part='gloss',cover=False):
        a = [r[lo:hi+1] for r in rows[j:k+1]]
        b = [[p-Z*(d*depth) for p in r] for r in a]
        if cover: patch('lens',a,d)
        patch(part,b,d,0x151522)
        for l,m in [(a[0],b[0]),(b[-1],a[-1]),([r[-1] for r in a],[r[-1] for r in b])]:
            patch('gloss',[l,m],d,0x343448)
        if lo: patch('gloss',[[r[0] for r in b],[r[0] for r in a]],d,BLACK)
    if rear:
        field(0,16,0,2,'gloss',BLACK)
        field(0,16,2,3)
        field(3,16,3,5)
        # Flat plate seat and the four sloping returns.
        edge = [r[:4] for r in rows[3:6]]
        seat = [[V((x,y,2.088)) for x in [0,.114,.205,.248]] for y in [.399,.476,.553]]
        patch('matte',seat,Z,RUBBER)
        for i in [0,2]: patch('paint',[edge[i],seat[i]],1 if not i else -1)
        patch('paint',[[r[-1] for r in edge],[r[-1] for r in seat]],1)
        field(0,16,5,7)
        pocket(0,14,7,8,.094,cover=True)
        field(14,16,7,8)
        field(0,16,8,9)
    else:
        field(0,16,0,1)
        pocket(0,6,1,4,.098,'matte')
        field(6,8,1,4)
        pocket(8,13,1,4,.082,'matte')
        field(13,16,1,4)
        field(0,16,4,5)
        field(0,4,5,6)
        pocket(4,14,5,6,.067,cover=True)
        field(14,16,5,6)
        field(0,16,6,7)
    join('paint',rows[-1][:-1],top[:-1],Z*d)
    patch('paint',[rows[-1][-2:],top[-2:]],d)
    return rows[0]

def blade(part,s,profile,depth,thick,c=WHITE):
    # Swept light guides. Each station gives x and both edges of the ribbon.
    d = 1 if s>0 else -1
    face = [[V((p[0],p[k],wrap(p[0],s)-d*depth)) for p in profile] for k in (1,2)]
    back = [[p-Z*(thick*d) for p in row] for row in face]
    patch(part,face,d,c)
    for i in [0,1]:
        wall = 0x813043 if s>0 else 0x999eae
        patch('gloss',[face[i],back[i]],-d if not i else d,wall if part in ('stop','lamp') else BLACK)
    for i in ([0,-1] if profile[0][0] else [-1]):
        patch('metal',[[row[i] for row in plane] for plane in [face,back]],d if not i else -d,0x686475)

def tail_lights():
    # A scythe of light over three swept vanes and a returning lower guide.
    blade('stop',TAIL,[(.143,.778,.781),(.31,.773,.792),(.51,.776,.806),(.68,.781,.812),
                       (.79,.782,.809),(.853,.774,.797),(.865,.755,.78)],.027,.087)
    blade('stop',TAIL,[(.549,.681,.684),(.683,.682,.698),(.787,.698,.718),(.827,.72,.753),
                       (.853,.744,.775),(.865,.755,.778)],.03,.081,0xf5f5f5)
    for i in range(3):
        x=.404+i*.103
        y=.699+i*.009
        blade('stop',TAIL,[(x,y,y+.003),(x+.063,y+.015,y+.063),(x+.091,y+.059,y+.064)],
              .049-i*.004,.071,0xd4d4d4)
    for i in range(8):
        x = .277+.031*i
        blade('metal',TAIL,[(x,.664,.675),(x+.019,.666,.676)],.083,.03,0x73324a)
    blade('gloss',TAIL,[(.536,.392,.412),(.692,.394,.43),(.833,.428,.454)],-.024,.04,0x301c29)
    blade('metal',TAIL,[(.565,.399,.406),(.699,.405,.42),(.813,.433,.445)],-.027,.013,0xc22336)
    for y in [.417,.535]:
        tube('metal',[(.235,y,2.081),(.235,y,2.095)],.006,0x878386,8)
    # Centre chevron
    blade('metal',TAIL,[(0,.701,.728),(.041,.733,.751),(.099,.763,.766)],.026,.082,SILVER)

def nose_lights():
    blade('lamp',NOSE,[(.47,.552,.558),(.52,.56,.58),(.64,.573,.595),(.745,.572,.592),
                      (.83,.557,.572),(.858,.541,.557)],.019,.064)
    for i in range(3):
        x = .559+i*.087
        y = .509+i*.007
        blade('lamp',NOSE,[(x,y,y+.004),(x+.026,y+.002,y+.037),(x+.073,y+.017,y+.04)],
              .034,.04,0xd1d1d1)
    # Interlocking grille bars set back from the central opening.
    for i in range(6):
        x = .04+.071*i
        block('matte',(x,.322,-2.131),(.009,.242,.063),0x323340)
    for i in range(6):
        y = .222+i*.039
        block('gloss',(0,y,-2.15),(1.118-.039*i,.011,.036),0x282731,mirror=False)
    for i in range(4):
        y = .23+i*.058
        rows = [[(x,y+dy,wrap(x,NOSE)+dz) for x in [.607,.675,.75,.823]]
                for dy,dz in [(0,.087),(.003,.026),(.017,.024),(.02,.087)]]
        for j in [0,-1]:
            patch('gloss',[[r[j] for r in rows[:2]],[r[j] for r in rows[3:1:-1]]],X if j else -X,BLACK)
        patch('gloss',rows,-1,0x39394a)
    xs = [0,.2,.4,.55,.73,.86,.922,.957]
    split = [[(x,y,wrap(x,NOSE)+dz+.07*smooth((x-.78)/.18)) for x in xs] for y,dz in
             [(.19,.132),(.179,-.025),(.166,-.039),(.134,-.026),(.129,.146)]]
    for j in range(4): patch('gloss',split[j:j+2],1,BLACK)
    patch('gloss',[[r[-1] for r in split[:3]],[r[-1] for r in split[4:1:-1]]],X,BLACK)

def exhaust():
    def ring(z,r):
        return [(.69+r*cos(a),.23+r*sin(a),z) for a in seq(0,2*pi,32)[:-1]]
    for prof,c in [([(1.955,.084),(2.14,.084),(2.173,.079),(2.18,.075)],0x8e8996),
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
    blade('gloss',TAIL,[(0,.323,.35),(.44,.327,.357),(.54,.312,.354),(.608,.235,.341),
                        (.69,.191,.339),(.8,.19,.33)],.005,.087,0x242531)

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
    spin('brake',[(.013,.042),(.013,.217)],0x77737d,40)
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
    limit = .133 if name=='paint' else .237
    result = []
    def add(tri):
        p = [V(v[0]) for v in tri]
        lengths = [(p[i]-p[i-1]).length for i in range(3)]
        i = lengths.index(max(lengths))
        local = limit
        if name=='paint':
            centre = (p[0]+p[1]+p[2])/3
            x,y,z = centre
            if abs(x)>.46 and z>1.99 and .327<y<.51:
                local = .033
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
    for name,p,aim,angle in [
        ('side',(6,1,0),target,50),('rear34',(3.1,1.7,4.6),target,55),
        ('front34',(-3.2,1.35,-4.7),target,55),('rear',(0,1,6.2),target,39),
        ('front',(0,.95,-6.4),target,39),('chase',(0,2.38,7.5),(0,.6,-6),54),
        ('top',(0,7,0),(0,0,0),45),('tail',(1.31,1.02,3.04),(.61,.752,2.07),49),
        ('head',(-1.24,.97,-3.11),(-.643,.56,-2.09),47),('wheel',(2.58,.65,1.97),(.91,.36,R),48),
        ('cabin',(.27,2.08,2.7),(0,.84,.59),47),
        ('outline-side',(6,.63,0),target,50),('outline-rear',(0,.63,6),target,39)]:
        if only and name not in only: continue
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
