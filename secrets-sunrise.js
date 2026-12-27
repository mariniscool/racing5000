'use strict';
// The secret places of Sunrise Pass (secrets.js says what a place is, props-secret.js has
// what they are built with).
(()=>{
const {dice}=azure,smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
const steer=(p,s,l,y=0,turned=0,k=1)=>azure.stand(s,l,y,turned,k);
// ---- Mushroom Hollow: under the mountain between Mist Valley and Red Canyon mushrooms as
// high as houses give light, and somebody lives in them.
const hues=[0x3fe8d0,0x5ab4ff,0xb07aff,0xff7ac0,0x7cf08a],soil=[0x3c4a58,0x33424e,0x46525c],mossy=[0x2f7a68,0x27685e,0x3a8a6c];
const hollowBay=den.bay({low:0x3e4a44,mid:0x56645a,high:0x46524c,roof:0x3a4440,glow:0x5affd8,made:surface.rock});
// One mushroom, h high with a cap r wide; `home` puts a door and windows in it.
function mushroom(s,l,y,h,r,col,k,home){
 const foot=at(s,l,y),lean=[.09*h*(dice(k)-.5)*2,.09*h*(dice(k,1)-.5)*2],n=14,c=new T.Color(col),m=den.gem(),pale=new T.Color(0xe8dcd0).lerp(c,.25);
 const ring=(t,q,up=0)=>Array.from({length:n+1},(_,i)=>{const a=2*PI*i/n,b=t*t;return V(foot.x+lean[0]*b+q*cos(a),foot.y+h*t+up,foot.z+lean[1]*b+q*sin(a))});
 const tie=(a,b,f)=>{for(let i=0;i<n;i++)f(a[i],a[i+1],b[i+1],b[i],i)};
 const stem=[[-.05,.36],[.06,.27],[.25,.2],[.6,.155],[.98,.15]].map(([t,q])=>ring(t,q*r));
 for(let j=0;j<4;j++)tie(stem[j],stem[j+1],(a,b,q,d,i)=>quad(surface.plaster,a,b,q,d,den.paint(a,pale,.35+.18*j).clone().multiplyScalar(i&1?.86:1)));
 // Gills below, bright toward the stem, and the cap, brightest at its rim.
 const rim=ring(1,r,-.1*r),bright=c.clone().lerp(new T.Color(0xffffff),.3);
 tie(ring(.99,.14*r),rim,(a,b,q,d,i)=>{for(let u=0;u<2;u++){const p0=a.clone().lerp(b,u/2),p1=a.clone().lerp(b,(u+1)/2),q0=d.clone().lerp(q,u/2),q1=d.clone().lerp(q,(u+1)/2);quad(lit,p0,p1,q1,q0,bright.clone().multiplyScalar(u?.95:.62),0,1,c.clone().multiplyScalar(u?.5:.34))}});
 const cap=[[1,-.1,.95],[.97,.06,.8],[.8,.26,.5],[.5,.42,.35],[.2,.49,.3],[.001,.5,.3]].map(([q,up,glow])=>[ring(1,q*r,up*r),glow]);
 for(let j=0;j<5;j++)tie(cap[j][0],cap[j+1][0],(a,b,q,d)=>{const [e,g]=[cap[j][1],cap[j+1][1]];for(const [v,u] of [[a,e],[b,e],[q,g],[a,e],[q,g],[d,g]])emit(m,v,c,u,2+dice(k))});
 for(let i=0;i<11;i++){
  const a=i*2.4+k,q=.25+.6*((i*.618+dice(k,3))%1),up=.5*(1-q*q)+.01,w=r*(.05+.06*dice(k,i)),o=V(foot.x+lean[0]+q*r*cos(a),foot.y+h+up*r,foot.z+lean[1]+q*r*sin(a)),e1=V(-sin(a),0,cos(a)),e2=V(cos(a),-q*1.05,sin(a)).normalize();
  const f=j=>o.clone().addScaledVector(e1,w*cos(j*PI/3)).addScaledVector(e2,w*sin(j*PI/3));for(let j=0;j<6;j+=2)quad(lit,o,f(j),f(j+1),f(j+2),bright)
 }
 flare(group,V(foot.x+lean[0],foot.y+h*.93,foot.z+lean[1]),r*3.2,col,.32);
 if(home){
  const p=azure.pen(steer(0,s,l,y)),z=-.27*r-.12;
  p.box(0,1.15,z,1.5,2.3,.3,0x6a4428,surface.wood);p.put('drum',0,2.3,z,.75,.3,.75,0x6a4428,surface.wood,0,PI/2);p.box(0,1.1,z-.16,1.1,1.9,.06,0xa85a34,surface.wood);p.put('ball',.35,1.1,z-.25,.07,.07,.07,0xffd070,lit);
  for(const [x,h1] of [[-.1*r-.2,h*.42],[.09*r,h*.58]]){p.put('drum',x,h1,-.2*r,.55,.3,.55,0x6a4428,surface.wood,0,PI/2);p.put('drum',x,h1,-.2*r-.12,.4,.12,.4,0xffc868,lit,0,PI/2)}
  p.box(1.3,1.7,z-.4,.08,.1,.9,0x4a3220);p.put('ball',1.3,1.4,z-.8,.2,.28,.2,0xffd080,lit);flare(group,at(s,l-Math.sign(l)*(.3*r+1),y+1.6),5,0xffb050,.7)
 }
}
// Big ones [s, l, height, width of the cap, colour, home]; they light the cave.
const grown=Array.from({length:26},(_,i)=>{const d=i%2?1:-1,big=i%5===2;return [1612+i*9.4+3*dice(i),d*(11.5+(big?7:0)+7*dice(i,2)),(big?15:6.5)+5*dice(i,3),(big?9.5:4)+2.6*dice(i,4),hues[(i*2+(i>>2))%5],i%3===0]});
const worms=(s,l,h,long,col)=>{const c=new T.Color(col),p=at(s,l,h);for(const [x,z] of [[.03,0],[0,.03]])quad(lit,V(p.x-x,p.y,p.z-z),V(p.x+x,p.y,p.z+z),V(p.x+x,p.y-long,p.z+z),V(p.x-x,p.y-long,p.z-z),c.clone().multiplyScalar(.12),0,1,c.clone().multiplyScalar(.55));for(let y=.6;y<long;y+=.7+.5*dice(s+y,l)){const r=.05+.05*dice(l,y);quad(lit,V(p.x-r,p.y-y,p.z),V(p.x,p.y-y-r,p.z+r),V(p.x+r,p.y-y,p.z),V(p.x,p.y-y+r,p.z-r),c)}};
function snail(p,k){
 p.put('ball',0,.55,0,2.6,.55,.8,0x9aa890,surface.plain);p.put('ball',2.2,1.2,0,.55,1,.5,0xa8b49c,surface.plain);
 for(let i=0;i<14;i++){const a=i*.62,r=1.5-.09*i;p.put('ball',-.4+r*.75*cos(a),2+r*.75*sin(a),0,.95-.05*i,.95-.05*i,1.05-.03*i,[0xff9ac8,0xb07aff,0x5ab4ff][k%3],i%3===0?lit:surface.plain)}
 for(const z of [-.25,.25]){p.put('stem',2.5,2.4,z,.06,1.1,.06,0xa8b49c,surface.plain,0,0,-.2);p.put('ball',2.62,2.95,z,.13,.13,.13,0xeafff0,lit)}
}
const mushrooms={id:'mushrooms',tokens:['CAP',0x65ffbc,[2.3,-1.6,-2.5]],name:'MUSHROOM HOLLOW',hint:'The tunnel out of Mist Valley has a green shine on one wall',
 sound:['cicadas',.6],
 from:1395,to:2016,side:1,half:6.2,hall:[205,452],
 bends:[[0,170,.22],[190,120,-.36],[330,110,.16]],home:[415,580],
 sky:{...skies.night,exposure:1.1,light:[.4,1.1,0xa8ffe0,.4],sky:[0x0e4248,0x0c3040,0x081c2c,0x0c2c30],glow:[0x2fb8a0,0,2],ambient:[0x9ce8dc,0x4a7a9a,1.15],haze:[.0058,400],stars:0,moon:[-.3,.3,0],lamps:1,saturation:1.12,stripes:[0x7cffd8,0x5ab4ff,0xff7ac0]},
 dust:[0xd8ff90,-.12,.09,1.6],
 site:hollowBay.site,
 signal:p=>[[p.gap[0]+46,8,4.4,0x3fe8c0,14,170],[p.gap[1]-22,p.x(p.gap[1]-22),4.6,0x3fe8c0,17,190],[p.door+4,p.x(p.door),4.4,0x5affd0,16,190]],
 lamps:()=>grown.map(([s,l,h,r,c])=>[s,l*.8,min(5,h*.7),c,6+r,160]),
 mouth:p=>[
  ['bay',p.gap[0],p.gap[1],()=>{
   hollowBay.face(p,den.passage(undefined,6.4,14));
   // The first small ones grow along the foot of the wall.
   for(let s=p.gap[0]+30,k=0;s<p.door-2;s+=5+4*dice(k),k++)mushroom(s,p.x(s)+secrets.LANE+.75,0,.8+1.5*dice(k,2),.5+.7*dice(k,3),hues[k%5],k)
  },true],
  ['way in',p.sill,p.start+3,()=>{
   den.light(Array.from({length:8},(_,i)=>[p.sill+4+8*i,i&1?6.4:-6.4,1.6,hues[i%5],14,1.3]));den.way(p.sill,p.start+2,{tint:0x6a7068,glow:0x5affd8,base:.75,ring:den.passage(undefined,6.4,14),road:{col:0x54585a}});
   for(let i=0;i<18;i++){const s=p.sill+2+(p.start-p.sill)*i/18;mushroom(s,(i&1?1:-1)*(6.5+.3*dice(i)),0,1+2*dice(i,2),.6+.8*dice(i,3),hues[(i>>1)%5],i)}
  }]],
 make:p=>{
  const {start,end}=p,shape=den.cavern({w:(s,d)=>25+9*den.noise(s/38,d+3)-14*(1-min(1,(s-start)/26,(end-s)/26))**2,h:s=>23+8*den.noise(s/31,8)-9*(1-min(1,(s-start)/30,(end-s)/30))**2,low:-.4,n:40,rough:3});
  const tone=(i,k)=>new T.Color(i<6||i>34?mossy[(i+k)%3]:soil[(i*5+k)%3]).multiplyScalar(.8+.45*dice(i,k)),tube=den.passage(undefined,6.4,40),top=(s,l)=>shape(s,0).reduce((h,q)=>abs(q[0]-l)<2.5?max(h,q[1]):h,0);
  const floorAt=(s,l)=>{const a=abs(l)-half(s)-.5;return a<0?0:-.15+min(a,3)*.12*(den.noise(s/7,l/5)*2-.4)+max(0,a-9)*.13*den.noise(s/13,l/9+4)*2};
  return [
   ...[0,1,2,3].map(k=>{const a=start+(end-start)*k/4,b=start+(end-start)*(k+1)/4;return ['hall '+k,a,b,()=>{
    den.light(grown.filter(([s])=>s>a-40&&s<b+40).map(([s,l,h,r,c])=>[s,l,h*.8,c,10+2.4*r,1.7]));
    den.skin(a,b,3.2,shape,tone,surface.rock,.55);
    if(k===0)den.wall(start,tube,shape,tone,surface.rock,6,.5,3,-1);if(k===3)den.wall(end,tube,shape,tone,surface.rock,6,.5,3);
    // Moss in soft hills on both sides.
    for(let s=a;s<b-.1;s+=3)for(const d of [-1,1]){const e=min(b,s+3),w=[0,1.2,3,5.5,8.5,12,16,21,28].map(x=>half(s)+.45+x);for(let i=0;i<8;i++){const g=(q,l)=>at(q,d*l,floorAt(q,d*l)-(i===0&&l===w[0]?.02:0));quad(surface.grass,g(s,w[i]),g(s,w[i+1]),g(e,w[i+1]),g(e,w[i]),den.paint(at((s+e)/2,d*(w[i]+w[i+1])/2,.5),new T.Color(mossy[(floor(s/3)+i)%3]).multiplyScalar(1.15),.6).clone())}}
    den.lane(a,b,{col:s=>dice(floor(s/4),3)<.5?0x4c5256:0x545a5c,edge:0x7cffd8});
    grown.forEach(([s,l,h,r,c,home],i)=>{if(s>=a&&s<b)mushroom(s,l,floorAt(s,l)-.2,h,r,c,i,home)});
    for(let i=0;i<46;i++){const s=a+(b-a)*(i+dice(i,k))/46,l=(i&1?1:-1)*(7.6+15*dice(i,k+3)**1.4);mushroom(s,l,floorAt(s,l)-.1,.7+2.6*dice(i,k+4)**2,.5+1.3*dice(i,k+5)**2,hues[floor(5*dice(i,k+6))],i+k*50)}
    for(let i=0;i<34;i++){const s=a+(b-a)*(i+dice(i,k+8))/34,l=(i&1?1:-1)*(8+13*dice(i,k+9)),y=floorAt(s,l);if(i%3)mist.fern(azure.pen(steer(p,s,l,y-.05,i,.9+.8*dice(i,2))),i);else mist.stone(azure.pen(steer(p,s,l,y-.2,i,.7+.7*dice(i,2))),i)}
    // Roots come through the roof, and glowworms hang their threads.
    for(let i=0;i<10;i++){const s=a+(b-a)*(i+dice(i,k))/10,l=(dice(i,k+2)-.5)*36,h=top(s,l)-.4;if(h>9)for(let j=0;j<3;j++){let q=[s+j*.6,l+j*.5,h],r=.42;for(let u=0;u<6;u++){const n=[q[0]+2.4*(dice(i*3+j,u)-.5),q[1]+2.4*(dice(i*3+j,u+9)-.5),q[2]-1.1-.6*dice(j,u)],a0=at(...q),b0=at(...n),x=V(r,0,0),z=V(0,0,r);for(const g of [x,z])quad(surface.wood,a0.clone().sub(g),a0.clone().add(g),b0.clone().addScaledVector(g,.8),b0.clone().addScaledVector(g,-.8),den.paint(a0,0x7a6450,.7).clone());q=n;r*=.8}}}
    for(let i=0;i<105;i++){const s=a+(b-a)*dice(i,k+20),l=(dice(i,k+21)-.5)*44,h=top(s,l)-.6;if(h>9)worms(s,l,h,1.5+6*dice(i,k+22)**2,[0x9affe8,0x7cd0ff,0xc8ffb0][i%3])}
    if(k&1)snail(azure.pen(steer(p,a+30,k===1?9.6:-10.5,.1,k===1?.3:-.4,.95)),k)
   }]}),
   ['way out',end-2,p.to,()=>{
    den.light(Array.from({length:22},(_,i)=>[end+3+8*i,i&1?6.4:-6.4,1.6,hues[i%5],14,1.2]));den.way(end-2,p.to,{tint:0x6a7068,glow:0x5affd8,base:.9,dark:s=>.6*p.dark(s),road:{col:0x54585a}});
    for(let i=0;i<26;i++){const s=end+2+4.6*i;if(s<p.to-24)mushroom(s,(i&1?1:-1)*(half(s)+.45),0,.9+1.8*dice(i,2),.55+.7*dice(i,3),hues[(i>>1)%5],i)}
   }]]
 }};
// ---- The golden tomb: the kings of Red Canyon lie under the mountains, below a sky of lapis
// with stars of gold. Somebody keeps their fires burning.
const SAND=[0xe0b680,0xd2a26c,0xecc896,0xc8945e],GOLD=0xffc44a,LAPIS=0x1c3a8c,W=17.5,H=19;
const tombBay=den.bay({low:0xa87848,mid:0xe0b680,high:0xc08a50,roof:0x7a5636,glow:0xffb040,floor:0x9a7a54,made:surface.rock,
 extra:(s,d,p,l)=>{if(s%8===0){box(s,d*(l-.2),3.3,.7,6.6,.9,0xc8945e,surface.rock);box(s,d*(l-.62),3.4,.1,2.2,.5,0xffc44a,surface.plain)}else if(s%8===4)for(let i=0;i<4;i++)box(s+1.4*(dice(s,i)-.5),d*(l-.06),1.7+.75*i,.08,.3+.2*dice(s,i+3),.24+.5*dice(s,i+5),0xffb040,lit)}});
const sign=(p,x,y,z,k,c=0xffb648,m=lit)=>{const q=(a,b,w,h)=>p.box(x+a,y+b,z,w,h,.08,c,m);[()=>{q(0,.3,.5,.12);q(0,-.1,.12,.8)},()=>{q(-.2,0,.12,.7);q(.2,0,.12,.7);q(0,.3,.5,.12)},()=>{q(0,.25,.6,.1);q(0,0,.6,.1);q(0,-.25,.6,.1)},()=>{q(0,.1,.45,.45);q(0,-.35,.6,.1)},()=>{q(-.15,.1,.1,.5);q(.1,-.1,.5,.1);q(.25,.25,.16,.16)}][floor(5*dice(k,7))]()};
// A column like a bunch of papyrus, painted in bands.
function papyrus(p,h,k){
 const r=1.35;p.put('drum',0,.4,0,r*1.5,.8,r*1.5,SAND[1],surface.rock);p.put('tube',0,h/2,0,r,h,r,SAND[k%2*2],surface.rock);
 for(const [y,c] of [[1.3,LAPIS],[1.8,GOLD],[h*.52,0x2f9a88],[h*.52+.5,GOLD],[h*.52+1,0xc84a30],[h-3.6,GOLD],[h-3.1,LAPIS],[h-2.6,0x2f9a88]])p.put('drum',0,y,0,r+.07,.42,r+.07,c,c===GOLD?surface.plain:surface.plaster);
 p.put('cone',0,h-1,0,r*1.9,2.6,r*1.9,0x2f9a88,surface.plaster,0,PI);p.put('drum',0,h+.2,0,r*1.95,.5,r*1.95,GOLD);p.box(0,h+.8,0,r*2.6,.8,r*2.6,SAND[1],surface.rock);
 for(let i=0;i<5;i++)for(const a of [-.6,0,.6]){const y=3+1.15*i,q=.12;p.box((r+.05)*sin(a),y,-(r+.05)*cos(a),.5,.55-.3*dice(i,a+k),q,GOLD,i%2?lit:surface.plain,-a)}
}
// A heap of gold with jewels, r wide.
function hoard(s,l,y,r,k){
 const p=azure.pen(azure.stand(s,l,y,k));p.put('cone',0,r*.24,0,r,r*.5,r,GOLD);p.put('cone',r*.5,r*.15,r*.3,r*.7,r*.36,r*.7,0xe8a83a);
 for(let i=0;i<26;i++){const a=i*2.4,q=r*(.25+.8*dice(k,i));p.put('drum',q*cos(a),max(.05,r*.44*(1-q/r)),q*sin(a),.2,.06,.2,i%3?0xffd668:0xfff0b0,i%4?surface.plain:lit,a,.5*dice(i),.4)}
 for(let i=0;i<5;i++){const a=i*1.5+k,q=r*.6*dice(k,i+30);den.shard(at(s+q*cos(a),l+q*sin(a),y+r*.4*(1-q/r)),V(.3*cos(a),1,.3*sin(a)),.5+.3*dice(i,k),.17,new T.Color([0xff3050,0x30e090,0x40a0ff,0xc060ff][i%4]),i,5)}
 if(k%2){p.box(r*.9,.5,-.3,1.7,.9,1.1,0x7a4a28,surface.wood);p.box(r*.9,1.25,.35,1.7,.9,.16,0x7a4a28,surface.wood,0,-.5);p.box(r*.9,1,-.3,1.5,.24,.9,0xffd668,lit);for(const x of [-.6,.6])p.box(r*.9+x,.52,-.3,.14,.95,1.16,GOLD)}
}
const tomb={id:'tomb',tokens:['SUN',0xffb33e,[-2.35,2.5,0]],name:'TOMB OF KINGS',hint:'In the tunnel to the coast, old signs glow in the wall',
 sound:['wind',.55],
 from:4100,to:4896,side:1,half:6.6,hall:[205,602],
 bends:[[0,170,.22],[190,130,-.3]],home:[470,700],
 sky:{...skies.night,exposure:1.05,light:[.3,1.15,0xffe0b0,.6],sky:[0x5a3c22,0x40291c,0x241822,0x3a281a],glow:[0xffa040,0,2],ambient:[0xffecd4,0x8a7a78,1.5],haze:[.0036,400],stars:0,moon:[-.3,.3,0],lamps:1,saturation:1.12,stripes:[0xffe08a,0xffa03a,0x3f8ae0]},
 dust:[0xffd890,.08,.045,1.1],
 site:tombBay.site,
 signal:p=>[[p.gap[0]+42,8,4.4,0xffb868,7,170],[p.gap[1]-22,p.x(p.gap[1]-22),4.6,0xffb868,8,190],[p.door+4,p.x(p.door),4.4,0xffb868,8,190]],
 lamps:p=>Array.from({length:Math.ceil((p.end-p.start-20)/24)},(_,i)=>[-1,1].map(d=>[p.start+16+24*i,d*9.2,5,0xffc48a,5.5,170])).flat(),
 mouth:p=>[
  ['bay',p.gap[0],p.gap[1],()=>{tombBay.face(p,den.passage(undefined,6.3,14,0));const m=azure.pen(along(p,()=>azure.stand(p.sill-.3,0,0,-PI/2)));for(let i=-5;i<=5;i++)sign(m,i*1.15,6.15,0,i+20)},true],
  ['way in',p.sill,p.start+2,()=>{
   den.light(Array.from({length:7},(_,i)=>[p.sill+8+9*i,i&1?6:-6,3.6,0xff9a3a,17,1.2]));den.way(p.sill,p.start+1,{tint:0xe0b680,glow:0xffb848,base:.6,made:surface.rock,ring:den.passage(undefined,6.4,14,0),road:{col:0xa88860,made:surface.sand}});
   for(let s=p.sill+4;s<p.start;s+=8)for(const d of [-1,1]){const m=azure.pen(azure.stand(s,d*(half(s)+.85),0));for(let i=0;i<3;i++)for(let j=0;j<2;j++)sign(m,(i-1)*1,1.5+1.1*j,.12,s+i+j*5+d)}
  }]],
 make:p=>{
  const {start,end}=p,box4=(w,h)=>()=>[...Array.from({length:7},(_,i)=>[-w,h*i/6]),...Array.from({length:9},(_,i)=>[-w+2*w*(i+1)/10,h]),...Array.from({length:7},(_,i)=>[w,h*(1-i/6)])],ring=box4(W+6,H),tube=den.passage(undefined,6.4,22,0),blocks=(i,k)=>new T.Color(SAND[(i*3+k*2+floor(3*dice(i,k)))%4]).multiplyScalar(.82+.3*dice(i,k+3));
  const fires=[];for(let s=start+16;s<end-6;s+=24)for(const d of [-1,1])fires.push([s,d*8.7]);
  const n=6;
  return [
   ...Array.from({length:n},(_,k)=>{const a=start+(end-start)*k/n,b=start+(end-start)*(k+1)/n;return ['hall '+k,a,b,()=>{
    den.light(fires.filter(([s])=>s>a-34&&s<b+34).map(([s,l])=>[s,l,4.6,0xffa858,24,.95]));
    // Walls of great blocks, and the night sky of the dead.
    let c=0;den.skin(a,b,4,ring,(i,q)=>{const roof=i>5&&i<16;return roof?new T.Color(LAPIS).multiplyScalar(1.5+.5*dice(i,q+c)):blocks(i,q+floor(a))},surface.rock,.62);
    for(let i=0;i<150;i++){const s=a+(b-a)*dice(i,k),l=(dice(i,k+9)-.5)*2*(W+5),r=.12+.2*dice(i,k+2)**3,q=at(s,l,H-.12);for(let j=0;j<2;j++){const g=j*PI/4+dice(i),x=V(r*cos(g),0,r*sin(g)),z=V(-r*.32*sin(g),0,r*.32*cos(g)),o=V(r*.32*cos(g),0,r*.32*sin(g)),u=V(-r*sin(g),0,r*cos(g));quad(lit,q.clone().add(x),q.clone().add(z),q.clone().sub(x),q.clone().sub(z),GOLD);quad(lit,q.clone().add(u),q.clone().add(o),q.clone().sub(u),q.clone().sub(o),GOLD)}}
    // The floor: slabs, a band of lapis and gold on both sides, sand blown over it.
    for(let s=a;s<b-.1;s+=4){
     const e=min(b,s+4),w=half(s)+.45,q=floor(s/4),slab=(l,r,h,col,m=surface.rock)=>quad(m,at(s,l,h),at(s,r,h),at(e,r,h),at(e,l,h),den.paint(at(s+2,(l+r)/2,h),new T.Color(col).multiplyScalar(.88+.24*dice(s,l)),.7).clone());
     for(let i=-2;i<2;i++)slab(i*w/2,(i+1)*w/2,0,SAND[(i+q+4)%4]);
     for(const d of [-1,1]){slab(d*(w-.42),d*(w-.26),.02,0xffc860,lit);slab(d*w,d*(w+.9),.03,q%2?LAPIS:0x2f9a88,surface.plaster);slab(d*(w+.9),d*(w+1.1),.05,GOLD,surface.plain);for(let i=0;i<3;i++)slab(d*(w+1.1+i*5.2),d*(w+1.1+(i+1)*5.2),-.02+.05*i,SAND[(q+i)%4],i===2?surface.sand:surface.rock)}
    }
    for(let s=start+16,j=0;s<end-6;s+=12,j++)if(s>=a&&s<b)for(const d of [-1,1]){
     if(j%2===0){const m=azure.stand(s,d*8.7,0,0,1.15);ruins.brazier(azure.pen(m));flare(group,at(s,d*8.7,5),8,0xff8a30,.75)}
     // Rows of columns with beams on them, and the kings between.
     papyrus(azure.pen(azure.stand(s+6,d*11.4,0)),H-2.4,j);box(s+6,d*11.4,H-.7,3,1.3,12.2,SAND[1],surface.rock);box(s+6,d*9.85,H-.7,.1,.7,12.1,GOLD);
     const r=j%4===(d>0?0:2);
     if(r)ruins.king(azure.pen(azure.stand(s,d*(W-1.2),-1.2,0,.4)),j);else if(j%2)hoard(s+1,d*(14.2+dice(j,d)),0,2+1.5*dice(j,d+2),j);else{const m=azure.pen(azure.stand(s,d*16.5,0));m.box(0,.6,0,5.4,1.2,3,SAND[3],surface.rock);m.box(0,1.7,0,4.6,1.1,2.2,LAPIS,surface.plaster);m.put('tube',0,2.2,0,.9,4.4,1.05,GOLD,surface.plain,0,0,PI/2);for(let i=0;i<5;i++)m.box(-1.8+i*.9,2.35,0,.24,1.75,2.2,i%2?0x2f9a88:0xc84a30,surface.plaster);m.put('ball',2.1,2.7,0,.75,.75,.75,GOLD);m.box(2.75,2.7,0,.1,.9,.7,LAPIS,surface.plaster)}
     // Signs on the wall behind.
     const m=azure.pen(azure.stand(s+5,d*(W+5.85),0));for(let i=0;i<4;i++)for(let u=0;u<7;u++)if(dice(i+j*4,u+d)<.8)sign(m,(i-1.5)*1.7,3+1.9*u,0,i*7+u+j,0xc8782c,dice(u,i+j)<.4?lit:surface.plain)
    }
    azure.plant(p=>{for(let i=0;i<5;i++){const a=i*1.26;p.put('cone',i?.32*cos(a):0,i?.6+.12*(i%2):1,i?.32*sin(a):0,.4,i?1.3+.5*(i%2):2.4,.4,[0xffd058,0xff9a28,0xffb438,0xff8a20,0xffc248][i],lit)}},fires.filter(([s])=>s>=a&&s<b).map(([s,l])=>azure.stand(s,l,4.05,0,1.2)),{key:'embers',code:'transformed.y*=1.+.22*sin(t*9.+position.x*7.)+.14*sin(t*15.7);transformed.xz+=position.y*.12*vec2(sin(t*7.3),cos(t*6.1));'});
    // Daylight from shafts in the roof.
    if(k%2===0){const s=(a+b)/2,l=k%4?-4:5;den.beam(at(s-5,l*2,H+3),at(s+2,l,0),1.1,3,0xffe6b8,.62);den.beam(at(s-5,l*2,H+3),at(s+2,l,0),.6,1.7,0xfff2d8,.5);quad(lit,at(s-6.4,l*2-1.3,H-.1),at(s-6.4,l*2+1.3,H-.1),at(s-3.6,l*2+1.3,H-.1),at(s-3.6,l*2-1.3,H-.1),0xfff4e0)}
    if(k===0)den.wall(start,tube,ring,blocks,surface.rock,5,.6,.5,-1);
    if(k===n-1){
     den.wall(end,tube,ring,blocks,surface.rock,5,.62,.5);
     // The mask of the first king, over the way out, with wings of gold and lapis.
     const m=azure.pen(azure.stand(end-3,0,4.9,-PI/2,.86));ruins.bust(m,2.2,[GOLD,0xf0b040,0xffd268,LAPIS]);
     for(const d of [-1,1])for(let i=0;i<9;i++){const x=d*(4.2+1.45*i),h=5.2-.42*i;m.box(x,6.4-h/2+.24*i,1.6,1.3,h,.4,i%2?LAPIS:GOLD,i%2?surface.plaster:surface.plain,0,0,d*.09*i);m.box(x,6.4-h+.24*i,1.36,1,.7,.1,0xffc44a,lit,0,0,d*.09*i)}
     m.put('drum',0,12.6,1.2,1.7,.4,1.7,0xffb040,lit,0,PI/2);for(let i=0;i<14;i++){const g=i*PI/7;m.box(2.7*sin(g),12.6+2.7*cos(g),1.3,.3,1.2,.2,GOLD,surface.plain,0,0,-g)}
    }
   }]}),
   ['way out',end-1,p.to,()=>{
    den.light(Array.from({length:22},(_,i)=>[end+6+9*i,i&1?6:-6,3.6,0xff9a3a,17,1.2]));den.way(end-1,p.to,{tint:0xe0b680,glow:0xffb848,base:.75,dark:s=>.6*p.dark(s),made:surface.rock,ring:den.passage(undefined,6.4,14,0),road:{col:0xa88860,made:surface.sand}});
    for(let s=end+6;s<p.to-14;s+=8)for(const d of [-1,1]){const m=azure.pen(azure.stand(s,d*(half(s)+.85),0));for(let i=0;i<3;i++)for(let j=0;j<2;j++)sign(m,(i-1)*1,1.5+1.1*j,.12,s+i+j*5+d)}
   }]]
 }};
// ---- The glass road: from Sea Gallery down to the bottom of the bay, in a tube of glass, with
// the whales of the coast around it.
const DEEP=0x0e6a8c,AQUA=0x5fe8e0,reefs=[0xff6a5a,0xff9a48,0xf25a9a,0xffd05a,0xa06aff,0x4fe0b0],sandy=[0xb8b48c,0xa8a682,0xc4c098],BED=-9;
const seaBay=den.bay({low:0x2a5a70,mid:0x9ccfd4,high:0x3f8a9a,roof:0x3a6470,glow:0x7ff4ff,
 extra:(s,d,p,l)=>{if(s%8===0){box(s,d*(l-.14),3.3,.28,6.6,.36,0xe8f0f0);box(s,d*(l-.3),4,.06,1.2,.2,0xbffcff,lit)}
  // Portholes, with the sea behind them.
  if(s%8===4){const a=azure.pen(azure.stand(s,d*(l-.03),2.85));a.put('drum',0,0,0,1.25,.16,1.25,0xe8f0f0,surface.plain,0,PI/2);a.put('drum',0,0,-.06,1,.14,1,0x2fb8c8,lit,0,PI/2)}}});
let glass;
const pane=()=>glass??=new T.ShaderMaterial({name:'glass',transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,vertexColors:true,
 vertexShader:'varying vec3 ray,tint;void main(){vec4 p=modelMatrix*vec4(position,1.);tint=color;ray=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}',
 fragmentShader:`#include <air>
#include <surface>
varying vec3 ray,tint;
void main(){
 vec3 v=normalize(ray),n=flatNormal(ray);float f=pow(1.-abs(dot(v,n)),3.);vec3 r=reflect(v,n);
 vec3 c=airColor(vec3(r.x,abs(r.y),r.z))*1.5+glowLight(ray,n)*.12+vec3(.8,1.,1.)*pow(max(dot(r,normalize(vec3(.3,.9,.2))),0.),40.);
 gl_FragColor=vec4(c,.05+.42*f);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
// The colour of the water itself, all round and to no end, with the light from above in it.
const blue=()=>{const m=new T.Mesh(new T.SphereGeometry(420,24,14),new T.ShaderMaterial({name:'deep',side:T.BackSide,depthWrite:false,fog:false,
 vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
 fragmentShader:`#include <air>
varying vec3 ray;
void main(){vec3 d=normalize(ray);float t=airState.z;
 vec2 p=d.xz/max(d.y+.12,.05)*2.4;float w=sin(p.x*3.1+t*.7+2.*sin(p.y*1.7+t*.4))*sin(p.y*2.9-t*.6+2.*sin(p.x*1.3-t*.5));
 vec3 c=airColor(vec3(d.x,max(d.y,0.),d.z))*(1.+.35*min(d.y,0.))+vec3(.5,.95,.9)*pow(max(w*.5+.5,0.),5.)*smoothstep(.12,.6,d.y)*.9;
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`}));m.frustumCulled=false;m.renderOrder=-1;return m};
// A body round rings [z, half width, half height, middle]: head toward -z.
function body(p,rings,n,col,made=surface.plain){
 const f=(i,j)=>{const [z,w,h,y=0]=rings[i],a=2*PI*j/n;return [w*cos(a),y+h*sin(a),z]};
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++)p.face(f(i,j),f(i,j+1),f(i+1,j+1),f(i+1,j),col(i,j,sin(2*PI*(j+.5)/n)),made)
}
// A humpback, 21 m long.
function humpback(p){
 body(p,[[-10,.3,.2,-.6],[-9.4,1.3,.8,-.5],[-7.5,2,1.6,-.3],[-4.5,2.4,2.2,0],[-1,2.5,2.4,.1],[3,1.9,1.9,.3],[6.5,1,1.1,.5],[9.3,.4,.5,.6],[10.3,.2,.2,.6]],14,(i,j,up)=>up<-.35?(j&1?0xe4eef0:0xc8d8de):up<0?0x4f7488:[0x2f5468,0x365e74][(i+j)&1]);
 for(const d of [-1,1]){p.face([d*2.2,-.9,-5.5],[d*2.2,-1,-3.4],[d*8,-3.4,1.4],[d*7.4,-3,-1],0x3f6a80);p.face([d*2.2,-1.02,-5.4],[d*2.2,-1.1,-3.5],[d*7.9,-3.5,1.2],[d*7.3,-3.1,-1],0xdce8ec);p.face([0,.6,9.4],[d*4.2,.9,11.6],[d*3.6,.9,13],[0,.7,11.2],0x2f5468);p.put('ball',d*1.72,.05,-7.6,.12,.14,.12,0x0c1418);for(let i=0;i<5;i++)p.put('bud',d*(.4+.25*i),1.05+.1*i,-8.4+i*.5,.12,.1,.12,0x7a98a4)}
 p.face([0,2,3.2],[0,3,5.2],[0,1.6,6.2],[0,1.6,6.2],0x2f5468)
}
const swim='float bend=smoothstep(-3.,13.,transformed.z);transformed.y+=2.1*bend*sin(clock*1.3-transformed.z*.17);if(abs(transformed.x)>2.15&&transformed.z<4.)transformed.y+=.3*(abs(transformed.x)-2.)*sin(clock*.9);';
function manta(p){for(const d of [-1,1]){p.face([0,.25,-1.6],[d*1.1,.2,-1.2],[d*4.4,0,.9],[0,.3,1.4],0x24384c);p.face([0,.25,-1.6],[d*4.4,0,.9],[d*1,.2,1.3],[0,.3,1.4],0x2c4458);p.face([0,-.15,-1.5],[d*1.1,-.1,-1.1],[d*4.3,-.05,.9],[0,-.2,1.3],0xe0ecee);p.face([d*.45,.1,-1.5],[d*.75,.1,-1.4],[d*.7,-.1,-2.3],[d*.55,-.1,-2.3],0x24384c)}p.face([-.06,.1,1.3],[.06,.1,1.3],[0,.1,5],[0,.1,5],0x24384c)}
const flap='transformed.y+=.22*transformed.x*transformed.x*sin(clock*1.9+instanceMatrix[3].x)*.55;';
// One fish; a school of them circles.
const fish=c=>p=>{body(p,[[-.5,.02,.02],[-.28,.1,.16],[.05,.12,.2],[.4,.03,.05]],6,(i,j,up)=>up>.2?c[0]:c[1]);p.face([0,.02,.36],[0,.22,.66],[0,-.2,.66],[0,-.02,.36],c[0])};
const round=r=>`transformed.x+=.1*sin(clock*9.+transformed.z*4.+instanceMatrix[3].y*9.)*transformed.z;transformed=orbit(transformed,${r}.,-(clock*${(3.4/r).toFixed(3)}+fract(sin(instanceMatrix[3].y*51.7)*937.)*6.283),0.);`;
function coral(p,k){
 const c=reefs[k%6],c2=reefs[(k+2)%6];
 if(k%4===0)for(let i=0;i<7;i++){const a=i*.9+k,h=1.4+1.6*dice(k,i);p.put('stem',.6*cos(a),h/2,.6*sin(a),.17,h,.17,c,surface.plain,0,.3*sin(a),-.3*cos(a));p.put('ball',1*cos(a)*.9,h,1*sin(a)*.9,.28,.28,.28,c2)}
 else if(k%4===1){for(let i=0;i<4;i++)p.put('drum',.5*cos(i*2),.5+.55*i,.5*sin(i*2),1.7-.32*i,.16,1.5-.3*i,i&1?c:c2);p.put('stem',0,1,0,.3,2,.3,c)}
 else if(k%4===2){p.put('ball',0,.5,0,1.2,.95,1.2,c,surface.leaf);p.put('ball',1.3,.3,.4,.7,.6,.7,c2,surface.leaf)}
 else for(let i=0;i<9;i++){const x=(i-4)*.3;p.face([x*.3,0,0],[x*.3+.1,0,0],[x*1.4+.18,2.6-.1*x*x*4,.1*sin(i)],[x*1.4-.1,2.7-.1*x*x*4,.1*sin(i)],i&1?c:c2)}
}
const kelp=(p,k)=>{const h=7+5*dice(k);for(let i=0;i<9;i++){const y=h*i/9,a=i*1.3;p.face([-.09,y,0],[.09,y,0],[.07,y+h/9,0],[-.07,y+h/9,0],0x4a7a38);p.face([0,y,0],[.9*cos(a),y+.5,.9*sin(a)],[1.3*cos(a),y+1.1,1.3*sin(a)],[.1,y+.4,0],i&1?0x6a9a40:0x4f8a3c,surface.leaf)}};
let whales=[],rays=[];
const sea={id:'sea',tokens:['FISH',0x41efff,[2.5,-2.5,2.5]],name:'GLASS ROAD',hint:'From Sea Gallery one lane goes below the waves',
 sound:['waves',.8],
 from:6110,to:6880,side:1,half:6,hall:[215,588],
 bends:[[0,170,.22],[190,130,-.26],[340,130,.2]],home:[470,690],level:[158,280,540,705,24],
 sky:{...skies.night,exposure:1.12,light:[.35,1.25,0xd8fff4,1.5],sky:[0x0c6484,0x1a8cac,0x6adce0,0x0c4a68],glow:[0x4fd8d0,0,2],ambient:[0xc8f8ff,0x2f7a94,2.4],haze:[.0088,900],stars:0,moon:[-.3,.3,0],lamps:.7,saturation:1.1,stripes:[0x9ff8ff,0x3fc8e8,0xff8a6a]},
 dust:[0xd8fcff,-.5,.05,.8],
 site:seaBay.site,
 signal:p=>[[p.gap[0]+42,8,4.4,0x40e0ff,13,170],[p.gap[1]-22,p.x(p.gap[1]-22),4.6,0x40e0ff,16,190],[p.door+4,p.x(p.door),4.4,0x60e8ff,16,190]],
 lamps:p=>Array.from({length:Math.ceil((p.end-p.start-8)/24)},(_,i)=>[p.start+8+24*i,0,5.7,0xc8fcff,6,180]),
 mouth:p=>[
  ['bay',p.gap[0],p.gap[1],()=>seaBay.face(p,den.passage(undefined,6.3,14,0)),true],
  ['way in',p.sill,p.start+2,()=>{
   den.light(Array.from({length:9},(_,i)=>[p.sill+4+8*i,0,5,0x60e8ff,15,1]));const ring=den.passage(undefined,6.4,14,0);
   for(let s=p.sill;s<p.start+1;s+=8){const e=min(p.start+1,s+8);indoor=.45;den.skin(s,e,8,ring,i=>i<2||i>11?0x2a5a70:i&1?0xb8dce0:0xa0ccd2,surface.plaster,.8);den.lane(s,e,{col:0x4a5a64,edge:0x8ff8ff,wide:1.4});indoor=0;den.skin(s,s+.35,.35,den.passage(s=>half(s)+1.1,6.25,14,0),()=>0x7ff4ff,lit,1)}
  }]],
 make:p=>{
  const {start,end}=p,tube=den.passage(s=>half(s)+1.1,6.5,14,0),big=den.cavern({w:70,h:58,low:BED,n:28,rough:9}),rocks=(i,k)=>new T.Color([0x4a6a70,0x3c5a64,0x587a78][(i+k)%3]).multiplyScalar(.9+.3*dice(i,k));
  const bed=(s,l)=>{const a=abs(l);return BED-1.5+5*(den.noise(s/26,l/22)-.4)+max(0,a-30)*.22*den.noise(s/40,l/40+7)},n=6,wreck=[start+176,-26];
  return [
   ...Array.from({length:n},(_,k)=>{const a=start+(end-start)*k/n,b=start+(end-start)*(k+1)/n;return ['hall '+k,a,b,()=>{
    den.light([]);
    if(k===0)den.wall(start-.5,tube,big,rocks,surface.rock,9,1,6,-1);if(k===n-1)den.wall(end+.5,tube,big,rocks,surface.rock,9,1,6);
    // The tube: panes between rings, a line of light in every second one, on feet in the sand.
    const ring=tube(a);for(let s=a;s<b-.1;s+=4){const e=min(b,s+4);for(let i=0;i<14;i++)quad(pane(),at(s,...ring[i]),at(s,...ring[i+1]),at(e,...ring[i+1]),at(e,...ring[i]),0xffffff)}
    for(let s=start+4,j=0;s<end;s+=8,j++)if(s>=a&&s<b){
     den.skin(s-.18,s+.18,.36,den.passage(q=>half(q)+1.16,6.56,14,0),()=>0xe4eef0,surface.plain,1);den.skin(s-.18,s+.18,.36,den.passage(q=>half(q)+1,6.36,14,0),()=>0xd0e0e4,surface.plain,1);
     if(j%2)for(const o of [-.2,.2])den.skin(s+o-.03,s+o+.03,.06,den.passage(q=>half(q)+.98,6.34,14,0),()=>0xa8fbff,lit,1);
     else if(j%4===0){box(s,0,-1,14.6,1.4,1.2,0x8aa4ac,surface.plaster);for(const d of [-1,1])box(s,d*5,BED/2-1.5,1.3,-BED+1,1.3,0x7a969e,surface.plaster)}
    }
    for(const h of [3,5.4]){for(const d of [-1,1]){const l=d*(half(a)+1.12)*(h===3?.965:.62);for(let s=a;s<b-.1;s+=6)quad(surface.plain,at(s,l,h),at(min(b,s+6),l,h),at(min(b,s+6),l,h+.12),at(s,l,h+.12),0xd8e6ea)}}
    den.lane(a,b,{col:s=>floor(s/4)&1?0x3e505c:0x445864,edge:0x8ff8ff,wide:1.1});for(let s=a;s<b-.1;s+=6){const e=min(b,s+6),w=half(s)+1.1;for(const d of [-1,1])quad(surface.plaster,at(s,d*w,0),at(e,d*w,0),at(e,d*w,-.7),at(s,d*w,-.7),0x9ab4bc);quad(surface.plaster,at(s,-w,-.7),at(s,w,-.7),at(e,w,-.7),at(e,-w,-.7),0x5a747e)}
    // The floor of the sea, with ripples of light on it.
    const cols=[-78,-60,-46,-34,-24,-16,-8,0,8,16,24,34,46,60,78];
    for(let s=a;s<b-.1;s+=6)for(let i=0;i<14;i++){const e=min(b,s+6),q=(s,l)=>at(s,l,bed(s,l)),glint=.75+.5*den.noise(s/5,cols[i]/4);quad(surface.sand,q(s,cols[i]),q(s,cols[i+1]),q(e,cols[i+1]),q(e,cols[i]),new T.Color(sandy[(i+floor(s/6))%3]).multiplyScalar(glint))}
    // Reefs: rocks with coral, kelp behind.
    for(let i=0;i<13;i++){
     const s=a+(b-a)*(i+dice(i,k))/13,d=i&1?1:-1,l=d*(12+22*dice(i,k+2)**1.3),y=bed(s,l),r=2+3.4*dice(i,k+3);if(abs(s-wreck[0])<26&&l<-8)continue;
     shape(stone,s,l,y+r*.2,r*1.2,r*(.8+.5*dice(i,5)),r,[0x54706e,0x486468,0x60807a][i%3],surface.rock,i,.2);
     for(let j=0;j<4;j++){const a=j*1.7+i,x=l+r*.9*cos(a),o=s+r*.9*sin(a);coral(azure.pen(azure.stand(o,x,y+r*(.55+.35*dice(i,j)),a,.75+.8*dice(j,i))),i+j*3+k)}
    }
    for(let i=0;i<20;i++){const s=a+(b-a)*(i+dice(i,k+6))/20,l=(i&1?1:-1)*(9.5+9*dice(i,k+7));coral(azure.pen(azure.stand(s,l,bed(s,l)-.1,i,.8+1*dice(i,8))),i*5+k)}
    azure.plant(kelp,Array.from({length:14},(_,i)=>{const s=a+(b-a)*(i+dice(i,k+8))/14,l=(i%3?1:-1)*(20+22*dice(i,k+9));return azure.stand(s,l,bed(s,l)-.2,i,.9+.7*dice(i,4))}),{k:k+1,key:'kelp',code:'transformed.xz+=.012*transformed.y*transformed.y*vec2(sin(t*.8+transformed.y*.3),cos(t*.6));'});
    // Schools of fish, and the light that falls in from above.
    for(let i=0;i<3;i++){const s=a+(b-a)*(i+.5)/3,d=(i+k)&1?1:-1,r=[9,7,11][i],l=d*(r+11+4*dice(i,k)),c=[[0xffb03a,0xfff0c0],[0x4f9aff,0xc8e8ff],[0xff6a6a,0xffd8c0],[0xf2e45a,0xffffff]][(i+k*2)%4];
     azure.plant(fish(c),Array.from({length:70},(_,j)=>{const o=at(s,l,2.5+4*dice(i,k+3)+4*(dice(j,i)-.5));return new T.Matrix4().makeScale(...Array(3).fill(1.1+.8*dice(j,k))).setPosition(o.x+3*(dice(j,1)-.5),o.y,o.z+3*(dice(j,2)-.5))}),{key:'school'+r,code:round(r),reach:r+4})}
    for(let i=0;i<4;i++){const s=a+(b-a)*(i+.4)/4,l=(dice(i,k+11)-.5)*64;if(abs(l)>9)den.beam(at(s-6,l+5,46),at(s,l,bed(s,l)),1.4,5+3*dice(i,k),0xa8fff0,.17,10)}
    if(wreck[0]>=a&&wreck[0]<b){const [s,l]=wreck,m=azure.stand(s,l,bed(s,l)+1.4,PI/2+.35,.86).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(-.08,0,.36)));azure.clipper(azure.pen(m));for(let i=0;i<16;i++){const o=s+(dice(i)-.5)*34,x=l+(dice(i,1)-.5)*14+4;coral(azure.pen(azure.stand(o,x,bed(o,x),i,1+.8*dice(i,2))),i)}}
   }]}),
   ['those who live there',start,end,()=>{
    group.add(blue());
    whales=[1,.52].map(k=>{const w=den.loose(()=>azure.plant(humpback,[new T.Matrix4().makeScale(k,k,k)],{key:'swim',code:swim,reach:4}));return w});
    rays=[0,1,2].map(()=>den.loose(()=>azure.plant(manta,[new T.Matrix4()],{key:'flap',code:flap,reach:4})))
   }],
   ['way out',end,p.to,()=>{
    den.light(Array.from({length:24},(_,i)=>[end+4+8*i,0,5,0x60e8ff,15,1]));const ring=s=>den.passage(q=>half(q)+out(q,1)+1.25,6.4,14,0)(s);
    for(let s=end;s<p.to;s+=8){const e=min(p.to,s+8);indoor=.6*p.dark(s);den.skin(s,e,8,ring,i=>i<2||i>11?0x2a5a70:i&1?0xb8dce0:0xa0ccd2,surface.plaster,.8);den.lane(s,e,{col:0x4a5a64,edge:0x8ff8ff,wide:1.4});indoor=0;if(s<p.to-10)den.skin(s,s+.35,.35,den.passage(q=>half(q)+out(q,1)+1.1,6.25,14,0),()=>0x7ff4ff,lit,1)}
   }]]
 },
 // A whale and her calf come from the right, over the road and away; mantas glide along.
 move(t,s,p){
  const go=(s-p.start)/(p.end-p.start),way=(g,q,l,y,turned,roll)=>{const m=azure.stand(clamp(q,p.from,p.to-1),0,0).setPosition(at(clamp(q,p.from,p.to-1),l,y)),e=new T.Matrix4().makeRotationFromEuler(new T.Euler(0,turned,roll,'YXZ'));g.to(m.multiply(e))};
  whales.forEach((w,i)=>{const u=go*1.05-.06*i,q=p.start+90+230*u+16*i;way(w,q,30-64*u+(i?7:0),12.5+3*sin(PI*clamp(u))-1.5*i,-PI/2+.42,.12)});
  rays.forEach((r,i)=>{const q=s+26+17*i+7*sin(t*.3+i*2);r.visible=q>p.start+8&&q<p.end-8;way(r,q,(i&1?-1:1)*(12.5+2*sin(t*.4+i)),3.4+1.6*sin(t*.5+i*1.7),-PI/2,.2*sin(t*.4+i))})
 }};
worlds.sunrise.secrets=[mushrooms,tomb,sea]
})();
