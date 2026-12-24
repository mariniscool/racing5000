# The hypercar. blender -b --factory-startup --python tools/car-hyper.blender.py
# Low and wide, the seats far forward under a dark teardrop, the engine behind them, a
# fin down the back, a wing on two hooks and one line of light across the tail.
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from car_kit import *

F,R,TRACK,RADIUS = -1.36,1.34,.885,.37
AXLES.extend((d,z,(TRACK*d,RADIUS,z)) for d in (-1,1) for z in (F,R))

half = spline((-2.25,.94),(-1.8,1.00),(-1.36,1.03),(-.7,.965),(0,.925),(.6,.985),(1.25,1.06),(1.8,1.045),(2.25,.985))
hood = spline((-2.25,.44),(-1.9,.545),(-1.4,.655),(-.9,.72),(-.3,.765),(.4,.80),(1.0,.85),(1.6,.875),(2.25,.875))
def flank(z,y):
    x = half(z)-.05*np.clip((.45-y)/.3,0,1)**2-.10*np.clip((y-.62)/.30,0,2)**1.8
    return x-.115*bell(z,.10,.44)*bell(y,.50,.15)+.018*bell(y,.68,.05)*step(-1.0,-.2,z)
def nose(x,y):
    a = abs(x)
    return -2.225+.22*(a/.95)**2.5+.05*(1-step(.24,.33,y))
def tail(x,y):
    a = abs(x)
    return 2.205-.11*np.clip(a/.95,0,2)**2.6-.03*step(.52,.56,y)*(1-step(.78,.82,y))-.22*np.clip((.40-y)/.24,0,1)**1.5
def top(x,z):
    a = abs(x)
    return hood(z)+bell(a,.79,.28)*(.235*bell(z,F,.47)+.075*bell(z,R,.50))-.02*bell(a,.45,.2)*step(.2,.9,z)
def body(p):
    x,y,z = p.T; a = abs(x)
    f = both((a-flank(z,y))*.96,(y-top(a,z))*.93,.07)
    f = both(f,(nose(a,y)-z)*.94,.07)
    f = both(f,(z-tail(a,y))*.96,.05)
    return both(f,.135-y+.05*step(1.4,2.1,z),.035)

roof = spline((-1.45,.52),(-1.2,.68),(-.75,.92),(-.3,1.07),(.05,1.10),(.5,1.075),(1.0,.995),(1.5,.90),(2.0,.82))
width = spline((-1.45,.42),(-1.0,.60),(-.4,.70),(.1,.69),(.6,.58),(1.2,.40),(2.0,.22))
def cabin(p):
    x,y,z = p.T; a = abs(x); w = np.maximum(width(z),.12)
    lid = (y-roof(z)+.20*np.clip(a/w,0,1.5)**2.8)*.82
    side = (a-w-.02+.50*np.clip(y-.78,0,1)**1.15)*.88
    return both(both(both(lid,side,.10),.55-y,.03),np.maximum(-1.30-z,z-1.85),.03)
def outer(p): return either(body(p),cabin(p),.035)
def room(p):
    x,y,z = p.T; a = abs(x)
    well = both(both(a-.60,-.80-z,.04),.19-y,.04)
    return np.maximum(either(np.maximum(cabin(p)+.020,.80-y),both(well,y-.88,.02),.02),z-.46+.45*np.clip(y-.6,0,1))

SHELL = Skin(body,np.linspace(0,.68,8),np.linspace(.34,.40,2),np.concatenate([np.linspace(-1.82,-.8,14),np.linspace(-.65,.65,10),np.linspace(.78,1.90,13)]),(6,9,7))
CABIN = Skin(cabin,np.linspace(0,.16,3),[.66,.70,.74],np.linspace(-.85,1.40,15),(8,9,5))
WELL = Skin(room,np.linspace(0,.40,3),[.45,.7,.85],np.linspace(-.55,.20,5),(3,4,3))

BRONZE = 0xc9813f
skin = tag('paint',normal=outer)
night = tag('gloss',0x12131a,outer); plastic = tag('matte',0x1b1c24,outer); deep = tag('gloss',0x0c0c12,body)
carbon = tag('gloss',0x1a1b22,body); trim = tag('metal',BRONZE,body)
well = tag('matte',lambda p,n: 0x221f2a if p[1]<.60 else 0x3a3445)
main = SHELL.solid(skin)
combine(main,CABIN.solid(night),'UNION')
combine(main,WELL.solid(well),'DIFFERENCE')
b = Build(main,skin)
side,front,back = (.3,1.4),(1.3,2.6),(1.5,2.6)

# The visor: a screen that runs round into the side windows.
b.window(CABIN,TOP,rounded([(-.50,-1.10,.05),(.50,-1.10,.05),(.515,-.52,.05),(.36,-.18,.06),(-.36,-.18,.06),(-.515,-.52,.05)],5),(.7,1.4))
b.window(CABIN,SIDE,rounded([(-.80,.815,.02),(.16,.835,.03),(.30,.905,.02),(.08,.985,.04),(-.30,.985,.04),(-.50,.945,.03)],4),(.3,1.2))

# Shut lines.
b.line(SHELL,SIDE,[(-.80,.80),(-.83,.62),(-.74,.33),(-.62,.265),(.12,.265),(.26,.40),(.36,.80)],side)
b.line(SHELL,TOP,[(-.05,-1.90),(.40,-1.86),(.56,-1.62),(.60,-1.05),(.62,-.80)],(.4,1.2))
b.line(SHELL,TOP,[(.60,.55),(.72,.80),(.74,1.75),(.66,1.98),(-.05,2.02)],(.6,1.2))

# A duct through the bonnet, louvres over the front wheels and over the engine.
b.pocket(SHELL,TOP,rounded([(-.36,-1.62,.04),(.36,-1.62,.04),(.44,-1.30,.06),(-.44,-1.30,.06)],4),(.4,1.2),.055,deep)
for i in range(3): b.slab(SHELL,TOP,box(.12*i-.004+.06,-1.63,.12*i+.004+.06,-1.29),(.4,1.2),.004,.05,'gloss',BLACK)
for i in range(4):
    z = F-.105+.065*i
    b.pocket(SHELL,TOP,rounded([(.715,z,.01),(.895,z+.02,.01),(.895,z+.052,.01),(.715,z+.032,.01)],3),(.5,1.2),.03,deep)
for i in range(5):
    z = .66+.155*i; w = .33-.030*i
    b.pocket(CABIN,TOP,rounded([(.028,z,.015),(w,z+.045,.02),(w-.012,z+.120,.02),(.028,z+.085,.015)],3),(.7,1.3),.035,deep)
b.pocket(SHELL,TOP,rounded([(.40,1.02,.03),(.62,1.10,.03),(.60,1.72,.03),(.34,1.66,.03)],4),(.6,1.2),.05,deep)
for i in range(6): b.slab(SHELL,TOP,[(.30,1.055+.11*i),(.65,1.105+.11*i),(.65,1.135+.11*i),(.30,1.085+.11*i)],(.6,1.2),.010,.045,'matte',0x3a3b46,('matte',0x1b1b24))

# The face: blades of light on the wings, big ducts below, a low mouth between them.
blade = rounded([(.45,.470,.01),(.66,.520,.02),(.905,.640,.02),(.925,.715,.015),(.66,.590,.03),(.47,.512,.01)],4)
b.pocket(SHELL,FRONT,blade,front,.032,deep)
for i in range(4):
    x = .575+.082*i; y = .528+.041*i
    b.slab(SHELL,FRONT,rounded([(x-.028,y-.020,.006),(x+.028,y+.006,.006),(x+.028,y+.044,.006),(x-.028,y+.016,.006)],2),front,.012,.03,'lamp',0xffffff if i<3 else 0xd8d8d8,('gloss',0x3a3a46))
b.slab(SHELL,FRONT,[(.455,.476),(.66,.526),(.905,.647),(.906,.659),(.66,.538),(.456,.486)],front,.004,.03,'lamp',0xd0d8ff,('gloss',0x3a3a46))
b.sheet(SHELL,FRONT,grow(blade,-.003),front,.003,'lens')
duct = rounded([(.43,.215,.03),(.80,.235,.04),(.885,.420,.03),(.60,.400,.05)],4)
b.pocket(SHELL,FRONT,duct,front,.11,deep)
b.slab(SHELL,FRONT,[(.60,.2),(.625,.2),(.735,.43),(.71,.43)],(1.85,2.6),.004,.10,'metal',BRONZE,('gloss',BLACK))
mouth = rounded([(-.36,.205,.02),(.36,.205,.02),(.27,.300,.03),(-.27,.300,.03)],4)
b.pocket(SHELL,FRONT,mouth,front,.09,deep)
for i in range(3): b.slab(SHELL,FRONT,box(-.5,.222+.027*i,.5,.229+.027*i),(1.85,2.6),.03,.06,'matte',0x3a3b46,('matte',0x1b1b24))
b.slab(SHELL,FRONT,disc(0,.385,.030,20),front,-.004,.01,'metal',BRONZE)

# The flank: a hollow that feeds the engine, behind a blade.
b.pocket(SHELL,SIDE,rounded([(.36,.300,.04),(.86,.330,.05),(.80,.60,.05),(.60,.735,.04),(.50,.62,.06)],5),side,.115,deep)
b.slab(SHELL,SIDE,[(.52,.29),(.555,.29),(.735,.70),(.700,.70)],side,.030,.11,'gloss',0x24252e)
b.pocket(SHELL,SIDE,[(-.93,.1),(.95,.1),(.95,.285),(.35,.262),(-.55,.230),(-.93,.300)],side,.004,carbon,carbon)

# The tail: a dark hollow with one line of light, two pipes, and the diffuser below.
b.pocket(SHELL,BACK,rounded([(-.905,.555,.04),(.905,.555,.04),(.935,.785,.03),(-.935,.785,.03)],4),back,.030,deep)
b.slab(SHELL,BACK,rounded([(-.915,.722,.008),(.915,.722,.008),(.918,.750,.008),(-.918,.750,.008)],2),back,.006,.035,'stop',0xffffff,('gloss',0x813043))
b.slab(SHELL,BACK,rounded([(.60,.600,.006),(.888,.600,.012),(.912,.722,.004),(.888,.722,.004),(.868,.624,.012),(.60,.624,.006)],3),back,.010,.035,'stop',0xb0b0b0,('gloss',0x813043))
for i in range(4): b.slab(SHELL,BACK,box(.24,.590+.032*i,.585,.598+.032*i),back,.012,.03,'matte',0x3a3b46,('matte',0x1b1b24))
combine(main,BACK.prism(rounded([(-.80,.0,0),(.80,.0,0),(.70,.375,.05),(-.70,.375,.05)],4),1.80,2.6,deep),'DIFFERENCE')
combine(main,BACK.prism(box(-.245,.395,.245,.545,.01),2.175,2.6,deep),'DIFFERENCE')
b.under(SHELL,.165)
liner = tag('matte',0x17181f)
for c,x in ((F,.66),(R,.70)): arch(main,c,RADIUS+.012,.428,x,liner)
for x,h in ((.60,.70),(.55,.60)): arch(main,F,RADIUS+.012,.415,x,liner,h)
b.emit()
lips(main,[skin,carbon],[liner],.008,'gloss',0x15161d,above=.225)

for x in (0,.20,.40,.60): panel('gloss',x-.006*(x>0),[(1.80,.16),(2.16,.15),(2.20,.26),(2.16,.375),(1.80,.375)],0x15161d,.006 if x==0 else .012)
patch('matte',[[(0,.365,1.80),(.70,.365,1.80)],[(0,.17,1.60),(.70,.17,1.60)]],-Y,0x15161d)

# The splitter, and a blade along each sill.
def edge(u,d,y): x = .92*u; return (x,y,float(nose(np.array(x),np.array(.3)))-d+.05*u**6)
us = seq(0,1,12)
for y,out in ((.158,Y),(.142,-Y)): patch('gloss',[[edge(u,.050,y) for u in us],[edge(u,-.14,y) for u in us]],out,0x15161d)
patch('metal',[[edge(u,.050,.142) for u in us],[edge(u,.050,.158) for u in us]],-Z,BRONZE)
patch('gloss',[[edge(1,.050,y),edge(1,-.14,y)] for y in (.142,.158)],X,0x15161d)
sill = [(half(z)+.012-.02*abs(z/.85)**4,z) for z in seq(-.86,.86,12)]
for y,out in ((.170,Y),(.154,-Y)): patch('gloss',[[(x-.12,y,z) for x,z in sill],[(x,y,z) for x,z in sill]],out,0x15161d)
patch('metal',[[(x,.154,z) for x,z in sill],[(x,.170,z) for x,z in sill]],X,BRONZE)

# The fin and the wing on its hooks.
panel('gloss',0,[(.42,1.07),(.95,1.075),(1.55,1.105),(1.88,1.125),(1.90,.86),(1.30,.90),(.80,1.00)],0x12131a,.007)
wing(1.90,1.055,.33,.88,.03,0x15161d)
panel('gloss',.872,[(1.87,.985),(2.25,.985),(2.25,1.095),(1.90,1.070)],0x15161d,.010)
panel('metal',.40,[(1.70,.84),(1.86,.84),(1.93,1.00),(2.06,1.055),(2.06,1.085),(1.95,1.085),(1.86,1.03)],BRONZE,.012)
patch('stop',[[(x,1.098,2.2315) for x in seq(0,.20,2)],[(x,1.108,2.2315) for x in seq(0,.20,2)]],Z,0xc0c0c0)

wing_mirror(.93,.90,-.58,.085,.042,(.66,.84,-.62),part='paint')
tailpipe(.105,.645,2.205,.062,.14,BRONZE)

seat(.33,.02,.13,0x24212b,0x4a3f5c,BRONZE,.50,False,.34,.95)
dashboard(-.62,.80,.52,0x24212b,BRONZE,x=-.33); steering(-.33,.76,-.44,.150,0x24212b,BRONZE); console(-.60,.20,.32)

tyre(RADIUS,.285,.255)
barrel(.285,.255,0x24252c,0xc9813f,0x15161c,depth=.03)
disc_brake(.225,0xf0b43c,0xffd884)
for k in range(5):
    a = 2*pi*k/5
    for s in (-1,1): spoke([(.040,s*.012,.017,.075),(.12,s*.020,.013,.088),(.19,s*.045,.011,.092),(.274,s*.085,.012,.086)],a,0x8f5a2a,0xe0a264,0x3a2a1c)
hub(.044,.088,0xc9813f,0xc9813f,0)

data = finish()
limits(data,((-2.30,-2.18),(2.18,2.30),(1.0,1.12),(1.08,1.18),(.08,.20)),(F,R),TRACK,RADIUS,0)
save('hyper',f'fit:{{axles:[{F},{R}],track:{TRACK},radius:{RADIUS},pipes:[.105,.645,2.205],paint:0x5b34c8,rim:.285,blur:0x8a5a34,shade:[1.03,2.36]}},tail:[.72,.735,2.13],plate:[.47,2.175,0],',data)
