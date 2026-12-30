'use strict';
// The secret places of Sunset Pass (secrets.js says what a place is, props-secret.js has
// what they are built with).
(()=>{
const {dice}=azure;
// ---- The crystal cave: a cleft in the cliffs of Sun Pass leads down to a lake, lit by
// nothing but crystals. The road crosses it on a dam, below one as high as a house.
const violet=0x9a5cff,cyan=0x3fd8ff,blue=0x5a70ff,rose=0xff62c0,gems=[violet,cyan,blue,rose],LAKE=-1.15;
const stones=[0x6a5a88,0x5c5480,0x75608c,0x524a74];
// [s, l, size, colour, how many] of the clusters that light the cave.
const spots=Array.from({length:26},(_,i)=>{const d=i%2?1:-1;return [1088+i*9.6,d*(13.5+17*dice(i,3)),6+8*dice(i,5),gems[(i*3+(i>>2))%4],9]});
const heart=[1172,-20,26,cyan,19];
const cleft=den.cleft({rock:[0xc98a66,0xb4785c,0xd99c74],floor:[[0xb8a468,0xa8965c],surface.grass],high:15,made:surface.ledge});
const crystalLight=(from,to)=>[[heart[0],heart[1]+4,9,cyan,64,2.6],...spots.filter(([s])=>s>from-45&&s<to+45).map(([s,l,z,c])=>[s,l,z*.55-2,c,16+2.6*z,1.5])];
const crystal={id:'crystal',tokens:['PRISM',0x66eaff,[-1.9,0,2.4]],name:'CRYSTAL CAVE',hint:'Something glitters in the cliffs before the harbour',
 sound:['falls',.35],
 from:860,to:1504,side:-1,open:true,verge:56,half:6.2,hall:[215,478],
 bends:[[0,170,.22],[180,120,-.42],[300,110,.2]],home:[420,584],level:[165,245,450,590,2],
 sky:{...skies.night,exposure:1.12,light:[.4,1.1,0xa8b8ff,.5],sky:[0x2c1c5e,0x20144a,0x0e0a26,0x1c1440],glow:[0x4a3a9a,0,2],ambient:[0x8f9cf0,0x8a5ab8,1.15],haze:[.0062,400],stars:0,moon:[-.3,.3,0],lamps:1,saturation:1.12,stripes:[0x7fe8ff,0x9a7cff,0xff7ac8]},
 dust:[0xb8d8ff,.12,.045,1.2],
 site:cleft.site,beside:cleft.beside,
 signal:p=>[[p.door-2,-p.x(p.door)+7,2.4,violet,7,260],[p.door-2,-p.x(p.door)-8,2.4,cyan,6,220]],
 lamps:()=>[...spots.map(([s,l,z,c])=>[s,l*.72,3.5,c,min(16,5+z*.6),150]),[heart[0],-12,6,cyan,26,220]],
 mouth:p=>[
  ['cleft',p.fork.from,p.fork.to,()=>{
   den.light([[p.door,-p.x(p.door),3,violet,18,1]]);cleft.face(p);
   for(const [s,l,z] of [[p.door-3,p.x(p.door)+8.4,5.2],[p.door-2.5,p.x(p.door)-8,3.6],[p.door-14,p.x(p.door-14)+7.1,2.2],[p.door-26,p.x(p.door-26)+7,1.5],[p.door-1,p.x(p.door)+2,-1]])if(z>0)den.cluster(s,-l,.1,s,z,gems,8);else den.cluster(s,-l,7.2,s,2.4,gems,7,-1)
  },true],
  ['way in',p.sill,p.start+4,()=>{
   den.light([...crystalLight(p.start,p.start+20),...[5,17,29,41].map((t,i)=>[p.sill+t,(i&1?6:-6),1.6,gems[i],15,1.5])]);
   den.way(p.sill,p.start+2,{tint:0x6c5a80,glow:0x5fd8ff,base:1.1});
   for(let t=2;p.sill+t<p.start;t+=6)for(const d of [-1,1])if(dice(t,d)<.8)den.cluster(p.sill+t,d*(6.1+.5*dice(t,2)),.05,t*3+d,.8+1.2*dice(t,d+4),gems,5)
  }]],
 make:p=>{
  const {start,end}=p,shape=den.cavern({w:(s,d)=>28+10*den.noise(s/40,d+3)+(d<0?14*exp(-(((s-heart[0])/34)**2)):0)-16*(1-min(1,(s-start)/26,(end-s)/26))**2,h:s=>25+9*den.noise(s/33,8)-9*(1-min(1,(s-start)/30,(end-s)/30))**2,low:LAKE,n:40});
  const tone=(i,k)=>new T.Color(stones[(i+k)&3]).multiplyScalar(.75+.5*dice(i,k)),tube=den.passage(undefined,6.4,40);
  return [
   ...[0,1,2,3].map(k=>{const a=start+(end-start)*k/4,b=start+(end-start)*(k+1)/4;return ['hall '+k,a,b,()=>{
    den.light(crystalLight(a,b));
    den.twice(start+50,LAKE,()=>{
     den.skin(a,b,3.2,shape,tone,surface.rock,.8);
     if(k===0)den.wall(start,tube,shape,tone,surface.rock,6,.16,3,-1);if(k===3)den.wall(end,tube,shape,tone,surface.rock,6,.16,3);
     for(const [s,l,z,c,n] of spots)if(s>=a&&s<b)den.cluster(s,l,LAKE-.2,s,z,[c,c,gems[floor(4*dice(s,1))]],n);
     // Teeth of rock from the roof, with small crystals between them, and stumps in the lake.
     for(let i=0;i<34;i++){const s=a+(b-a)*(i+dice(i,k))/34,u=2*dice(i,k+7)-1,l=u*27,r=shape(s,0),top=r.reduce((h,q)=>abs(q[0]-l)<3?max(h,q[1]):h,0);if(top>12&&s>start+8&&s<end-8)den.tooth(s,l,top+1,-(2.5+7*dice(i,k+3)**2),.7+dice(i,k+4),tone(i,k),surface.rock,6,.2);if(i%4===0&&top>12)den.cluster(s+2,l,top-.5,s,2.5+2*dice(i,9),gems,5,-1)}
     for(let i=0;i<9;i++){const s=a+(b-a)*(i+.5)/9,l=(i&1?1:-1)*(10.5+15*dice(i,k+30));den.tooth(s,l,LAKE-.6,1.6+2.6*dice(i,k+31),1.2+1.6*dice(i,k+32),tone(i,k),surface.rock,7,.2)}
     if(k===1){const [s,l,z,c,n]=heart;den.tooth(s,l,LAKE-1,5,11,stones[0],surface.rock,11,.2);den.cluster(s,l,LAKE+1.5,3,z,[c,c,violet,blue],n)}
     den.lane(a,b,{col:0x4c4a56,edge:0x6fe0ff,low:LAKE-.1,side:0x5a5070})
    });
    den.flood(a,b,()=>46,LAKE,den.mere(0x07060f,0x4a68c8));
    // The last sun falls through a hole in the roof.
    if(k===1){const [s,l]=heart;den.beam(at(s-14,l+2,33),at(s,l,LAKE),2.2,8.5,0xffb478,.42);den.beam(at(s-14,l+2,33),at(s,l,LAKE),1.2,4.5,0xffd8a0,.4)}
    // Crystals lean over the road from both sides.
    for(const [s,i] of [[1122,0],[1212,1],[1290,2]])if(s>=a&&s<b)for(const d of [-1,1]){const g=den.gem(),foot=at(s,d*11.5,LAKE),way=at(s+2*d,-d*2.5,13).sub(foot);den.shard(foot,way,way.length(),1.25,new T.Color(gems[(i+(d>0))%4]),.3*d);for(const [o,k] of [[.35,.55],[-.4,.4]])den.shard(at(s+3*o*3,d*12.4,LAKE),way.clone().add(V(o*6,2,o*5)),way.length()*k,.8,new T.Color(gems[(i+2)%4]),.7)}
   }]}),
   ['way out',end-2,p.to,()=>{
    den.light([...crystalLight(end-10,end),...[8,24,40].map((t,i)=>[end+t,(i&1?6:-6),1.6,gems[i],16,1.4])]);
    den.way(end-2,p.to,{tint:0x6c5a80,glow:0x5fd8ff,base:1.1,dark:s=>.65*p.dark(s)});
    for(let t=4;t<60;t+=7)den.cluster(end+t,(t&1?1:-1)*6.3,.05,t,1+dice(t,1),gems,5)
   }]]
 }};
// ---- The lost station: a grand hall of the old metro behind the wall of City Tunnel, with
// a roof of glass that still glows. A last train runs beside the road.
const GOLD=0xe8b04a,CREAM=0xf0e2c4,TEAL=0x2f7a78,WINE=0x8a2434,WIDE=18.5;
const vault=(w=WIDE,low=0,spring=4.4,top=15.5)=>()=>Array.from({length:33},(_,i)=>{if(i<4||i>28){const h=i<4?i:32-i;return [(i<4?-1:1)*w,mix(low,spring,h/4)]}const a=PI*(1-(i-4)/24);return [w*cos(a),spring+(top-spring)*sin(a)]});
const stationBay=den.bay({low:0x2c5a5a,mid:0xe6d6b4,high:0x2f7a78,roof:0x8a7a62,glow:0xffc060,
 extra:(s,d,p,l)=>{if(s%8===0){box(s,d*(l-.12),3.4,.24,6.6,.5,0xb88a3c);box(s,d*(l-.3),5.2,.3,.5,.3,0xffdc9a,lit);flare(group,at(s,d*(l-.5),5.2),3.4,0xffa850,.6)}}});
function carriage(p,old=false){
 const body=old?0x5c6a4a:WINE,band=old?0xb0a47c:CREAM;
 p.box(0,.55,0,14.6,.5,2.2,0x2a2428);for(const x of [-5,-3.4,3.4,5])for(const z of [-1,1])p.put('drum',x,.42,z,.42,.16,.42,0x3a3438,surface.plain,0,PI/2);
 for(const z of [-1.4,1.4]){
  const o=z<0?-.03:.03;p.box(0,1.45,z,15,1.3,.1,body);p.box(0,2.13,z,15,.12,.16,GOLD);p.box(0,3.42,z,15,.42,.1,band);p.box(0,1.02,z,15,.09,.15,GOLD);
  for(let i=0;i<9;i++){const x=-6.6+1.65*i;p.box(x-.82,2.68,z,.24,1.1,.12,band);if(!old||i%3)p.face([x-.7,2.2,z-o],[x+.7,2.2,z-o],[x+.7,3.2,z-o],[x-.7,3.2,z-o],old?0x6a5a38:0xffd890,lit);if(i%4===2)p.box(x,1.75,z+o,1.3,1.9,.1,old?0x4e5a40:0x741c2c)}
  p.box(7.4,2.68,z,.24,1.1,.12,band)
 }
 p.put('tube',0,3.6,0,.62,15,1.46,old?0x4a5040:0x4a2c34,surface.plain,0,0,PI/2);
 for(const x of [-7.5,7.5]){p.box(x,2.1,0,.1,2.6,2.8,body);p.box(x,2.75,0,.14,.95,1.7,old?0x2a2c28:0xffe2a8,old?surface.plain:lit);p.put('drum',x*1.008,1.4,0,.3,.1,.3,old?0x4a4a40:0xfff2d0,old?surface.plain:lit,0,0,PI/2);p.box(x,3.65,0,.1,.55,2.4,band)}
}
const vine=(s,l,h,long,k)=>{for(let i=0;i<floor(long/.55);i++){const y=h-i*.55,r=.34-.18*i*.55/long,o=.3*sin(i*.8+k),a=dice(i,k)*6;const p=at(s+o,l+.2*cos(i+k),y),g=[0x5c8a3a,0x6f9c40,0x4a7634][floor(3*dice(i,k+1))];quad(surface.leaf,p,p.clone().add(V(r*cos(a),-.3,r*sin(a))),p.clone().add(V(0,-.72,0)),p.clone().add(V(-r*cos(a),-.3,-r*sin(a))),den.paint(p,g,1.1).clone())}};
let train=[];
const station={id:'station',tokens:['CLOCK',0xffbe5b,[2.15,1,-1.7]],name:'LOST STATION',hint:'Old gold light leaks into the city tunnel',
 sound:['wind',.5],
 from:3115,to:3744,side:1,half:5.8,hall:[205,470],
 bends:[[0,170,.22],[190,120,-.27]],home:[415,575],
 sky:{...skies.night,exposure:1.05,light:[.3,1.1,0xffe0b0,.6],sky:[0x6a4a30,0x4a3428,0x2a1e20,0x3a2a20],glow:[0xffb060,0,2],ambient:[0xfff0dc,0x9a9088,2.2],haze:[.0042,400],stars:0,moon:[-.3,.3,0],lamps:1,saturation:1.08,stripes:[0xffe08a,0xff9a4a,0x3fb0a8]},
 dust:[0xffe0a0,.05,.04,.9],
 site:stationBay.site,
 signal:p=>[[p.gap[0]+40,8,4.6,0xffb050,12,170],[p.gap[1]-24,p.x(p.gap[1]-24),4.8,0xffc88a,9,190],[p.door+4,p.x(p.door),4.6,0xffc88a,9,190]],
 lamps:p=>Array.from({length:12},(_,i)=>[p.start+12+24*i,0,9.6,0xffd8a0,15,190]).filter(([s])=>s<p.end),
 mouth:p=>[
  ['bay',p.gap[0],p.gap[1],()=>{
   stationBay.face(p);
   // The name of the station over the way in, in old letters of light.
   const s=p.sill,m=signTex('OLD CENTRAL','#17302f','#ffd070'),q=(l,h)=>along(p,()=>at(s-.25,l,h));quad(m,q(-5.2,5.05),q(5.2,5.05),q(5.2,6.45),q(-5.2,6.45),0xffffff)
  },true],
  ['way in',p.sill,p.start+2,()=>{
   den.light(Array.from({length:8},(_,i)=>[p.sill+6+8*i,0,5,0xffb050,13,1]));const ring=vault(7.2,0,3.4,6.6);
   for(let s=p.sill;s<p.start+1;s+=8){const e=min(p.start+1,s+8);indoor=.45;den.skin(s,e,8,ring,i=>i<2||i>29?TEAL:i<4||i>27?CREAM:(i&1)?0xd8b070:CREAM,surface.plaster,.8);den.skin(s,s+.5,.5,vault(7.05,0,3.3,6.42),()=>GOLD,surface.plain,1.2);den.lane(s,e,{col:0x6a5a4c,edge:0xffc868,wide:1.6});indoor=0;box(s+.3,0,6.2,.5,.2,.4,0xffe0a0,lit);flare(group,at(s,0,6),3.6,0xffb050,.6)}
  }]],
 make:p=>{
  const {start,end}=p,big=vault(),tube=vault(7.2,0,3.4,6.6),ends=(s,d)=>{den.wall(s,tube,big,(i,k)=>k%2?CREAM:0xd8c49a,surface.plaster,4,.9,0)};
  return [
   ...[0,1,2,3].map(k=>{const a=start+(end-start)*k/4,b=start+(end-start)*(k+1)/4;return ['hall '+k,a,b,()=>{
    den.light([0,24,48,72,96].flatMap(t=>{const s=start+12+24*floor((a-start)/24)+t-24;return [[s,0,9.5,0xffdca8,26,.62]]}));
    // The vault: tiles below, gold mosaic above, and glass along its crown.
    den.skin(a,b,3,big,(i,k)=>i<2||i>29?((k&1)?TEAL:0x3a8a84):i<4||i>27?CREAM:abs(i-15.5)>7.6?((i+k)%6===0?0x3a9a94:(i+k)&1?0xc8963e:0xdcb468):CREAM,surface.plaster,.62);
    for(let s=start+6;s<end;s+=12)if(s>=a&&s<b){
     den.skin(s-.6,s+.6,1.2,vault(WIDE-.5,0,4.2,14.9),()=>GOLD,surface.plain,.9);
     for(const o of [-.66,.66])den.skin(s+o-.05,s+o+.05,.1,vault(WIDE-.55,0,4.2,14.85),()=>0xffd27a,lit,1)
    }
    const crown=big();
    for(let s=a;s<b-.1;s+=3)for(let i=11;i<21;i++){const dead=dice(floor(s),i)<.13,t=.6+.4*dice(s,i+4),f=(q,j)=>{const [l,h]=crown[j];return at(q,l*.985,h-.22)};quad(dead?surface.plain:lit,f(s+.12,i),f(s+.12,i+.0+1),f(min(b,s+2.9),i+1),f(min(b,s+2.9),i),dead?0x3a3028:new T.Color((i===11||i===20)?0x3fb8ac:(floor(s/3)+i)%5?0xffdf9a:0xff9a50).multiplyScalar(t))}
    // The floor: the road of worn stone, tracks on both sides, platforms beyond.
    for(let s=a;s<b;s+=3){
     const e=min(b,s+3),w=half(s)+.5,n=floor(s/3),slab=(l,r,h,col,m=surface.plaster)=>quad(m,at(s,l,h),at(s,r,h),at(e,r,h),at(e,l,h),den.paint(at(s+1.5,(l+r)/2,h),new T.Color(col).multiplyScalar(.9+.2*dice(s,l)),.62).clone());
     for(let i=-3;i<3;i++)slab(i*w/3,(i+1)*w/3,0,(i+n)%3?((i+n)&1?0xb0a48e:0xa09684):0x46605c);
     for(const d of [-1,1]){
      slab(d*(w-.5),d*(w-.32),.02,0xffcf70,lit);slab(d*w,d*10.8,-.75,0x4a4038,surface.rock);quad(surface.plaster,at(s,d*w,0),at(e,d*w,0),at(e,d*w,-.75),at(s,d*w,-.75),0x6a5848);
      for(const l of [7.6,9.1])slab(d*l,d*(l+.1),-.58,0xb0a090,surface.plain);if(n&1)slab(d*7.1,d*9.6,-.7,0x5a4430,surface.wood);
      quad(surface.plaster,at(s,d*10.8,-.75),at(e,d*10.8,-.75),at(e,d*10.8,.75),at(s,d*10.8,.75),0xb8a484);slab(d*10.75,d*11.1,.76,0xe8c04a);slab(d*11.1,d*WIDE,.75,n&1?0xbca888:0xa8947a)
     }
    }
    // Pillars with lamps, benches and posters on the platforms.
    for(let s=start+12;s<end-4;s+=12)if(s>=a&&s<b)for(const d of [-1,1]){
     const p=azure.pen(azure.stand(s,d*13.4,.75)),n=(s-start)/12;
     p.put('drum',0,.3,0,.72,.6,.72,0x5a4a3c,surface.plaster);p.put('drum',0,4.4,0,.42,8,.42,n%3===1?0x3a8a84:CREAM,surface.plaster);p.put('drum',0,8.5,0,.75,.5,.75,GOLD);p.put('drum',0,2.6,0,.5,.14,.5,GOLD);
     for(const x of [-1.05,1.05]){p.box(x*.55,5.2,0,.9,.1,.1,GOLD);p.put('ball',x,4.95,0,.34,.34,.34,0xffe6b0,lit)}flare(group,at(s,d*13.4,5.7),5.5,0xffb860,.5);
     if(n%2){p.box(5.5,.45,1.2,2.6,.1,.6,0x7a5232,surface.wood);p.box(5.5,.85,1.5,2.6,.5,.08,0x7a5232,surface.wood);for(const x of [4.5,6.5])p.box(x,.2,1.2,.1,.45,.5,0x3a3030)}
     else{const z=WIDE-13.4-.12;p.box(6,3.4,z,4.6,3,.1,GOLD);p.box(6,3.4,z-.08,4.3,2.7,.08,[0x2f7a78,0xc4562e,0x7a3458,0x3a5a90][n/2&3]);p.put('drum',6,3.7,z-.14,.8,.04,.8,0xffd27a,lit,0,PI/2);for(let i=0;i<5;i++)p.put('cone',4.4+i*.8,2.6+.3*(i&1),z-.13,.6,1.4+.4*(i&1),.03,[0x16343c,0x401a24][i&1])}
     if(dice(n,d)<.6)for(let i=0;i<7;i++)vine(s+(i-3)*.5,d*(13.4+.35*cos(i)),8.6-dice(i,n)*2,2+4*dice(i,n+d),i+n);
     // Rings of light over the road.
     if(d>0&&n%2){const q=azure.pen(azure.stand(s,0,9.6)),r=2.6;for(let i=0;i<20;i++){const a=2*PI*i/20;q.put('box',r*sin(a),0,r*cos(a),.86,.22,.16,GOLD,surface.plain,a);q.put('ball',r*sin(a),.3,r*cos(a),.17,.24,.17,0xfff0c8,lit)}for(let i=0;i<4;i++){const a=PI/4+i*PI/2;q.put('stem',r*.5*sin(a),2.4,r*.5*cos(a),.04,5,.04,GOLD,surface.plain,a,-.5)}flare(group,at(s,0,9.7),9,0xffb860,.55)}
    }
    for(let i=0;i<9;i++){const s=a+(b-a)*(i+dice(i,k))/9,l=(dice(i,k+2)-.5)*20;vine(s,l,vaultTop(l)-.2,2.5+4*dice(i,k+3),i+k*9)}
    // Weeds between the rails.
    for(let i=0;i<60;i++){const s=a+(b-a)*dice(i,k+50),d=dice(i,51)<.35?-1:1,l=d*(6.6+3.9*dice(i,52)),g=azure.pen(azure.stand(s,l,-.75));for(let j=0;j<4;j++)g.put('cone',.3*cos(j*2),.3,.3*sin(j*2),.07,.6+.5*dice(i,j),.07,[0x6a9440,0x88a848][j&1],surface.leaf,0,.3*sin(j),.3*cos(j*3))}
    // The old train that never left.
    for(let j=0;j<4;j++){const s=start+66+j*15.6;if(s>=a&&s<b)carriage(azure.pen(azure.stand(s,8.4,-.6)),true)}
    if(k===0)ends(start);if(k===3){
     ends(end);
     // The clock over the way out, in a fan of coloured glass.
     const f=(r,a,o=.3)=>at(end-o,r*cos(a),8.2+r*.86*sin(a));
     for(let i=0;i<18;i++)for(let j=0;j<3;j++){const a0=PI*i/18+.02,a1=PI*(i+1)/18-.02,r0=[3.1,5.3,7.6][j],r1=[5.1,7.4,9.4][j]*(j===2?.78+.22*abs(cos(a0))**.5:1);if(r1>r0)quad(lit,f(r0,a0),f(r1,a0),f(r1,a1),f(r0,a1),new T.Color([[0xffc858,0xff8a3c],[0x35b8ac,0x2f8ac8],[0xe04a4a,0xffc858]][j][i&1]).multiplyScalar(.85))}
     const c=azure.pen(azure.stand(end-.5,0,9.2,-PI/2));c.put('drum',0,0,0,2.7,.3,2.7,GOLD,surface.plain,0,PI/2);c.put('drum',0,0,-.14,2.35,.12,2.35,0xfff0cc,lit,0,PI/2);
     for(let i=0;i<12;i++){const a=i*PI/6;c.box(1.95*sin(a),1.95*cos(a),-.24,.14,.4,.06,0x3a2418,surface.plain)}
     c.put('box',.5,.35,-.27,.16,1.5,.05,0x3a2418,surface.plain,0,0,-.95);c.put('box',-.35,.85,-.27,.12,2,.05,0x3a2418,surface.plain,0,0,.4)
    }
   }]}),
   ['train',start,end,()=>{train=[0,1,2,3,4].map(()=>den.loose(p=>carriage(p)))}],
   ['way out',end-1,p.to,()=>{
    den.light(Array.from({length:20},(_,i)=>[end+6+8*i,0,5,0xffb050,13,1]));const ring=s=>vault(max(7.2,half(s)+out(s,1)+1),0,3.4,6.6)(s);
    for(let s=end-1;s<p.to;s+=8){const e=min(p.to,s+8);indoor=.6*p.dark(s);den.skin(s,e,8,ring,i=>i<2||i>29?TEAL:i<4||i>27?CREAM:(i&1)?0xd8b070:CREAM,surface.plaster,.8);den.lane(s,e,{col:0x6a5a4c,edge:0xffc868,wide:1.6});indoor=0;box(s+.3,0,6.2,.5,.2,.4,0xffe0a0,lit);flare(group,at(s,0,6),3.6,0xffb050,.6)}
   }]]
 },
 // The train sets off as the car comes in and is overtaken along the hall.
 move(t,s,p){const head=p.start+34+(s-p.start)*.62;train.forEach((c,i)=>{const q=head-15.6*i;c.visible=q>p.start+8&&q<p.end-9;if(c.visible)c.to(azure.stand(q,-8.4,-.6))})}};
const vaultTop=l=>4.4+11.1*sqrt(max(0,1-(l/WIDE)**2));
// ---- The ice hall: where the road up Snow Peak bends away, a cleft in the ice leads straight
// on, to a ship that froze in long ago. Its lamps still burn, and the aurora shines in.
const ice=[0x9cc8e8,0x86b4dc,0xb4dcf0,0x7aa2d4],deepIce=[0x5a8cc8,0x4a78b8,0x6aa0d8];
const AURORA=0x5cffb8,PALE=0x9fe4ff,AMBER=0xffb45c,shipAt=[7634,-23];
const glacier=den.cleft({rock:[0x8fb4d8,0x98bcdd,0x88acd4],floor:[[0xdfe6f6,0xd2dcf0],surface.snow],high:12,made:surface.rock,ground:(s,l)=>world.slope(s,l)});
const icicle=(s,l,h,long,r,col,k)=>den.shard(at(s,l,h),V(.04*sin(k),-1,.04*cos(k*2)),long,r,new T.Color(col),k,5);
function penguin(p,k){
 p.put('ball',0,.5,0,.3,.52,.28,0x1c2436);p.put('ball',0,.46,-.1,.23,.42,.22,0xf4f6fa);p.put('ball',0,1.08,0,.2,.2,.2,0x1c2436);p.put('cone',0,1.05,-.24,.05,.18,.05,0xffa23a,surface.plain,0,-PI/2);
 for(const d of [-1,1]){p.box(d*.31,.55,0,.07,.6,.2,0x1c2436,surface.plain,0,0,d*(.18+.5*dice(k)));p.box(d*.12,.05,-.1,.14,.06,.26,0xffa23a)}
}
const frozen={id:'ice',tokens:['SNOWFLAKE',0x9feaff,[0,-1.7,.85]],name:'FROZEN SHIP',hint:'Where the road up Snow Peak bends left, the ice does not',
 sound:['gale',.45],
 from:7336,to:7904,side:1,open:true,verge:60,half:6.4,hall:[230,446],view:108,
 bends:[[0,170,.22]],home:[186,490],level:[160,238,447,552,63],
 sky:{...skies.night,exposure:1.08,light:[.3,1.2,0xb8f0ff,.8],sky:[0x2a5a8c,0x1c4470,0x10284c,0x143458],glow:[0x4fd8b0,0,2],ambient:[0xc8ecff,0x6a94cc,2],haze:[.0052,400],stars:0,moon:[-.3,.3,0],lamps:1,saturation:1.1,stripes:[0x9ff0ff,0x5cffb8,0xffc070]},
 dust:[0xe8f6ff,.5,.05,.9],
 site:glacier.site,beside:glacier.beside,
 signal:p=>[[p.door-2,p.x(p.door)-7,2.6,PALE,9,260],[p.door+7,p.x(p.door)+3,3,AURORA,12,240]],
 lamps:p=>[...Array.from({length:9},(_,i)=>[p.start+14+27*i,i&1?-13:13,3,PALE,11,170]),[shipAt[0]-9,shipAt[1]+7,7,AMBER,20,200],[shipAt[0]+9,shipAt[1]+7,7,AMBER,20,200]],
 mouth:p=>[
  ['cleft',p.fork.from,p.fork.to,()=>{
   den.light([[p.door,p.x(p.door),3,PALE,20,1.1]]);glacier.face(p);const x=p.x(p.door);
   for(const [s,l,z] of [[p.door-3,x+8.6,4.6],[p.door-2.5,x-8.2,3.4],[p.door-14,p.x(p.door-14)+7.1,2.1],[p.door-28,p.x(p.door-28)+7,1.4]])den.cluster(s,l,.1,s,z,[PALE,0x6ac0ff,AURORA],7);
   for(let i=0;i<13;i++){const c=(i-6)/6.4;icicle(p.door-.7,x+6.9*c,6.5*(1-c*c)**.31+.3,1+2.2*dice(i),.16+.12*dice(i,2),[PALE,0x8ad0ff][i&1],i)}
  },true],
  ['way in',p.sill,p.start+3,()=>{
   den.light(Array.from({length:8},(_,i)=>[p.sill+3+8*i,i&1?6:-6,1.4,[PALE,AURORA,0x6aa0ff][i%3],14,1.2]));
   den.way(p.sill,p.start+2,{tint:0x9cc4e8,glow:0xa8f0ff,base:1.3,road:{col:0xb8d4ea,made:surface.snow}});
   for(let i=0;i<16;i++){const s=p.sill+3+(p.start-p.sill)*i/16,l=(dice(i)-.5)*9;icicle(s,l,6.3*(1-(l/8.4)**2)**.31+.2,.7+1.6*dice(i,3),.12+.1*dice(i,4),PALE,i)}
  }]],
 make:p=>{
  const {start,end}=p,LOW=-.55,shape=den.cavern({w:(s,d)=>19+7*den.noise(s/36,d+5)+(d<0?20*exp(-(((s-shipAt[0])/36)**2)):0)-10*(1-min(1,(s-start)/24,(end-s)/24))**2,h:s=>19+6*den.noise(s/30,4)+13*exp(-(((s-shipAt[0])/40)**2))-9*(1-min(1,(s-start)/28,(end-s)/28))**2,low:LOW,n:40,rough:3});
  const tone=(i,k)=>new T.Color((i<5||i>35?deepIce:ice)[(i*7+k*3)%3]).multiplyScalar(.85+.3*dice(i,k)),tube=den.passage(undefined,6.4,40);
  const glow=(a,b)=>[...Array.from({length:9},(_,i)=>[start+14+27*i,i&1?-14:14,1,[PALE,0x4f9cff,AURORA][i%3],24,1.1]).filter(([s])=>s>a-30&&s<b+30),[shipAt[0],shipAt[1]+6,8,AMBER,26,1.5],[shipAt[0]-10,6,24,AURORA,42,.9]];
  return [
   ...[0,1,2,3].map(k=>{const a=start+(end-start)*k/4,b=start+(end-start)*(k+1)/4;return ['hall '+k,a,b,()=>{
    den.light(glow(a,b));
    const top=(s,l)=>shape(s,0).reduce((h,q)=>abs(q[0]-l)<2.5?max(h,q[1]):h,0);
    den.twice(floor((a+b)/2),LOW,()=>{
     den.skin(a,b,3,shape,tone,surface.rock,.85);
     if(k===0)den.wall(start,tube,shape,tone,surface.rock,6,.85,3,-1);if(k===3)den.wall(end,tube,shape,tone,surface.rock,6,.85,3);
     // Icicles from the roof and frozen falls down the walls.
     for(let i=0;i<46;i++){const s=a+(b-a)*(i+dice(i,k))/46,l=(2*dice(i,k+7)-1)*17,h=top(s,l);if(h>10&&s>start+5&&s<end-5&&abs(s-shipAt[0])+abs(l-shipAt[1])>16)icicle(s,l,h+.8,2+6.5*dice(i,k+3)**2,.3+.45*dice(i,k+4),[PALE,0x7cc8ff,0xbdeeff][i%3],i)}
     for(let s=a+3;s<b;s+=9.5)for(const d of [-1,1]){const w=shape(s,0)[d<0?3:37],l=w[0]*.94;if(s<start+8||s>end-8||d<0&&abs(s-shipAt[0])<30)continue;for(let j=0;j<6;j++){const o=(j-2.5)*1.25,x=l-d*(1+1.1*dice(j,s)),h=top(s+o,x)+.6;icicle(s+o,x,h,h-LOW+.4,.65+.4*dice(j,s+1),[0x8fd4ff,PALE,0x68b0ff][j%3],j+s)}}
     // Broken floes, stood on end by the frost.
     for(let i=0;i<7;i++){const s=a+(b-a)*(i+.5)/7,l=(i&1?1:-1)*(9.5+6*dice(i,k+30));if(l>0||abs(s-shipAt[0])>26)den.cluster(s,l,LOW-.2,s,1.6+2.2*dice(i,k+31),[PALE,0x6ab8ff,0xc8f4ff],6)}
     if(k===2||k===1){
      const [s,l]=shipAt;if(s>=a&&s<b){
       const m=azure.stand(s,l,LOW+1.2,PI/2,.68).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(.05,0,.13)));metro.tallShip(azure.pen(m));
       for(let i=0;i<14;i++){const a=i/14*2*PI,q=[s+20*cos(a),l+5.2*sin(a)+1.2];den.cluster(q[0],q[1],LOW-.3,i*3,2.4+2.4*dice(i,5),[PALE,0x7cc4ff,0xd4f6ff],6)}
       for(const [z,r] of [[-8,.05],[0,.3],[7,-.2]])flare(group,at(s+z,l+5,6+r),7,AMBER,.6)
      }
     }
     den.lane(a,b,{col:s=>dice(floor(s/4))<.5?0xc4dcf0:0xb4d0ea,edge:0x9ff4ff,made:surface.snow,low:LOW-.05,side:0x7aa8d8})
    });
    den.flood(a,b,()=>46,LOW,den.mere(0x1c4a78,0xbfeaff));
    // Through a crack in the roof falls the light of the aurora.
    for(let s=max(a,start+40);s<min(b,end-40);s+=5){const o=4*sin(s*.11)+2*sin(s*.31),h=top(s,o)-.5,h2=top(s+5,4*sin((s+5)*.11)+2*sin((s+5)*.31))-.5,o2=4*sin((s+5)*.11)+2*sin((s+5)*.31),c=new T.Color(AURORA).lerp(new T.Color(0x9a7cff),.5+.5*sin(s*.05));quad(lit,at(s,o-.9,h),at(s,o+.9,h),at(s+5,o2+.9,h2),at(s+5,o2-.9,h2),c);if(floor(s/5)%2)den.beam(at(s+2,o,h),at(s+9,o*1.6+(floor(s/10)&1?9:-9),LOW),.8,3.6,c,.22,8)}
    // Those who live here.
    if(k===2)for(let i=0;i<9;i++)penguin(azure.pen(azure.stand(a+8+i*1.7+dice(i),-(9.4+1.6*dice(i,2)),LOW,dice(i,3)-.5,.95+.4*dice(i,4))),i)
   }]}),
   ['way out',end-2,p.to,()=>{
    den.light(Array.from({length:16},(_,i)=>[end+3+8*i,i&1?6:-6,1.4,[PALE,AURORA,0x6aa0ff][i%3],14,1.1]));
    den.way(end-2,p.to,{tint:0x9cc4e8,glow:0xa8f0ff,base:2,dark:s=>.6*p.dark(s),road:{col:0xb8d4ea,made:surface.snow}});
    for(let i=0;i<20;i++){const s=end+3+80*i/20,l=(dice(i,8)-.5)*9;icicle(s,l,6.3*(1-(l/8.4)**2)**.31+.2,.7+1.6*dice(i,3),.12+.1*dice(i,4),PALE,i)}
   }]]
 }};
worlds.sunset.secrets=[crystal,station,frozen]
})();
