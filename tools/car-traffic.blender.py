# The other traffic: hatchback, saloon, sports car, van, pickup, truck and bus.
# blender -b --factory-startup --python tools/car-traffic.blender.py
# Made with the kit like the player's cars, then thinned out like the opponents'
# (car-rival.blender.py). Add `-- van bus` to make only those again.
# Two parts take the colours of models.js: paint, and trim for the roof, the box or the
# upper body. Sizes have to stay those of vehicleSizes there.
import importlib.util
import re
import sys
from pathlib import Path
from types import SimpleNamespace as Q
sys.path.insert(0,str(Path(__file__).resolve().parent))
from car_kit import *
import car_kit as kit
spec = importlib.util.spec_from_file_location('thin',Path(__file__).with_name('car-rival.blender.py'))
thin = importlib.util.module_from_spec(spec); spec.loader.exec_module(thin)

NIGHT,PLASTIC,DEEP,PLATE,AMBER = 0x15161d,0x1b1c24,0x0c0c12,0xffdb9c,0xf0902c
kit.BODY.append('trim'); parts['trim'] = []
thin.PARTS['trim'] = 0
TAIL = ('gloss',0x813043)

def start():
    for k in list(parts): parts[k] = []
    AXLES.clear(); TAGS[1:] = []

def wheel(radius,rim,wide,colour=0xb9bcc6,spokes=5):
    tyre(radius,rim,wide)
    barrel(rim,wide,0x4a4c56,0xcfd2da,0x1c1d24)
    disc_brake(rim*.78,0x55565e,0x7a7c85)
    for k in range(spokes):
        spoke([(.045,0,.034,.072),(.11,0,.030,.088),(rim*.8,0,.040,.090),(rim-.012,0,.056,.080)],2*pi*k/spokes,colour,0xe6e8ee,0x4a4c56)
    hub(.058,.086,0x2a2b33,0xd4d7de,5)

def hull(whole,body,stations):
    """What throws the shadow: a closed tube round the body, five widths high."""
    rng = np.random.default_rng(1); points = []
    for k in body:
        p,f = whole[k][0],whole[k][4]; t = p[f]
        area = np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1)
        pick = rng.choice(len(t),int(area.sum()*4000)+1,p=area/area.sum()); a = rng.random((len(pick),2)); a = np.where(a.sum(1)[:,None]>1,1-a,a)
        points.append(t[pick,0]+a[:,:1]*(t[pick,1]-t[pick,0])+a[:,1:]*(t[pick,2]-t[pick,0]))
    p = np.vstack(points); z0,z1 = p[:,2].min(),p[:,2].max(); step = (z1-z0)/stations; rings = []
    for i in range(stations+1):
        z = z0+i*step; s = p[abs(p[:,2]-z)<step*.35]; low,top = s[:,1].min(),np.quantile(s[:,1],.995)
        side = []
        for j in range(5):
            y = low+(top-low)*(j/4)**.8; near = s[abs(s[:,1]-y)<(top-low)*.14]; side.append((np.quantile(abs(near[:,0]),.97) if len(near) else 0,y))
        rings.append([(x,y,z) for x,y in side]+[(-x,y,z) for x,y in side[::-1]])
    n = 10; out = []
    for a,e in zip(rings,rings[1:]):
        for j in range(n): i = (j+1)%n; out += [a[j],a[i],e[i],a[j],e[i],e[j]]
    for j in range(1,n-1): out += [rings[0][0],rings[0][j+1],rings[0][j],rings[-1][0],rings[-1][j],rings[-1][j+1]]
    return [np.array(v) for v in out]

def packed(name,count,stations,wheels=700,scale=1):
    # A place is at most 3.27 m in the file: a truck and a bus are stored smaller.
    if scale>1:
        for k in parts: parts[k] = [tuple((tuple(v/scale for v in p),n,c) for p,n,c in tri) for tri in parts[k]]
        AXLES[:] = [(d,z/scale,tuple(v/scale for v in c)) for d,z,c in AXLES]
    data = finish()
    whole = {k:(p/1e4,n/32767,c.astype(float),f.astype(int)) for k,(p,n,c,f) in data.items() if len(f)}
    # The sunset lies on the box of the truck: its shade would smear over the whole side.
    if name=='truck': p,n,c,f = whole['trim']; c[abs(n[:,0])>.9] = 255
    body = [k for k in thin.PARTS if k in whole and k not in thin.WHEEL]
    offsets = np.cumsum([0]+[len(whole[k][0]) for k in body])
    shell = thin.tree(np.vstack([whole[k][0] for k in body]),np.vstack([whole[k][3]+o for k,o in zip(body,offsets)]))
    for k,(p,n,c,f) in whole.items():
        whole[k] = p,n,c,f,thin.outside(p,n,f,shell) if k in body and k not in ('stop','lamp') else f
    lo,hi = (np.vstack([getattr(whole[k][0],w)(0) for k in body]) for w in ('min','max'))
    print(name,'from',lo.min(0).round(3),'to',hi.max(0).round(3))
    centres = [[round(c*scale,4) for c in centre] for d,z,centre in AXLES if d>0]
    return f" {name}:{{wheels:{centres},scale:{scale},\n  body:{thin.pack(body,whole,count,0,hull(whole,body,stations))},\n  wheel:{thin.pack(thin.WHEEL,whole,wheels,70)}}},"

def saloon(q):
    """A body up to the belt with a cabin on it. q holds its sizes; y is up, z aft."""
    start()
    F,R = q.axles; w = q.W/2
    AXLES.extend((d,z,(q.track*d,q.radius,z)) for d in (-1,1) for z in (F,R))
    half,hood,roof = spline(*q.half),spline(*q.hood),spline(*q.roof)
    def flank(z,y):
        x = half(z)-q.tuck*np.clip((q.waist-.06-y)/.42,0,1)**2-q.shoulder*np.clip((y-q.waist)/.36,0,2)**2
        x = x-.020*bell(y,q.waist-.20,.12)*step(F+.5,F+.85,z)*(1-step(R-.65,R-.4,z))+.012*bell(y,q.waist+.02,.05)
        for c in (F,R):
            r = np.hypot(z-c,(y-q.radius)*.96); x = x+.030*(1-step(q.arch,q.arch+.15,r))
        return x
    def nose(x,y):
        return -q.L/2+.012+q.bow*np.clip(abs(x)/w,0,2)**2.6+q.chin*np.clip((y-q.waist)/.22,0,1)**2+.06*np.clip((q.low+.17-y)/.2,0,1)**2
    def tail(x,y):
        return q.L/2-.012-q.bow*.9*np.clip(abs(x)/w,0,2)**2.8-q.lid*np.clip((y-q.waist-.06)/.22,0,1.3)**2-.03*step(q.waist-.12,q.waist-.05,y)-.06*np.clip((q.low+.2-y)/.25,0,1)**2
    def top(x,z):
        a = abs(x)
        return hood(z)+.028*(1-(a/w)**2)+.03*bell(a,.76*w/.92,.13)*bell(z,F,.6)
    def body(p):
        x,y,z = p.T; a = abs(x); r = q.soft
        f = both((a-flank(z,y))*.97,(y-top(a,z))*.97,r)
        f = both(both(f,(nose(a,y)-z)*.95,r),(z-tail(a,y))*.96,r)
        return both(f,q.low-y,.06)
    def cabin(p):
        x,y,z = p.T; a = abs(x); up = y-q.belt
        side = (a-(q.base-q.tumble*np.clip(up,-.02,2)-.05*np.clip(up,0,2)**2))*.93
        lid = (y-roof(z)+.05*(a/.6)**2.4)*.97
        screen = (q.screen[0]+q.screen[1]*up+.16*a*a-z)/sqrt(1+q.screen[1]**2)
        back = (z-(q.back[0]-q.back[1]*up-.12*a**2.4))/sqrt(1+q.back[1]**2)
        return both(both(both(both(side,lid,q.soft*.8),screen,.05),back,q.soft*.7),q.belt-.18-y,.03)
    def outer(p): return either(body(p),cabin(p),.04)
    mid = np.linspace(F+.55,R-.55,12)
    SHELL = Skin(body,np.linspace(0,w*.64,7),np.linspace(q.low+.24,q.low+.32,3),np.concatenate([np.linspace(F-.42,F+.45,8),mid,np.linspace(R-.45,R+.42,8)]),(8,11,7))
    high = float(roof(np.array((q.screen[0]+q.back[0])/2)))
    # The core of the cabin: between screen and rear window, half way up it.
    m = (high-q.belt)*.45; z0,z1 = q.screen[0]+q.screen[1]*m+.14,q.back[0]-q.back[1]*m-.14
    CABIN = Skin(cabin,np.linspace(0,.36,5),np.linspace(q.belt+m*.55,q.belt+m,3),np.linspace(z0,z1,q.stations),(6,7,6),2.2)
    skin = tag('paint',normal=outer); upper = tag('trim',normal=outer) if q.two else skin
    night = tag('gloss',NIGHT,outer); plastic = tag('matte',PLASTIC,outer); deep = tag('gloss',DEEP,body)
    main = SHELL.solid(skin); combine(main,CABIN.solid(upper),'UNION')
    b = Build(main,skin); C = (.3,1.4)
    # Glass follows the slope of screen and rear window.
    lo,hi = q.belt+.055,q.glass
    front = lambda y: q.screen[0]+q.screen[1]*(y-q.belt)+q.pillar
    rear = lambda y: q.back[0]-q.back[1]*(y-q.belt)-q.rear
    for a,e in q.windows:
        shape = rounded([(max(a,front(lo)),lo,.03),(min(e,rear(lo)),lo,.03),(min(e,rear(hi)),hi,.05),(max(a,front(hi)),hi,.05)],4)
        b.pocket(CABIN,SIDE,grow(shape,.016),C,.003,night); b.window(CABIN,SIDE,shape,C)
    wide = lambda y: q.base-q.tumble*(y-q.belt)-.05*(y-q.belt)**2-.10
    for look,l,h,span in ((FRONT,lo-.02,q.glass+.02,(-q.back[0],2.4)),(BACK,q.sill,q.glass-.01,(-q.screen[0]*0+.1 if q.back[0]>.9 else -.1,2.9))):
        shape = rounded([(-wide(l),l,.05),(wide(l),l,.05),(wide(h),h,.07),(-wide(h),h,.07)],5)
        if look is FRONT: span = (-(q.screen[0]+q.screen[1]*(h-q.belt)+.35),-q.screen[0]+.4)
        else: span = (q.back[0]-q.back[1]*(h-q.belt)-.35,q.back[0]+.4)
        b.pocket(CABIN,look,grow(shape,.016),span,.003,night); b.window(CABIN,look,shape,span,.008)
    foot = q.low+.12
    for z in q.doors:
        b.line(SHELL,SIDE,[(z,foot),(z+.01,q.belt+.02)],(.45,1.4),.010,.012)
    b.line(SHELL,SIDE,[(q.doors[0],foot),(q.doors[-1],foot)],(.45,1.4),.010,.012)
    b.pocket(SHELL,SIDE,rounded([(F+q.arch*.9,q.low-.1,0),(R-q.arch*.9,q.low-.1,0),(R-q.arch*.95,q.low+.085,.02),(F+q.arch*.95,q.low+.085,.02)]),(.3,1.4),.006,plastic,plastic)
    N,E = (q.L/2-.75,q.L/2+.3),(q.L/2-.75,q.L/2+.3)
    b.pocket(SHELL,FRONT,box(-1.3,q.low-.1,1.3,q.low+.10),N,.006,plastic,plastic)
    b.pocket(SHELL,BACK,box(-1.3,q.low-.1,1.3,q.low+.19),E,.006,plastic,plastic)
    q.face(Q(b=b,shell=SHELL,cabin=CABIN,deep=deep,plastic=plastic,night=night,skin=skin,N=N,E=E,main=main,flank=flank,tail=tail,nose=nose,body=body))
    arch(main,F,q.radius+.012,q.arch,q.track-.30,tag('matte',0x17181f)); arch(main,R,q.radius+.012,q.arch,q.track-.30,len(TAGS)-1)
    b.emit()
    if q.mirror: wing_mirror(q.base+.13,q.belt+.09,q.screen[0]+.32,.09,q.mirror,(q.base-.02,q.belt+.02,q.screen[0]+.30),'gloss',NIGHT)
    for z in q.handles:
        x = float(flank(np.array(z),np.array(q.waist+.12))); block('gloss',(x+.006,q.waist+.12,z),(.022,.022,.15),NIGHT)
    block('matte',(0,q.low+.05,(F+R)/2),(2*w-.3,.05,R-F-1.0),0x1c1d24,mirror=False)

def eyes(k,x0,y0,x1,y1,lamp='lamp',depth=.04,colour=WHITE,rim=('gloss',0x3a3a46),look=FRONT,r=.03,span=None):
    # A lamp in a dark recess, on both sides.
    span = span or (k.N if look is FRONT else k.E)
    shape = box(x0,y0,x1,y1,r); k.b.pocket(k.shell,look,grow(shape,.014),span,depth,k.deep)
    k.b.slab(k.shell,look,shape,span,.006,depth+.02,lamp,colour,rim)
def plates(k,y,back=True):
    z = float(k.tail(np.array(0.),np.array(y))); block('gloss',(0,y,z+.004),(.46,.115,.022),PLATE,mirror=False)
def grille(k,x,y0,y1,bars,depth=.06,colour=0x3a3b46):
    k.b.pocket(k.shell,FRONT,rounded([(-x+.05,y0,.03),(x-.05,y0,.03),(x,y1,.03),(-x,y1,.03)]),k.N,depth,k.deep)
    for i in range(bars):
        y = mix(y0,y1,(i+.5)/bars); k.b.slab(k.shell,FRONT,box(-x-.02,y-.010,x+.02,y+.010),k.N,.014,depth+.01,'matte',colour)
def badge(k,y):
    k.b.slab(k.shell,FRONT,disc(0,y,.045,14),k.N,-.004,.03,'metal',SILVER)

def sedan():
    def face(k):
        eyes(k,.50,.60,.80,.735); grille(k,.40,.58,.73,3); badge(k,.655)
        k.b.pocket(k.shell,FRONT,rounded([(-.50,.27,.03),(.50,.27,.03),(.58,.43,.05),(-.58,.43,.05)]),k.N,.06,k.deep)
        # One band across the tail with the lamps in it.
        k.b.pocket(k.shell,BACK,box(-.84,.725,.84,.875,.03),k.E,.012,k.deep)
        k.b.slab(k.shell,BACK,box(.36,.745,.73,.855,.02),k.E,-.002,.04,'stop',WHITE,TAIL)
        k.b.slab(k.shell,BACK,box(.745,.755,.80,.845,.01),k.E,-.002,.04,'gloss',AMBER)
        k.b.slab(k.shell,BACK,box(-.30,.795,.30,.812),k.E,.002,.03,'metal',SILVER)
        plates(k,.56)
    saloon(Q(L=4.7,W=1.84,axles=(-1.5,1.43),track=.80,radius=.33,arch=.405,low=.17,waist=.68,tuck=.07,shoulder=.15,bow=.17,chin=.15,lid=.05,soft=.10,
        half=((-2.35,.77),(-2.05,.855),(-1.5,.915),(-.5,.89),(.4,.895),(1.43,.92),(1.95,.885),(2.35,.79)),
        hood=((-2.35,.72),(-2.05,.79),(-1.5,.855),(-1.0,.90),(-.4,.93),(.5,.955),(1.2,.98),(1.8,.985),(2.35,.955)),
        roof=((-.75,1.29),(-.25,1.405),(.2,1.445),(.75,1.425),(1.15,1.35),(1.6,1.20)),
        belt=.93,base=.805,tumble=.40,screen=(-1.08,1.60),back=(1.86,1.45),glass=1.335,sill=1.02,pillar=.20,rear=.24,windows=((-9,.15),(.23,9)),stations=9,
        doors=(-.82,.19,1.02),handles=(.02,.88),mirror=.06,two=True,face=face))
    wheel(.33,.215,.21)
    for d in (.46,): tailpipe(d,.24,2.27,.036,.12)
    return packed('sedan',4300,16)

def hatch():
    def face(k):
        # Round eyes, a small smile.
        look = slanted(0,-1.65,.22); s = disc(.60,.70,.115,22)
        k.b.pocket(k.shell,look,grow(s,.02),(-.4,.8),.05,k.deep)
        k.b.slab(k.shell,look,s,(-.4,.8),.004,.07,'lamp',WHITE,('metal',0x9a9da8))
        grille(k,.36,.60,.70,2); badge(k,.65)
        k.b.pocket(k.shell,FRONT,rounded([(-.46,.28,.03),(.46,.28,.03),(.54,.44,.05),(-.54,.44,.05)]),k.N,.06,k.deep)
        eyes(k,.60,.70,.75,.96,'stop',.03,WHITE,TAIL,BACK,.04); eyes(k,.60,.60,.75,.672,'gloss',.02,AMBER,('gloss',AMBER),BACK,.02)
        k.b.line(k.shell,BACK,[(-.60,.57),(.60,.57)],k.E,.012,.012)
        plates(k,.68)
        k.b.slab(k.shell,BACK,box(-.22,.80,.22,.822),k.E,-.004,.03,'metal',SILVER)
    saloon(Q(L=3.9,W=1.78,axles=(-1.24,1.26),track=.775,radius=.32,arch=.39,low=.17,waist=.70,tuck=.07,shoulder=.13,bow=.19,chin=.16,lid=.05,soft=.13,
        half=((-1.95,.74),(-1.7,.83),(-1.24,.885),(-.4,.865),(.4,.87),(1.26,.89),(1.65,.86),(1.95,.78)),
        hood=((-1.95,.74),(-1.7,.815),(-1.25,.885),(-.85,.935),(-.3,.965),(.6,.99),(1.4,1.01),(1.95,1.0)),
        roof=((-.75,1.33),(-.25,1.455),(.25,1.495),(.9,1.485),(1.5,1.42),(1.9,1.36)),
        belt=.95,base=.80,tumble=.33,screen=(-1.0,1.15),back=(1.83,.42),glass=1.385,sill=1.06,pillar=.17,rear=.20,windows=((-9,.26),(.34,9)),stations=9,
        doors=(-.72,.30,1.0),handles=(.14,),mirror=.066,two=True,face=face))
    wheel(.32,.21,.20,0xe4e6ec,4)
    # A lip at the end of the roof.
    patch('gloss',[[(x,1.405-.05*(x/.6)**2,z) for x in seq(0,.52,5)] for z in (1.52,1.70)],Y,NIGHT)
    patch('gloss',[[(x,y-.05*(x/.6)**2,1.70) for x in seq(0,.52,5)] for y in (1.405,1.375)],Z,NIGHT)
    patch('gloss',[[(x,1.375-.05*(x/.6)**2,z) for x in seq(0,.52,5)] for z in (1.52,1.70)],-Y,NIGHT)
    return packed('hatch',4300,16)

def sports():
    def face(k):
        look = slanted(0,-1.95,.30)
        s = rounded([(.46,.475,.01),(.80,.53,.02),(.78,.60,.02),(.48,.545,.02)])
        k.b.pocket(k.shell,look,grow(s,.012),(-.5,.8),.04,k.deep); k.b.slab(k.shell,look,s,(-.5,.8),.006,.06,'lamp',WHITE,('gloss',0x3a3a46))
        k.b.pocket(k.shell,FRONT,rounded([(-.62,.20,.03),(.62,.20,.03),(.50,.38,.05),(-.50,.38,.05)]),k.N,.08,k.deep)
        k.b.pocket(k.shell,BACK,box(-.84,.585,.84,.705,.03),k.E,.02,k.deep)
        k.b.slab(k.shell,BACK,box(-.80,.655,.80,.680,.008),k.E,.002,.05,'stop',WHITE,TAIL)
        k.b.slab(k.shell,BACK,box(.48,.605,.80,.645,.012),k.E,.002,.05,'stop',WHITE,TAIL)
        k.b.pocket(k.shell,BACK,rounded([(-.60,.18,.02),(.60,.18,.02),(.68,.36,.05),(-.68,.36,.05)]),k.E,.05,k.deep)
        for d in (.16,.32): k.b.slab(k.shell,BACK,box(d-.008,.18,d+.008,.33),k.E,-.01,.06,'gloss',NIGHT)
        # The intake behind the door.
        k.b.pocket(k.shell,SIDE,rounded([(.52,.42,.02),(.86,.46,.04),(.88,.62,.05),(.66,.60,.04)]),(.3,1.4),.07,k.deep)
        plates(k,.475)
    saloon(Q(L=4.4,W=1.9,axles=(-1.4,1.38),track=.825,radius=.34,arch=.375,low=.13,waist=.54,tuck=.06,shoulder=.17,bow=.24,chin=.24,lid=.05,soft=.11,
        half=((-2.2,.78),(-1.9,.87),(-1.4,.94),(-.4,.885),(.4,.905),(1.38,.95),(1.85,.925),(2.2,.83)),
        hood=((-2.2,.50),(-1.95,.615),(-1.4,.735),(-1.0,.75),(-.4,.765),(.5,.80),(1.2,.835),(1.8,.83),(2.2,.79)),
        roof=((-.7,1.0),(-.2,1.115),(.15,1.142),(.6,1.11),(1.1,1.01),(1.6,.88)),
        belt=.75,base=.80,tumble=.52,screen=(-1.02,2.1),back=(1.75,2.6),glass=1.045,sill=.86,pillar=.24,rear=.34,windows=((-9,.36),),stations=8,
        doors=(-.72,.44),handles=(),mirror=.05,two=False,face=face))
    wheel(.34,.245,.24,0x3a3b46,5)
    for d in (.40,.56): tailpipe(d,.25,2.12,.045,.14)
    # A wing on two feet, in the second colour.
    block('gloss',(.55,.90,1.93),(.03,.20,.14),NIGHT)
    line = [(0,.0),(.06,.022),(.18,.026),(.30,.016),(.30,.002),(.18,.002),(.06,-.004),(0,0)]
    rows = [[(x,1.0+h-.02*(x/.8)**2,1.80+u) for x in seq(0,.80,5)] for u,h in line]
    patch('trim',rows[:4],Y); patch('trim',rows[4:],-Y); patch('trim',rows[3:5],Z)
    block('gloss',(.805,.995,1.95),(.014,.11,.32),NIGHT)
    return packed('sports',4300,16)

def van():
    def face(k):
        eyes(k,.60,.82,.88,1.02); grille(k,.52,.80,.98,3); badge(k,.89)
        k.b.pocket(k.shell,FRONT,rounded([(-.55,.34,.03),(.55,.34,.03),(.62,.54,.05),(-.62,.54,.05)]),k.N,.05,k.deep)
        # Doors at the back: tall lamps at the corners, a split in the middle.
        k.b.line(k.cabin,BACK,[(0,1.05),(0,2.10)],(1.9,2.9),.016,.014); k.b.line(k.shell,BACK,[(0,.50),(0,1.2)],k.E,.016,.014)
        block('gloss',(.09,1.0,2.485),(.10,.03,.03),NIGHT)
        plates(k,.62)
        k.b.line(k.cabin,SIDE,[(.30,1.60-.12),(2.1,1.48)],(.3,1.4),.02,.010)
    saloon(Q(L=5,W=2,axles=(-1.72,1.60),track=.865,radius=.36,arch=.435,low=.20,waist=.82,tuck=.05,shoulder=.03,bow=.13,chin=.16,lid=.015,soft=.10,
        half=((-2.5,.88),(-2.2,.955),(-1.72,.99),(-.4,.975),(.4,.975),(1.6,.985),(2.2,.975),(2.5,.94)),
        hood=((-2.5,1.02),(-2.2,1.09),(-1.7,1.17),(-1.2,1.24),(-.4,1.27),(.5,1.27),(1.6,1.27),(2.5,1.27)),
        roof=((-1.2,2.10),(-.8,2.205),(-.2,2.245),(1.0,2.245),(2.0,2.23),(2.5,2.19)),
        belt=1.18,base=.975,tumble=.10,screen=(-1.86,.86),back=(2.47,.05),glass=2.0,sill=1.42,pillar=.22,rear=.22,windows=((-9,-.42),(-.28,.95),(1.07,9)),stations=13,
        doors=(-1.18,-.35,1.0),handles=(-.50,.02),mirror=.13,two=True,face=face))
    # Lamps stand up the corners of the box.
    for y0,y1,part,c in ((1.02,1.42,'stop',WHITE),(.86,.98,'gloss',AMBER)):
        block(part,(.835,(y0+y1)/2,2.392),(.12,y1-y0,.05),c)
    for x in (-.55,.55): tube('gloss',[(x,2.262,-.4),(x,2.262,1.9)],.018,NIGHT,5,False)
    wheel(.36,.235,.22,0xaeb1bb,6)
    return packed('van',4600,12)

def pickup():
    def face(k):
        eyes(k,.66,.86,.88,1.06); grille(k,.62,.80,1.08,4,.07,0x8a8c96); badge(k,.94)
        k.b.pocket(k.shell,FRONT,box(-1.2,.36,1.2,.62),k.N,.004,tag('metal',0x9a9da8,k.body),k.plastic)
        # The bed, open to the sky.
        bed = TOP.prism(rounded([(-.80,.74,.04),(.80,.74,.04),(.80,2.56,.04),(-.80,2.56,.04)]),.78,2.2,tag('matte',0x24252d))
        combine(k.main,bed,'DIFFERENCE')
        eyes(k,.76,.80,.875,1.10,'stop',.03,WHITE,TAIL,BACK,.02); eyes(k,.76,.68,.875,.76,'gloss',.02,AMBER,('gloss',AMBER),BACK,.02)
        for x in (-.72,.72): k.b.line(k.shell,BACK,[(x,.62),(x,1.2)],k.E,.012,.012)
        k.b.pocket(k.shell,BACK,box(-1.2,.38,1.2,.58),k.E,.004,tag('metal',0x9a9da8,k.body),k.plastic)
        block('gloss',(0,1.05,2.635),(.26,.05,.03),NIGHT,mirror=False)
        plates(k,.70)
    saloon(Q(L=5.3,W=1.95,axles=(-1.72,1.62),track=.835,radius=.42,arch=.50,low=.36,waist=.94,tuck=.05,shoulder=.10,bow=.11,chin=.10,lid=.01,soft=.085,
        half=((-2.65,.88),(-2.3,.94),(-1.72,.965),(-.4,.945),(.5,.945),(1.62,.965),(2.3,.95),(2.65,.92)),
        hood=((-2.65,1.10),(-2.3,1.15),(-1.72,1.19),(-1.2,1.21),(-.4,1.21),(.5,1.20),(1.6,1.20),(2.65,1.20)),
        roof=((-1.0,1.66),(-.7,1.755),(-.2,1.797),(.3,1.78),(.8,1.70)),
        belt=1.17,base=.88,tumble=.24,screen=(-1.34,1.05),back=(.72,.14),glass=1.70,sill=1.26,pillar=.17,rear=.14,windows=((-9,-.24),(-.16,9)),stations=7,
        doors=(-1.02,-.20,.60),handles=(-.36,.42),mirror=.10,two=False,face=face))
    # Rails in the second colour round the bed, and a box behind the cab.
    for x in (.875,): block('trim',(x,1.222,1.62),(.10,.035,1.86),WHITE)
    block('metal',(0,1.24,.92),(1.56,.20,.34),0x9a9da8,mirror=False)
    tube('gloss',[(.72,1.20,.80),(.70,1.74,.80),(.62,1.80,.80),(-.62,1.80,.80),(-.70,1.74,.80),(-.72,1.20,.80)],.030,NIGHT,7,False)
    wheel(.42,.245,.25,0xaeb1bb,6)
    return packed('pickup',4600,16)

def onebox(q):
    """A cab or bus: one box with a flat face that leans back above the belt."""
    start(); w = q.W/2
    AXLES.extend((d,z,(q.track*d,q.radius,z)) for d in (-1,1) for z in q.axles)
    z0,z1 = q.z
    def flank(z,y): return w-.012-q.lean*np.clip(y-q.belt,0,3)-.04*np.clip((.7-y)/.4,0,1)**2
    def nose(x,y): return z0+.012+q.bow*np.clip(abs(x)/w,0,2)**3+q.rake*np.clip(y-q.belt,0,3)+q.brow*np.clip((y-q.top+.55)/.55,0,1.2)**2
    def tail(x,y): return z1-.012-.05*np.clip(abs(x)/w,0,2)**4
    def body(p):
        x,y,z = p.T; a = abs(x)
        f = both((a-flank(z,y)),(y-q.top+q.crown*(a/w)**4),q.soft)
        return both(both(both(f,(nose(a,y)-z)*.96,q.soft),z-tail(a,y),q.soft),q.low-y,.05)
    SHELL = Skin(body,np.linspace(0,w*.6,5),np.linspace(q.low+.45,q.top-.6,6),np.linspace(z0+.9,z1-.5,q.stations),(7,7,6),2.4)
    skin = tag('paint',normal=body); night = tag('gloss',NIGHT,body); plastic = tag('matte',PLASTIC,body); deep = tag('gloss',DEEP,body)
    main = SHELL.solid(skin); b = Build(main,skin)
    k = Q(b=b,shell=SHELL,main=main,deep=deep,plastic=plastic,night=night,skin=skin,N=(-z0-.75,-z0+.3),E=(z1-.6,z1+.3),flank=flank,nose=nose,tail=tail,body=body)
    q.face(k)
    for i,z in enumerate(q.axles): arch(main,z,q.radius+.012,q.arch,q.track-.34,tag('matte',0x17181f) if not i else len(TAGS)-1)
    b.emit()
    return k

def pane(k,look,shape,span,depth=.008):
    k.b.pocket(k.shell,look,grow(shape,.018),span,.003,k.night); k.b.window(k.shell,look,shape,span,depth)

def truck():
    F,R = -2.75,2.05
    def face(k):
        pane(k,FRONT,rounded([(-.98,1.86,.06),(.98,1.86,.06),(.92,2.62,.08),(-.92,2.62,.08)]),(2.6,4.0))
        pane(k,SIDE,rounded([(-3.36,1.90,.05),(-2.42,1.90,.05),(-2.42,2.56,.06),(-3.10,2.56,.08)]),(.6,1.5))
        grille(k,.70,1.02,1.52,5,.05,0x8a8c96); badge(k,1.66)
        eyes(k,.76,.80,1.04,1.00); eyes(k,.30,.72,.62,.80,'lamp',.02)
        k.b.pocket(k.shell,FRONT,box(-1.3,.3,1.3,.66),k.N,.006,k.plastic,k.plastic)
        for z in (-3.40,-2.32): k.b.line(k.shell,SIDE,[(z,.95),(z,1.84)],(.6,1.5),.014,.014)
        k.b.line(k.shell,SIDE,[(-3.40,1.62),(-2.32,1.62)],(.6,1.5),.012,.010)
    onebox(Q(W=2.3,z=(-3.7,-1.86),axles=(F,),track=.96,radius=.48,arch=.58,low=.46,top=2.78,belt=1.84,lean=.05,bow=.12,rake=.22,brow=.25,crown=.05,soft=.13,stations=5,face=face))
    AXLES.extend((d,R,(.90*d,.48,R)) for d in (-1,1))
    # The deflector on the roof, up to the box.
    prof = [(-3.10,2.74),(-2.95,2.84),(-2.55,3.05),(-2.15,3.20),(-1.95,3.24)]
    rows = [[(x,y-.05*(x/.95)**4,z) for x in seq(0,.95,5)] for z,y in prof]
    patch('paint',rows,Y); patch('paint',[[(.95,y-.05,z) for z,y in prof],[(.95,2.70,z) for z,y in prof]],X)
    # The box: rounded edges, ribs, a roller door and a sunset on each side.
    X0,Z0,Z1,Y0,Y1 = 1.213,-1.78,3.655,1.10,3.30
    def cargo(p):
        x,y,z = p.T; a = abs(x)
        return both(both(both(both(a-X0,y-Y1,.05),z-Z1,.05),Z0-z,.05),Y0-y,.03)
    CARGO = Skin(cargo,np.linspace(0,.9,4),np.linspace(1.5,2.9,4),np.linspace(-1.4,3.3,8),(4,4,4),1.2)
    trim = tag('trim',normal=cargo); box_ = CARGO.solid(trim); c = Build(box_,trim)
    c.pocket(CARGO,BACK,box(-1.10,1.24,1.10,3.02,.03),(3.0,4.0),.03,tag('paint',normal=cargo),tag('gloss',NIGHT))
    for y in (1.6,1.95,2.3,2.65): c.line(CARGO,BACK,[(-1.09,y),(1.09,y)],(3.0,4.0),.022,.045)
    c.slab(CARGO,BACK,box(-.16,1.32,.16,1.38),(3.0,4.0),.0,.05,'gloss',NIGHT)
    for y in (1.18,3.16): c.line(CARGO,SIDE,[(-1.70,y),(3.58,y)],(.6,1.6),.035,.010)
    c.emit()
    sun = lambda y0,y1,c: patch('gloss',[[(1.221,y,.95+t*sqrt(max(0,.64-(y-2.17)**2))) for t in seq(-1,1,2)] for y in seq(y0,y1,8 if y1>2.5 else 1)],X,c)
    sun(2.17,2.969,0xffb347)
    for y0,y1 in ((2.02,2.13),(1.83,1.95),(1.63,1.73),(1.46,1.53)): sun(y0,y1,0xff5f7e)
    for z in (0,): block('matte',(0,.74,.9),(1.0,.30,5.3),0x23242c,mirror=False)
    block('matte',(0,1.05,.93),(2.3,.10,5.3),0x23242c,mirror=False)
    # Guards between the wheels, tank, mudflaps, and the bar with the rear lamps.
    for y in (.62,.84): block('metal',(1.10,y,-.15),(.03,.10,2.6),0x9a9da8)
    tube('metal',[(.78,.70,-1.55),(.78,.70,-.65)],.24,0xa8aab4,12)
    block('matte',(.93,.44,2.70),(.46,.52,.03),0x17181f)
    block('matte',(0,.62,3.58),(2.2,.16,.10),0x23242c,mirror=False)
    block('stop',(.80,.62,3.64),(.38,.11,.03),WHITE); block('gloss',(1.05,.62,3.64),(.10,.11,.03),AMBER)
    for x in (-.2,0,.2): block('stop',(x,3.17,3.655),(.10,.05,.03),WHITE,mirror=False)
    block('gloss',(0,.80,3.64),(.46,.115,.02),PLATE,mirror=False)
    wing_mirror(1.32,2.28,-3.30,.075,.24,(1.10,2.52,-3.28),'gloss',NIGHT)
    tyre(.48,.27,.30); barrel(.27,.30,0x4a4c56,0xcfd2da,0x1c1d24); disc_brake(.2,0x55565e,0x7a7c85)
    for a in range(8): spoke([(.06,0,.030,.060),(.14,0,.040,.075),(.21,0,.050,.085),(.258,0,.070,.095)],2*pi*a/8,0xaeb1bb,0xd4d7de,0x4a4c56)
    hub(.085,.105,0x8a8c96,0xd4d7de,6)
    return packed('truck',5200,12,scale=2)

def bus():
    F,R = -3.4,2.6
    def face(k):
        pane(k,FRONT,rounded([(-1.10,1.12,.10),(1.10,1.12,.10),(1.08,2.62,.12),(-1.08,2.62,.12)]),(5.2,6.4))
        pane(k,BACK,rounded([(-.98,1.72,.08),(.98,1.72,.08),(.96,2.50,.10),(-.96,2.50,.10)]),(5.4,6.4))
        # A long band of windows. Doors would only be on the kerb side, so they show as tall ones.
        zs = [-5.62,-4.48,-3.02,-1.50,.02,1.54,3.06,4.50,5.66]
        for a,e in zip(zs,zs[1:]):
            low = .52 if a==-5.62 or a==.02 else 1.30
            pane(k,SIDE,rounded([(a+.05,low,.05),(e-.05,low,.05),(e-.05,2.56,.07),(a+.05,2.56,.07)],3),(.8,1.6))
        # Bands of a sunset under the roof, a dark skirt below.
        for y,c in ((2.885,0xffb347),(2.80,0xff5f7e),(2.715,0x9b5de5)): k.b.pocket(k.shell,SIDE,box(-5.75,y-.032,5.75,y+.032),(.8,1.6),.002,tag('gloss',c,k.body),tag('gloss',c))
        for look,span in ((SIDE,(.8,1.6)),(FRONT,k.N),(BACK,k.E)): k.b.pocket(k.shell,look,box(-6.2,.2,6.2,.50),span,.008,k.plastic,k.plastic)
        k.b.pocket(k.shell,FRONT,box(-1.02,2.74,1.02,3.02,.04),k.N,.02,k.deep)
        k.b.slab(k.shell,FRONT,box(-.90,2.79,.90,2.97,.02),k.N,.010,.05,'lamp',0xc08838,('gloss',NIGHT))
        eyes(k,.72,.66,1.08,.86); grille(k,.40,.62,.82,2)
        k.b.pocket(k.shell,BACK,box(-.52,2.72,.52,2.98,.03),k.E,.02,k.deep)
        k.b.slab(k.shell,BACK,box(-.44,2.77,.44,2.93,.02),k.E,.010,.05,'lamp',0xc08838,('gloss',NIGHT))
        k.b.pocket(k.shell,BACK,box(-.80,.66,.80,1.36,.05),k.E,.02,k.deep)
        for i in range(6): k.b.slab(k.shell,BACK,box(-.78,.72+.10*i,.78,.77+.10*i),k.E,.004,.04,'matte',0x3a3b46)
        eyes(k,.98,.95,1.14,1.45,'stop',.03,WHITE,TAIL,BACK,.03); eyes(k,.98,1.50,1.14,1.64,'gloss',.02,AMBER,('gloss',AMBER),BACK,.02)
        # The roof is a road for a while: flat, as high as the wheels ride, with arrows in
        # the colours of a sunset between ribs, and marker lights along its edges.
        up = (2.9,3.5); z = -4.2
        while z<4.3: k.b.pocket(k.shell,TOP,box(-1.12,z-.03,1.12,z+.03),up,.002,tag('trim',normal=k.body),tag('trim')); z += 1.2
        for z,c in ((-2.4,0x9b5de5),(-.6,0xff5f7e),(1.2,0xffb347),(3,0xffe08a)):
            k.b.pocket(k.shell,TOP,[(0,z-.55),(.82,z+.13),(.82,z+.47),(0,z-.21),(-.82,z+.47),(-.82,z+.13)],up,.002,tag('gloss',c,k.body),tag('gloss',c))
    k = onebox(Q(W=2.55,z=(-6,6),axles=(F,R),track=1.10,radius=.5,arch=.60,low=.30,top=3.2,belt=1.1,lean=.012,bow=.12,rake=.055,brow=.10,crown=.0,soft=.11,stations=15,face=face))
    block('gloss',(0,.60,5.985),(.50,.13,.03),PLATE,mirror=False)
    for i in range(8): block('lamp',(1.12,3.205,-3.6+1.2*i),(.07,.05,.24),0xc08030)
    for z in (-5.0,5.0): block('trim',(0,3.255,z),(1.3,.12,1.2),WHITE,mirror=False)
    wing_mirror(1.44,2.50,-5.86,.08,.24,(1.16,2.86,-5.72),'gloss',NIGHT)
    tyre(.5,.29,.28); barrel(.29,.28,0x4a4c56,0xcfd2da,0x1c1d24); disc_brake(.2,0x55565e,0x7a7c85)
    for a in range(8): spoke([(.06,0,.030,.060),(.14,0,.040,.075),(.21,0,.050,.085),(.278,0,.070,.095)],2*pi*a/8,0xaeb1bb,0xd4d7de,0x4a4c56)
    hub(.085,.105,0x8a8c96,0xd4d7de,6)
    return packed('bus',6400,6,scale=2)

cars = dict(hatch=hatch,sedan=sedan,sports=sports,van=van,pickup=pickup,truck=truck,bus=bus)
file = ROOT/'car-traffic.js'
made = dict(re.findall(r'^ (\w+):\{wheels:(.*?)\}\},$',file.read_text(),re.S|re.M)) if file.exists() else {}
for name in [a for a in args if a in cars] or cars:
    line = cars[name](); made[name] = re.match(r' \w+:\{wheels:(.*)\}\},$',line,re.S)[1]
lines = ['// Generated by tools/car-traffic.blender.py, do not edit. As in car-rival.js, base64, little-endian:',
         '// position i16 (0.1 mm), normal i8 / 127, color u8 sRGB, the number of its part u8, index u16.',
         "'use strict';",'const trafficCar={',f' parts:{list(thin.PARTS)},',*[f' {k}:{{wheels:{made[k]}}}}},' for k in cars if k in made],'};','']
file.write_text('\n'.join(lines))
print(file.stat().st_size,'bytes')
