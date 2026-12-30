"""Makes tunes.js: the music of the game, written down here as notes and played by synthesisers made
here too, with drums, strings, a flute and a zither from recordings in the public domain (CC0).

    python3 tools/music.py <folder> [name ...] [--wav <folder>]

The folder holds, unpacked, what README.md credits: the Virtuosity Drums and the strings, flute and
zither of Versilian Studios as the npm packages kition-resource-instruments-*, and the samples of
Sonic Pi as supersonic-scsynth-samples. With --wav it writes the whole piece and its layers as sound
files instead, with an end to it, to listen to.

A tune is two layers that run together: what always plays and what joins when the player boosts or
drifts long (jukebox.js). It starts with a run-up, and loops from there on. Time is counted in
sixteenths. Needs ffmpeg, numpy, numba, scipy, soundfile and pedalboard, and a minute for each tune.
"""
import glob,json,re,subprocess,sys
from base64 import b64encode
from math import exp,pi,sin,tan
from pathlib import Path

import numpy as np
import pedalboard as pb
import soundfile as sf
from numba import njit
from scipy.signal import butter,oaconvolve,resample_poly

SR=44100
file=Path(__file__).resolve().parent.parent/'tunes.js'
db=lambda x:10**(x/20)

# ---- Notes. 'F#5:3 E5:3 -:2 | D5:8' is a tune: name, octave and length in sixteenths, - is a rest and
# a bar line only helps to read. A note here is (start, length, key, how loud).
NAMES={n:i for i,n in enumerate('C C# D D# E F F# G G# A A# B'.split())}
key=lambda n:NAMES[n[:-1]]+12*(int(n[-1])+1)
def tune(text,at=0,loud=1.,up=0):
    out=[]
    for word in text.replace('|',' ').split():
        name,length=word.split(':');length=float(length)
        if name!='-':
            hard=name.endswith('!');out.append((at,length,key(name.rstrip('!'))+up,loud*(1.15 if hard else 1)))
        at+=length
    return out
moved=lambda notes,at=0,up=0,loud=1:[(s+at,l,k+up,v*loud) for s,l,k,v in notes]
# Chords: the bass note, and four voices that lie close to those of the chord before.
CHORDS={'Bm':('B1','B3 D4 F#4 A4'),'Bm9':('B1','A3 C#4 D4 F#4'),'Bm7':('B1','A3 B3 D4 F#4'),'G':('G1','B3 D4 F#4 A4'),'G9':('G1','A3 B3 D4 F#4'),'Em':('E2','G3 B3 D4 E4'),'Em9':('E2','G3 B3 D4 F#4'),
 'A':('A1','C#4 E4 A4 B4'),'A7':('A1','C#4 E4 G4 B4'),'Asus':('A1','B3 D4 E4 A4'),'F#m':('F#1','C#4 E4 F#4 A4'),'F#7':('F#1','A#3 C#4 E4 F#4'),'F#sus':('F#1','B3 C#4 E4 F#4'),
 'D':('D2','A3 D4 E4 F#4'),'D7':('D2','A3 C4 E4 F#4'),'Am7':('A1','A3 C4 E4 G4'),'Dadd':('D2','A3 D4 E4 F#4')}
CHORDS={n:(key(b),[key(v) for v in vs.split()]) for n,(b,vs) in CHORDS.items()}

# ---- A synthesiser: some saws or pulses that are a little out of tune with each other, a filter that
# closes, and an envelope. Everything that changes slowly is worked out every 16 samples.
@njit(cache=True,fastmath=True)
def step_of(ph,dt):                                                 # smooths the edge of a saw
    if ph<dt:x=ph/dt;return x+x-x*x-1.
    if ph>1.-dt:x=(ph-1.)/dt;return x*x+x+x+1.
    return 0.
@njit(cache=True,fastmath=True)
def voices(out,start,hold,freq,before,vel,n,detune,wide,pulse,A,D,S,R,cut,env,fd,fs,track,q,vib,vibat,glide,sub,air,drive,seed):
    rnd=seed*7919+1
    for k in range(len(start)):
        ph=np.empty(n+1);gl=np.empty(n);gr=np.empty(n);det=np.empty(n)
        for j in range(n+1):rnd=(rnd*1103515245+12345)%2147483648;ph[j]=rnd/2147483648
        for j in range(n):
            x=2*j/(n-1)-1 if n>1 else 0.;det[j]=2.**(detune*x/1200);side=x*wide*(1 if j%2 else -1);gl[j]=np.sqrt(.5*(1-side))/np.sqrt(n);gr[j]=np.sqrt(.5*(1+side))/np.sqrt(n)
        z=np.zeros((2,4));h=hold[k];total=h+int(R*6*SR);f1,f0=freq[k],before[k];e=0.;last=0.;level=0.;i0=start[k];i=0;x_=0.
        while i<total:
            t=i/SR
            if i<h:
                level=t/A if t<A else S+(1-S)*np.exp(-(t-A)/D);last=level
            else:level=last*np.exp(-(i-h)/SR/R)
            f=f1
            if glide>0 and f0>0:f=f1*(f0/f1)**np.exp(-t/glide)
            if vib>0 and t>vibat:f*=1+vib*min(1.,(t-vibat)/.25)*np.sin(2*np.pi*5.7*t)
            fc=min(17000.,(cut+env*vel[k]*(fs+(1-fs)*np.exp(-t/fd)))*(f1/262.)**track);g=np.tan(np.pi*fc/SR);kq=2-1.9*q;a1=1/(1+g*(g+kq));a2=g*a1;a3=g*a2;b1=1/(1+g*(g+1.7));b2=g*b1;b3=g*b2
            step=(level-e)/16;dt0=f/SR
            for m in range(16):
                e+=step;l=0.;r=0.
                for j in range(n):
                    dt=dt0*det[j];ph[j]+=dt
                    if ph[j]>=1:ph[j]-=1
                    s=2*ph[j]-1-step_of(ph[j],dt)
                    if pulse>0:
                        p=ph[j]+pulse
                        if p>=1:p-=1
                        s-=2*p-1-step_of(p,dt)
                    l+=s*gl[j];r+=s*gr[j]
                if sub>0:
                    ph[n]+=dt0*.5
                    if ph[n]>=1:ph[n]-=1
                    s=sub*np.sin(2*np.pi*ph[n]*2)*.9;l+=s;r+=s
                if air>0:rnd=(rnd*1103515245+12345)%2147483648;s=air*(rnd/1073741824-1);l+=s;r-=s
                for c in range(2):
                    x=l if c==0 else r
                    v3=x-z[c,1];v1=a1*z[c,0]+a2*v3;v2=z[c,1]+a2*z[c,0]+a3*v3;z[c,0]=2*v1-z[c,0];z[c,1]=2*v2-z[c,1]
                    v3=v2-z[c,3];v1=b1*z[c,2]+b2*v3;v2=z[c,3]+b2*z[c,2]+b3*v3;z[c,2]=2*v1-z[c,2];z[c,3]=2*v2-z[c,3]
                    if drive>0:v2=np.tanh(v2*(1+3*drive))/(1+1.4*drive)
                    at=i0+i+m
                    if 0<=at<len(out):out[at,c]+=v2*e*vel[k]
            i+=16
# An electric piano or a bell: a sine that another one bends, and a tine that rings off fast.
@njit(cache=True,fastmath=True)
def tines(out,start,hold,freq,vel,index,ratio,tine,D,R,wide):
    for k in range(len(start)):
        f,v,h=freq[k],vel[k],hold[k];d=D*(330./f)**.45;n=h+int(6*R*SR);last=0.
        for i in range(n):
            at=start[k]+i
            if at>=len(out):break
            t=i/SR;e=min(1.,t/.002)*np.exp(-t/d)
            if i<h:last=e
            else:e=last*np.exp(-(i-h)/SR/R)
            if at<0:continue
            for c in range(2):
                w=2*np.pi*f*(1+(.0009 if c else -.0009)*wide)*t;m=index*v*np.exp(-t/(d*.45))*np.sin(w*ratio);s=np.sin(w+m)+tine*v*np.exp(-t/.06)*np.sin(w+.8*np.sin(w*14.))
                out[at,c]+=s*e*v*.5

# One string of a guitar, note after note: picked, or only stopped somewhere else (pick 0) while it rings.
@njit(cache=True,fastmath=True)
def pluck(out,start,end,freq,pick,vel,ring,bend,vib,soft,seed):
    L=4096;buf=np.zeros(L);w=0;y1=0.;rnd=seed*7919+1;k=-1;f=freq[0];left=0;e1=0.;since=0;wait=np.zeros(L);nw=1
    for i in range(max(0,start[0]),min(len(out),end[-1]+int(.4*SR))):
        while k+1<len(start) and i>=start[k+1]:
            k+=1;since=0
            if pick[k]>0:left=int(SR/freq[k]);nw=max(1,int(.13*left));f=freq[k]*2.**(-bend[k]/12)
        to=freq[k]
        if vib>0 and since>.18*SR:to*=1+vib*min(1.,(since/SR-.18)/.2)*np.sin(2*np.pi*5.4*since/SR)
        f+=(to-f)*(.0032 if bend[k]==0 else .0007);T=ring[k] if i<end[k] else .05;D=SR/f-soft;r=w-D+L;j=int(r);p=r-j
        a,b,c,d=buf[(j-1)%L],buf[j%L],buf[(j+1)%L],buf[(j+2)%L];y=b+.5*p*(c-a+p*(2*a-5*b+4*c-d+p*(3*(b-c)+d-a)))
        x=0.
        if left>0:rnd=(rnd*1103515245+12345)%2147483648;e1+=(.25+.6*vel[k])*(rnd/1073741824-1-e1);x=e1*vel[k];left-=1
        wait[w]=x;x-=wait[(w-nw)%L] if since>=0 else 0.;v=.001**(1/(f*T))*((1-soft)*y+soft*y1)+x;y1=y;buf[w]=v;out[i]+=v;w=(w+1)%L;since+=1
def amp(x,push,top=4600,bite=5):
    """Through a pedal, a tube amplifier and the cabinet, four times as fine so that nothing folds back."""
    y=cut(x[:,None],115);y=y+1.6*cut(y,480,1500,1);y=y[:,0]/np.percentile(abs(y[abs(y)>1e-5]),97) if abs(y).max()>1e-5 else y[:,0]
    y=resample_poly(y,4,1);y=np.tanh(push*y);y=np.tanh(1.7*(y+.18))-np.tanh(1.7*.18);y=resample_poly(y,1,4)[:len(x)]
    return fx(np.stack([y,y],1),pb.HighpassFilter(85),pb.PeakFilter(115,2.5,.9),pb.PeakFilter(420,-4.5,.8),pb.PeakFilter(2500,bite,.9),pb.LowpassFilter(top),pb.LowpassFilter(top*1.15),pb.LowpassFilter(top*1.3))

class Tune:
    """What the instruments below play into: one stereo track for each, bars of 16 sixteenths."""
    def __init__(self,bpm,bars,lead=0,tail=6.):
        self.step=60/bpm/4;self.lead=lead;self.bars=bars;self.n=int((lead+bars*16)*self.step*SR+tail*SR);self.tracks={};self.notes={};self.seed=1
    def at(self,s):return int(round((s+self.lead)*self.step*SR))
    def track(self,name,notes=()):self.notes.setdefault(name,[]).extend(notes);return self.tracks.setdefault(name,np.zeros((self.n,2)))
    def synth(self,name,notes,loose=0,legato=.96,**p):
        """Notes on a synthesiser; see `voices` for what can be set."""
        q=dict(n=1,detune=0,wide=0,pulse=0,A=.004,D=.3,S=.7,R=.06,cut=800,env=2000,fd=.2,fs=.2,track=.4,q=.2,vib=0,vibat=.25,glide=0,sub=0,air=0,drive=0);q.update(p);notes=sorted(notes);self.seed+=1
        rng=np.random.default_rng(self.seed);s=np.array([self.at(a)+int(loose*SR*rng.normal()) for a,*_ in notes]);h=np.array([max(1,int(l*legato*self.step*SR)) for _,l,*_ in notes]);f=np.array([440*2**((k-69)/12) for *_,k,_ in notes]);v=np.array([x[3]*(1+.05*rng.normal()) for x in notes])
        # A glide starts from the note before, if that one ran into this.
        b=np.zeros(len(f))
        if q['glide']:
            for i in range(1,len(f)):
                if notes[i][0]-notes[i-1][0]-notes[i-1][1]<.6:b[i]=f[i-1]
        voices(self.track(name,notes),s,h,f,b,v,*[q[x] if x=='n' else float(q[x]) for x in('n','detune','wide','pulse','A','D','S','R','cut','env','fd','fs','track','q','vib','vibat','glide','sub','air','drive')],self.seed)
    def piano(self,name,notes,loose=0,legato=.95,index=1.6,ratio=1.,tine=.5,D=1.6,R=.09,wide=1.):
        notes=sorted(notes);self.seed+=1;rng=np.random.default_rng(self.seed)
        tines(self.track(name,notes),np.array([self.at(a)+int(loose*SR*rng.normal()) for a,*_ in notes]),np.array([max(1,int(l*legato*self.step*SR)) for _,l,*_ in notes]),np.array([440*2**((k-69)/12) for *_,k,_ in notes]),np.array([x[3]*(1+.06*rng.normal()) for x in notes]),index,ratio,tine,D,R,wide)
    def sampled(self,name,kit,notes,loose=0,legato=1.,R=.12,A=0.):
        """Notes on a recorded instrument, each so much early as its tone takes to speak."""
        out=self.track(name,notes);notes=sorted(notes);self.seed+=1;rng=np.random.default_rng(self.seed)
        for a,l,k,v in notes:
            far=lambda z:abs(z['root']-k)*2+abs(z.get('velocity',1)-v);best=min(map(far,kit[1]));near=[z for z in kit[1] if far(z)<=best];z=near[int(rng.integers(len(near)))];x=kit[0][z['start']:z['end']];speed=2**((k-z['root'])/12)
            early=int(min(.13,z['late']/speed)*SR);n=int(l*legato*self.step*SR)+early+int(R*5*SR);y=pitched(x,speed*kit[2]/SR,n,*(z['loop'][0]-z['start'],z['loop'][1]-z['start']) if 'loop' in z else (0,0))
            e=np.ones(len(y));h=early+int(l*legato*self.step*SR)
            if h<len(y):e[h:]=np.exp(-np.arange(len(y)-h)/SR/R)
            if A:m=min(len(e),int(A*SR));e[:m]*=np.linspace(0,1,m)
            add(out,self.at(a)-early+int(loose*SR*rng.normal()),y*e[:,None]*v*z.get('gain',.5)*(1+.06*rng.normal()))
    def guitar(self,name,strings,mute=.13,ring=5.,soft=.32,push=9.,lead=False,**tone):
        """A list of notes for every string, through one amplifier. A note quieter than .5 is muted with the
        palm. A lead is one string: runs are only picked on every other note, long notes are bent and shake."""
        x=np.zeros(self.n)
        for notes in strings:
            notes=sorted(notes);self.notes.setdefault(name,[]).extend(notes);self.seed+=1;rng=np.random.default_rng(self.seed);v=np.array([n[3] for n in notes]);s=np.array([self.at(n[0])+int(.0025*SR*rng.normal()) for n in notes]);long=np.array([n[1]>=4 for n in notes])
            pick=np.array([1. if not lead or i==0 or l>=2 or a%2==0 or notes[i-1][0]+notes[i-1][1]<a else 0. for i,(a,l,*_) in enumerate(notes)])
            pluck(x,s,s+np.array([int(n[1]*(.97 if n[3]>=.5 else .7)*self.step*SR) for n in notes]),np.array([440*2**((n[2]-69)/12) for n in notes]),pick,v,np.where(v<.5,mute,ring),np.where(long&lead,2.,0.),.012*lead,soft,self.seed)
        self.track(name)[:]+=amp(x,push,**tone)
    def drum(self,name,hit,places,loud=1.,vary=.06,late=0):
        """A hit at each of `places`: (start, how loud)."""
        out=self.track(name);self.seed+=1;rng=np.random.default_rng(self.seed)
        for a,v in places:
            x=hit[int(rng.integers(len(hit)))] if isinstance(hit,list) else hit;add(out,self.at(a)+int(late*SR),x*loud*v*(1+vary*rng.normal()))
def add(out,at,x):
    a,b=max(0,at),min(len(out),at+len(x))
    if b>a:out[a:b]+=x[a-at:b-at]
@njit(cache=True,fastmath=True)
def pitched(x,rate,n,l0,l1):
    y=np.zeros((n,2));p=0.
    for i in range(n):
        j=int(p)
        if l1>l0 and j>=l1:p-=l1-l0;j=int(p)
        if j+2>=len(x):break
        f=p-j;a=x[j-1] if j>0 else x[j];b,c,d=x[j],x[j+1],x[j+2]
        for k in range(2):y[i,k]=b[k]+.5*f*(c[k]-a[k]+f*(2*a[k]-5*b[k]+4*c[k]-d[k]+f*(3*(b[k]-c[k])+d[k]-a[k])))
        p+=rate
    return y

# ---- Rooms and echoes.
def room(seconds,dark=.5,early=.012,seed=5,low=220):
    """The sound of a hall: noise that dies out, the high of it first."""
    rng=np.random.default_rng(seed);n=int(seconds*1.3*SR);t=np.arange(n)/SR;out=np.zeros((n,2))
    for lo,hi,k in((low,700,1.1),(700,2200,1.),(2200,5500,.8-.35*dark),(5500,11000,.55-.38*dark)):
        s=butter(2,[lo,hi],'band',fs=SR,output='sos');out+=filtered(s,rng.normal(size=(n,2)))*np.exp(-6.9*t/(seconds*k))[:,None]*(1 if hi<5000 else .8)
    out*=np.minimum(1,t/early)[:,None];return out/np.sqrt((out**2).sum()/2)
def echoes(x,step,back=.42,dark=3200,n=7):
    """From left to right and back, each a little darker."""
    out=np.zeros_like(x);y=x.mean(1,keepdims=True)*[1,0];d=int(step*SR);s=butter(1,dark,'low',fs=SR,output='sos');h=butter(1,260,'high',fs=SR,output='sos')
    for i in range(1,n+1):
        y=filtered(np.vstack([s,h]),y)[:,::-1]*back;at=i*d
        if at<len(x):out[at:]+=y[:len(x)-at]/back
    return out
@njit(cache=True,fastmath=True)
def filtered(sos,x):
    y=x.copy()
    for s in range(len(sos)):
        b0,b1,b2,_,a1,a2=sos[s]
        for c in range(x.shape[1]):
            p=q=0.
            for i in range(len(x)):v=y[i,c]+1e-30;o=b0*v+p;p=b1*v-a1*o+q;q=b2*v-a2*o;y[i,c]=o
    return y
def cut(x,low=None,high=None,order=2):
    if low:x=filtered(butter(order,low,'high',fs=SR,output='sos'),x)
    if high:x=filtered(butter(order,high,'low',fs=SR,output='sos'),x)
    return x
def fx(x,*chain):return pb.Pedalboard(list(chain))(x.T.astype(np.float32),SR).T.astype(float)

# ---- Recordings.
def load(path,sr=SR):
    raw=subprocess.run(['ffmpeg','-v','error','-i',path,'-f','f32le','-ac','2','-ar',str(sr),'-'],capture_output=True,check=True).stdout;return np.frombuffer(raw,np.float32).reshape(-1,2).astype(float)
class Shelf:
    def __init__(self,folder):self.folder=folder;self.kits={};self.hits={}
    def find(self,name):return sorted(glob.glob(f'{self.folder}/**/{name}',recursive=True))
    def kit(self,name,files=None,seconds=4.):
        """An instrument: its sound, the zones in it, and the rate. `files` makes one of single notes, named
        like horn_C#2_v1.wav an octave too low, as those of the VSCO orchestra are."""
        if name not in self.kits:
            if files:
                x,zones,sr,n=[],[],SR,0
                for f in self.find(files):
                    y=load(f)[:int(seconds*SR)];m=re.search(r'_([A-G]#?\d)_v(\d)',f);y*=np.linspace(1,0,len(y))[:,None]**.3;x.append(y);zones.append(dict(root=key(m[1])+12,velocity=int(m[2])/3,start=n,end=n+len(y),gain=.09/np.sqrt((y[:SR]**2).mean())));n+=len(y)
                x=np.concatenate(x)
            else:j=self.find(name+'.json')[0];x,zones,sr=load(j[:-5]+'.opus',48000),json.load(open(j))['zones'],48000
            for z in zones:e=abs(x[z['start']:z['start']+sr//2]).max(1);e=np.sqrt(np.convolve(e*e,np.ones(192)/192,'same'));z['late']=int(np.argmax(e>.5*e.max()))/sr
            self.kits[name]=x,zones,sr
        return self.kits[name]
    def hit(self,name):
        if name not in self.hits:x=load(self.find(name+'.flac')[0]);self.hits[name]=x/abs(x).max()
        return self.hits[name]
    def drums(self,pitch,loud=1.):
        """All takes of one of the Virtuosity Drums at the nearest loudness."""
        x,zones,sr=self.kit('acousticDrums');z=[z for z in zones if z['pitch']==pitch];v=min({a['velocity'] for a in z},key=lambda v:abs(v-loud));out=[]
        for a in z:
            if a['velocity']==v:y=pitched(x[a['start']:a['end']],sr/SR,int((a['end']-a['start'])*SR/sr),0,0);out.append(y/abs(y).max())
        return out

# ---- Drums that are made here.
def kick(low=49,seconds=.34):
    n=int(seconds*SR);t=np.arange(n)/SR;f=low+(165-low)*np.exp(-t/.016)+38*np.exp(-t/.06);x=np.sin(2*pi*np.cumsum(f)/SR)*np.exp(-np.maximum(0,t-.05)/.085)*np.minimum(1,t/.0008);rng=np.random.default_rng(3)
    x=np.tanh(1.9*x)/np.tanh(1.9)+.24*cut(rng.normal(size=(n,1)),2400,9000)[:,0]*np.exp(-t/.0045);x[-400:]*=np.linspace(1,0,400);return np.stack([x,x],1)
def snap(seconds=.3,seed=0):
    """The body and the noise of an electronic snare."""
    rng=np.random.default_rng(seed);n=int(seconds*SR);t=np.arange(n)/SR;y=np.sin(2*pi*(188*t+3.4*np.exp(-t/.02)))*np.exp(-t/.075)*.75+np.sin(2*pi*331*t)*np.exp(-t/.045)*.35
    return np.stack([y,y],1)+cut(rng.normal(size=(n,2)),1500,11000)*(np.exp(-t/.072)*.36)[:,None]
def clap(seed=0):
    rng=np.random.default_rng(seed);n=int(.36*SR);t=np.arange(n)/SR;e=sum(np.where(t>=d,np.exp(-(t-d)/.006),0) for d in(0,.0105,.021))+np.where(t>=.03,np.exp(-(t-.03)/.062),0)*.8
    return cut(rng.normal(size=(n,2))*.6+rng.normal(size=(n,1))*.6,900,8200)*e[:,None]*.55
def riser(seconds,seed=0,up=True):
    """Noise that climbs, or falls."""
    rng=np.random.default_rng(seed);n=int(seconds*SR);x=rng.normal(size=(n,2));out=np.zeros((n,2));t=np.linspace(0,1,n);t=t if up else 1-t;f=300*2**(5.2*t)
    z=np.zeros((2,2))
    @njit
    def run(x,f,out):
        for c in range(2):
            a=b=0.
            for i in range(len(x)):
                g=np.tan(np.pi*min(16000.,f[i])/SR);k=.5;a1=1/(1+g*(g+k));v3=x[i,c]-b;v1=a1*a+g*a1*v3;v2=b+g*a1*a+g*g*a1*v3;a=2*v1-a;b=2*v2-b;out[i,c]=k*v1
    run(x,f,out);return out*((t**2.2) if up else t**1.6)[:,None]*np.minimum(1,np.arange(n)/300)[:,None]
def boom():
    n=int(2.6*SR);t=np.arange(n)/SR;x=np.sin(2*pi*np.cumsum(36+52*np.exp(-t/.09))/SR)*np.exp(-t/.6);rng=np.random.default_rng(9)
    return (np.stack([x,x],1)+cut(rng.normal(size=(n,2)),60,1400)*np.exp(-t/.28)[:,None]*.35)*np.minimum(1,(n-1-np.arange(n))/SR/.5)[:,None]
def backward(x):y=x[::-1].copy();y[:2000]*=np.linspace(0,1,2000)[:,None];return y
grid=lambda pattern,at=0:[(at+i,int(c)/9) for i,c in enumerate(pattern) if c.isdigit()]

def loudness(x):
    """In LUFS (ITU-R BS.1770): what the ear makes of it, without the silences."""
    def bell(f,q,gain=None):                                         # a shelf above f, or a cut below it
        w=2*pi*f/SR;a=sin(w)/2/q;c=np.cos(w)
        if gain is None:b=np.array([(1+c)/2,-1-c,(1+c)/2,1+a,-2*c,1-a])
        else:A=10**(gain/40);r=2*A**.5*a;b=np.array([A*(A+1+(A-1)*c+r),-2*A*(A-1+(A+1)*c),A*(A+1+(A-1)*c-r),A+1-(A-1)*c+r,2*(A-1-(A+1)*c),A+1-(A-1)*c-r])
        return b/b[3]
    y=filtered(np.stack([bell(1500,.7071,4),bell(38,.5)]),x);e=np.concatenate([[0],np.cumsum((y*y).sum(1))]);n,h=int(.4*SR),int(.1*SR);p=(e[n::h]-e[:-n:h][:len(e[n::h])])/n;f=lambda p:-.691+10*np.log10(p.mean()+1e-12)
    p=p[-.691+10*np.log10(p+1e-12)>-70]
    if len(p):p=p[-.691+10*np.log10(p)>f(p)-10]
    return f(p) if len(p) else -99.
def pump(n,beats,depth=.8,seconds=.2):
    """How far the kick pushes the others aside."""
    g=np.ones(n);m=int(seconds*1.5*SR);t=np.arange(m)/SR;dip=1-depth*np.exp(-(t/seconds)**1.7*3.2)*np.minimum(1,t/.002)
    for b in beats:
        a=max(0,b);e=min(n,b+m)
        if e>a:g[a:e]=np.minimum(g[a:e],dip[a-b:e-b])
    return g[:,None]
@njit(cache=True)
def reins(level,ceiling,ahead,back):
    """How far to hold back so that nothing goes over the ceiling: it sees `ahead` samples coming."""
    n=len(level);g=np.ones(n);hold=1.;low=np.ones(n)
    for i in range(n):low[i]=min(1.,ceiling/max(level[i],1e-9))
    k=1-np.exp(-1/back);best=1.;j=0;run=np.ones(n)
    for i in range(n-1,-1,-1):                                       # the lowest of the next `ahead`, as a slope
        best=min(low[i],best+(1.-best)*0+1./ahead*(1.-.0)*.35);run[i]=best
    for i in range(n):
        hold=run[i] if run[i]<hold else hold+(run[i]-hold)*k;g[i]=hold
    return g
def limit(x,ceiling=-1.2):return x*reins(abs(x).max(1),db(ceiling),int(.004*SR),.09*SR)[:,None]
def ride(t,moves):
    """Louder or softer in some bars: (from, to, dB)."""
    g=np.zeros(t.n)
    for a,b,v in moves:g[max(0,t.at(16*a)):max(0,t.at(16*b))]=v
    k=1500;c=np.cumsum(np.pad(g,(k//2+1,k-k//2-1),'edge'));g[:]=(c[k:]-c[:-k])[:t.n]/k if len(c)>=t.n+k else g;return db(g)[:,None]
def mix(t,desk,beats,wet):
    """Every track through its channel. desk: {track: {...}}, with how loud it is where it plays (level, in
    LUFS), what it leaves out below `low` and above `high`, how far it ducks for the kick, how much goes to
    the hall, the plate and the echo, and in which bars it is louder or softer (ride). Returns {layer: sound}."""
    out={};hall,plate=room(*wet['hall']),room(*wet['plate']);ducks={'wet':pump(t.n,beats,.45,.22)};t.levels={};t.ride=ride(t,wet.get('ride',()))
    for layer in('base','more'):
        dry=np.zeros((t.n,2));sends={k:np.zeros((t.n,2)) for k in('hall','plate','echo')}
        for name,c in desk.items():
            if name not in t.tracks or c.get('layer','base')!=layer:continue
            x=cut(t.tracks[name],c.get('low'),c.get('high'))
            if 'fx' in c:x=fx(x,*c['fx'])
            if 'width' in c:m=x.mean(1,keepdims=True);x=m+(x-m)*c['width']
            if 'pan' in c:x=x*[min(1,1-c['pan']),min(1,1+c['pan'])]
            if 'duck' in c:
                d=c['duck'];ducks.setdefault(d,pump(t.n,beats,*d));x=x*ducks[d]
            t.levels[name]=loudness(x);x*=db(c['level']-t.levels[name])
            if 'ride' in c:x=x*ride(t,c['ride'])
            dry+=x
            for k in sends:
                if c.get(k):sends[k]+=x*c[k]
        e=echoes(sends['echo'],3*t.step,*wet.get('echo',())) if sends['echo'].any() else np.zeros((t.n,2));sends['hall']+=e*.35
        if not dry.any():continue
        for s,r,low in((sends['hall'],hall,260),(sends['plate'],plate,320)):
            if s.any():s=cut(s,low);e=e+np.stack([oaconvolve(s[:,i],r[:,i])[:t.n] for i in(0,1)],1)
        out[layer]=dry+e*ducks['wet']
    return out
def master(layers,loud,moves=1):
    """Glue, a little warmth, and as loud as it should be without going over. What joins at speed keeps its
    place beside the rest."""
    x=fx(layers['base'],pb.HighpassFilter(27),pb.Compressor(-15,1.7,22,160),pb.PeakFilter(300,-1.2,.8),pb.HighShelfFilter(9000,.5,.7))*moves;g=1
    for _ in range(3):y=limit(np.tanh(x*g*.8)/.8);g*=db(loud-loudness(y))
    out={'base':limit(np.tanh(x*g*.8)/.8)}
    if 'more' in layers:out['more']=limit(fx(layers['more'],pb.HighpassFilter(60),pb.HighShelfFilter(8500,1.5,.7))*g,-3)
    return out

# ---- The theme of Yuna: A D E, up to F sharp. Every tune has it somewhere.
THEME='A4:2 D5:2 E5:2'
CHORUS=('F#5:3 E5:3 D5:2 E5:4 D5:2 B4:2 | D5:3 C#5:3 E5:10 | C#5:3 B4:3 A4:2 C#5:4 E5:2 C#5:2 | B4:3 D5:3 F#5:7 -:3 |'
 'G5:3 F#5:3 E5:2 F#5:4 E5:2 D5:2 | E5:3 F#5:3 A5!:10 | F#5:3 E5:3 D5:2 E5:4 F#5:2 E5:2 | D5:9 -:1 '+THEME+' |'
 'F#5:3 E5:3 D5:2 E5:4 D5:2 B4:2 | D5:3 C#5:3 E5:10 | C#5:3 B4:3 A#4:2 C#5:4 E5:2 F#5:2 | D5:3 E5:3 F#5:6 A5:4 |'
 'B5!:3 A5:3 F#5:2 A5:4 F#5:2 E5:2 | F#5:3 E5:3 C#5:2 E5:8 | ')
ENDS=('D5:3 C#5:3 B4:2 D5:4 C#5:2 A4:2 | B4:13 -:3','D5:3 E5:3 F#5:2 A5:4 B5:4 | B5!:14 -:2')
ROUND='G A F#m Bm Em A D D7 G A F#7 Bm G A Bm Bm'.split()
def beside(notes,chord,way,least=3):
    """A second voice: for every note the next one of its chord that lies above (way 1) or below (-1)."""
    out=[]
    for a,l,k,v in notes:
        pcs={x%12 for x in chord[min(len(chord)-1,int(a+l*.4)//16)][1][:4]};i=least
        while (k+way*i)%12 not in pcs:i+=1
        out.append((a,l,k+way*i,v))
    return out

def duel(t,shelf,end):
    """JUST US: one against one. 150 to the minute, so that every number of the countdown is two beats and
    the tune falls in on GO. 80 bars: a riff of 8 on the theme, a verse of 16, a climb of 8, the theme for 16,
    a rest of 8, a solo of 8 and the theme once more, which is about where a duel ends."""
    R,A,B,C,D,E,F,Z=(16*b for b in(0,8,24,32,48,56,64,80))
    song='G A F#m Bm Em F#m G A'.split()+'Bm9 Bm7 G9 G9 Em9 Em9 F#m A'.split()*2+'Em F#m G A Em F#m Am7 D7'.split()+ROUND+'G9 G9 F#m Bm Em Em9 Asus A'.split()+'Bm G D A Em G F#sus F#7'.split()+ROUND+(['D','D'] if end else ['G','A'])
    chord=[CHORDS[c] for c in song];part=lambda *p:[b for a,z in p for b in range(a//16,z//16)];bars=part((0,Z+(0 if end else 32)))
    riff,verse,climb,chorus,rest,solo=part((R,A))+([] if end else [80,81]),part((A,B)),part((B,C)),part((C,D),(F,Z)),part((D,E)),part((E,F));loud=riff+chorus+solo
    # ---- Drums. The kick is on every beat, but in the rest; before the theme falls in, everything holds its breath.
    k,s,c,h,o,g=[],[],[],[],[],[]
    for b in bars:
        n=16*b;i=(b-(8 if b<48 else 0))%8 if b<80 else b-80;gap=b in(31,63)
        if b in rest:
            if i>=4:k+=grid('9.........7.....',n);s+=grid('........9.......',n) if i<7 else grid('........9...5567',n)
            h+=grid('....3.......3...' if i<4 else '5.3.5.3.5.3.5.36',n);continue
        k+=grid('9...9...........' if gap else '9...9...9.......' if i==7 else '9...9...9...9..5' if i%4==3 else '9...9...9...9...',n)
        if b in climb:
            c+=grid('....9.......9...' if not gap else '....9...........',n);s+=grid({4:'9...9...9...9...',5:'9...9...9...9.9.',6:'8.8.8.8.8.8.8.8.'}.get(i,''),n) if not gap else grid('99999999....6789',n)
        else:s+=grid('....9.......9.9.' if i==7 else '....9..2....9...',n) if not gap else grid('....9.......6789',n);c+=grid('....9.......9...' if i<7 else '....9...........',n)
        if gap:continue
        if b in loud:h+=grid('6373637363736373',n);o+=grid('..9...9...9...9.',n)
        else:h+=grid('6253625362536253',n);o+=grid('..6...6...6...6.' if b>=16 else '..............6.',n)
        g+=grid('.......3..2.....' if b%2 else '..........2....3',n)
    beats=[t.at(a) for a,_ in k if a%4==0]
    t.drum('kick',kick(),k);t.drum('punch',shelf.hit('bd_haus'),k)
    t.drum('snare',snap(),s,.85);t.drum('snare',shelf.drums(38,1.),s,.75);t.drum('snare',shelf.drums(38,.28),g,.5);t.drum('clap',[clap(i) for i in range(4)],c)
    t.drum('hats',shelf.drums(42,.5),h,.5,.12);t.drum('hats',shelf.hit('hat_cab'),h,.2,.1);t.drum('open',shelf.drums(46,.5),o,.42,.08)
    toms={'h':50,'i':48,'m':47,'l':45,'f':43,'g':41}
    for b,fill in((7,'........hhiillff'),(15,'........h.i.l.f.'),(23,'........hhiimmgg'),(39,'........h.hii.ll'),(47,'........hhiimmgg'),(55,'hhh.iii.mmm.lfgg'),(71,'........h.i.l.fg'),(79,'........hhiimmff')):
        for i,x in enumerate(fill):
            if x in toms:t.drum('toms',shelf.drums(toms[x],1.),[(16*b+i,.75+.25*(i%4==0))])
    # What leads up to a new part, and what falls in with it.
    for a,v in((R,1),(A,.7),(16*16,.6),(B,.8),(C,1),(40*16,.7),(D,.9),(E,.9),(F,1),(72*16,.75),(Z,1)):
        t.drum('crash',shelf.drums(49,1.),[(a,v)])
        if a:x=backward(shelf.drums(49,.75)[0][:int(1.2*SR)]);add(t.track('sweep'),t.at(a)-len(x),x*.6*v)
    for a,n in((C,40),(F,40),(B,16),(A,8),(Z,16)):x=riser(n*t.step);add(t.track('sweep'),t.at(a)-len(x),x)
    for a in(R,C,D,F)+((Z,) if end else ()):add(t.track('boom'),t.at(a),boom());add(t.track('sweep'),t.at(a),riser(3.2,4,False)*.4)
    # ---- The bass: sixteenths on one note in the verse, up and down an octave under the theme.
    low=[]
    for b in bars:
        r=chord[b][0];n=16*b;r=r if r>=30 else r+12;to=chord[(b+1)%len(chord)][0];near=to-1 if to>r else to+2 if to<r-2 else to+1 if to<r else r;i=b%8
        if b in rest:low+=[(n,15.5,r,.9)] if i<4 else [(n,9,r,.9),(n+10,3.6,r,.85),(n+14,1.8,near,.8)];continue
        if b in(31,63):low+=[(n+i,1,r,.9) for i in range(0,8)];continue
        if b in verse:pat=[(1,1,0,.7),(2,1,0,.95),(3,1,0,.75),(5,1,0,.7),(6,1.4,12,.9),(7,1,0,.75),(9,1,0,.7),(10,1,0,.95),(11,1,7,.8),(13,1,0,.7),(14,1.4,12,.9),(15,1,None if b%2 else 0,.8)]
        elif b in climb:pat=[(i_,1.6,0,.75+.03*i) for i_ in range(0,16,2)]
        elif b in riff or b in solo:pat=[(x,1,12 if x%4==2 else 0,.95 if x%4==2 else .72) for x in range(16) if x%4]+[(0,1,0,.8)]
        else:pat=[(0,1.6,0,.85),(2,1.7,12,1),(4,1.2,0,.8),(6,1.7,12,1),(7,1,0,.7),(8,1.6,0,.85),(10,1.7,12,1),(11,1,0,.7),(12,1.2,0,.8),(14,1.2,12,1),(15,1,None,.85)]
        low+=[(n+a,l,near if u is None else r+u,v) for a,l,u,v in pat]
    t.synth('bass',low,n=2,detune=7,A=.002,D=.16,S=.55,R=.03,cut=190,env=2600,fd=.085,fs=.17,track=.25,q=.34,drive=.6,legato=.86)
    t.synth('sub',[(a,l,k if k<42 else k-12,v) for a,l,k,v in low],n=1,A=.003,D=.4,S=.9,R=.03,cut=150,env=60,track=.1,q=0,sub=1.,legato=.86)
    # ---- Chords: short and turning in the verse with an electric piano under them, wide saws with the theme.
    stab,keys,wide,pad=[],[],[],[]
    for b in bars:
        n=16*b;v=chord[b][1]
        if b in verse:
            for a in((0,3,6,10,13) if b%2==0 else (0,3,6,12)):stab+=[(n+a,1.4,k,.7+.3*(a==0)) for k in v]
            keys+=[(n+a,l,k,q) for a,l,q in((0,5,.75),(6,6,.6),(14,2,.5)) for k in v]
        if b in climb:wide+=[(n+i,1.4,k,.5+.055*(b%8)) for i in range(0,16 if b!=31 else 8,2) for k in v];keys+=[(n,15,k,.7) for k in v]
        if b in chorus:wide+=[(n+a,l,k,q) for a,l,q in((0,2.8,1),(3,2.8,.85),(6,3.6,.95),(10,2.8,.85),(13,2.8,.9)) for k in v+[v[1]+12]];keys+=[(n+a,3,k+12,.6) for a in(0,6,12) for k in v[1:]]
        if b in solo:wide+=[(n+a,1.6,k,.85) for a in((0,3,6,8,11,14) if b!=63 else (0,3,6)) for k in v]
        if b in riff:wide+=[(n+a,1.5,k,.8) for a in(0,6,8,14) for k in v]
        if b in rest:keys+=[(n+a,8,k,.62-.03*i) for a in(0,8) for i,k in enumerate(v)]
        if b in chorus+rest+climb+riff:pad+=[(n,16,k,.8) for k in v]
    if end:wide+=[(Z,16,k,1) for k in chord[80][1]+[74,78]];keys+=[(Z,28,k,.8) for k in chord[80][1]+[74]];pad+=[(Z,20,k,.9) for k in chord[80][1]+[74]];low_=[(Z,20,26,1)];t.synth('bass',low_,n=2,detune=7,A=.002,D=.8,S=.4,R=.4,cut=160,env=1200,fd=.3,fs=.2,track=.25,q=.3,drive=.6);t.synth('sub',[(Z,18,38,1)],n=1,A=.003,D=1.5,S=.4,R=.3,cut=150,env=60,track=.1,q=0,sub=1.)
    t.synth('stab',stab,n=5,detune=13,wide=.8,A=.002,D=.11,S=.25,R=.07,cut=520,env=4200,fd=.07,fs=.12,q=.3)
    t.synth('wide',wide,n=7,detune=17,wide=1,A=.003,D=.5,S=.8,R=.07,cut=1900,env=6500,fd=.2,fs=.45,q=.12)
    t.piano('keys',keys,.004);t.synth('pad',pad,n=5,detune=11,wide=1,A=.16,D=1,S=.9,R=.35,cut=1300,env=900,fd=1,fs=1,q=.05,legato=1)
    # A line that keeps turning on the chord; it opens up in the course of the verse.
    for b in verse+solo:
        v=chord[b][1];i=b%8 if b in solo else b-8
        t.synth('turn',[(16*b+x,1,v[j]+12*u,.62+.38*(x%4==0)-.12*(x%2)) for x,(j,u) in enumerate([(3,0),(1,0),(2,0),(1,0),(0,1),(1,0),(2,0),(1,0),(3,0),(1,0),(2,0),(1,0),(1,1),(2,0),(0,1),(3,0)]) if b!=63 or x<8],n=2,detune=9,wide=.7,pulse=.32,A=.001,D=.09,S=.08,R=.06,cut=500+60*i,env=2200+380*i,fd=.055,fs=.05,q=.4)
    # ---- Melodies. The riff is the theme with every note struck twice.
    hook=tune('F#5:1 F#5:1 -:1 E5:1 E5:1 -:1 D5:1 D5:1 E5!:2 E5:1 E5:1 D5:1 -:1 B4:2 | D5:1 D5:1 -:1 C#5:1 C#5:1 -:1 E5:1 E5:1 E5!:5 -:3 | C#5:1 C#5:1 -:1 B4:1 B4:1 -:1 A4:1 A4:1 C#5!:2 C#5:1 C#5:1 E5:1 -:1 C#5:2 | B4:1 B4:1 -:1 D5:1 D5:1 -:1 F#5:1 F#5:1 F#5!:5 -:3 |'
     'G5:1 G5:1 -:1 F#5:1 F#5:1 -:1 E5:1 E5:1 F#5!:2 F#5:1 F#5:1 E5:1 -:1 D5:2 | E5:1 E5:1 -:1 F#5:1 F#5:1 -:1 A5:1 A5:1 A5!:5 -:3 | B5:1 B5:1 -:1 A5:1 A5:1 -:1 G5:1 G5:1 A5!:2 A5:1 A5:1 B5:1 -:1 D6:2 | C#6!:4 B5:2 A5:2 E5:1 F#5:1 A5:1 B5:1 C#6:1 B5:1 A5:1 E5:1')
    if not end:hook+=[x for x in moved(hook,Z) if x[0]<Z+32]
    t.synth('riff',hook,.001,n=5,detune=12,wide=.6,A=.002,D=.16,S=.6,R=.05,cut=1200,env=6200,fd=.1,fs=.35,q=.22,drive=.15);t.synth('riff',moved(hook,up=-12,loud=.7),.001,n=3,detune=9,wide=.3,pulse=.5,A=.002,D=.16,S=.6,R=.05,cut=900,env=3800,fd=.1,fs=.3,q=.2)
    t.piano('bell',moved(hook,up=12,loud=.7),index=1.1,ratio=3.5,tine=.2,D=.4,R=.12)
    verse_='-:4 F#4:2 A4:2 B4:3 A4:3 F#4:2 | A4:6 B4:2 D5:7 -:1 | -:4 F#4:2 A4:2 B4:3 D5:3 E5:2 | D5:6 B4:2 A4:7 -:1 | -:4 G4:2 B4:2 D5:3 E5:3 D5:2 | F#5:6 E5:2 D5:7 -:1 |'
    calm=tune(verse_+'C#5:6 B4:2 A4:4 C#5:4 | E5:11 -:5',A)+tune(verse_+'C#5:6 D5:2 E5:8 | C#5:4 E5:4 A5:7 -:1',16*16)
    t.synth('soft',calm,.003,n=2,detune=6,wide=.3,pulse=.5,A=.01,D=.4,S=.75,R=.1,cut=900,env=2600,fd=.3,fs=.5,q=.15,vib=.006,vibat=.22,glide=.03)
    t.sampled('flute',shelf.kit('flute'),moved([x for x in calm if x[0]>=16*16],up=12,loud=.8),.004)
    rise=tune('G4:6 A4:2 B4:8 | A4:6 B4:2 C#5:8 | B4:6 C#5:2 D5:8 | C#5:6 D5:2 E5:8 | E5:6 F#5:2 G5:8 | F#5:6 E5:2 C#5:8 | E5:6 D5:2 C5:8 | D5:4 F#5:4 '+' -:2 '+THEME,B)
    t.synth('soft',rise,.003,n=3,detune=9,wide=.4,A=.008,D=.4,S=.8,R=.1,cut=1100,env=3400,fd=.4,fs=.6,q=.15,vib=.006,vibat=.22,glide=.03)
    one,two=tune(CHORUS+ENDS[0],C),tune(CHORUS+ENDS[1],F);lead=one+two;up=tune('-:10 '+THEME,E+7*16)
    t.synth('lead',lead+up,.002,n=3,detune=8,wide=.25,A=.004,D=.5,S=.82,R=.11,cut=1500,env=5200,fd=.5,fs=.6,q=.18,vib=.008,vibat=.2,glide=.022,drive=.25)
    t.synth('lead',moved(lead+up,up=-12,loud=.5),n=2,detune=10,pulse=.4,A=.004,D=.4,S=.8,R=.1,cut=1000,env=2600,fd=.4,fs=.5,q=.1,vib=.006,glide=.022)
    t.piano('bell',moved(lead,up=12,loud=.75),index=1.1,ratio=3.5,tine=.2,D=.55,R=.2)
    t.synth('under',beside(two,chord,-1),.003,n=3,detune=9,wide=.7,A=.006,D=.5,S=.8,R=.1,cut=1100,env=3200,fd=.5,fs=.6,q=.12,vib=.006,glide=.025)
    t.sampled('flute',shelf.kit('flute'),moved(two,up=12,loud=.75),.004)
    run=('B4:1 D5:1 F#5:1 B5:1 A5:2 F#5:2 E5:1 F#5:1 E5:1 D5:1 F#5:4 | D5:1 G5:1 B5:1 A5:1 G5:2 F#5:2 D5:1 E5:1 F#5:1 A5:1 B5:4 | A5:3 F#5:3 D5:2 E5:1 F#5:1 A5:1 F#5:1 E5:2 D5:2 | C#5:3 E5:3 A5:10 |'
     'G5:1 F#5:1 E5:1 D5:1 E5:2 G5:2 B5:1 A5:1 G5:1 F#5:1 G5:4 | B5:3 A5:3 G5:2 F#5:1 G5:1 A5:1 B5:1 D6:4 | C#6:6 B5:6 F#5:4 | A#5:3 C#6:5 -:8')
    t.guitar('solo',[tune(run,E)],lead=True,push=14,ring=9,soft=.2,top=5200,bite=6)
    # The zither answers where the theme holds its breath, and plays with the flute in the rest.
    answer={1:'E6:1 C#6:1 B5:1 A5:1 E5:1 A5:1 C#6:1 E6:1',3:'-:2 F#6:1 D6:1 B5:1 A5:1 F#5:1 A5:1',5:'A6:1 E6:1 C#6:1 B5:1 A5:1 C#6:1 E6:1 A6:1',7:'A5:1 C6:1 D6:1 F#6:1',9:'E6:1 C#6:1 B5:1 A5:1 E5:1 A5:1 C#6:1 E6:1',13:'C#6:1 A5:1 E5:1 A5:1 C#6:1 E6:1 A6:1 E6:1'}
    koto=[x for a in(C,F) for b,w in answer.items() for x in tune(w,a+16*b+8,.8)]+[x for a in((R,) if end else (R,Z)) for b,w in((1,'E6:1 C#6:1 A5:1'),(3,'F#6:1 D6:1 B5:1'),(5,'A6:1 F#6:1 C#6:1')) for x in tune(w,a+16*b+13,.8) if x[0]<Z+32]
    for b in rest:koto+=[(16*b+i*2,3,chord[b][1][j]+12*u,.6+.25*(i==0)) for i,(j,u) in enumerate([(0,0),(2,0),(3,0),(1,1),(2,1),(1,1),(3,0),(2,0)])]
    if end:koto+=tune('D5:1 F#5:1 A5:1 D6:1 E6:1 F#6:1 A6:8',Z+4,.8)
    t.sampled('koto',shelf.kit('zither'),koto,.003,2.5,R=.35)
    slow=tune('F#5:8 E5:4 D5:4 | E5:6 D5:2 B4:8 | C#5:8 B4:4 A4:4 | B4:6 D5:2 F#5:8 | G5:8 F#5:4 E5:4 | F#5:6 E5:2 D5:8 | E5:6 F#5:2 A5:8 | A5:12 -:4',D)
    t.sampled('song',shelf.kit('flute'),slow,.006,R=.2);t.synth('air',moved(slow,up=12),n=3,detune=8,wide=.5,A=.05,D=.5,S=.8,R=.2,cut=900,env=1300,fd=.5,fs=.7,q=.1,vib=.006,vibat=.3,glide=.04)
    # The orchestra: a slow line under the theme, short strokes in the climb, horns when it comes back.
    line=tune('B4:16 | A4:8 C#5:8 | C#5:8 A4:8 | B4:8 D5:8 | B4:16 | C#5:8 E5:8 | D5:16 | C5:16 | B4:16 | A4:8 C#5:8 | C#5:16 | D5:16 | D5:16 | C#5:16 | D5:16 | F#5:14')
    t.sampled('strings',shelf.kit('strings'),[x for a in(C,F) for x in moved(line,a,loud=.8)]+[x for a in(C,F) for x in moved(line,a,-12,.7)]+[(16*b,16,k,.7) for b in rest for k in chord[b][1][:3]]+[(Z,24,k,.9) for k in(50,57,62,66,69) if end],R=.25)
    bow=shelf.kit('spic','spic_*_v*_RR?.wav',1.2);horns=shelf.kit('horn','MOHorn_sus_*_v[23]_1.wav',4.5)
    t.sampled('strokes',bow,[(16*b+i,1.6,k,(.55+.06*(b%8))*(1.15 if i%4==0 else .85)) for b in climb for i in range(0,16 if b!=31 else 8,1 if b%8>=4 else 2) for k in(chord[b][0]+24,chord[b][1][1+i//2%3])],.004,R=.1)
    t.sampled('horns',horns,moved(tune('D4:16 | E4:16 | F#4:8 E4:8 | D4:8 F#4:8 | E4:16 | E4:8 A4:8 | F#4:16 | F#4:16 | D4:16 | E4:8 A4:8 | A#4:16 | B4:8 A4:8 | B4:16 | A4:16 | F#4:8 A4:8 | B4:14'),F)+[(16*b,16,chord[b][1][i]-(12 if chord[b][1][i]>66 else 0),.7) for b in climb if b%8>=4 for i in(0,2)]+[(Z,24,k,1) for k in(50,57,66) if end],.006,R=.3)
    # ---- What joins when the player boosts: guitars left and right, the line an octave up, a third voice,
    # and more metal in the drums.
    keep=lambda r:r+12 if r+12>=40 else r+24
    def chug(way):
        out=[]
        for b in bars:
            n=16*b;r=keep(chord[b][0]) if b!=63 else 42;pat='9.....4.4.8.4.4.' if b in verse and b%2==0 else '9..4.44.8..4.44.' if b in verse else '4.4.4.4.4.4.4.4.' if b in climb and b%8<4 else '9.......9.......' if b in climb else '9...............' if b in rest else '9..9..9...9..9..' if b in chorus else '9..4.49.9..4.49.'
            if b in(31,63):pat='9..9..9.'
            at=[i for i,x in enumerate(pat) if x!='.']+[16 if b not in(31,63) else 8]
            for i,z in zip(at,at[1:]):
                v=int(pat[i])/9
                for j,u in enumerate((0,7,12)):
                    if v>=.5 or j<1+way:out.append((j,(n+i,z-i if v>=.5 else 1,r+u,v)))
        if end:out+=[(j,(Z,26,38+12+u,1.)) for j,u in enumerate((0,7,12))]
        return [[x for i,x in out if i==j] for j in range(3)]
    t.guitar('left',chug(0),push=8);t.guitar('right',chug(1),push=8.5,bite=4)
    fast=[(16*b+i,1,chord[b][1][j]+12*u,.6+.4*(i%4==0)) for b in bars for i,(j,u) in enumerate([(0,1),(2,1),(3,1),(2,1),(1,2),(2,1),(3,1),(2,1),(0,2),(3,1),(2,1),(3,1),(1,2),(3,1),(0,2),(2,1)])]
    t.synth('spark',fast,n=3,detune=12,wide=1,A=.001,D=.08,S=.12,R=.07,cut=1600,env=6200,fd=.06,fs=.1,q=.3)
    t.synth('high',beside([x for x in lead if x[1]>=2],chord,1),n=5,detune=14,wide=.9,A=.01,D=.4,S=.85,R=.15,cut=2000,env=3600,fd=.4,fs=.7,q=.1,vib=.007)
    t.drum('ride',shelf.drums(51,.75),[x for b in bars for x in grid('7.4.7.4.7.4.7.45',16*b)]);t.drum('shaker',shelf.drums(82,1.),[x for b in bars for x in grid('4283428342834283',16*b)],1,.12)
    t.drum('metal',shelf.drums(49,.75),[(32*b,.7) for b in range(40)]);t.drum('more',shelf.drums(38,.55),[x for b in bars for x in grid('..3..3.4..3..354',16*b)])
    # ---- The run-up: two beats for each number of the countdown.
    t.drum('boom',boom(),[(-24,.9),(-16,.75),(-8,.9)],.7);t.drum('toms',shelf.drums(41,1.),[(-24,.8),(-16,.8),(-8,.8),(-4,.8),(-2,.8)]);t.drum('snare',shelf.drums(38,1.),[(-8+i,.3+.085*i) for i in range(8)],.8);t.drum('hats',shelf.drums(42,.5),grid('5.3.5.3.5.3.5.3.5353535',-24),.5)
    x=riser(24*t.step);add(t.track('sweep'),t.at(0)-len(x),x);x=backward(shelf.drums(49,.75)[0][:int(1.4*SR)]);add(t.track('sweep'),t.at(0)-len(x),x*.6)
    t.synth('bass',[(i,1,30,.4+.022*(i+24)) for i in range(-24,-1)],n=2,detune=7,A=.002,D=.16,S=.55,R=.035,cut=170,env=1900,fd=.085,fs=.16,track=.25,q=.34,drive=.6,legato=.8)
    t.synth('wide',[(-24,16,k,.4) for k in CHORDS['F#sus'][1]]+[(-8,7,k,.75) for k in CHORDS['F#7'][1]],n=7,detune=17,wide=1,A=.5,D=.5,S=.9,R=.08,cut=600,env=3600,fd=2,fs=1,q=.1)
    t.sampled('strokes',bow,[(i,1.6,k,.5+.02*(i+24)) for i in range(-24,0) for k in(54,61 if i%8<4 else 60)],.004,R=.1)
    return beats
def calm(t,shelf,end):
    """JUST US, late at night: the theme at half the speed for an electric piano, a flute and strings. For
    the scenes, so it leaves room for words."""
    song='G Asus F#m Bm Em A D D7 G Asus F#7 Bm G A Dadd Dadd'.split()+['G','Asus'];chord=[CHORDS[c] for c in song];bars=range(18)
    keys=[(16*b+i,3.4 if i else 15,k,q) for b in bars for v in[chord[b][1]] for i,k,q in[(0,chord[b][0]+12,.62),(2,v[0],.44),(4,v[2],.5),(6,v[3],.46),(8,v[1]+12,.56),(10,v[3],.4),(12,v[2]+12,.5),(14,v[3],.38)]]
    t.piano('keys',keys,.006,index=1.2,tine=.35,D=2.4,R=.25);t.synth('pad',[(16*b,16,k,.8) for b in bars for k in chord[b][1]],n=5,detune=9,wide=1,A=.7,D=2,S=.9,R=.8,cut=650,env=500,fd=2,fs=1,q=.05,legato=1)
    t.synth('sub',[(16*b,15,chord[b][0]+(12 if chord[b][0]<32 else 0),.8) for b in bars],n=1,A=.03,D=2,S=.6,R=.3,cut=140,env=40,track=.1,q=0,sub=1.)
    song_=tune(CHORUS+'F#5:3 E5:3 D5:2 E5:6 -:2 | D5:10 '+THEME);song_+=[x for x in moved(song_,256) if x[0]<18*16]
    t.sampled('song',shelf.kit('flute'),[x for x in song_ if x[0]%256<128 or x[0]%256>=250],.01,R=.25);t.sampled('strings',shelf.kit('strings'),[x for x in song_ if 128<=x[0]%256<250],.01,R=.4)
    t.sampled('song',shelf.kit('flute'),beside([x for x in song_ if 128<=x[0]%256<250 and x[1]>=3],chord,-1),.01,R=.3)
    line=tune('B3:16 | E4:16 | C#4:8 A3:8 | B3:8 D4:8 | B3:16 | C#4:8 E4:8 | D4:16 | C4:16 | B3:16 | E4:16 | C#4:16 | B3:8 D4:8 | D4:16 | C#4:16 | D4:16 | A3:16 | B3:16 | E4:16');t.sampled('strings',shelf.kit('strings'),moved(line,loud=.55),.01,R=.5)
    t.sampled('koto',shelf.kit('zither'),[x for b,w in((1,'E6:2 C#6:2 A5:2'),(3,'-:2 F#6:2 D6:2 B5:2'),(5,'A6:2 E6:2 C#6:2 A5:2'),(7,'-:2 F#6:2 E6:2'),(9,'E6:2 C#6:2 A5:2'),(14,'-:4 A5:2 D6:2'),(17,'E6:2 C#6:2 A5:2')) for x in tune(w,16*b+8,.55)],.01,3,R=.6)
    return []
def win(t,shelf,end):
    """A duel won: three notes up, and all of it at once."""
    hit=CHORDS['Dadd'][1];up=tune('A4:2 D5:2 E5:2 F#5:4 E5:2 F#5:2 A5!:16')
    t.synth('lead',up+moved(up,up=-12,loud=.5),n=3,detune=8,wide=.3,A=.004,D=.6,S=.8,R=.5,cut=1500,env=5200,fd=.5,fs=.5,q=.18,vib=.008,vibat=.25,glide=.022,drive=.2);t.piano('bell',moved(up,up=12),index=1.1,ratio=3.5,tine=.2,D=.8,R=.4)
    t.synth('wide',[(a,l,k,v) for a,l,q in((6,4,.8),(10,2,.7),(12,2,.8)) for k in CHORDS['A'][1] for v in[q]]+[(14,14,k,1) for k in hit+[74,78]],n=7,detune=17,wide=1,A=.003,D=1.2,S=.45,R=.5,cut=1900,env=6500,fd=.5,fs=.3,q=.12)
    t.synth('bass',[(6,3.5,33,1),(10,1.8,33,.9),(12,1.8,35,.9),(14,12,38,1)],n=2,detune=7,A=.002,D=.9,S=.35,R=.3,cut=190,env=2400,fd=.25,fs=.17,track=.25,q=.3,drive=.6)
    t.guitar('left',[[(6,4,45+u,1),(10,2,45+u,.8),(12,2,47+u,.8),(14,16,50+u,1)] for u in(0,7,12)],push=8);t.guitar('right',[[(6,4,45+u,1),(10,2,45+u,.8),(12,2,47+u,.8),(14,16,50+u,1)] for u in(0,7,12)],push=8.5,bite=4)
    t.sampled('strings',shelf.kit('strings'),[(14,16,k,.9) for k in(50,57,62,66,69,74)],R=.6);t.sampled('koto',shelf.kit('zither'),tune('D5:1 F#5:1 A5:1 D6:1 E6:1 F#6:1 A6:8',16,.8),.003,2.5,R=.5)
    hits=[(6,1),(10,.8),(12,.8),(14,1)];t.drum('kick',kick(),hits);t.drum('snare',snap(),hits,.85);t.drum('snare',shelf.drums(38,1.),hits+[(i,.4+.07*i) for i in range(6)],.75);t.drum('toms',shelf.drums(43,1.),[(10,.8),(11,.8),(12,.9),(13,1)]);t.drum('crash',shelf.drums(49,1.),[(6,.7),(14,1)]);t.drum('boom',boom(),[(14,1)]);return [t.at(a) for a,_ in hits]
def piece(t,shelf,end):
    """A piece of the map: the theme on glass."""
    t.sampled('koto',shelf.kit('zither'),tune('A4:2 D5:2 E5:2 F#5:2 A5:2 D6:2 F#6:12',0,.8),.004,3,R=.8);t.piano('bell',tune('A5:2 D6:2 E6:2 F#6:2 A6:2 D7:2 F#7:12',0,.7),index=1.1,ratio=3.5,tine=.2,D=1.4,R=.8);t.piano('keys',[(0,24,k,.6) for k in CHORDS['Dadd'][1]],index=1.2,D=2.4,R=.6)
    t.synth('pad',[(0,18,k,.8) for k in CHORDS['Dadd'][1]+[74]],n=5,detune=9,wide=1,A=.5,D=2,S=.9,R=.9,cut=900,env=900,fd=2,fs=1,q=.05);return []
# The desk of each tune.
DESK=dict(duel=(dict(
  kick=dict(level=-19.5,high=9000),punch=dict(level=-24,low=45),snare=dict(level=-22,low=120,plate=.2,hall=.05),clap=dict(level=-24,plate=.28,width=1.3),hats=dict(level=-27.5,low=4500,pan=.12),open=dict(level=-27,low=3500,pan=-.1),
  toms=dict(level=-21,low=60,plate=.3),crash=dict(level=-25.5,low=500,hall=.2),sweep=dict(level=-29,low=300,hall=.25),boom=dict(level=-23,high=2500,hall=.1),
  bass=dict(level=-19.5,low=60,high=7000,duck=(.6,.12),ride=[(48,56,-5)]),sub=dict(level=-27,high=130,duck=(.85,.13),ride=[(48,56,-6)]),
  stab=dict(level=-25,low=190,duck=(.5,.14),hall=.16,echo=.22,width=1.2),wide=dict(level=-23,low=180,duck=(.72,.17),hall=.14),keys=dict(level=-26.5,low=160,duck=(.35,.15),hall=.2,fx=[pb.Chorus(.7,.18,7,0,.35)]),pad=dict(level=-28,low=180,duck=(.75,.2),hall=.35),
  turn=dict(level=-26,low=420,duck=(.4,.13),echo=.35,hall=.1,width=1.3),riff=dict(level=-19.5,low=240,duck=(.35,.12),hall=.16,echo=.2),soft=dict(level=-20.3,ride=[(24,32,3)],low=240,duck=(.25,.12),hall=.24,echo=.26),lead=dict(level=-17.2,low=260,duck=(.18,.1),hall=.2,echo=.24),under=dict(level=-24.5,low=260,duck=(.3,.12),hall=.25),bell=dict(level=-29,low=900,hall=.3,echo=.3),
  solo=dict(level=-18.3,low=220,duck=(.15,.1),hall=.2,echo=.34),flute=dict(level=-26,low=500,hall=.4,echo=.12,pan=-.15),song=dict(level=-20,low=350,hall=.45,echo=.2),air=dict(level=-28,low=600,hall=.4),koto=dict(level=-24,low=260,hall=.32,echo=.2,pan=.18),strings=dict(level=-26,low=240,duck=(.4,.16),hall=.4),strokes=dict(level=-23.5,low=150,hall=.22,duck=(.3,.12)),horns=dict(level=-27,low=150,hall=.4,duck=(.3,.14)),
  left=dict(layer='more',level=-22,low=110,pan=-.8,duck=(.3,.1),hall=.05),right=dict(layer='more',level=-22,low=110,pan=.8,duck=(.3,.1),hall=.05),
  spark=dict(layer='more',level=-26,low=700,duck=(.45,.13),echo=.3,hall=.15),high=dict(layer='more',level=-26,low=500,duck=(.25,.12),hall=.3,echo=.2),
  ride=dict(layer='more',level=-27,low=2600,pan=.2),shaker=dict(layer='more',level=-29,low=4500,pan=-.25),metal=dict(layer='more',level=-27,low=900,hall=.2),more=dict(layer='more',level=-28,low=250,plate=.2)),
  dict(hall=(2.1,.45),plate=(.85,.2,.004,8),ride=[(8,16,-1.8),(16,24,-1.2),(24,28,-1.5),(28,32,-.6),(48,52,-.8),(64,82,.4)])),
 calm=(dict(keys=dict(level=-21,low=70,hall=.32,echo=.12,fx=[pb.Chorus(.6,.2,7,0,.4)]),pad=dict(level=-27,low=150,hall=.4),sub=dict(level=-30,high=150),song=dict(level=-20,low=250,hall=.5,echo=.16),strings=dict(level=-22,low=120,hall=.5),koto=dict(level=-25,low=260,hall=.55,echo=.3,pan=.2)),
  dict(hall=(3.4,.6),plate=(.85,.2,.004,8),echo=(.45,2400))))
DESK['win']={k:{a:b for a,b in c.items() if a not in('ride','layer')} for k,c in DESK['duel'][0].items()},DESK['calm'][1]
DESK['piece']=dict(koto=dict(level=-20,low=260,hall=.6,echo=.3),bell=dict(level=-26,low=800,hall=.6,echo=.3),keys=dict(level=-23,low=90,hall=.4),pad=dict(level=-25,low=150,hall=.4)),DESK['calm'][1]
# Where that layer joins in the piece as a whole, for who listens to it without the game (bars, dB).
PIECE=[(-2,0,-40),(0,8,-3),(8,16,-40),(16,24,-9),(24,28,-40),(28,32,-3),(32,48,-1),(48,52,-40),(52,56,-9),(56,64,-4),(64,90,0)]
# name: what fills it, bpm, bars, run-up in sixteenths, and how loud it is (LUFS). A tune of 2 bars plays once.
TUNES={'duel':(duel,150,80,24,-11),'calm':(calm,75,16,0,-16),'win':(win,150,2,0,-12),'piece':(piece,150,2,0,-17)}
def make(name,shelf,end=False):
    fill,bpm,bars,lead,loud=TUNES[name];t=Tune(bpm,bars+(3 if end else 2 if bars>2 else 1),lead,3 if end or bars==2 else 1);beats=fill(t,shelf,end);return t,beats
def loop(x,a,b):
    """Makes b sound exactly like a, so that a player can jump back there, and a little early or late too."""
    x=x.copy();k,f=int(.1*SR),int(.05*SR);w=np.linspace(0,1,f)[:,None];x[b-k-f:b-k]=x[b-k-f:b-k]*(1-w)+x[a-k-f:a-k]*w;x[b-k:b+k]=x[a-k:a+k];return x[:b+k]
def mp3(x,rate):return b64encode(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ac','2','-ar',str(SR),'-i','-','-map_metadata','-1','-b:a',f'{rate}k','-compression_level','0','-f','mp3','-'],input=x.astype('<f4').tobytes(),capture_output=True,check=True).stdout).decode()

if __name__=='__main__':
    args=sys.argv[1:];wav=Path(args.pop(args.index('--wav')+1)) if '--wav' in args else None;args=[a for a in args if a!='--wav'];shelf=Shelf(args[0]);names=args[1:] or list(TUNES)
    old=dict(re.findall(r'^(\w+):(\{.*\}),$',file.read_text(),re.M)) if file.exists() else {}
    for name in names:
        t,beats=make(name,shelf,bool(wav));out=master(mix(t,DESK[name][0],beats,DESK[name][1]),TUNES[name][4],t.ride);once=TUNES[name][2]==2
        if wav:
            x=out['base']
            if 'more' in out:x=limit(x+out['more']*ride(t,PIECE))
            sf.write(wav/f'{name}.wav',x,SR);continue
        a=t.at(32);b=a+t.at(TUNES[name][2]*16)-t.at(0);info={} if once else dict(lead=round(t.lead*t.step,4),start=round(a/SR,5),end=round(b/SR,5))
        for k,x in out.items():
            if k=='base' or not once:info[k]=mp3(x if once else loop(x,a,b),{'base':112,'more':80}[k])
        old[name]=json.dumps(info,separators=(',',':'));print(name,{k:len(v) if isinstance(v,str) else v for k,v in info.items()})
    if not wav:file.write_text("""// The music, written and played by tools/music.py. Don't edit by hand. A tune starts with a run-up of
// `lead` seconds and goes round from `start` to `end`, one without these plays once. `more` runs beside
// `base` and joins in at speed (jukebox.js).
const tunes={
"""+'\n'.join(f'{k}:{old[k]},' for k in TUNES if k in old)+'\n};\n')
