# The compact hatchback. blender -b --factory-startup --python tools/car-hatch.blender.py
# Short, upright and round-eyed: wheels at the corners, thick pillars behind the doors
# and a dark roof with a spoiler.
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from car_kit import *

F,R,TRACK,RADIUS = -1.25,1.25,.835,.35
AXLES.extend((d,z,(TRACK*d,RADIUS,z)) for d in (-1,1) for z in (F,R))

# The body up to the belt.
half = spline((-1.92,.76),(-1.7,.86),(F,.912),(-.4,.888),(.4,.892),(R,.93),(1.65,.885),(1.88,.80))
hood = spline((-1.92,.725),(-1.72,.80),(-1.25,.885),(-.85,.945),(-.3,.975),(.6,1.0),(1.4,1.035),(1.9,1.02))
def flare(z,y):
    out = 0
    for c in (F,R):
        r = np.hypot(z-c,(y-RADIUS)*.96)
        out = out+.055*(1-step(.43,.56,r))
    return out
def flank(z,y):
    door = step(-.86,-.45,z)*(1-step(.45,.85,z))
    x = half(z)-.07*np.clip((.60-y)/.44,0,1)**2-.13*np.clip((y-.66)/.42,0,2)**2
    # The doors are hollow low down, under a soft fold.
    return x-door*.024*bell(y,.44,.13)+.010*bell(y,.76,.07)*step(-1.1,-.5,z)+flare(z,y)
def nose(x,y):
    a = abs(x)
    return -1.93+.19*np.clip(a/.8,0,2)**2.5+.12*np.clip((y-.58)/.3,0,1)**2+.05*np.clip((.36-y)/.2,0,1)**2-.02*bell(y,.36,.08)
def tail(x,y):
    a = abs(x)
    return 1.885-.17*np.clip(a/.85,0,2)**2.6-.055*step(.56,.66,y)-.10*np.clip((y-.66)/.5,0,1.2)**2-.05*np.clip((.40-y)/.25,0,1)**2
def top(x,z):
    a = abs(x)
    return hood(z)+.035*(1-(a/.8)**2)+.045*bell(a,.70,.14)*bell(z,F-.02,.55)
def body(p):
    x,y,z = p.T; a = abs(x)
    f = both((a-flank(z,y))*.97,(y-top(a,z))*.97,.13)
    f = both(f,(nose(a,y)-z)*.96,.17)
    f = both(f,(z-tail(a,y))*.97,.13)
    return both(f,.165-y+.04*step(1.3,1.9,z)+.02*step(1.5,1.9,-z),.07)

# The cabin on it: an upright screen, a level roof and a tailgate that starts late.
roof = spline((-.75,1.30),(-.25,1.42),(.25,1.468),(.9,1.462),(1.5,1.405),(1.8,1.36))
def cabin(p):
    x,y,z = p.T; a = abs(x)
    side = (a-(.838-.40*np.clip(y-.98,-.02,1)-.10*np.clip(y-1.02,0,1)**2+.02*step(.3,1.3,z)))*.93
    lid = (y-roof(z)+.075*(a/.62)**2.2)*.98
    screen = (-.98+1.28*(y-.95)+.20*a*a-z)*.615
    back = (z-(1.775-.62*np.clip(y-1.02,0,1)-.16*a**2.4))*.87
    f = both(both(side,lid,.085),screen,.06)
    return both(both(f,back,.09),.78-y,.03)
def outer(p): return either(body(p),cabin(p),.06)
def room(p):
    x,y,z = p.T; a = abs(x)
    well = both(both(a-.70,-.74-z,.05),both(z-1.42,.20-y,.05),.05)
    well = np.maximum(well,.56*step(.7,1.0,z)+.2-y)
    return either(cabin(p)+.022,both(well,y-1.0,.02),.02)

SHELL = Skin(body,np.linspace(0,.60,8),np.linspace(.37,.47,3),np.concatenate([np.linspace(-1.58,-.8,11),np.linspace(-.68,.68,11),np.linspace(.8,1.56,11)]),(8,11,7))
CABIN = Skin(cabin,np.linspace(0,.42,6),[.95,1.0,1.05],np.linspace(-.35,1.22,15),(6,7,6))
WELL = Skin(room,np.linspace(0,.42,3),[.8,1.0],np.linspace(-.4,1.1,7),(3,4,3))

skin = tag('paint',normal=outer)
night = tag('gloss',0x15161d,outer); plastic = tag('matte',0x1b1c24,outer); deep = tag('gloss',0x0e0e15,body)
well = tag('matte',lambda p,n: 0x3a3542 if p[1]<.62 else 0x6d6470 if p[1]<.80 else 0x2b2833)
main = SHELL.solid(skin)
combine(main,CABIN.solid(skin),'UNION')
combine(main,WELL.solid(well),'DIFFERENCE')
b = Build(main,skin)

# A dark roof, and one dark band of glass round to the thick pillars.
b.pocket(CABIN,SIDE,rounded([(-.93,.995,.03),(.98,1.035,.05),(1.13,1.378,.05),(.55,1.398,.3),(-.15,1.366,.12)],6),(.4,1.2),.004,night)
b.pocket(CABIN,TOP,rounded([(-.2,-.36,.02),(.60,-.36,.10),(.585,1.60,.06),(-.2,1.60,.02)]),(1.30,1.7),.003,night)
for shape in (rounded([(-.80,1.012,.03),(.27,1.024,.03),(.31,1.372,.04),(-.14,1.345,.10)],5),
              rounded([(.36,1.026,.03),(.90,1.044,.05),(1.03,1.350,.05),(.40,1.374,.03)],5)):
    b.window(CABIN,SIDE,shape,(.4,1.2))
for look,shape,span in ((FRONT,rounded([(-.745,.985,.05),(.745,.985,.05),(.56,1.372,.09),(-.56,1.372,.09)],6),(-.2,1.6)),
                        (BACK,rounded([(-.66,1.085,.08),(.66,1.085,.08),(.545,1.345,.09),(-.545,1.345,.09)],6),(1.0,2.2))):
    b.pocket(CABIN,look,grow(shape,.018),span,.003,night)
    b.window(CABIN,look,shape,span,.008)

# Shut lines: doors, bonnet and tailgate.
doorline = through([(-.80,1.02),(-.79,.80),(-.775,.52),(-.70,.335),(-.55,.30),(0,.297),(.32,.31),(.47,.42),(.44,.62),(.36,.82),(.335,1.03)],5)
b.line(SHELL,SIDE,doorline,(.45,1.3))
b.line(SHELL,TOP,through([(-.05,-1.735),(.30,-1.725),(.545,-1.62),(.60,-1.35),(.655,-1.0),(.70,-.84)]),(.6,1.3))
gate = [(-.05,.60),(.50,.602),(.665,.64),(.72,.78),(.715,.95),(.69,1.03)]
b.line(SHELL,BACK,through(gate),(1.2,2.2))
b.line(CABIN,BACK,through([(.70,1.015),(.655,1.15),(.60,1.30),(.565,1.385)]),(1.0,2.2))
b.line(SHELL,SIDE,disc(1.02,.80,.062,18)+[disc(1.02,.80,.062,18)[0]],(.5,1.3),.005,.006)

# A plastic hem all round, from bumper to sill.
b.pocket(SHELL,SIDE,rounded([(-.84,.10,0),(.84,.10,0),(.80,.262,.02),(-.80,.262,.02)]),(.3,1.3),.006,plastic,plastic)

# The face: round eyes in a dark band, a wide mouth below.
eye = slanted(0,-1.7,.38)
def seen(x,y,r,s=1): return disc(x,y,r,30,s)
b.pocket(SHELL,FRONT,rounded([(-.60,.640,.03),(.60,.640,.03),(.60,.725,.03),(-.60,.725,.03)]),(1.2,2.2),.012,deep)
E1 = (.625,.684)
b.pocket(SHELL,eye,seen(*E1,.140),(-.4,.6),.075,deep)
b.slab(SHELL,eye,[seen(*E1,.141),seen(*E1,.126)],(-.4,.6),-.006,.03,'metal',0xd9dbe2,('metal',0x9a9da8))
b.slab(SHELL,eye,[seen(*E1,.119),seen(*E1,.098)],(-.4,.6),.018,.05,'lamp',0xffffff,('gloss',0x3a3a46))
b.slab(SHELL,eye,seen(*E1,.050),(-.4,.6),.030,.07,'lamp',0xd8d8d8,('metal',0x9a9da8))
b.slab(SHELL,eye,[seen(*E1,.066),seen(*E1,.053)],(-.4,.6),.022,.07,'metal',0x9a9da8,('metal',0x5a5d68))
b.sheet(SHELL,eye,seen(*E1,.127),(-.4,.6),.004,'lens')
b.slab(SHELL,FRONT,rounded([(-.4,.676,.004),(.4,.676,.004),(.4,.690,.004),(-.4,.690,.004)]),(1.2,2.2),.002,.02,'metal',SILVER)
mouth = rounded([(-.56,.255,.05),(.56,.255,.05),(.66,.44,.06),(-.66,.44,.06)])
b.pocket(SHELL,FRONT,mouth,(1.2,2.2),.10,deep)
for i in range(4):
    y = .285+i*.040
    b.slab(SHELL,FRONT,box(-.70,y,.70,y+.013),(1.2,2.2),.022,.07,'matte',0x31303d,('matte',0x1b1b24))
for d in (.24,.48): b.slab(SHELL,FRONT,box(d,.25,d+.012,.45),(1.2,2.2),.03,.07,'matte',0x31303d,('matte',0x1b1b24))
b.slab(SHELL,FRONT,[grow(mouth,.012),mouth],(1.2,2.2),-.005,.02,'gloss',0x23242c)
fog = rounded([(.70,.30,.02),(.80,.31,.02),(.80,.43,.02),(.715,.43,.02)])
b.pocket(SHELL,FRONT,fog,(1.2,2.2),.05,deep)
b.slab(SHELL,FRONT,rounded([(.716,.335,.01),(.79,.34,.01),(.79,.352,.005),(.718,.347,.005)]),(1.2,2.2),.012,.04,'lamp',0xdddddd)
b.pocket(SHELL,FRONT,box(-1.2,.05,1.2,.225),(1.5,2.2),.005,plastic,plastic)

# The tail: upright lamps at the corners, a plate in the tailgate and a dark bumper.
corner = slanted(0,1.72,.42)
lamp = rounded([(.625,.665,.035),(.815,.675,.05),(.80,.985,.06),(.655,.985,.035)],6)
b.pocket(SHELL,corner,lamp,(-.4,.5),.06,deep)
b.slab(SHELL,corner,[grow(lamp,-.016),grow(lamp,-.036)],(-.4,.5),.010,.05,'stop',0xffffff,('gloss',0x813043))
for i in range(3):
    y = .735+.078*i
    b.slab(SHELL,corner,rounded([(.672,y,.012),(.757,y+.002,.012),(.754,y+.036,.012),(.676,y+.034,.012)]),(-.4,.5),.020,.05,'stop',0xb8b8b8,('gloss',0x813043))
b.sheet(SHELL,corner,grow(lamp,-.003),(-.4,.5),.004,'lens')
b.slab(SHELL,corner,[grow(lamp,.004),grow(lamp,-.005)],(-.4,.5),-.003,.02,'gloss',0x23242c)
b.pocket(SHELL,BACK,rounded([(-.60,.845,.012),(.60,.845,.012),(.60,.885,.012),(-.60,.885,.012)]),(1.2,2.2),.010,deep)
b.slab(SHELL,BACK,rounded([(-.58,.858,.004),(.58,.858,.004),(.58,.872,.004),(-.58,.872,.004)]),(1.2,2.2),.004,.02,'stop',0xc8c8c8,('gloss',0x813043))
flat = tag('matte',RUBBER)
combine(main,BACK.prism(rounded([(-.255,.665,.02),(.255,.665,.02),(.255,.825,.02),(-.255,.825,.02)]),1.775,2.4,flat),'DIFFERENCE')
hem = rounded([(-1.2,.05,0),(1.2,.05,0),(1.2,.33,0),(.80,.33,.05),(.62,.435,.06),(-.62,.435,.06),(-.80,.33,.05),(-1.2,.33,0)])
b.pocket(SHELL,BACK,hem,(1.5,2.4),.006,plastic,plastic)
for d in (.13,.0): b.slab(SHELL,BACK,box(d-.008,.17,d+.008,.30),(1.4,2.4),-.03,.06,'gloss',BLACK)
b.slab(SHELL,BACK,rounded([(.60,.485,.008),(.76,.488,.008),(.76,.512,.008),(.60,.509,.008)]),(1.2,2.2),-.002,.02,'stop',0x909090)
b.pocket(SHELL,BACK,rounded([(.245,.17,.03),(.455,.17,.03),(.455,.31,.06),(.245,.31,.06)]),(1.4,2.4),.09,deep)
tailpipe(.35,.243,1.885,.055,.17)

arch(main,F,RADIUS+.012,.428,.55,tag('matte',0x17181f)); arch(main,R,RADIUS+.012,.428,.55,len(TAGS)-1)
liner = [len(TAGS)-1]
b.emit(sort=lambda c,n,m: np.where((m==skin)&(n[:,1]<-.8)&(c[:,1]<.25),flat,m))
lips(main,[skin,plastic],liner,.010,'matte',0x1b1c24)

# A spoiler carries the roof on over the rear window.
def blade(u,v):
    # u from the middle to the end, v from the roof back over the edge and under.
    x = .585*u; e = u**6
    z,h = [(1.40,1.408),(1.55,1.402),(1.66,1.400),(1.685,1.392),(1.68,1.378),(1.60,1.374),(1.47,1.368)][v]
    return (x,h-.072*(x/.62)**2.2-.012*e,z-.17*x**2.4-.03*e)
us = seq(0,1,14)
patch('gloss',[[blade(u,v) for u in us] for v in range(4)],Y,0x15161d)
patch('gloss',[[blade(u,v) for u in us] for v in range(3,7)],-Y,0x15161d)
patch('gloss',[[blade(1,v) for v in (0,1,2,3)],[blade(1,v) for v in (6,5,4,3)]],X,0x15161d)
patch('stop',[[(x,1.387-.072*(x/.62)**2.2,1.687-.17*x**2.4) for x in seq(0,.17,4)],[(x,1.378-.072*(x/.62)**2.2,1.686-.17*x**2.4) for x in seq(0,.17,4)]],Z,0xc0c0c0)

wing_mirror(.985,1.045,-.60,.095,.066,(.80,1.0,-.62),'gloss',0x15161d)
# Handles, wipers and an aerial.
for z in (.20,):
    y,x0 = .885,flank(np.array(z),np.array(.885))
    tube('gloss',[(x0-.012,y,z-.075),(x0+.014,y+.002,z-.06),(x0+.016,y+.002,z+.05),(x0-.012,y,z+.065)],.010,0x15161d,6)
def glassy(x,y): return V((x,y,-.98+1.28*(y-.95)+.20*x*x))
for x in (-.40,.20):
    tube('matte',[glassy(x+.36*t,1.0+.055*t*t)+V((0,.008,-.012)) for t in seq(-.1,1,7)],.008,RUBBER,5,False)
    tube('matte',[glassy(x,.975)+V((0,0,-.005)),glassy(x+.05,1.0)+V((0,.02,-.02)),glassy(x+.16,1.01)+V((0,.014,-.018))],.008,BLACK,5,False)
tube('gloss',[(0,1.462,1.22),(0,1.50,1.30),(0,1.575,1.42)],.008,0x15161d,6,False)

# Inside.
seat(.37,.16,.19,0x2e2b38,0x5b5663,0xf2b63c); seat(.37,.92,.36,0x2e2b38,0x5b5663,0x2e2b38,.42,False)
dashboard(-.42,.95,.72,0x2b2833,0xf2b63c); steering(-.37,.905,-.24,.165); console(-.5,.55)
block('matte',(0,1.33,-.34),(.24,.06,.03),RUBBER,mirror=False)

tyre(RADIUS,.238,.225)
barrel(.238,.225,0x2a2b33,0xe6e8ee,0x1c1d24)
disc_brake(.185,0xe2b02c,0xffd65a)
for k in range(5):
    a = 2*pi*k/5
    spoke([(.045,0,.036,.080),(.10,0,.030,.098),(.17,0,.038,.106),(.225,0,.060,.099)],a,0xd4d7de,0xf4f5f8,0x5d6068)
hub(.056,.092,0x2a2b33,0xd4d7de,5)

data = finish()
limits(data,((-2.0,-1.88),(1.84,1.95),(.95,1.12),(1.46,1.60),(.10,.20)),(F,R),TRACK,RADIUS,0)
save('hatch',f'fit:{{axles:[{F},{R}],track:{TRACK},radius:{RADIUS},pipes:[.35,.243,1.885],paint:0xf2b63c,rim:.238,blur:0x7d8088,shade:[.96,1.97]}},tail:[.72,.82,1.80],plate:[.745,1.775,0],',data)
