'use strict';
// What Red Canyon is built from, and the stepped cliffs of both Red Canyon and
// Mist Valley. Models draw with the pen of props-azure.js.
const canyon=(()=>{
const {dice,pick}=azure,gold=0xe8b84c;
// The heights at which one layer of rock ends and the next begins, the same all
// through the canyon, and the colour of each layer.
const levels=[-16,-11,-7,-2,3,9,13,21,25,34,38,47,52,61,66,75,80,89,94,103,110,119,126,136,145,158,170,185,200,220];
const red=[0xa8644a,0xb37254,0xbf8866,0xab6a50,0xb87c5c,0xa3604a,0xb27052,0xc49474,0xa86650,0xb97a5a];
// Two or three layers stand up together in one tall cliff, each a little back from the one
// below; only the last of them ends in a wide ledge.
const sheer=levels.map((y,k)=>.72*levels[k-k%3]+.28*y);
const layer=y=>{let i=0;while(i<levels.length-2&&levels[i+1]<=y)i++;return i};
const hue=(y,list=red)=>list[layer(y)%list.length];
// Cliffs in steps: where the land is steep, the layers stand up and end in ledges. The foot
// of each spreads and its middle bulges, more or less from place to place. It follows the lines of equal height through a grid over the
// land beside the road from a to b, up to `reach` metres away, so bends don't
// matter. land(x,z) is the height there; rocks are [x, z, radius, height] of what
// stands loose on it.
function cliffs(a,b,{reach,land,rocks=[],sides=[-1,1],walls=red,ledge,cell=9,thick=2}){
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
 for(let s=a;s<=b;s+=20){const c=centers[s];x0=min(x0,c.x);x1=max(x1,c.x);z0=min(z0,c.z);z1=max(z1,c.z)}
 const [i0,i1,j0,j1]=[x0-reach,x1+reach,z0-reach,z1+reach].map(v=>floor(v/cell)),seen=new Map();
 const spot=(i,j)=>{
  const k=i*1e4+j;let v=seen.get(k);if(v)return v;
  const x=i*cell+3*dice(i,j)-1.5,z=j*cell+3*dice(j,i+7)-1.5,p=terrain.nearest(x,z);v={...p,x,z,far:p.d>reach+20};seen.set(k,v);
  if(v.far)return v;
  v.y=land(x,z);v.loose=0;
  for(const [rx,rz,r,h] of rocks){
   const d=Math.hypot(x-rx,z-rz)*(1+.22*sin(3*Math.atan2(z-rz,x-rx)+rx)+.12*sin(7*Math.atan2(z-rz,x-rx)+rz)),up=d<r?h:max(0,h*(d<r+cell?mix(1,.34,(d-r)/cell):.34*(1-(d-r-cell)/(r*.9+8))));
   if(up>0)v.loose=max(v.loose,up)
  }
  return v
 };
 const high=(i,j)=>{
  const v=spot(i,j);if(v.top!==undefined)return v.top;
  if(v.far)return v.top=-99;
  const [e,w,n,s]=[spot(i+1,j),spot(i-1,j),spot(i,j+1),spot(i,j-1)],dy=(p,q)=>p.far||q.far?0:(p.y-q.y)/(2*cell),steep=terrain.smooth(.34,.75,Math.hypot(dy(e,w),dy(n,s)));
  const edge=9.5+out(clamp(v.s,0,total),v.side)+5,bulge=thick+2.5*sin(v.x*.05+2*sin(v.z*.031))+2.5*dice(i,j+3);
  return v.top=v.loose?v.y+v.loose+.4*bulge:mix(v.y-14,v.y+bulge,steep*terrain.smooth(edge,edge+6,v.d))
 };
 // How far a corner rises above where layer k begins. That is `sheer`, but never under the
 // ground, or the lower layers would stand on level land. As more than a thin pillar, it is there.
 const over=(i,j,k)=>{const y=high(i,j),v=spot(i,j);return y-(v.far?levels[k]:max(sheer[k],min(levels[k],v.y+4)))};
 const reaches=(i,j,k)=>{
  if(over(i,j,k)<0)return false;let n=0;
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)n+=over(i+a,j+b,k)>=0;
  return n>4
 };
 // Which way is down at a corner, for the bulges.
 const fall=(i,j)=>{
  const v=spot(i,j);if(v.dx!==undefined)return v;
  const h=(a,b)=>{const y=high(a,b);return y>-90?y:high(i,j)};v.dx=h(i-1,j)-h(i+1,j);v.dz=h(i,j-1)-h(i,j+1);return v
 };
 const swell=(c,k,t)=>{
  const wave=sin(c[0]*.21+k*2.1+1.3*sin(c[1]*.13))+sin(c[1]*.24-k*1.7+1.3*sin(c[0]*.11)),out=1.5*(1-t)**4+(.55+.45*wave)*(k%2?.9:.5)*sin(PI*min(1,t*1.15));
  return [c[0]+c[2]*out,c[1]+c[3]*out]
 };
 const tint=new T.Color();
 for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
  const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([i,j])=>spot(i,j));if(q.some(v=>v.far)||q[0].s<a||q[0].s>=b||!sides.includes(q[0].side))continue;
  const at=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],h=at.map(([i,j])=>high(i,j)),low=min(...h),top=max(...h),floorY=min(...q.map(v=>v.y));
  const all=k=>at.every(([i,j])=>reaches(i,j,k));let from=layer(max(low,-16));while(from&&!all(from))from--;
  for(let k=from;k<levels.length-1&&sheer[k]<=top;k++){
   const y=levels[k],y2=levels[k+1];if(y2<floorY-1)continue;
   // The part of this cell that is at least y high, and the line where it begins.
   const part=[],line=[],up=at.map(([i,j])=>reaches(i,j,k)),o=at.map(([i,j])=>over(i,j,k));
   for(let n=0;n<4;n++){
    const m=(n+1)%4,p=q[n],r=q[m],inside=up[n];if(inside)part.push([p.x,p.z]);
    if(inside!==up[m]){const t=o[n]>=0===o[m]>=0?.5:o[n]/(o[n]-o[m]),f=fall(...at[n]),g=fall(...at[m]),dx=mix(f.dx,g.dx,t),dz=mix(f.dz,g.dz,t),l=Math.hypot(dx,dz)||1,c=[mix(p.x,r.x,t),mix(p.z,r.z,t),dx/l,dz/l];part.push(c);line.push(c)}
   }
   if(part.length<3)continue;
   const glow=.93+.14*dice(i+k,j);
   if(!all(k+1)){tint.set(ledge?pick(ledge,i*3+k,j):hue(y+.1,walls)).multiplyScalar(ledge?glow:1.08*glow);const made=ledge?surface.grass:surface.sand;for(let n=1;n<part.length-1;n++)for(const [x,z] of [part[0],part[n],part[n+1]])emit(made,V(x,y2,z),tint)}
   tint.set(hue(y+.1,walls)).multiplyScalar(glow);
   if(!up[0])line.push(line.shift());          // each wall runs from where the part ends to where it begins again
   const rows=q[0].d<72?[0,.28,.8,1]:[0,1];
   for(let n=0;n+1<line.length;n+=2)for(let r=1;r<rows.length;r++){
    const [a,b,c,d]=[[n,r-1],[n+1,r-1],[n+1,r],[n,r]].map(([n,r])=>{const t=rows[r],[x,z]=rows.length>2&&t<1?swell(line[n],k,t):line[n];return V(x,mix(y-.4,y2,t),z)});
    quad(surface.sandstone,a,b,c,d,tint.getHex())
   }
  }
 }
}
// A natural arch over the road at s, in the layers of the canyon: slabs of rock,
// with a gap in those that the road runs through.
function arch(s){
 const base=centers[s].y,hole=50,wide=23,cuts=[...levels,...levels.slice(0,-1).map((y,i)=>(y+levels[i+1])/2)].sort((a,b)=>a-b).filter(y=>y>=base-14&&y<base+74);
 const gap=y=>y>=hole?0:wide*sqrt(max(0,1-(max(0,y)/hole)**2)),end=y=>y<62?46:46-(y-62)*.9;
 cuts.forEach((y0,i)=>{
  if(i===cuts.length-1)return;const y1=cuts[i+1],a=y0-base,b=y1-base,inner=gap(b)<2?gap(a)*.6:gap(b),outer=end(a),col=hue(y0+.1);
  for(const d of [-1,1]){
   const n=inner>1?6:7,from=inner,deep=x=>9+8*(x/62)+6*sin(PI*clamp((a+8)/95))+3.2*dice(floor(x*3),i)+(i%2?1.4:0);
   const xs=Array.from({length:n+1},(_,k)=>from+(outer-from)*(k/n)**1.15+(k&&k<n?2*dice(k,i)-1:0));
   const p=(x,z,y)=>at(s+z,d*x,y);
   for(let k=0;k<n;k++){
    const [x,u]=[xs[k],xs[k+1]],[z,w]=[deep(x),deep(u)];
    for(const f of [-1,1])quad(surface.sandstone,p(x,f*z,a-.1),p(u,f*w,a-.1),p(u,f*w,b),p(x,f*z,b),col);
    quad(surface.sand,p(x,-z,b),p(u,-w,b),p(u,w,b),p(x,z,b),col);quad(surface.sandstone,p(x,-z,a),p(u,-w,a),p(u,w,a),p(x,z,a),col)
   }
   if(inner>1){const z=deep(xs[0]);quad(surface.sandstone,p(xs[0],-z,a-.1),p(xs[0],z,a-.1),p(xs[0],z,b),p(xs[0],-z,b),col)}
   const w=deep(outer);quad(surface.sandstone,p(outer,-w,a-.1),p(outer,w,a-.1),p(outer,w,b),p(outer,-w,b),col)
  }
 })
}
// A railway bridge of steel towers. x runs along it from x0 to x1, its rails at
// y=0; foot(x) is the ground.
function trestle(p,x0,x1,foot,skip){
 const steel=0x8c3b2a,dark=0x6e2f24,n=Math.round((x1-x0)/14),wide=(x1-x0)/n;
 const bar=(a,b,w,col=steel)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d),u=Math.hypot(d[0],d[1])>1e-6?[-d[1]*w/l,d[0]*w/l,0]:[w,0,0];for(const v of [u,[0,0,w]])p.face([a[0]-v[0],a[1]-v[1],a[2]-v[2]],[a[0]+v[0],a[1]+v[1],a[2]+v[2]],[b[0]+v[0],b[1]+v[1],b[2]+v[2]],[b[0]-v[0],b[1]-v[1],b[2]-v[2]],col,surface.plain)};
 p.box((x0+x1)/2,-.7,0,x1-x0,.5,5,0x7a5a40,surface.wood);for(const z of [-.8,.8])p.box((x0+x1)/2,-.3,z,x1-x0,.25,.16,0xb8b0a8);
 for(const z of [-2.2,2.2]){p.box((x0+x1)/2,-1.2,z,x1-x0,.6,.5,steel);p.box((x0+x1)/2,-5,z,x1-x0,.5,.5,steel);p.box((x0+x1)/2,.7,z*1.12,x1-x0,.1,.1,dark)}
 for(let i=0;i<=n;i++){
  const x=x0+i*wide;for(const z of [-2.2,2.2]){p.box(x,-3.1,z,.4,3.6,.4,steel);if(i<n)bar([x,-5,z],[x+wide,-1.2,z],.18)}
  if(i%2||skip(x))continue;
  // A tower: four legs that spread to the ground, crossed by braces.
  const low=min(...[-5,5].flatMap(a=>[-9,9].map(b=>foot(x+a,b))));if(low>-8)continue;
  const at=(y,a,b)=>{const t=(-5-y)/30;return [x+a*(1.6+1.2*t),y,b*(2.2+3.6*t)]},rows=max(1,Math.round((-5-low)/9));
  for(const a of [-1,1])for(const b of [-1,1])bar(at(-5,a,b),at(low-2,a,b),.34);
  for(let r=0;r<rows;r++){
   const y=-5+(low+5)*r/rows,y2=-5+(low+5)*(r+1)/rows;
   for(const e of [-1,1]){bar(at(y,e,-1),at(y2,e,1),.15,dark);bar(at(y,e,1),at(y2,e,-1),.15,dark);bar(at(y2,e,-1),at(y2,e,1),.18);bar(at(y,-1,e),at(y2,1,e),.15,dark);bar(at(y2,-1,e),at(y2,1,e),.18)}
  }
 }
}
// The train: a steam engine that heads for +x (k=0), its tender (1) and carriages.
function wagon(p,k){
 const wheels=(...xs)=>xs.forEach(([x,r])=>{for(const z of [-.95,.95])p.put('drum',x,r-.15,z,r,.2,r,0x2a2624,surface.plain,0,PI/2)});
 if(!k){
  p.put('drum',1.6,2.35,0,1.25,8.6,1.25,0x2c3b34,surface.plain,0,0,PI/2);for(const x of [-1.6,1,3.6])p.put('drum',x,2.35,0,1.3,.2,1.3,gold,surface.plain,0,0,PI/2);
  p.put('drum',6.05,2.35,0,1.05,.3,1.05,0x1f2724,surface.plain,0,0,PI/2);p.put('drum',6.3,3.1,0,.42,.4,.42,0xffe9b0,lit,0,0,PI/2);
  p.put('post',4.7,4.2,0,.38,1.9,.38,0x1f2724);p.put('cone',4.7,5.3,0,.85,1.1,.85,0x1f2724,surface.plain,0,PI);p.put('ball',2.3,3.75,0,.6,.75,.6,gold);p.put('ball',.2,3.75,0,.55,.6,.55,0xa83a2c);
  p.box(-4.4,2.9,0,3.4,3.4,2.7,0xa83a2c);p.box(-4.5,4.75,0,4.4,.3,3.2,0x1f2724);for(const z of [-1.37,1.37])p.box(-4.2,3.5,z,1.7,1.2,.06,0xffd98a,lit);
  p.box(0,.95,0,12,.5,2.3,0xa83a2c);p.face([6,1.3,-1.4],[6,1.3,1.4],[7.6,.1,0],[7.6,.1,0],0xa83a2c,surface.plain);wheels([-4.6,.8],[-2.4,1],[0,1],[2.4,1],[4.8,.6])
 }else if(k===1){
  p.box(0,2.1,0,8,2.3,2.6,0xa83a2c);p.box(0,2.2,0,8.1,.35,2.7,gold);p.put('bud',0,3.2,0,3.4,.8,1.1,0x241f1d);wheels([-2.8,.6],[-1.2,.6],[1.2,.6],[2.8,.6])
 }else{
  const col=[0xf0e4cc,0x2f6f78][k%2],roof=[0xa83a2c,0xe8dcc2][k%2];
  p.box(0,2.5,0,15.4,2.9,2.8,col);p.box(0,1.35,0,15.5,.6,2.9,roof);p.box(0,4.1,0,15.9,.35,3.1,roof);p.box(0,4.4,0,14.6,.4,1.7,roof);
  for(const z of [-1.42,1.42])for(let i=0;i<8;i++)p.box(-6.3+1.8*i,2.95,z,1.15,1.15,.06,0xffdf9c,lit);
  wheels([-5.8,.6],[-4.2,.6],[4.2,.6],[5.8,.6])
 }
}
// Puffs of steam, one a place.
const puff=p=>{for(let i=0;i<7;i++){const a=i*2.4,r=i?.85:0;p.put('ball',r*cos(a),.5*dice(i,3)-.15,r*sin(a),1.05-.07*i,.95-.06*i,1.05-.07*i,[0xf6efe6,0xe9ddd0][i%2],surface.puff)}};
// Desert plants and rocks.
function cactus(p,k){
 const g=[0x5d7f4a,0x4f7446,0x6d8a50][k%3],h=5+2.5*dice(k,1);
 p.put('post',0,h/2-.4,0,.42,h+.8,.42,g,surface.leaf);p.put('ball',0,h,0,.42,.45,.42,g,surface.leaf);
 for(let i=0;i<2+k%2;i++){const a=2.3*i+k,x=cos(a),z=sin(a),y=h*(.38+.14*i),u=1.5+1.4*dice(k,i+2);p.put('post',.75*x,y,.75*z,.3,1.5,.3,g,surface.leaf,-a,0,PI/2);p.put('ball',1.4*x,y,1.4*z,.34,.34,.34,g,surface.leaf);p.put('post',1.4*x,y+u/2,1.4*z,.3,u,.3,g,surface.leaf);p.put('ball',1.4*x,y+u,1.4*z,.3,.34,.3,k%2?0xf2a0b8:g,surface.leaf)}
}
function agave(p,k){
 const g=[0x7fa08a,0x8f9f5c,0x6f8f7a][k%3];for(let i=0;i<9;i++){const a=i*2.4,r=1+.4*dice(k,i),c=cos(a),n=sin(a);p.face([-.14*n,0,.14*c],[.14*n,0,-.14*c],[r*c,.6+.5*dice(k,i+9),r*n],[r*c,.6+.5*dice(k,i+9),r*n],g,surface.leaf)}
 if(k%2){p.put('stem',0,2,0,.07,4,.07,0x9c8450);for(let i=0;i<4;i++)p.put('bud',.35*cos(i*2),2.9+.4*i,.35*sin(i*2),.35,.16,.35,0xf2c23a,surface.leaf)}
}
function bush(p,k){for(let i=0;i<3;i++)p.put('bud',.8*cos(i*2.2+k),.4,.8*sin(i*2.2+k),.8,.6+.3*dice(k,i),.8,[0xa8954e,0xc0a95c,0x8f8a4c][(i+k)%3],surface.tuft)}
function boulder(p,k){for(let i=0;i<2+k%2;i++)p.put('bud',1.6*i*cos(k*2+i),.5-.2*i,1.6*i*sin(k*2+i),1.8-.5*i,1.3-.3*i,1.6-.4*i,red[(k*3+i)%red.length],surface.sandstone,k+i)}
// A pillar of soft rock under a hard cap.
function hoodoo(p,k){
 const n=8,rings=[[-2,3.4],[1,2.7],[2.4,2.5],[4.2,1.9],[5.6,2.1],[7.4,1.5],[8.8,1.15],[9.3,2.5],[10.8,2.7],[11.8,1.6]],lean=dice(k,3)-.5;
 const at=(i,j)=>{const [y,r]=rings[i],a=2*PI*j/n,w=r*(.84+.32*dice(k*3+(i>>1),j%n));return [w*cos(a)+lean*y*.12,y,w*sin(a)]};
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++)p.face(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j),[0xb4552f,0xc0603a,0xcf7a4c,0xc0603a,0xd58a5a,0xcf7a4c,0x9c4229,0x9c4229,0xa9482c][i],surface.sandstone);
 const [,r]=rings.at(-1);p.put('bud',lean*1.4,11.8,0,r,.7,r,0xb24d2e,surface.sandstone)
}
// A telegraph pole; its wires run to the next one, `to` metres on along x.
function pole(p){p.put('post',0,3.6,0,.16,8,.16,0x6f5238,surface.wood);for(const y of [6.9,6])p.box(0,y,0,.16,.16,2.2,0x6f5238,surface.wood),[-.9,.9].forEach(z=>p.put('dot',0,y+.2,z,.1,.16,.1,0xbfe0dc))}
// A wind pump for a well with a tank beside it, and its wheel round the origin.
const pumpTop=11;
function windpump(p){
 for(const x of [-1,1])for(const z of [-1,1]){p.face([x*1.9,-.5,z*1.9],[x*1.72,-.5,z*1.9],[x*.2,pumpTop,z*.3],[x*.32,pumpTop,z*.3],0x8a8078,surface.plain);p.face([x*1.9,-.5,z*1.9],[x*1.9,-.5,z*1.72],[x*.3,pumpTop,z*.2],[x*.3,pumpTop,z*.32],0x8a8078,surface.plain)}
 for(const y of [2.5,5.5,8.3]){const w=3.7*(1-y/12.5);for(const d of [-1,1]){p.box(0,y,d*w/2,w,.12,.12,0x8a8078);p.box(d*w/2,y,0,.12,.12,w,0x8a8078)}}
 p.box(0,pumpTop,.9,.16,.16,3,0x6e6660);p.face([0,pumpTop-.7,2.2],[0,pumpTop-.9,4],[0,pumpTop+.9,4],[0,pumpTop+.7,2.2],0xa83a2c,surface.plain);
 p.put('drum',5,1.1,1,2.2,2.6,2.2,0x9a6a48,surface.wood);p.put('drum',5,2.42,1,1.95,.1,1.95,0x5aa8b0)
}
function vanes(p){for(let i=0;i<14;i++){const a=2*PI*i/14,b=a+.3,f=(r,a,z)=>[r*cos(a),r*sin(a),z];p.face(f(.5,a,0),f(.5,b,.15),f(2.4,b,.3),f(2.4,a,0),i%7?0xe8e0d4:0xa83a2c,surface.plain)}}
// An eagle, wings spread along x, nose toward -z.
function eagle(p){p.put('bud',0,0,0,.28,.24,.9,0x4a3022);p.put('dot',0,.08,-.95,.17,.17,.3,0xf4ead8);for(const x of [-1,1]){p.face([0,.05,-.4],[x*2.3,.45,-.5],[x*2.6,.5,.15],[0,.05,.45],0x3c281e,surface.plain);p.face([0,0,.7],[x*.45,0,1.4],[0,0,1.5],[0,0,1.5],0xf4ead8,surface.plain)}}
// A wagon of settlers left in the sand.
function cart(p){
 p.box(0,1.1,0,5,.9,2.2,0x8a6242,surface.wood);for(const x of [-1.7,1.7])for(const z of [-1.3,1.3]){for(let i=0;i<4;i++)p.box(x,.75,z,1.9,.12,.1,0x6a4830,surface.wood,0,0,i*PI/4);p.put('tube',x,.75,z,1,.14,1,0x6a4830,surface.wood,0,PI/2)}
 for(let i=0;i<4;i++)for(let j=0;j<6;j++){const f=(i,j)=>{const a=PI*j/6;return [-2.6+1.3*i,1.5+1.9*sin(a),1.2*cos(a)]};p.face(f(i,j),f(i+1,j),f(i+1,j+1),f(i,j+1),(i+j)%5?0xf0e6d2:0xe2d4ba,surface.plain)}
}
// The bones of a giant of old times that the wind laid bare: ribs that bend over the
// road, w metres to each side and h high. x runs across the road, z along it.
const bone=[0xf0e2c4,0xe4d2ae,0xf7ecd4];
function ribs(p,w,h,n=8,gap=8){
 for(let i=0;i<n;i++)for(const d of [-1,1]){
  const k=1-.055*abs(i-2.5),m=9,at=j=>{const t=j/m,a=PI*(.47*t)-.1;return [d*w*(.16+.86*cos(a)),h*k*(sin(a)*1.06)-.6,i*gap+3.2*t*t]},r=j=>(1.05-.85*(j/m)**1.5)*(1-.04*i);
  if(i===5&&d<0)continue;                  // one that broke
  for(let j=0;j<m;j++)for(let q=0;q<4;q++){
   const c=(j,q)=>{const [x,y,z]=at(j),a=q*PI/2+.785,e=r(j),b=at(j+(j<m?1:0)),o=at(j-(j?1:0)),l=Math.hypot(b[0]-o[0],b[1]-o[1]),nx=(b[1]-o[1])/l,ny=-(b[0]-o[0])/l;return [x+nx*e*cos(a),y+ny*e*cos(a),z+e*.8*sin(a)]};
   p.face(c(j,q),c(j,q+1),c(j+1,q+1),c(j+1,q),bone[(i+j+q)%3],surface.plaster)
  }
 }
}
// Its skull, half in the sand, looking at -z.
function skull(p){
 const b=surface.plaster;p.put('bud',0,2.6,3,4.4,3.6,4.6,bone[0],b,.3);p.put('bud',0,1.7,-2.6,2.9,2.3,4.8,bone[2],b,.8);p.put('bud',0,.9,-6.2,2.1,1.6,2.4,bone[0],b,.2);
 for(const d of [-1,1]){p.put('ball',d*2.7,3.3,.2,1.15,1.05,1.1,0x3a2a22);p.put('dot',d*.9,2.1,-7.4,.5,.6,.7,0x3a2a22);let a=[d*3.2,4.4,3.4];for(let i=0;i<6;i++){const n=[a[0]+d*(2.1-.35*i),a[1]+.35+.45*i,a[2]-.2-.5*i],w=1.15-.18*i,v=max(.05,w-.18);for(const [q,r] of [[[0,1,0],[0,0,1]],[[0,0,1],[0,-1,0]],[[0,-1,0],[0,0,-1]],[[0,0,-1],[0,1,0]]]){const f=(a,u,w)=>a.map((c,j)=>c+u[j]*w);p.face(f(a,q,w),f(a,r,w),f(n,r,v),f(n,q,v),bone[1],b)}a=n}for(let i=0;i<5;i++)p.put('dot',d*(1.6+.14*i),.5,-7+1.5*i,.28,.9,.28,0xfff6e2)}
}
// A house of the ghost town with a false front, k picks its shape; w wide.
function saloon(p,k,sign){
 const w=9+3*dice(k,1),h=5+2.6*floor(2*dice(k,2)),d=9,col=[0xa8764a,0x8f6644,0xb98a5c,0x7f7466][k%4],trim=[0x6a4830,0xd8c8a8,0x4f6a66][k%3],wood=surface.wood;
 p.box(0,h/2-1,d/2,w-.4,h,d,col,wood);p.box(0,h/2,0,w,h+2.6,.35,col,wood);p.box(0,h+1.4,0,w*.62,1.4,.36,col,wood);p.box(0,h+1.35,-.1,w+.5,.28,.7,trim,wood);p.box(0,h+2.2,-.1,w*.62+.4,.26,.6,trim,wood);
 for(let y=.9;y<h;y+=.9)p.box(0,y,-.2,w,.07,.06,trim,wood);
 p.box(0,-.1,-1.6,w,.6,3.2,0x8a6a4a,wood);p.box(0,3.1,-1.7,w+.4,.2,3.6,trim,wood,0,-.1);for(const x of [-w/2+.3,-w/6,w/6,w/2-.3])p.box(x,1.6,-3.1,.2,3.2,.2,trim,wood);
 p.box(0,1.3,-.22,1.5,2.3,.1,0x33261e,wood);for(const x of [-w*.31,w*.31]){p.box(x,1.6,-.22,1.5,1.5,.1,0x2c2a2c);p.box(x,1.6,-.26,1.7,.12,.12,trim);p.box(x+(k%2?.95:-.95),1.6,-.3,.5,1.6,.1,trim,wood,0,0,k%2?.12:0);if(h>6)p.box(x,4.9,-.22,1.3,1.5,.1,0x2c2a2c),p.box(x,4.9,-.26,1.5,.12,.12,trim)}
 if(sign)p.box(0,h+1.4,-.35,w*.54,.9,.1,0xf0dfb8,wood),[...'x'.repeat(5)].forEach((_,i)=>p.box((i-2)*w*.09,h+1.4,-.42,.42,.5,.05,0x7a2f22));
 for(let i=0;i<k%3;i++)p.put('drum',w/2-.9-i*.95,.75,-2.2,.42,1.1,.42,0x7a5236,wood)
}
// Its water tower, and the tower over the shaft of the mine.
function tank(p){
 for(const x of [-1,1])for(const z of [-1,1])p.box(x*2,3.8,z*2,.35,9,.35,0x6f5238,surface.wood,0,z*-.05,x*.05);for(const y of [2.4,5.6])for(const d of [-1,1])p.box(0,y,d*2,4.2,.22,.22,0x6f5238,surface.wood),p.box(d*2,y,0,.22,.22,4.2,0x6f5238,surface.wood);
 p.box(0,8.2,0,5.6,.4,5.6,0x6a4830,surface.wood);p.put('drum',0,10.6,0,2.7,4.6,2.7,0x9a6a48,surface.wood);for(const y of [9.2,10.8,12.3])p.put('drum',0,y,0,2.78,.18,2.78,0x4a3a34);p.put('cone',0,13.7,0,3.1,1.8,3.1,0x7a4030,surface.roof)
}
function headframe(p){
 const wood=(x,y,z,w,h,d,a=0,b=0)=>p.box(x,y,z,w,h,d,0x7a5a40,surface.wood,0,a,b);for(const x of [-1,1]){wood(x*3.2,8,-2.2,.6,19,.6,0,x*.09);wood(x*3.2,8,2.2,.6,19,.6,0,x*.09);wood(x*2.6,7.5,8,.6,21.5,.6,-.62,0)}
 for(const y of [3,7.5,12,16.2])for(const z of [-2.2,2.2]){wood(0,y,z,7-.2*y,.4,.4);if(y<16)wood(0,y+2.2,z,.3,6.6,.3,0,(y*2)%2?.85:-.85)}
 wood(0,17.4,0,6.4,.5,6);for(const x of [-.9,.9]){p.put('tube',x,19,0,1.9,.3,1.9,0x4a3a34,surface.plain,0,0,PI/2);for(let i=0;i<4;i++)p.box(x,19,0,.14,3.7,.16,0x4a3a34,surface.plain,0,i*PI/4)}
 p.box(9,2.2,3,9,6,8,0x9a7650,surface.wood);p.box(9,5.7,3,10,.4,9,0x8c4a34,surface.roof,0,0,.12);p.box(4.6,1.4,-1.05,2.6,3,.2,0x33261e)
}
// A ball of dry twigs that rolls with the wind.
function tumbleweed(p,k){for(let i=0;i<9;i++){const a=i*.7+k,b=i*1.3,f=(t,w)=>[.85*cos(t)*cos(a)-w*sin(a),.85*sin(t)*cos(w),.85*cos(t)*sin(a)*cos(b)+.85*sin(t)*sin(b)*.4+w*cos(a)];for(let j=0;j<5;j++)p.face(f(j*1.26,-.04),f(j*1.26,.04),f(j*1.26+1.26,.04),f(j*1.26+1.26,-.04),[0xa8854e,0x8f6f42,0xbf9c62][i%3],surface.plain)}}
return {ribs,skull,saloon,tank,headframe,tumbleweed,cliffs,hue,arch,trestle,wagon,puff,cactus,agave,bush,boulder,hoodoo,pole,windpump,pumpTop,vanes,eagle,cart}
})();
