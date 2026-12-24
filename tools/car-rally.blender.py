# The rally car. blender -b --factory-startup --python tools/car-rally.blender.py
# A boxy saloon with square blisters over the wheels, lamps on the bonnet, a scoop on
# the roof, a cage inside and a big wing on the boot.
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from car_kit import *

F,R,TRACK,RADIUS = -1.29,1.25,.865,.355
AXLES.extend((d,z,(TRACK*d,RADIUS,z)) for d in (-1,1) for z in (F,R))

half = spline((-2.02,.80),(-1.6,.845),(-.8,.865),(.4,.872),(1.3,.862),(2.0,.825))
hood = spline((-2.02,.755),(-1.5,.835),(-.85,.905),(-.2,.93),(.8,.95),(1.3,.965),(1.95,.945))
def blister(z,y):
    # Square shoulders round each wheel that end in a crisp edge.
    out = 0
    for c in (F,R):
        r = (abs(z-c)**3.6+(abs(y-RADIUS+.02)*1.0)**3.6)**(1/3.6)
        out = out+.118*(1-step(.475,.545,r))
    return out
def flank(z,y):
    x = half(z)-.035*np.clip((.55-y)/.40,0,1)**2-.10*np.clip((y-.64)/.34,0,2)**1.7
    return x+.012*step(.60,.625,y)*(1-step(.66,.74,y))-.012*bell(y,.42,.09)+blister(z,y)
def nose(x,y):
    a = abs(x)
    return -2.055+.07*np.clip(a/.8,0,2)**3+.10*np.clip((y-.48)/.4,0,1)-.030*(1-step(.44,.47,y))+.04*np.clip((.28-y)/.12,0,1)**2
def tail(x,y):
    a = abs(x)
    return 1.985-.06*np.clip(a/.8,0,2)**3-.035*np.clip((y-.5)/.45,0,1)+.025*(1-step(.50,.53,y))-.05*np.clip((.36-y)/.2,0,1)**2
def top(x,z):
    a = abs(x)
    vents = .018*step(.18,.21,a)*(1-step(.47,.50,a))*step(-1.75,-1.70,z)*(1-step(-1.0,-.95,z))
    return hood(z)+.022*(1-(a/.8)**2)+vents
def body(p):
    x,y,z = p.T; a = abs(x)
    f = both((a-flank(z,y))*.97,(y-top(a,z))*.98,.06)
    f = both(f,(nose(a,y)-z)*.97,.09)
    f = both(f,(z-tail(a,y))*.98,.08)
    return both(f,.19-y+.06*step(1.45,1.95,z),.04)

roof = spline((-.75,1.27),(-.3,1.355),(.1,1.385),(.5,1.375),(.9,1.32))
def cabin(p):
    x,y,z = p.T; a = abs(x)
    side = (a-(.795-.385*np.clip(y-.93,-.02,1)))*.93
    lid = (y-roof(z)+.035*(a/.6)**2.4)*.98
    screen = (-.86+1.22*(y-.92)+.10*a*a-z)*.63
    back = (z-(1.33-1.42*np.clip(y-.95,-.1,1)-.06*a**2))*.57
    f = both(both(side,lid,.055),screen,.045)
    return both(both(f,back,.05),.74-y,.03)
def outer(p): return either(body(p),cabin(p),.025)
def room(p):
    x,y,z = p.T; a = abs(x)
    well = both(both(a-.70,-.72-z,.04),both(z-1.08,.215-y,.04),.04)
    well = np.maximum(well,.64*step(.50,.78,z)+.2-y)
    return either(np.maximum(cabin(p)+.020,.84*step(.50,.78,z)-y),both(well,y-.95,.02),.02)

SHELL = Skin(body,np.linspace(0,.66,7),np.linspace(.36,.60,3),np.concatenate([np.linspace(-1.84,-1.80,2),np.linspace(-1.7,-.8,13),np.linspace(-.7,.7,7),np.linspace(.76,1.80,13)]),(5,8,6))
CABIN = Skin(cabin,np.linspace(0,.44,5),[.92,1.0,1.10],np.linspace(-.40,.62,9),(6,7,6))
WELL = Skin(room,np.linspace(0,.42,3),[.8,1.0],np.linspace(-.40,.62,6),(3,4,3))

SUN = 0xff9a2e,0xf0386b,0x6a3fc4   # The livery: the stripes of a sunset.
skin = tag('paint',normal=outer)
night = tag('gloss',0x15161d,outer); plastic = tag('matte',0x1b1c24,outer); deep = tag('gloss',0x0e0e15,body)
stripes = [tag('gloss',c,outer) for c in SUN]
well = tag('matte',lambda p,n: 0x24252c if p[1]<.60 else 0x3a3b44)
main = SHELL.solid(skin)
combine(main,CABIN.solid(skin),'UNION')
combine(main,WELL.solid(well),'DIFFERENCE')
b = Build(main,skin)

side = (.35,1.3)
# A roundel with the number on each door.
white = tag('gloss',0xf6f3ea,body); ink = tag('gloss',0x17171d,body)
b.pocket(SHELL,SIDE,disc(.02,.60,.178,30),side,.0020,ink,ink)
b.pocket(SHELL,SIDE,disc(.02,.60,.168,30),side,.0026,white,white)

# Windows.
for shape,dark in ((rounded([(-.735,.968,.02),(.215,.972,.02),(.235,1.310,.03),(-.345,1.290,.04)],4),1),
                   (rounded([(.285,.972,.02),(.95,.985,.03),(.60,1.300,.04),(.300,1.310,.02)],4),1)):
    b.pocket(CABIN,SIDE,grow(shape,.012),(.4,1.2),.003,night)
    b.window(CABIN,SIDE,shape,(.4,1.2))
for look,shape,span in ((FRONT,rounded([(-.70,.965,.03),(.70,.965,.03),(.565,1.305,.05),(-.565,1.305,.05)],5),(-.3,1.6)),
                        (BACK,rounded([(-.665,.985,.04),(.665,.985,.04),(.55,1.300,.05),(-.55,1.300,.05)],5),(.4,2.2))):
    b.pocket(CABIN,look,grow(shape,.016),span,.003,night)
    b.window(CABIN,look,shape,span,.008)

# Shut lines, bonnet pins and vents.
b.line(SHELL,SIDE,[(-.735,.97),(-.735,.42),(-.70,.335),(-.62,.305),(.24,.305),(.30,.34),(.30,.60),(.262,.97)],side)
b.line(CABIN,SIDE,[(-.76,.97),(-.35,1.325),(.255,1.345),(.262,.95)],(.4,1.2))
b.line(SHELL,TOP,[(-.05,-1.885),(.69,-1.86),(.715,-1.4),(.725,-.80)],(.6,1.2))
b.line(SHELL,TOP,[(-.05,1.36),(.70,1.36),(.695,1.905),(-.05,1.915)],(.6,1.2))
for i in range(4):
    b.pocket(SHELL,TOP,rounded([(.40,-1.36+.085*i,.01),(.62,-1.32+.085*i,.01),(.62,-1.285+.085*i,.01),(.40,-1.325+.085*i,.01)]),(.6,1.2),.03,deep)
for x,z in ((.55,-1.78),):
    b.slab(SHELL,TOP,disc(x,z,.030,16),(.6,1.2),-.006,.01,'metal',0xc3c6d0)
    b.slab(SHELL,TOP,disc(x,z,.010,10),(.6,1.2),-.016,.01,'metal',0x8e8996)

# The face: a black band with square lamps, an open mouth and tow loops below.
band = rounded([(-.745,.545,.02),(.745,.545,.02),(.745,.715,.02),(-.745,.715,.02)])
b.pocket(SHELL,FRONT,band,(1.5,2.4),.020,deep)
lamp = rounded([(.445,.558,.02),(.733,.558,.02),(.733,.702,.02),(.445,.702,.02)])
b.pocket(SHELL,FRONT,grow(lamp,-.006),(1.5,2.4),.075,deep)
for x in (.520,.655):
    b.slab(SHELL,FRONT,[box(x-.058,.572,x+.058,.688,.016),box(x-.046,.584,x+.046,.676,.012)],(1.5,2.4),.020,.07,'lamp',0xffffff,('gloss',0x3a3a46))
    b.slab(SHELL,FRONT,disc(x,.630,.030,18),(1.5,2.4),.030,.07,'lamp',0xd8d8d8,('metal',0x9a9da8))
b.sheet(SHELL,FRONT,lamp,(1.5,2.4),.006,'lens')
b.slab(SHELL,FRONT,[lamp,grow(lamp,-.008)],(1.5,2.4),.000,.03,'gloss',0x2a2b33)
for i in range(4): b.slab(SHELL,FRONT,box(-.42,.565+.034*i,.42,.579+.034*i),(1.5,2.4),.008,.02,'matte',0x3a3b46,('matte',0x1b1b24))
mouth = rounded([(-.50,.225,.03),(.50,.225,.03),(.54,.425,.03),(-.54,.425,.03)])
b.pocket(SHELL,FRONT,mouth,(1.5,2.4),.11,deep)
for i in range(4): b.slab(SHELL,FRONT,box(-.6,.258+.042*i,.6,.266+.042*i),(1.5,2.4),.035,.06,'matte',0x3a3b46,('matte',0x1b1b24))
for i in range(4): b.slab(SHELL,FRONT,box(.06+.13*i,.22,.068+.13*i,.43),(1.5,2.4),.038,.06,'matte',0x3a3b46,('matte',0x1b1b24))
duct = rounded([(.60,.250,.02),(.76,.250,.02),(.76,.415,.02),(.62,.415,.02)])
b.pocket(SHELL,FRONT,duct,(1.5,2.4),.08,deep)

# The tail: square lamps in a black band, a plate below, a plain bumper.
b.pocket(SHELL,BACK,rounded([(-.755,.655,.02),(.755,.655,.02),(.755,.845,.02),(-.755,.845,.02)]),(1.5,2.4),.014,deep)
for j,(x0,x1,c) in enumerate(((.44,.555,0xffffff),(.565,.68,0xffffff),(.69,.745,0x909090))):
    cell = box(x0,.672,x1,.828,.012)
    b.pocket(SHELL,BACK,cell,(1.5,2.4),.055,deep)
    b.slab(SHELL,BACK,[grow(cell,-.007),grow(cell,-.025)] if j<2 else grow(cell,-.007),(1.5,2.4),.020,.05,'stop',c,('gloss',0x813043))
    if j<2: b.slab(SHELL,BACK,box(x0+.036,.722,x1-.036,.778,.006),(1.5,2.4),.026,.05,'stop',0xa8a8a8,('gloss',0x813043))
b.sheet(SHELL,BACK,box(.435,.667,.750,.833,.014),(1.5,2.4),.010,'lens')
combine(main,BACK.prism(box(-.245,.675,.245,.825,.01),1.925,2.4,deep),'DIFFERENCE')
b.line(SHELL,BACK,[(-.05,.535),(1.1,.535)],(1.0,2.4))
skirt = rounded([(-.62,.1,0),(.62,.1,0),(.56,.375,.03),(-.56,.375,.03)])
b.pocket(SHELL,BACK,skirt,(1.6,2.4),.05,deep)
for i in range(3): b.slab(SHELL,BACK,box(.16*i-.007,.18,.16*i+.007,.36),(1.5,2.4),-.02,.07,'gloss',BLACK)
b.slab(SHELL,BACK,rounded([(.70,.405,.006),(.80,.405,.006),(.80,.435,.006),(.70,.435,.006)]),(1.5,2.4),-.002,.02,'stop',0x909090)
b.pocket(SHELL,SIDE,box(-.80,.1,.80,.262),side,.006,plastic,plastic)
b.under(SHELL,.225)
liner = tag('matte',0x17181f)
for c in (F,R): arch(main,c,RADIUS+.012,.425,.55 if c<0 else .68,liner)

# The livery: three bands along the side that climb behind the door and go round both
# ends, and stripes over the bonnet, the roof and the boot.
LOW,HIGH,WIDE,GAP = .30,.66,.082,.098
def shift(z): return (HIGH-LOW)*np.clip((z+.30)/.85,0,1)
upper = lambda p,n: n.y>.4 and p.x<.62 and p.y>.70 and -1.90<p.z<1.905
flat = lambda p,n: not upper(p,n)
every = lambda p,n: True
cuts = [(SIDE,(z,0),(z,2),every) for z in (-1.90,-.30,.55,1.905)]+[(TOP,(.62,-3),(.62,3),every)]
for i in range(3):
    for h in (LOW+GAP*i,LOW+GAP*i+WIDE):
        cuts += [(SIDE,(-3,h),(-2,h),lambda p,n: flat(p,n) and p.z<-.30),(SIDE,(2,h+HIGH-LOW),(3,h+HIGH-LOW),lambda p,n: flat(p,n) and p.z>.55),
                 (SIDE,(-.30,h),(.55,h+HIGH-LOW),lambda p,n: flat(p,n) and -.30<p.z<.55)]
    for x in (.07+.095*i,.15+.095*i): cuts.append((TOP,(x,-3),(x,3),upper))
def livery(p,n):
    u = p.x-.07 if upper(p,n) else p.y-shift(p.z)-LOW
    i,at = divmod(u,.095 if upper(p,n) else GAP)
    return stripes[int(i)] if 0<=i<3 and at<(.080 if upper(p,n) else WIDE) else None
b.livery(cuts,livery)
b.emit()
lips(main,[skin,plastic,*stripes],[liner],.010,'matte',0x1b1c24)

# The number, drawn on the roundel.
def on(z,y): return float(flank(np.array(z),np.array(y)))
for mirror in (1,-1):
    seven = [(-.075,.690),(.080,.690),(.080,.655),(.000,.505),(-.048,.505),(.028,.650),(-.075,.650)]
    pts = [V((mirror*(on(.02+mirror*u*-1,y)+.0015),y,.02+mirror*u*-1)) for u,y in seven]
    for tri in tessellate_polygon([pts]):
        patch('gloss',[[pts[tri[0]],pts[tri[1]]],[pts[tri[2]],pts[tri[2]]]],X*mirror,0x17171d,mirror=False)

# A splitter in front and flaps behind the wheels.
def edge(u,d,y): x = .86*u; return (x,y,float(nose(np.array(x),np.array(.26)))-d+.10*u**6)
us = seq(0,1,10)
patch('gloss',[[edge(u,.055,.205) for u in us],[edge(u,-.14,.205) for u in us]],Y,BLACK)
patch('gloss',[[edge(u,.055,.190) for u in us],[edge(u,-.14,.190) for u in us]],-Y,BLACK)
patch('gloss',[[edge(u,.055,.190) for u in us],[edge(u,.055,.205) for u in us]],-Z,BLACK)
patch('gloss',[[edge(1,.055,y),edge(1,-.14,y)] for y in (.190,.205)],X,BLACK)
for z,y in ((F+.455,.30),(R+.445,.33)):
    block('matte',(.865,y-.075,z+.025),(.225,.23,.012),0xd9342b)

# Four lamps on the bonnet.
for x in (.165,.47):
    y,z,r = .895-.03*(x>.3),-1.885+.035*(x>.3),.098
    def ring(dz,k): return [(x+k*cos(a),y+k*sin(a),z+dz) for a in seq(0,2*pi,22)[:-1]]
    patch('gloss',[ring(*v) for v in ((.090,0),(.085,.045),(.050,.085),(.010,r),(-.012,r))],-1,0x1b1c24,cycle=True)
    patch('metal',[ring(*v) for v in ((-.012,r),(-.018,r-.005),(-.012,r-.014),(.006,r-.018))],-1,SILVER,cycle=True)
    patch('lamp',[ring(.004,r-.018),ring(.012,.040)],-1,0x9a9a9a,cycle=True)
    patch('lamp',[ring(.012,.040),ring(-.004,.028),ring(-.008,0)],-1,0xffffff,cycle=True)
    patch('lens',[ring(-.010,r-.012),ring(-.020,0)],-1,WHITE,cycle=True)
    tube('gloss',[(x,y-.08,z+.03),(x,y-.17,z+.04)],.012,BLACK,6)
tube('gloss',[(0,.800,-1.850),(.47,.785,-1.815),(.60,.770,-1.80)],.012,BLACK,6)

# The scoop on the roof, with a dark mouth, and a snorkel of an aerial.
def scoop(u,v):
    w = .235*(1-.12*v); h = .078*(1-v)**1.3*(1-abs(u)**5)
    x,z = w*u,-.22+.62*v
    return (x,float(roof(np.array(z)))-.035*(abs(x)/.6)**2.4+h+.002,z)
rows = [[scoop(u,v) for u in seq(0,1,8)] for v in seq(0,1,7)]
patch('gloss',rows,Y,0x15161d)
patch('matte',[[(p[0]*.93,p[1]-.007*(1-u**4),p[2]+.004) for p,u in zip(rows[0],seq(0,1,8))],[(p[0]*.93,scoop(1,0)[1],p[2]+.004) for p in rows[0]]],-Z,0x0c0c12)
patch('gloss',[rows[0],[(p[0]*.93,p[1]-.007*(1-u**4),p[2]-.001) for p,u in zip(rows[0],seq(0,1,8))]],-Z,BLACK)
tube('gloss',[(.33,1.365,.44),(.33,1.42,.47),(.33,1.60,.55)],.006,0x15161d,5,False)

# The wing: a deep blade with a lip, on two plates, with ends.
wing(1.60,1.42,.36,.80,.02,0x15161d)
patch('stop',[[(x,1.470,1.9615) for x in seq(0,.16,2)],[(x,1.480,1.9615) for x in seq(0,.16,2)]],Z,0xc0c0c0)
panel('gloss',.80,[(1.545,1.345),(1.99,1.345),(1.99,1.495),(1.90,1.505),(1.60,1.470),(1.545,1.445)],SUN[1])
panel('gloss',.50,[(1.58,.955),(1.86,.950),(1.86,1.415),(1.70,1.420)],0x15161d,t=.014)

wing_mirror(.96,1.02,-.60,.085,.060,(.76,.975,-.63))
for z in (.16,):
    x0 = on(z,.835)
    tube('gloss',[(x0-.02,.835,z-.07),(x0+.012,.838,z-.055),(x0+.012,.838,z+.05),(x0-.02,.835,z+.06)],.009,0x15161d,6)
def glassy(x,y): return V((x,y,-.86+1.22*(y-.92)+.10*x*x))
for x in (-.40,.16):
    tube('matte',[glassy(x+.38*t,.985+.05*t*t)+V((0,.008,-.012)) for t in seq(-.1,1,6)],.008,RUBBER,5,False)
    tube('matte',[glassy(x,.96),glassy(x+.05,.985)+V((0,.02,-.02)),glassy(x+.17,.995)+V((0,.014,-.018))],.008,BLACK,5,False)
tailpipe(.345,.285,2.045,.058,.20)

# Inside: two shells in red and a cage of tubes.
seat(.35,.10,.19,0x8f1f24,0xb53138,0x17171d,.58,False,.20,.95)
dashboard(-.40,.925,.70,0x24252c,0xd9342b); steering(-.35,.88,-.20,.160,0x24252c,0xd9342b); console(-.48,.35,.36)
CAGE = 0xd9dade
for line in ([(.665,.28,-.60),(.665,.90,-.58),(.575,1.285,-.20),(.560,1.315,.12),(.575,1.280,.42),(.665,.90,.44),(.665,.28,.44)],
             [(.575,1.280,.42),(.60,.98,.80),(.62,.72,1.00)],[(.665,.38,-.58),(.665,.70,.42)],[(.665,.70,-.58),(.665,.38,.42)]):
    tube('matte',line,.020,CAGE,7)
for line in ([(-.575,1.285,-.20),(.575,1.285,-.20)],[(-.575,1.280,.42),(.575,1.280,.42)],[(-.60,.42,.44),(.570,1.24,.43)],[(-.66,.86,.44),(.66,.86,.44)]):
    tube('matte',line,.020,CAGE,7,False)
tube('metal',[(.30,.40,.62),(.30,.40,.92)],.055,0xc62a26,12,False)

tyre(RADIUS,.232,.245)
barrel(.232,.245,0xd8d9dc,0xf4f4f2,0x8a8b92,depth=.045)
disc_brake(.18,0xd9342b,0xff6a4a)
for k in range(8):
    a = 2*pi*k/8
    spoke([(.045,0,.017,.080),(.11,0,.015,.090),(.17,0,.016,.088),(.217,0,.024,.074)],a,0xe4e5e6,0xfafaf8,0x9a9ba2)
hub(.055,.084,0xe4e5e6,0x24252c,5,0x24252c)

data = finish()
limits(data,((-2.16,-2.04),(1.95,2.08),(.98,1.12),(1.44,1.64),(.09,.20)),(F,R),TRACK,RADIUS,0)
save('rally',f'fit:{{axles:[{F},{R}],track:{TRACK},radius:{RADIUS},pipes:[.345,.285,2.045],paint:0xf0efe9,rim:.232,blur:0xb4b4b8,shade:[1,2.15]}},tail:[.60,.75,1.93],plate:[.75,1.925,0],',data)
