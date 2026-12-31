"""Makes hands.js: the hands of the career, drawn from hands that are sculpted as a field.

    python3 tools/hands.py [who[.gesture] ...] [--look <png>]    all of them, or only these again

Nobody shows their face in the story (story.js), so their hands have to be right. A hand here is a
skeleton: bones of real lengths, joints that bend by angles, flesh round them, and over it the
glove, the sleeve and what else its owner wears (`PEOPLE`). `POSES` says how each joint is bent and
from where the hand is seen. What comes out is a drawing in flat colours: for every part the shape
that is lit, what is in shadow and what shines, and the ink. The colours themselves are up to
`people` in story.js. With --look it only shows the pictures and writes nothing.

Needs numpy, numba, scipy, scikit-image and Pillow, and some minutes.
"""
import json,subprocess,sys
from math import cos,pi,radians,sin
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from numba import njit,prange,set_num_threads
from scipy.ndimage import distance_transform_edt,gaussian_filter
from skimage.measure import find_contours

ROOT=Path(__file__).resolve().parent.parent
file=ROOT/'hands.js'
unit=lambda v:np.asarray(v,float)/np.linalg.norm(v)

# The parts of a drawing, in the order in which they are painted.
PARTS=['thing','sleeve','stripe','band','cuff','skin','glove','pad','hole','nail','cord','strap','watch','face','patch']
THING,SLEEVE,STRIPE,BAND,CUFF,SKIN,GLOVE,PAD,HOLE,NAIL,CORD,STRAP,WATCH,FACE,PATCH=range(len(PARTS))

# ---- The skeleton of a right hand, in cm. The wrist is the origin, y runs to the middle finger, the
# thumb is on the side of -x and +z is the back of the hand.
KNUCKLES=np.array([(-2.85,8.6,.1),(-.9,9.05,.3),(1.1,8.7,.2),(2.9,7.8,-.15)])
BONES=[(4.3,2.6,2.05),(4.75,2.95,2.15),(4.4,2.8,2.1),(3.5,2.05,1.9)]
THICK=[(1.2,1.07,.98,.86),(1.22,1.09,1.0,.87),(1.16,1.04,.95,.83),(1.04,.92,.84,.75)]
ROOTS=np.array([(-1.5,.6,-.1),(-.45,.4,.1),(.55,.4,.1),(1.5,.6,-.1)])

def reach(root,to,lengths,bulge):
    """The directions of three bones from root to a point, bent alike at both joints, to the side of bulge."""
    root,to=np.asarray(root,float),np.asarray(to,float);way=to-root;far=np.linalg.norm(way);y=way/far;b=np.asarray(bulge,float);x=unit(b-y*(b@y));lo,hi=0,2
    tip=lambda a:sum(l*np.array([sin(a*(1-i)),cos(a*(1-i))]) for i,l in enumerate(lengths))
    for _ in range(40):
        a=(lo+hi)/2
        if np.linalg.norm(tip(a))>far:lo=a
        else:hi=a
    e=tip(a);t=-np.arctan2(e[0],e[1]);out=[]
    for i in range(3):
        v=np.array([sin(a*(1-i)),cos(a*(1-i))]);v=np.array([cos(t)*v[0]+sin(t)*v[1],-sin(t)*v[0]+cos(t)*v[1]]);out.append(x*v[0]+y*v[1])
    return out
def turn(axis,a):
    x,y,z=unit(axis);c,s=cos(a),sin(a);t=1-c
    return np.array([[t*x*x+c,t*x*y-s*z,t*x*z+s*y],[t*x*y+s*z,t*y*y+c,t*y*z-s*x],[t*x*z-s*y,t*y*z+s*x,t*z*z+c]])

class Hand:
    """fingers: for each of four [spread, bend, bend, bend] in degrees, from the index on.
    thumb: the directions of its three bones. arm: where the forearm goes from the wrist.
    glove: 0 none, 1 one that ends halfway the first bones, 2 a whole one, 3 one with a long cuff."""
    def __init__(self,fingers,thumb,arm=(0,-1,0),cup=0,glove=1):
        self.cones=[];self.joints=[];self.frames=[];self.glove=glove;over=.13 if glove else 0;palm=GLOVE if glove else SKIN
        add=lambda a,ra,b,rb,group,part,plane=None:self.cones.append([*a,ra,*b,rb,*(plane if plane is not None else (0,0,0,0)),group,part])
        a=self.arm=unit(arm);self.side=unit(np.cross(a,(0,0,1)));self.up=np.cross(self.side,a)
        k=KNUCKLES.copy()
        if cup:                                                     # the palm folds round what it holds
            for i,c in enumerate((-.2,-.6,.1,1)):k[i]=k[i]+np.array([0,0,-cup*c*.9])
        for i in range(4):add(ROOTS[i],1.35,k[i]*.62+ROOTS[i]*.38,1.32,0,palm);add(k[i]*.6+ROOTS[i]*.4,1.32,k[i],1.2 if i<3 else 1.06,0,palm)
        add((-1.2,1.2,-.35),1.45,(1.2,1.2,-.35),1.45,0,palm);add((1.95,2.6,-.75),1.25,(2.15,5.6,-.55),1.12,0,palm)
        for i,(spread,*bends) in enumerate(fingers):
            R=turn((0,0,1),-radians(spread));p=k[i];r=THICK[i];chain=[p];dirs=[];ups=[];more=over if glove>1 else 0
            for j,b in enumerate(bends):
                R=R@turn((1,0,0),-radians(b));d=R@np.array([0,1,0]);q=p+d*BONES[i][j];add(p,r[j]+more,q,r[j+1]+more,1+i,palm if glove>1 else SKIN);chain.append(q);dirs.append(d);ups.append(R@np.array([0,0,1]));p=q
            if glove==1:d=dirs[0];cut=chain[0]+d*BONES[i][0]*.68;add(chain[0],r[0]+.14,chain[1],r[1]+.2,1+i,GLOVE,(*d,d@cut))
            self.joints.append(chain);self.frames.append((dirs,ups))
        # The thumb and the flesh at its root.
        if callable(thumb):thumb=thumb(self)
        t=[np.array((-1.75,1.5,-.75))];L=(4.2,3.15,2.55);r=(1.55,1.3,1.17,.94);D=[unit(v) for v in thumb] if len(thumb)==3 and np.ndim(thumb[0]) else reach(t[0],thumb[0:3],L,thumb[3:6])
        for d,l in zip(D,L):t.append(t[-1]+d*l)
        more=over if glove>1 else 0;tip=palm if glove>1 else SKIN
        add(t[0],1.66,t[1],1.34,5,palm);add(t[1],r[1]+more,t[2],r[2]+more,5,tip);add(t[2],r[2]+more,t[3],r[3]+more,5,tip)
        if glove==1:cut=t[1]+D[1]*L[1]*.55;add(t[1],r[1]+.13,t[2],r[2]+.2,5,GLOVE,(*D[1],D[1]@cut))
        side=np.cross(D[1],D[2]);side=unit(side) if np.linalg.norm(side)>.05 else unit(np.cross(D[1],(0,0,-1)));self.joints.append(t);self.frames.append((D,[unit(np.cross(d,side)) for d in D]))
        # The web between thumb and index.
        m=(t[1]+k[0])/2;add((t[0]+t[1])/2,1.15,m*.55+ROOTS[0]*.45+np.array([0,.8,-.1]),.95,0,palm)
        # The wrist: the glove ends there, or runs on as a long cuff.
        wide=self.side*.82
        for s in(1,-1):add(np.array((-.85*s,.5,-.1)),1.5,a*3+wide*s*(1 if self.side[0]*-s>0 else -1)*0-np.array([.8*s,0,0]),1.42,0,SKIN if glove else palm);
        if glove:
            for s in(1,-1):add(np.array((-.85*s,.5,-.1)),1.63,a*3-np.array([.8*s,0,0]),1.58,0,GLOVE,(*a,1.45))
        self.cones=np.array(self.cones,float)

@njit(cache=True,fastmath=True)
def smin(a,b,k):
    if k<=0:return min(a,b)
    h=min(1.,max(0.,.5+.5*(b-a)/k));return b+(a-b)*h-k*h*(1-h)

@njit(cache=True,fastmath=True)
def field(x,y,z,cones,arm,side,up,wear,thing,kind):
    """Distance, which finger (0 the palm, 1 to 5, 6 cuff, 7 sleeve, 8 what is held, 9 what is worn) and its part."""
    near=np.full(6,1e9);part=np.zeros(6);best=np.full(6,1e9);soft=(.95,.3,.3,.3,.3,.45)
    for i in range(cones.shape[0]):
        c=cones[i];g=int(c[12]);sx,sy,sz=c[4]-c[0],c[5]-c[1],c[6]-c[2];dx,dy,dz=x-c[0],y-c[1],z-c[2]
        t=min(1.,max(0.,(dx*sx+dy*sy+dz*sz)/max(1e-9,sx*sx+sy*sy+sz*sz)));ex,ey,ez=dx-sx*t,dy-sy*t,dz-sz*t
        d=np.sqrt(ex*ex+ey*ey+ez*ez)-(c[3]+(c[7]-c[3])*t);cut=c[8]!=0 or c[9]!=0 or c[10]!=0
        if cut:d=max(d,c[8]*x+c[9]*y+c[10]*z-c[11])
        if d<best[g]:best[g]=d;part[g]=c[13]
        near[g]=min(near[g],d) if cut else smin(near[g],d,soft[g])
    out=near[0];who=0;made=part[0];low=near[0]
    for g in range(1,6):
        d=smin(near[g],near[0],1.15 if g==5 else .62)
        if near[g]<low:low=near[g];who=g;made=part[g]
        out=min(out,d)
    # Along and round the forearm.
    u=x*arm[0]+y*arm[1]+z*arm[2];a=x*side[0]+y*side[1]+z*side[2];b=x*up[0]+y*up[1]+z*up[2];w=np.arctan2(b,a);r=np.sqrt((a/1.14)**2+(b/.9)**2)
    style=wear[0];from_=wear[1]
    if style>=3 and u>-1.5:                                         # the bare forearm
        d=smin(out,max(r-(2.02+.085*u),-u),1.2)*.9
        if d<out:
            out=d
            if u>2.:who=0;made=5.
    if u>0.:
        if wear[2]>0:                                               # a long cuff on the glove, and its strap
            R=2.62+.2*max(0.,u-1.6)+.05*np.sin(3*w+1.7*u);d=max(max(abs(r-R)-.16,u-wear[2]),.9-u)*.8
            if u>1.2 and d<out:out=d;who=6;made=6.
        if wear[3]>0:                                               # the cord of the team, and its knot
            R=2.24+.085*wear[3]+(.52 if wear[2]>0 else 0.);v=u-wear[3]-.1*np.sin(w*2);d=(np.sqrt(((r-R)*1.)**2+v*v)-.3-.05*np.sin(12*w+7*v))*.8
            kx,ky,kz=a-.75,u-wear[3]-.05,b-(R+.12)*.9;d=min(d,np.sqrt(kx*kx+ky*ky+kz*kz)-.5)
            for e in(-1.,1.):
                px,py,pz=a-.75,u-wear[3],b-(R+.08)*.9;hx,hy,hz=.55+.35*e,1.15-.25*e,-.12;t=min(1.,max(0.,(px*hx+py*hy+pz*hz)/(hx*hx+hy*hy+hz*hz)));d=min(d,np.sqrt((px-hx*t)**2+(py-hy*t)**2+(pz-hz*t)**2)-(.2+.07*t))
            if d<out:out=d;who=9;made=10.
        if wear[4]>0:                                               # a watch: strap and case
            R=2.28+.085*wear[4];d=max(abs(r-R)-.14,abs(u-wear[4])-.78)*.8
            if d<out:out=d;who=9;made=11.
            px,py,pz=a+.05,u-wear[4],b-(R+.3)*.9;e=np.sqrt(px*px+py*py);h=max(e-1.62,0.);v=max(abs(pz)-.22,0.);d=np.sqrt(h*h+v*v)-.16
            if d<out:out=d;who=9;made=12.
        if style==1:                                                # a knitted cuff, and a sleeve that bulges over it
            rib=.05*np.cos(26*w);k=u-from_;q=max(abs(k-1.25)-1.05,0.);e=max(r-(2.62+rib),0.);d=np.sqrt(e*e+q*q)-.26 if e>0 or q>0 else max(r-(2.88+rib),abs(k-1.25)-1.31)
            if d<out:out=d;who=6;made=4.
            k=u-from_-2.3;fold=.26*np.sin(1.55*k+1.4*np.sin(w+.6)+.9)*np.exp(-.02*k)+.12*np.sin(2.9*k-2*w)
            big=3.6+.62*(1-np.exp(-.55*max(k,0.)))+.05*k+fold*min(1.,max(0.,k)*.5);e=np.sqrt(max(r-big+.55,0.)**2+max(.55-k,0.)**2)-.55 if k<.55 and r>big-.55 else max(r-big,-k)
            d=e*.72
            if d<out:out=d;who=7;made=1.
        if style==2 or style==4:                                    # the sleeve of a racing suit, 4 without the glove
            k=u-from_;big=3.02+.09*k+.1*np.sin(1.7*k+1.2*np.sin(w+.4))+.05*np.sin(3.1*k-2*w);d=max(r-big,-k)*.8
            if d<out:out=d;who=7;made=1.
        if style==3:                                                # a soft sleeve, rolled up
            k=u-from_;e=np.sqrt((r-3.05-.05*np.sin(5*w))**2+(k-.75)**2)-.78-.04*np.sin(9*w+3*k);d=e*.8
            if d<out:out=d;who=6;made=4.
            big=3.5+.35*(1-np.exp(-.6*max(k-1,0.)))+.04*k+.16*np.sin(1.6*k+1.5*np.sin(w+1))+.08*np.sin(2.7*k-2*w);d=max(r-big,1.1-k)*.72
            if d<out:out=d;who=7;made=1.
    if kind==1:                                                     # a flat thing: middle, three axes, half sizes, rounding
        px,py,pz=x-thing[0],y-thing[1],z-thing[2];qx=px*thing[3]+py*thing[4]+pz*thing[5];qy=px*thing[6]+py*thing[7]+pz*thing[8];qz=px*thing[9]+py*thing[10]+pz*thing[11];ro=thing[15]
        ax,ay,az=abs(qx)-thing[12]+ro,abs(qy)-thing[13]+ro,abs(qz-thing[16]*(qx*qx))-thing[14];h=np.sqrt(max(ax,0.)**2+max(ay,0.)**2)+min(max(ax,ay),0.)-ro
        d=np.sqrt(max(h,0.)**2+max(az,0.)**2)+min(max(h,az),0.);d*=.85
        if d<out:out=d;who=8;made=0.
    if kind==2:                                                     # the rim of a wheel: middle, axis, radius, thickness
        px,py,pz=x-thing[0],y-thing[1],z-thing[2];h=px*thing[3]+py*thing[4]+pz*thing[5];ex,ey,ez=px-h*thing[3],py-h*thing[4],pz-h*thing[5]
        d=np.sqrt((np.sqrt(ex*ex+ey*ey+ez*ez)-thing[6])**2+h*h)-thing[7]
        if d<out:out=d;who=8;made=0.
    return out,who,made

@njit(cache=True,parallel=True,fastmath=True)
def look(n,m,scale,shift,R,cones,arm,side,up,wear,thing,kind,light):
    """What an eye far away sees: depth, normal, finger, part, how much light reaches it and where it is."""
    deep=np.full((n,m),1e9);normal=np.zeros((n,m,3));who=np.full((n,m),-1);made=np.full((n,m),-1);free=np.ones((n,m));at=np.zeros((n,m,3))
    f=lambda p:field(p[0],p[1],p[2],cones,arm,side,up,wear,thing,kind)
    way=np.array([-R[2,0],-R[2,1],-R[2,2]])
    for i in prange(n):
        for j in range(m):
            sx=(j-m/2)/scale-shift[0];sy=(n/2-i)/scale-shift[1];p=np.empty(3)
            for k in range(3):p[k]=R[0,k]*sx+R[1,k]*sy+R[2,k]*42.
            t=0.;ok=False
            for _ in range(260):
                d=f(p)[0]
                if d<.004:ok=True;break
                d*=.8;t+=d
                if t>84:break
                for k in range(3):p[k]+=way[k]*d
            if not ok:continue
            found=f(p);deep[i,j]=t;who[i,j]=found[1];made[i,j]=int(found[2]+.5);e=.02;g=np.empty(3)
            for k in range(3):
                a=p.copy();b=p.copy();a[k]+=e;b[k]-=e;g[k]=f(a)[0]-f(b)[0]
            g/=np.sqrt((g*g).sum())+1e-12;normal[i,j]=g;at[i,j]=p
            if (g*light).sum()>0:
                q_=p+g*.1;s=.12
                for _ in range(50):
                    h=f(q_+light*s)
                    if h[0]<.008:
                        free[i,j]=0. if s>.8 or h[1]!=found[1] else 1.
                        break
                    s+=max(h[0]*.8,.03)
                    if s>22:break
    return deep,normal,who,made,free,at

# ---- What is where on a hand: pads and holes of the glove, nails, stripes of the sleeve.
def dress(hand,who,made,at,normal,wear):
    out=made.copy();glove=(made==GLOVE)&(who<6);u=at@hand.arm;palm=glove&(normal[...,2]<-.1)
    if 'holes' in wear:                                             # over the knuckles
        for i in range(4):
            chain=hand.joints[i];k=chain[0]+hand.frames[i][1][0]*1.0+np.array([0,0,.25]);out[glove&(np.linalg.norm(at-k,axis=2)<.66)&(normal[...,2]>-.1)]=HOLE
    if 'window' in wear:out[(((at[...,0]-.15)/1.9)**2+((at[...,1]-4.5)/1.5)**2<1)&(normal[...,2]>.35)&(who==0)&glove]=HOLE
    if 'pads' in wear:                                              # leather on the inside
        for x,y,rx,ry,a,n in[(-1.95,3.3,1.3,2.5,-.38,2.4),(1.95,3.5,1.1,2.45,.06,2.6),(-.05,7.8,3.5,1.0,-.12,3)]:
            c,s=cos(a),sin(a);p,q=at[...,0]-x,at[...,1]-y;out[palm&(np.abs((c*p+s*q)/rx)**n+np.abs((c*q-s*p)/ry)**n<1)]=PAD
    if 'grip' in wear:                                              # dots that hold a wheel
        for gx in range(-3,4):
            for gy in range(0,8):
                x,y=gx*1.05+.5*(gy%2),1.3+gy*.92;out[palm&(np.hypot(at[...,0]-x,at[...,1]-y)<.27)]=PAD
    if 'knuckle' in wear:                                           # a hard shell over the knuckles
        q=at[...,1]-(8.0-.09*(at[...,0]+.6)**2);out[glove&(normal[...,2]>.1)&(np.abs(q)<.95)&(np.abs(at[...,0]-.05)<3.6)]=PAD
    if 'strap' in wear:out[glove&(who==0)&(u>.1)&(u<1.25)&((at[...,2]>.1)|(at[...,0]>1.2))]=STRAP
    if 'belt' in wear:out[(made==GLOVE)&(u>1.35)&(u<2.75)]=STRAP
    if 'hem' in wear:out[(made==GLOVE)&(who==6)&(u>wear['cuff']-.75)]=BAND
    # Nails.
    for i,(chain,(dirs,ups)) in enumerate(zip(hand.joints,hand.frames)):
        r=(THICK[i][3] if i<4 else .94);L=np.linalg.norm(chain[-1]-chain[-2]);q=at-chain[-2];d,n=dirs[-1],ups[-1];s=np.cross(d,n);a,b,c=q@d,q@n,q@s
        out[(who==i+1)&(made==SKIN)&(b>.3*r)&((np.abs(c)/(.74*r))**2.6+(np.abs(a-(L+.12*r))/(.92*r))**2.6<1)]=NAIL
    if 'plaster' in wear:                                           # round the finger that was hurt
        i=wear['plaster'];chain=hand.joints[i];d=hand.frames[i][0][1];a=(at-chain[1])@d;out[(who==i+1)&(made==SKIN)&(a>.75)&(a<2.0)]=PATCH
    for a,b,p in wear.get('stripes',[]):out[(made==SLEEVE)&(u>a)&(u<b)]=p
    if 'watch' in wear:
        v=u-wear['watch'];a=at@hand.side+.05;out[(made==WATCH)&(np.hypot(v,a)<1.3)&(at@hand.up>1)]=FACE
    if 'star' in wear:                                              # a star on the sleeve
        v,a=u-wear['star'],at@hand.side-.4;f=np.arctan2(a,v);r=np.hypot(a,v);f=np.abs((f/(2*pi/5))%1-.5)*2;out[(made==SLEEVE)&(at@hand.up>0)&(r<.62+.95*(1-f)**1.35)]=PATCH
    return out
def fine(hand,who,made,at,normal,wear,parts):
    """Lines finer than the ink round things: the folds of the skin and the hands of a watch."""
    out=np.zeros(who.shape,bool);bare=parts==SKIN
    for i,(chain,(dirs,ups)) in enumerate(zip(hand.joints,hand.frames)):
        for j in(1,2):
            r=THICK[i][j] if i<4 else 1.2;q=at-chain[j];d,n=dirs[j-1],ups[j-1];b=q@n;c=q@np.cross(d,n);a=q@unit(dirs[j-1]+dirs[min(j,len(dirs)-1)])
            if i==4 and j==1:continue
            out|=bare&(who==i+1)&(b<-.35*r)&(np.abs(a-.05*c*c)<.045)&(np.abs(c)<.62*r)
            if j==1 or i==4:out|=bare&(who==i+1)&(b>.5*r)&(np.abs(np.abs(a-.0)-.16-.1*c*c)<.04)&(np.abs(c)<.42*r)
    if 'watch' in wear:
        v=-(at@hand.arm-wear['watch']);a=-(at@hand.side+.05);on=parts==FACE
        for h,l,w in((-.96,.72,.085),(1.05,1.02,.06)):
            t=a*sin(h)+v*cos(h);s=a*cos(h)-v*sin(h);out|=on&(t>-.1)&(t<l)&(np.abs(s)<w)
        f=np.arctan2(a,v)/(pi/6);out|=on&(np.hypot(a,v)>1.02)&(np.abs(f-np.round(f))<.1)
    return out

# ---- From pixels to a drawing.
def path(mask,scale,soft=1.3,most=.7,small=26):
    """The outline of a mask as curves, in units of the drawing."""
    m=np.pad(gaussian_filter(np.pad(mask.astype(np.float32),6),soft),1);d=[]
    for c in find_contours(m,.5):
        c=c-7
        if len(c)<10:continue
        area=.5*abs(np.dot(c[:-1,0],c[1:,1])-np.dot(c[1:,0],c[:-1,1]))
        if area<small:continue
        c=thin_out(c[:-1],most);n=len(c)
        if n<3:continue
        # Curves through the middles between the points that matter, in halves of a unit.
        q=lambda p:(int(round((p[1]+.5)/scale*2)),int(round((p[0]+.5)/scale*2)));p=q((c[-1]+c[0])/2);s=f'M{p[0]} {p[1]}q'
        for i in range(n):
            a,b=q(c[i]),q((c[i]+c[(i+1)%n])/2)
            for v in(a[0]-p[0],a[1]-p[1],b[0]-p[0],b[1]-p[1]):s+=str(v) if v<0 or s[-1]=='q' else ' '+str(v)
            p=b
        d.append(s+'z')
    return ''.join(d)
def thin_out(c,most):
    """Leaves out points of a closed line as long as it moves less than `most` pixels."""
    n=len(c);b=int(np.argmax(((c-c[0])**2).sum(1)));keep={0,b}
    def cut(i,j):
        stack=[(i,j)]
        while stack:
            i,j=stack.pop();idx=np.arange(i+1,j)%n
            if not len(idx):continue
            p,q=c[i%n],c[j%n];e=q-p;l=np.hypot(*e)
            d=np.abs(e[0]*(c[idx,1]-p[1])-e[1]*(c[idx,0]-p[0]))/l if l>1e-9 else np.hypot(*(c[idx]-p).T)
            k=int(np.argmax(d))
            if d[k]>most or j-i>90:
                if d[k]<=most:k=len(idx)//2
                m=i+1+k;keep.add(m%n);stack+=[(i,m),(m,j)]
    cut(0,b);cut(b,n);return c[sorted(keep)]
def ink(s,pen):
    """Where a pen would draw: round what stands before something else, and where parts meet. What is
    held counts as air: the game draws that itself, under the fingers."""
    deep,normal,who,parts,at=s['deep'],s['normal'],s['who'],s['parts'],s['at'];n,m=deep.shape;wide=np.zeros((n,m))
    on=s['flesh'];d=np.where(on,deep,1e3);kin=np.array([THING,SLEEVE,SLEEVE,SLEEVE,CUFF,SKIN,GLOVE,GLOVE if s['dots'] else PAD,HOLE,SKIN,CORD,STRAP,WATCH,FACE,PATCH,-1])
    for di,dj in((0,1),(1,0),(1,1),(1,-1)):
        a=(slice(0,n-di),slice(max(0,-dj),m-max(0,dj)));b=(slice(di,n),slice(max(0,dj),m-max(0,-dj)))
        step=at[b]-at[a];jump=np.minimum(np.abs((step*normal[a]).sum(2)),np.abs((step*normal[b]).sum(2)));outer=on[a]!=on[b];both=on[a]&on[b]
        w=np.where(outer,1.,np.clip((jump-.1)/.8,0,1)**.5*.8)
        pa,pb=kin[parts[a]],kin[parts[b]];w=np.where(both&(pa!=pb),np.maximum(w,.42),w)
        bend=(normal[a]*normal[b]).sum(2);w=np.where(both&(who[a]!=who[b])&(bend<.72)&(jump<.5),np.maximum(w,.5),w)
        first=d[a]<=d[b];wa,wb=np.where(first,w,0),np.where(first,0,w)
        wide[a]=np.maximum(wide[a],wa);wide[b]=np.maximum(wide[b],wb)
    out=np.zeros((n,m),bool)
    for k in np.arange(.15,1.01,.085):
        edge=wide>=k
        if edge.any():out|=distance_transform_edt(~edge)<=pen*k*.5+.35
    return out|(distance_transform_edt(~s['fine'])<=pen*.09) if s['fine'].any() else out

@njit(cache=True,parallel=True,fastmath=True)
def ask(points,cones,arm,side,up,wear,thing,reach_):
    out=np.empty(len(points));who=np.empty(len(points),np.int64);made=np.empty(len(points),np.int64)
    for i in prange(len(points)):
        x,y,z=points[i];d,w,q=field(x,y,z,cones,arm,side,up,wear,thing,0);out[i]=max(d,x*arm[0]+y*arm[1]+z*arm[2]-reach_);who[i]=w;made[i]=int(q+.5)
    return out,who,made
def mesh(who,gesture,count=1500,step=.17,reach_=27):
    """The same hand with its forearm for the world: points in metres from the elbow, y toward the hand and
    the back of it toward +z, triangles and the part of each. tools/sculpt.py puts it in sculptures.js."""
    from skimage.measure import marching_cubes
    from sculpt import thin
    p,wear=POSES[gesture],PEOPLE[who];hand=Hand(p['fingers'],p['thumb'],p.get('arm',(0,-1,0)),p.get('cup',0),wear['glove']);thing=np.zeros(17)
    a=(hand.cones,hand.arm,hand.side,hand.up,np.array([wear['sleeve'],wear.get('from',3.3),wear.get('cuff',0),wear.get('cord',0),wear.get('watch',0)],float),thing,float(reach_))
    ends=np.concatenate([np.array(j) for j in hand.joints]+[hand.arm*reach_+6*np.array([-hand.side-hand.up,hand.side+hand.up])]);low,high=ends.min(0)-1.8,ends.max(0)+1.8;axes=[np.arange(low[i],high[i],step) for i in range(3)]
    grid=np.stack(np.meshgrid(*axes,indexing='ij'),-1).reshape(-1,3);d=ask(grid,*a)[0].reshape([len(x) for x in axes])
    v,f,_,_=marching_cubes(d,0,spacing=(step,)*3);v=(v+low).astype(np.float64);f=f.astype(np.int64);c=v[f].mean(1);n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    if (v[f[:,0]]*np.cross(v[f[:,1]],v[f[:,2]])).sum()<0:f=f[:,::-1];n=-n
    n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12;_,finger,made=ask(c,*a);parts=dress(hand,finger[None],made[None],c[None],n[None],wear)[0].astype(np.uint8)
    f,parts=thin(v,f.copy(),parts,count,1.5);used,f=np.unique(f,return_inverse=True);return (v[used]-hand.arm*reach_)/100,f.reshape(-1,3),parts

def pierced(hand,thing):
    """Whether a finger goes through a flat thing instead of round it: a bone of it runs inside, or just under its face."""
    return any(all(abs((a+(b-a)*t-thing[:3])@thing[3+3*i:6+3*i])<thing[12+i]+.3 for i in range(3)) for chain in hand.joints for a,b in zip(chain,chain[1:]) for t in np.linspace(0,1,25))

SIZE=700                                                            # units of a drawing, square
PEN=8.4
def draw(who,gesture,pixels=1000):
    """What is where in the drawing of a gesture. wide: how much wider than high it is."""
    p=dict(wide=1,roll=0,yaw=0,pitch=0,zoom=25,shift=(0,0),light=(-.5,.78,.55),hold=None);p.update(POSES[gesture]);wear=p.get('wear') or PEOPLE[who]
    hand=Hand(p['fingers'],p['thumb'],p.get('arm',(0,-1,0)),p.get('cup',0),wear['glove'])
    R=turn((0,0,1),radians(p['roll']))@turn((1,0,0),radians(p['pitch']))@turn((0,1,0),radians(p['yaw']));k=pixels/SIZE;flip=p.get('flip');l=np.array(p['light'],float)
    if flip:l[0]*=-1
    kind,thing=p['hold'](hand,R) if p['hold'] else (0,np.zeros(17));assert kind!=1 or not pierced(hand,thing),gesture+': a finger goes through what it holds'
    worn=np.array([wear['sleeve'],wear.get('from',3.3),wear.get('cuff',0),wear.get('cord',0),wear.get('watch',0)],float);light=R.T@unit(l)
    deep,normal,finger,made,free,at=look(pixels,int(pixels*p['wide']),p['zoom']*k,np.array(p['shift'],float),R,hand.cones,hand.arm,hand.side,hand.up,worn,thing,kind,light)
    parts=dress(hand,finger,made,at,normal,wear);on=finger>=0;flesh=on&((finger!=8)|(kind==2));s=dict(flesh=flesh,dots='grip' in wear,deep=deep,normal=normal,who=finger,made=made,parts=parts,k=k,hand=hand,R=R,at=at,thing=thing,kind=kind,on=on)
    # Light and shade in broad shapes: from normals that are smoothed within each finger.
    smooth=np.zeros_like(normal);cast=np.zeros(deep.shape)
    for g in np.unique(finger[on]):
        m=(finger==g).astype(float);w=gaussian_filter(m,4.5*k)+1e-6
        for i in range(3):smooth[...,i]+=m*gaussian_filter(normal[...,i]*m,4.5*k)/w
        cast+=m*gaussian_filter((1-free)*m,2.6*k)/w
    smooth/=np.linalg.norm(smooth,axis=2,keepdims=True)+1e-9
    half=R.T@unit(unit(l)+np.array([0,0,1.]));lit=smooth@light;s['shade']=on&((lit<.16)|(cast>.5));s['shine']=on&((smooth@half)>.955)&~s['shade']
    s['fine']=fine(hand,finger,made,at,normal,wear,parts)
    if flip:
        for q in('deep','normal','who','made','parts','at','on','flesh','shade','shine','fine'):s[q]=s[q][:,::-1]
    return s
def shapes(s):
    """{part: [lit, shade, shine]} and the ink, as paths."""
    k=s['k'];parts=s['parts'];out={}
    for i,name in enumerate(PARTS):
        m=parts==i
        if m.sum()<30*k*k:continue
        if name=='thing' and s['kind']==1:out[name]=['',path(m&s['shade'],k)];continue
        near=(distance_transform_edt(~m)<1.5*k)&s['flesh']             # a little over the edge, under the ink
        out[name]=[path(near|m,k),path(m&s['shade'],k)]+([path(m&s['shine'],k)] if name in('glove','pad','strap','sleeve','nail','watch') else [])
    return out
def drawing(who,gesture):
    """One drawing as it goes into hands.js: its size, its outline, the shapes of its parts, the ink, and where
    the face of what it holds is, as the matrix that lays millimetres on it from its upper left corner."""
    s=draw(who,gesture);k=s['k'];n,m=s['who'].shape;out=dict(w=round(m/k*2),h=round(n/k*2),edge=path(s['flesh'],k,2,1),parts=shapes(s),ink=path(ink(s,POSES[gesture].get('pen',PEN)*k),k,1,.7,9))
    if s['kind']==1:
        t=s['thing'];c,x,y,z=t[:3],t[3:6],t[6:9],t[9:12];p=POSES[gesture];q=2*p['zoom'];see=lambda v:(s['R']@v)[:2]*q;a=see(c+z*t[14]-x*t[12]+y*t[13]);r,d=see(x)/10,-see(y)/10
        out['at']=[round(float(v),3) for v in(r[0],-r[1],d[0],-d[1],m/k+a[0]+p['shift'][0]*q,n/k-a[1]-p['shift'][1]*q)]+[round(float(t[12]*20)),round(float(t[13]*20))]
    return out

# ---- Gestures. x to the right, y up on the screen; the arm mostly comes in from the lower right,
# as who speaks stands just beside the picture.
CURL=[[0,80,102,62],[0,82,104,64],[0,84,104,64],[2,86,104,62]]
OVER=[(-.35,.62,-.7),(.42,.72,-.55),(.86,.42,-.28)]                 # the thumb across bent fingers
def sheet(middle,right,up,w,h,thick=.04,ro=.12,bow=0):
    """A flat thing in the hand: its middle and axes in those of the hand, and its half sizes."""
    x,y=unit(right),np.asarray(up,float);y=unit(y-x*(y@x));return lambda hand,R:(1,np.array([*middle,*x,*y,*np.cross(x,y),w,h,thick,ro,bow]))
def pinch(gap,along=0,bulge=(-1,0,.3)):
    """The thumb goes to the pad of the index, but for a gap."""
    def thumb(hand):
        dirs,ups=hand.frames[0];return [*(hand.joints[0][-1]+dirs[-1]*along-ups[-1]*(1.8+gap)),*bulge]
    return thumb
LOOSE=[[-3,30,42,24],[0,36,48,26],[3,42,52,28],[8,48,54,30]]
POSES={
 'wave':dict(fingers=[[-13,4,9,7],[-3,2,9,7],[7,4,10,7],[19,7,11,8]],thumb=[(-.74,.62,-.26),(-.66,.75,-.08),(-.55,.83,.08)],yaw=166,roll=15,pitch=5,zoom=23.5,shift=(1.1,-5.9)),
 'thumb':dict(fingers=CURL,thumb=[(-.78,.52,-.34),(-.99,.1,-.1),(-.98,-.06,.18)],yaw=154,roll=80,pitch=-6,zoom=25.5,shift=(-.2,-1.2)),
 'point':dict(fingers=[[0,8,6,4],[0,70,98,58],[0,80,102,62],[2,84,102,60]],thumb=[(-.62,.62,-.48),(-.1,.84,-.54),(.2,.9,-.38)],yaw=62,roll=84,pitch=2,zoom=23,shift=(3.6,-.6)),
 'up':dict(fingers=[[-1,3,5,4],*CURL[1:]],thumb=OVER,yaw=156,roll=10,pitch=2,zoom=24.5,shift=(.6,-5.6)),
 'three':dict(fingers=[[-9,3,6,4],[1,1,6,4],[11,3,7,5],[4,78,100,60]],thumb=[(-.2,.7,-.7),(.62,.68,-.4),(.82,.5,-.3)],yaw=170,roll=10,pitch=4,zoom=23.5,shift=(.8,-5.9)),
 'peace':dict(fingers=[[-12,3,6,4],[11,1,6,4],[2,80,102,62],[4,80,100,60]],thumb=[(-.3,.66,-.7),(.5,.72,-.48),(.86,.42,-.28)],yaw=166,roll=8,pitch=4,zoom=23.5,shift=(.6,-5.9)),
 'cross':dict(fingers=[[7,16,8,6],[-13,-2,20,10],[2,80,102,62],[4,80,100,60]],thumb=[(-.3,.66,-.7),(.5,.72,-.48),(.86,.42,-.28)],yaw=-20,roll=10,pitch=4,zoom=24,shift=(.8,-5.7)),
 'fist':dict(fingers=CURL,thumb=OVER,yaw=146,roll=14,pitch=-4,zoom=27,shift=(.6,-3.4)),
 'open':dict(fingers=[[-8,16,14,10],[-1,20,16,10],[6,24,18,10],[14,30,18,10]],thumb=[(-.86,.42,-.28),(-.74,.66,-.1),(-.66,.75,.02)],yaw=-128,roll=78,pitch=0,zoom=23,shift=(2.6,.6)),
 'calm':dict(fingers=[[-7,12,14,8],[0,14,16,8],[6,17,18,9],[13,22,18,10]],thumb=[(-.8,.5,-.34),(-.7,.68,-.22),(-.62,.76,-.2)],yaw=38,roll=60,pitch=25,zoom=23,shift=(2.6,-.8)),
 # A card between the thumb and the side of the index, as one hands it over.
 'hold':dict(wide=2,fingers=[[-2,54,62,30],[0,62,66,34],[2,68,70,36],[5,72,72,36]],thumb=(-5.36,9.8,-3.6,-1,.2,.35),yaw=74,roll=87,pitch=0,zoom=31,shift=(14.6,.6),hold=sheet((-4.36,17.6,-1.2),(0,-1,0),(0,0,1),8.6,5.2,.05,.1)),
 # A phone in the player's own hand: the four fingers go behind it and round its edge, the thumb comes round
 # the other. Nothing may pass through it, so the angles are a fit against its sides, not a guess.
 'phone':dict(fingers=[[3,13,89,68],[-1,30,103,64],[7,40,101,62],[13,45,93,57]],thumb=(-7.17,6.28,-3.69,-.73,-.67,-.39),arm=(.242,-.97,0),yaw=180,roll=50,pitch=0,zoom=24.5,shift=(-1.2,-2.7),hold=sheet((-3.4,7.4,-2.2),(-.53,-.848,0),(-.848,.53,0),3.55,7.19,.4,.9)),
 'salute':dict(fingers=[[-1,4,6,4],[2,3,6,4],[2,76,100,60],[4,78,100,60]],thumb=[(-.82,.5,-.28),(-.72,.68,-.12),(-.6,.8,0)],yaw=28,roll=34,pitch=2,zoom=24,shift=(2.2,-4.6)),
 'watch':dict(wide=1.3,fingers=LOOSE,thumb=[(-.6,.72,-.36),(-.3,.9,-.32),(-.1,.94,-.34)],yaw=12,roll=82,pitch=0,zoom=29,shift=(3.4,.2)),
 'limp':dict(fingers=[[-4,14,20,12],[0,18,22,12],[3,22,24,14],[8,26,26,14]],thumb=[(-.62,.7,-.36),(-.36,.88,-.3),(-.2,.92,-.34)],arm=(0,-.42,-.9),yaw=70,roll=158,pitch=0,zoom=23,shift=(-1.6,4.6)),
 'stop':dict(fingers=[[-1,2,4,3],[0,1,4,3],[1,2,4,3],[3,4,5,4]],thumb=[(-.7,.68,-.24),(-.36,.93,-.06),(-.2,.97,.08)],yaw=172,roll=12,pitch=6,zoom=24.5,shift=(.8,-5.6)),
 'little':dict(fingers=[[-4,38,40,14],[0,74,90,50],[2,80,94,54],[4,82,96,54]],thumb=pinch(.9,-.2),yaw=106,roll=50,pitch=0,zoom=26,shift=(2.4,-3)),
 'ring':dict(fingers=[[-6,46,56,30],[2,16,20,10],[9,10,14,9],[19,8,12,8]],thumb=pinch(-.12,-.3),yaw=140,roll=12,pitch=0,zoom=23.5,shift=(.8,-5.6)),
 'pinky':dict(fingers=[*CURL[:3],[14,10,14,10]],thumb=OVER,yaw=158,roll=6,pitch=0,zoom=26,shift=(.4,-4.4)),
 'bump':dict(fingers=CURL,thumb=OVER,yaw=-38,roll=62,pitch=0,zoom=26,shift=(1,-1)),
 'wheel':dict(fingers=[[-6,50,74,46],[-1,52,74,46],[4,54,74,46],[10,58,70,44]],thumb=[(-.7,.5,-.5),(-.3,.7,-.65),(.25,.72,-.65)],yaw=-14,roll=4,pitch=-26,zoom=24,shift=(0,-5.4),hold=lambda hand,R:(2,np.array([0,8.9-17,-3.0,0,0,1.,17,1.5,0,0,0,0,0,0,0,0,0]))),
 # A giant's, palm up, with a road on it.
 'bear':dict(fingers=[[-7,6,58,52],[-2,4,62,54],[4,6,64,54],[11,12,60,56]],thumb=[(-.76,.02,-.65),(-.26,.26,-.93),(.12,.72,-.68)],arm=(0,-.3,.95),cup=.3),
 'flat':dict(fingers=[[-7,4,6,4],[-1,3,6,4],[6,4,6,4],[13,7,8,5]],thumb=[(-.8,.55,-.22),(-.62,.78,-.06),(-.5,.86,.04)],yaw=0,roll=0,zoom=12,shift=(0,9),pen=4.6),
}
STRIPES=[(8.6,10.2,STRIPE),(10.8,11.6,BAND)]
# RIKO without his glove, once: what he wore under it all the time.
POSES['bare']=dict(POSES['watch'],yaw=20,wear=dict(sleeve=4,**{'from':6.6},glove=0,cord=3.1,stripes=[(8.8,9.4,STRIPE),(9.9,10.5,STRIPE)]))
PEOPLE={
 'you':dict(sleeve=1,**{'from':3.0},glove=2,strap=1,stripes=[]),
 'milo':dict(sleeve=1,**{'from':3.5},glove=1,cord=2.45,holes=1,window=1,pads=1,strap=1,plaster=0,stripes=STRIPES),
 'dash':dict(sleeve=1,**{'from':4.6},glove=1,cord=2.0,watch=3.4,holes=1,window=1,strap=1,stripes=[]),
 'vega':dict(sleeve=1,**{'from':3.5},glove=1,cord=2.45,strap=1,star=9.6,stripes=[]),
 'noor':dict(sleeve=2,**{'from':4.6},glove=3,cuff=6.2,belt=1,grip=1,stripes=[(8.2,9.4,STRIPE),(9.9,10.7,BAND)]),
 'riko':dict(sleeve=2,**{'from':4.6},glove=3,cuff=6.2,belt=1,knuckle=1,hem=1,stripes=[(8.4,9.0,STRIPE),(9.5,10.1,STRIPE)]),
 'yuna':dict(sleeve=3,**{'from':8.2},glove=0,cord=3.2,stripes=[]),
 'giant':dict(sleeve=3,**{'from':99},glove=0,cord=4.2,stripes=[]),
}
hexed=lambda h:np.array([int(h[i:i+2],16) for i in(0,2,4)],float)
def colours():
    """What everybody's things look like: `wear` of the people in story.js."""
    return json.loads(subprocess.run(['node','-e',(ROOT/'story.js').read_text('utf8')+';console.log(JSON.stringify(Object.fromEntries(Object.entries(story.people).map(([k,p])=>[k,p.wear]))))'],capture_output=True,text=True,check=True).stdout)
def preview(names,to,pixels=560,wide=5):
    """The drawings in colour, side by side."""
    from PIL import Image
    rows=[];COLORS=colours()
    for who,gesture in names:
        s=draw(who,gesture,pixels);img=np.zeros((*s['who'].shape,3))+hexed('8a5a9a');col=COLORS[who]
        for i,n in enumerate(PARTS):
            c=[hexed(x) for x in col.get(n,'f4e3c1 dcc49a').split()];m=s['parts']==i;img[m]=c[0];img[m&s['shade']]=c[1]
            if len(c)>2:img[m&s['shine']]=c[2]
        img[ink(s,PEN*s['k'])]=hexed('170c26');rows.append(img)
    rows+=[np.zeros_like(rows[0])]*(-len(rows)%wide) if len(rows)>wide else [];Image.fromarray(np.vstack([np.hstack(rows[i:i+wide]) for i in range(0,len(rows),wide)]).astype(np.uint8)).save(to)

# Who makes which gestures, as the scenes of story.js, the career screen and the radio ask.
WANTED={
 'you':'hold phone flat',
 'milo':'wave thumb point up three cross fist open limp little pinky hold flat wheel',
 'dash':'watch salute thumb point open little hold calm flat wheel',
 'vega':'peace wave open up ring hold calm flat wheel',
 'noor':'point up open three hold calm flat wheel',
 'riko':'stop fist open limp point hold calm flat wheel bare',
 'yuna':'wave open thumb ring hold flat',
}
def one(pair):
    set_num_threads(2);return pair,drawing(*pair)
if __name__=='__main__':
    args=sys.argv[1:];to=args.pop(args.index('--look')+1) if '--look' in args else None;names=[a for a in args if a!='--look']
    pairs=[(w,g) for w,all in WANTED.items() for g in all.split() if not names or w in names or g in names or w+'.'+g in names]
    if to:preview(pairs,to);sys.exit()
    head='// The hands of the career, by tools/hands.py: gestures of who speaks, as flat shapes and ink. Don\'t edit by hand.\nconst hands='
    made=json.loads(file.read_text('utf8')[len(head):].rstrip(';\n')) if names and file.exists() else {}
    with Pool(3) as pool:
        for (w,g),d in pool.imap_unordered(one,pairs):made.setdefault(w,{})[g]=d;print(w,g,len(json.dumps(d))//1024,'kB',flush=True)
    made={w:{g:made[w][g] for g in all.split() if g in made.get(w,{})} for w,all in WANTED.items()}
    file.write_text(head+json.dumps(made,separators=(',',':'))+';\n','utf8');print('hands.js',file.stat().st_size//1024,'kB')
