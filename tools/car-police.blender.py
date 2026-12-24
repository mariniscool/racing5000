# The police: a cruiser, a heavy car that rams, and their helicopter.
# blender -b --factory-startup --python tools/car-police.blender.py
# The cars are made like the player's, with the kit, and then thinned out like the
# opponents' (car-rival.blender.py). What has to stay sharp (letters, light bar, push
# bar) goes on after that, as it is.
import importlib.util
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from car_kit import *
import car_kit as kit
spec = importlib.util.spec_from_file_location('thin',Path(__file__).with_name('car-rival.blender.py'))
thin = importlib.util.module_from_spec(spec); spec.loader.exec_module(thin)

WHITE_COAT,NIGHT,STEEL = 0xf3f2ee,0x15161d,0x34363f
RED,BLUE = 0xff2436,0x2f6bff
# The parts of car-rival.js, and the two sides of the light bar: chase.js lets them flash.
thin.PARTS = {**thin.PARTS,'red':0,'blue':0}

def start():
    for k in list(parts): parts[k] = []
    AXLES.clear(); TAGS[1:] = []

# Block letters, each a list of strokes ((x, y) to (x, y)) on a grid of 4 by 6.
GLYPHS = {'P':[((0,0),(0,6)),((0,6),(3.4,6)),((3.4,6),(3.4,2.8)),((3.4,2.8),(0,2.8))],
          'O':[((0,0),(0,6)),((0,6),(3.6,6)),((3.6,6),(3.6,0)),((3.6,0),(0,0))],
          'L':[((0,6),(0,0)),((0,0),(3.2,0))],'I':[((.4,0),(.4,6))],
          'C':[((3.4,6),(0,6)),((0,6),(0,0)),((0,0),(3.4,0))],
          'E':[((3.2,6),(0,6)),((0,6),(0,0)),((0,0),(3.2,0)),((0,3),(2.7,3))]}
def letters(word,place,high,colour,part='gloss',slant=.18):
    # place(u, v) puts a point on the car, u along the word from its middle and v up.
    k,t = high/6,.62
    wide = {'I':1.8}
    total = sum(wide.get(c,4.9) for c in word)-1.2; at = -total/2
    for c in word:
        for (x0,y0),(x1,y1) in GLYPHS[c]:
            lo,hi = (min(x0,x1)-t,min(y0,y1)-t*(y0==y1)),(max(x0,x1)+t,max(y0,y1)+t*(y0==y1))
            if x0!=x1: lo,hi = (min(x0,x1)-t,lo[1]),(max(x0,x1)+t,hi[1])
            else: lo,hi = (x0-t,min(y0,y1)-t),(x0+t,max(y0,y1)+t)
            q = [place((at+x+slant*(y-3))*k,(y-3)*k) for x,y in ((lo[0],lo[1]),(hi[0],lo[1]),(hi[0],hi[1]),(lo[0],hi[1]))]
            n = (V(q[1])-V(q[0])).cross(V(q[3])-V(q[0])).normalized()
            patch(part,[[q[0],q[1]],[q[3],q[2]]],n,colour,mirror=False)
        at += wide.get(c,4.9)

def lightbar(y,z,w,h=.105,d=.30,foot=.03):
    # Red on the left of the car, blue on the right, a white lamp in the middle.
    block('gloss',(0,y+foot/2,z),(2*w-.1,foot,d*.7),0x17181f,mirror=False)
    def shell(part,x0,x1,c):
        prof = [(-d/2,.0),(-d/2,h*.55),(-d*.34,h),(d*.34,h),(d/2,h*.55),(d/2,0)]
        rows = [[(x,y+foot+v,z+u) for u,v in prof] for x in (x0,x1)]
        for i in range(5):
            a,b = prof[i],prof[i+1]; out = V((0,b[0]-a[0],-(b[1]-a[1])))
            patch(part,[rows[0][i:i+2],rows[1][i:i+2]],out,c,mirror=False)
        for r,s in ((rows[0],-1),(rows[1],1)): patch(part,[r[:3],r[:2:-1]],X*s,c,mirror=False)
    shell('red',-w,-.13,0xffffff); shell('blue',.13,w,0xffffff); shell('gloss',-.115,.115,0xdfe6ee)
    for x in (-w*.55,w*.55): block('gloss',(x,y+foot+h/2,z),(.02,h+.012,d+.012),0x17181f,mirror=False)

def skirt(flank,nose,tail,arch,low,sill,front,back):
    # The black plastic round the foot of a car, in clean strips: thinned out it frays.
    (c0,c1),(radius,hub) = arch
    gap = lambda y: np.sqrt(max(0,radius**2-(y-hub)**2))
    def ends(c,s,edge,high):
        # From the wheel's opening round the corner to the middle.
        def at(y,a):
            z0 = c+s*gap(y); d = np.array([cos(a),0,s*sin(a)]); lo,hi = 0,1.6
            for _ in range(24):
                t = (lo+hi)/2; x,z = t*d[0],z0+t*d[2]
                f = both(np.array(x-float(flank(np.array(z),np.array(y)))),np.array((z-float(edge(np.array(x),np.array(y))))*s),.09)
                lo,hi = (t,hi) if f<0 else (lo,t)
            return ((lo+.007)*d[0] if a<1.57 else 0,y,z0+(lo+.007)*d[2])
        turns = [0,.35,.58,.70,.82,.98,1.2,pi/2]
        patch('matte',[[at(y,a) for a in turns] for y in seq(low,high,3)],Z*s,0x1b1c24)
    ends(c0,-1,nose,front); ends(c1,1,tail,back)
    rows = [[(float(flank(np.array(z),np.array(y)))+.007,y,z) for z in seq(c0+gap(y),c1-gap(y),6)] for y in seq(low,sill,2)]
    patch('matte',rows,X,0x1b1c24)
    # A lip round each wheel, and the dark inside of its opening.
    turn = np.arcsin(np.clip((hub-low)/radius,-1,1))
    for c in (c0,c1):
        def lip(q,by):
            z,y = c+(radius+by)*cos(q),max(low,hub+(radius+by)*sin(q)); return float(flank(np.array(z),np.array(y)))+.026,y,z
        round_ = seq(-turn,pi+turn,11)
        patch('matte',[[lip(q,by) for q in round_] for by in (-.012,.062)],X,0x1b1c24)
        patch('matte',[[(x,*lip(q,-.012)[1:]) if x else lip(q,-.012) for q in round_] for x in (0,.50)],V((0,-1,0)),0x101117)

def thinned(name,budget,extra,below):
    """The kit's parts of a car, thinned out, plus what extra() adds as it is: that also
    makes the black plastic `below` this height and round the wheels (skirt)."""
    data = finish()
    p,n,c,f = data['matte']; at = (p/1e4)[f.astype(int)].mean(1)
    data['matte'] = p,n,c,f[(at[:,1]>below)&(abs(at[:,2])>1.95)]
    whole = {k:(p/1e4,n/32767,c.astype(float),f.astype(int)) for k,(p,n,c,f) in data.items() if len(f)}
    body = [k for k in thin.PARTS if k in whole and k not in thin.WHEEL]
    thin.PARTS.update(budget)
    offsets = np.cumsum([0]+[len(whole[k][0]) for k in body])
    shell = thin.tree(np.vstack([whole[k][0] for k in body]),np.vstack([whole[k][3]+o for k,o in zip(body,offsets)]))
    for k,(p,n,c,f) in whole.items():
        whole[k] = p,n,c,f,thin.outside(p,n,f,shell) if k in body and k not in ('stop','lamp') else f
    for k in list(parts): parts[k] = []
    parts.update(red=[],blue=[])
    extra()
    made = {k:v for k,v in parts.items() if v}
    return f" {name}:{{{FIXED}\n  body:{bundle(body,whole,made)},\n  wheel:{bundle(thin.WHEEL,whole,{})}}},"

def bundle(names,whole,made):
    lut,index,casts = {},[],0
    order = [k for k in thin.PARTS if k in names or k in made]
    # What casts the shadow comes first.
    for name in order:
        rows = []
        if name in names:
            p,f = thin.decimate(whole[name][0],whole[name][4],thin.PARTS[name],name=='paint')
            rows = thin.dress(p,f,whole[name])
        for tri in made.get(name,[]):
            rows += [(np.array(p),np.array(n),np.array([c>>k&255 for k in (16,8,0)],float)) for p,n,c in tri]
        print(name,len(rows)//3,'triangles')
        for v,n,c in rows:
            key = (*np.round(np.array(v)*1e4).astype(int),*np.round(np.array(n)*127).astype(int),*np.round(c).astype(int),list(thin.PARTS).index(name))
            index.append(lut.setdefault(key,len(lut)))
        if name in thin.CASTS: casts = len(index)
    a = np.array(list(lut))
    fields = {'position':a[:,:3].astype('<i2'),'normal':a[:,3:6].astype('i1'),'color':a[:,6:9].astype('u1'),
              'part':a[:,9].astype('u1'),'index':np.array(index,'<u2')}
    print('=',len(a),'vertices',len(index)//3,'triangles')
    return '{'+','.join(f"{k}:'{base64.b64encode(v.tobytes()).decode()}'" for k,v in fields.items())+f',casts:{casts}'+'}'

def wheels_steel(radius,rim,wide,cap):
    # Black steel wheels with a bright cap: ten holes, no spokes to blur.
    tyre(radius,rim,wide)
    barrel(rim,wide,0x23242b,0x4a4c56,0x15161c)
    disc_brake(rim*.8,0x55565e,0x7a7c85)
    for k in range(8):
        spoke([(.05,0,.030,.070),(.11,0,.034,.088),(rim*.8,0,.046,.082),(rim-.015,0,.062,.074)],2*pi*k/8,0x2c2d35,0x4c4e58,0x131419)
    hub(.066,.096,cap,0xe4e7ec,5)

# ------------------------------------------------------------------ the cruiser
def cruiser():
    # A long saloon with a square jaw and high shoulders, black with white doors and roof.
    global FIXED
    start()
    F,R,TRACK,RADIUS = -1.44,1.40,.835,.355
    AXLES.extend((d,z,(TRACK*d,RADIUS,z)) for d in (-1,1) for z in (F,R))
    half = spline((-2.3,.78),(-2.0,.87),(F,.935),(-.5,.905),(.4,.91),(R,.95),(1.95,.90),(2.3,.80))
    hood = spline((-2.3,.72),(-2.05,.80),(-1.5,.875),(-1.0,.925),(-.4,.955),(.5,.98),(1.2,1.005),(1.8,1.01),(2.3,.98))
    def flank(z,y):
        x = half(z)-.075*np.clip((.56-y)/.42,0,1)**2-.15*np.clip((y-.70)/.36,0,2)**2
        x = x-.022*bell(y,.47,.12)*step(-.95,-.6,z)*(1-step(.75,1.0,z))+.014*bell(y,.74,.05)
        for c in (F,R):
            r = np.hypot(z-c,(y-RADIUS)*.96); x = x+.035*(1-step(.43,.58,r))
        return x
    def nose(x,y):
        a = abs(x)
        return -2.29+.17*np.clip(a/.86,0,2)**2.6-.045*step(.52,.68,y)+.16*np.clip((y-.72)/.2,0,1)**2+.06*np.clip((.34-y)/.2,0,1)**2
    def tail(x,y):
        a = abs(x)
        return 2.27-.16*np.clip(a/.86,0,2)**2.8-.03*step(.56,.62,y)-.05*np.clip((y-.8)/.2,0,1.2)**2-.06*np.clip((.40-y)/.25,0,1)**2
    def top(x,z):
        a = abs(x)
        return hood(z)+.03*(1-(a/.85)**2)+.035*bell(a,.30,.10)*(1-step(-1.3,-.85,z))+.03*bell(a,.76,.13)*bell(z,F,.6)
    def body(p):
        x,y,z = p.T; a = abs(x)
        f = both((a-flank(z,y))*.97,(y-top(a,z))*.97,.09)
        f = both(f,(nose(a,y)-z)*.95,.09)
        f = both(f,(z-tail(a,y))*.96,.09)
        return both(f,.17-y,.06)
    roof = spline((-.7,1.27),(-.25,1.385),(.2,1.425),(.75,1.405),(1.15,1.33),(1.5,1.20))
    def cabin(p):
        x,y,z = p.T; a = abs(x)
        side = (a-(.815-.42*np.clip(y-.95,-.02,1)-.12*np.clip(y-1.0,0,1)**2))*.92
        lid = (y-roof(z)+.06*(a/.6)**2.4)*.97
        screen = (-1.05+1.62*(y-.93)+.20*a*a-z)*.525
        back = (z-(1.80-1.50*np.clip(y-1.0,-.05,1)-.16*a**2.4))*.555
        f = both(both(side,lid,.07),screen,.05)
        return both(both(f,back,.06),.78-y,.03)
    def outer(p): return either(body(p),cabin(p),.04)
    SHELL = Skin(body,np.linspace(0,.62,8),np.linspace(.40,.50,3),np.concatenate([np.linspace(-1.85,-.9,10),np.linspace(-.75,.75,12),np.linspace(.9,1.85,10)]),(8,11,7))
    CABIN = Skin(cabin,np.linspace(0,.40,6),[.95,1.0,1.05],np.linspace(-.45,1.15,15),(6,7,6))
    skin = tag('paint',normal=outer); coat = tag('gloss',WHITE_COAT,outer)
    night = tag('gloss',NIGHT,outer); plastic = tag('matte',0x1b1c24,outer); deep = tag('gloss',0x0c0c12,body)
    main = SHELL.solid(skin); combine(main,CABIN.solid(coat),'UNION')
    b = Build(main,skin); S,C = (.4,1.3),(.35,1.2)
    for shape in (rounded([(-.80,.985,.03),(.16,.990,.02),(.18,1.335,.03),(-.22,1.318,.09)],5),
                  rounded([(.25,.990,.02),(1.02,1.005,.04),(.70,1.285,.09),(.27,1.335,.03)],5)):
        b.pocket(CABIN,SIDE,grow(shape,.018),C,.003,night); b.window(CABIN,SIDE,shape,C)
    for look,shape,span in ((FRONT,rounded([(-.72,.965,.04),(.72,.965,.04),(.575,1.345,.07),(-.575,1.345,.07)],6),(-.2,1.6)),
                            (BACK,rounded([(-.66,1.02,.05),(.66,1.02,.05),(.55,1.315,.07),(-.55,1.315,.07)],6),(.5,2.2))):
        b.pocket(CABIN,look,grow(shape,.018),span,.003,night); b.window(CABIN,look,shape,span,.008)
    # White doors on the black body.
    door = lambda p,n: abs(n.x)>.35 and .24<p.y<1.0
    b.livery([(SIDE,(-.80,0),(-.80,2),door),(SIDE,(1.00,0),(1.00,2),door),(SIDE,(-3,.27),(3,.27),lambda p,n: abs(n.x)>.35 and p.y<.5)],
             lambda p,n: coat if abs(n.x)>.35 and .27<p.y and -.80<p.z<1.00 else None)
    for line in ([(-.81,1.0),(-.80,.7),(-.76,.42),(-.66,.31),(.10,.305),(.215,.36),(.215,1.0)],[(.215,.36),(.30,.305),(.82,.31),(.90,.45),(1.01,.70),(1.03,.99)]):
        b.line(SHELL,SIDE,through(line,4),(.45,1.3),.010,.012)
    b.line(SHELL,TOP,through([(-.05,-2.02),(.45,-2.0),(.68,-1.86),(.72,-1.4),(.74,-1.02)]),(.6,1.3),.010)
    b.line(SHELL,TOP,through([(-.05,1.86),(.70,1.86)]),(.6,1.3),.010)
    b.pocket(SHELL,SIDE,rounded([(-.90,.10,0),(.90,.10,0),(.86,.255,.02),(-.86,.255,.02)]),(.3,1.3),.006,plastic,plastic)
    # The face: a frown of two narrow lamps over a wide dark mouth.
    face = rounded([(-.80,.565,.03),(.80,.565,.03),(.80,.725,.03),(-.80,.725,.03)])
    b.pocket(SHELL,FRONT,face,(1.4,2.6),.045,deep)
    eye = slanted(0,-2.0,.20)
    for d in (.50,.655):
        b.slab(SHELL,eye,rounded([(d-.062,.610,.012),(d+.062,.616,.012),(d+.062,.700,.012),(d-.062,.684,.012)]),(-.4,.8),.012,.05,'lamp',WHITE,('gloss',0x3a3a46))
    for i in range(3): b.slab(SHELL,FRONT,box(-.40,.588+.046*i,.40,.604+.046*i),(1.4,2.6),.012,.05,'matte',0x3a3b46)
    mouth = rounded([(-.50,.25,.04),(.50,.25,.04),(.62,.46,.05),(-.62,.46,.05)]); b.pocket(SHELL,FRONT,mouth,(1.4,2.6),.08,deep)
    b.pocket(SHELL,FRONT,box(-1.2,.05,1.2,.225),(1.5,2.6),.005,plastic,plastic)
    b.pocket(SHELL,BACK,rounded([(-1.2,.05,0),(1.2,.05,0),(1.2,.36,0),(-1.2,.36,0)]),(1.5,2.6),.006,plastic,plastic)
    arch(main,F,RADIUS+.012,.432,.55,tag('matte',0x17181f)); arch(main,R,RADIUS+.012,.432,.55,len(TAGS)-1)
    b.emit()
    wing_mirror(.965,1.0,-.70,.095,.062,(.80,.97,-.72),'gloss',NIGHT)
    for d in (.42,.60): tailpipe(d,.27,2.235,.045,.14)
    wheels_steel(RADIUS,.232,.225,0x2a2b33)
    FIXED = f'fit:{{axles:[{F},{R}],track:{TRACK},radius:{RADIUS},pipes:[.51,.27,2.235],shade:[.98,2.32]}},tail:[.62,.78,2.2],bar:[.42,1.52,.22],'
    OPEN = (F,R),(.432,RADIUS+.012)
    def extra():
        lightbar(1.425,.22,.56)
        skirt(flank,nose,tail,OPEN,.165,.285,.255,.385)
        # A floor: the rest of the underside was thinned away, and a wreck shows it.
        for z,w,l in ((0,1.62,1.9),(-1.86,1.2,.5),(1.84,1.2,.5),(-1.42,.98,.9),(1.4,.98,.9)): block('matte',(0,.235,z),(w,.05,l),0x1c1d24,mirror=False)
        for s in (-1,1):
            def side(u,v,s=s):
                y = .60+v; z = .10-s*u
                return (s*(float(flank(np.array(z),np.array(y)))+.020),y,z)
            letters('POLICE',side,.21,0x1b2a6b)
        letters('POLICE',lambda u,v: (u,.78+v,float(tail(np.array(u),np.array(.78+v)))+.006),.095,WHITE_COAT)
        block('gloss',(0,.56,2.262),(.48,.12,.03),0xe8e4d8,mirror=False)
        # The tail: one dark band with a row of red blocks.
        def across(part,x0,x1,y0,y1,out,c,n): patch(part,[[(x,y,float(tail(np.array(x),np.array(y)))+out) for x in seq(x0,x1,n)] for y in (y0,y1)],Z,c)
        across('gloss',0,.78,.695,.865,.004,0x0c0c12,7)
        for d in (.395,.545,.695): across('stop',d-.062,d+.062,.725,.835,.012,WHITE,2)
        # The push bar.
        for x in (.27,): tube('matte',[(x,.24,-2.30),(x,.27,-2.40),(x,.50,-2.415),(x,.70,-2.385),(x,.76,-2.33)],.032,0x23242c,6)
        for y,z in ((.36,-2.415),(.60,-2.405)): tube('matte',[(-.42,y,z+.03),(-.36,y,z),(.36,y,z),(.42,y,z+.03)],.026,0x23242c,6,False)
        tube('gloss',[(.80,1.0,-.92),(.86,1.05,-.93)],.018,NIGHT,6)
        for s in (1,): tube('metal',[(.86,1.06,-.90),(.86,1.06,-.99)],.052,0xc6cad2,9)
        tube('gloss',[(.30,1.0,1.72),(.31,1.42,1.90)],.007,NIGHT,4,False)
    return thinned('cruiser',{'paint':1050,'glass':180,'gloss':840,'matte':40,'metal':40,'lamp':60,'stop':60,'tyre':150,'rim':70,'spokes':110},extra,.40)

# ------------------------------------------------------------------ the heavy one
def heavy():
    # A tall square off-roader with a ram on its nose, for roadblocks and for pushing.
    global FIXED
    start()
    F,R,TRACK,RADIUS = -1.42,1.42,.86,.42
    AXLES.extend((d,z,(TRACK*d,RADIUS,z)) for d in (-1,1) for z in (F,R))
    half = spline((-2.3,.90),(-1.9,.955),(F,.985),(-.4,.965),(.5,.965),(R,.985),(2.0,.96),(2.3,.92))
    hood = spline((-2.3,1.02),(-2.0,1.09),(-1.4,1.13),(-.9,1.15),(-.2,1.17),(1.0,1.18),(2.3,1.17))
    def flank(z,y):
        x = half(z)-.06*np.clip((.62-y)/.4,0,1)**2-.10*np.clip((y-.95)/.3,0,2)**2+.012*bell(y,.93,.04)
        for c in (F,R):
            r = np.hypot(z-c,(y-RADIUS)*.96); x = x+.045*(1-step(.52,.60,r))
        return x
    def nose(x,y): return -2.27+.10*np.clip(abs(x)/.92,0,2)**3+.10*np.clip((y-.95)/.2,0,1)**2+.05*np.clip((.45-y)/.2,0,1)**2
    def tail(x,y): return 2.26-.09*np.clip(abs(x)/.92,0,2)**3-.03*step(.62,.68,y)-.06*np.clip((y-1.0)/.8,0,1)
    def top(x,z): return hood(z)+.03*(1-(abs(x)/.9)**2)+.03*bell(abs(x),.42,.12)*(1-step(-1.3,-.9,z))
    def body(p):
        x,y,z = p.T; a = abs(x)
        f = both((a-flank(z,y))*.97,(y-top(a,z))*.97,.08)
        f = both(f,(nose(a,y)-z)*.95,.08)
        f = both(f,(z-tail(a,y))*.96,.08)
        return both(f,.29-y,.06)
    roof = spline((-.8,1.72),(-.4,1.82),(.2,1.855),(1.2,1.85),(2.0,1.82),(2.3,1.79))
    def cabin(p):
        x,y,z = p.T; a = abs(x)
        side = (a-(.90-.22*np.clip(y-1.15,-.02,1)-.06*np.clip(y-1.2,0,1)**2))*.95
        lid = (y-roof(z)+.05*(a/.7)**2.6)*.98
        screen = (-1.02+.78*(y-1.12)+.14*a*a-z)*.78
        back = (z-(2.17-.22*np.clip(y-1.12,0,1)-.07*a**3))*.95
        f = both(both(side,lid,.08),screen,.05)
        return both(both(f,back,.07),.95-y,.03)
    def outer(p): return either(body(p),cabin(p),.035)
    SHELL = Skin(body,np.linspace(0,.70,8),np.linspace(.55,.80,4),np.concatenate([np.linspace(-1.85,-.9,10),np.linspace(-.75,.75,12),np.linspace(.9,1.85,10)]),(8,10,7))
    CABIN = Skin(cabin,np.linspace(0,.50,6),np.linspace(1.15,1.45,4),np.linspace(-.45,1.85,17),(6,7,6))
    skin = tag('paint',normal=outer); coat = tag('gloss',WHITE_COAT,outer)
    night = tag('gloss',NIGHT,outer); plastic = tag('matte',0x1b1c24,outer); deep = tag('gloss',0x0c0c12,body)
    main = SHELL.solid(skin); combine(main,CABIN.solid(coat),'UNION')
    b = Build(main,skin); C = (.35,1.3)
    for shape in (rounded([(-.74,1.20,.03),(.12,1.20,.03),(.12,1.68,.04),(-.43,1.68,.07)],4),
                  rounded([(.22,1.20,.03),(1.02,1.20,.03),(1.02,1.68,.04),(.22,1.68,.04)],4),
                  rounded([(1.14,1.20,.03),(1.94,1.22,.06),(1.86,1.67,.08),(1.14,1.68,.04)],4)):
        b.pocket(CABIN,SIDE,grow(shape,.016),C,.003,night); b.window(CABIN,SIDE,shape,C)
    for look,shape,span in ((FRONT,rounded([(-.78,1.19,.04),(.78,1.19,.04),(.68,1.72,.06),(-.68,1.72,.06)],5),(-.2,1.8)),
                            (BACK,rounded([(-.72,1.25,.05),(.72,1.25,.05),(.66,1.68,.06),(-.66,1.68,.06)],5),(1.0,2.6))):
        b.pocket(CABIN,look,grow(shape,.018),span,.003,night); b.window(CABIN,look,shape,span,.008)
    b.livery([(SIDE,(-.82,0),(-.82,2),lambda p,n: abs(n.x)>.35),(SIDE,(1.08,0),(1.08,2),lambda p,n: abs(n.x)>.35),(SIDE,(-3,.46),(3,.46),lambda p,n: abs(n.x)>.35 and p.y<.8)],
             lambda p,n: coat if abs(n.x)>.35 and p.y>.46 and -.82<p.z<1.08 else None)
    for line in ([(-.83,1.18),(-.82,.62),(-.74,.50),(.17,.50),(.17,1.18)],[(.17,.50),(.82,.50),(.95,.72),(1.09,.95),(1.09,1.18)]):
        b.line(SHELL,SIDE,through(line,3),(.45,1.3),.011,.012)
    b.pocket(SHELL,SIDE,rounded([(-.90,.15,0),(.90,.15,0),(.86,.44,.02),(-.86,.44,.02)]),(.3,1.3),.006,plastic,plastic)
    face = rounded([(-.84,.72,.03),(.84,.72,.03),(.84,.96,.03),(-.84,.96,.03)]); b.pocket(SHELL,FRONT,face,(1.4,2.6),.05,deep)
    for d in (.68,): b.slab(SHELL,FRONT,box(d-.11,.755,d+.11,.925,.03),(1.4,2.6),.012,.05,'lamp',WHITE,('gloss',0x3a3a46))
    for i in range(4): b.slab(SHELL,FRONT,box(.15*i-.02,.74,.15*i+.02,.94),(1.4,2.6),.010,.05,'matte',0x3a3b46)
    b.pocket(SHELL,FRONT,box(-1.2,.10,1.2,.60),(1.5,2.6),.008,plastic,plastic)
    for d in (.80,): b.slab(SHELL,BACK,box(d-.06,.80,d+.06,1.10,.02),(1.4,2.6),-.004,.04,'stop',WHITE,('gloss',0x813043))
    b.pocket(SHELL,BACK,box(-1.2,.10,1.2,.60),(1.5,2.6),.008,plastic,plastic)
    arch(main,F,RADIUS+.02,.52,.55,tag('matte',0x17181f)); arch(main,R,RADIUS+.02,.52,.55,len(TAGS)-1)
    b.emit()
    wing_mirror(1.05,1.28,-.72,.10,.10,(.88,1.2,-.72),'gloss',NIGHT)
    tyre(RADIUS,.25,.26); barrel(.25,.26,0x23242b,0x4a4c56,0x15161c); disc_brake(.2,0x55565e,0x7a7c85)
    for k in range(6): spoke([(.05,0,.036,.085),(.12,0,.040,.104),(.20,0,.052,.100),(.235,0,.070,.090)],2*pi*k/6,0x2c2d35,0x5a5c66,0x131419)
    hub(.075,.112,0x2a2b33,0xe4e7ec,5)
    FIXED = f'fit:{{axles:[{F},{R}],track:{TRACK},radius:{RADIUS},pipes:[.6,.3,2.24],shade:[1.02,2.32]}},tail:[.80,.95,2.24],bar:[.46,1.96,-.05],'
    OPEN = (F,R),(.52,RADIUS+.02)
    def extra():
        lightbar(1.85,-.05,.62,.11,.32)
        skirt(flank,nose,tail,OPEN,.285,.465,.625,.625)
        for z,w,l in ((0,1.7,1.7),(-1.9,1.3,.5),(1.9,1.3,.5),(-1.42,.96,1.0),(1.42,.96,1.0)): block('matte',(0,.36,z),(w,.05,l),0x1c1d24,mirror=False)
        for s in (-1,1):
            def side(u,v,s=s):
                y = .83+v; z = .13-s*u
                return (s*(float(flank(np.array(z),np.array(y)))+.020),y,z)
            letters('POLICE',side,.24,0x1b2a6b)
        letters('POLICE',lambda u,v: (u,1.02+v,float(tail(np.array(u),np.array(1.02+v)))+.010),.10,WHITE_COAT)
        block('gloss',(0,.72,2.262),(.48,.12,.03),0xe8e4d8,mirror=False)
        # The ram: two uprights and three bars, plated below.
        tube('matte',[(.36,.34,-2.26),(.36,.36,-2.42),(.36,.70,-2.45),(.36,.98,-2.41),(.36,1.06,-2.28)],.042,0x23242c,6)
        for y,z,w in ((.46,-2.45,.74),(.70,-2.46,.70),(.95,-2.42,.50)): tube('matte',[(-w,y,z+.10),(-w+.10,y,z),(w-.10,y,z),(w,y,z+.10)],.036,0x23242c,6,False)
        block('metal',(0,.40,-2.45),(1.10,.16,.04),0x9a9da8,mirror=False)
        for x in (-.42,0,.42): block('lamp',(x,1.875,-.62),(.16,.07,.05),0xd8d8d8,mirror=False)
        tube('gloss',[(.40,1.80,1.90),(.41,2.25,2.05)],.008,NIGHT,4,False)
    return thinned('heavy',{'paint':950,'glass':180,'gloss':840,'matte':50,'metal':40,'lamp':40,'stop':40,'tyre':150,'rim':70,'spokes':110},extra,.64)

# ------------------------------------------------------------------ the helicopter
def helicopter():
    # Its nose toward -z, its skids on y 0. The rotor stands apart: it turns.
    global FIXED
    start()
    deep = V((0,0,0))
    def fuselage(p):
        x,y,z = p.T; a = abs(x)
        egg = np.sqrt((a/.78)**2+((y-1.22)/np.where(y>1.22,.78,.66))**2+((z+.35)/np.where(z<-.35,1.75,2.0))**2)-1
        hump = np.sqrt((a/.42)**2+((y-1.92)/.32)**2+((z-.35)/1.15)**2)-1
        return either(egg*.62,hump*.32,.10)
    SKIN = Skin(fuselage,np.linspace(0,.30,5),np.linspace(1.0,1.5,4),np.linspace(-1.2,.9,12),(7,9,8))
    skin = tag('paint',normal=fuselage); coat = tag('gloss',WHITE_COAT,fuselage); night = tag('gloss',NIGHT,fuselage)
    main = SKIN.solid(skin); b = Build(main,skin)
    b.livery([(SIDE,(-3,.98),(3,1.10),lambda p,n: True),(SIDE,(-3,1.20),(3,1.34),lambda p,n: True)],
             lambda p,n: coat if .98+(p.z+3)*.02<p.y<1.20+(p.z+3)*.0233 else None)
    # A bubble of glass in front, and windows in the doors.
    b.window(SKIN,FRONT,rounded([(-.62,.92,.15),(.62,.92,.15),(.60,1.55,.25),(.25,1.78,.12),(-.25,1.78,.12),(-.60,1.55,.25)],6),(.9,3.0),.006)
    for shape in (rounded([(-1.30,1.20,.10),(-.62,1.16,.05),(-.62,1.70,.05),(-.95,1.66,.14)],4),rounded([(-.50,1.16,.05),(.25,1.18,.08),(.20,1.68,.10),(-.50,1.72,.05)],4)):
        b.pocket(SKIN,SIDE,grow(shape,.02),(.2,1.3),.003,night); b.window(SKIN,SIDE,shape,(.2,1.3),.006)
    b.emit()
    data = finish()
    whole = {k:(p/1e4,n/32767,c.astype(float),f.astype(int),f.astype(int)) for k,(p,n,c,f) in data.items() if len(f)}
    for k in list(parts): parts[k] = []
    parts.update(red=[],blue=[])
    def cone(part,stations,c,n=10): patch(part,[[(x+r*k*cos(a),y+r*sin(a),z) for a in seq(0,2*pi,n)[:-1]] for x,y,z,r,k in stations],-1,c,cycle=True,mirror=False)
    cone('paint',[(0,1.52,1.25,.34,.9),(0,1.60,2.0,.24,.9),(0,1.70,3.2,.155,.9),(0,1.78,4.45,.11,.9),(0,1.79,4.62,.02,.9)],WHITE,12)
    cone('gloss',[(0,1.652,2.60,.206,.9),(0,1.695,3.13,.166,.9)],WHITE_COAT,12)
    # Fins, the tail rotor's disc comes from chase.js.
    for q,c in ((((4.05,1.76),(4.62,1.80),(5.05,2.62),(4.68,2.62)),WHITE),(((4.15,1.74),(4.55,1.76),(4.78,1.16),(4.56,1.16)),WHITE)):
        for x,out in ((.035,X),(-.035,-X)): patch('paint',[[(x,q[0][1],q[0][0]),(x,q[1][1],q[1][0])],[(x,q[3][1],q[3][0]),(x,q[2][1],q[2][0])]],out,c,mirror=False)
        for i in range(4):
            a,e = q[i],q[(i+1)%4]; patch('paint',[[(-.035,a[1],a[0]),(.035,a[1],a[0])],[(-.035,e[1],e[0]),(.035,e[1],e[0])]],V((0,-(e[0]-a[0]),e[1]-a[1]))*(1 if q[1][1]<2 and q[2][1]>q[0][1] else -1),c,mirror=False)
    block('gloss',(0,1.745,3.75),(1.35,.035,.34),WHITE_COAT,mirror=False)
    for x in (-.68,.68): block('gloss',(x,1.80,3.78),(.03,.30,.46),NIGHT,mirror=False)
    # Skids.
    tube('matte',[(.80,.14,-1.75),(.80,.045,-1.5),(.80,.035,0),(.80,.035,1.15)],.036,0x23242c,6)
    for z in (-.95,.55): tube('matte',[(.80,.05,z),(.66,.42,z),(.35,.66,z)],.030,0x23242c,6)
    # The mast, the search light under the chin and the lights that flash.
    cone_y = lambda part,st,c,n=10: patch(part,[[(r*cos(a),y,.25+r*sin(a)) for a in seq(0,2*pi,n)[:-1]] for y,r in st],1,c,cycle=True,mirror=False)
    cone_y('gloss',[(2.10,.16),(2.28,.10),(2.52,.075)],NIGHT)
    tube('gloss',[(0,.50,-1.28),(0,.34,-1.42)],.17,NIGHT,10,False); tube('lamp',[(0,.35,-1.41),(0,.325,-1.435)],.14,WHITE,10,False)
    block('red',(-.36,.52,.35),(.20,.09,.42),WHITE,mirror=False); block('blue',(.36,.52,.35),(.20,.09,.42),WHITE,mirror=False)
    for s in (-1,1):
        letters('POLICE',lambda u,v,s=s: (s*(.9*(.208-.075*(.0+(-s*u+2.86-2.60)))+.012),1.673+v,2.86-s*u),.10,0x1b2a6b)
    made = {k:v for k,v in parts.items() if v}
    thin.PARTS.update({'paint':620,'glass':260,'gloss':420,'matte':120,'metal':0,'lamp':0,'stop':0})
    body = bundle([k for k in ('paint','glass','gloss') if k in whole],whole,made)
    for k in list(parts): parts[k] = []
    # Four blades with a droop, and the hub.
    for k in range(4):
        a = 2*pi*k/4+.4; u,w = V((cos(a),0,sin(a))),V((-sin(a),0,cos(a)))
        for up in (1,-1):
            patch('gloss',[[u*r+w*(q*(.15 if r>.5 else .06))+Y*(.012*up+.10*q*.12-.0045*r*r) for q in (-1,1)] for r in (.12,.5,1.8,3.2,4.55)],Y*up,
                  lambda j,i: 0xf2c53d if j==4 else 0x24252d,mirror=False)
    tube('gloss',[(0,-.10,0),(0,.09,0)],.13,NIGHT,9,False)
    rotor = bundle([],{},{k:v for k,v in parts.items() if v})
    return f" heli:{{\n  body:{body},\n  rotor:{rotor}}},"

cars = [cruiser(),heavy(),helicopter()]
lines = ['// Generated by tools/car-police.blender.py, do not edit. As in car-rival.js, base64, little-endian:',
         '// position i16 (0.1 mm), normal i8 / 127, color u8 sRGB, the number of its part u8, index u16.',
         "'use strict';",'const policeCar={',f' parts:{list(thin.PARTS)},',*cars,'};','']
(ROOT/'car-police.js').write_text('\n'.join(lines))
print((ROOT/'car-police.js').stat().st_size,'bytes')
