"""Makes surfaces.js, the textures of materials.js: python3 tools/surfaces.py <folder>

The folder holds two packages from npm, unpacked, whose scans of real rock, bark, ground, snow
and walls come from Poly Haven and ambientCG (CC0):
  aframe-enviropacks 0.10.0 in scans/, @nice2dev/assets-2d 1.2.0 in photos/
Needs numpy, scipy and Pillow with WebP. What no scan shows (leaves, needles, roof tiles, veins)
is painted here.

Every layer repeats seamlessly and becomes two pictures. One is grey, four squares of N pixels:
the slope of its bumps to the right and down, its tone (half white is the plain colour) and
its roughness. The other is what its colour does beside the tone, in 128 pixels."""
import sys,io
from base64 import b64encode
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
N=512
folder=Path(sys.argv[1])
scans,photos=folder/'scans/package/asset',folder/'photos/package/files/textures'
dice=np.random.default_rng(7)

def load(path,size=N,mode='RGB'):
    return np.asarray(Image.open(path).convert(mode).resize((size,size),Image.LANCZOS),float)/255
linear=lambda c:np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)
blur=lambda a,s:gaussian_filter(a,(s,s)+(0,)*(a.ndim-2),mode='wrap')
def noise(a,b,k=0,n=4):
    """Value noise of a by b cells that repeats, 0 to 1."""
    total=np.zeros((N,N));amp=.5;seed=np.random.default_rng(1000+k)
    for o in range(n):
        ga,gb=a<<o,b<<o;grid=seed.random((gb,ga));y,x=np.mgrid[0:N,0:N]/N;x=x*ga;y=y*gb
        i,j=x.astype(int),y.astype(int);u,v=x-i,y-j;f,g=u*u*(3-2*u),v*v*(3-2*v);i1,j1=(i+1)%ga,(j+1)%gb
        total+=amp*((grid[j,i]*(1-f)+grid[j,i1]*f)*(1-g)+(grid[j1,i]*(1-f)+grid[j1,i1]*f)*g);amp/=2
    return total/(1-.5**n)
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def slopes(h,k):
    x=(np.roll(h,1,1)-np.roll(h,-1,1))*k;y=(np.roll(h,1,0)-np.roll(h,-1,0))*k;l=np.sqrt(1+x*x+y*y);return x/l,y/l

def scan(color,normal=None,rough=None,deep=None,bump=6,even=.75,contrast=1,colour=1,roughness=.85,flip=1):
    """A layer from photographs. `even` takes out what is lighter or darker over large
    stretches, which would show how often the picture repeats."""
    c=linear(load(color));luma=c@[.2126,.7152,.0722]
    wide=blur(luma,N/7);tone=luma/(wide**even*luma.mean()**(1-even));tone=np.clip(1+(tone/tone.mean()-1)*contrast,.06,2)
    if deep:tone*=load(deep,mode='L')**.8;tone/=tone.mean()
    if normal:n=load(normal)*2-1;x,y=n[...,0]*bump,n[...,1]*bump*flip;l=np.sqrt(1+x*x+y*y);x,y=x/l,y/l
    else:x,y=slopes(blur(luma/luma.mean(),1),bump)
    r=load(rough,mode='L') if rough else np.clip(roughness+.15*(1-tone),.2,1)
    hue=c/np.maximum(luma,1e-3)[...,None];hue=blur(hue,2);hue/=hue.mean((0,1));return x,y,tone,r,1+(hue-1)*colour
def painted(h,tone,rough,bump):
    x,y=slopes(h,bump*N/256);return x,y,tone,rough,np.ones((N,N,3))
def leaves(count,long,wide,bend,vein):
    """Leaves on top of each other, the last on top. Roughness is their luck instead."""
    x=np.zeros((N,N));y=x.copy();tone=np.full((N,N),.16);luck=np.ones((N,N));hue=np.ones((N,N,3))
    for k in range(count):
        r=dice.random(10);up=k/count;a=np.pi/2+(r[2]-.5)*bend if bend else r[2]*2*np.pi
        l=long*N*(.65+.7*r[3]);w=wide*N*(.75+.5*r[4]);c,s=np.cos(a),np.sin(a);m=int(l)+2;j,i=np.mgrid[-m:m+1,-m:m+1].astype(float)
        u=(i*c+j*s)/l;v=(j*c-i*s)/w;edge=(1-u*u)*(1.12-.5*u)*(1+.1*np.sin(u*24))if vein else(1-u*u);inside=(np.abs(u)<1)&(np.abs(v)<edge)
        rib=np.exp(-(v/.09)**2);side=np.abs(((u*5-np.abs(v)*1.6)%1)-.5) if vein else np.zeros_like(u)
        t=(.5+.55*up)*(.82+.36*r[6])*(1+.28*rib*vein+.16*side)*(.88+.16*u)
        jj=((j+r[1]*N).astype(int)%N)[inside];ii=((i+r[0]*N).astype(int)%N)[inside];fold=np.sign(v)*.22*(1-rib)
        x[jj,ii]=((r[7]-.5)*1.1-s*fold)[inside];y[jj,ii]=((r[8]-.5)*1.1+c*fold)[inside];tone[jj,ii]=t[inside];luck[jj,ii]=.04+.86*r[5];hue[jj,ii]=[.9+.3*r[9],1,.8+.3*r[5]]
    return x,y,tone,luck,hue

def grit():
    """Asphalt: small stones of many greys, pressed flat in black tar."""
    d=np.random.default_rng(11);q=d.random((30000,2))*N;own=d.random(30000);tree=cKDTree(q,boxsize=N);y,x=np.mgrid[0:N,0:N]+.5
    (a,b),(i,_)=[np.moveaxis(v.reshape(N,N,2),2,0) for v in tree.query(np.c_[x.ravel(),y.ravel()],2)]
    gap=step(.1,1.1,b-a);tone=.62+.5*own[i]+.7*(own[i]>.975);worn=noise(6,6,21,5)
    tone=blur((.5+(tone-.5)*gap)*(.86+.28*worn),.55);return painted(blur(gap*(.6+.6*own[i]),.7)*.35,tone/tone.mean(),.88-.14*gap*own[i],2.2)
def blades():
    """Four cards of what grows along a road, to stand upright: short grass, tall grass with
    ears, ferns and wild flowers. Roughness is where nothing grows, the first slope a flower."""
    M=1024;d=np.random.default_rng(5);out=[np.zeros((N,N)) for _ in range(3)]
    for k in range(4):
        tone,mask,bloom=[Image.new('L',(M,M)) for _ in range(3)];pens=[ImageDraw.Draw(v) for v in (tone,mask,bloom)]
        def put(shape,points,light,flower=0):
            for pen,v in zip(pens,(int(np.clip(light,0,1)*255),255,255*flower)):getattr(pen,shape)([(M/2+(x-M/2)*.86,y) for x,y in points],fill=v)
        def blade(x,h,lean,w,light,bend=2.,n=9):
            t=np.linspace(0,1,n+1);cx=x+lean*t**bend;cy=M*(1-h*t);wide=w*(1-t**1.6)+1
            for i in range(n):
                shade=light*(.34+.66*t[i]**.75)
                for a,b,c in((-1,0,1.08),(0,1,.84)):put('polygon',[(cx[i]+a*wide[i],cy[i]),(cx[i]+b*wide[i],cy[i]),(cx[i+1]+b*wide[i+1],cy[i+1]),(cx[i+1]+a*wide[i+1],cy[i+1])],shade*c)
            return cx,cy,t
        def spread(count,low,high,w,reach=150,edge=.09):
            # The back is dark, the front light, and what stands at the edge is short.
            for i in range(count):
                x=edge+(1-2*edge)*d.random();side=1-abs(2*x-1)**3*.55;blade(x*M,(low+(high-low)*d.random())*side,(d.random()-.5)*2*reach+(x-.5)*160,w*(.7+.6*d.random()),.5+.42*i/count+.12*d.random(),1.6+d.random())
        if k==0:spread(150,.35,.78,9)
        if k==1:
            spread(80,.4,.8,8)
            for i in range(17):
                x=.12+.76*d.random();cx,cy,_=blade(x*M,.72+.24*d.random(),(d.random()-.5)*240,4,.8,2.4)
                for j in range(26):
                    t=j/26*.24;a=int(9*(1-t))-1;b=min(a+1,9);f=9*(1-t)-a;px,py=cx[a]*(1-f)+cx[b]*f,cy[a]*(1-f)+cy[b]*f;w=9*np.sin(np.pi*min(1,.12+j/28));o=w*(1 if j%2 else -1)
                    put('ellipse',[(px+o*.6-6,py-9),(px+o*.6+6,py+9)],.8+.2*d.random())
        if k==2:
            spread(46,.25,.55,9)
            for i in range(15):
                side=(-1)**i;x=.5+.16*(d.random()-.5);h=.45+.42*d.random();lean=side*(90+330*d.random());light=.5+.4*i/15;t=np.linspace(0,1,34);cx=x*M+lean*t**1.5;cy=M*(1-h*(t*1.28-.36*t**3))
                for j in range(3,34):
                    size=115*np.sin(np.pi*min(1,.16+t[j]*.84))**.8*(1-.55*t[j]);dx,dy=cx[j]-cx[j-1],cy[j]-cy[j-1];l=np.hypot(dx,dy);dx,dy=dx/l,dy/l
                    for q in(-1,1):
                        ex,ey=cx[j]+(-dy*q*.85+dx*.5)*size,cy[j]+(dx*q*.85+dy*.5)*size;put('polygon',[(cx[j]-dx*8,cy[j]-dy*8),((cx[j]+ex)/2-dx*7,(cy[j]+ey)/2-dy*7),(ex,ey),((cx[j]+ex)/2+dx*7,(cy[j]+ey)/2+dy*7),(cx[j]+dx*8,cy[j]+dy*8)],light*(.62+.38*t[j])*(1.08 if q>0 else .88))
        if k==3:
            spread(105,.28,.62,8)
            for i in range(15):
                cx,cy,_=blade((.13+.74*d.random())*M,.48+.44*d.random(),(d.random()-.5)*160,4,.7,1.8);px,py=cx[-1],cy[-1];size=19+10*d.random();turn=d.random()*6;flat=.55+.4*d.random()
                for j in range(7):
                    a=turn+j*2*np.pi/7;ex,ey=px+np.cos(a)*size,py+np.sin(a)*size*flat;put('ellipse',[(ex-size*.52,ey-size*.44),(ex+size*.52,ey+size*.44)],.74+.24*(j%2),1)
                put('ellipse',[(px-size*.38,py-size*.3),(px+size*.38,py+size*.3)],.42,1)
        at=np.s_[k//2*N//2:(k//2+1)*N//2,k%2*N//2:(k%2+1)*N//2]
        full=np.asarray(mask,float)/255;light=np.asarray(tone,float)/255
        # What stands round a blade keeps its colour, so that no dark rim shows from afar.
        near=gaussian_filter(light*full,9)/np.maximum(gaussian_filter(full,9),1e-3);light=np.where(full>0,light,np.where(gaussian_filter(full,9)>1e-3,near,.5))
        for to,v in zip(out,(light,full,np.asarray(bloom,float)/255)):to[at]=np.asarray(Image.fromarray(v.astype(np.float32),'F').resize((N//2,N//2),Image.BOX))
    light,full,bloom=out;return bloom*2-1,np.zeros((N,N)),light*1.7,1-full,np.ones((N,N,3))
def sprays(kind):
    """Four sprays to grow trees from, each a disc that fills its square: the middle is where it
    sits on its branch. `sprig`: oval leaves, lobed ones, blossom and small round leaves.
    `bough`: spruce, pine, cypress and spruce under snow, their stems pointing up. Roughness is
    where nothing grows."""
    M=1024;R=M/2;d=np.random.default_rng(23 if kind=='sprig' else 29);out=[np.zeros((N,N)) for _ in range(4)];tint=np.ones((N,N,3))
    for k in range(4):
        sheets=[Image.new('L',(M,M),v) for v in (0,0,128,128)]+[Image.new('RGB',(M,M),(128,128,128))];pens=[ImageDraw.Draw(v) for v in sheets]
        rnd=lambda a=0,b=1:a+(b-a)*d.random()
        def put(shape,points,light,sx=0,sy=0,hue=(1,1,1),**more):
            fills=(int(np.clip(light,0,1)*255),255,int(128+127*np.clip(sx,-1,1)),int(128+127*np.clip(sy,-1,1)),tuple(int(np.clip(c,0,2)*127.5) for c in hue))
            for pen,v in zip(pens,fills):getattr(pen,shape)([(R+x*R,R-y*R) for x,y in points],fill=v,**more)
        def line(a,b,w,light,**o):put('line',[a,b],light,width=max(1,int(w*R)),**o)
        def leaf(x,y,a,l,w,light,lobes=0,hue=None):
            """A leaf from its stalk at x,y toward a, folded along its rib and tilted its own way."""
            c,s=np.cos(a),np.sin(a);tx,ty=rnd(-.55,.55),rnd(-.35,.65);hue=hue or (rnd(.86,1.2),rnd(.94,1.06),rnd(.7,1.05))
            t=np.linspace(0,1,15);half=np.sin(np.pi*t**.82)**.85*(1-.12*t)
            if lobes:
                # Five pointed fingers round the end of the stalk.
                f=[(0,.0),(.05,.34),(-.12,.78),(.2,.62),(.33,.98),(.46,.55),(.64,.62),(.7,.3),(1,0)];t=np.array([v[0] for v in f]);half=np.array([v[1] for v in f])
            bow=rnd(-.12,.12)*np.sin(np.pi*t);at=lambda i,q:(x+l*(t[i]*c)-(bow[i]*l+q*half[i]*w)*s,y+l*(t[i]*s)+(bow[i]*l+q*half[i]*w)*c)
            for q,e in((-1,.86),(1,1.1)):put('polygon',[at(i,0) for i in range(len(t))]+[at(i,q) for i in range(len(t)-1,-1,-1)],light*e,tx-q*s*.3,ty+q*c*.3,hue)
            line(at(0,0),at(len(t)-1,0),.006,light*1.3,sx=tx,sy=ty,hue=hue)
        if kind=='sprig' and k!=2:
            # Twigs from the middle outward, leaves on both sides: the lower layers in the dark.
            size,wide,gap,lobes=[(.2,.05,.095,0),(.215,.112,.135,1),0,(.118,.045,.06,0)][k]
            for deep in range(3):
                for i in range(9):
                    a=i*2*np.pi/9+deep*.23+rnd(-.2,.2);reach=rnd(.66,.97)-size*.55;bend=rnd(-.5,.5);n=int(reach/gap);x=y=0;light=[.25,.44,.7][deep]
                    pts=[(0,0)]
                    for j in range(1,n+1):
                        b=a+bend*j/n;x+=np.cos(b)*reach/n;y+=np.sin(b)*reach/n;pts.append((x,y))
                    for j in range(n):line(pts[j],pts[j+1],.012*(1.2-j/n),light*.6,hue=(1.2,.9,.8))
                    for j in range(1,n+1):
                        b=a+bend*j/n
                        if j<n*.25 and deep==2 and rnd()<.5:continue
                        for q in(-1,1):leaf(*pts[j],b+q*rnd(.55,1.15),size*rnd(.75,1.15),wide*rnd(.85,1.2),light*rnd(.8,1.22)*(.82+.24*j/n),lobes)
                    leaf(x,y,b+rnd(-.3,.3),size*1.05,wide,light*1.15,lobes)
        elif kind=='sprig':
            # Bunches of small flowers along twigs, air and dark wood between them.
            def flower(x,y,s,light):
                turn=rnd(0,6);flat=rnd(.6,1);lean=rnd(0,3.14);tx,ty=rnd(-.4,.4),rnd(-.2,.5);hue=(rnd(.96,1.06),rnd(.92,1.05),rnd(.96,1.06))
                for j in range(5):
                    b=turn+j*1.2566;px,py=np.cos(b),np.sin(b)*flat;cx,cy=px*np.cos(lean)-py*np.sin(lean),px*np.sin(lean)+py*np.cos(lean);ox,oy=-cy,cx
                    put('polygon',[(x+s*(cx*u*1.05+ox*v*.52),y+s*(cy*u*1.05+oy*v*.52)) for u,v in((.1,0),(.42,-.72),(.78,-.95),(1,-.5),(.93,0),(1,.5),(.78,.95),(.42,.72))],light*(.92+.12*(j%2)),tx+cx*.4,ty+cy*.4,hue)
                put('ellipse',[(x-s*.24,y+s*.24),(x+s*.24,y-s*.24)],light*.5,tx,ty,(1.35,.62,.7))
            for deep in range(3):
                for i in range(9):
                    a=i*2*np.pi/9+deep*.23+rnd(-.2,.2);reach=rnd(.62,.9);bend=rnd(-.7,.7);n=int(reach/.105);x=y=0;light=[.36,.58,.84][deep];pts=[(0,0)]
                    for j in range(1,n+1):
                        b=a+bend*j/n;x+=np.cos(b)*reach/n;y+=np.sin(b)*reach/n;pts.append((x,y))
                    for j in range(n):line(pts[j],pts[j+1],.016*(1.25-.8*j/n),.16,hue=(1.05,.85,.8))
                    for x,y in pts[1:]:
                        if rnd()<.12:continue
                        for j in range(int(rnd(5,9))):u=rnd(0,6.283);o=rnd(.01,.095);flower(x+o*np.cos(u),y+o*np.sin(u),rnd(.038,.056),light*rnd(.8,1.14)*(1+.12*np.sin(u)))
        elif k in(0,3):
            # A bough that tapers to its tip, twigs lined with needles.
            def needles(a,b,light,n,l,spread=.75):
                dx,dy=b[0]-a[0],b[1]-a[1];w=np.arctan2(dy,dx)
                for j in range(n):
                    t=(j+rnd())/n
                    for q in(-1,1):
                        e=w+q*rnd(spread*.55,spread*1.25);m=l*rnd(.7,1.15)*(1-.35*t);p=(a[0]+dx*t,a[1]+dy*t);line(p,(p[0]+m*np.cos(e),p[1]+m*np.sin(e)),.0085,light*(.66+.62*t)*rnd(.75,1.25),sx=rnd(-.5,.5),sy=rnd(-.3,.6),hue=(rnd(.85,1.15),1,rnd(.8,1.1)))
                line(a,b,.012,light*.7,hue=(1.3,.9,.7))
            reach=lambda t:.84*(1-t)**.8*(.5+.5*min(1,t*5))+.05
            for deep in range(3):
                light=np.array([.09,.25,.7])[deep]*(.72 if k==3 else 1);stem=lambda t:(.07*np.sin(t*3+deep),-.97+1.86*t)
                for i in range(9):
                    t=.02+.95*(i+deep*.4+rnd(0,.4))/9.6;a=stem(t);l=reach(t)*rnd(.74,1.12)*(1.08 if deep==0 else 1)
                    for q in(-1,1):
                        w=np.pi/2-q*rnd(.8,1.02)*(1-.3*t);b=(a[0]+l*np.cos(w),a[1]+l*np.sin(w));needles(a,b,light*rnd(.85,1.15),int(l*105)+4,.07)
                        for u in(.3,.55,.78):
                            if l>.28 and rnd()<.8:c=(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u);v=w+q*rnd(-.8,-.45)*(1 if u>.5 or rnd()<.5 else -1);g=l*(1.02-u)*rnd(.4,.62);needles(c,(c[0]+g*np.cos(v),c[1]+g*np.sin(v)),light*rnd(.9,1.25),int(g*105)+3,.062)
                needles(stem(.02),stem(1),light,85,.075)
            if k==3:
                for i in range(15):
                    t=.06+.9*i/15;a=stem(t);l=.94*reach(t)
                    for q in(-1,1):
                        w=np.pi/2-q*rnd(.74,.98)*(1-.3*t)
                        for j in range(int(l*30)):
                            u=(j+rnd())/(l*30);s=rnd(.022,.05)*(1.15-.5*u);x,y=a[0]+l*u*np.cos(w)+rnd(-.012,.012),a[1]+l*u*np.sin(w)+rnd(-.012,.012)
                            if rnd()<.86:put('ellipse',[(x-s,y+s*.8),(x+s,y-s*.8)],rnd(.86,1),rnd(-.25,.25),rnd(-.1,.5))
                for j in range(46):
                    a=stem(j/46);s=rnd(.026,.05);put('ellipse',[(a[0]-s,a[1]+s),(a[0]+s,a[1]-s)],rnd(.88,1),rnd(-.2,.2),rnd(-.1,.4))
        elif k==1:
            # Pine: long needles in bunches round the ends of a few twigs.
            for deep in range(3):
                light=[.2,.42,.7][deep]
                for i in range(9 if deep else 7):
                    a=i*2.4+deep;r=[.5,.56,.46][deep]*np.sqrt((i+.4)/8);x,y=r*np.cos(a),r*np.sin(a);line((0,-.3),(x,y),.02,light*.5,hue=(1.3,.9,.7))
                    for j in range(120):
                        b=rnd(0,6.283);l=rnd(.24,.42);m=rnd(.0,.05);p=(x+m*np.cos(b),y+m*np.sin(b));q=(x+l*np.cos(b),y+l*np.sin(b)-.05);line(p,q,.0085,light*rnd(.62,1.4)*(.75+.35*np.sin(b)),sx=np.cos(b)*.5,sy=np.sin(b)*.5+.15,hue=(rnd(.85,1.2),1,rnd(.75,1.05)))
        else:
            # Cypress: flat scaly fronds that branch and branch again, all reaching up.
            def frond(x,y,a,l,w,light,order):
                n=max(3,int(l/.075));px,py=x,y
                for j in range(n):
                    a+=rnd(-.07,.07);qx,qy=px+l/n*np.cos(a),py+l/n*np.sin(a);t=j/n;line((px,py),(qx,qy),w*(1-.55*t),light*(.72+.5*t)*rnd(.85,1.15),sx=rnd(-.4,.4),sy=rnd(-.2,.6),hue=(rnd(.85,1.2),1,rnd(.75,1.05)))
                    if order:
                        for q in(-1,1):
                            if rnd()<.8:frond(px,py,a+q*rnd(.4,.7),l*(.36-.16*t)*rnd(.6,1.2),w*.74,light*rnd(.85,1.15),order-1)
                    px,py=qx,qy
            for deep in range(3):
                for i in range(4):
                    x=(i-1.5)*.24+rnd(-.05,.05);frond(x*.5,-.93+abs(x)*.3,np.pi/2-x*1.25+rnd(-.1,.1),(1.72-abs(x)*1.1)*rnd(.8,1),.026,[.2,.42,.7][deep],2)
        at=np.s_[k//2*N//2:(k//2+1)*N//2,k%2*N//2:(k%2+1)*N//2]
        tone,full,sx,sy=[np.asarray(v,float)/255 for v in sheets[:4]];hue=np.asarray(sheets[4],float)/127.5
        # Nothing touches the rim of the disc, and what stands round a leaf keeps its colour, so
        # that no dark edge shows from afar.
        yy,xx=np.mgrid[0:M,0:M]/R-1;full=full*(np.hypot(xx,yy)<.985)
        body=gaussian_filter(full,7);spread=lambda v,rest:np.where(full>0,v,np.where(body>1e-3,gaussian_filter(v*full,7)/np.maximum(body,1e-3),rest))
        small=lambda v:np.asarray(Image.fromarray(v.astype(np.float32),'F').resize((N//2,N//2),Image.BOX))
        for to,v in zip(out,(spread(sx,.5),1-spread(sy,.5),spread(tone,.4),full)):to[at]=small(v)
        for c in range(3):tint[(*at,c)]=small(spread(hue[...,c],1))
    sx,sy,tone,full=out;return sx*2-1,sy*2-1,tone*1.7,1-full,tint
P,A=photos/'polyhaven',photos/'ambientcg'
have=lambda name,d='diff',**k:scan(scans/f'{name}_2k_jpg/{name}_{d}_2k.jpg',scans/f'{name}_2k_jpg/{name}_nor_2k.jpg',scans/f'{name}_2k_jpg/{name}_rough_2k.jpg',**k)
y,x=np.mgrid[0:N,0:N]/N
def roof():
    row=y*10;tile=x*14+(row.astype(int)%2)*.5;v=row%1;shade=np.random.default_rng(3).random((10,14))[row.astype(int),tile.astype(int)%14];round_=np.sin(np.pi*(tile%1));n=noise(24,24,5)
    return painted(round_*.7*(1-.35*v)+.2*v+.05*n,(.6+.38*round_)*(.74+.36*shade+.16*n)*np.where(v<.1,.55,1),.74+.2*n,6.6)
def veins():
    n=noise(8,8,9,5);warp=noise(3,3,3);q=np.random.default_rng(4).random((25,2))
    px=(x+.05*warp)%1;py=(y+.04*noise(5,5,13))%1;d=[]
    for i,(a,b) in enumerate(q):
        cx,cy=(i%5+a)/5,(i//5+b)/5;d.append(np.hypot((px-cx+.5)%1-.5,(py-cy+.5)%1-.5)*5)
    d=np.sort(d,0);crack=np.clip((d[1]-d[0])*9+1.2*n-.35,0,1);bed=np.abs(2*((y*4+warp*2.6)%1)-1)
    return painted((.55*n+.3*bed+.25*d[0])*(.6+.4*crack),(.44+.78*n+.22*bed)*(.69+.31*crack),.78+.2*n,7.5)
def luck(i,j,k):
    """The dice of materials.js, for what was drawn there before."""
    whole=lambda v:np.asarray(v).astype(np.int64).astype(np.uint64);full=np.uint64(0xffffffff)
    h=whole(i)*np.uint64(374761393)+whole(j)*np.uint64(668265263)+np.uint64(k*69069)&full;h=(h^h>>np.uint64(13))*np.uint64(1274126177)&full
    return (h^h>>np.uint64(16)).astype(float)/2**32
def cloud(a,b,k,n=4,x=None,y=None):
    x,y=X0 if x is None else x,Y0 if y is None else y;total=0;amp=.5
    for o in range(n):
        ga,gb=a<<o,b<<o;i,j=np.floor(x*ga),np.floor(y*gb);u,v=x*ga-i,y*gb-j;f,g=u*u*(3-2*u),v*v*(3-2*v);q=k+o
        total=total+amp*((luck(i,j,q)*(1-f)+luck((i+1)%ga,j,q)*f)*(1-g)+(luck(i,(j+1)%gb,q)*(1-f)+luck((i+1)%ga,(j+1)%gb,q)*f)*g);amp/=2
    return total/(1-.5**n)
Y0,X0=np.mgrid[0:N,0:N]/N
def ledge():
    """Beds of drawn stone, each broken into blocks that stand out more or less, with the joints
    between them worn wide here and closed there."""
    n=cloud(7,7,9,5);v=(y+.2*(cloud(2,3,3)-.5)+.03*(n-.5)+1)%1;edges=np.array([0,.07,.2,.27,.44,.52,.6,.78,.86,1.001]);i=np.searchsorted(edges,v,'right')-1;low,high=edges[i],edges[i+1]
    many=2+np.floor(3*luck(i,1+0*i,15));u=((x+.22*(cloud(3,4,13)-.5)+.06*(n-.5)+luck(i,2+0*i,15)+1)%1)*many;j=np.floor(u);own=luck(i,j,17)
    joint=np.minimum(u-j,j+1-u)/many;bed=np.minimum(v-low,high-v);worn=.004+.022*step(.35,.75,cloud(6,6,19,3))
    gap=np.clip(np.minimum(bed,joint*1.3+.03*(luck(i,j,23)>.55)*step(.45,.6,cloud(5,5,27,2)))/worn,0,1);gap=gap*gap*(3-2*gap);brow=(v-low)/(high-low)
    return painted((.42*own+.3*n+.2*brow)*(.35+.65*gap),(.5+.3*own+.5*n+.1*brow)*(.5+.5*gap),.78+.2*n,7.5)
def clump():
    """Drawn leaves, seen as clumps with the dark between them."""
    n=cloud(6,6,43);full=step(.3,.75,.6*cloud(44,52,47,1)+.4*cloud(80,72,49,1,Y0,X0));return painted(full*.6+n*.6,.32+.65*full+.69*n,.78+0*n,5.7)
layers={
 'plain':scan(P/'beige_wall_001_diff_1k.jpg',bump=1.2,contrast=1.6,roughness=.66,colour=.5),
 'rock':have('rock_05',deep=scans/'rock_05_2k_jpg/rock_05_ao_2k.jpg',bump=1.7,contrast=1.15,colour=.7),
 'grass':scan(P/'forrest_ground_01_diff_1k.jpg',bump=1.6,contrast=1.15,roughness=.92,colour=.8),
 'leaf':leaves(900,.058,.024,0,1),
 'wood':have('brown_planks_04',bump=1.2,contrast=1.1,colour=.7),
 'stain':painted(noise(24,24,61)*.4,.76+.18*noise(24,24,61)+.3*noise(5,3,65,3),.84+.1*noise(24,24,61),1.8),
 'plaster':scan(A/'PaintedPlaster017_1K-JPG_Color.jpg',bump=2.4,contrast=1.5,roughness=.86,colour=.6),
 'roof':roof(),
 'snow':scan(scans/'Snow003_2K-JPG/Snow003_2K_Color.jpg',scans/'Snow003_2K-JPG/Snow003_2K_Normal.jpg',bump=1.4,roughness=.62,colour=.8),
 'sand':scan(P/'sand_01_diff_1k.jpg',bump=1.3,contrast=.7,roughness=.92,colour=.7),
 'asphalt':grit(),
 'veins':veins(),
 'bark':have('bark_brown_02',deep=scans/'bark_brown_02_2k_jpg/bark_brown_02_ao_2k.jpg',bump=1.8,even=.6,contrast=1.1,colour=.7),
 'needle':leaves(3400,.05,.0042,2.1,0),
 'moss':have('mossy_rock',deep=scans/'mossy_rock_2k_jpg/mossy_rock_ao_2k.jpg',bump=1.8),
 'sandstone':have('sandstone_cracks',deep=scans/'sandstone_cracks_2k_jpg/sandstone_cracks_AO_2k.jpg',bump=1.9,contrast=1.3),
 'brick':scan(P/'brick_4_diff_1k.jpg',bump=1.6,roughness=.88,colour=.8),
 'ashlar':scan(P/'stone_brick_wall_001_diff_1k.jpg',bump=1.6,contrast=.8,roughness=.88,colour=.6),
 'litter':have('forrest_ground_03',deep=scans/'forrest_ground_03_2k_jpg/forrest_ground_03_AO_2k.jpg',bump=1.6,contrast=1.2),
 'heath':have('aerial_grass_rock',bump=1.6,even=.4),
 'steel':scan(P/'concrete_floor_worn_001_diff_1k.jpg',bump=.7,contrast=1.2,roughness=.42,colour=.3),
 'sward':blades(),
 'concrete':scan(A/'Concrete034_1K-JPG_Color.jpg',bump=2.2,contrast=1.5,even=.6,roughness=.82,colour=.4),
 'gravel':scan(P/'grass_path_3_diff_1k.jpg',bump=1.5,contrast=1.05,even=.95,roughness=.9,colour=.5),
 'sprig':sprays('sprig'),
 'bough':sprays('bough'),
 'ledge':ledge(),
 'clump':clump()}
def data(pixels,quality,mode):
    f=io.BytesIO();Image.fromarray((np.clip(pixels,0,1)*255+.5).astype(np.uint8),mode).convert('RGB').save(f,'WEBP',quality=quality,method=6);return 'data:image/webp;base64,'+b64encode(f.getvalue()).decode()
out=["// The textures of materials.js, made by tools/surfaces.py. Don't edit by hand. Scans by Poly Haven\n// and ambientCG (CC0): a grey picture of four squares (slope, slope, tone, roughness) and one of colour.\nconst surfacePictures={\n"]
sheet=[]
for name,(sx,sy,tone,rough,hue) in layers.items():
    if name not in('leaf','needle','sward','sprig','bough'):sx,sy=sx-sx.mean(),sy-sy.mean()
    grey=np.block([[sx*.5+.5,sy*.5+.5],[tone/2,rough]]);small=np.clip(hue,0,2)/2;small=np.asarray(Image.fromarray((small*255).astype(np.uint8)).resize((128,128),Image.LANCZOS))/255
    a,b=data(grey,{'leaf':90,'needle':72,'sward':88,'sprig':86,'bough':80}.get(name,74),'L'),data(small,80,'RGB');out.append(f"{name}:['{a}','{b}'],\n");print(name,len(a)//1000,len(b)//1000,'kB tone',round(tone.mean(),2),tone.min().round(2),tone.max().round(2));sheet.append(grey)
out.append('};\n');Path(__file__).resolve().parent.parent.joinpath('surfaces.js').write_text(''.join(out))
if len(sys.argv)>2:Image.fromarray((np.clip(np.block([[s[::2,::2] for s in (sheet+[sheet[0]]*2)[i:i+7]] for i in range(0,28,7)]),0,1)*255).astype(np.uint8)).save(sys.argv[2])
