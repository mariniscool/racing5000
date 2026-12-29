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
 'gravel':scan(P/'grass_path_3_diff_1k.jpg',bump=1.5,contrast=1.05,even=.95,roughness=.9,colour=.5)}
def data(pixels,quality,mode):
    f=io.BytesIO();Image.fromarray((np.clip(pixels,0,1)*255+.5).astype(np.uint8),mode).convert('RGB').save(f,'WEBP',quality=quality,method=6);return 'data:image/webp;base64,'+b64encode(f.getvalue()).decode()
out=["// The textures of materials.js, made by tools/surfaces.py. Don't edit by hand. Scans by Poly Haven\n// and ambientCG (CC0): a grey picture of four squares (slope, slope, tone, roughness) and one of colour.\nconst surfacePictures={\n"]
sheet=[]
for name,(sx,sy,tone,rough,hue) in layers.items():
    if name not in('leaf','needle','sward'):sx,sy=sx-sx.mean(),sy-sy.mean()
    grey=np.block([[sx*.5+.5,sy*.5+.5],[tone/2,rough]]);small=np.clip(hue,0,2)/2;small=np.asarray(Image.fromarray((small*255).astype(np.uint8)).resize((128,128),Image.LANCZOS))/255
    a,b=data(grey,{'leaf':90,'needle':72,'sward':88}.get(name,74),'L'),data(small,80,'RGB');out.append(f"{name}:['{a}','{b}'],\n");print(name,len(a)//1000,len(b)//1000,'kB tone',round(tone.mean(),2),tone.min().round(2),tone.max().round(2));sheet.append(grey)
out.append('};\n');Path(__file__).resolve().parent.parent.joinpath('surfaces.js').write_text(''.join(out))
if len(sys.argv)>2:Image.fromarray((np.clip(np.block([[s[::2,::2] for s in (sheet+[sheet[0]]*4)[i:i+7]] for i in range(0,28,7)]),0,1)*255).astype(np.uint8)).save(sys.argv[2])
