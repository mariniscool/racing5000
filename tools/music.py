"""Makes tunes.js: the music of the game, written down here as notes and played by synthesisers, strings
and an organ made here too, with recordings in the public domain (CC0) for the drums and the orchestra.

    python3 tools/music.py <folder> [name ...] [--wav <folder>]

The folder holds, unpacked, what README.md credits: the Virtuosity Drums and the strings, flute, piano
and zither of Versilian Studios as the npm packages kition-resource-instruments-*, their horns, trombones,
violins, cellos and drums of an orchestra as minicut-music-samples-1 and -2, and the samples of Sonic Pi
as supersonic-scsynth-samples. With --wav it writes the whole piece as a sound file instead, with an end
to it, to listen to.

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
 'A':('A1','C#4 E4 A4 B4'),'Asus':('A1','B3 D4 E4 A4'),'F#m':('F#1','C#4 E4 F#4 A4'),'F#7':('F#1','A#3 C#4 E4 F#4'),'F#sus':('F#1','B3 C#4 E4 F#4'),
 'D':('D2','A3 D4 E4 F#4'),'Dmaj':('D2','A3 C#4 E4 F#4'),'Gm6':('G1','A#3 D4 E4 G4'),'D7':('D2','A3 C4 E4 F#4'),'Am7':('A1','A3 C4 E4 G4'),'Dadd':('D2','A3 D4 E4 F#4')}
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
    """Through a pedal, a tube amplifier and the cabinet, four times as fine so that nothing folds back. With
    no push at all it stays clean."""
    y=cut(x[:,None],115);y=y+1.6*cut(y,480,1500,1);y=y[:,0]/np.percentile(abs(y[abs(y)>1e-5]),97) if abs(y).max()>1e-5 else y[:,0]
    if not push:return fx(np.stack([y,y],1)*.3,pb.Compressor(-20,3,4,90),pb.PeakFilter(420,-3,.8),pb.PeakFilter(3400,bite,.8),pb.LowpassFilter(top*1.6),pb.Chorus(.8,.22,7,0,.45))
    y=resample_poly(y,4,1);y=np.tanh(push*y);y=np.tanh(1.7*(y+.18))-np.tanh(1.7*.18);y=resample_poly(y,1,4)[:len(x)]
    return fx(np.stack([y,y],1),pb.HighpassFilter(85),pb.PeakFilter(115,2.5,.9),pb.PeakFilter(420,-4.5,.8),pb.PeakFilter(2500,bite,.9),pb.LowpassFilter(top),pb.LowpassFilter(top*1.15),pb.LowpassFilter(top*1.3))

def wood(x,push=0,air=4.):
    """The body of a guitar without a plug."""
    y=x/np.percentile(abs(x[abs(x)>1e-5]),97);return fx(np.stack([y,y],1)*.3,pb.HighpassFilter(85),pb.PeakFilter(118,4,1.4),pb.PeakFilter(215,3,1.6),pb.PeakFilter(480,-4,.9),pb.PeakFilter(2600,2,.8),pb.HighShelfFilter(6500,air,.7),pb.LowpassFilter(12000),pb.Compressor(-20,2.5,6,120))
def deep(x,push=1.5,top=2300):
    """A bass guitar: the thump of it, and enough of the fingers to hear it on a small speaker."""
    y=x/np.percentile(abs(x[abs(x)>1e-5]),97);y=fx(np.stack([y,y],1)*.35,pb.HighpassFilter(32),pb.Compressor(-22,4,6,120),pb.PeakFilter(82,4,.8),pb.PeakFilter(280,-3,.9),pb.PeakFilter(1100,5,.9),pb.LowpassFilter(top),pb.LowpassFilter(top));return np.tanh(y*push*2.2)/push
def skin(x,push=2.,top=5200):
    """A shamisen: the strings lie on a drum, so it barks and is gone."""
    y=x/np.percentile(abs(x[abs(x)>1e-5]),97);y=np.tanh(push*y);return fx(np.stack([y,y],1)*.4,pb.HighpassFilter(190),pb.PeakFilter(380,4,1.3),pb.PeakFilter(820,5,1.6),pb.PeakFilter(1500,-4,1.2),pb.PeakFilter(2900,6,1.2),pb.LowpassFilter(top),pb.LowpassFilter(top*1.3))
# A Hammond organ: nine sines for a key, and a horn that turns before them, slowly or, where `fast` is 1, fast.
@njit(cache=True,fastmath=True)
def wheels(out,start,hold,freq,vel,stops,fast,push,seed):
    n=len(out);x=np.zeros(n);rnd=seed*7919+1
    for k in range(len(start)):
        for j in range(9):
            f=freq[k]*(.5,1.5,1.,2.,3.,4.,5.,6.,8.)[j];rnd=(rnd*1103515245+12345)%2147483648;p=rnd/2147483648*2*np.pi
            while f>5900:f*=.5
            if stops[j]<=0:continue
            g=stops[j]*vel[k];w=2*np.pi*f/SR;h=hold[k]
            for i in range(h+int(.03*SR)):
                a=start[k]+i
                if 0<=a<n:x[a]+=np.sin(p+w*i)*g*min(1.,i/90)*(1. if i<h else np.exp(-(i-h)/260))
    turn=0.;rate=.8;L=1024;buf=np.zeros(L)
    for i in range(n):
        v=np.tanh(x[i]*push)/push;buf[i%L]=v;rate+=((6.7 if fast[i]>0 else .8)-rate)/(.55*SR);turn+=2*np.pi*rate/SR
        for c in range(2):
            a=turn+c*2.1;d=40+26*np.sin(a);r=i-d+L*4;j=int(r);f=r-j;out[i,c]+=(buf[j%L]*(1-f)+buf[(j+1)%L]*f)*(.72+.28*np.cos(a))

class Tune:
    """What the instruments below play into: one stereo track for each, bars of 16 sixteenths."""
    def __init__(self,bpm,bars,lead=0,tail=6.,bar=16):
        self.step=60/bpm/4;self.lead=lead;self.bars=bars;self.bar=bar;self.n=int((lead+bars*bar)*self.step*SR+tail*SR);self.tracks={};self.notes={};self.seed=1
        self.up=0;self.swing=0;self.again=0                          # semitones, how late every second sixteenth is, and where the first two bars come back
    def at(self,s):f=s%2;return int(round((s+self.swing*min(f,2-f)+self.lead)*self.step*SR))
    def all(self,notes):return sorted([*notes,*((n[0]+self.again,*n[1:]) for n in notes if self.again and 0<=n[0]<2*self.bar)])
    def track(self,name,notes=()):self.notes.setdefault(name,[]).extend(notes);return self.tracks.setdefault(name,np.zeros((self.n,2),np.float32))
    def synth(self,name,notes,loose=0,legato=.96,**p):
        """Notes on a synthesiser; see `voices` for what can be set."""
        q=dict(n=1,detune=0,wide=0,pulse=0,A=.004,D=.3,S=.7,R=.06,cut=800,env=2000,fd=.2,fs=.2,track=.4,q=.2,vib=0,vibat=.25,glide=0,sub=0,air=0,drive=0);q.update(p);notes=self.all(notes);self.seed+=1
        rng=np.random.default_rng(self.seed);s=np.array([self.at(a)+int(loose*SR*rng.normal()) for a,*_ in notes]);h=np.array([max(1,int(l*legato*self.step*SR)) for _,l,*_ in notes]);f=np.array([440*2**((k+self.up-69)/12) for *_,k,_ in notes]);v=np.array([x[3]*(1+.05*rng.normal()) for x in notes])
        # A glide starts from the note before, if that one ran into this.
        b=np.zeros(len(f))
        if q['glide']:
            for i in range(1,len(f)):
                if notes[i][0]-notes[i-1][0]-notes[i-1][1]<.6:b[i]=f[i-1]
        voices(self.track(name,notes),s,h,f,b,v,*[q[x] if x=='n' else float(q[x]) for x in('n','detune','wide','pulse','A','D','S','R','cut','env','fd','fs','track','q','vib','vibat','glide','sub','air','drive')],self.seed)
    def piano(self,name,notes,loose=0,legato=.95,index=1.6,ratio=1.,tine=.5,D=1.6,R=.09,wide=1.):
        notes=self.all(notes);self.seed+=1;rng=np.random.default_rng(self.seed)
        tines(self.track(name,notes),np.array([self.at(a)+int(loose*SR*rng.normal()) for a,*_ in notes]),np.array([max(1,int(l*legato*self.step*SR)) for _,l,*_ in notes]),np.array([440*2**((k+self.up-69)/12) for *_,k,_ in notes]),np.array([x[3]*(1+.06*rng.normal()) for x in notes]),index,ratio,tine,D,R,wide)
    def sampled(self,name,kit,notes,loose=0,legato=1.,R=.12,A=0.):
        """Notes on a recorded instrument, each so much early as its tone takes to speak."""
        out=self.track(name,notes);notes=self.all(notes);self.seed+=1;rng=np.random.default_rng(self.seed)
        for a,l,k,v in notes:
            k+=self.up;far=lambda z:abs(z['root']-k)*2+abs(z.get('velocity',1)-v);best=min(map(far,kit[1]));near=[z for z in kit[1] if far(z)<=best];z=near[int(rng.integers(len(near)))];x=kit[0][z['start']:z['end']];speed=2**((k-z['root'])/12)
            early=int(min(.13,z['late']/speed)*SR);n=int(l*legato*self.step*SR)+early+int(R*5*SR);y=pitched(x,speed*kit[2]/SR,n,*(z['loop'][0]-z['start'],z['loop'][1]-z['start']) if 'loop' in z else (0,0))
            e=np.ones(len(y));h=early+int(l*legato*self.step*SR)
            if h<len(y):e[h:]=np.exp(-np.arange(len(y)-h)/SR/R)
            if A:m=min(len(e),int(A*SR));e[:m]*=np.linspace(0,1,m)
            add(out,self.at(a)-early+int(loose*SR*rng.normal()),y*e[:,None]*v*z.get('gain',.5)*(1+.06*rng.normal()))
    def guitar(self,name,strings,mute=.13,ring=5.,soft=.32,push=9.,lead=False,box=amp,**tone):
        """A list of notes for every string, through one amplifier. A note quieter than .5 is muted with the
        palm. A lead is one string: runs are only picked on every other note, long notes are bent and shake."""
        x=np.zeros(self.n)
        for notes in strings:
            notes=self.all(notes);self.notes.setdefault(name,[]).extend(notes);self.seed+=1;rng=np.random.default_rng(self.seed);v=np.array([n[3] for n in notes]);s=np.array([self.at(n[0])+int(.0025*SR*rng.normal()) for n in notes]);long=np.array([n[1]>=4 for n in notes])
            pick=np.array([1. if not lead or i==0 or l>=2 or a%2==0 or notes[i-1][0]+notes[i-1][1]<a else 0. for i,(a,l,*_) in enumerate(notes)])
            pluck(x,s,s+np.array([int(n[1]*(.97 if n[3]>=.5 else .7)*self.step*SR) for n in notes]),np.array([440*2**((n[2]+self.up-69)/12) for n in notes]),pick,v,np.where(v<.5,mute,ring),np.where(long&lead,2.,0.),.012*lead,soft,self.seed)
        self.track(name)[:]+=box(x,push,**tone)
    def organ(self,name,notes,stops='888000000',fast=(),push=.5,legato=.98):
        """`stops` are the nine bars that an organist pulls out; the horn turns fast in the bars (from, to) of `fast`."""
        notes=self.all(notes);self.seed+=1;turn=np.zeros(self.n)
        for a,b in fast:turn[max(0,self.at(a*self.bar)):max(0,self.at(b*self.bar))]=1
        wheels(self.track(name,notes),np.array([self.at(a) for a,*_ in notes]),np.array([max(1,int(l*legato*self.step*SR)) for _,l,*_ in notes]),np.array([440*2**((k+self.up-69)/12) for *_,k,_ in notes]),np.array([x[3] for x in notes]),np.array([(int(c)/8)**1.6 for c in stops]),turn,push,self.seed)
    def drum(self,name,hit,places,loud=1.,vary=.06,late=0):
        """A hit at each of `places`: (start, how loud)."""
        out=self.track(name);self.seed+=1;rng=np.random.default_rng(self.seed)
        for a,v in(self.all(places) if self.again else places):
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
def hands(seed=0,people=6):
    """Some people who clap, never quite together."""
    rng=np.random.default_rng(seed);n=int(.3*SR);t=np.arange(n)/SR;out=np.zeros((n,2))
    for _ in range(people):
        d=abs(rng.normal(0,.009));f=rng.uniform(950,2100);p=rng.uniform(.25,.75);x=cut(rng.normal(size=(n,1)),f*.7,f*1.5)[:,0]*np.where(t>=d,np.exp(-(t-d)/rng.uniform(.006,.012))+.10*np.exp(-(t-d)/.05),0);out+=x[:,None]*[1-p,p]
    return out/abs(out).max()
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

# What a mouth lets through of a plain tone, so that saws sing.
VOWELS=dict(ah=((700,1.),(1150,.6),(2800,.3),(3500,.2)),oh=((450,1.),(850,.6),(2600,.12)),oo=((340,1.),(760,.3),(2400,.05)))
def sung(x,vowel):return sum(filtered(butter(1,[f*.91,f*1.1],'band',fs=SR,output='sos'),x)*g for f,g in VOWELS[vowel])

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
    for a,b,v in moves:g[max(0,t.at(t.bar*a)):max(0,t.at(t.bar*b))]=v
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
            if 'sung' in c:x=sung(x,c['sung'])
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
def beside(notes,chord,way,least=3,bar=16):
    """A second voice: for every note the next one of its chord that lies above (way 1) or below (-1)."""
    out=[]
    for a,l,k,v in notes:
        pcs={x%12 for x in chord[min(len(chord)-1,int(a+l*.4)//bar)][1][:4]};i=least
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
# ---- The roads. Nothing in one of them is in another: each has its own band, pulse, scale and tune. What a
# tune starts with comes back at its end by itself (`again`), so that it goes round.
TOMS={'h':50,'i':48,'m':47,'l':45,'f':43,'g':41}
def fills(t,shelf,name='toms',width=1,**places):
    """Rolls over the toms: a letter is one of them, for b7='..hhiill' in bar 7."""
    for b,p in places.items():
        for i,x in enumerate(p):
            if x in TOMS:t.drum(name,shelf.drums(TOMS[x],1.),[(t.bar*int(b[1:])+width*i,.75+.25*(i%4==0))])
def crashes(t,shelf,hits,swell=1.2):
    """Cymbals at (bar, how loud), each with its own sound backward before it."""
    for b,v in hits:
        x=backward(shelf.drums(49,.75)[0][:int(swell*SR)]);add(t.track('sweep'),t.at(t.bar*b)-len(x),x*.6*v)
        if b*t.bar!=t.again:t.drum('crash',shelf.drums(49,1.),[(t.bar*b,v)])
# Shapes of a hand on the neck, from the low string to the high one.
SHAPES={n:[key(v) if v!='-' else 0 for v in s.split()] for n,s in {'A':'- A2 E3 A3 C#4 E4','A7':'- A2 E3 G3 C#4 G4','G':'G2 B2 D3 G3 D4 G4','D':'- - D3 A3 D4 F#4','D9':'- D3 F#3 C4 E4 A4','E':'E2 B2 E3 G#3 B3 E4','E7':'E2 B2 D3 G#3 D4 E4','F#m':'F#2 C#3 F#3 A3 C#4 F#4','F#7':'F#2 C#3 E3 A#3 C#4 F#4',
 'Bm7':'- B2 F#3 A3 D4 F#4','C#7':'- C#3 G#3 B3 F4 G#4','D#o':'- - D#3 A3 C4 F#4','A/E':'E2 A2 E3 A3 C#4 E4'}.items()}
def strum(bars,shape,pattern,loud=1.,spread=.075):
    """Six strings under one hand: D and U are strokes down and up, softer in small letters, and x lies on the strings."""
    out=[[] for _ in range(6)]
    for b in bars:
        p=pattern(b);at=[i for i,c in enumerate(p) if c!='.']
        for i,z in zip(at,at[1:]+[16]):
            up=p[i] in'Uu';v={'D':1.,'U':.85,'d':.75,'u':.65,'x':.44}[p[i]];n=0
            for j in(range(5,1,-1) if up else range(6)):
                if shape(b,i)[j]:out[j].append((16*b+i+n*spread,z-i,shape(b,i)[j],v*(1-.05*n) if p[i]=='x' else max(.5,v*(1-.05*n)*loud)));n+=1
    return out
def sunset(t,shelf,end):
    """LONG WAY HOME: the evening over the sea with the roof down. A band in a room, 112 to the minute with a
    swing, in C: somebody whistles, a guitar is strummed, the bass walks, an organ turns and horns answer.
    64 bars: the whistle for 8, a guitar that talks for 16, a climb of 8, the song for 16, hands and the
    whistle for 8, and the guitar on its own for 8, which leads back."""
    names=('A G D A A G D E '+'A7 A7 D9 D9 A7 A7 E7 G~D '*2+'D D#o A/E F#7 Bm7 D E E7 '+'D A E F#m D A Bm7 E D A C#7 F#m D E A G~E '+'Bm7 D A A Bm7 D E E7 '+'A G D A A G D E').split()
    hook,verse,climb,song,rest,solo=[list(range(*r)) for r in((0,8),(8,24),(24,32),(32,48),(48,56),(56,64))];Z=64*16;t.up=3;t.swing=.2;t.again=0 if end else Z;bars=range(64)
    name=lambda b,i=0:(names[b%64].split('~')*2)[i//8];shape=lambda b,i=0:SHAPES[name(b,i)];root=lambda b,i=0:next(k for k in shape(b,i) if k)-12;close=lambda b,i=0,low=57:sorted({low+(k-low)%12 for k in shape(b,i) if k});chord=[(root(b),close(b)) for b in bars]
    held=lambda bs,hits,low=57,loud=1.:[(16*b+a,l,k,v*loud) for b in bs for a,l,v in(hits(b) if callable(hits) else hits) for k in close(b,a,low)]
    # ---- Drums, as somebody would play them: a kit, sticks, hands and a tambourine.
    k,s,g,h,o,c,tamb,shake,snaps,ride_=[[] for _ in range(10)]
    for b in bars:
        n=16*b;i=b%8;odd=b%2
        if b in rest:
            k+=grid('9.......7.......' if i<4 else '9.....7.9.......' if i<7 else '9...9...9...9...',n);c+=grid('....9.......9...' if i%4<3 else '....9.......9.79',n);snaps+=grid('....9.......9...',n);tamb+=grid('..5...5...5...5.' if i>3 else '',n);h+=grid({6:'5.5.5.5.6.6.6.6.',7:'7.7.7.7.8.8.8.8.'}.get(i,''),n);s+=grid('........55667789' if i==7 else '',n);continue
        if b in climb:
            k+=grid('9...7...9...7...' if i<6 else '9.7.9.7.9.7.9.7.' if i<7 else '9...9...9.......',n);s+=grid({6:'....9.......9.9.',7:'9...9...99999999'}.get(i,'............9...'),n);h+=grid('7.4.7.4.7.4.7.4.' if i<7 else '',n);tamb+=grid('..5...5...5...5.',n);continue
        k+=grid(('9..6..7...9..5..' if odd else '9.....7...9.....') if b in verse else '9.....7.9.7.....' if odd else '9.....7.9.......',n);s+=grid('....9.......9.67' if i==7 else '....9.......9...',n);g+=grid('.......3.2.....3' if odd else '.......2.3......',n)
        if b in verse:h+=grid('8.4.7.4.8.4.7.43' if odd else '8.4374.38.4374.3',n);snaps+=grid('....7.......7...',n) if b<16 else [];shake+=grid('5263526352635263',n) if b>=16 else []
        else:c+=grid('....9.......9...',n);(ride_ if b in song else h).extend(grid('9.6.8.6.9.6.8.6.' if b in song else '8.5372538.537253',n));tamb+=grid('5.3.8.3.5.3.8.35',n)
        o+=grid('..............8.' if odd and b not in verse else '',n)
    t.drum('kick',shelf.drums(36,1.),k,1,.05);t.drum('thump',kick(52,.24),k);t.drum('snare',shelf.drums(38,1.),s,1,.05,.005);t.drum('snare',shelf.drums(38,.28),g,.55,.1);t.drum('hats',shelf.drums(42,.75),h,1,.1);t.drum('hats',shelf.drums(46,.75),o,.8);t.drum('hats',shelf.drums(46,.5),ride_,.8,.08)
    t.drum('claps',[hands(i) for i in range(6)],c,1,.1);t.drum('snaps',shelf.hit('perc_snap'),snaps);t.drum('tamb',shelf.drums(54,1.),tamb,1,.12);t.drum('shaker',shelf.drums(82,1.),shake,1,.12)
    fills(t,shelf,b7='........h.hi.l.f',b15='............h.lf',b23='........hhi.l.ff',b39='............hilf',b47='h.h.i.i.l.l.f.f.',b63='........hhiillff');crashes(t,shelf,[(0,1),(8,.6),(16,.5),(24,.6),(32,1),(40,.8),(48,.7),(56,1),(64,1)]);beats=[t.at(a) for a,_ in t.all(k)]
    # ---- The bass: R the root, t q F S M the steps above it, O the octave and N the way to the next one.
    def bass(b,pattern):
        out=[]
        for i,x in enumerate(pattern):
            if x in'-.':continue
            l=1
            while i+l<16 and pattern[i+l]=='-':l+=1
            r=root(b,i);small='m' in name(b,i) or 'o' in name(b,i);to=root(b+1);out.append((16*b+i,l*.92,(to-1 if to>=r else to+1) if x in'Nn' else r+dict(R=0,T=3 if small else 4,Q=5,F=7,S=9,M=10,O=12)[x.upper()],1. if x.isupper() else .72))
        return out
    low=[x for b in bars for x in bass(b,'R-----..R---..N-' if b in rest[:4] else 'R-.r..tqF-.fN---' if b in rest else 'R-r-R-r-R-r-R-N-' if b in climb else ('R-rOR-r-F-f-S-N-' if b%2 else 'R-r-R-rOF-f-R-N-') if b in song else ('R--r..R-..O-.fN-' if b%2 else 'R--...R-..S-.fN-') if b in verse else 'R-.r..tqF-.fM-N-' if b%2 else 'R-.r..tqF-.fS-F-')]
    t.guitar('bass',[low],ring=2.6,soft=.46,push=1.5,box=deep);t.synth('sub',[(a,l,k_,v) for a,l,k_,v in low],n=1,A=.004,D=.5,S=.7,R=.03,cut=110,env=30,track=.3,q=0,sub=.8)
    # ---- Chords: two takes of a guitar without a plug, a clean one that only lifts the beat, and the organ.
    pat=lambda b:'D...............' if b in rest[:4] else 'D.d.D.d.D.d.D.du' if b in climb+rest[4:] else ('D.duxudu.uDuxudu' if b%2 else 'D..uxudu.uDuxudu') if b in song else ('D...x..u..Dux...' if b<16 else 'D..ux..u.uDux...') if b in verse else 'D..ux..u.uDux.du'
    for side in('acoustic','other'):t.guitar(side,strum(bars,shape,pat),mute=.07,ring=3.2,soft=.12,push=0,box=wood)
    t.guitar('chank',[[(16*b+i,1.1 if v>7 else 1,close(b,i,64)[j],.3+.055*v) for b in hook+verse+song+solo for i,v in((x,int(y)) for x,y in enumerate('..8...8...8...8.' if b in verse else '..5..85...5..85.') if y!='.')] for j in range(3)],mute=.05,ring=.3,push=0,top=5200,bite=4)
    long=lambda v:lambda b:((0,7.7,v),(8,7.7,v)) if '~' in names[b] else ((0,15.6,v),)
    organ=held(hook+solo,long(.6))+held(climb,lambda b:long(.5+.055*(b%8))(b))+held(song,long(.8))+held(rest,long(.45))
    t.organ('organ',organ,'888600004',[(28,32),(36,48),(60,66)]);t.organ('organ',held(verse,[(i,1.2,.75) for i in(2,6,10,14)]+[(i,.7,.4) for i in(3,7,11,15)],60),'808000000')
    # ---- Who whistles, and what the guitar has to say.
    air=tune('E5:2 A5:1 C#6!:5 B5:2 A5:2 B5:2 C#6:2 | D6:4 B5:2 G5:2 A5:6 -:2 | F#5:2 A5:1 D6!:5 C#6:2 B5:2 C#6:2 D6:2 | E6:4 C#6:2 B5:2 A5:6 -:2 | E5:2 A5:1 C#6!:5 B5:2 A5:2 B5:2 C#6:2 | D6:4 B5:2 G5:2 A5:6 -:2 | F#5:2 A5:1 D6!:5 C#6:2 D6:2 E6:2 F#6:2 | G#6:4 F#6:2 E6:2 B5:6 -:2')
    rise=tune('F#5:8 A5:8 | F#5:4 A5:4 C6:8 | C#6:6 B5:2 A5:4 E5:4 | A#5:8 C#6:4 E6:4 | D6:8 B5:4 A5:4 | F#5:4 A5:4 D6:8 | E6:6 D6:2 B5:4 G#5:4 | B5:12 -:4',24*16);still=tune('D6:4 C#6:2 B5:6 A5:2 B5:2 | A5:6 F#5:2 A5:8 | C#6:4 B5:2 A5:6 B5:2 C#6:2 | E6:12 -:4 | D6:4 C#6:2 B5:6 C#6:2 D6:2 | F#6:6 E6:2 D6:8 | B5:4 C#6:4 D6:4 E6:4 | G#5:2 B5:2 E6:10 -:2',48*16)
    lips=dict(n=2,detune=4,wide=.25,A=.028,D=.6,S=.9,R=.06,cut=225,env=60,fd=.05,fs=.4,track=1.,q=.1,vib=.0075,vibat=.2,glide=.032,air=.05);t.synth('whistle',air+rise+still,.006,**lips);t.synth('crew',beside(still,chord,-1)+[x for x in beside(air,chord,-1) if x[0]>=64],.012,**{**lips,'wide':.8,'detune':8})
    talk=tune('-:4 A4:2 C5:1 C#5:3 E5:2 G5:2 E5:2 | C#5:3 A4:5 -:8 | -:4 D5:2 F5:1 F#5:3 A5:2 C6:2 A5:2 | F#5:3 D5:5 -:8 | -:4 A5:2 G5:2 E5:4 C#5:2 D5:2 | E5:6 C#5:2 A4:4 -:4 | B4:4 D5:4 E5:4 G#5:4 | G5:6 F#5:2 D5:6 -:2 |'
     '-:4 A4:2 C5:1 C#5:3 E5:2 G5:2 A5:2 | G5:3 E5:5 -:4 C#5:2 D5:2 | E5:2 F#5:4 A5:4 C6:4 A5:2 | F#5:6 D5:2 C5:2 D5:4 -:2 | E5:4 G5:4 A5:6 G5:2 | E5:6 C#5:2 A4:4 -:4 | G#4:4 B4:4 D5:4 E5:4 | D5:2 E5:2 D5:2 B4:2 D5:4 F#5:4',8*16)
    free=tune('C#5:1 E5:1 A5:4 F#5:2 E5:1 C#5:1 B4:1 A4:1 B4:2 C#5:2 | D5:4 B4:2 D5:2 G5:3 F#5:1 D5:2 B4:2 | A4:1 D5:1 F#5:1 A5:1 B5:4 A5:2 F#5:2 D5:2 E5:2 | E5:6 C#5:2 A4:4 -:4 | E5:1 F#5:1 A5:1 C#6:1 E6:4 C#6:2 A5:2 F#5:2 E5:2 | D6:4 B5:2 G5:2 A5:1 B5:1 A5:1 G5:1 D5:4 | F#5:1 A5:1 D6:2 F#6:4 E6:2 D6:2 A5:2 F#5:2 | G#5:2 B5:2 E6:8 -:4',56*16)
    tale=tune('A4:6 F#4:2 A4:3 D5:5 | C#5:6 B4:1 A4:9 | B4:6 G#4:2 B4:3 E5:5 | C#5:12 -:2 A4:1 B4:1 | A4:6 F#4:2 A4:3 D5:5 | E5:6 C#5:1 A4:9 | B4:4 C#5:4 D5:3 F#5:5 | E5:12 -:4 | F#5:6 E5:2 D5:3 A4:5 | C#5:6 B4:2 A4:3 E4:5 | F4:4 G#4:4 B4:3 C#5:5 | A4:12 -:2 A4:1 B4:1 | D5:4 C#5:4 B4:4 A4:4 | B4:6 C#5:2 D5:3 G#4:5 | A4:14 -:2',32*16)
    t.guitar('talk',[talk],lead=True,push=2.6,ring=7,soft=.26,top=4200,bite=4);t.guitar('lead',[tale+free],lead=True,push=6,ring=9,soft=.22,top=4600,bite=5)
    # ---- The horns: they answer the whistle, carry the climb and sing the song an octave down.
    slide,horn=shelf.kit('slide','tenortbn_sus_*_v3_1.wav',3.5),shelf.kit('horn','MOHorn_sus_*_v[23]_1.wav',4.5);stab=((10,1,.75),(11,1,.8),(13,2.4,1))
    yes=held([b for b in hook+solo if b%2],stab)+[(16*b+8+a,l,k_,v) for b,low_ in((9,57),(11,57),(17,57)) for a,l,v in((0,1,.8),(1,1,.7),(3,3,1.),(6,1.6,.8)) for k_ in close(b,0,low_)]+held([47],((0,1,.8),(1,1,.8),(3,3,1),(8,1,.8),(9,1,.8),(11,2.5,1),(14,1.6,.9)));t.sampled('horns',slide,yes,.004,R=.05);t.sampled('horns',horn,yes,.004,R=.05)
    t.synth('horns',yes,.003,n=4,detune=11,wide=.6,A=.008,D=.16,S=.6,R=.05,cut=800,env=5200,fd=.11,fs=.35,q=.18)
    swell=held(climb,lambda b:((0,15,.55+.06*(b%8)),),54);t.sampled('brass',horn,swell,.01,R=.15);t.sampled('brass',slide,moved(tale,up=-12),.006,R=.12);t.sampled('brass',horn,moved(tale,loud=.8),.006,R=.12);t.sampled('brass',horn,held(song[8:],long(.55),52),.01,R=.2)
    t.synth('whistle',moved([x for x in tale if x[0]>=40*16],up=12,loud=.8),.006,**lips)
    # ---- What joins at speed: two guitars through a small amplifier, horns that push, more hands and the organ on fire.
    dig=lambda b:'9...............' if b in rest else '9.......9.......' if b in climb else '9..9.44.9..9.49.' if b in song+hook+solo else '9.....44..9.....'
    for side,way in(('left',0),('right',1)):
        out=[[],[],[]]
        for b in bars:
            p=dig(b);at=[i for i,x in enumerate(p) if x!='.']+[16]
            for i,z in zip(at,at[1:]):
                r=root(b,i)+12;r+=12*(r<40);v=int(p[i])/9
                for j,u in enumerate((0,6 if 'o' in name(b,i) else 7,12)):
                    if v>.5 or j<1+way:out[j].append((16*b+i,z-i if v>.5 else 1,r+u,v))
        t.guitar(side,out,push=3.4+.4*way,top=5200,bite=5-way)
    push=held(hook+solo+song,lambda b:((0,2,1),(3,1.4,.8),(7,1.4,.9),(8,1.6,.7)) if b%2==0 else ((0,2,1),(3,1.4,.8),(6,1,.7),(7,3,1)),62)+held(verse,((6,1,.8),(7,1.6,1)),62);t.sampled('push',horn,push,.004,R=.05);t.synth('push',push,.003,n=4,detune=12,wide=.7,A=.006,D=.14,S=.5,R=.05,cut=1100,env=6500,fd=.1,fs=.3,q=.18)
    t.organ('fire',held(hook+song+solo+climb,[(i,1.3,.9 if i%4==0 else .65) for i in range(0,16,2)],69),'008888888',[(0,70)],1.2);t.synth('three',beside([x for x in air+tale+still if x[1]>=2],chord,1),.01,**{**lips,'wide':.7,'detune':8})
    t.drum('gang',[hands(i+9,9) for i in range(5)],[x for b in bars for x in grid('....9..5....9.69' if b%2 else '....9.......9...',16*b)],1,.1);t.drum('rattle',shelf.drums(54,1.),[x for b in bars for x in grid('7353735373537353',16*b)],1,.12);t.drum('bright',shelf.drums(51,1.),[x for b in bars for x in grid('9...7...8...7...',16*b)])
    # ---- The run-up: four with the sticks, and a hand that wipes up the organ.
    t.drum('sticks',shelf.drums(37,1.),[(i,.7+.3*(i>-8)) for i in(-16,-12,-8,-6,-4,-2)]);t.drum('snare',shelf.drums(38,.8),[(-3,.6),(-2,.75),(-1,.85)]);t.organ('organ',[(-7+.34*i,.5,k_,.35+.025*i) for i,k_ in enumerate(k_ for k_ in range(52,88) if k_%12 in(9,11,1,2,4,6,7))],'888600004',[(-2,1)]);t.guitar('bass',[[(-4,1,28,.8),(-3,1,30,.8),(-2,1,31,.9),(-1,1,32,1.)]],ring=2.6,soft=.46,push=1.5,box=deep)
    if end:
        for side in('acoustic','other'):t.guitar(side,[[(Z+.075*j,30,k_,.9)] if k_ else [(Z,1,40,.01)] for j,k_ in enumerate(SHAPES['A'])],ring=4,soft=.12,push=0,box=wood)
        t.guitar('bass',[[(Z,24,33,1)]],ring=4,soft=.46,push=1.5,box=deep);t.drum('kick',shelf.drums(36,1.),[(Z,1)]);t.organ('organ',[(Z,20,k_,.7) for k_ in(57,61,64,69)],'888600004',[(64,65)]);t.sampled('brass',horn,[(Z,18,k_,.9) for k_ in(57,64,69,73)],R=.3);t.synth('whistle',tune('E5:2 A5:1 C#6:3 E6:2 A6:12',Z,.9),.006,**lips)
    return beats
# The harmony of the morning: a bass note, and five that a harp can roll over it.
MORNING={n:(key(b),[key(v) for v in vs.split()]) for n,(b,vs) in {'G':('G2','G3 D4 G4 B4 D5'),'A/G':('G2','A3 E4 A4 C#5 E5'),'C':('C2','G3 E4 G4 C5 E5'),'Cmaj':('C2','G3 E4 B4 D5 G5'),'D':('D2','A3 D4 F#4 A4 D5'),'Dsus':('D2','A3 D4 G4 A4 D5'),'D/F#':('F#2','A3 D4 F#4 A4 D5'),'Em':('E2','G3 E4 G4 B4 E5'),
 'G/B':('B1','G3 D4 G4 B4 D5'),'G/D':('D2','B3 D4 G4 B4 D5'),'Am':('A1','A3 E4 G4 C5 E5'),'Am9':('A1','G3 C4 E4 B4 E5'),'Bm':('B1','F#3 D4 F#4 B4 D5')}.items()}
def sunrise(t,shelf,end):
    """FIRST LIGHT: the sun comes up over the coast. An orchestra that rolls along in twelve eighths, four
    beats of three and 126 of those to the minute, in G with the bright fourth of a lydian: harp and marimba
    that never stop, hand drums, a flute, and violins and horns for the tune. 72 bars of 24 sixteenths: the
    flute for 8, a story of 16, a climb of 8 that counts 3 3 2 2 2, the tune for 16, the mist for 8 and the
    tune once more for 16."""
    names=('G A/G G A/G C D Em D '+'Em Em C G Am Em D D Em Em C G Am C Dsus D '+'C D Em G Am Bm C D '+(tune_:='G D/F# Em C G/B C Am D G D/F# Em C G/D C D G ')+'Cmaj Cmaj G/B G/B Am9 Am9 Dsus D '+tune_).split();chord=[MORNING[c] for c in names]
    hook,story,climb,song,mist,once=[list(range(*r)) for r in((0,8),(8,24),(24,32),(32,48),(48,56),(56,72))];L=t.bar;Z=72*L;t.again=0 if end else Z;bars=range(72);full=song+once
    beat=lambda p,b:[(L*b+2*i,int(c)/9) for i,c in enumerate(p) if c.isdigit()];hold=lambda bs,voices=slice(None),loud=1.,l=L,up=0:[(L*b,l,k,loud) for b in bs for k in [x+up for x in chord[b][1][voices]]]
    # ---- Hands on skins: a low drum, a pair of small ones that talk, a frame of bells, and seeds in a gourd.
    low,ghe,na,te,bells,seeds,c,taiko=[[] for _ in range(8)]
    for b in bars:
        i=b%8;odd=b%2
        if b in mist:
            low+=beat('8...........' if not odd else '',b);seeds+=beat('4..2..3..2..' if i<4 else '52342352342 3'.replace(' ',''),b);na+=beat('...3......4.' if i>1 else '',b);taiko+=beat('..........67' if i==7 else '',b);continue
        if b in climb:
            low+=beat('9..9..9.9.9.' if i<7 else '9..9..9.....',b);seeds+=beat('7.47.47.7.7.' if i<4 else '745745747474',b);ghe+=beat('8..8..8.8.8.',b);na+=beat('.5..5..5.5.5' if i>1 else '',b);taiko+=beat({5:'6..6..6.6.6.',6:'8..8..8.8.8.',7:'9..9..456789'}.get(i,''),b);c+=beat('8..8..8.8.8.' if i>3 else '',b);continue
        big=b in full;low+=beat(('9....59..5.7' if odd else '9....59.....') if big else '9.....7....4' if odd else '9.....7.....',b)
        ghe+=beat('8....6.7..5.' if odd else '8....67.....',b);na+=beat('...8.4...85.' if odd else '..38.4..38.4',b);te+=beat('.54..5.54..5',b);seeds+=beat('735635735635' if b not in story[:8] else '5.35.35.35.3',b);bells+=beat('...8.....8.3' if big or b in hook else '...6.....6..' if b>=16 else '',b)
        if big:c+=beat('...9.....9..',b);taiko+=beat({7:'....55667789',3:'.........789'}.get(i,'9.....8..5.6' if odd else '9.....8.....'),b)
        if i==7 and not big:taiko+=beat('......5.5678',b)
    drum=[load(f)[:int(1.6*SR)] for f in shelf.find('bdrum_ff*_*.wav')];drum=[x*np.exp(-np.arange(len(x))/SR/.42)[:,None]/abs(x).max() for x in drum];t.drum('low',drum,low,1,.05);t.drum('thump',kick(46,.3),low,1,.04);t.drum('taiko',[cut(shelf.drums(p,1.)[0],None,2600)*1. for p in(41,)],taiko,1,.08);t.drum('taiko',drum,taiko,.6,.08)
    skin_=lambda name,rate,seconds:pitched(shelf.hit(name),rate,int(seconds*SR),0,0)*np.exp(-np.arange(int(seconds*SR))/SR/seconds*2.5)[:,None];t.drum('skins',[skin_(f'tabla_ghe{i}',98/92.9,.8) for i in(5,6)],ghe,.8,.08);t.drum('skins',[skin_(n,293.7/f,.5) for n,f in(('tabla_tun1',314.6),('tabla_tun2',315.4),('tabla_na_o',311.7))],na,.5,.1);t.drum('skins',[shelf.hit(n) for n in('tabla_te1','tabla_re','tabla_te_ne')],te,.5,.12);t.drum('bells',shelf.drums(54,1.),bells,1,.1);t.drum('seeds',shelf.drums(82,1.),seeds,1,.12);t.drum('clap',[hands(i+20,8) for i in range(6)],c,1,.1)
    fills(t,shelf,'tom',2,b7='......h.hiil',b15='.........hil',b23='......hhiilf',b39='.........lfg',b47='...hhiillffg',b63='.........hil',b71='......hhiilf');crashes(t,shelf,[(0,.8),(24,.5),(32,1),(40,.7),(48,.5),(56,1),(64,.8),(72,.8)],1.8);beats=[t.at(a) for a,_ in t.all(low)]
    # ---- What never stops: a harp that rolls up and down the chord, and a marimba that counts against it.
    roll=[(L*b+2*i,3.5,chord[b][1][j]+12*u,(.85 if i%3==0 else .55)*(.8 if b in story else 1)) for b in bars for i,(j,u) in enumerate([(0,0),(2,0),(3,0),(4,0),(3,0),(2,0),(1,0),(3,0),(4,0),(2,1),(4,0),(3,0)] if b%2 else [(0,0),(1,0),(2,0),(3,0),(4,0),(2,1),(4,0),(3,0),(2,0),(3,0),(2,0),(1,0)])]
    t.sampled('harp',shelf.kit('zither'),roll,.003,2.2,R=.4)
    wood_=[(L*b+2*i,1.6,chord[b][1][j]+12*u,v) for b in hook+climb+full+story[8:] for i,j,u,v in((0,2,0,1.),(1,4,0,.5),(3,3,0,.9),(4,2,0,.5),(6,4,0,1.),(7,2,0,.5),(8,3,0,.8),(9,2,0,.5),(10,4,0,.9))];t.piano('marimba',wood_,.003,index=.55,ratio=3.98,tine=.5,D=.34,R=.08)
    pizz=[(L*b+a,l,chord[b][0]+u,v) for b in bars for a,l,u,v in(((0,20,0,.8),) if b in mist else ((0,5,0,1.),(6,5,0,.85),(12,3.5,12,.95),(16,3.5,7,.85),(20,3.5,0,.9)) if b in climb else ((0,8,0,1.),(10,2,7,.75),(12,8,12 if b%4==1 else 0,.95),(22,2,7,.75)) if b%2==0 else ((0,5,0,1.),(6,4,7,.7),(10,2,0,.7),(12,5,0,.95),(18,4,12,.8),(22,2,7,.75)))]
    t.guitar('pizz',[pizz],ring=1.5,soft=.5,push=1.1,box=deep,top=900);t.synth('sub',[(a,l,k_,v) for a,l,k_,v in pizz],n=1,A=.006,D=.7,S=.5,R=.06,cut=105,env=20,track=.3,q=0,sub=.8)
    # ---- The strings: bows that jump on every eighth, cellos that hold, and violins with the tune.
    bow=shelf.kit('spic','spic_*_v*_RR?.wav',1.2);cello=shelf.kit('cello','susvib_*_v*_1.wav',4.2);violin=shelf.kit('violin','VlnEns_susVib_*_v*.wav',4.2);horn=shelf.kit('horn','MOHorn_sus_*_v[23]_1.wav',4.5);slide=shelf.kit('slide','tenortbn_sus_*_v3_1.wav',3.5);flute=shelf.kit('flute')
    accent=lambda b,i:(i in(0,3,6,8,10)) if b in climb else i%3==0
    t.sampled('bows',bow,[(L*b+2*i,1.6,k_,(1. if accent(b,i) else .5)*(.6+.05*(b%8) if b in climb else .8 if b in full else .55)) for b in climb+full+story[8:] for i in range(12 if not(b in climb and b%8==7) else 6) for k_ in([chord[b][0]+12,chord[b][1][1]] if accent(b,i) else [chord[b][0]+12])],.004,R=.08)
    bass_=[(L*b,L-.5,chord[b][0]+(0 if chord[b][0]>=36 else 12),.8) for b in full+climb+mist+story[8:]];t.sampled('cello',cello,bass_+[(a,l,k_+12 if k_+12<60 else k_,v*.7) for a,l,k_,v in bass_],.01,R=.3)
    first='D5:4 G5:2 B5:6 A5:4 B5:2 G5:6 | ';call=tune(first+'A5:4 B5:2 C#6:6 B5:4 A5:2 E5:6 | D5:4 G5:2 B5:6 A5:4 B5:2 D6:6 | C#6:12 B5:6 A5:6 | G5:4 A5:2 B5:6 C6:4 B5:2 G5:6 | A5:4 B5:2 C6:6 D6:4 C6:2 A5:6 | B5:4 C6:2 D6:6 E6:4 D6:2 B5:6 | A5:18 -:6')
    tale=tune('E5:4 F#5:2 G5:6 F#5:4 E5:2 D5:6 | E5:4 F#5:2 G5:4 A5:2 B5:12 | C6:6 B5:4 A5:2 G5:6 A5:4 G5:2 | D5:18 -:6 | A5:4 B5:2 C6:6 B5:4 A5:2 G5:6 | G5:4 F#5:2 E5:12 G5:4 A5:2 | B5:6 A5:4 G5:2 F#5:6 E5:4 F#5:2 | D5:18 -:6 |'
     'E5:4 F#5:2 G5:6 F#5:4 E5:2 D5:6 | E5:4 F#5:2 G5:4 A5:2 B5:6 D6:6 | E6:6 D6:4 C6:2 B5:6 G5:6 | D6:12 B5:6 G5:6 | C6:4 D6:2 E6:6 D6:4 C6:2 A5:6 | B5:4 A5:2 G5:12 A5:4 B5:2 | A5:12 G5:6 E5:6 | F#5:18 -:6',8*L)
    air='G5:10 F#5:2 G5:6 B5:6 | A5:12 -:6 D5:4 D5:2 | B5:10 A5:2 G5:6 E5:6 | E5:4 F#5:2 G5:12 D5:4 D5:2 | G5:10 F#5:2 G5:6 D6:6 | C6:6 B5:4 A5:2 G5:6 E5:6 | A5:6 B5:6 C6:6 E6:6 | D6:18 D5:4 D5:2 | G5:10 F#5:2 G5:6 B5:6 | A5:12 -:6 A5:4 B5:2 | B5:6 E6:12 D6:4 B5:2 | G5:12 E5:6 G5:6 | B5:10 C6:2 D6:6 G6:6 | E6:10 D6:2 C6:6 A5:6 | D6:6 C6:4 B5:2 A5:6 F#5:6 | '
    lead=tune(air+'G5:18 -:6',32*L);again=tune(air+'G5:12 -:12',56*L);pick=[(32*L-6,4,74,.8),(32*L-2,2,74,.85),(56*L-6,4,74,.8),(56*L-2,2,74,.85)];both=pick+lead+again
    t.sampled('flute',flute,call+tale,.008,R=.16);t.sampled('violins',violin,both,.008,R=.16);t.sampled('violins',violin,[x for x in moved(both,up=-12,loud=.8) if x[2]>=55],.012,R=.16);t.sampled('tune',horn,moved(both,up=-12),.008,R=.16);t.sampled('tune',slide,moved(again,up=-12,loud=.8),.008,R=.16)
    # The violins sing along with the second half of the story, and climb.
    t.sampled('violins',violin,[x for x in beside(tale,chord,-1,bar=L) if x[0]>=16*L],.012,R=.25)
    rise=tune('G5:12 E5:12 | A5:12 F#5:12 | B5:12 G5:12 | D6:12 B5:12 | C6:12 E6:12 | D6:12 F#6:12 | E6:6 G6:6 E6:4 C6:4 E6:4 | F#6:6 D6:6 A5:6',24*L);t.sampled('violins',violin,rise+moved(rise,up=-12,loud=.8),.01,R=.2);t.sampled('tune',horn,[(L*b,L-1,chord[b][1][j]-(12 if chord[b][1][j]>67 else 0),.55+.06*(b%8)) for b in climb for j in(1,2,3)],.01,R=.2)
    # A flute that dances round the tune when it comes back, and the mist: a flute alone, over strings that hardly move.
    dance=[(L*b+2*i,1.8,chord[b][1][j]+12*u,.8 if i%3==0 else .6) for b in once for i,(j,u) in enumerate([(2,1),(4,0),(2,1),(3,1),(2,1),(4,0),(4,1),(3,1),(2,1),(3,1),(2,1),(4,0)]) if chord[b][1][j]+12*u<=93];t.sampled('dance',flute,dance,.006,R=.08)
    slow=tune('B5:12 G5:6 E5:6 | D5:18 E5:4 F#5:2 | G5:12 B5:6 D6:6 | B5:18 -:6 | C6:10 B5:2 A5:6 G5:6 | E5:12 G5:6 B5:6 | A5:18 G5:6 | A5:18',48*L);t.sampled('flute',flute,slow,.01,R=.3);t.sampled('veil',violin,hold(mist,slice(1,4),.6)+hold(mist,slice(1,2),.5,up=12),.02,R=.6,A=.25);t.sampled('veil',cello,hold(mist+story[:8],slice(0,2),.6),.02,R=.6,A=.25)
    # ---- What joins at speed: kettle drums, all the brass, violins an octave up that run, voices, and more skins.
    kettle=[(x[:int(3*SR)]/abs(x).max(),r) for f,r in(('Timpani1_Hit_v3_rr2_Sum.wav',41.47),('Timpani3_Hit_v3_rr1_Sum.wav',49.52),('Timpani5_Hit_v3_rr1_Sum.wav',54.55)) for x in[load(shelf.find(f)[0])]]
    for b in bars:
        k_=chord[b][0]+(12 if chord[b][0]<40 else 0);x,r=min(kettle,key=lambda z:abs(z[1]-k_));y=pitched(x,2**((k_-r)/12),int(2.2*SR),0,0)
        for a,v in((0,.9),(12,.7),(16,.6),(20,.75)) if b in climb+full else ((0,.7),(18,.35),(20,.45),(22,.55)) if b%4==3 else ((0,.6),):t.drum('kettle',y,[(L*b+a,v)],1,.04)
    t.sampled('brass',horn,[(L*b+a,l,k_-(12 if k_>69 else 0),v) for b in hook+climb+full for a,l,v in((0,9,.9),(10,1.6,.6),(12,11,.85)) for k_ in chord[b][1][1:4]],.006,R=.16);t.sampled('brass',slide,[(L*b+a,l,chord[b][0]+(12 if chord[b][0]<43 else 0),v) for b in hook+climb+full for a,l,v in((0,9,1.),(10,1.6,.7),(12,11,.95))],.006,R=.16)
    t.sampled('runs',violin,[(L*b+12+i,1.3,k_+o,.55+.04*i) for b in bars if b%4==3 and b not in mist for i,k_ in enumerate((74,76,78,79,81,83,84,86,88,90,91,93)) for o in(0,-12)],.004,R=.1);t.sampled('high',violin,[x for x in moved(call+lead+again,up=12,loud=.9) if x[2]<=98],.01,R=.16)
    for n_,det in((5,12),(4,17)):t.synth('choir',hold(hook+climb+full,slice(1,4),.8,L-1)+hold(bars,slice(2,4),.6,L-1,0 if n_==5 else 12),.02,n=n_,detune=det,wide=1,A=.12,D=1,S=.9,R=.25,cut=3600,env=600,fd=1,fs=1,q=0,vib=.006+.002*(n_==4),vibat=.1)
    t.drum('gallop',[cut(shelf.drums(p,1.)[0],None,3000) for p in(43,41)],[x for b in bars if b not in mist for x in beat('955855955855' if b%2 else '9.58559.5855',b)],1,.1);t.drum('jingle',shelf.drums(54,1.),[x for b in bars for x in beat('835835835835',b)],1,.12);t.drum('splash',shelf.drums(49,.75),[(4*L*b,.7) for b in range(18)])
    # ---- The run-up: the harp sweeps up, the kettle drums roll and the light comes.
    lead_=int(t.lead)//6*6;scale=[k_ for k_ in range(55,96) if k_%12 in(7,9,11,1,2,4,6)];t.sampled('harp',shelf.kit('zither'),[(-18+i*18/len(scale),3,k_,.35+.5*i/len(scale)) for i,k_ in enumerate(scale)],0,2.2,R=.4);t.drum('low',drum,[(-lead_,.7),(-lead_+12,.8),(-12,.9),(-6,.9)]);t.drum('taiko',drum,[(-6+i,.2+.1*i) for i in range(6)],.8)
    y=pitched(kettle[1][0],2**((50-kettle[1][1])/12),int(1.5*SR),0,0);t.drum('low',y,[(-lead_+.75*i,.08+.6*(i/(lead_/.75))**1.6) for i in range(int(lead_/.75))],.5,.1);t.sampled('veil',violin,[(-lead_,lead_-1,k_,.6) for k_ in(62,67,74)],.01,R=.1,A=1.2);t.sampled('tune',horn,[(-18,17,k_,.7) for k_ in(55,62,67)],.01,R=.1,A=.9)
    if end:t.sampled('violins',violin,[(Z,40,k_,.9) for k_ in(67,74,79,83,86)],R=.7);t.sampled('tune',horn,[(Z,40,k_,.9) for k_ in(55,62,67,71)],R=.7);t.sampled('cello',cello,[(Z,40,k_,.9) for k_ in(43,50)],R=.7);t.drum('low',drum,[(Z,1)]);t.sampled('harp',shelf.kit('zither'),[(Z+2+i*2,6,k_,.7) for i,k_ in enumerate((67,71,74,79,83,86,91))],0,2.5,R=.7);t.drum('low',pitched(kettle[1][0],2**((43-kettle[1][1])/12),int(2.6*SR),0,0),[(Z,1)])
    return beats
def cowbell(t,name,notes,loose=0,**p):
    """The cowbell of an old drum machine, two pulses that don't fit together, played as if it were a piano."""
    t.synth(name,moved(notes,up=3.39),loose,**{**dict(n=2,detune=339,pulse=.5,A=.0006,D=.075,S=.3,R=.11,cut=1500,env=8000,fd=.03,fs=.16,track=.5,q=.2,drive=.5),**p})
def tokyo(t,shelf,end):
    """LAST TRAIN: rain, neon and nobody on the platform. 132 to the minute, but it walks at half that: a
    bass that growls and slides, hats that roll, a cowbell that plays the tune and a shamisen that answers, in
    the old scale of Japan with its low second and sixth, on F sharp. 72 bars: the cowbell for 8, the street
    for 16, a climb of 8, all of it for 16, the empty platform for 8 and all of it once more for 16."""
    names=('Am Am F A# '*2+('Am Am F F Dm Dm A# E '*2)+'F F A# A# Dm Dm E E '+('Am F Dm A# Am F A# E '*2)+'Am Am F F A# A# E E '+('Am F Dm A# Am F A# E '*2)).split()
    voice={n:[key(v) for v in vs.split()] for n,vs in {'Am':'A3 C4 E4 A4','F':'A3 C4 F4 A4','Dm':'A3 D4 F4 A4','A#':'A#3 D4 F4 A#4','E':'B3 E4 G#4 B4'}.items()};deep_={'Am':33,'F':29,'Dm':26,'A#':34,'E':28}
    hook,street,climb,drop,empty,drop2=[list(range(*r)) for r in((0,8),(8,24),(24,32),(32,48),(48,56),(56,72))];Z=72*16;t.up=-3;t.again=0 if end else Z;bars=range(72);all_=drop+drop2;chord=[(deep_[c]+(12 if deep_[c]<29 else 0),voice[c]) for c in names]
    # ---- The machine: a kick with dirt on it, a clap on the third beat, or on two and four when it runs, and hats that roll.
    k,c,h,o,rolls,sn,rim=[[] for _ in range(7)]
    for b in bars:
        n=16*b;i=b%8;odd=b%2
        if b in empty:rim+=grid('........7.......' if i<6 else '....6...7...6.7.',n);h+=grid('4...3...4...3.3.' if i>1 else '',n);sn+=grid('........44556789' if i==7 else '',n);continue
        if b in climb:
            k+=grid('9.....9.........' if i<4 else '9...9...9...9...' if i<6 else '9.9.9.9.9.9.9.9.' if i<7 else '9.......',n);sn+=grid({4:'....7.......7...',5:'....7...7...7...',6:'7.7.7.7.7.7.7.7.',7:'8888888899......'}.get(i,'........7.......'),n);h+=grid('6.4.6.4.6.4.6.4.' if i<7 else '',n);continue
        run=b in all_
        k+=grid(('9...9...9...9..7' if odd else '9...9...9...9...') if run else ('9..7..9....7....' if odd else '9.....9..7......') if b in street else ('9..9..9...9.....' if odd else '9.....9...9..7..'),n)
        c+=grid('....9.......9...' if run else '........9.......',n);c+=grid('...............6' if run and i==3 else '',n)
        h+=grid('7.5.7.5.7.5.7.5.' if run else '7.5.7.5.7.5.7.5.' if not odd else '7.5.755.7.5.7...',n);o+=grid('..9...9...9...9.' if run else '..............7.' if i==5 else '',n)
        # Three on the time of two, or six on one, where a phrase ends.
        if odd and not run:rolls+=[(n+12+j*4/6,.45+.09*j) for j in range(6)]
        if i in(3,7) and run:rolls+=[(n+14+j*.5,.5+.12*j) for j in range(4)]
        if i==7:sn+=grid('........6.6.6789' if run else '............6789',n)
    boom_=kick(44,.42);boom_=np.tanh(2.6*boom_)/np.tanh(2.6);t.drum('kick',boom_,k,1,.02);t.drum('punch',shelf.hit('bd_haus'),k,1,.02);t.drum('clap',[clap(i) for i in range(4)],c,1,.04);t.drum('clap',shelf.hit('sn_dub'),c,.55,.03);t.drum('snare',snap(.22),sn,.8);t.drum('snare',shelf.hit('sn_dub'),sn,.4)
    t.drum('hats',shelf.hit('hat_tap'),h+rolls,1,.1);t.drum('hats',shelf.drums(42,.5),h+rolls,.35,.1);t.drum('open',shelf.hit('hat_zild'),o,1,.06);t.drum('rim',shelf.drums(37,.75),rim)
    crashes(t,shelf,[(0,1),(8,.5),(16,.4),(32,1),(40,.7),(48,.6),(56,1),(64,.7),(72,1)],1.6);beats=[t.at(a) for a,_ in t.all(k)]
    for b,n in((32,96),(56,48),(8,8),(72,16)):x=riser(n*t.step);add(t.track('sweep'),t.at(16*b)-len(x),x)
    t.drum('boom',boom(),[(16*b,1) for b in(0,32,48,56)],1,0)
    for b in(0,32,48,56,72):add(t.track('sweep'),t.at(16*b),riser(3.2,4,False)*.4)
    # The big drums of a shrine, where all of it plays.
    big=[load(f)[:int(1.2*SR)] for f in shelf.find('bdrum_fff_*.wav')];big=[x*np.exp(-np.arange(len(x))/SR/.3)[:,None]/abs(x).max() for x in big]
    t.drum('taiko',big,[x for b in all_ for x in grid('9.....7.....8.78' if b%4==3 else '9.....7.........',16*b)]+[x for b in climb[4:] for x in grid('8...8...8...8...' if b%8<6 else '9.9.9.9.9.9.9.9.' if b%8<7 else '9.......',16*b)]+[(16*48,1),(16*52,.8)],1,.06)
    # ---- The bass. It follows the kick, runs into its own distortion and slides up where a line ends.
    low=[]
    for b in bars:
        r=chord[b][0];n=16*b;i=b%8;to=chord[(b+1)%72][0]
        if b in empty:low+=[(n,15.5,r,.8)] if i<7 else [(n,8,r,.8)];continue
        if b in climb:low+=[(n,15.5,r,.85)] if i<4 else [(n+j,3.6,r,.9) for j in range(0,16 if i<7 else 8,4)];continue
        if b in all_:low+=[(n+j,l,r+u,v) for j,l,u,v in(((0,2.6,0,1.),(3,2.6,0,.85),(6,3.6,0,.95),(10,1.8,0,.85),(12,1.8,12,.95),(14,1.8,7,.9)) if b%2 else ((0,2.6,0,1.),(3,2.6,0,.85),(6,3.6,0,.95),(10,3.6,0,.9),(14,1.8,12,.95)))];continue
        low+=[(n+j,l,k_,v) for j,l,k_,v in(((0,2.8,r,1.),(3,2.8,r,.85),(6,4.6,r,.95),(11,2.6,r+12,.9),(14,2,to,.85)) if b%2 else ((0,5.8,r,1.),(6,2.8,r,.9),(9,6.8,r,.9)))]
    t.synth('grit',low,n=2,detune=9,A=.002,D=.9,S=.62,R=.05,cut=130,env=1900,fd=.07,fs=.12,track=.35,q=.35,glide=.05,drive=.9);t.synth('sub',low,n=1,A=.003,D=1.2,S=.75,R=.05,cut=90,env=40,track=.5,q=0,glide=.05,sub=1.)
    # ---- Voices from far away and a dark sheet of sound under them.
    hold=lambda bs,voices=slice(None),up=0,loud=1.:[(16*b,15.6,x+up,loud) for b in bs for x in chord[b][1][voices]]
    t.synth('dark',hold(bars),n=5,detune=13,wide=1,A=.2,D=1,S=.9,R=.4,cut=420,env=420,fd=1.5,fs=1,q=.1,legato=1)
    for n_,det in((5,11),(4,18)):t.synth('choir',hold(hook[4:]+all_+climb+empty,slice(0,3)),.02,n=n_,detune=det,wide=1,A=.16,D=1,S=.9,R=.3,cut=2600,env=400,fd=1,fs=1,q=0,vib=.006,vibat=.1)
    chant=[(16*b+a,l,k_,v) for b in drop+drop2 for a,l,v in((0,1.6,1.),(6,1.6,.8),(10,1.6,.9)) for k_ in(chord[b][1][0],chord[b][1][2])];t.synth('chant',chant,.004,n=4,detune=16,wide=.7,A=.012,D=.14,S=.4,R=.08,cut=3000,env=800,fd=.1,fs=.5,q=0)
    # ---- The tune, on the cowbell.
    one='A5:2 E5:1 A5:1 C6:2 A5:2 E6!:2 D6:2 C6:1 D6:1 C6:2 | A#5:2 A#5:1 A5:1 F5:2 A5:2 A#5:2 A5:2 E5!:4 | A5:2 F5:1 A5:1 C6:2 A5:2 F6!:2 E6:2 C6:1 D6:1 C6:2 | A#5:2 D6:1 C6:1 A#5:2 A5:2 F5:2 A#5:2 A5!:4 | '
    bell=tune(one+one)
    main=tune('A5:2 E5:1 A5:1 C6:2 A5:2 E6!:2 D6:2 C6:1 D6:1 E6:2 | F6!:3 E6:1 C6:2 A5:2 C6:2 A5:2 F5:4 | D6:2 A5:1 D6:1 F6:2 D6:2 A6!:2 G6:2 F6:1 E6:1 D6:2 | F6:3 D6:1 A#5:2 A5:2 A#5:2 D6:2 A#5:4 | A5:2 E5:1 A5:1 C6:2 A5:2 E6!:2 D6:2 C6:1 D6:1 E6:2 | F6!:3 E6:1 C6:2 A5:2 C6:2 F6:2 A6:4 | A#6!:3 A6:1 F6:2 D6:2 F6:2 D6:2 A#5:4 | B5:2 E5:1 B5:1 D6:2 B5:2 G#5:2 B5:2 E6!:4')
    cowbell(t,'bell',bell+moved(main,32*16)+moved(main,40*16)+moved(main,56*16)+moved(main,64*16));cowbell(t,'bell',moved(bell+moved(main,32*16)+moved(main,40*16)+moved(main,56*16)+moved(main,64*16),up=-12,loud=.55))
    tease=tune('A5:2 E5:1 A5:1 C6:2 A5:2 -:8 | -:16 | A5:2 F5:1 A5:1 C6:2 A5:2 -:8 | -:16 | D6:2 A5:1 D6:1 F6:2 D6:2 -:8 | -:16 | D6:2 A#5:1 D6:1 F6:2 D6:2 -:8 | B5:2 G#5:1 B5:1 D6:2 B5:2 E6:2 D6:2 B5:4',16*16);cowbell(t,'far',tease+[(16*b+a,1,k_,.5+.05*(b%8)) for b in climb for a,k_ in zip(range(0,16 if b%8<7 else 8,2),[chord[b][1][j]+12 for j in(0,1,2,3,2,1,2,3)])],cut=700,env=2600)
    # ---- The shamisen: it tells the story in the street, answers the cowbell, and races it when it comes back.
    say=tune('-:4 E5:3 F5:1 E5:4 -:2 D5:1 C5:1 | A4:3 A#4:1 A4:4 -:4 E5:2 F5:2 | A5:3 F5:1 E5:4 -:2 C5:1 E5:1 F5:2 E5:2 | C5:3 A4:1 A4:4 -:8 | -:4 A5:3 A#5:1 A5:4 -:2 G5:1 F5:1 | D5:3 E5:1 F5:4 -:4 A5:2 F5:2 | A#5:3 A5:1 F5:4 -:2 D5:1 F5:1 A5:2 F5:2 | E5:2 F5:1 E5:1 B4:4 E5:2 G#5:2 B5:4 |'
     'E5:1 E5:1 E5:1 F5:1 E5:4 -:4 A5:1 G5:1 F5:1 E5:1 | C5:2 D5:1 C5:1 A4:4 -:8 | F5:1 F5:1 F5:1 A5:1 F5:4 -:4 C6:1 A5:1 F5:1 E5:1 | F5:2 E5:1 C5:1 A4:4 -:8 | A5:1 A5:1 A5:1 A#5:1 A5:4 -:4 D6:1 A5:1 G5:1 F5:1 | D5:2 E5:1 F5:1 D5:4 -:8 | D6:1 D6:1 A#5:1 D6:1 F6:4 -:4 D6:1 A#5:1 A5:1 F5:1 | E5:1 F5:1 G#5:1 B5:1 D6:1 B5:1 G#5:1 F5:1 E5:2 G#5:2 B5:2 E6:2',8*16)
    reply=tune('-:16 | -:8 A5:1 C6:1 A5:1 F5:1 E5:1 F5:1 A5:2 | -:16 | -:8 A#5:1 D6:1 A#5:1 A5:1 F5:1 A5:1 A#5:2 | -:16 | -:8 F6:1 E6:1 C6:1 A5:1 F5:1 A5:1 C6:2 | -:16 | E6:1 E6:1 D6:1 B5:1 G#5:1 B5:1 D6:1 E6:1 F6:1 E6:1 D6:1 B5:1 G#5:1 F5:1 E5:2')
    race=[(16*b+i,1,x,.95 if i%4==0 else .68) for b in drop2 for i,x in enumerate({'Am':(81,76,77,76,81,76,77,76,84,81,77,76,81,77,76,72),'F':(81,77,84,77,81,77,84,77,89,84,81,77,84,81,77,76),'Dm':(81,74,77,74,81,74,77,74,86,81,77,74,81,79,77,74),'A#':(82,77,74,77,82,77,74,77,86,82,77,74,82,81,77,74),'E':(83,76,80,76,83,76,80,76,88,83,80,76,86,83,80,77)}[names[b]])]
    t.guitar('shamisen',[say+moved(reply,32*16)+moved(reply,40*16)],ring=.8,soft=.1,push=2.2,box=skin);t.guitar('race',[race],ring=.6,soft=.1,push=2.2,box=skin);t.drum('pick',shelf.hit('tabla_ke2'),[(a,v) for a,_,_,v in say+moved(reply,32*16)+moved(reply,40*16)+race],1,.1)
    # ---- The empty platform: the big zither, the voices, and the chime before the doors close.
    lonely=tune('E5:6 F5:2 E5:8 | -:2 A4:2 A#4:2 D5:2 E5:8 | F5:6 A5:2 F5:4 E5:4 | C5:4 A4:12 | A#4:2 D5:2 F5:4 A5:8 | A#5:6 A5:2 F5:4 D5:4 | E5:4 F5:4 G#5:4 B5:4 | E6:8 -:8',48*16);t.sampled('koto',shelf.kit('zither'),lonely+moved(lonely,up=12,loud=.55)+[(16*b+j*1.5,8,chord[b][1][i],.6) for b in empty for j,i in enumerate((0,1,2,3))]+[(16*b,14,chord[b][0]+24,.7) for b in empty],.006,3,R=.6)
    chime=lambda at,loud=1.:[(at+a,l,k_,loud) for a,l,k_ in((0,1.5,88),(1.5,1.5,84),(3,1.5,81),(4.5,1.5,86),(6,5,88))];t.piano('chime',chime(47*16+8)+chime(55*16-8,.8),index=.7,ratio=2.,tine=.4,D=1.3,R=.4)
    # ---- What joins at speed: the hats twice as fast, a reese that turns, the cowbell an octave up, a gong of saws and more drums.
    t.synth('reese',[(16*b+a,l,chord[b][0]+12,v) for b in bars if b not in empty for a,l,v in((0,5.8,1.),(6,3.8,.9),(10,5.8,1.))],n=3,detune=32,wide=.9,A=.004,D=.6,S=.85,R=.05,cut=300,env=2400,fd=.4,fs=.3,q=.45,drive=.8);cowbell(t,'higher',moved([x for x in bell+moved(main,32*16)+moved(main,40*16)+moved(main,56*16)+moved(main,64*16)+tease],up=12),D=.05)
    t.synth('gong',[(16*b+a,l,x+12,v) for b in bars if b not in empty for a,l,v in((0,1.4,1.),(3,1.4,.8),(6,1.4,.9),(10,1.4,.85),(12,1.4,.7)) for x in chord[b][1][:3]],n=7,detune=24,wide=1,A=.002,D=.12,S=.3,R=.09,cut=900,env=6500,fd=.08,fs=.12,q=.3)
    t.drum('fast',shelf.hit('hat_cab'),[x for b in bars for x in grid('9676967696769676',16*b)],1,.12);t.drum('break',shelf.drums(38,.55),[x for b in bars if b not in empty for x in grid('..5..5.4..5..5.7' if b%2 else '..5..5.4..5..5..',16*b)],1,.1);t.drum('break',shelf.drums(51,.75),[x for b in bars for x in grid('8...6...8...6...',16*b)],.7);t.drum('drums',big,[x for b in bars if b not in empty for x in grid('9..6..8...6.7...',16*b)],1,.08)
    # ---- The run-up: the chime of the station, the doors, and the ground that drops away.
    t.piano('chime',chime(-20),index=.7,ratio=2.,tine=.4,D=1.3,R=.4);x=riser(20*t.step);add(t.track('sweep'),t.at(0)-len(x),x);x=backward(boom());x=x[-int(1.6*SR):];add(t.track('sweep'),t.at(0)-len(x),x*.8);t.synth('grit',[(-8,3.8,33,.7),(-4,4,45,.9)],n=2,detune=9,A=.02,D=.9,S=.62,R=.05,cut=130,env=1900,fd=.3,fs=.2,track=.35,q=.35,glide=.12,drive=.9)
    if end:t.synth('grit',[(Z,14,33,1.)],n=2,detune=9,A=.002,D=1.2,S=.4,R=.4,cut=130,env=1900,fd=.07,fs=.12,track=.35,q=.35,drive=.9);t.synth('sub',[(Z,16,33,1.)],n=1,A=.003,D=1.6,S=.5,R=.4,cut=90,env=40,track=.5,q=0,sub=1.);t.drum('kick',boom_,[(Z,1)]);t.drum('taiko',big,[(Z,1)]);t.sampled('koto',shelf.kit('zither'),[(Z+i*1.5,16,k_,.8) for i,k_ in enumerate((57,64,69,76,77,81))],0,3,R=.8);t.piano('chime',chime(Z+16),index=.7,ratio=2.,tine=.4,D=1.6,R=.6)
    return beats
# Where the air is thin: wide chords that hang over a low, slow bass.
THIN={n:(key(b),[key(v) for v in vs.split()]) for n,(b,vs) in {'A':('A1','G#3 B3 C#4 E4'),'B':('B1','G#3 B3 D#4 F#4'),'G#m':('G#1','F#3 B3 D#4 G#4'),'C#m':('C#2','E3 G#3 B3 D#4'),'E/G#':('G#1','G#3 B3 E4 F#4'),'F#m':('F#1','A3 C#4 E4 G#4'),'Bs':('B1','F#3 A3 C#4 E4'),'B7':('B1','F#3 A3 D#4 F#4')}.items()}
def sky(t,shelf,end):
    """WEIGHTLESS: nine kilometres up at night, with the engine humming. A broken beat that runs at 174 to the
    minute under chords that move at a quarter of that: a grand piano, a voice without words, a low bass and
    stars on glass, in E with its dark side on C sharp. 96 bars: the voice for 16, the piano for 16, no ground
    at all for 8, a climb of 8, the voice higher for 16, half the pace for 8, a climb of 8 and all of it for 16."""
    song_='A A B B C#m C#m E/G# E/G# A A B B G#m G#m C#m Bs ';up_='A A B B C#m C#m Bs B7 '
    names=('A A B B G#m G#m C#m C#m A A B B G#m G#m C#m Bs '+'F#m F#m A A C#m C#m B B F#m F#m A A E/G# E/G# Bs B7 '+'A A E/G# E/G# F#m F#m Bs Bs '+up_+song_+'F#m F#m C#m C#m A A Bs Bs '+up_+'A A B B G#m G#m C#m C#m A A B B G#m G#m C#m Bs ').split();chord=[THIN[c] for c in names]
    voice,story,cloud,climb,song,half,climb2,last=[list(range(*r)) for r in((0,16),(16,32),(32,40),(40,48),(48,64),(64,72),(72,80),(80,96))];Z=96*16;t.again=0 if end else Z;bars=range(96);run=voice+story+song+last;big=song+last
    # ---- The beat: one and the second half of three, a snare on two and four, and between them the ghosts of a drummer.
    k,s,gh,h,op,sh,ri,roll,rim,slow,deep_=[[] for _ in range(11)]
    for b in bars:
        n=16*b;i=b%8;odd=b%2
        if b in cloud:sh+=grid('..2...2...2...3.' if i>3 else '',n);deep_+=grid('9.........5.....' if i%2==0 else '',n);continue
        if b in climb+climb2:
            j=i;deep_+=grid('9...............' if j<6 and not odd else '',n);roll+=grid({0:'....3.......3...',1:'....4.......4...',2:'3...4...3...5...',3:'4...5...4...5...',4:'4.5.4.6.4.5.4.6.',5:'5.6.5.6.5.6.5.7.',6:'5666576667666766',7:'78888999........'}[j],n);sh+=grid('4253425342534253' if j<7 else '',n);continue
        if b in half:slow+=grid('9.....5...7.....' if not odd else '9.....7.........',n);rim+=grid('........9.......',n);h+=grid('5.3.5.3.5.3.5.34' if not odd else '5.3.5.345.345678',n);ri+=grid('6.......5.......',n);continue
        stop=i==7 and b not in(7,55,87);k+=grid(('9.........9..6..' if odd else '9.........9.....') if i not in(3,7) else '9..7......9.....' if not stop else '9.........8.....',n);s+=grid('....9.......9...' if not stop else '....9.......9.67',n)
        gh+=grid('.......4.3.....4' if not odd else '..3....4.4....35',n);h+=grid('8.5.8.5.8.5.8.5.' if b not in story[:8] else '..6...6...6...6.',n);sh+=grid('5353635353536353',n);op+=grid('......7.........' if odd and b in big else '..............6.' if i==3 else '',n);ri+=grid('8...6...8...6.4.' if b in big else '....5.......5...' if b in story[8:] else '',n)
    kick_=kick(52,.24);t.drum('kick',kick_,k,1,.03);t.drum('punch',shelf.hit('bd_klub'),k,1,.03);body=snap(.24,2);t.drum('snare',body,s,1,.03);t.drum('snare',shelf.drums(38,1.),s,.9,.05);t.drum('crack',[clap(i+7) for i in range(3)],s,1,.05)
    t.drum('ghosts',shelf.drums(38,.2),gh,1,.14);t.drum('hats',shelf.drums(42,.5),h,1,.12);t.drum('open',shelf.drums(46,.5),op);t.drum('shaker',shelf.drums(82,1.),sh,1,.15);t.drum('ride',shelf.drums(51,.6),ri,1,.08);t.drum('roll',shelf.drums(38,.55),roll,1,.05);t.drum('roll',body,roll,.45,.04)
    t.drum('heart',kick(44,.5),slow+deep_,1,.03);t.drum('far',snap(.3,5),rim,1,.02);t.drum('far',shelf.drums(38,1.),rim,.8,.04);t.drum('far',clap(3),rim,.7)
    fills(t,shelf,b15='..........hiil',b31='........hhiilf',b63='..........hhilfg',b71='........h.i.l.fg',b95='..........hiil');crashes(t,shelf,[(0,1),(8,.4),(16,.6),(32,.7),(48,1),(56,.5),(64,.9),(80,1),(88,.5),(96,1)],1.5);beats=[t.at(a) for a,_ in t.all(k+slow)]
    for b,n in((48,64),(80,64),(16,10),(96,14),(64,10)):x=riser(n*t.step,b);add(t.track('sweep'),t.at(16*b)-len(x),x)
    for b in(0,32,48,64,80,96):add(t.track('sweep'),t.at(16*b),riser(3.4,b+1,False)*.5)
    t.drum('boom',boom(),[(16*b,1) for b in(0,32,48,64,80)],1,0)
    # ---- The bass: as low as it goes and in no hurry, with a warm edge an octave up.
    low=[]
    for b in bars:
        r=chord[b][0];n=16*b;to=chord[(b+1)%96][0];near=to-1 if to>r else to+2 if to<r else r+7
        if b in cloud:low+=[(n,15.8,r,.75)] if not b%2 else [];continue
        if b in climb+climb2:low+=[(n,15.8,r,.8)] if b%8<6 else [(n+j,3.4,r,.8) for j in(0,4,8,12)] if b%8<7 else [(n,7,r,.9)];continue
        if b in half:low+=[(n,9.6,r,1.),(n+10,5.6,r+(12 if b%2 else 0),.85)];continue
        low+=[(n+a,l,k_,v) for a,l,k_,v in(((0,9.4,r,1.),(10,5.6,r,.9)) if not b%2 else ((0,5.6,r,1.),(6,3.6,r+12,.72),(10,3.7,r,.9),(14,1.9,near,.85)))]
    t.synth('sub',low,n=1,A=.006,D=1.4,S=.85,R=.05,cut=95,env=30,track=.4,q=0,glide=.04,sub=1.);t.synth('warm',moved(low,up=12),n=3,detune=14,wide=.5,A=.006,D=.6,S=.6,R=.06,cut=170,env=620,fd=.22,fs=.3,track=.3,q=.25,glide=.04,drive=.3)
    # ---- A grand piano: chords that lean on the beat, the tale of the second part, and all alone among the clouds.
    grand=shelf.kit('piano');lean=lambda b:((0,5.6,.8),(6,3.6,.52),(11,4.6,.66)) if b%2==0 else ((0,2.6,.62),(3,2.6,.5),(6,3.6,.6),(10,5.4,.7))
    t.sampled('piano',grand,comp(voice+big,chord,lean)+comp(story,chord,lambda b:((0,9,.5),(10,5.5,.42)) if b%2==0 else ((0,5.5,.45),(6,9.5,.5)))+comp(climb+climb2,chord,lambda b:((0,7,.5+.03*(b%8)),(8,7,.45+.03*(b%8))) if b%8<4 else ((0,3.6,.6),(4,3.6,.55),(8,3.6,.6),(12,3.6,.6)) if b%8<7 else ((0,8,.8),)),.004,1.1,R=.16)
    t.sampled('piano',grand,[(16*b+a,l,k_+u,v) for b in voice+big for a,l,v in lean(b) for k_,u,v in((chord[b][1][3],12,v*.7),(chord[b][0],12,v*.8))],.004,1.1,R=.16)
    tale=tune('-:2 C#5:2 E5:2 G#5:4 F#5:2 E5:4 | C#5:6 B4:2 C#5:8 | -:2 C#5:2 E5:2 G#5:4 B5:2 G#5:4 | E5:6 C#5:2 E5:8 | -:2 D#5:2 E5:2 G#5:4 B5:2 D#6:4 | C#6:6 B5:2 G#5:8 | -:2 F#5:2 G#5:2 B5:4 G#5:2 F#5:4 | D#5:6 C#5:2 B4:8 |'
     '-:2 C#5:2 E5:2 G#5:4 F#5:2 E5:4 | A5:6 G#5:2 E5:8 | -:2 E5:2 G#5:2 B5:4 C#6:2 B5:4 | G#5:6 E5:2 C#5:8 | -:2 E5:2 G#5:2 B5:4 E6:2 D#6:4 | B5:6 G#5:2 B5:8 | F#5:4 E5:4 C#5:4 E5:4 | D#5:4 F#5:4 B5:4 D#6:4',16*16)
    t.sampled('tale',grand,tale+[(a,l,k_+12,v*.55) for a,l,k_,v in tale if a>=24*16],.005,1.5,R=.28)
    t.sampled('tale',grand,[(16*b+2*i,5,chord[b][1][j]+12*u,(.5 if i else .62)) for b in cloud for i,(j,u) in enumerate(((0,0),(2,0),(3,0),(1,1),(2,1),(1,1),(3,0),(2,0)) if b%2==0 else ((1,0),(3,0),(1,1),(3,1),(2,1),(1,1),(3,0),(1,0)))]+[(16*b,15.5,chord[b][0]+(12 if chord[b][0]>28 else 24),.7) for b in cloud],.008,1.6,R=.5)
    # ---- The voice: saws that a mouth has shaped. It says oo far away, and ah where it opens.
    first=tune('G#5:6 B5:4 C#6:6 | B5:10 G#5:4 -:2 | F#5:6 G#5:4 B5:6 | F#5:14 -:2 | B5:6 D#6:4 C#6:4 B5:2 | F#5:10 G#5:6 | E5:4 F#5:2 G#5:8 -:2 | -:4 B4:4 C#5:4 E5:4 |'
     'G#5:6 B5:4 C#6:6 | E6:10 C#6:4 -:2 | D#6:6 C#6:4 B5:6 | F#5:10 B5:6 | D#6:6 E6:4 D#6:4 B5:2 | F#5:10 G#5:6 | G#5:6 F#5:4 E5:6 | F#5:12 -:4')
    high=tune('E6:6 D#6:4 B5:6 | C#6:12 B5:4 | D#6:6 C#6:4 B5:6 | F#5:12 G#5:4 | G#5:6 B5:4 E6:6 | D#6:12 B5:4 | B5:6 G#5:4 E5:6 | G#5:10 B5:2 D#6:4 | E6:6 D#6:4 B5:6 | C#6:8 E6:4 G#6:4 | F#6:6 E6:4 D#6:6 | B5:12 F#5:4 | D#6:6 E6:4 D#6:4 B5:2 | G#5:10 B5:6 | C#6:6 B5:4 G#5:6 | F#5:12 -:4',48*16)
    home=[x for x in moved(first,80*16) if x[0]<88*16]+[x for x in moved(high,32*16) if x[0]>=88*16];fly=first+high+home;ah=dict(n=3,detune=8,wide=.35,A=.035,D=.5,S=.86,R=.13,cut=3400,env=1500,fd=.3,fs=.6,q=.05,vib=.011,vibat=.2,glide=.07,air=.02)
    t.synth('voice',fly,.004,**ah);t.synth('breath',fly,.008,**{**ah,'n':5,'detune':16,'wide':1,'A':.07});t.synth('shine',fly,.004,n=2,detune=7,wide=.3,pulse=.5,A=.012,D=.4,S=.75,R=.1,cut=1100,env=3600,fd=.25,fs=.5,q=.15,vib=.008,vibat=.22,glide=.05)
    drift=tune('C#6:12 B5:4 | G#5:16 | B5:12 G#5:4 | E5:16 | A5:12 G#5:4 | E5:12 F#5:4 | F#5:14 -:2 | -:8 E5:4 F#5:4',32*16)+tune('C#5:8 E5:8 | G#5:12 F#5:4 | E5:8 G#5:8 | B5:12 C#6:4 | C#6:8 B5:8 | G#5:8 B5:8 | A5:8 E6:8 | F#5:14 -:2',64*16);t.synth('oo',drift,.01,n=5,detune=11,wide=.9,A=.12,D=.8,S=.9,R=.35,cut=2600,env=700,fd=.5,fs=.8,q=0,vib=.009,vibat=.25,glide=.09)
    # It calls in pieces while the piano tells, and climbs.
    chop=[(16*b+a,l,chord[b][1][j]+12,v) for b in story for a,l,j,v in(((2,1.4,2,.8),(5,1.4,3,1.),(8,2.6,2,.7)) if b%4==1 else ((6,1.4,1,.7),(9,1.4,2,.9),(12,3.,3,1.)) if b%4==3 else ())]+[(16*b+a,1.3,chord[b][1][(j+b)%4]+12+(12 if b%8>3 and j%2 else 0),.6+.05*(b%8)) for b in climb+climb2 if b%8<7 for j,a in enumerate((0,3,6,8,11,14) if b%8<4 else (0,2,3,5,6,8,10,11,13,14))];t.synth('chops',chop,.003,n=4,detune=12,wide=.6,A=.012,D=.2,S=.6,R=.09,cut=3200,env=1600,fd=.1,fs=.5,q=.05)
    # ---- What hangs in the air: a wide sheet of it that breathes with the kick, voices, and stars on glass that count in threes.
    whole=lambda bs,voices=slice(None),up=0,loud=1.:[(16*b,15.7,k_+up,loud) for b in bs for k_ in chord[b][1][voices]]
    t.synth('air',whole(bars)+whole(cloud+half+big,slice(2,4),12,.6),.0,n=6,detune=14,wide=1,A=.25,D=1.2,S=.92,R=.5,cut=850,env=800,fd=1.6,fs=1,q=.05,legato=1);t.synth('choir',whole(cloud+half,slice(0,4)),.02,n=5,detune=15,wide=1,A=.2,D=1,S=.92,R=.45,cut=2800,env=500,fd=1,fs=1,q=0,vib=.006,vibat=.2)
    glass=[(16*b+a,2.6,chord[b][1][(j*(3 if b%2 else 1)+b//2)%4]+(24 if j%3 else 12),(.9,.55,.7)[j%3]*(.75 if b in cloud else 1)) for b in bars for j,a in enumerate((0,3,6,9,12,14) if b not in cloud else (0,6,12))];t.piano('stars',glass,.003,index=1.05,ratio=3.5,tine=.25,D=.95,R=.28)
    # ---- What joins at speed: a drummer who plays everything, saws that push, a bass that growls, the voice an octave up and all of the choir.
    kit=run+climb+climb2+half
    t.drum('break',shelf.drums(36,1.),[x for b in kit for x in grid('9..5......97....' if b%2 else '9.7.......9.....',16*b)],1,.06);t.drum('break',shelf.drums(38,.8),[x for b in kit for x in grid('....9..3.4..9.35' if b%2 else '....9..4.3..9..4',16*b)],1,.08);t.drum('break',shelf.drums(42,.8),[x for b in kit for x in grid('7.7.6.7.7.6.7.7.',16*b)],.7,.1);t.drum('bell',shelf.drums(51,1.),[x for b in kit for x in grid('8...8...8...8...',16*b)],1,.06)
    push=lambda b:((0,2.2,1.),(3,2.2,.8),(6,2.6,.95),(10,2.2,.85),(13,2.4,.8)) if b%2==0 else ((0,2.2,.9),(4,1.6,.7),(6,2.6,.95),(10,2.2,.85),(12,1.6,.7),(14,1.8,.85))
    t.synth('saws',comp([b for b in bars if b not in cloud],chord,push,12)+comp(big+climb+climb2,chord,push,0,.8),.002,n=7,detune=20,wide=1,A=.003,D=.22,S=.5,R=.1,cut=1100,env=5200,fd=.14,fs=.25,q=.15);t.synth('growl',[(a,l,k_+12,v) for a,l,k_,v in low if a//16 not in cloud],n=3,detune=30,wide=.8,A=.004,D=.7,S=.8,R=.05,cut=260,env=2100,fd=.3,fs=.35,q=.42,drive=.75)
    t.synth('above',[x for x in moved(fly+tale,up=12,loud=.9) if x[2]<=93]+moved(drift,up=12,loud=.8),.006,n=3,detune=10,wide=.5,A=.03,D=.5,S=.85,R=.14,cut=2600,env=2600,fd=.3,fs=.6,q=.1,vib=.01,vibat=.2,glide=.06);t.synth('crowd',whole([b for b in bars if b not in cloud+half],slice(0,4),12,.8),.02,n=5,detune=17,wide=1,A=.1,D=1,S=.9,R=.3,cut=3800,env=700,fd=1,fs=1,q=0,vib=.007,vibat=.15)
    t.synth('comets',[(16*b+j,.9,chord[b][1][(j*3+b)%4]+(24 if j%4<2 else 12),.95 if j%4==0 else .6) for b in run+climb+climb2 for j in range(16)],.001,n=2,detune=9,wide=.7,A=.002,D=.12,S=.2,R=.07,cut=1300,env=6800,fd=.07,fs=.1,q=.3)
    # ---- The run-up: one chord on the piano, turned round, the air that comes in, and a roll.
    L=t.lead;x=np.zeros((int(L*t.step*SR),2));t.sampled('tale',grand,[(-L+1,8,k_,.55) for k_ in(56,59,61,64,68)],.004,1.4,R=.5);x=riser(L*t.step,77);add(t.track('sweep'),t.at(0)-len(x),x);t.synth('air',[(-L,L,k_,.9) for k_ in(56,59,61,64)],n=6,detune=14,wide=1,A=1.4,D=1.2,S=.95,R=.3,cut=700,env=1500,fd=2,fs=1,q=.05,legato=1);t.drum('roll',shelf.drums(38,.5),[(-8+i,.25+.09*i) for i in range(8)],1,.05);t.synth('voice',tune('E5:3 F#5:3',-6,.9),.0,**ah)
    if end:t.sampled('piano',grand,[(Z,40,k_,.8) for k_ in(33,45,56,59,61,64,68,73)],R=1.);t.synth('sub',[(Z,24,33,1.)],n=1,A=.003,D=1.8,S=.5,R=.5,cut=95,env=30,track=.4,q=0,sub=1.);t.synth('air',[(Z,34,k_,.9) for k_ in(56,59,61,64,68)],n=6,detune=14,wide=1,A=.05,D=2,S=.8,R=1.2,cut=850,env=800,fd=1.6,fs=1,q=.05);t.synth('voice',[(Z,20,80,.9)],**ah);t.piano('stars',[(Z+3*i,5,k_,.8) for i,k_ in enumerate((68,71,73,76,80,83,85,88))],index=1.05,ratio=3.5,tine=.25,D=1.4,R=.8);t.drum('kick',kick_,[(Z,1)])
    return beats
# ---- The garage, and what it is played with.
SUB=dict(n=1,A=.003,D=.4,S=.9,R=.03,cut=150,env=60,track=.1,q=0,sub=1.)
SOFT=dict(n=2,detune=6,wide=.3,pulse=.5,A=.01,D=.4,S=.75,R=.1,cut=900,env=2600,fd=.3,fs=.5,q=.15,vib=.006,vibat=.22,glide=.03)
def walk(bars,chord,pattern):
    """A bass line out of patterns: R the root, O the octave, F the fifth, N a step before the next root, in small letters softer; it holds as long as - follows."""
    out=[];root=lambda b:(lambda r:r+12 if r<30 else r)(chord[b%len(chord)][0])
    for b in bars:
        r,to,p=root(b),root(b+1),pattern(b)
        for i,c in enumerate(p):
            if c in '-.':continue
            l=1
            while i+l<16 and p[i+l]=='-':l+=1
            out.append((16*b+i,l*.88,{'r':r,'o':r+12,'f':r+7,'n':to-1 if to>=r else to+2 if to<r-2 else to+1}[c.lower()],.95 if c.isupper() else .72))
    return out
def comp(bars,chord,hits,up=0,loud=1.,voices=slice(None)):
    """Chords in a rhythm: hits are (start, length, how loud), or give them for a bar."""
    return [(16*b+a,l,k+up,v*loud) for b in bars for a,l,v in(hits(b) if callable(hits) else hits) for k in chord[b][1][voices]]
def menu(t,shelf,end):
    """HARBOUR LIGHTS: the garage at night with the doors open. 86 to the minute with a swing, soft drums, an
    electric piano and the theme on the flute. 32 bars: four times 8, the third by the strings."""
    song=('G9 F#m Em9 Asus Dmaj Bm9 Em A '*2+'G9 Gm6 F#m Bm9 Em A Dmaj D7 '+'G9 F#m Em Asus Dmaj Bm9 Em A ').split();chord=[CHORDS[c] for c in song];Z=32*16;t.swing=.24;t.again=0 if end else Z;bars=range(32);three=range(16,24)
    k=[x for b in bars for x in grid('9......69.......' if b%2==0 else '9.....6.9.....5.',16*b)];tick=[x for b in bars for x in grid('....8.......8...' if b%8<7 else '....8.......8..5',16*b)]
    t.drum('kick',kick(47,.3),k);t.drum('rim',shelf.drums(37,.5),tick);t.drum('snare',shelf.drums(38,.42),tick,.7);t.drum('snare',shelf.drums(38,.14),[x for b in bars for x in grid('.......3.2.....2',16*b)],.4);t.drum('hats',shelf.drums(42,.25),[x for b in bars for x in grid('6.4.6.4.6.4.6.43' if b%4<3 else '6.4.6.4.6.4.6...',16*b)],.5,.12);t.drum('open',shelf.drums(46,.25),[(16*b+14,.6) for b in range(3,32,4)],.5);t.drum('shaker',shelf.drums(82,1.),[x for b in three for x in grid('4253425342534253',16*b)],1,.12)
    t.drum('crash',shelf.drums(49,.45),[(0,.8),(8*16,.6),(16*16,.8),(24*16,.7)])
    bass=walk(bars,chord,lambda b:'R-----f-O---r-N-' if b%2 else 'R-----r---R-o---');t.synth('bass',bass,n=2,detune=5,A=.004,D=.35,S=.5,R=.06,cut=150,env=900,fd=.14,fs=.2,track=.25,q=.2,drive=.25);t.synth('sub',[(a,l,k_ if k_<42 else k_-12,v) for a,l,k_,v in bass],**SUB)
    t.piano('keys',comp(bars,chord,lambda b:((0,6,.7),(7,3,.42),(11,5,.55)) if b%2==0 else ((0,5,.68),(6,3,.42),(10,2,.4),(13,3,.5))),.006,index=1.3,tine=.4,D=2.2,R=.2);t.synth('pad',comp(bars,chord,((0,16,.8),)),n=5,detune=9,wide=1,A=.5,D=2,S=.9,R=.6,cut=700,env=500,fd=2,fs=1,q=.05,legato=1)
    t.guitar('chank',[[(16*b+i,3,chord[b][1][j]+12*u,.6) for b in bars for i,j,u in((2,0,1),(5,1,1),(9,2,0),(12,3,0),(14,1,1)) if j==v] for v in range(4)],ring=2.2,push=0,top=3800,bite=2)
    one=tune('F#5:6 E5:2 D5:4 B4:4 | C#5:6 B4:2 A4:8 | B4:4 D5:4 E5:6 D5:2 | E5:10 '+THEME+'| F#5:6 E5:2 F#5:4 A5:4 | F#5:6 E5:2 D5:8 | G5:4 F#5:4 E5:4 D5:4 | E5:10 -:6');four=tune('F#5:6 E5:2 D5:4 B4:4 | C#5:6 E5:2 F#5:8 | G5:4 F#5:4 E5:4 B4:4 | D5:10 '+THEME+'| F#5:6 E5:2 F#5:4 A5:4 | B5:6 A5:2 F#5:8 | G5:4 F#5:4 E5:4 D5:4 | E5:8 -:2 '+('A4:2 D5:2 E5:2' if not end else '-:6'),24*16)
    t.sampled('song',shelf.kit('flute'),one+four,.012,R=.22);t.synth('soft',moved(one+four,loud=.8),.006,**{**SOFT,'cut':700,'env':1400})
    two=tune('-:2 F#5:2 A5:2 B5:4 A5:2 F#5:4 | E5:2 F#5:2 E5:2 C#5:6 -:4 | -:2 G5:2 B5:2 D6:4 B5:2 A5:4 | G5:2 A5:2 E5:4 D5:2 E5:2 -:4 | -:2 F#5:2 A5:2 C#6:4 A5:2 F#5:4 | E5:2 F#5:2 A5:4 F#5:2 D5:2 -:4 | B5:3 A5:3 G5:2 F#5:4 D5:4 | E5:8 -:8',8*16);t.sampled('koto',shelf.kit('zither'),two,.01,2.5,R=.45);t.piano('bell',moved(two,loud=.6),.006,index=.8,ratio=2.,tine=.25,D=1.2,R=.3)
    bow=tune('F#5:8 D5:4 E5:4 | G5:6 E5:2 D5:4 A#4:4 | A4:4 C#5:4 E5:8 | D5:6 C#5:2 D5:8 | B4:4 D5:4 G5:4 F#5:4 | E5:6 C#5:2 A4:8 | F#5:12 E5:4 | F#5:6 E5:2 C5:4 D5:4',16*16);t.sampled('strings',shelf.kit('strings'),bow+moved(bow,up=-12,loud=.6),.01,R=.4);t.sampled('koto',shelf.kit('zither'),[x for b,w in((3,'-:2 E6:2 D6:2 A5:2'),(7,'E6:2 C#6:2 A5:2'),(17,'E6:2 D6:2 A#5:2'),(19,'F#6:2 D6:2 B5:2'),(23,'F#6:2 E6:2 C6:2'),(27,'-:2 E6:2 D6:2 A5:2')) for x in tune(w,16*b+8,.6)],.01,3,R=.5)
    line=tune('B3:16 | C#4:16 | B3:16 | D4:16 | C#4:16 | D4:16 | B3:16 | C#4:16',24*16);t.sampled('strings',shelf.kit('strings'),moved(line,loud=.7)+moved(line,up=12,loud=.5),.01,R=.5)
    if end:t.piano('keys',[(Z,30,k_,.7) for k_ in CHORDS['Dadd'][1]+[74]],index=1.3,D=2.4,R=.5);t.synth('sub',[(Z,20,38,1)],**{**SUB,'D':1.8,'S':.4,'R':.4});t.sampled('strings',shelf.kit('strings'),[(Z,24,k_,.7) for k_ in(50,57,62,66,69)],R=.7);t.sampled('koto',shelf.kit('zither'),tune('D5:1 F#5:1 A5:1 D6:1 E6:1 F#6:1 A6:8',Z+2,.7),.004,2.5,R=.6)
    return [t.at(a) for a,_ in t.all(k)]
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
DESK['sunset']=(dict(kick=dict(level=-22.5,low=38),thump=dict(level=-23,high=160),snare=dict(level=-20.5,low=140,plate=.16,hall=.05,fx=[pb.Compressor(-18,3,3,90),pb.PeakFilter(200,2,1),pb.HighShelfFilter(6000,2,.7)]),hats=dict(level=-30,low=2500,pan=.18,ride=[(32,48,-3)]),claps=dict(level=-24.5,low=500,plate=.22,width=1.2),snaps=dict(level=-29,low=700,plate=.3,pan=-.2),tamb=dict(level=-30,low=3000,pan=-.35),shaker=dict(level=-32,low=4000,pan=.4),
  toms=dict(level=-21.5,low=60,plate=.22),crash=dict(level=-27,low=500,hall=.15),sweep=dict(level=-33,low=400,hall=.2),sticks=dict(level=-24,low=300,plate=.2),
  bass=dict(level=-18.5,low=40,duck=(.25,.1)),sub=dict(level=-25,high=120,duck=(.35,.1)),acoustic=dict(level=-25,low=130,pan=-.75,plate=.06,ride=[(32,48,-1.5)]),other=dict(level=-25,low=130,pan=.75,plate=.06,ride=[(32,48,-1.5)]),chank=dict(level=-26.5,low=300,pan=.35,plate=.12,echo=.05),organ=dict(level=-25,low=140,hall=.08,duck=(.15,.12),ride=[(32,48,-1.5)]),
  whistle=dict(level=-17.4,low=420,plate=.2,hall=.12,echo=.12),crew=dict(level=-25,low=420,plate=.25,hall=.15),talk=dict(level=-18.8,low=200,plate=.12,echo=.2),lead=dict(level=-16.6,low=200,plate=.14,hall=.08,echo=.16,ride=[(56,64,-.8)]),horns=dict(level=-21.5,low=180,plate=.18,hall=.08),brass=dict(level=-21.3,low=150,plate=.14,hall=.16),
  left=dict(layer='more',level=-23.5,low=120,pan=-.85),right=dict(layer='more',level=-23.5,low=120,pan=.85),push=dict(layer='more',level=-23,low=220,plate=.2,hall=.08),fire=dict(layer='more',level=-26,low=400,plate=.1),three=dict(layer='more',level=-25,low=420,plate=.25,hall=.15),gang=dict(layer='more',level=-25,low=500,plate=.3),rattle=dict(layer='more',level=-29,low=3000,pan=-.3),bright=dict(layer='more',level=-29,low=2500,pan=.25)),
  dict(hall=(1.6,.6),plate=(.6,.3,.003,8),echo=(.32,2600),ride=[(8,24,-1.2),(24,28,-1),(32,48,.6),(48,52,-1.4),(52,56,-.7),(56,64,.3)]))
DESK['sunrise']=(dict(low=dict(level=-20,high=4000,hall=.18),thump=dict(level=-24,high=140),taiko=dict(level=-22.5,low=50,hall=.28),skins=dict(level=-24.5,low=70,hall=.14,pan=.12),bells=dict(level=-29.5,low=3000,hall=.18,pan=-.3),seeds=dict(level=-30,low=3500,pan=.32,hall=.06),clap=dict(level=-26.5,low=500,hall=.3,width=1.3),tom=dict(level=-23,low=60,hall=.3),crash=dict(level=-28,low=600,hall=.3),sweep=dict(level=-31,low=500,hall=.3),
  harp=dict(level=-21.5,low=200,hall=.24,echo=.08,pan=-.18,fx=[pb.HighShelfFilter(4500,4,.7)],ride=[(24,48,-2),(56,72,-2.5)]),marimba=dict(level=-24.5,low=220,hall=.2,pan=.32,ride=[(32,48,-1),(56,72,-1.5)]),pizz=dict(level=-19.5,low=38,duck=(.2,.1),hall=.06),sub=dict(level=-26,high=120,duck=(.3,.1)),bows=dict(level=-24,low=90,hall=.22,pan=.25,fx=[pb.HighShelfFilter(4000,3,.7)],ride=[(32,48,-1),(56,72,-1.5)]),cello=dict(level=-24.5,low=70,hall=.26,pan=.3),
  flute=dict(level=-18.2,low=400,hall=.34,echo=.1,fx=[pb.HighShelfFilter(4500,4,.7)]),dance=dict(level=-26,low=500,hall=.35,pan=.22),violins=dict(level=-17,low=230,hall=.32,pan=-.14,fx=[pb.PeakFilter(3200,2.5,.8),pb.HighShelfFilter(5500,2.5,.7)],ride=[(16,24,-1.5)]),tune=dict(level=-19.8,low=120,hall=.34,pan=.1),veil=dict(level=-26,low=140,hall=.5),
  kettle=dict(layer='more',level=-22,low=50,hall=.3),brass=dict(layer='more',level=-22.5,low=90,hall=.28),runs=dict(layer='more',level=-26,low=300,hall=.35,pan=-.2),high=dict(layer='more',level=-26.5,low=500,hall=.4,pan=-.2),choir=dict(layer='more',level=-23,sung='ah',low=200,hall=.45),gallop=dict(layer='more',level=-25,low=70,hall=.22),jingle=dict(layer='more',level=-31,low=3000,pan=-.35,hall=.1),splash=dict(layer='more',level=-28,low=700,hall=.25)),
  dict(hall=(2.8,.4,.018),plate=(.85,.2,.004,8),echo=(.36,3000),ride=[(8,16,-1.6),(16,24,-.9),(24,28,-1),(32,48,.6),(48,52,-2),(52,56,-1.3),(56,72,.9)]))
DESK['tokyo']=(dict(kick=dict(level=-17.8,high=7000),punch=dict(level=-24,low=60),clap=dict(level=-21.5,low=350,plate=.3,hall=.06,width=1.2),snare=dict(level=-24,low=200,plate=.25),hats=dict(level=-28,low=5000,pan=.1),open=dict(level=-28.5,low=5000,pan=-.12),rim=dict(level=-26,low=300,hall=.5,echo=.4,pan=-.2),crash=dict(level=-27,low=600,hall=.25),sweep=dict(level=-28,low=200,hall=.3),boom=dict(level=-21,high=2000,hall=.1),taiko=dict(level=-22,low=45,high=5000,hall=.25),
  grit=dict(level=-19.5,low=85,duck=(.55,.13),fx=[pb.Distortion(16),pb.PeakFilter(700,3,.8),pb.LowpassFilter(2600),pb.LowpassFilter(3600)]),sub=dict(level=-20.5,high=110,duck=(.7,.13)),dark=dict(level=-27,low=150,duck=(.45,.2),hall=.3),choir=dict(level=-24,sung='oh',low=170,duck=(.35,.2),hall=.5),chant=dict(level=-24,sung='ah',low=250,duck=(.2,.12),hall=.3,echo=.12),
  bell=dict(level=-18.2,low=430,duck=(.2,.1),plate=.18,hall=.14,echo=.14,fx=[pb.PeakFilter(1000,2,.8),pb.LowpassFilter(7500)]),far=dict(level=-24.5,low=480,hall=.45,echo=.4,pan=-.25),shamisen=dict(level=-18.5,low=300,plate=.18,hall=.12,echo=.16,pan=.08),race=dict(level=-21.5,low=350,plate=.14,echo=.08,pan=.3),pick=dict(level=-31,low=900,plate=.15),koto=dict(level=-18.5,low=160,hall=.5,echo=.25),chime=dict(level=-22,low=500,hall=.6,echo=.2),
  reese=dict(layer='more',level=-22,low=130,duck=(.5,.13)),higher=dict(layer='more',level=-25,low=900,plate=.2,echo=.2),gong=dict(layer='more',level=-23.5,low=300,duck=(.4,.13),hall=.2),fast=dict(layer='more',level=-28,low=5000,pan=-.2),drums=dict(layer='more',level=-23.5,low=60,hall=.2)),
  dict(hall=(3.2,.75),plate=(.7,.3,.002,8),echo=(.42,2600),ride=[(8,24,-1),(24,28,-1.6),(28,32,-.8),(32,48,.4),(48,56,-1.6),(56,72,.8)]))
DESK['tokyo'][0]['break']=dict(layer='more',level=-26.5,low=250,plate=.2)
DESK['sky']=(dict(kick=dict(level=-20.5,high=9000),punch=dict(level=-25,low=50,high=6000),snare=dict(level=-20.5,low=130,plate=.16,hall=.04),crack=dict(level=-27,low=900,plate=.25,width=1.3),ghosts=dict(level=-31,low=200,plate=.12),hats=dict(level=-30,low=4500,pan=.14),open=dict(level=-31,low=4000,pan=-.15),shaker=dict(level=-32,low=4500,pan=-.28),ride=dict(level=-30,low=2500,pan=.24,hall=.08),
  roll=dict(level=-26,low=180,plate=.25,hall=.12),heart=dict(level=-21,high=1500,hall=.12),far=dict(level=-23,low=140,hall=.55,plate=.2),toms=dict(level=-24,low=60,plate=.25,hall=.1),crash=dict(level=-27.5,low=600,hall=.3),sweep=dict(level=-29,low=300,hall=.35),boom=dict(level=-22,high=2000,hall=.12),
  sub=dict(level=-19.5,high=120,duck=(.55,.12)),warm=dict(level=-22,low=80,high=2600,duck=(.4,.12)),piano=dict(level=-23,low=150,hall=.18,echo=.06,duck=(.15,.12),fx=[pb.PeakFilter(1600,-2,.7),pb.HighShelfFilter(4500,2.5,.7)],ride=[(48,64,-.6),(80,96,-.6)]),tale=dict(level=-18.6,low=110,hall=.34,echo=.14,fx=[pb.HighShelfFilter(4500,3,.7)]),
  voice=dict(level=-15.6,sung='ah',low=260,plate=.1,hall=.26,echo=.2),breath=dict(level=-25,sung='oo',low=240,hall=.5,echo=.2),shine=dict(level=-20.4,low=420,hall=.24,echo=.22),oo=dict(level=-19.5,sung='oh',low=220,hall=.55,echo=.25),chops=dict(level=-21.5,sung='ah',low=300,plate=.16,hall=.25,echo=.4),
  air=dict(level=-26,low=170,duck=(.5,.18),hall=.35,width=1.25),choir=dict(level=-24,sung='ah',low=200,hall=.55),stars=dict(level=-26.5,low=700,hall=.3,echo=.4,pan=.12,width=1.2,ride=[(32,40,2)]),
  growl=dict(layer='more',level=-23.5,low=130,duck=(.45,.12)),saws=dict(layer='more',level=-23,low=260,duck=(.45,.13),hall=.18,echo=.1),above=dict(layer='more',level=-25.5,low=600,hall=.35,echo=.2),crowd=dict(layer='more',level=-25,sung='ah',low=300,duck=(.3,.15),hall=.45),comets=dict(layer='more',level=-27,low=900,duck=(.3,.12),hall=.15,echo=.25,width=1.2),bell=dict(layer='more',level=-30,low=2500,pan=-.2)),
  dict(hall=(3.,.4,.02),plate=(.8,.25,.004,8),echo=(.42,3200),ride=[(16,24,-1.4),(24,32,-.8),(32,40,-2.4),(40,46,-1.4),(46,48,-.8),(48,64,.6),(64,72,-.8),(72,78,-1.2),(78,80,-.6),(80,99,.9)]))
DESK['sky'][0]['break']=dict(layer='more',level=-24,low=70,plate=.14,hall=.04)
DESK['menu']=(dict(kick=dict(level=-21.5,high=3500),rim=dict(level=-26,low=250,hall=.16,pan=-.05),snare=dict(level=-27,low=150,plate=.2,hall=.08),hats=dict(level=-31,low=4000,pan=.15),open=dict(level=-33,low=3500,pan=-.1),shaker=dict(level=-34,low=4500,pan=.3),crash=dict(level=-33,low=500,hall=.25),bass=dict(level=-22,low=45,high=2500,duck=(.35,.14)),sub=dict(level=-27,high=130,duck=(.5,.15)),
  keys=dict(level=-21.5,low=110,hall=.24,echo=.14,duck=(.15,.14),fx=[pb.Chorus(.6,.2,7,0,.4)]),pad=dict(level=-29,low=160,hall=.4,duck=(.3,.2)),chank=dict(level=-28,low=220,pan=-.3,hall=.22,echo=.16),song=dict(level=-19.5,low=280,hall=.42,echo=.2),soft=dict(level=-28,low=240,hall=.3,echo=.2),koto=dict(level=-21.5,low=240,hall=.4,echo=.26,pan=.15),bell=dict(level=-27,low=300,hall=.4,echo=.3),strings=dict(level=-22,low=150,hall=.45)),
  dict(hall=(2.6,.6),plate=(.85,.2,.004,8),echo=(.42,2600)))
DESK['piece']=dict(koto=dict(level=-20,low=260,hall=.6,echo=.3),bell=dict(level=-26,low=800,hall=.6,echo=.3),keys=dict(level=-23,low=90,hall=.4),pad=dict(level=-25,low=150,hall=.4)),DESK['calm'][1]
# Where that layer joins in the piece as a whole, for who listens to it without the game (bars, dB).
PIECE=dict(duel=[(-2,0,-40),(0,8,-3),(8,16,-40),(16,24,-9),(24,28,-40),(28,32,-3),(32,48,-1),(48,52,-40),(52,56,-9),(56,64,-4),(64,90,0)],
 sunset=[(-2,0,-40),(0,8,-6),(8,16,-40),(16,24,-10),(24,28,-40),(28,32,-6),(32,40,-4),(40,48,-1),(48,56,-40),(56,64,-3),(64,90,0)],
 sunrise=[(-2,4,-40),(4,8,-8),(8,16,-40),(16,24,-12),(24,28,-40),(28,32,-6),(32,40,-3),(40,48,-1),(48,56,-40),(56,64,-2),(64,99,0)],
 sky=[(-2,8,-40),(8,16,-7),(16,24,-40),(24,32,-9),(32,40,-40),(40,48,-7),(48,56,-4),(56,64,-1),(64,72,-9),(72,80,-6),(80,88,-2),(88,120,0)],
 tokyo=[(-2,4,-40),(4,8,-5),(8,16,-40),(16,24,-9),(24,28,-40),(28,32,-6),(32,40,-4),(40,48,-1),(48,56,-40),(56,64,-2),(64,99,0)])
# name: what fills it, bpm, bars, run-up in sixteenths, and how loud it is (LUFS). A tune of 2 bars plays once.
TUNES={'duel':(duel,150,80,24,-11),'sunset':(sunset,112,64,17.92,-12),'sunrise':(sunrise,189,72,30.24,-12,24),'tokyo':(tokyo,132,72,21.12,-11.5),'sky':(sky,174,96,27.84,-11.5),'menu':(menu,86,32,0,-15),'calm':(calm,75,16,0,-16),'win':(win,150,2,0,-12),'piece':(piece,150,2,0,-17)}
def make(name,shelf,end=False):
    fill,bpm,bars,lead,loud,*bar=TUNES[name];t=Tune(bpm,bars+(3 if end else 2 if bars>2 else 1),lead,3 if end or bars==2 else 1,*bar);beats=fill(t,shelf,end);return t,beats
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
            if 'more' in out:x=limit(x+out['more']*ride(t,PIECE[name]))
            sf.write(wav/f'{name}.wav',x,SR);continue
        a=t.at(2*t.bar);b=a+t.at(TUNES[name][2]*t.bar)-t.at(0);info={} if once else dict(lead=round(t.lead*t.step,4),start=round(a/SR,5),end=round(b/SR,5))
        for k,x in out.items():
            if k=='base' or not once:info[k]=mp3(x if once else loop(x,a,b),{'base':112,'more':80}[k] if name=='duel' else {'base':96,'more':64}[k])
        old[name]=json.dumps(info,separators=(',',':'));print(name,{k:len(v) if isinstance(v,str) else v for k,v in info.items()})
    if not wav:file.write_text("""// The music, written and played by tools/music.py. Don't edit by hand. A tune starts with a run-up of
// `lead` seconds and goes round from `start` to `end`, one without these plays once. `more` runs beside
// `base` and joins in at speed (jukebox.js).
const tunes={
"""+'\n'.join(f'{k}:{old[k]},' for k in TUNES if k in old)+'\n};\n')
