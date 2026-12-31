'use strict';
// The secret places of Sky Road (secrets.js says what a place is, props-secret.js has what they are
// built with): the hall of stars under the observatory, the lake where the lanterns of the harbour
// drift to, and the garden of who lives up here.
(()=>{
const {dice,pen,stand,plant,oblong}=azure,{six,mixed,lantern}=aloft,{rod}=metro;
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b),AMBER=0xffb04a,GOLD=0xffd27a,BRASS=0xd8a048;
// A frame that looks at who comes driving: x to their left, y up, z away from them; and one that stands
// along the road, with x ahead and z to its right.
const facing=(s,l,h=0,k=1)=>stand(s,0,0,-PI/2,k).setPosition(at(s,l,h)),ahead=(s,l,h=0,k=1)=>stand(s,0,0,0,k).setPosition(at(s,l,h));
// What moves over still water, and its image in it: a function that places both. y: the height of the water.
function twin(y,make){
 const a=den.loose(make),b=a.clone(),glass=new T.Matrix4().makeScale(1,-1,1).setPosition(0,2*y,0);group.add(b);b.matrixAutoUpdate=false;
 return m=>{a.to(m);b.matrix.multiplyMatrices(glass,m);b.matrixWorldNeedsUpdate=true}
}
// How far a hall has opened at s, 0 to 1, over w metres from either end.
const opened=(p,s,w)=>1-(1-min(1,(s-p.start)/w,(p.end-s)/w))**2;
const summitCleft=den.cleft({rock:[0x6a5a7e,0x7c6c92,0x5c4e72],floor:[[0xe2e8f8,0xd4dcf0],surface.snow],high:13,made:surface.ledge,ground:(s,l)=>world.slope(s,l)});

// ---- The hall of stars: under the old observatory lies a dome as wide as a square, painted with
// every star, and a clockwork of planets hangs in it, one for each of the six. The road crosses the
// lake below, in which it all shows again.
const LAKE=-1,HIGH=33,WIDE=40,HEART=15.5;
const dome=p=>s=>{const k=opened(p,s,40),w=mix(17,WIDE,k),h=mix(15,HIGH,k);return Array.from({length:31},(_,i)=>{const a=PI*(1-i/30);return [w*cos(a),i%30?max(LAKE,h*sin(a)**.9):LAKE]})};
const heaven=(i,s)=>{const a=den.noise(s*.075+3,i*.36),b=den.noise(s*.05+9,i*.27+5),c=den.noise(s*.16+1,i*.7+2),way=exp(-(((i-19-2.4*sin(s*.021))/2.6)**2));return new T.Color(0x060a28).lerp(new T.Color(0x451a86),.95*smooth(.4,.9,a)).lerp(new T.Color(0x0c5a80),.9*smooth(.48,.95,b)).lerp(new T.Color(0xb03a8c),.7*smooth(.6,1,c)*smooth(.35,.8,a)).lerp(new T.Color(0x9a86d8),.5*way*(.35+.65*c))};
// The dome is painted, so its colours run into each other.
function painted(a,b,step,ring){
 let last=null;for(let k=0,n=Math.ceil((b-a)/step);k<=n;k++){
  const s=min(b,a+k*step),row=ring(s).map(([l,h],i)=>[at(s,l,h),heaven(i,s)]);
  if(last)for(let i=0;i<row.length-1;i++)for(const [p,c] of [last[i],last[i+1],row[i+1],last[i],row[i+1],row[i]])emit(lit,p,c);last=row
 }
}
// Six signs of the sky, as lines through points [x, y], x to the right: a kite, a comet, a lyre, an owl, a crown and a crane.
const both=line=>[line,line.map(([x,y])=>[-x,y])],round=(x,y,r,n=8)=>Array.from({length:n+1},(_,i)=>[x+r*sin(2*PI*i/n),y+r*cos(2*PI*i/n)]);
const signs=[
 [[[0,10],[3.1,6.4],[0,.8],[-3.1,6.4],[0,10],[0,.8],[1.3,-.5],[-.3,-1.7],[1.1,-2.9]],[[-3.1,6.4],[3.1,6.4]]],
 [[[2.6,9.6],[3.2,8.2],[4.7,7.9],[3.6,6.9],[3.8,5.4],[2.6,6.2],[1.4,5.4],[1.6,6.9],[.5,7.9],[2,8.2],[2.6,9.6]],[[1.2,7.2],[-1.8,5.6],[-5.2,4.9]],[[1.3,6],[-1.2,3.7],[-4.4,2.1]],[[2.4,5.6],[.9,2.9],[-1.6,.2]]],
 [...both([[-1,.4],[-2.5,1.8],[-3,3.8],[-2.3,5.8],[-3.1,7.6],[-2.5,9.4],[-1.3,9.6]]),[[-1,.4],[1,.4]],[[-3,7.6],[3,7.6]],[[-1,.4],[-1,7.6]],[[0,.4],[0,7.6]],[[1,.4],[1,7.6]]],
 [...both([[0,0],[-2.4,1],[-3.3,3.8],[-2.9,7],[-3.4,9.9],[-1.4,8.8],[0,8.5]]),round(-1.35,6.7,1.05),round(1.35,6.7,1.05),[[-.45,5.5],[0,4.5],[.45,5.5]],...both([[-1.5,3.4],[-.75,2.7],[0,3.4]])],
 [[[-3.9,1.6],[-4.7,8],[-2.1,4.9],[0,9.6],[2.1,4.9],[4.7,8],[3.9,1.6],[-3.9,1.6]],[[-3.7,2.9],[3.7,2.9]]],
 [[[-5.4,5.6],[-3.6,6.2],[-1.5,5],[.2,4.6],[2.2,4.3],[5.2,2.6]],[[-1.5,5],[.2,10.4],[1.3,7],[2.2,4.3]],[[-1.3,4.9],[-2.2,.1],[.5,2.2],[1.8,4.3]]]];
function sign(p,lines,col){
 for(const line of lines)line.forEach(([x,y],i)=>{const to=line[i+1],end=!i||!to;if(to)rod(p,[-x,y,0],[-to[0],to[1],0],.13,col,lit);p.put('dot',-x,y,0,end?.42:.27,end?.42:.27,.27,0xfff6e0,lit);if(end)flare(group,p.q(-x,y,-.3),4.4,col,.5)})
}
// The clockwork: how far each planet is from the sun, how big, how high its path lies, its colours, a
// ring round it, and how fast it goes.
const planets=[[8.2,1,1.6,[six[0],0x8ac0ff,0x2c62d0],0,.95],[11.6,1.35,-1.4,[six[1],0xffe08a,0xe88a1c],0,.7],[15.8,2,2.8,[six[2],0xb79aff,0x6a3ad8],0xd8c0ff,.52],[20,1.6,-.4,[0xfff4e4,0xd8d0e4,0xf0e4ff],0,.42],[25,2.9,-2.2,[six[4],0xff7a70,0xb81c34],0,.31],[30,2.2,2.4,[0x40d4c8,0x9af4e4,0x1f98a4],GOLD,.25]];
function planet(p,r,cols,ring){
 const n=12,at=i=>{const a=PI*(i/n-.5);return [0,r*sin(a),0,max(.02,r*cos(a)),max(.02,r*cos(a))]};azure.column(p,Array.from({length:n+1},(_,i)=>at(i)),Array.from({length:n},(_,i)=>cols[[0,1,0,2,0,0,1,0,2,1,0,0][i]]),20,surface.smooth);
 if(ring)for(const [a,b,c] of [[1.4,1.66,ring],[1.74,2.1,mixed(ring,0x4a3a7a,.4)]])for(let i=0;i<30;i++){const f=(q,t)=>[q*r*cos(t),q*r*.36*sin(t),q*r*sin(t)],[u,v]=[i,i+1].map(j=>2*PI*j/30);p.face(f(a,u),f(a,v),f(b,v),f(b,u),c,surface.smooth)}
}
let clockwork=[];
// Points of light on what ring(s) gives, n of them from a to b, half of them in a band where `river` says.
function glitter(a,b,n,ring,k,size=.16,river){
 const p=pen(new T.Matrix4());
 for(let i=0;i<n;i++){const s=a+(b-a)*dice(i,k),line=ring(s),j=river&&i&1?floor(river(s)+3.4*(dice(i,k+1)+dice(i,k+4)-1)):2+floor((line.length-5)*dice(i,k+1)),t=dice(i,k+2),[u,v]=[line[j],line[j+1]],o=at(s,.985*mix(u[0],v[0],t),.985*mix(u[1],v[1],t)),r=size*(.35+1.1*dice(i,k+3)**4);p.put('dot',o.x,o.y,o.z,r,r,r,[0xffffff,0xcfe0ff,0xffe6b8,0xffffff][i&3],lit)}
}
function telescope(p,k){
 p.put('drum',0,.4,0,4.6,2.8,4.6,0x3c3a6a,surface.rock);p.put('drum',0,1.95,0,3.8,.4,3.8,0x5a5890,surface.rock);
 for(let i=0;i<3;i++){const a=i*2.0944+k;rod(p,[2.2*cos(a),2.1,2.2*sin(a)],[0,6.6,0],.26,0x6a4632,surface.wood)}
 p.put('ball',0,6.7,0,.75,.75,.75,BRASS,surface.smooth);const tilt=-.95,f=t=>[0,7.2+t*cos(tilt),t*sin(tilt)];
 for(const [t,w,h,c] of [[-3.8,.5,3,BRASS],[-.2,.74,4.6,0x2f6f78],[4.4,1,5,0x2f6f78],[-2.2,.64,.3,GOLD],[2,.95,.34,GOLD],[6.9,1.12,.4,GOLD],[-5.4,.62,.4,GOLD]])p.put('drum',...f(t),w,h,w,c,surface.smooth,0,tilt);p.put('drum',...f(7.12),.95,.06,.95,0xa8e4ff,lit,0,tilt)
}
const stars={id:'stars',tokens:['STAR',0xffe08a,[0,1.9,-.5]],name:'STAR HALL',hint:'An old star glows in the rock behind the observatory',
 sound:['wind',.4],
 from:104,to:736,side:-1,open:true,short:true,verge:42,half:6,hall:[215,478],
 bends:[[0,170,.22],[180,80,-.5],[262,210,.6],[472,90,-.32]],home:[480,632],level:[165,245,470,620,84],
 sky:{...skies.night,exposure:1.12,light:[.4,1.1,0xffe0b0,.35],sky:[0x141a4e,0x10164a,0x080c28,0x10143c],glow:[0x4a3a9a,0,2],ambient:[0x8f9cf4,0x4a3a8a,.95],haze:[.0032,400],stars:0,moon:[-.3,.3,0],lamps:1,saturation:1.1,stripes:[0xffd98a,0x8a7cff,0x54e0d0]},
 dust:[0xffe6b0,.03,.05,1.1],
 site:summitCleft.site,beside:summitCleft.beside,
 signal:p=>[[p.door-2,-p.x(p.door)+7,3,GOLD,9,260],[p.door-3,-p.x(p.door),9,GOLD,14,260]],
 lamps:p=>{const m=(p.start+p.end)/2;return [[m,0,HEART,0xffd898,42,150],...Array.from({length:10},(_,i)=>[p.start+16+25*i,i&1?-9:9,3,i&1?0x8a9cff:GOLD,7,130])]},
 mouth:p=>[
  ['cleft',p.fork.from,p.fork.to,()=>{
   den.light([[p.door,-p.x(p.door),4,GOLD,20,1.2]]);summitCleft.face(p);
   // The old star over the way in.
   const q=facing(p.door-3.1,-p.x(p.door),10.2),o=pen(q);
   for(let i=0;i<8;i++){const a=i*PI/4,r=i%2?1.9:3.3,f=(t,u,z)=>[t*sin(u),t*cos(u),z];for(const d of [-1,1])o.face([0,0,-.7],f(.95,a+d*PI/8,-.1),f(r,a,-.1),f(r,a,-.1),d>0?0xffe6a8:0xf0a840,lit)}
   aloft.glow(o,4,.16,-.05,GOLD,32);flare(group,o.q(0,0,-1.2),13,GOLD,.8);
   for(const d of [-1,1]){const l=-p.x(p.door)+d*8.6,h=pen(facing(p.door-4,l));h.box(0,1.6,0,.5,3.2,.5,0x4a4470,surface.rock);h.put('dot',0,4,0,.75,1,.75,GOLD,lit);flare(group,h.q(0,4,-.6),7,GOLD,.8)}
  },true],
  ['way in',p.sill,p.start+3,()=>{
   const ring=den.passage(undefined,6.4,16,.1);den.light(Array.from({length:8},(_,i)=>[p.sill+4+8*i,i&1?6:-6,2.6,i&1?0x8a9cff:GOLD,15,1.2]));
   den.way(p.sill,p.start+2,{tint:0x46448a,glow:GOLD,base:.75,ring,made:surface.plaster,road:{col:0x2c2c4c}});glitter(p.sill,p.start,150,s=>ring(s,0),4,.1)
  }]],
 make:p=>{
  const {start,end}=p,mid=(start+end)/2,ring=dome(p),tube=den.passage(undefined,6.4,30,.1),shown=signs.map((lines,i)=>[start+[38,66,96,168,198,226][i],(i%2?1:-1)*(i===2||i===3?20:16.5),i]);
  return [
   ...[0,1,2,3].map(k=>{const a=start+(end-start)*k/4,b=start+(end-start)*(k+1)/4;return ['hall '+k,a,b,()=>{
    den.light([]);
    den.twice(start+50,LAKE,()=>{
     painted(a,b,2.6,ring);glitter(a,b,330,ring,20+k,.22,s=>18.5+2.4*sin(s*.021));
     if(k===0)den.wall(start,tube,ring,(i,j)=>heaven(i,start-9*j),lit,5,1,2,-1);if(k===3)den.wall(end,tube,ring,(i,j)=>heaven(i,end+9*j),lit,5,1,2);
     // Ribs of brass with lamps on them, as in the dome above.
     for(let s=start+22;s<end-10;s+=36.5)if(s>=a&&s<b){const line=ring(s);line.forEach(([l,h],i)=>{const to=line[i+1];if(to)quad(surface.smooth,at(s-.35,l*.99,h*.99),at(s+.35,l*.99,h*.99),at(s+.35,to[0]*.99,to[1]*.99),at(s-.35,to[0]*.99,to[1]*.99),0x8a6430);if(i%3===0&&h>2){const o=at(s,l*.975,h*.975),q=pen(new T.Matrix4());q.put('dot',o.x,o.y,o.z,.34,.34,.34,GOLD,lit)}})}
     for(const [s,l,i] of shown)if(s>=a&&s<b)sign(pen(facing(s,l,2.4,1.12)),signs[i],i===5?0x54f0dc:six[i]);
     // Globes on their stands beside the road.
     for(let s=start+18,i=0;s<end-10;s+=25,i++)if(s>=a&&s<b&&abs(s-mid)>8)for(const d of [-1,1]){
      const q=pen(ahead(s,d*8.6,0)),c=six[(2*i+(d>0))%6];q.put('post',0,-.2,0,.75,1.7,.75,0x4a4880,surface.rock);q.put('drum',0,.75,0,.95,.2,.95,BRASS,surface.smooth);planet(pen(ahead(s,d*8.6,1.75)),.72,[mixed(c,0x101840,.72),mixed(c,0x101840,.5)],0);
      for(let j=0;j<16;j++){const u=2*PI*j/16,v=2*PI*(j+1)/16;rod(q,[.95*cos(u),1.75+.95*sin(u),0],[.95*cos(v),1.75+.95*sin(v),0],.07,GOLD,lit)}
     }
     for(const [s,l,i] of [[mid-44,-23,0],[mid+52,24,2]])if(s>=a&&s<b)telescope(pen(stand(s,l,LAKE,i?2.6:.5,1.25)),i);
     // The shaft of the clockwork, from the top of the dome, and the paths of its planets.
     if(k===1){
      const o=pen(facing(mid,0,HEART));o.put('post',0,10,0,.32,15,.32,BRASS,surface.smooth);o.put('drum',0,17.2,0,3,.6,3,BRASS,surface.smooth);for(const h of [4.6,-3.5])o.put('drum',0,h,0,.75,.5,.75,GOLD,surface.smooth);o.put('post',0,-5.2,0,.3,4.6,.3,BRASS,surface.smooth);
      for(const [r,,h] of planets){const f=(q,t)=>[q*cos(t),h,q*sin(t)];for(let i=0;i<72;i++){const [u,v]=[i,i+1].map(j=>2*PI*j/72);o.face(f(r-.07,u),f(r-.07,v),f(r+.07,v),f(r+.07,u),0x9a7a4a,lit)}}
      o.put('ball',0,0,0,3,3,3,0xffe2a0,lit);o.put('dome',0,0,0,2.2,3.3,2.2,0xffb040,lit)
     }
     den.lane(a,b,{col:0x24264a,edge:GOLD,low:LAKE-.1,side:0x3a3868})
    });
    den.flood(a,b,()=>46,LAKE,den.mere(0x03040f,0x4a5ad0));
    if(k===1){
     flare(group,at(mid,0,HEART),46,0xffa040,.55);flare(group,at(mid,0,HEART),22,0xffe0a0,.9);
     const y=at(mid,0,LAKE).y;
     clockwork=[...planets.map(([r,size,h,cols,own,speed],i)=>{const low=-3.6-.5*i,to=twin(y,q=>{rod(q,[.3,low,0],[r,low,0],.15,BRASS,surface.smooth);rod(q,[r,low-.08,0],[r,h-size,0],.12,BRASS,surface.smooth);q.put('bud',r,low,0,.22,.22,.22,GOLD,lit);planet(pen(new T.Matrix4().makeTranslation(r,h,0)),size,cols,own)});return t=>to(facing(mid,0,HEART).multiply(new T.Matrix4().makeRotationY(speed*t+2.1*i+1)))}),
      // Three hoops that turn round the sun.
      ...[4.4,5.2,6].map((r,i)=>{const to=twin(y,q=>aloft.hoop(q,r,r+.42,-.16,.16,24,()=>i%2?GOLD:BRASS,surface.smooth,0));return t=>to(facing(mid,0,HEART).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(.5+i,(.5+.2*i)*t*(i%2?-1:1),.4*i))))})]
    }
   }]}),
   ['way out',end-2,p.to,()=>{
    const ring=den.passage(undefined,6.4,16,.1);den.light(Array.from({length:22},(_,i)=>[end+3+8*i,i&1?6:-6,2.6,i&1?0x8a9cff:GOLD,15,1.1]));
    den.way(end-2,p.to,{tint:0x46448a,glow:GOLD,base:.9,ring,made:surface.plaster,dark:s=>.65*p.dark(s),road:{col:0x2c2c4c}});glitter(end,p.to-6,260,s=>ring(s,0),6,.1)
   }]]
 },
 move(t){for(const f of clockwork)f(t)}};

// ---- The lake of wishes: whatever lantern is let go at sea or in the harbour drifts into this cave.
// They hang over its water by the hundred. One is as big as a house, with six cars of black paper
// running round its light, and the road goes through it.
const wet=[0x54407e,0x463470,0x64508c,0x3c2c64],inks=[0xff9a3c,0xffb84e,0xff6a4a,0xffd070,0xff7aa8];
const DEEP=-1.05,wishBay=den.bay({low:0x2f6fc4,mid:0x58a4ea,high:0x7cc4f6,roof:0x4f94dc,glow:0xffb050,
 extra(s,d,p,l){if(s%8===0)lantern(pen(new T.Matrix4().setPosition(at(s,d*(l-.75),5.9+.3*sin(s)))),0,0,0,.42+.1*dice(s),inks[(s>>3)%5])}});
// The great lantern: where its middle is, half its length, and how wide it is at t, -1 to 1, with the height of its axis.
const great=p=>mix(p.start,p.end,.55),SPAN=20,belly=t=>{const k=1-abs(t)**2.4;return [8.3+5.6*k,2.2+3.1*k]};
const paper=p=>s=>{const [r,h]=belly(clamp((s-great(p))/SPAN,-1,1)),low=Math.asin((h-DEEP)/r);return Array.from({length:33},(_,i)=>{const a=PI+low-(PI+2*low)*i/32;return [r*cos(a),h+r*sin(a)]})};
// Whether a place is inside it, or less than `more` metres from it.
const inGreat=(p,s,l,h,more=0)=>{const t=(s-great(p))/SPAN;if(abs(t)>1+more/SPAN)return false;const [r,y]=belly(clamp(t,-1,1));return Math.hypot(l,h-y)<r+more};
// The five cars of the team and hers from the side, x ahead: the line of the roof, and its height at a place.
const roofs=[[[-2.1,.8],[-1.95,1.4],[-.9,1.55],[.3,1.5],[1,1],[2,.86],[2.2,.5]],[[-2.3,.75],[-1.6,1.02],[-.7,1.3],[.2,1.28],[1,.9],[2.1,.74],[2.35,.45]],[[-2.2,.78],[-1.2,.98],[-.75,1.24],[-.4,.86],[.35,.9],[.6,1.24],[.95,.86],[2.1,.72],[2.3,.45]],[[-2.45,1.7],[-2,1.62],[-1.9,1.42],[-.9,1.56],[.3,1.5],[1,1.02],[2,.88],[2.25,.5]],[[-2.4,1.25],[-2.1,1.2],[-1.9,.92],[-.9,1.12],[.1,1.14],[1.1,.74],[2.3,.52],[2.5,.35]],[[-2.3,.75],[-1.6,1.02],[-.7,1.3],[.2,1.28],[1,.9],[2.1,.74],[2.35,.45]]];
function cutOut(p,i){
 const line=roofs[i],ink=0x3a0d14;for(let j=0;j<line.length-1;j++){const [[a,h],[b,g]]=[line[j],line[j+1]];p.face([a,.3,0],[b,.3,0],[b,g,0],[a,h,0],ink,lit)}
 for(const x of [-1.42,1.42])p.put('drum',x,.33,0,.36,.02,.36,ink,lit,0,PI/2);
 // Its window is of coloured paper.
 if(i!==2)p.face([-.95,1,-.02],[.85,.98,-.02],[.2,line.reduce((h,[x,y])=>abs(x-.2)<.2?y:h,1.2)-.1,-.02],[-.8,1.24,-.02],six[i],lit);else p.put('dot',-.1,1,0,.16,.16,.02,six[i],lit)
}
let shadows=[];
// One of the small ones up close: paper in three tones, brightest below, in a frame, with a wish hanging from it.
function afloat(p,k){
 const c=[0xff8a36,0xffa646,0xff6a52][k%3],pale=mixed(c,0xffe08a,.55);
 for(const [y,h,r,tone] of [[.42,.5,.5,pale],[.92,.5,.54,mixed(c,pale,.45)],[1.36,.38,.5,c]])p.put('post',0,y,0,r,h,r,tone,lit);
 for(const [y,r] of [[.15,.5],[1.56,.47]])p.put('post',0,y,0,r+.03,.07,r+.03,0x4a1c1c);p.put('dot',0,1.7,0,.12,.2,.12,0x4a1c1c);
 p.box(0,-.42,0,.17,.95,.02,[0xfff0d0,0x9af0e0,0xffc0dc][k%3],lit);p.put('stem',0,.06,0,.014,.2,.014,0x4a1c1c)
}
// Words on a lantern of their own, on a raft that looks at who comes.
function raft(p,text,col){
 p.box(0,.12,0,6.6,.3,2.4,0x4a2c2a,surface.wood);p.box(0,1.62,0,6,2.5,1.3,mixed(col,0xffe6b8,.5),lit);
 for(const x of [-3.05,3.05])p.box(x,1.65,0,.18,2.8,1.5,0x3a1c22,surface.wood);for(const y of [.4,2.95])p.box(0,y,0,6.5,.18,1.6,0x3a1c22,surface.wood);
 p.slope(oblong(-3.7,-1.3,3.7,1.3),3.05,oblong(-2.7,-.15,2.7,.15),3.95,0x5a2a34);
 const m=signTex(text,'#fff0d0','#5a1420');quad(m,p.q(2.85,1,-.68),p.q(-2.85,1,-.68),p.q(-2.85,2.36,-.68),p.q(2.85,2.36,-.68),0xffffff);flare(group,p.q(0,1.7,-1),9,col,.55)
}
const words=[['COME HOME. M.',0],['ONE MORE RACE? D.',1],['YOUR SEAT IS FREE. V.',2],['STILL LISTENING. N.',3],['I AM SORRY. R.',4],['I READ THEM ALL. Y.',5]];
const drift='transformed.y+=.45*sin(t*.6);transformed.x+=.5*sin(t*.31);';
const wishes={id:'wishes',tokens:['LANTERN',0xffa64a,[-1.4,0,2.3]],name:'LAKE OF WISHES',hint:'Lanterns drift along a wall of ice, and through it',
 sound:['falls',.22],
 from:4140,to:4832,side:-1,half:6,hall:[205,455],
 bends:[[0,170,.22],[185,90,-.1],[280,170,-.42],[460,100,.3]],home:[470,670],level:[165,240,450,600,61],
 sky:{...skies.night,exposure:1.1,light:[.3,1.1,0xffc890,.45],sky:[0x3a2050,0x2a1848,0x140c2c,0x24163c],glow:[0xff9a50,0,2],ambient:[0xd0a8e8,0x8a4a6a,1.1],haze:[.0044,400],stars:0,moon:[-.3,.3,0],lamps:1,saturation:1.12,stripes:[0xffd070,0xff8a4a,0xb07aff]},
 dust:[0xffc070,-.1,.05,1.1],
 site:wishBay.site,
 signal:p=>[[p.gap[0]+42,-8,4.4,0xffa040,14,170],[p.gap[1]-22,-p.x(p.gap[1]-22),4.6,0xffa040,17,190],[p.door+4,-p.x(p.door),4.4,0xffb860,16,190]],
 lamps:p=>[...Array.from({length:14},(_,i)=>[p.start+10+18*i,i&1?-11:11,5,inks[i%5],13,150]),...[-12,0,12].map(o=>[great(p)+o,0,7,0xffb860,15,120])],
 mouth:p=>[
  ['bay',p.gap[0],p.gap[1],()=>{
   wishBay.face(p,den.passage(undefined,6.4,16));for(let i=0;i<9;i++){const s=p.door-1.5-1.1*i,l=-p.x(p.door)+(i%3-1)*5.2;lantern(pen(new T.Matrix4().setPosition(at(s,l,6.1-.4*(i%2)))),0,0,0,.4+.25*dice(i),inks[i%5])}
  },true],
  ['way in',p.sill,p.start+3,()=>{
   den.light(Array.from({length:9},(_,i)=>[p.sill+3+7*i,i&1?4:-4,5,inks[i%5],15,1.4]));den.way(p.sill,p.start+2,{tint:0x5c4a80,glow:0xffa84a,base:.7,ring:den.passage(undefined,6.4,16),road:{col:0x4a3c4c}});
   for(let i=0;i<20;i++){const s=p.sill+2+(p.start-p.sill)*i/20;lantern(pen(new T.Matrix4().setPosition(at(s,(dice(i)-.5)*8,6.2-.5*dice(i,2)))),0,0,0,.3+.26*dice(i,3),inks[i%5])}
  }]],
 make:p=>{
  const {start,end}=p,mid=great(p),shape=den.cavern({w:(s,d)=>30+9*den.noise(s/37,d+3)-14*(1-opened(p,s,28)),h:s=>25+8*den.noise(s/31,6)-9*(1-opened(p,s,30)),low:DEEP,n:42}),skin=paper(p);
  const tone=(i,k)=>new T.Color(wet[(i*3+k)&3]).multiplyScalar(.75+.5*dice(i,k)),tube=den.passage(undefined,6.4,42),top=(s,l)=>shape(s,0).reduce((h,q)=>abs(q[0]-l)<2.5?max(h,q[1]):h,0);
  const glow=Array.from({length:30},(_,i)=>[start+4+8.6*i,(i&1?1:-1)*(12+13*dice(i,2)),5+13*dice(i,3),inks[i%5],25,1.35]);
  // Where lanterns hang: anywhere but in the way, more of them toward the walls.
  const spots=[];for(let i=0;spots.length<430&&i<4000;i++){const s=start+5+(end-start-10)*dice(i,1),l=(dice(i,2)<.5?-1:1)*33*dice(i,3)**.7,h=.6+24*dice(i,4)**1.25;if(abs(l)<8.6&&h<7.5||h>top(s,l)-2.4||abs(l)>shape(s,0).reduce((w,q)=>abs(q[1]-h)<2.5&&q[0]*l>0?max(w,abs(q[0])):w,0)-1.5||inGreat(p,s,l,h,2))continue;spots.push([s,l,h,.8+1.1*dice(i,5)**2])}
  return [
   ...[0,1,2,3].map(k=>{const a=start+(end-start)*k/4,b=start+(end-start)*(k+1)/4;return ['hall '+k,a,b,()=>{
    den.light([...glow.filter(([s])=>s>a-30&&s<b+30),[mid-SPAN-3,0,5,0xffb050,32,1.3],[mid+SPAN+3,0,5,0xffb050,32,1.3]]);
    den.twice(start+50,DEEP,()=>{
     den.skin(a,b,3.2,shape,tone,surface.rock,.4);
     if(k===0)den.wall(start,tube,shape,tone,surface.rock,6,.4,3,-1);if(k===3)den.wall(end,tube,shape,tone,surface.rock,6,.4,3);
     for(let i=0;i<26;i++){const s=a+(b-a)*(i+dice(i,k))/26,l=(2*dice(i,k+7)-1)*27,h=top(s,l);if(h>12&&s>start+8&&s<end-8&&!inGreat(p,s,l,h-8,3))den.tooth(s,l,h+1,-(2.5+7*dice(i,k+3)**2),.7+dice(i,k+4),tone(i,k),surface.rock,6,.3)}
     words.forEach(([text,i],j)=>{const s=start+[30,56,82,180,206,234][j],d=j%2?1:-1;if(s>=a&&s<b)raft(pen(facing(s,d*11.4,DEEP).multiply(new T.Matrix4().makeRotationY(d*.3))),text,i===5?0x54f0dc:six[i])});
     // The great lantern.
     const from=max(a,mid-SPAN),to=min(b,mid+SPAN);
     if(to>from){
      den.light([]);const f=(s,q)=>skin(s).map(([l,h])=>{const [,y]=belly(clamp((s-mid)/SPAN,-1,1));return [l*q,y+(h-y)*q]});
      den.skin(from,to,2,skin,(i,j,m)=>{const t=abs(at(mid,0).distanceTo(m)/SPAN-.2),wave=i<5||i>26,crest=(i===5||i===26)&&dice(j,i)<.5;return new T.Color(wave||crest?0xe0483a:(floor(j/2)+i)%2?0xffb450:0xffc264).lerp(new T.Color(0xff7a34),.55*clamp(t)**1.5).multiplyScalar(wave?.85:.94+.06*dice(i,j))},lit,1);
      for(let s=mid-SPAN;s<=mid+SPAN;s+=4)if(s>=a&&s<b)for(const q of [.988,1.012]){const line=f(s,q);for(let i=0;i<line.length-1;i++)quad(surface.plain,at(s-.09,...line[i]),at(s+.09,...line[i]),at(s+.09,...line[i+1]),at(s-.09,...line[i+1]),0x6a2a1c)}
      for(const d of [-1,1]){const s=mid+d*SPAN;if(s>=a&&s<b+1)for(const [q,w,c,m] of [[1.03,1.1,0x3a1220,surface.smooth],[1.075,.5,GOLD,surface.smooth],[.97,.24,0xffe0a0,lit]]){const u=f(s-w/2,q),v=f(s+w/2,q);for(let i=0;i<u.length-1;i++)quad(m,at(s-w/2,...u[i]),at(s-w/2,...u[i+1]),at(s+w/2,...v[i+1]),at(s+w/2,...v[i]),c)}}
      if(mid>=a&&mid<b){const [r,y]=belly(0),h=top(mid,0);for(let i=0;i<4;i++)rod(pen(facing(mid+(i-1.5)*3,0)),[0,y+r-.2,0],[0,h+1,(1.5-i)*1.6],.2,0x3a2430);for(const d of [-1,1])for(let i=0;i<3;i++)rod(pen(ahead(mid+d*(SPAN+.6),d*0+(i-1)*1.2,10)),[0,.4,0],[0,-1.6-.5*(i===1),0],.14,0xd8303c)}
     }
     den.lane(a,b,{col:0x46384a,edge:0xffb45a,low:DEEP-.05,side:0x54406a})
    });
    den.flood(a,b,()=>46,DEEP,den.mere(0x0c0618,0xd07a4a));
    // The small ones hang at a place of their own, and stand on their heads in the lake.
    for(const j of [0,1,2]){
     const mine=spots.filter(([s],i)=>i%3===j&&s>=a&&s<b),turned=new T.Matrix4().makeRotationX(PI),up=mine.map(([s,l,h,r])=>ahead(s,l,h,r)),y=at(start+50,0,DEEP).y;
     plant(afloat,up,{k:j,key:'adrift',code:drift});plant(afloat,up.map(m=>{const e=m.elements;return m.clone().multiply(turned).setPosition(e[12],2*y-e[13],e[14])}),{k:j,key:'adrift',code:drift})
    }
    for(let i=0;i<9;i++){const [s,l,h]=spots[(k*97+i*11)%spots.length];if(s>=a&&s<b)flare(group,at(s,l,h+.7),6,0xffa040,.5)}
    if(k===2)for(const o of [-13,0,13])flare(group,at(mid+o,0,9),20,0xffb050,.35);
    if(k===2){const y=at(start+50,0,DEEP).y;shadows=roofs.map((_,i)=>[twin(y,q=>cutOut(q,i)),i])}
   }]}),
   ['way out',end-2,p.to,()=>{
    den.light(Array.from({length:32},(_,i)=>[end+3+7.6*i,i&1?4:-4,5,inks[i%5],15,1.3]));den.way(end-2,p.to,{tint:0x5c4a80,glow:0xffa84a,base:.9,ring:den.passage(undefined,6.4,16),dark:s=>.65*p.dark(s),road:{col:0x4a3c4c}});
    for(let i=0;i<34;i++){const s=end+3+(p.to-end-20)*i/34;lantern(pen(new T.Matrix4().setPosition(at(s,(dice(i,7)-.5)*8,6.2-.5*dice(i,2)))),0,0,0,.3+.26*dice(i,3),inks[i%5])}
   }]]
 },
 // The cars run round the light: ahead on the left, and back on the right.
 move(t,s,p){
  const mid=great(p),long=2*SPAN-5;
  for(const [to,i] of shadows){const u=(t*13/long+i/3)%2,left=u<1,x=left?mid-long/2+long*u:mid+long/2-long*(u-1),[r,y]=belly((x-mid)/SPAN),h=4.1,l=sqrt(r*r-(h+.9-y)**2)*.965;to(ahead(x,left?-l:l,h).multiply(new T.Matrix4().makeScale(left?1.5:-1.5,1.5,left?1.5:-1.5)))}
 }};

// ---- The garden: a crater in the ridge, open to the morning. Whoever drove up here and stayed has
// her house in it, under an old blossom tree, and the table is laid for seven.
const POND=-1.35,mossy=[0x5f8a44,0x71994e,0x4f7a3c],crags=[0x7a6c88,0x8a7a92,0x6c5f7c,0x94859a],HOLE=[56,20],pinks=[0xffa2dc,0xffc6f0,0xf47ac6,0xffdafa],seven=[...six.slice(0,5),0x40d4c8,0xfff0d8];
const ridgeCleft=den.cleft({rock:[0x6a5a7e,0x857296,0x7a688c],floor:[[0x5a7a44,0x74924e],surface.grass],high:13,made:surface.ledge,ground:(s,l)=>world.slope(s,l)});
// Her house: posts of dark wood with paper doors between them, on a deck, under a wide roof.
function home(p){
 const dark=0x4a3028,plank=0xb0825a,tiles=0x2a8088;
 p.box(0,.62,3,17,.26,13.6,plank,surface.wood);for(const x of [-8,-4,0,4,8])for(const z of [-3.4,2,9])p.box(x,.1,z,.34,1.2,.34,dark,surface.wood);for(let i=0;i<3;i++)p.box(-1,.46-.2*i,-4.1-.55*i,3.4,.18,.6,plank,surface.wood);
 p.box(0,2.6,5.2,13.6,3.8,8.6,0xf0e0c4,surface.plaster);
 for(let i=0;i<7;i++)p.box(-6.6+2.2*i,2.6,.82,.24,3.8,.2,dark,surface.wood);for(const y of [.8,3.35,4.45])p.box(0,y,.8,13.6,.18,.22,dark,surface.wood);
 for(let i=0;i<6;i++){
  const x=-5.5+2.2*i,open=i===2;p.box(x,2.05,.9,1.96,2.4,.06,open?0xff9a48:0xffd898,lit);p.box(x,3.9,.9,1.96,.92,.06,0xffe6b8,lit);
  if(!open){for(const q of [-.5,0,.5])p.box(x+q,2.05,.84,.05,2.4,.05,dark,surface.wood);for(const q of [1.4,2,2.6])p.box(x,q,.84,1.96,.05,.05,dark,surface.wood)}
 }
 // The roof turns up at its edge, with a smaller one on top of it.
 const [a,b,c,d]=[oblong(-9.4,-3.6,9.4,12.6),oblong(-8.4,-2.6,8.4,11.6),oblong(-5.4,2,5.4,8),oblong(-4.4,4.2,4.4,5.8)];p.slope(a,4.75,b,4.95,tiles);p.slope(b,4.95,c,7,tiles);p.slope(c,7,d,8.7,tiles);p.lid(d,8.7,tiles,surface.roof);p.slope(a,4.75,b,4.6,dark,surface.wood);
 p.box(0,8.95,5,9.6,.36,.7,0x1c5c64,surface.smooth);for(const s of [-1,1])for(const z of [-3.6,12.6])p.put('dot',s*9.4,4.95,z,.3,.5,.3,GOLD,surface.smooth);
 p.box(4.6,8.6,7,1.1,3.4,1.1,0x8a7a8a,surface.ledge);
 for(const x of [-8.6,8.6])p.box(x,2.7,-2.9,.24,4.1,.24,dark,surface.wood);for(const [x,i] of [[-8.6,5],[-4.2,1],[4.6,4],[8.6,0]])lantern(p,x,4.5,-3.2,.44,seven[i]===0xfff4e4?0xffc070:seven[i]);
 // Nobody home.
 quad(signTex('GONE DRIVING','#8a5a34','#fff2d8'),p.q(3.1,2.6,-3.1),p.q(-.5,2.6,-3.1),p.q(-.5,3.5,-3.1),p.q(3.1,3.5,-3.1),0xffffff);for(const x of [-.2,2.8])p.box(x,3.9,-3.1,.05,.9,.05,dark);
 // What she works with: wheels, a bench with tools, and pots along the deck.
 for(let i=0;i<4;i++){p.put('drum',6.9,1+.42*i,-2.6,.62,.36,.62,0x26222c,surface.plain,i);p.put('drum',6.9,1+.42*i,-2.6,.34,.38,.34,[0xe8b04c,0xd8d8e4][i&1],surface.steel)}
 p.box(-6,1.5,-2.6,3,.14,1,plank,surface.wood);for(const x of [-7.3,-4.7])p.box(x,1.1,-2.6,.12,.8,.8,dark,surface.wood);for(let i=0;i<5;i++)p.box(-7+.5*i,1.65,-2.6+.2*(i%2),.12,.2+.1*(i%3),.3,six[i],surface.smooth)
}
// The table with its cups, and a cushion for each of them.
function laid(p){
 p.box(0,.62,0,8.2,.16,1.9,0x9a6640,surface.wood);for(const x of [-3.6,3.6])for(const z of [-.7,.7])p.box(x,.3,z,.2,.6,.2,0x6a4028,surface.wood);p.box(0,.715,0,8.3,.03,.6,0x2a8f98,surface.awning);
 [[-2.8,-1],[0,-1],[2.8,-1],[-2.8,1],[0,1],[2.8,1],[5.1,0]].forEach(([x,z],i)=>{const c=seven[i];p.put('drum',x,.12,z*1.9,.72,.26,.72,c,surface.awning);p.put('drum',x*(z?1:.72),.84,z*.62,.17,.24,.17,c,surface.smooth)});
 p.put('ball',-.9,.98,0,.34,.3,.34,0x54c8c0,surface.smooth);p.put('cone',-.9,1.3,0,.16,.16,.16,GOLD,surface.smooth);rod(p,[-.62,1,0],[-.32,1.18,0],.08,0x54c8c0,surface.smooth);p.put('drum',1.2,.8,0,.5,.1,.5,0xfff4e4,surface.smooth);for(let i=0;i<5;i++)p.put('bud',1.2+.26*cos(i*1.26),.93,.26*sin(i*1.26),.13,.13,.13,0xff8a5a,surface.smooth)
}
function koi(p,k){
 const [a,b]=[[0xff7a3a,0xfff4e8],[0xfff4e8,0xff5a3a],[0xffc04a,0xff8a3a]][k%3],line=[[-1.1,.05],[-.7,.2],[-.1,.3],[.5,.24],[.95,.08]];
 for(let i=0;i<4;i++){const [[x,w],[u,v]]=[line[i],line[i+1]];p.face([x,0,-w],[x,.1,0],[u,.1,0],[u,0,-v],i%2?a:b,surface.smooth);p.face([x,.1,0],[x,0,w],[u,0,v],[u,.1,0],i%2?a:b,surface.smooth)}
 p.face([-1.1,.05,0],[-1.7,.05,-.34],[-1.5,.05,0],[-1.7,.05,.34],a,surface.smooth);for(const d of [-1,1])p.face([.3,.03,d*.2],[.05,.03,d*.62],[-.1,.03,d*.5],[.05,.03,d*.25],b,surface.smooth)
}
const petal=(p,k)=>{for(const d of [-1,1])p.face([0,0,-.11],[.085*d,.03,.01],[.055*d,.045,.11],[0,.012,.075],pinks[k%4],lit)};
const garden={id:'garden',tokens:['PINWHEEL',0xff9ad0,[1.8,-1.2,.4]],name:'YUNA\'S GARDEN',hint:'Before the last mill, petals blow out of the rock',
 sound:['birds',.7],
 from:7728,to:8416,side:-1,open:true,short:true,roofless:true,verge:58,half:6.2,hall:[215,460],
 bends:[[0,170,.22],[185,75,-.6],[250,190,.72],[440,120,-.34]],home:[470,688],level:[165,245,452,640,150],
 sky:{...skies.sunrise,exposure:1.06,light:[.4,1.02,0xffe2b4,2.5],sky:[0xffe0c0,0xbfe0ee,0x9ad0ee,0xc8b8a0],glow:[0xffd8a0,.2,2],ambient:[0xfff0dc,0x8a9a70,1.35],haze:[.0024,500],stars:0,moon:[-.3,.3,0],lamps:.35,saturation:1.08,stripes:[0xffb4dc,0xffd98a,0x6fe0c8]},
 dust:[0xffa8d4,.55,.085,1.6],
 site:ridgeCleft.site,beside:ridgeCleft.beside,
 signal:p=>[[p.door-2,-p.x(p.door)+7,3,0xffb0dc,7,240]],
 lamps:p=>{const m=(p.start+p.end)/2;return [[m-2,-13,3.5,0xffb868,14,150],[p.start+6,0,5,0xffb0dc,8,110],[p.end-6,0,5,0xffb0dc,8,110],...[-58,-26,34,62].map((o,i)=>[m+o,i&1?-10:10,4,0xffd8a0,6,110])]},
 mouth:p=>[
  ['cleft',p.fork.from,p.fork.to,()=>{
   den.light([[p.door,-p.x(p.door),4,0xffc0e0,20,1.1]]);ridgeCleft.face(p);
   // Boughs in blossom hang over the way in, and the draught takes their petals along.
   const o=pen(facing(p.door-3,-p.x(p.door)));for(let i=0;i<17;i++){const a=PI*i/16,r=8.3+1.6*dice(i),w=1.5+1.1*dice(i,2);o.put('bud',r*cos(a),.6+.92*r*sin(a),1.5*dice(i,3),w,w*.75,w,pinks[i&3],surface.petals,i)}
   for(const k of [0,1,2,3])plant(petal,Array.from({length:16},(_,i)=>facing(p.door+3-2.5*dice(i,k),-p.x(p.door)+9*(dice(i,k+4)-.5),.8+4.6*dice(i,k+8),1+dice(i,k+12))),{k,key:'draught',small:true,reach:40,code:'float u=fract(.13*t+7.*fract(instanceMatrix[3].y*3.7));transformed.xy=rot(5.*t)*transformed.xy;transformed*=smoothstep(0.,.08,u)*smoothstep(1.,.8,u);transformed+=vec3(3.4*sin(t*.8+9.*u)*u,2.6*sin(t*.63+6.*u)*u+2.*u,-34.*u);'})
  },true],
  ['way in',p.sill,p.start+3,()=>{
   den.light([[p.start+4,0,5,0xffe8c8,46,1.1],...Array.from({length:6},(_,i)=>[p.sill+4+9*i,i&1?6:-6,2.4,0xffb0dc,14,.8])]);den.way(p.sill,p.start+2,{tint:0x7a6e80,glow:0xffb8e0,base:.6,ring:den.passage(undefined,6.4,14,.5),road:{col:0x8a7e80}});
   for(let i=0;i<18;i++)den.vine(p.sill+2+(p.start-p.sill)*i/18,(dice(i)-.5)*10,6.2,.8+1.8*dice(i,2),i)
  }]],
 make:p=>{
  const {start,end}=p,mid=(start+end)/2,shape=den.cavern({w:(s,d)=>(d<0?31:37)+8*den.noise(s/33,d+3)-15*(1-opened(p,s,30)),h:s=>31+6*den.noise(s/29,8)-14*(1-opened(p,s,36)),low:POND,n:46,rough:4});
  const hole=(s,l)=>abs(s-mid)<HOLE[0]?abs(l)/(HOLE[1]*sqrt(1-((s-mid)/HOLE[0])**2)+.01):9,tube=den.passage(undefined,6.4,46),top=(s,l)=>shape(s,0).reduce((h,q)=>abs(q[0]-l)<2.5?max(h,q[1]):h,0);
  const tone=(i,k,{x,y,z})=>{const green=den.noise(x/9+y/12,z/9-y/7);return new T.Color(green>.5||i<7||i>39?mossy[floor(9*green+3*dice(i,k))%3]:crags[floor(11*green+dice(k,i))&3]).multiplyScalar(.84+.3*dice(i,k))};
  // The ground: a lawn on the left up to the cliff, on the right a bank down into the pond.
  const bank=s=>4.2+2.6*den.noise(s/13,4),land=(s,l)=>{const a=abs(l)-half(s)-.45;return a<=0?0:l<0?.1*min(a,4)+.13*max(0,a-7)*(.6+.8*den.noise(s/15,l/8)):a<bank(s)?.09*a:mix(.09*bank(s),-2.2,min(1,(a-bank(s))/3))};
  const trees=[[-86,-13,1.05],[-64,12.2,.95],[-47,-24,1.35],[36,-23,1.3],[52,-12.6,1],[74,12.4,1.05],[88,-15,1.15]];
  return [
   ...[0,1,2,3].map(k=>{const a=start+(end-start)*k/4,b=start+(end-start)*(k+1)/4;return ['hall '+k,a,b,()=>{
    den.light([[mid-34,0,22,0xfff0d0,62,.75],[mid,0,16,0xffecc8,60,.7],[mid+34,0,22,0xfff0d0,62,.75]]);const here=s=>s>=a&&s<b;
    den.skin(a,b,3.2,shape,(i,j,mid)=>{const s=a+3.2*(j-.5),l=34*cos(PI*(1-(i+.5)/46));return i>8&&i<38&&hole(s,l)<1?null:tone(i,j,mid)},surface.rock,.62);
    if(k===0)den.wall(start,tube,shape,tone,surface.rock,6,.6,3,-1);if(k===3)den.wall(end,tube,shape,tone,surface.rock,6,.6,3);
    // The edge of the hole hangs full of green.
    for(let i=0;i<72;i++){const u=2*PI*i/72,s=mid+HOLE[0]*1.03*cos(u),l=HOLE[1]*1.06*sin(u);if(!here(s))continue;const h=top(s,l)-.4,w=2+1.5*dice(i,1);pen(ahead(s,l,h)).put('bud',0,0,0,w*1.2,w*.8,w*1.2,[0x6f9c46,0x84ac50,0x5c8a40][i%3],i%4?surface.tuft:surface.maple,i);if(i%2)den.tooth(s,l,h+1.5,-(2.5+3*dice(i,3)),1.3+dice(i,4),crags[i&3],surface.rock,6,.7);if(i%3!==1)den.vine(s,l*.96,h,3+8*dice(i,5),i)}
    for(let s=a;s<b-.1;s+=3)for(const d of [-1,1]){const e=min(b,s+3),w=[0,1.2,2.8,4.6,6.4,8.6,11.5,15,20,27,34].map(x=>half(s)+.45+x);for(let i=0;i<(d<0?10:6);i++){const g=(q,l)=>at(q,d*l,land(q,d*l));quad(surface.grass,g(s,w[i]),g(s,w[i+1]),g(e,w[i+1]),g(e,w[i]),den.paint(at((s+e)/2,d*(w[i]+w[i+1])/2,1),new T.Color(mossy[(floor(s/3)+i)%3]).multiplyScalar(1.12),.75).clone())}}
    den.flood(a,b,()=>46,POND,den.mere(0x0c4a50,0xbfeee0));
    den.lane(a,b,{col:s=>dice(floor(s/3),3)<.5?0xe2d2e0:0xd2c0d0,edge:0xffc8e4});
    // Where the house, the table and the great tree stand.
    if(here(mid-2))home(pen(stand(mid-2,-15.6,land(mid-2,-17)-.1)));
    if(here(mid-27))laid(pen(stand(mid-27,-11.4,land(mid-27,-11.4),0,1.15)));
    if(here(mid+4)){wild.lump(pen(ahead(mid+4,20,POND-.4)),0,0,0,9.5,2.5,3,0x6f9c4e,surface.grass,.1,8,1);mist.blossom(pen(stand(mid+4,19,1.6,.7,2.35)),2)}
    trees.forEach(([o,l,q],i)=>{if(here(mid+o))mist.blossom(pen(stand(mid+o,l,land(mid+o,l)-.2,i*1.7,q)),i)});
    if(here(mid-34)){const s=mid-34,q=pen(ahead(s,17,POND+.05,1.1).multiply(new T.Matrix4().makeRotationY(.5)));wild.dory(q,1)}
    // Washing on the line: a cloth for each of them.
    if(here(mid+27)){for(const o of [-7,7])pen(ahead(mid+27+o,-11,0)).put('post',0,1.7,0,.1,4.2,.1,0x7a5236,surface.wood);const q=pen(ahead(mid+27,-11,3.6));rod(q,[-7,0,0],[7,0,0],.05,0xf4ece0)}
    // Falls out of the cliff on the far side of the pond, and one behind the house.
    for(const [o,y,w] of [[-14,21,10],[58,15,6]])if(here(mid+o)){
     const s=mid+o,l=min(...[-1,0,1].map(e=>{const j=Math.round((s-a)/3.2)+e;return shape(a+3.2*j,j).filter(q=>q[0]>8).reduce((a,q)=>abs(q[1]-y)<abs(a[1]-y)?q:a)[0]}))-.2;mist.cascades(stand(s,l,0),[[w,y,POND,0]]);
     // Boulders hold the lip, and a ledge over it hangs full of green.
     const q=pen(stand(s,l,0));for(let i=0;i<11;i++){const u=i/5-1,x=(i>9?0:u)*w*.62;wild.lump(q,x,y-1.9-.5*dice(i,3),1.6+dice(i,2),2.1+.8*dice(i,4),1.7+.6*dice(i,5),i,crags[i&3],surface.rock,.24,3.4)}
     for(const d of [-1,1])for(let i=0;i<3;i++)wild.lump(q,d*(w*.62+.6+.7*i),y+.3+.9*i,2+i,1.9+.5*dice(i,o&7),1.6,i+3,crags[(i+2)&3],surface.rock,.24,3.6);
     for(let i=0;i<7;i++)q.put('bud',(i/3-1)*w*.7,y+3.4-.9*abs(i/3-1),3.4,2+dice(i),1.3,2.2,mossy[i%3],surface.tuft,i)
    }
    // Light falls in.
    for(const [s,l,r,o,q] of [[-44,8,5,16,-10],[-20,-9,6,14,-4],[2,10,7,10,2],[24,-6,5,16,-6],[44,4,5,12,4]])if(here(mid+s))den.beam(at(mid+s,l,40),at(mid+s+o,l+q-6,POND),r*.7,r*1.5,0xffe2a8,.22);
    if(here(mid+27))for(const j of [0,1,2,3,4,5])plant(aloft.cloth,[ahead(mid+27-5.4+2.1*j,-11,3.6,1.55)],{k:j,key:'cloths',code:'transformed.z+=position.y*(.25+.4*sin(t*3.1+position.y*2.));transformed.x+=position.y*.12*sin(t*2.3);'})
   }]}),
   // Flowers, ferns, lilies, and fish under them: for the whole garden at once, n in each quarter of it.
   ['beds',start,end,()=>{
    const long=(end-start)/4,all=(n,fn)=>[0,1,2,3].flatMap(k=>Array.from({length:n},(_,i)=>fn(i,k,q=>start+long*(k+dice(i,q)))));
    for(const j of [0,1,2]){
     const free=q=>q.filter(([s,l])=>l>0||abs(s-mid+2)>10||l>-11).map(([s,l,i])=>stand(s,l,land(s,l)-.05,6*dice(i,j),.8+.6*dice(i,j+68)));
     plant(aloft.bloom,free(all(46,(i,k,to)=>{const s=to(j+k*7),d=dice(i,j+60)<.62?-1:1;return [s,d*(half(s)+1+(d<0?15:3.4)*dice(i,j+64)**1.3),i]})),{k:j,detail:true});
     plant(mist.fern,free(all(12,(i,k,to)=>{const s=to(j+k*5+90);return [s,-(half(s)+9+13*dice(i,j+94)),i]})),{k:j,detail:true});
     plant(mist.lily,all(7,(i,k,to)=>stand(to(j+k*3+30),14+17*dice(i,j+34),POND+.02,6*dice(i,j),1+.7*dice(i,j+38))),{k:j,detail:true});
     plant(koi,all(4,(i,k,to)=>stand(to(j+k*9+40),17+9*dice(i,j+44),POND-.12,6*dice(i,j),1.1)),{k:j,key:'koi',small:true,reach:8,code:'transformed.z+=.16*sin(5.*t-transformed.x*2.4)*(1.-.4*transformed.x);transformed.xz=rot(1.5708)*transformed.xz;transformed=orbit(transformed,4.,.32*t,0.);'})
    }
    // Petals lie on the road, most of them along its edges.
    for(const j of [0,1,2,3])plant(petal,all(190,(i,k,to)=>{const s=to(j+k*3+70),l=(i&1?1:-1)*(half(s)+.3)*(1-dice(i,j+74)**2.2);return ahead(s,l,.03+.02*dice(i,j),.8+.7*dice(i,j+78)).multiply(new T.Matrix4().makeRotationY(6*dice(i,j+82)))}),{k:j,key:'lying',small:true});
    // Pinwheels along the road, all moving in the air that comes through.
    const row=[];for(let s=start+9;s<end-6;s+=9)for(const d of [-1,1])row.push([s,d*(half(s)+1.5),row.length]);
    plant(aloft.stick,row.map(([s,l])=>facing(s,l,land(s,l)+.75,.9)),{detail:true});for(const j of [0,1,2,3,4,5])plant(aloft.pinwheel,row.filter(q=>q[2]%6===j).map(([s,l])=>facing(s,l,land(s,l)+1.9,1.15)),{k:j,key:'spin',code:'transformed.xy=rot(2.2*t)*transformed.xy;'})
   }],
   ['way out',end-2,p.to,()=>{
    den.light([[end-2,0,5,0xffe8c8,46,1.1],...Array.from({length:26},(_,i)=>[end+6+9*i,i&1?6:-6,2.4,0xffb0dc,14,.8])]);den.way(end-2,p.to,{tint:0x7a6e80,glow:0xffb8e0,base:.8,ring:den.passage(undefined,6.4,14,.5),dark:s=>.6*p.dark(s),road:{col:0x8a7e80}});
    for(let i=0;i<34;i++)den.vine(end+3+(p.to-end-24)*i/34,(dice(i,4)-.5)*10,6.2,.8+1.8*dice(i,2),i+30)
   }]]
 }};
worlds.sky.secrets=[stars,wishes,garden]
})();
