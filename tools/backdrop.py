"""Makes backdrop.js, the clouds and mountains of sky.js: python3 tools/backdrop.py [clouds|day|dusk|peaks|billows]

Needs numpy, scipy, numba and Pillow with WebP, and three minutes; with a word behind it (or
`crags`) only that part is made again. Nothing here is a photo. The clouds are heaps of vapour that light
really travels through, seen from the road all round; the mountains are land that rivers have
cut into. Each picture is grey, four bands on top of each other:
  day, dusk  light from the sun (its root), light from the sky, how much it covers, thin ice clouds
  peaks      slope to the right and toward you, how light the ground is, how much it covers
  crags      a piece of mountainside that repeats: slope east and south, how open it is, where water runs
  billows    the top of a sea of clouds that repeats: slope east and south, how open it is, how high
What it covers fades with the distance, so the sky itself is the haze in front of it."""
import io,re,sys
from base64 import b64encode
from pathlib import Path
import numpy as np
from numba import njit,prange
from PIL import Image
from scipy.ndimage import gaussian_filter
f4=np.float32

# ---- Clouds
N=128
points=lambda cells,seed:np.random.default_rng(seed).random((cells,cells,cells,3))
@njit(parallel=True)
def bubbles(pts,n):
    """1 at the nearest of one random point a cell, 0 far from all. It repeats, as all noise here."""
    cells=pts.shape[0];out=np.zeros((n,n,n),np.float32)
    for k in prange(n):
        for j in range(n):
            for i in range(n):
                x=i*cells/n;y=j*cells/n;z=k*cells/n;a=int(x);b=int(y);c=int(z);best=9.
                for m in range(27):
                    da=m%3-1;db=m//3%3-1;dc=m//9-1;q=(c+dc)%cells;r=(b+db)%cells;s=(a+da)%cells
                    u=a+da+pts[q,r,s,0]-x;v=b+db+pts[q,r,s,1]-y;w=c+dc+pts[q,r,s,2]-z;best=min(best,u*u+v*v+w*w)
                out[k,j,i]=1.-min(1.,np.sqrt(best))
    return out
@njit
def bell(t):
    t=abs(t);return 1-t*t*t*(t*(t*6-15)+10)
@njit(parallel=True)
def waves(g,n):
    cells=g.shape[0];out=np.zeros((n,n,n),np.float32)
    for k in prange(n):
        for j in range(n):
            for i in range(n):
                x=i*cells/n;y=j*cells/n;z=k*cells/n;a=int(x);b=int(y);c=int(z);t=0.
                for m in range(8):
                    da=m&1;db=m>>1&1;dc=m>>2;q=(c+dc)%cells;r=(b+db)%cells;s=(a+da)%cells;u=x-a-da;v=y-b-db;w=z-c-dc
                    t+=((g[q,r,s,0]*2-1)*u+(g[q,r,s,1]*2-1)*v+(g[q,r,s,2]*2-1)*w)*bell(u)*bell(v)*bell(w)
                out[k,j,i]=t
    return out
def volumes():
    """The shape of a cloud, waves puffed up by bubbles, and the finer bubbles that eat into its edge."""
    even=lambda a:(a-a.min())/(a.max()-a.min());w=[bubbles(points(c,s),N) for c,s in((4,1),(8,2),(16,3),(32,4))]
    p=np.clip(.5+.75*sum(waves(points(c,9+c),N)*a for c,a in((4,1),(8,.5),(16,.25),(32,.12))),0,1)
    base=even(w[0]*.55+w[1]*.3+w[2]*.15);low=(1-base)*.62
    return even(np.clip((p-low)/(1-low+1e-6),0,1)*.55+base*.45).astype(f4),even(.625*w[1]+.25*w[2]+.125*w[3]).astype(f4)
@njit
def tap(v,x,y,z):
    n=v.shape[0];x=(x-np.floor(x))*n;y=(y-np.floor(y))*n;z=(z-np.floor(z))*n;i=int(x);j=int(y);k=int(z);u=x-i;q=y-j;w=z-k;i=i%n;j=j%n;k=k%n;a=(i+1)%n;b=(j+1)%n;c=(k+1)%n
    return ((v[k,j,i]*(1-u)+v[k,j,a]*u)*(1-q)+(v[k,b,i]*(1-u)+v[k,b,a]*u)*q)*(1-w)+((v[c,j,i]*(1-u)+v[c,j,a]*u)*(1-q)+(v[c,b,i]*(1-u)+v[c,b,a]*u)*q)*w
@njit
def ease(a,b,x):
    t=min(1.,max(0.,(x-a)/(b-a)));return t*t*(3-2*t)
LOW,TOP=1.3,6.4
@njit
def thick(S,F,x,y,z,cover,fine,at):
    """How dense the cloud is at x, z km away and y km up."""
    h=(y-LOW)/(TOP-LOW)
    if h<=0 or h>=1:return 0.
    # Where it is cloudy: groups some 20 km across, of heaps of a few km. The more, the taller.
    c=ease(.34,.80,tap(S,x/37.+at[0],.31,z/37.+at[1])*.6+tap(S,x/14.+at[1],.77,z/14.+at[0])*.4+cover-.5)*ease(3.5,10.,np.sqrt(x*x+z*z))
    if c<=.01:return 0.
    top=.10+.90*c**2.2;s=tap(S,x/7.1,y/7.1,z/7.1);lim=1.-c*.86;d=(s*ease(0.,.03,h)*(1.-ease(top*.35,top,h))-lim)/(1.-lim)
    if d<=0:return 0.
    if fine:
        e=tap(F,x/1.9+.2*s,y/1.9,z/1.9);e=e*.64+.26*tap(F,x/.63,y/.63+.1*e,z/.63)+.1*(tap(F,x/.19,y/.19,z/.19) if fine>1 else .5);k=.34*(1.-.55*min(1.,d*2.2))*(1.-e if h>.06 else e)
        d=(d-k)/(1.-k)
        if d<=0:return 0.
    return min(1.,d*2.4)*c
@njit
def bent(c,g):return (1-g*g)/max(1e-4,(1+g*g-2*g*c))**1.5
@njit(parallel=True)
def march(S,F,wide,rows,sun,cover,dark,at,clear):
    """Along every ray through the clouds, and from there toward the sun."""
    tall=rows.size;out=np.zeros((tall,wide,4),np.float32);R=6371.
    for r in prange(tall):
        e=rows[r];dy=np.sin(e);ce=np.cos(e);b=R*dy;t0=-b+np.sqrt(b*b+2*R*LOW+LOW*LOW);t1=min(t0+70.,-b+np.sqrt(b*b+2*R*TOP+TOP*TOP))
        if t0>150:continue
        for q in range(wide):
            a=(q+.5)/wide*2*np.pi-np.pi;dx=ce*np.sin(a);dz=-ce*np.cos(a);cs=dx*sun[0]+dy*sun[1]+dz*sun[2];here=cover-clear*np.exp(-(1.-cs)/.012)
            T=1.;L=A=D=0.;step=max(.05,t0*.0042);t=t0+step*((52.9829189*((q*.06711056+r*.00583715)%1.))%1.);empty=0;till=0.
            while t<t1 and T>.012:
                x=dx*t;z=dz*t;y=np.sqrt((R+dy*t)**2+(ce*t)**2)-R;fine=empty<4 or t<till;d=thick(S,F,x,y,z,here,(2 if t<16 else 1) if fine else 0,at)
                if d<=0:
                    empty+=1;t+=step*(1. if fine else 2.6);continue
                if not fine:till=t+step;t-=step*2.;empty=0;continue
                empty=0;tau=0.;l=.09;pos=0.
                for i in range(7):
                    m=pos+l*.5;tau+=thick(S,F,x+sun[0]*m,y+sun[1]*m,z+sun[2]*m,here,2 if i<2 else 1 if i<4 else 0,at)*l;pos+=l;l*=1.75
                tau*=dark;up=thick(S,F,x,y+.35,z,here,0,at)*.6+thick(S,F,x,y+1.,z,here,0,at)*.9
                # Light that is scattered again and again gets through further, and from all sides.
                s=0.;k=1.;g=.78;w=1.
                for o in range(4):s+=w*(.72*bent(cs,g)+.28*bent(cs,-.25*k))*np.exp(-tau*k);k*=.33;g*=.55;w*=.62
                sky=(.42+.58*ease(0.,.5,(y-LOW)/(TOP-LOW)))*np.exp(-.075*up*dark)+.12;a1=1.-np.exp(-d*dark*step);L+=T*a1*s;A+=T*a1*sky;D+=T*a1*t;T*=1.-a1;t+=step
            al=1.-T
            if al>.002:out[r,q,0]=L;out[r,q,1]=A;out[r,q,2]=al;out[r,q,3]=D/al
    return out
@njit(parallel=True)
def ice(S,wide,rows,at,much):
    """Thin streaks of ice, 9 km up, combed by the wind."""
    tall=rows.size;out=np.zeros((tall,wide),np.float32)
    for r in prange(tall):
        e=rows[r];l=min(150.,9./max(.02,np.sin(e)))
        for q in range(wide):
            a=(q+.5)/wide*2*np.pi-np.pi;x=l*np.sin(a)*np.cos(e);z=-l*np.cos(a)*np.cos(e);u=x*.86+z*.5;v=z*.86-x*.5;w=tap(S,u/90.+at[1],.2,v/90.+at[0])-.5;v+=9.*w;n=0.;k=1.;m=0.
            for o in range(5):f=2.**o;n+=k*tap(S,u/130.*f+.3*o,.13*o,v/21.*f);m+=k;k*=.55
            out[r,q]=ease(.46,.80,n/m+.35*w+much)*ease(.03,.2,e)
    return out
def clouds(name,wide,tall):
    """Where the sun stands (azimuth, elevation), how cloudy it is and how dark inside, how clear
    round the sun, and which clouds."""
    az,el,cover,dark,clear,seed=dict(day=(2.2,.95,.57,9.,0.,205),dusk=(.37,.16,.54,8.,.2,17))[name]
    S,F=volumes();at=np.random.default_rng(seed).random(2);rows=np.radians(76)*(1-(np.arange(tall)+.5)/tall)**1.35 # as in sky.js
    o=march(S,F,wide,rows,np.array([np.sin(az)*np.cos(el),np.sin(el),-np.cos(az)*np.cos(el)]),cover,dark,at,clear);near=np.exp(-o[...,3]/70)
    return np.sqrt(np.minimum(1,o[...,0]*near/4)),np.minimum(1,o[...,1]*near),o[...,2]*near,ice(S,wide,rows,at,.05*(name=='dusk'))

# ---- Mountains
@njit
def noised(g,x,y):
    """Noise and its slope."""
    n=g.shape[0];i=int(np.floor(x));j=int(np.floor(y));u=x-i;v=y-j;a=g[j%n,i%n];b=g[j%n,(i+1)%n];c=g[(j+1)%n,i%n];k=a-b-c+g[(j+1)%n,(i+1)%n]
    f=u*u*u*(u*(u*6-15)+10);h=v*v*v*(v*(v*6-15)+10);return a+(b-a)*f+(c-a)*h+k*f*h,((b-a)+k*h)*30*u*u*(u*(u-2)+1),((c-a)+k*f)*30*v*v*(v*(v-2)+1)
@njit
def ridges(g,x,y,layers):
    """Sharp on top; every finer layer is weaker where it is steep already."""
    s=0.;amp=.5;dx=dy=0.;f=1.
    for o in range(layers):
        n,a,b=noised(g,x*f+o*17.3,y*f+o*9.1);n=n*2-1;r=1-abs(n);k=-2. if n>0 else 2.;dx+=a*k*r*amp*f*.55;dy+=b*k*r*amp*f*.55
        s+=amp*r*r/(1.+.55*(dx*dx+dy*dy));amp*=.47;f*=2.03;x,y=x*.8-y*.6,x*.6+y*.8;dx,dy=dx*.8-dy*.6,dx*.6+dy*.8
    return s
@njit(parallel=True)
def raised(g,n,km,layers):
    """Hills round a plain and high mountains behind them. A wide valley opens where the sun sets
    (azimuth .37), and they get lower to the right."""
    out=np.zeros((n,n),np.float64)
    for j in prange(n):
        for i in range(n):
            x=(i/n-.5)*km;y=(j/n-.5)*km;d=np.sqrt(x*x+y*y);big,_,_=noised(g,x/13.+5.3,y/13.+2.1);more,_,_=noised(g,x/5.5+1.3,y/5.5+8.1);a=np.arctan2(x,-y)+.22*(more-.5)
            low=(.07+.93*ease(.06,.42,abs(a-.37)))*(1.-.3*ease(1.1,1.9,a)*(1.-ease(2.6,3.1,a)))
            out[j,i]=(.15+4.1*ridges(g,x/6.2+3.7,y/6.2+1.9,layers)*(.35+.75*big*big+.3*more))*(.26*ease(4.5,9.,d)+.74*ease(10.,19.,d))*low
    return out
@njit
def rivers(h,order,cell,k,m,steep):
    """One age: every spot drains to its lowest neighbour, which cuts down with the water that
    comes through it (the scheme of Braun and Willett), and no slope stays steeper than rock holds."""
    n=h.shape[0];flat=h.ravel();to=np.arange(n*n);far=np.ones(n*n);area=np.ones(n*n)
    for q in range(n*n):
        j=q//n;i=q%n;best=0.
        for c in range(9):
            a=c%3-1;b=c//3-1
            if a==0 and b==0:continue
            p=((j+b)%n)*n+(i+a)%n;l=1.4142 if a!=0 and b!=0 else 1.;s=(flat[q]-flat[p])/l
            if s>best:best=s;to[q]=p;far[q]=l
    for z in range(n*n-1,-1,-1):
        q=order[z]
        if to[q]!=q:area[to[q]]+=area[q]
    for z in range(n*n):
        q=order[z];r=to[q]
        if r==q:flat[q]+=cell*.05;continue
        f=k*(area[q]*cell*cell)**m/(far[q]*cell);flat[q]=min((flat[q]+f*flat[r])/(1.+f),flat[r]+steep*far[q]*cell)
    return area
@njit(parallel=True)
def slide(h,cell,steps,steep):
    """Loose rock slides down where it is too steep."""
    n=h.shape[0]
    for s in range(steps):
        new=h.copy()
        for j in prange(n):
            for i in range(n):
                m=0.
                for c in range(9):
                    a=c%3-1;b=c//3-1
                    if a==0 and b==0:continue
                    l=(1.4142 if a!=0 and b!=0 else 1.)*cell*steep;d=h[(j+b)%n,(i+a)%n]-h[j,i]
                    if d>l:m+=d-l
                    elif d<-l:m+=d+l
                new[j,i]+=m*.09
        h=new
    return h
def crags(n=512,size=1.6):
    """Mountainside for terrain.js, `size` km of it, that repeats: its height round the mean, in
    256 by 256 bytes of a metre, and as a picture its slopes, how open to the sky each spot is and how
    much water runs there."""
    rng=np.random.default_rng(11);h=np.zeros((n,n));y,x=np.mgrid[0:n,0:n]/n;amp=weight=1
    for o in range(6):
        c=4<<o;w=rng.random((c,c))*2*np.pi;gx,gy=np.cos(w),np.sin(w);u,v=x*c,y*c;i,j=u.astype(int),v.astype(int);u=u-i;v=v-j;f=u*u*u*(u*(u*6-15)+10);t=v*v*v*(v*(v*6-15)+10)
        side=lambda a,b:gx[(j+b)%c,(i+a)%c]*(u-a)+gy[(j+b)%c,(i+a)%c]*(v-b);q=(side(0,0)*(1-f)+side(1,0)*f)*(1-t)+(side(0,1)*(1-f)+side(1,1)*f)*t
        r=np.clip(1-np.abs(q)*1.75,0,1)**2*weight;h+=r*amp;weight=np.clip(r*1.9,0,1);amp*=.5
    h=(h-h.min())/(h.max()-h.min())*.34+rng.random((n,n))*.002
    for age in range(7):area=rivers(h,np.argsort(h.ravel(),kind='stable'),size/n,.10,.45,2.2)
    m=size/n*1000;h=slide(h,size/n,25,1.05)*1000;blur=lambda a,s:gaussian_filter(a,s/m,mode='wrap')
    e=h-blur(h,95);g=h-blur(h,55);gx=(np.roll(g,-1,1)-np.roll(g,1,1))/(2*m);gy=(np.roll(g,-1,0)-np.roll(g,1,0))/(2*m);l=np.sqrt(1+gx*gx+gy*gy)
    print('relief',e.min().round(),e.max().round(),e.std().round(1))
    low=np.clip(np.round(blur(e,7)[::2,::2]+128),0,255).astype(np.uint8);water=np.log(blur(area.reshape(n,n),2)+1);water=(water-water.min())/(water.max()-water.min())
    return (gx/l*.5*-1+.5,gy/l*.5*-1+.5,np.clip(.5+sum((h-blur(h,s))*k for s,k in((8,.03),(25,.014),(70,.005))),0,1),water),b64encode(low.tobytes()).decode()
@njit(parallel=True)
def heads(g,X,Y,cells,wide):
    """Round heads packed together: how high they stand at each spot, a dome on a random point in every cell. It repeats."""
    n=X.shape[0];out=np.zeros((n,n))
    for j in prange(n):
        for i in range(n):
            x=X[j,i]*cells;y=Y[j,i]*cells;a=int(np.floor(x));b=int(np.floor(y));s=0.
            for m in range(25):
                p=a+m%5-2;q=b+m//5-2;c=g[q%cells,p%cells];r=.55+.45*c[2];d=((x-p-c[0])**2+(y-q-c[1])**2)/(r*r*wide*wide)
                if d<1:s+=((1-d)**.5*r)**6
            out[j,i]=s**(1/6.)
    return out
def billows(n=768,size=1.2):
    """The top of a sea of clouds, `size` km of it, that repeats: its slopes, how open to the sky each
    spot is and how high it stands. Heads on heads, each smaller than the last, some heaped up and some flat."""
    rng=np.random.default_rng(5);y,x=np.mgrid[0:n,0:n]/n;m=size*1000/n
    def soft(c):
        g=rng.random((c,c));u=x*c;v=y*c;i=u.astype(int);j=v.astype(int);u=u-i;v=v-j;u=u*u*(3-2*u);v=v*v*(3-2*v);t=lambda a,b:g[(j+b)%c,(i+a)%c];return (t(0,0)*(1-u)+t(1,0)*u)*(1-v)+(t(0,1)*(1-u)+t(1,1)*u)*v
    X,Y=[q+.09*(sum(soft(c)*a for c,a in((4,.5),(9,.3),(19,.15)))-.47) for q in(x,y)];much=np.clip((soft(3)*.6+soft(7)*.4-.28)/.42,0,1);much=much*much*(3-2*much)
    h=26*much+8*soft(5);last=1
    for c,a in((7,34),(15,17),(33,8.),(71,3.2),(150,1.1)):d=heads(rng.random((c,c,3)),X,Y,c,.95);h=h+a*d*(.35+.65*much)*np.clip(.35+.9*last,0,1.1);last=d
    blur=lambda s:gaussian_filter(h,s/m,mode='wrap');h=blur(1.6);gx=(np.roll(h,-1,1)-np.roll(h,1,1))/(2*m);gy=(np.roll(h,-1,0)-np.roll(h,1,0))/(2*m);l=np.sqrt(1+gx*gx+gy*gy);low,top=np.percentile(h,(.2,99.8))
    print('relief',low.round(),top.round());return .5-gx/l*.5,.5-gy/l*.5,np.clip(.55+sum((h-blur(s))*k for s,k in((3,.10),(9,.045),(28,.018))),0,1),np.clip((h-low)/(top-low),0,1)
@njit
def bilinear(h,x,y):
    n=h.shape[0];x=min(n-1.001,max(0.,x));y=min(n-1.001,max(0.,y));i=int(x);j=int(y);u=x-i;v=y-j
    return (h[j,i]*(1-u)+h[j,i+1]*u)*(1-v)+(h[j+1,i]*(1-u)+h[j+1,i+1]*u)*v
@njit(parallel=True)
def panorama(h,white,km,wide,tall,top,near,far):
    """What an eye in the middle sees all round, from `near` km on: slope, lightness, distance."""
    n=h.shape[0];cell=km/n;out=np.zeros((tall,wide,5),np.float32)
    for q in prange(wide):
        a=(q+.5)/wide*2*np.pi-np.pi;sx=np.sin(a);sy=-np.cos(a);filled=0;d=near
        while d<far and filled<tall:
            x=(sx*d/km+.5)*n;y=(sy*d/km+.5)*n;e=(bilinear(h,x,y)-d*d/12742.)/d;r=min(tall-1,int(e/top*tall) if e>0 else -1)
            if r>=filled:
                w=max(1.,d*.0015/cell);gx=(bilinear(h,x+w,y)-bilinear(h,x-w,y))/(2*w*cell);gy=(bilinear(h,x,y+w)-bilinear(h,x,y-w))/(2*w*cell);l=np.sqrt(1+gx*gx+gy*gy);c=bilinear(white,x,y)
                for k in range(filled,r+1):out[k,q,0]=-gx/l;out[k,q,1]=-gy/l;out[k,q,2]=c;out[k,q,3]=d;out[k,q,4]=1.
                filled=r+1
            d+=max(.008,d*.0008)
    return out[::-1]
PEAKS=.2 # the highest it shows, as rise over distance: as in sky.js
def peaks(wide,tall,n=3072,km=64.):
    g=np.random.default_rng(1).random((64,64));h=raised(g,n,km,8)+np.random.default_rng(2).random((n,n))*.003
    for age in range(7):rivers(h,np.argsort(h.ravel(),kind='stable'),km/n,.10,.45,2.2)
    h=h.astype(f4);gy,gx=np.gradient(gaussian_filter(h,1),km/n);up=1/np.sqrt(1+gx*gx+gy*gy)
    # Hollows are darker, crests lighter. Snow lies high up, where it isn't too steep, and in the gullies.
    hollow=sum((gaussian_filter(h,s*n/2048)-h)*k for s,k in((2,3.),(8,1.6),(28,.7)));fine=raised(g,n,km*4.7,5)
    snow=np.clip((h-1.3+.5*(fine/fine.max()-.5)+1.1*(up-.72)+np.clip(hollow,-.3,.3)*.8)/.16,0,1);white=np.clip(1-hollow*.9,.35,1.25)*(.27+.60*snow)
    o=np.stack([panorama(h,white.astype(f4),km,wide*2,tall*2,PEAKS,6.,32.)[y::2,x::2] for y in(0,1) for x in(0,1)]);cover=o[...,4].sum(0);o=o.sum(0)/np.maximum(cover,1)[...,None]
    return o[...,0]*.5+.5,o[...,1]*.5+.5,np.clip(o[...,2],0,1),cover/4*np.exp(-o[...,3]/45)

def picture(bands,quality):
    out=io.BytesIO();Image.fromarray((np.clip(np.vstack(bands),0,1)*255+.5).astype(np.uint8)).convert('RGB').save(out,'WEBP',quality=quality,method=6)
    print(len(bands[0][0]),'x',len(bands[0]),len(out.getvalue())>>10,'kB',flush=True);return 'data:image/webp;base64,'+b64encode(out.getvalue()).decode()
if __name__=='__main__':
    file=Path(__file__).resolve().parent.parent/'backdrop.js';made=dict(re.findall(r"^(\w+):'(.*)'",file.read_text(),re.M)) if file.exists() else {};only=sys.argv[1:]
    for name in('day','dusk'):
        if not only or 'clouds' in only or name in only:made[name]=picture(clouds(name,4096,640),62)
    if not only or 'peaks' in only:made['peaks']=picture(peaks(4096,256),70)
    if not only or 'billows' in only:made['billows']=picture(billows(),70)
    if not only or 'crags' in only:bands,made['heights']=crags();made['crags']=picture(bands,72)
    file.write_text("// The clouds and mountains of sky.js, made by tools/backdrop.py. Don't edit by hand.\nconst backdrop={\n"+',\n'.join(f"{k}:'{v}'" for k,v in made.items())+'\n};\n',encoding='utf-8')
