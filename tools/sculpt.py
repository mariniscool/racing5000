"""Makes sculptures.js: the people, the kings of Red Canyon and its camels, sculpted as fields.

    python3 tools/sculpt.py [name ...]     all of them, or only these again

A field is a function that is negative inside. Every figure is a list of parts, (what it is made of,
its field, how softly it runs into the rest). What they make together becomes a mesh and is
thinned out until it has no more triangles than asked for; each triangle keeps the part it
came from, so the game gives it that part's colour. Metres, y up, and they look toward -z.

Needs numpy, numba and scikit-image, and a minute or two; `--look <png>`
also draws what it made.
"""
import heapq,json,re,sys
from base64 import b64encode
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from numba import njit
from skimage.measure import marching_cubes

file=Path(__file__).resolve().parent.parent/'sculptures.js'
P=None                                       # the points where the fields are asked, (x, y, z)

vec=lambda *a:np.array(a,np.float32)
def off(c):return [P[i]-c[i] for i in range(3)]
def length(v):return np.sqrt(sum(a*a for a in v))
def ball(c,r):
    """An ellipsoid with half sizes r."""
    d=off(c);r=np.broadcast_to(r,3);a=length([d[i]/r[i] for i in range(3)]);b=length([d[i]/r[i]**2 for i in range(3)])
    return a*(a-1)/np.maximum(b,1e-6)
def limb(*line,flat=1):
    """A round limb through points (x, y, z, radius); flat is how deep it is for its width."""
    out=None
    for a,b in zip(line,line[1:]):
        s=vec(*[b[i]-a[i] for i in range(3)]);d=off(a);t=np.clip(sum(d[i]*s[i] for i in range(3))/max(1e-9,float(s@s)),0,1)
        e=[d[i]-s[i]*t for i in range(3)];e[2]=e[2]/flat;q=length(e)-(a[3]+(b[3]-a[3])*t);out=q if out is None else np.minimum(out,q)
    return out
def block(c,h,r=0,turn=None):
    """A box with half sizes h and round edges; turn rolls it round an axis (0 to 2) by an angle."""
    d=off(c)
    if turn:
        k,a=turn;i,j=[(1,2),(2,0),(0,1)][k];d[i],d[j]=d[i]*np.cos(a)+d[j]*np.sin(a),d[j]*np.cos(a)-d[i]*np.sin(a)
    q=[abs(d[i])-(h[i]-r) for i in range(3)]
    return length([np.maximum(a,0) for a in q])+np.minimum(np.maximum(q[0],np.maximum(q[1],q[2])),0)-r
def tower(rings,fold=None,round_=2):
    """What rings (y, half width, half depth, x, z) enclose; fold(angle, y) pushes the skin out."""
    ys=[r[0] for r in rings];at=lambda k:np.interp(P[1],ys,[(*r,0,0)[k] for r in rings]).astype(np.float32)
    w,d,x,z=at(1),at(2),P[0]-at(3),P[2]-at(4);a=np.maximum((abs(x/w)**round_+abs(z/d)**round_)**(1/round_),1e-6)
    f=fold(np.arctan2(x/w,-z/d),P[1]) if fold else 0
    side=(a-1)*np.minimum(w,d)-f
    return np.maximum(side,np.maximum(ys[0]-P[1],P[1]-ys[-1]))
def blend(a,b,k):
    if k<=0:return np.minimum(a,b)
    h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
cut=lambda a,b,k=0:-blend(-a,b,k)              # a without b
def rough(size,seed):
    """Noise between -1 and 1 that changes over `size` metres."""
    grid=np.random.default_rng(seed).random((24,24,24),np.float32);q=[np.asarray(P[i])/size+100.5 for i in range(3)];w=[np.floor(a) for a in q];f=[a-b for a,b in zip(q,w)];f=[a*a*(3-2*a) for a in f];i=[b.astype(int)%24 for b in w];out=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):out=out+(f[0] if a else 1-f[0])*(f[1] if b else 1-f[1])*(f[2] if c else 1-f[2])*grid[(i[0]+a)%24,(i[1]+b)%24,(i[2]+c)%24]
    return out*2-1

@njit(cache=True)
def thin(v,f,who,count,border):
    """Takes edges out of a closed mesh, each time the one that is missed least (after Garland and
    Heckbert), until `count` triangles are left. Where two parts meet the line stays, `border` strong."""
    n=len(v);m=len(f);Q=np.zeros((n,4,4));head=np.full(n,-1);nxt=np.full(3*m,-1);live=np.ones(m,np.bool_);age=np.zeros(n,np.int64);mark=np.full(n,-1)
    for t in range(m):
        a,b,c=v[f[t,0]],v[f[t,1]],v[f[t,2]];q=np.cross(b-a,c-a);l=np.sqrt((q*q).sum())
        for k in range(3):nxt[3*t+k]=head[f[t,k]];head[f[t,k]]=3*t+k
        if l<1e-14:continue
        p=np.empty(4);p[:3]=q/l;p[3]=-(p[:3]*a).sum()
        for k in range(3):Q[f[t,k]]+=np.outer(p,p)*l
    def faces(u):
        out=[-1];i=head[u]
        while i>=0:
            if live[i//3]:out.append(i)
            i=nxt[i]
        return out[1:]
    def best(a,b):
        S=Q[a]+Q[b];M=S.copy();M[3]=np.array([0.,0.,0.,1.]);tr=S[0,0]+S[1,1]+S[2,2];e=v[b]-v[a];l=(e*e).sum();low=1e30;at=v[a].copy()
        for k in range(4):
            if k==3:
                x,y,z=S[0,:3],S[1,:3],S[2,:3];g=-S[:3,3];yz,zx,xy=np.cross(y,z),np.cross(z,x),np.cross(x,y);det=(x*yz).sum()
                if abs(det)<=1e-5*tr**3:continue
                p=(yz*g[0]+zx*g[1]+xy*g[2])/det;d=p-(v[a]+v[b])/2
                if (d*d).sum()>4*l:continue
            else:p=v[a]+e*k/2
            h=np.empty(4);h[:3]=p;h[3]=1;cost=0.
            for i in range(4):
                for j in range(4):cost+=h[i]*S[i,j]*h[j]
            if cost<low:low=cost;at=p
        return low+1e-9*l*tr,at
    heap=[(0.,0,0,0,0)];heap.pop()
    for t in range(m):
        for k in range(3):
            a,b=f[t,k],f[t,(k+1)%3]
            for i in faces(a):
                o=i//3
                if o!=t and who[o]!=who[t] and (f[o]==b).any():
                    e=v[b]-v[a];q=np.cross(v[f[t,1]]-v[f[t,0]],v[f[t,2]]-v[f[t,0]]);p=np.empty(4);w=np.cross(e,q);l=np.sqrt((w*w).sum())
                    if l>1e-14:p[:3]=w/l;p[3]=-(p[:3]*v[a]).sum();g=np.outer(p,p)*(e*e).sum()*border;Q[a]+=g;Q[b]+=g
    for t in range(m):
        for k in range(3):
            a,b=f[t,k],f[t,(k+1)%3]
            if a<b:heapq.heappush(heap,(best(a,b)[0],a,b,0,0))
    left=m
    while left>count and heap:
        cost,a,b,i,j=heapq.heappop(heap)
        if age[a]!=i or age[b]!=j:continue
        fa,fb=faces(a),faces(b);p=best(a,b)[1];ok=True;both=0
        for i in fa:
            for k in range(3):mark[f[i//3,k]]=a
        for i in fb:
            for k in range(3):
                u=f[i//3,k]
                if u!=a and u!=b and mark[u]==a:both+=1;mark[u]=-1
        for i in fa:
            for k in range(3):mark[f[i//3,k]]=-1
        if both!=2:continue
        for own,other,ring in((a,b,fa),(b,a,fb)):
            for i in ring:
                t=i//3
                if (f[t]==other).any():continue
                k=i%3;x,y=v[f[t,(k+1)%3]],v[f[t,(k+2)%3]];o=np.cross(x-v[own],y-v[own]);w=np.cross(x-p,y-p);lo,lw=np.sqrt((o*o).sum()),np.sqrt((w*w).sum());long=max(((x-p)**2).sum(),((y-p)**2).sum(),((x-y)**2).sum())
                if lo>.01*long and (o*w).sum()<.2*lo*lw or lw<.03*long and lw<lo:ok=False;break
            if not ok:break
        if not ok:continue
        v[a]=p;Q[a]+=Q[b];age[a]+=1;age[b]=-1
        for i in fb:
            t=i//3
            if (f[t]==a).any():live[t]=False;left-=1
            else:f[t,i%3]=a;nxt[i]=head[a];head[a]=i
        for i in faces(a):
            for k in range(3):
                u=f[i//3,k]
                if u!=a:lo,hi=min(a,u),max(a,u);heapq.heappush(heap,(best(lo,hi)[0],lo,hi,age[lo],age[hi]))
    return f[live],who[live]

def carve(parts,low,high,step,count):
    """The mesh of `parts` (a function, as it asks its fields at P) between two corners."""
    def ask(points):
        global P
        P=points;out=None;who=None
        for made,field,soft in parts():
            f=np.asarray(field,np.float32)
            if out is None:out,who,near=f,np.full(f.shape,made,np.uint8),f
            else:
                closer=f<near;who=np.where(closer,made,who).astype(np.uint8);near=np.minimum(near,f);out=blend(out,f,soft)
        return out,who
    axes=[np.arange(low[i]-2*step,high[i]+3*step,step,dtype=np.float32) for i in range(3)]
    field,_=ask(list(np.meshgrid(*axes,indexing='ij')))
    v,f,_,_=marching_cubes(field,0,spacing=(step,)*3);v=(v+vec(*[a[0] for a in axes])).astype(np.float64);f=f.astype(np.int64)
    _,who=ask([v[f].mean(1)[:,i].astype(np.float32) for i in range(3)])
    f,who=thin(v,f,who,count,2.)
    if (v[f[:,0]]*np.cross(v[f[:,1]],v[f[:,2]])).sum()<0:f=f[:,::-1]                 # counter-clockwise from outside
    used,f=np.unique(f,return_inverse=True);return v[used],f.reshape(-1,3),who

# ---- people, 1.75 m tall. Parts: 0 skin, 1 hair, 2 top, 3 trousers or skirt, 4 shoes, 5 what they carry.
SKIN,HAIR,TOP,LOW,SHOE,MORE=range(6)
def head(long=0,bun=False,cap=False,y=1.6):
    yield SKIN,limb((0,1.42,.005,.05),(0,1.52,-.005,.047)),.02
    yield SKIN,ball((0,y+.01,-.005),(.075,.105,.09)),.03
    yield SKIN,ball((0,y-.055,-.035),(.052,.052,.055)),.035
    yield SKIN,limb((0,y+.015,-.093,.009),(0,y-.018,-.108,.013)),.015
    for s in(-1,1):yield SKIN,ball((s*.077,y,.005),(.012,.026,.017)),.006
    hair=cut(ball((0,y+.042,.014),(.089,.094,.103)),block((0,y-.045,-.12),(.06,.092,.075),.03),.012)
    yield HAIR,hair,.004
    if long:yield HAIR,cut(tower([(y-long,.05,.03,0,.075),(y-long*.5,.093,.045,0,.055),(y+.06,.088,.05,0,.05)]),ball((0,y-.03,-.05),(.07,.12,.09)),.01),.03
    if bun:yield HAIR,limb((0,y+.06,.1,.035),(0,y+.02,.15,.034),(0,y-.13,.165,.012)),.015
    if cap:yield MORE,cut(ball((0,y+.055,.004),(.098,.085,.108)),block((0,y-.06,0),(.2,.085,.2))),0;yield MORE,block((0,y+.03,-.13),(.07,.008,.06),.007),.01
def legs(low=LOW,wide=1,stride=.05,shoe=.045):
    for s in(-1,1):
        z=s*stride;yield low,limb((s*.08,.9,0,.078*wide),(s*.09,.7,z*.3-.012,.077*wide),(s*.092,.49,z*.6-.02,.059*wide),(s*.093,.3,z*.9+.004,.056*wide),(s*.094,.1,z,.043*wide)),.03
        yield SHOE,cut(limb((s*.095,.045,z+.05,shoe),(s*.1,.036,z-.1,shoe*.93),flat=1),block((0,-.1,0),(1,.1,1))),.0
def arms(bend=(.12,.12),up=(0,0),sleeve=TOP,thick=1):
    """bend: how far each forearm swings forward, .5 is level; up: 1 lifts an arm over the head."""
    for s,b,u in zip((-1,1),bend,up):
        a=(s*.17,1.375,.005);elbow=(s*(.235+.05*u),1.105+.5*u,.03-.07*u);t=np.pi*(b if u<.5 else 1-.05*b);reach=lambda q:(elbow[0]-s*(.02 if u<.5 else -.05)*q/.3,elbow[1]-np.cos(t)*q,elbow[2]-np.sin(t)*q)
        wrist,hand,tip=reach(.215),reach(.255),reach(.3)
        yield sleeve,limb((*a,.062*thick),(*[(a[i]+elbow[i])/2 for i in range(3)],.054*thick),(*elbow,.045*thick),(*wrist,.036*thick)),.035
        yield SKIN,limb((*wrist,.028),(*hand,.034),(*tip,.022),flat=.8),.006
chest=lambda w=1,d=1:[(.86,.145*w,.105*d),(.98,.152*w,.108*d),(1.08,.145*w,.1*d),(1.24,.178*w,.116*d,0,-.004),(1.36,.186*w,.105*d),(1.425,.14*w,.078*d),(1.47,.062,.055)]
def man():
    yield from head();yield from legs();yield from arms((.1,.16))
    yield LOW,ball((0,.91,0),(.128,.12,.09)),.03;yield TOP,tower(chest(1.06),round_=2.4),.02
    yield TOP,tower([(.83,.172,.125),(.9,.165,.122),(1.02,.158,.114)],round_=2.3),.02;yield TOP,limb((-.07,1.45,-.01,.022),(0,1.465,.05,.025),(.07,1.45,-.01,.022),(.02,1.4,-.08,.014)),.01
def coat():
    yield from head(long=.27);yield from legs(wide=.82,shoe=.041);yield from arms((.36,.08),thick=1.08)
    yield TOP,tower([(.52,.225,.19,0,.01),(.7,.2,.165),(.98,.157,.118),(1.09,.142,.104),(1.24,.17,.115,0,-.008),(1.35,.172,.102),(1.42,.135,.08),(1.47,.07,.062)],lambda a,y:.009*np.cos(7*a)*np.clip((1-y)*2.4,0,1),2.2),.015
    yield MORE,tower([(1.4,.1,.09,0,-.008),(1.45,.105,.1,0,-.012),(1.5,.08,.08,0,-.005)]),.01;yield MORE,limb((.05,1.42,-.09,.032),(.065,1.24,-.125,.034),flat=.5),.01
    yield TOP,block((0,1.075,0),(.152,.022,.112),.02),0
def hoodie():
    yield from head(cap=True);yield from legs(LOW,1.12,.07,.05);yield from arms((.62,.1),thick=1.18)
    yield LOW,ball((0,.91,0),(.135,.12,.095)),.03;yield TOP,tower([(.85,.168,.128),(.93,.182,.14),(1.2,.195,.135,0,-.004),(1.36,.195,.115),(1.43,.14,.09),(1.48,.07,.065)],round_=2.4),.02
    yield TOP,ball((0,1.45,.07),(.115,.07,.085)),.03;yield MORE,block((0,1.2,.17),(.13,.2,.075),.05),.0;yield MORE,block((0,1.12,.24),(.1,.09,.03),.025),.01
    yield SHOE,block((-.212,1.215,-.262),(.036,.07,.007),.004,(0,-.6)),0
def dress():
    yield from head(bun=True);yield from legs(SKIN,.74,.045,.038);yield from arms((.1,.45),sleeve=SKIN,thick=.78)
    yield LOW,tower([(.5,.23,.2),(.72,.195,.165),(.95,.15,.113),(1.06,.128,.094)],lambda a,y:.011*np.cos(9*a)*np.clip((.98-y)*2.6,0,1)),.01
    yield TOP,tower([(1.03,.132,.098),(1.1,.13,.097),(1.24,.156,.112,0,-.012),(1.35,.158,.094),(1.42,.11,.07),(1.455,.06,.052)]),.02
    for s in(-1,1):yield TOP,ball((s*.168,1.36,.004),(.062,.066,.062)),.02
    yield MORE,tower([(1.02,.14,.105),(1.07,.138,.104)]),0;yield MORE,block((.222,.93,-.14),(.04,.09,.12),.03),0;yield MORE,limb((.222,1.0,-.08,.01),(.222,1.12,-.15,.01),(.222,1.0,-.21,.01)),0
def suit():
    yield from head();yield from legs(LOW,1,.09);yield from arms((.1,.1),thick=1.04)
    yield LOW,ball((0,.91,0),(.128,.12,.09)),.03
    yield TOP,cut(tower([(.77,.178,.13),(.92,.166,.12),(1.07,.15,.106),(1.25,.186,.12,0,-.004),(1.37,.192,.106),(1.43,.135,.078),(1.47,.066,.058)],round_=2.5),limb((0,1.46,-.13,.012),(0,1.18,-.135,.034),flat=1.4),.006),.012
    yield SKIN,limb((0,1.45,-.06,.05),(0,1.36,-.1,.034),(0,1.2,-.124,.008),flat=.5),.0;yield MORE,block((.232,.68,-.07),(.045,.12,.18),.02),0
def fan():
    yield from head(cap=False);yield from legs(LOW,1.02,.04);yield from arms((.1,.3),(1,.9),thick=1.05)
    yield LOW,ball((0,.91,0),(.128,.12,.09)),.03;yield TOP,tower([(.82,.17,.125),(.95,.163,.118),(1.08,.15,.108),(1.25,.18,.12,0,-.004),(1.37,.188,.108),(1.44,.12,.075),(1.47,.065,.055)],round_=2.3),.025

# ---- the old lady at the crossings, in pieces that move: she without arms and legs, a leg that hangs
# from her hip and an arm from her shoulder, both at the origin, and her bag below its handle.
# Parts as above; of the bag 4 is its handle, 5 the leather and 1 the clasp.
def lady():
    y=1.6
    yield from head()
    for s in(-1,1):yield SHOE,ball((s*.031,y+.006,-.089),(.0105,.0125,.008)),0;yield SKIN,ball((s*.043,y-.036,-.07),(.022,.018,.018)),.02
    yield SKIN,limb((-.022,y-.066,-.083,.006),(0,y-.072,-.088,.007),(.022,y-.066,-.083,.006)),.004
    for k in range(11):                                                                                                       # curls round her face
        a=(k/10-.5)*np.pi*1.5;yield HAIR,ball((.084*np.sin(a),y+.045+.052*np.cos(a),-.052),.028),.012
    for s in(-1,1):yield HAIR,ball((s*.082,y+.008,.02),(.026,.06,.06)),.015
    yield HAIR,ball((0,y+.135,.045),(.058,.05,.058)),.012;yield HAIR,limb((-.05,y+.1,.045,.014),(0,y+.1,-.008,.014),(.05,y+.1,.045,.014)),.006
    yield TOP,tower([(.5,.235,.215,0,.012),(.66,.215,.19,0,.01),(.9,.178,.146,0,.004),(1.06,.158,.122),(1.24,.172,.125,0,-.002),(1.36,.17,.108,0,.006),(1.43,.13,.085,0,.008),(1.47,.07,.062)],lambda a,y:.011*np.cos(8*a)*np.clip((1-y)*2.2,0,1),2.1),.015
    yield LOW,tower([(.36,.215,.2,0,.012),(.56,.205,.185,0,.012)],lambda a,y:.012*np.cos(11*a)),0
    for k in range(4):yield SHOE,ball((.016,1.26-.15*k,-.128-.012*k+(0 if k<2 else -.012*(k-1))),(.014,.014,.01)),0            # buttons
    for s in(-1,1):yield TOP,block((s*.1,.84,-.146),(.052,.026,.012),.008),.004
    yield MORE,tower([(1.385,.115,.105,0,-.002),(1.43,.128,.122,0,-.01),(1.485,.1,.1,0,-.006)],lambda a,y:.007*np.cos(13*a+40*y)),.008
    yield MORE,limb((.05,1.41,-.115,.034),(.075,1.27,-.142,.036),(.082,1.13,-.142,.04),flat=.42),.012;yield MORE,limb((.03,1.41,-.12,.03),(.02,1.3,-.142,.032),(.0,1.2,-.14,.034),flat=.42),.012
def lady_leg():
    yield SKIN,limb((0,-.1,0,.075),(0,-.36,.004,.052),(0,-.46,.012,.056),(0,-.66,.004,.036)),.02
    yield SHOE,cut(cut(blend(limb((0,-.685,.03,.043),(0,-.697,-.06,.042),(0,-.703,-.125,.03)),block((0,-.72,.045),(.033,.03,.035),.012),.012),block((0,-.86,0),(1,.1,1))),ball((0,-.63,-.035),(.03,.036,.05)),.008),.0
def lady_arm():
    yield TOP,limb((0,0,0,.068),(0,-.14,.01,.06),(0,-.285,.018,.052),(0,-.47,-.028,.046)),.03;yield TOP,tower([(-.505,.053,.055,0,-.032),(-.455,.053,.055,0,-.026)]),.006
    yield SKIN,limb((0,-.5,-.032,.028),(0,-.56,-.045,.036),(0,-.605,-.05,.028)),.006;yield SKIN,limb((0,-.54,-.06,.014),(0,-.585,-.085,.012)),.01
def bag():
    yield SHOE,limb((0,-.12,-.09,.011),(0,-.05,-.075,.011),(0,0,-.03,.012),(0,0,.03,.012),(0,-.05,.075,.011),(0,-.12,.09,.011)),0
    yield MORE,tower([(-.33,.055,.15),(-.2,.052,.14),(-.11,.028,.11)],round_=3.2),.0;yield MORE,tower([(-.215,.06,.146),(-.105,.036,.116)],round_=3.2),.0
    yield HAIR,ball((.062,-.205,0),(.012,.02,.022)),0;yield HAIR,ball((-.062,-.205,0),(.012,.02,.022)),0

# ---- a king of Red Canyon, 34 m from his feet to the points of his crown, who leans on his sword. His
# head is a figure of its own, that goes on him at 24.6 m.
# Parts: 0 stone, 1 gold, 2 the blade, 3 the cloak.
def face(y=26.2):
    """His head with its chin at y."""
    c=y+3.1
    yield 0,limb((0,y-2,.35,1.5),(0,y+.4,.2,1.55)),.6
    skull=blend(ball((0,c+.35,.25),(2.15,2.75,2.45)),ball((0,c-1.45,-.5),(1.6,1.55,1.75)),1.1)
    skull=blend(skull,blend(limb((-1.35,c+.5,-1.72,.3),(-.45,c+.62,-2.2,.36)),limb((1.35,c+.5,-1.72,.3),(.45,c+.62,-2.2,.36)),0),.35)   # brows
    for s in(-1,1):
        skull=cut(skull,ball((s*.84,c+.02,-2.3),(.52,.3,.42)),.22);skull=blend(skull,ball((s*.82,c,-1.86),(.36,.24,.24)),.05)            # eyes
        skull=blend(skull,ball((s*1.2,c-.75,-1.5),(.55,.42,.5)),.5)                                                             # cheeks
    skull=blend(skull,limb((0,c+.45,-2.15,.23),(0,c-.72,-2.78,.36)),.28)
    for s in(-1,1):skull=blend(skull,ball((s*.3,c-.8,-2.4),(.22,.2,.28)),.12)
    skull=cut(skull,ball((0,c-1.52,-2.35),(.75,.09,.5)),.1)
    yield 0,skull,.25
    for s in(-1,1):
        yield 0,limb((0,c-1.12,-2.42,.2),(s*.75,c-1.3,-2.1,.24),(s*1.15,c-1.95,-1.7,.12)),.1                                  # moustache
        for k in range(5):yield 0,limb((s*(1.72+.12*k),c+1.7,-1.15+.75*k,.46),(s*(2.28+.1*k),c-.6,-1.15+.72*k,.5),(s*(2.35+.13*k),c-3.1,-1.05+.68*k,.42),(s*(2.15+.16*k),c-4.5,-.95+.62*k,.2)),.13    # locks
    for k in range(-3,4):                                                                                                     # the beard, in braids
        w=1-abs(k)/7;yy=P[1];yield 0,limb((k*.5,c-1.7+.2*abs(k),-2.0+.13*abs(k),.36),(k*.5,c-3.2,-2.55+.14*abs(k),.34),(k*.4,c-3.4-3.0*w,-2.6+.1*abs(k),.13))-.075*np.cos(yy*7+k*2),.035
    ring=lambda y0,y1,g:np.maximum(tower([(y0,2.42+g,2.72+g,0,.22),(y1,2.55+g,2.85+g,0,.22)]),-tower([(y0-1,2.15,2.42,0,.22),(y1+1,2.28,2.55,0,.22)]))
    yield 1,ring(c+1.15,c+2.35,0),.02;yield 1,ring(c+1.1,c+1.36,.14),0;yield 1,ring(c+2.1,c+2.38,.14),0
    for k in range(12):
        a=2*np.pi*k/12;h=1.0 if k%3 else 2.1;x,z=2.42*np.sin(a),.22-2.72*np.cos(a);yield 1,limb((x,c+2.2,z,.42),(x*1.07,c+2.3+h,.22+(z-.22)*1.07,.05)),.12
    yield 1,ball((0,c+1.75,-2.75),(.42,.5,.3)),.02
def king():
    pleat=lambda n,deep,y0,y1:lambda a,y:deep*np.clip((y1-y)/(y1-y0),0,1)*(.65*np.cos(n*a+.6*np.sin(y*.21))+.35*np.cos((n*2+1)*a+1.3))
    yield 0,tower([(0,5.3,4.5),(1.5,5.0,4.1),(8,4.45,3.6),(14.6,3.55,2.8)],pleat(11,1.0,-2,14.6)),.2
    for s in(-1,1):yield 0,limb((s*1.75,.5,-3.2,1.15),(s*1.95,.42,-5.3,.86)),.3
    # A long front panel with a hem, over the pleats.
    yield 0,tower([(1.1,1.75,.5,0,-3.95),(9,1.45,.5,0,-3.35),(14.6,1.25,.45,0,-2.5)],round_=5),.12;yield 1,tower([(1.0,1.95,.56,0,-3.98),(1.75,1.92,.56,0,-3.95)],round_=5),.02
    yield 0,tower([(14.2,3.55,2.75),(16.5,3.75,2.75),(19.6,4.6,3.05,0,-.1),(22,4.75,2.7),(23.4,3.6,2.1),(24.4,1.8,1.6)],round_=2.3),.7
    for s in(-1,1):yield 0,ball((s*1.75,20.3,-2.15),(1.9,1.35,1.1)),.7
    yield 1,tower([(14.1,3.75,2.95),(15.3,3.78,2.98)]),.05;yield 1,ball((0,14.7,-3),(.85,.8,.35)),.04
    for k in range(3):                                                                                                        # a chain of plates on his chest
        for s in(-1,1):yield 1,ball((s*(.75+1.0*k),21.1+.55*k,-3.05+.32*k),(.5,.5,.22)),.02
    yield 1,ball((0,20.7,-3.2),(.72,.72,.3)),.02
    # The cloak hangs from his shoulders to the ground, open in front.
    cloak=tower([(-.2,7.0,5.4,0,.8),(8,6.2,4.4,0,.7),(17,5.2,3.3,0,.5),(23.2,4.7,2.3,0,.3)],pleat(13,1.05,-3,24))
    yield 3,cut(cloak,np.minimum(tower([(-1,6.2,4.7,0,.5),(8,5.5,3.7,0,.4),(17,4.6,2.75,0,.3),(24,4.2,1.9,0,.2)]),block((0,11,-6),(4.6,14,5.6),1)),.15),.05
    for s in(-1,1):
        for k in range(3):yield (1 if k==0 else 0),cut(ball((s*(4.75+.42*k),22.5-1.15*k,.1),(2.15-.12*k,1.45,2.25-.1*k)),block((0,20.6-1.15*k,0),(9,1.2,9)),.1),.05
        yield 0,limb((s*5,21.6,0,1.4),(s*5.75,18.2,-.3,1.32),(s*5.75,15.6,-1.2,1.05)),.3;yield 0,limb((s*5.75,15.8,-1.2,1.12),(s*3.2,14.4,-4.4,.86),(s*1.35,13.9,-5.5,.72)),.35
        yield 1,limb((s*4.9,15.35,-2.35,1.18),(s*3.1,14.4,-4.5,1.0)),.04
        for k in range(4):yield 0,limb((s*1.5,14.45-.42*k,-5.35,.3),(s*.55,14.5-.42*k,-6.35+.05*k,.29),(-s*.15,14.35-.42*k,-6.2,.25)),.08
    # The sword stands before him.
    yield 2,np.maximum(block((0,6.2,-5.75),(.82,6.4,.3),.05),.42*abs(P[0])+abs(P[2]+5.75)-.36),0;yield 1,block((0,12.35,-5.75),(2.7,.36,.5),.2),.05
    for s in(-1,1):yield 1,ball((s*2.75,12.35,-5.75),(.55,.55,.55)),.1
    yield 0,limb((0,12.4,-5.75,.4),(0,15.4,-5.75,.4)),.05;yield 1,ball((0,15.8,-5.75),(.72,.72,.72)),.05
def bust():yield from face(0)
def hand():
    """The right hand of one of them, open, that comes out of the sand up to his bracelet."""
    yield 0,limb((0,-2.4,0,1.3),(0,.4,0,1.12),flat=.85),.4;yield 0,block((0,2.1,-.02),(1.45,1.45,.52),.5),.8;yield 1,tower([(-.5,1.5,1.3),(.35,1.42,1.2)]),.04
    for k,(x,h) in enumerate([(-1.18,1.75),(-.4,2.2),(.4,2.05),(1.15,1.5)]):yield 0,limb((x,3.0,-.05,.4),(x*1.14,3.1+h*.5,-.2,.37),(x*1.2,3.0+h*.85,-.75,.32),(x*1.2,2.95+h*1.02,-1.25,.24)),.16
    yield 0,limb((1.0,1.1,-.1,.55),(1.95,2.15,-.45,.44),(2.35,3.1,-.85,.33)),.35;yield 0,ball((.75,1.35,-.45),(.65,.8,.4)),.3

# ---- a camel. Parts: 0 coat, 1 dark wool and hooves, 2 cloth, 3 its border, 4 eyes.
def camel(lies=False):
    y=-1.3 if lies else 0
    yield 0,blend(ball((0,2.12+y,0),(1.12,.6,.5)),ball((.68,2.14+y,0),(.62,.62,.46)),.3),.2;yield 1,ball((-.02,2.86+y,0),(.45,.5,.27)),.35
    neck=limb((1.02,2.2+y,0,.36),(1.55,1.86+y,0,.27),(1.98,2.12+y,0,.2),(2.16,2.62+y,0,.165),(2.18,3.1+y,0,.15));yield 0,neck,.25
    yield 0,limb((2.16,3.16+y,0,.17),(2.42,3.2+y,0,.15),(2.72,3.08+y,0,.1)),.08;yield 0,ball((2.76,3.02+y,0),(.11,.075,.1)),.05;yield 1,limb((1.3,1.72+y,0,.16),(1.62,1.62+y,0,.14),(1.92,1.84+y,0,.1)),.12
    for s in(-1,1):yield 0,ball((2.08,3.38+y,s*.13),(.045,.1,.035)),.02;yield 4,ball((2.4,3.26+y,s*.135),(.032,.032,.02)),0
    for x in(-.78,.76):
        for s in(-1,1):
            if lies:yield 0,limb((x,.72,s*.3,.26),(x+.42,.2,s*.5,.14),(x-.35,.12,s*.52,.09)),.1;continue
            k=.1*s*(1 if x>0 else -1);yield 0,limb((x,1.95,s*.24,.27),(x+.02,1.35,s*.27,.13),(x+k*.6-.03,.98,s*.27,.105),(x+k,.5,s*.27,.065),(x+k,.12,s*.27,.06)),.12;yield 1,ball((x+k+.05,.06,s*.27),(.15,.075,.11)),.03
    yield 0,limb((-1.05,2.25+y,0,.1),(-1.27,1.75+y,0,.05),(-1.3,1.3+y,0,.03)),.08;yield 1,ball((-1.31,1.22+y,0),(.045,.13,.045)),.03
    cover=lambda g:np.maximum(np.maximum(blend(ball((0,2.12+y,0),(1.12+g,.6+g,.5+g)),ball((-.02,2.86+y,0),(.45+g,.5+g,.27+g)),.42),abs(P[0]+.03)-.62-g),2.02+y-g-P[1])
    yield 3,np.maximum(cover(.045),-cover(.0)),0;yield 2,np.maximum(np.maximum(cover(.06),abs(P[0]+.03)-.5),2.14+y-P[1]),0
lying=lambda:camel(True)

# ---- rocks in the sea, in metres: layers that stick out one over the other, worn and broken.
def weathered(f,k,big=1):
    y=P[1]/(6.2*big)+.45*rough(34*big,k);step=y-np.floor(y);ledge=np.where(step<.78,step/.78,(1-step)/.22)
    return f-big*(1.5*ledge+3.1*rough(19*big,k+1)+1.7*rough(8*big,k+2)+.75*rough(3.6*big,k+3))
def seaarch():
    yield 0,weathered(limb((-46,-14,0,18),(-45,8,0,15),(-39,27,0,11.5),(-26,41,0,10),(-8,49,0,9.5),(12,48,0,10),(27,38,0,12),(37,22,0,13.5),(41,6,0,16),(43,-14,0,19)),3),0
def stack():yield 0,weathered(limb((0,-10,0,14),(1,12,0,11.5),(-1,26,0,9.5),(1,34,0,8),(1,39,0,4.5)),11),0
def skerry():yield 0,weathered(limb((-9,-8,0,10),(-6,1,1,8),(3,4,0,7.5),(10,-2,-2,8),flat=1.2),21,.8),0

# ---- what is left of a giant in the desert, in metres. Parts: 0 bone, 1 horn, 2 the dark of its hollows.
def worn(f,k,much=1):return f-much*(.16*rough(2.6,k)+.09*rough(1.1,k+1)+.05*rough(.5,k+2))
def skull():
    """A bull's, half in the sand."""
    s=abs(P[0]);side=lambda f:(lambda keep:(P.__setitem__(0,s),f(),P.__setitem__(0,keep))[1])(P[0])
    bone=blend(ball((0,4.3,3.0),(3.5,2.5,2.9)),limb((0,4.5,1.6,2.35),(0,3.35,-2.6,1.75),(0,2.55,-7.6,1.35),(0,2.3,-9.0,1.2),flat=1),1.5)
    bone=blend(bone,side(lambda:limb((1.0,6.0,3.8,.95),(2.9,5.75,3.2,1.15))),.9)                                       # the crest between the horns
    bone=blend(bone,side(lambda:limb((2.2,5.35,.9,.9),(3.15,4.7,-.9,.62),(2.6,3.6,-2.6,.6))),.55)                       # the brow
    bone=blend(bone,side(lambda:limb((3.35,3.5,2.0,.62),(3.45,2.6,.2,.62),(2.75,2.0,-2.6,.66),(1.75,1.75,-5.4,.6))),.5) # the cheek
    bone=blend(bone,side(lambda:limb((1.35,1.7,-5.6,.72),(1.3,1.75,-8.4,.78),(.7,1.8,-9.8,.62))),.5)
    bone=cut(bone,side(lambda:ball((3.05,3.75,-.35),(1.5,1.02,1.18))),.3)                                              # the eyes
    bone=cut(bone,side(lambda:ball((3.6,3.9,2.7),(1.0,.62,1.0))),.35)
    bone=cut(bone,side(lambda:ball((.62,3.15,-8.3),(.6,.8,2.1))),.2)                                                   # the nose
    crack=abs(P[0]+.35*np.sin(P[2]*1.7)+.2*np.sin(P[2]*4.1))-.05;bone=np.maximum(bone,-np.maximum(crack,3.6-P[1]-.05*P[2]))
    bone=worn(bone,5);yield 0,bone,0
    for c,r in(((3.05,3.75,-.35),(1.5,1.0,1.16)),((.62,3.15,-8.3),(.62,.84,2.15)),((3.75,3.9,2.7),(.9,.55,.9))):yield 2,np.maximum(bone-.03,side(lambda:ball(c,r))),0
    for i in range(6):yield 0,side(lambda:block((1.72+.1*np.sin(i*2.1)-.05*abs(i-3),1.05+.12*np.sin(i*3.7),-2.2-.78*i),(.36,.62,.33),.14)),.05
    ring=.05*np.sin(5.2*np.sqrt((s-2.6)**2+(P[1]-5.6)**2))
    yield 1,side(lambda:limb((3.1,5.75,3.2,1.05),(4.9,5.6,3.6,1.0),(7.0,5.9,3.4,.85),(8.9,7.2,2.6,.66),(9.9,9.4,1.6,.44),(10.0,11.8,.9,.14)))+ring,.12
def rib():
    """One that rises from the ground at x=1 and bends over to x=0; the game makes it larger."""
    line=[(.16+.86*np.cos(np.pi*.47*t-.1),1.06*np.sin(np.pi*.47*t-.1),.2*t*t,.06*(1-.76*t**1.6)) for t in np.linspace(0,1,14)]
    yield 0,limb(*line,flat=1.45)-.01*rough(.2,9)-.004*rough(.07,10),0

FIGURES={ # low and high corner, step and how many triangles
 'man':(man,(-.4,0,-.45),(.4,1.8,.35),.0095,430),'coat':(coat,(-.4,0,-.5),(.4,1.8,.35),.0095,430),'hoodie':(hoodie,(-.42,0,-.45),(.42,1.8,.35),.0095,500),
 'dress':(dress,(-.42,0,-.45),(.42,1.8,.35),.0095,500),'suit':(suit,(-.4,0,-.45),(.4,1.8,.35),.0095,480),'fan':(fan,(-.5,0,-.45),(.5,2.3,.35),.0095,420),
 'lady':(lady,(-.32,.34,-.3),(.32,1.86,.32),.0075,2200),'ladyLeg':(lady_leg,(-.1,-.78,-.2),(.1,0,.14),.0055,420),'ladyArm':(lady_arm,(-.1,-.68,-.14),(.1,.09,.12),.006,360),'bag':(bag,(-.09,-.36,-.18),(.09,.03,.18),.006,460),
 'king':(king,(-8,-.2,-7),(8,25.2,7.2),.11,3200),'bust':(bust,(-4,-3.4,-4.4),(4,8.2,4),.075,2600),'hand':(hand,(-2.2,-2.4,-1.9),(2.9,5.6,1.6),.055,900),
 'seaarch':(seaarch,(-72,-13,-28),(72,68,28),.85,3000),'stack':(stack,(-24,-9,-22),(24,50,22),.6,900),'skerry':(skerry,(-26,-7,-22),(27,17,22),.45,520),
 'skull':(skull,(-11,.2,-11.2),(11,12.8,6.8),.13,2600),'rib':(rib,(.2,-.2,-.12),(1.2,1.2,.36),.0085,200),
 'camel':(camel,(-1.5,0,-.75),(2.95,3.55,.75),.024,1100),'lying':(lying,(-1.5,0,-.8),(2.95,2.3,.8),.024,900)}

# The same people for a crowd, with fewer triangles.
FIGURES.update({name+'2':(*FIGURES[name][:4],n) for name,n in [('man',190),('coat',180),('hoodie',210),('dress',210),('suit',200),('fan',200)]})

# Forearms with the hands of the career on them (tools/hands.py), a gesture for each driver.
ARMS={'armMilo':('milo','wave'),'armDash':('dash','salute'),'armVega':('vega','peace'),'armNoor':('noor','up'),'armRiko':('riko','fist'),'armYuna':('yuna','wave'),
 'giant':('giant','bear',5200,.17,42)} # and the hand of stone that carries Sky Road
FIGURES.update(dict.fromkeys(ARMS))

def one(name):
    if name in ARMS:import hands;return name,hands.mesh(*ARMS[name])
    return name,carve(*FIGURES[name])
def main():
    args=[a for a in sys.argv[1:]];look=args.pop(args.index('--look')+1) if '--look' in args else None;only=[a for a in args if not a.startswith('--')]
    made=dict(re.findall(r"^(\w+):(\[.*\]),$",file.read_text(),re.M)) if only and file.exists() else {}
    drawn=[]
    for name,(v,f,who) in Pool().imap(one,only or FIGURES):
        size=float(np.abs(v).max())
        q=np.round((v/size*.5+.5)*65535).astype('<u2');made[name]=json.dumps([round(size,4),*[b64encode(a.tobytes()).decode() for a in(q,f.astype('<u2'),who)]])
        print(name,len(f),'triangles',len(made[name])//1000,'kB',flush=True);drawn.append((name,v,f,who))
    file.write_text("""'use strict';
// People, the kings of Red Canyon and camels, sculpted by tools/sculpt.py. Don't edit by hand.
// For each: half its size, its points, their three to a triangle, and which part each triangle
// belongs to. `sculpt` of the pen in props-azure.js draws them.
const sculptures={
"""+''.join(f'{k}:{made[k]},\n' for k in FIGURES if k in made)+'};\n')
    if look:draw(drawn,look)

def paints(name):
    import hands
    wear=hands.colours().get(ARMS[name][0],{'cord':'7dffe6'});return np.array([hands.hexed(wear.get(p,'808080').split()[0])/255 for p in hands.PARTS])
def draw(list_,to):
    """What came out, from in front and from the side, in soft light."""
    from PIL import Image
    @njit
    def fill(img,deep,p,col):
        H,W=deep.shape
        for t in range(p.shape[0]):
            a,b,c=p[t];x0=max(0,int(min(a[0],b[0],c[0])));x1=min(W-1,int(max(a[0],b[0],c[0]))+1);y0=max(0,int(min(a[1],b[1],c[1])));y1=min(H-1,int(max(a[1],b[1],c[1]))+1)
            area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
            if abs(area)<1e-9:continue
            for y in range(y0,y1+1):
                for x in range(x0,x1+1):
                    u=((b[0]-x)*(c[1]-y)-(b[1]-y)*(c[0]-x))/area;v=((c[0]-x)*(a[1]-y)-(c[1]-y)*(a[0]-x))/area;w=1-u-v
                    if u<0 or v<0 or w<0:continue
                    z=u*a[2]+v*b[2]+w*c[2]
                    if z<deep[y,x]:deep[y,x]=z;img[y,x]=u*col[t,0]+v*col[t,1]+w*col[t,2]
    H=900;tiles=[];tone=np.array([[.8,.6,.47],[.28,.2,.15],[.35,.5,.75],[.25,.27,.33],[.15,.13,.15],[.8,.5,.2]]);stone=np.array([[.85,.68,.48],[.85,.65,.2],[.75,.72,.7],[.7,.45,.33],[.1,.1,.1],[.5,.5,.5]])
    for name,v,f,who in list_:
        n=np.zeros_like(v);fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
        for k in range(3):np.add.at(n,f[:,k],fn)
        n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12;fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12;big=(H-40)/max(np.ptp(v[:,1]),np.ptp(v[:,0])*.8)
        for turn in(.35,1.9):
            c,s=np.cos(turn),np.sin(turn);R=np.array([[-c,0,s],[0,1,0],[s,0,c]]);w=v@R.T;W=int(np.ptp(w[:,0])*big)+40;img=np.full((H,W,3),.82);deep=np.full((H,W),1e9)
            m=n[f];m=np.where((m*fn[:,None]).sum(2,keepdims=True)>.55,m,fn[:,None]);r=m@R.T;light=np.clip(r@np.array([-.45,.6,-.66]),0,1)*.95+.28+.12*r[...,1];col=(paints(name) if name in ARMS else tone if name.rstrip('2') in('man','coat','hoodie','dress','suit','fan','lady','ladyLeg','ladyArm','bag') else stone)[who][:,None]*light[...,None]
            p=np.stack([(w[:,0]-w[:,0].min())*big+20,H-20-(w[:,1]-w[:,1].min())*big,w[:,2]],1)[f];fill(img,deep,p,col);tiles.append((np.clip(img,0,1)**.8*255).astype(np.uint8))
    Image.fromarray(np.hstack(tiles)).save(to)

if __name__=='__main__':main()
