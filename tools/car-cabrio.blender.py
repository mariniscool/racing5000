# The classic convertible. blender -b --factory-startup --python tools/car-cabrio.blender.py
# A long bonnet between two wings, an open cockpit far back with a hump behind each
# seat, chrome, wire wheels and tan leather.
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from car_kit import *

F,R,TRACK,RADIUS = -1.30,1.24,.755,.335
AXLES.extend((d,z,(TRACK*d,RADIUS,z)) for d in (-1,1) for z in (F,R))

half = spline((-2.12,.60),(-1.8,.755),(F,.825),(-.5,.80),(.25,.805),(R,.865),(1.7,.79),(2.10,.60))
crest = spline((-2.12,.70),(-1.80,.800),(F,.862),(-.6,.820),(.15,.780),(.65,.815),(R,.905),(1.65,.835),(2.10,.67))
middle = spline((-2.12,.62),(-1.75,.735),(-1.25,.835),(-.72,.90),(-.3,.90),(.5,.87),(1.2,.86),(1.65,.80),(2.10,.655))
def flank(z,y):
    x = half(z)-.075*np.clip((.52-y)/.34,0,1.1)**2-.17*np.clip((y-.56)/.40,0,2)**2
    for c in (F,R):
        r = np.hypot(z-c,y-RADIUS)
        x = x+.034*(1-step(.40,.55,r))
    return x-.014*bell(y,.36,.08)*step(-.85,-.5,z)*(1-step(.45,.8,z))
def nose(x,y):
    a = abs(x)
    return -2.135+.30*np.clip(a/.70,0,2)**2.5+.13*np.clip((y-.50)/.25,0,2)**2+.10*np.clip((.42-y)/.25,0,1)**2
def tail(x,y):
    a = abs(x)
    return 2.095-.27*np.clip(a/.70,0,2)**2.5-.16*np.clip((y-.52)/.28,0,2)**2-.14*np.clip((.46-y)/.28,0,1)**2
def top(x,z):
    a = abs(x); w = step(.20,.60,a)
    # The wings stand over the bonnet, which has a long bulge of its own.
    h = middle(z)*(1-w)+crest(z)*w+.030*(1-step(.10,.20,a))*step(-1.95,-1.5,z)*(1-step(-1.0,-.66,z))
    return h+.125*np.exp(-(abs(a-.335)/.185)**2.6)*step(.60,.80,z)*(1-step(.85,1.72,z))
def body(p):
    x,y,z = p.T; a = abs(x)
    f = both((a-flank(z,y))*.95,(y-top(a,z))*.96,.15)
    f = both(f,(nose(a,y)-z)*.93,.12)
    f = both(f,(z-tail(a,y))*.93,.12)
    return both(f,.175-y+.05*step(1.3,2.0,z)+.03*step(1.5,2.1,-z),.09)
def room(p):
    x,y,z = p.T; a = abs(x)
    f = both(a-(.615-.05*step(.2,.75,z)),both(-.50-z+.10*(a/.6)**2,z-.80+.10*(a/.6)**3,.01),.14)
    return both(both(f,.215-y,.05),y-1.25,.01)

SHELL = Skin(body,np.linspace(0,.46,9),np.linspace(.42,.50,3),np.concatenate([np.linspace(-1.60,-.8,10),np.linspace(-.66,.66,11),np.linspace(.78,1.60,11)]),(8,10,8))
WELL = Skin(room,np.linspace(0,.36,3),[.45,.62,.8,1.1],np.linspace(-.30,.55,7),(5,3,5))

LEATHER,LIGHT,WOOD,CARPET = 0xa86a3c,0xc48a55,0x6b3a1e,0x3a2a26
CHROME = 0xe2e5ec
skin = tag('paint',normal=body); deep = tag('gloss',0x0e0e15,body)
well = tag('matte',lambda p,n: CARPET if p[1]<.45 else LEATHER)
main = SHELL.solid(skin)
combine(main,WELL.solid(well),'DIFFERENCE')
b = Build(main,skin)

# Shut lines: doors, bonnet and boot.
b.line(SHELL,SIDE,through([(-.40,.99),(-.405,.78),(-.40,.52),(-.355,.35),(-.22,.305),(.28,.31),(.43,.38),(.475,.55),(.46,.76),(.45,.99)]),(.4,1.3))
b.line(SHELL,TOP,through([(-.05,-1.87),(.22,-1.84),(.36,-1.72),(.43,-1.4),(.48,-1.0),(.51,-.68)]),(.55,1.3))
b.line(SHELL,TOP,through([(-.05,-.625),(.26,-.63),(.51,-.68)]),(.55,1.3))
b.line(SHELL,TOP,through([(-.05,1.30),(.33,1.32),(.46,1.40),(.47,1.6),(.42,1.86),(.30,1.95),(-.05,1.965)]),(.55,1.3))

# Round lamps in the ends of the wings, a wide oval mouth with thin bars.
chrome = ('metal',0xb8bcc8)
def ring(look,at,r,r1,span,top=-.007,deep=.03,s=1):
    b.slab(SHELL,look,[disc(*at,r,28,s),disc(*at,r1,28,s)],span,top,deep,'metal',CHROME,chrome)
eye,E = slanted(0,-1.95,.10),(.575,.655)
span = (-.4,.6)
b.pocket(SHELL,eye,disc(*E,.103,28),span,.06,deep)
ring(eye,E,.106,.090,span,-.010)
b.slab(SHELL,eye,[disc(*E,.088,28),disc(*E,.060,28)],span,.010,.05,'lamp',0xb4b4b4,chrome)
b.slab(SHELL,eye,[disc(*E,.058,28),disc(*E,.034,20)],span,.018,.05,'metal',0xd5d8e0,chrome)
b.slab(SHELL,eye,disc(*E,.032,20),span,.008,.05,'lamp',0xffffff,chrome)
b.sheet(SHELL,eye,disc(*E,.090,28),span,-.002,'lens')
S = (.575,.47)
b.pocket(SHELL,eye,disc(*S,.040,20),span,.02,deep); ring(eye,S,.043,.034,span)
b.slab(SHELL,eye,disc(*S,.033,20),span,.0,.018,'lamp',0xb08050,chrome)
mouth = [(.40*np.sign(cos(t))*abs(cos(t))**.72,.475+.088*np.sign(sin(t))*abs(sin(t))**.8) for t in seq(0,2*pi,40)[:-1]]
mouth = [(x+.0003*i,y) for i,(x,y) in enumerate(mouth)]
b.pocket(SHELL,FRONT,mouth,(1.5,2.4),.09,deep)
b.slab(SHELL,FRONT,[grow(mouth,.014),grow(mouth,-.004)],(1.5,2.4),-.010,.03,'metal',CHROME,chrome)
for i in range(10):
    x = i*.040; h = .088*max(0,1-abs(x/.40)**2.8)**.5
    if h>.02: b.slab(SHELL,FRONT,box(x-.004,.475-h,x+.004,.475+h),(1.5,2.4),.018,.05,'metal',0xc9ccd6,chrome)
b.slab(SHELL,FRONT,box(-.39,.470,.39,.482),(1.5,2.4),.012,.05,'metal',CHROME,chrome)

# Two round lamps on each side of the tail and a plate between them.
rear = slanted(0,1.95,.30)
for at,r,c in (((.575,.640),.052,0xffffff),((.590,.520),.040,0xc0c0c0)):
    b.pocket(SHELL,rear,disc(*at,r,26),span,.03,deep); ring(rear,at,r+.004,r-.009,span,-.012)
    b.slab(SHELL,rear,[disc(*at,r-.010,26),disc(*at,r*.38,18)],span,-.004,.025,'stop',c,('gloss',0x813043))
    b.slab(SHELL,rear,disc(*at,r*.36,18),span,-.010,.02,'metal',CHROME,chrome)
combine(main,BACK.prism(rounded([(-.245,.485,.015),(.245,.485,.015),(.245,.645,.015),(-.245,.645,.015)]),2.012,2.4,deep),'DIFFERENCE')

# Chrome along the sills and round the wheels.
b.slab(SHELL,SIDE,rounded([(-.80,.252,.006),(.76,.252,.006),(.76,.270,.006),(-.80,.270,.006)]),(.3,1.3),-.006,.01,'metal',CHROME,chrome)
b.under(SHELL,.212)
liner = tag('matte',0x17181f)
for c in (F,R): arch(main,c,RADIUS+.012,.392,.44,liner)
b.emit()
lips(main,[skin],[liner],.010)
for line in seams(main,[skin],[well]): bead('matte',line,.019,LEATHER,8)

# Bumpers: a rounded blade that follows each end, with an overrider on each side.
def bumper(z,y,reach,h=.036,t=.026):
    end = nose if z<0 else tail
    d = -1 if z<0 else 1
    def at(x): return V((x,y,float(end(np.array(x),np.array(y)))+d*.055))
    pts = [at(x) for x in seq(0,reach,12)]
    last = pts[-1]; pts += [last+V((.045,0,-d*.075)),last+V((.060,0,-d*.17))]
    rows = []
    for j,p in enumerate(pts):
        a = (pts[min(j+1,len(pts)-1)]-pts[max(j-1,0)]).normalized()
        out = V((-a.z*d*-1,0,a.x*d*-1)); out = out if out.z*d>0 or out.x>0 else -out
        k = 1 if j<len(pts)-1 else .3
        rows.append([p+Y*h*k*sin(q)+out*t*k*cos(q) for q in seq(0,2*pi,12)[:-1]])
    patch('metal',rows,-1 if d>0 else 1,CHROME,cycle=True)
    patch('metal',[rows[-1],[pts[-1]]*12],1 if d>0 else -1,CHROME,cycle=True)
    p = at(.27); q = [p+V((0,s*.082,d*.020)) for s in (-1,-.6,0,.6,1)]
    rr = [[c+X*w*cos(k)+Z*w*1.2*sin(k) for k in seq(0,2*pi,10)[:-1]] for c,w in zip(q,(.012,.024,.027,.024,.012))]
    patch('metal',rr,1,CHROME,cycle=True)
bumper(-1,.335,.60); bumper(1,.385,.60)
for x in (.25,): tube('gloss',[(x,.335,-2.13),(x,.335,-1.98)],.018,BLACK,6)

# The windscreen: a curved frame with a pane in it, seen from both sides.
def screen(t,v):
    # t from the middle (0) to the side (1), v from the cowl (0) to the top (1).
    x = .665*sin(t*pi/2*.92)/sin(pi/2*.92); bend = .235*(1-cos(t*pi/2*.92))
    foot = V((x,.888-.045*t**3,-.665+bend*1.15)); head = V((x*.90,1.158-.030*t**2.5,-.455+bend*.95))
    return foot.lerp(head,v)
ts = seq(0,1,12)
frame = [screen(t,0) for t in ts]+[screen(1,v) for v in seq(0,1,5)[1:]]+[screen(t,1) for t in ts[::-1][1:]]
bead('metal',frame,.013,CHROME,8)
grid = [[screen(t,v) for t in ts] for v in (.0,.5,1)]
patch('glass',[[p-Z*.002 for p in r] for r in grid],-Z); patch('glass',[[p+Z*.002 for p in r] for r in grid],Z)
bead('matte',[p+V((0,-.012,.0)) for p in frame[:13]],.015,0x15161d,6)
tube('metal',[(0,.92,-.62),(0,1.05,-.50)],.007,CHROME,6,False)
block('metal',(0,1.075,-.475),(.20,.05,.016),CHROME,mirror=False); block('gloss',(0,1.075,-.465),(.185,.038,.002),0x8a93a0,mirror=False)
for x in (-.34,.12):
    foot = V((x,.905,-.685+.1*x*x)); tip = screen((abs(x+.22)/.665)**1.05,.52)
    tip = V((x+.22,tip.y+.004,tip.z-.012))
    tube('metal',[foot,foot.lerp(tip,.5)+V((0,.004,-.006)),tip],.006,CHROME,5,False)
    tube('matte',[tip+V((-.13,-.035,-.010)),tip,tip+V((.13,.020,.006))],.006,RUBBER,5,False)

# Small chrome: handles, a round mirror on each door, the fuel cap.
def on(z,y): return float(flank(np.array(z),np.array(y)))
x0 = on(.36,.70)
tube('metal',[(x0-.03,.70,.40),(x0-.004,.703,.395),(x0+.002,.703,.30),(x0-.03,.70,.29)],.0085,CHROME,6)
tube('metal',[(.735,.80,-.36),(.78,.90,-.37)],.007,CHROME,6)
def glass(s,r): return [(.79+r*cos(a),.925+r*sin(a),-.375+s) for a in seq(0,2*pi,18)[:-1]]
patch('metal',[glass(*v) for v in ((-.035,0),(-.028,.030),(-.010,.050),(.008,.056))],1,CHROME,cycle=True)
patch('metal',[glass(.008,.056),glass(.010,.048),glass(.006,0)],1,0xc0d5e0,cycle=True)
h = float(top(np.array(.56),np.array(1.12)))
patch('metal',[[(.56+r*cos(a),h+s-.05*r*cos(a)/.05*.12,1.12+r*sin(a)) for a in seq(0,2*pi,18)[:-1]] for s,r in ((-.03,.050),(.012,.050),(.018,.042),(.019,0))],-1,CHROME,cycle=True)
tailpipe(.40,.235,2.055,.034,.30)

# The cockpit, in tan leather and wood.
seat(.30,.18,.145,LEATHER,LIGHT,0x7a4526,.50,False,.20,.90)
if True:
    patch('paint',[[(u,h-.025*(u/.6)**2,s+.09*(u/.6)**2) for u in seq(0,.60,10)] for s,h in ((-.62,.875),(-.50,.878),(-.455,.868),(-.44,.845))],-1)
    patch('matte',[[(u,h-.025*(u/.6)**2,s+.09*(u/.6)**2) for u in seq(0,.60,10)] for s,h in ((-.44,.845),(-.432,.80),(-.438,.735),(-.455,.715),(-.52,.70))],-1,WOOD)
for x,r in ((-.385,.052),(-.255,.052),(-.10,.032),(.0,.032),(.10,.032)):
    z = -.434+.09*(x/.6)**2
    face = [(x+r*cos(a),.785+r*sin(a),z+.006) for a in seq(0,2*pi,20)[:-1]]
    patch('gloss',[face,[(x,.785,z+.006)]*20],1,0x14151b,cycle=True,mirror=False)
    tube('metal',[(x+r*cos(a),.785+r*sin(a),z+.006) for a in seq(0,2*pi,18)],.005,CHROME,5,False)
    tube('matte',[(x-.2*r,.785-.3*r,z+.008),(x+.55*r,.785+.6*r,z+.008)],.0022,0xffe0b0,4,False)
steering(-.32,.800,-.235,.175,WOOD,CHROME,.32,.0125,.22)
driver(-.30,.36,.17,(-.32,.800,-.235,.175),0x33475e,0x35b5ad,0xf0e4cb)
console(-.52,.30,.34,.2,LEATHER,0x14151b)
for z0,z1 in ((-.30,.42),): block('matte',(.602,.62,(z0+z1)/2),(.05,.05,z1-z0),LIGHT)

tyre(RADIUS,.225,.185,0x24242c,0x101017,0xe6dcc6)
barrel(.225,.185,0xc9ccd6,0xf0f2f6,0x7d808c,depth=.05)
disc_brake(.15,0x8d9099,0xb0b3bc)
for k in range(32):
    a = 2*pi*k/32; d = (-1)**k
    radial,across = Y*cos(a)+Z*sin(a),X.cross(Y*cos(a)+Z*sin(a))
    inner = radial*.036+across*.022*d+X*(.084 if k%4<2 else .055)
    outer = radial*.212+across*.006*d+X*(.052 if k%4<2 else .070)
    e = (outer-inner).normalized(); u = e.orthogonal().normalized()*.0034; w = e.cross(u)
    patch('spokes',[[p+u*cos(t)+w*sin(t) for t in seq(0,2*pi,3)[:-1]] for p in (inner,outer)],-1,0xe2e5ec,cycle=True,mirror=False)
hub(.040,.096,0xd5d8e0,0xf0f2f6)
for k in range(2):
    a = pi*k+.4
    spoke([(.004,0,.012,.108),(.030,0,.010,.112),(.058,0,.005,.104)],a,0xe2e5ec,0xf0f2f6,0x8a8d98)

data = finish()
limits(data,((-2.26,-2.12),(2.08,2.22),(.84,1.0),(1.12,1.22),(.10,.20)),(F,R),TRACK,RADIUS,0)
save('cabrio',f'fit:{{axles:[{F},{R}],track:{TRACK},radius:{RADIUS},pipes:[.40,.235,2.055],paint:0x9c1f2c,rim:.225,blur:0x8d9098,shade:[.88,2.2]}},tail:[.58,.60,1.98],plate:[.565,2.012,0],',data)
