'use strict';
// What grows and stands along the open road of Sunset Pass: trees, rocks and the
// things of its shores. Models draw with the pen of props-azure.js.
const wild=(()=>{
const {dice,pick}=azure;
// A lump of leaves or stone: a ball with dents, r wide and h high, lighter on top.
// With a rough one of twenty facets for what stands further off.
let balls;
function lump(p,x,y,z,r,h,k,col,made=surface.leaf,rough=.34,d=r,fine=1){
 const ball=(balls??=[0,1].map(n=>new T.IcosahedronGeometry(1,n)))[fine],a=ball.attributes.position,c=new T.Color(col),tint=new T.Color(),v=[V(),V(),V()];
 bulk=bulkOf(ball,r,h,d);
 for(let i=0;i<a.count;i+=3){
  let up=0;
  for(const j of [0,1,2]){const q=v[j].fromBufferAttribute(a,i+j),f=1-rough*dice(Math.round(q.x*40)+k*3.7,Math.round(q.y*40)*1.3+Math.round(q.z*40)*2.1);up+=q.y/3;q.set(x+r*q.x*f,y+h*q.y*f,z+d*q.z*f).applyMatrix4(p.m)}
  tint.copy(c).multiplyScalar(.86+.3*up+.16*(dice(i,k)-.5));for(const q of v)emit(made,q,tint)
 }
 bulk=1/0
}
// One triangle.
function tri(p,a,b,c,col,made){const t=new T.Color(col);for(const v of [a,b,c])emit(made,p.q(...v),t)}
// A trunk along points [x, y, z, radius].
function limb(p,line,col=0x5a4030,n=6){
 for(let i=0;i<line.length-1;i++){const [a,b]=[line[i],line[i+1]],f=([x,y,z,r],j)=>[x+r*cos(2*PI*j/n),y,z+r*sin(2*PI*j/n)];for(let j=0;j<n;j++)p.face(f(a,j),f(a,j+1),f(b,j+1),f(b,j),col,surface.wood)}
}
// A broad tree of the autumn woods, some 9 m high. Its leaves are pale: the colour
// comes with each tree (grove() in world-sunset.js). k picks its shape.
const pale=[0xffffff,0xe6dccc,0xfff2d8,0xd8ccc0];
function maple(p,k){
 const lean=1.2*(dice(k,1)-.5),n=9,fork=[.4*lean,2.7,0,.3];
 limb(p,[[0,-1.2,0,.55],[.1*lean,.6,0,.36],fork]);
 for(let i=0;i<4;i++){const a=i*1.6+k,r=1.5+.8*dice(k,i+2),y=4.6+1.1*dice(k,i+6);limb(p,[fork,[lean*.6+r*cos(a),y,r*sin(a),.1]],0x4e382c,4)}
 for(let i=0;i<n;i++){
  // A ring of clumps low down, a narrower one above it and a top.
  const low=i<5,a=i*(low?1.257:2.1)+k,o=low?2.2+.5*dice(k,i+10):i<8?1.2:0,y=low?4.5+.9*dice(k,i+20):i<8?6.4+.7*dice(k,i+20):8,r=(low?1.75:1.6)*(.85+.35*dice(k,i+30));
  lump(p,lean*.7+o*cos(a),y,o*sin(a),r,r*.78,k*11+i,new T.Color(pale[i%4]).multiplyScalar(low?.82:1.05).getHex(),surface.leaf,.34,r,low&&i%2?0:i>6?1:i%2)
 }
}
// The same from afar.
function crown(p,k){
 limb(p,[[0,-2,0,.42],[0,4,0,.2]],0x5a4030,4);
 for(let i=0;i<6;i++){const a=i*2.1+k,o=i<3?1.9:i<5?1.1:0,r=i<3?2+.4*dice(k,i):1.7;lump(p,o*cos(a),i<3?4.5+.6*dice(k,i+5):i<5?6.2:7.5,o*sin(a),r,r*.82,k*5+i,new T.Color(pale[(i+k)%4]).multiplyScalar(i<3?.85:1.05).getHex(),surface.leaf,.3,r,0)}
}
// A slim one with a pale trunk and small leaves.
function birch(p,k){
 const lean=.9*(dice(k,1)-.5);
 for(let i=0;i<5;i++){const y=i*1.5-.6;limb(p,[[lean*y*.12,y,0,.17-.025*i],[lean*(y+1.5)*.12,y+1.5,0,.145-.025*i]],i%2?0xe8e0d2:0xbcb0a4,5)}
 for(let i=0;i<15;i++){const t=i/14,a=i*2.4+k,y=2.7+5.2*t,o=1.25*sin(PI*min(1,.18+.8*t))*(.75+.4*dice(k,i)),r=.95-.35*t;lump(p,lean*y*.12+o*cos(a),y,o*sin(a),r*1.1,r*.85,k*7+i,pale[(i+k)%4],surface.leaf,.36,r,0)}
}
// A spruce in tiers of drooping branches, 12 m high; `white` lays snow on them.
function spruce(p,k,white){
 const tiers=8,n=9,greens=[0x2c4a38,0x35583f,0x27422f];
 limb(p,[[0,-1.5,0,.42],[0,3,0,.3]],0x4a342a,5);
 for(let i=0;i<tiers;i++){
  const t=i/tiers,y=1.7+9.1*t,r=2.9*(1-t)**.85+.25,h=2.5-1.1*t,turn=i*.9+k;
  const rim=j=>{const a=turn+PI*j/n,q=r*(j%2?.6:1)*(.86+.28*dice(k*9+i,j%(2*n)));return [q*cos(a),y-(j%2?.12:.5+.25*dice(k+i,j%(2*n)))*(1-.5*t),q*sin(a)]};
  bulk=r;
  for(let j=0;j<2*n;j++){
   const [a,b]=[rim(j),rim(j+1)],top=[0,y+h,0],c=new T.Color(greens[(i+j)%3]).multiplyScalar(.9+.25*t);
   tri(p,a,b,top,c,surface.leaf);
   if(!white)continue;
   // Snow lies on the upper side of every other branch, short of its tip.
   const up=([x,y0,z],f)=>[x*f,mix(y+h,y0,f)+.1,z*f],m=j%2?[.3,.98]:[.98,.3];
   if(dice(k+i,j>>1)<.9)p.face(up(a,.2),up(a,m[0]*.94),up(b,m[1]*.94),up(b,.2),j%3?0xf2f5fb:0xe2e8f4,surface.snow)
  }
 }
 bulk=1/0
}
// A low shrub, and a tuft of dry grass.
function shrub(p,k){for(let i=0;i<6;i++){const a=i*1.3+k,o=i?.85:0,r=.55+.3*dice(k,i);lump(p,o*cos(a),(i?.25:.6)+.2*dice(k,i+3),o*sin(a),r,r*.8,k*5+i,pale[(i+k)%4],surface.leaf,.34,r,0)}}
function tuft(p,k){
 for(let i=0;i<14;i++){const a=i*2.4+k,h=.3+.3*dice(k,i),o=.3*sqrt(i/3),x=o*cos(a),z=o*sin(a),w=.03,b=.45*h;tri(p,[x-w*sin(a),0,z+w*cos(a)],[x+w*sin(a),0,z-w*cos(a)],[x+b*cos(a),h,z+b*sin(a)],[0xc8a45a,0xdabb70,0xa88a48][i%3],surface.plain)}
}
// Loose rock: one large and some small ones round it.
function boulder(p,k){
 lump(p,0,.35,0,1.5,1.15,k,0xffffff,surface.rock,.42,1.25);lump(p,1.5,.1,.5*dice(k)-.2,.7,.55,k+9,0xeee6da,surface.rock,.45,.7,0);lump(p,-1.2,.1,.7,.55,.45,k+17,0xe6ddd0,surface.rock,.45,.5,0)
}
// An island of rock in the sea with a pine or two that the wind has bent; the
// waterline is y=0.
function islet(p,k){
 const h=5+7*dice(k,1),w=4+3.5*dice(k,2),cols=[0x8a6a58,0x9c7a62,0x745646];
 lump(p,0,-1,0,w*1.25,h*.55,k,cols[0],surface.rock,.36,w);lump(p,.12*w,h*.36,0,w*.92,h*.55,k+1,cols[1],surface.rock,.4,w*.8);lump(p,-.2*w,h*.62,.1*w,w*.62,h*.4,k+2,cols[k%3],surface.rock,.42);
 lump(p,-w*1.2,-.7,.5*w,w*.5,1.9,k+3,cols[2],surface.rock,.4);lump(p,w*1.4,-.8,-.4*w,w*.4,1.6,k+4,cols[2],surface.rock,.4);
 for(const [x,l,s] of [[-.2*w,1.4,1],[.35*w,.8,.72]].slice(0,1+(k%3>0))){
  const y=h*(x<0?.9:.72),t=x+l*3.2*s;
  limb(p,[[x,y-.8,0,.34*s],[x+l*s,y+1.8*s,0,.24*s],[x+l*2.4*s,y+3.6*s,0,.17*s],[t,y+5.4*s,0,.08*s]],0x5a3c2c,5);
  for(const [dx,dy,r] of [[0,5.6,2],[-1.9,4.6,1.5],[1.6,4.5,1.4],[-3.4,3.2,1.1]])lump(p,t+dx*s,y+dy*s,.7*dice(k,dx)-.3,r*s,.62*r*s,k*3+dy*9,dy>5?0x4a6b48:0x3b5a40)
 }
 for(let i=0;i<3;i++)lump(p,-.2*w+(i-1)*1.2,h*.97-.2*i,.8*(i-1),1.2,.5,k+i+30,[0xb0683c,0x8a7a3c,0xc27a40][i],surface.leaf)
}
// A small fishing boat under a lantern, its waterline at y=0 and its bow toward -z.
function dory(p,k){
 azure.skiff(p,k);p.put('post',0,2.9,-1.6,.04,2.6,.04,0x5a4030);p.put('ball',0,3.9,-1.6,.3,.36,.3,0xffb860,lit)
}
// A yacht in a race: full sails, one of them in colour. Waterline y=0, bow toward -z.
const cloths=[0xf2703f,0x2f9aa8,0xf2b84c,0xd8406a,0x5a62b8];
function racer(p,k){
 const hull=[[-5,.05,1.3],[-2.5,1,1.1],[1,1.35,1],[4.2,1.1,1]];
 for(let i=0;i<3;i++){const [z,w,h]=hull[i],[z2,w2,h2]=hull[i+1];for(const s of [-1,1])p.face([s*w*.5,-.5,z],[s*w2*.5,-.5,z2],[s*w2,h2,z2],[s*w,h,z],i%2?0xfaf6ee:0xf2ece0,surface.plain);p.face([-w,h,z],[w,h,z],[w2,h2,z2],[-w2,h2,z2],0xc9a070,surface.wood)}
 p.face([-1.1,1,4.2],[1.1,1,4.2],[.5,-.5,4],[-.5,-.5,4],cloths[k%5],surface.plain);p.box(0,1.3,1.2,1.4,.6,2.4,0xfaf6ee);p.put('stem',0,7.4,-.6,.07,13,.07,0xe8e4da);
 // Curved cloth between three corners, its belly to the side.
 const cloth=(a,b,c,belly,col)=>{const n=4,f=(i,j)=>{const u=i/n,v=j/n*(1-u),w=1-u-v,bulge=belly*4*(u*v+v*w+w*u)*.75;return [a[0]*w+b[0]*v+c[0]*u+bulge,a[1]*w+b[1]*v+c[1]*u,a[2]*w+b[2]*v+c[2]*u]};for(let i=0;i<n;i++)p.face(f(i,0),f(i,n),f(i+1,n),f(i+1,0),new T.Color(col).multiplyScalar(.88+.05*i),surface.plain)};
 cloth([0,1.9,-.5],[.7,1.9,4.6],[0,13.6,-.5],.9,0xfff6e4);cloth([.1,1.4,-4.8],[.9,1.8,-.4],[0,12.2,-.8],1.3,k%2?0xfff0d8:cloths[k%5]);
 if(k%2)cloth([.6,2.2,-7.6],[2.8,2.6,-1.6],[.1,12.8,-1],2.8,cloths[k%5])
}
// A hamlet of fishermen on stilts along x, its deck 2.2 m over the water at y=0.
function stilts(p,n=7){
 const deck=(x,z,w,d)=>{p.box(x,2.2,z,w,.22,d,0x9a7452,surface.wood);for(let i=-w/2+.6;i<w/2;i+=3.4)for(const e of [-d/2+.3,d/2-.3])p.put('stem',x+i,-.4,z+e,.15,5.2,.15,0x5e4634,surface.wood)};
 deck(0,-3,n*9.4,3.2);
 for(let i=0;i<n;i++){
  const x=(i-(n-1)/2)*9.4,w=5.6+1.4*dice(i,1),h=3+.6*dice(i,2),d=6,col=[0xb8583c,0xd8a860,0x4f7f86,0x9a4438,0xc8b898][i%5],y=2.3;deck(x,2.4,w+1.4,d+2);
  for(const s of [-1,1]){p.box(x+s*w/2,y+h/2,2.4,.24,h,d,col,surface.wood);p.box(x,y+h/2,2.4+s*d/2,w,h,.24,col,surface.wood);const c=y+h;tri(p,[x-w/2,c,2.4+s*d/2],[x+w/2,c,2.4+s*d/2],[x,c+2.5,2.4+s*d/2],col,surface.wood);p.face([x+s*(w/2+.7),c-.6,-1.3],[x+s*(w/2+.7),c-.6,6.1],[x,c+2.7,6.1],[x,c+2.7,-1.3],[0x4e4650,0x6a4440,0x42505a][i%3],surface.roof)}
  for(const u of [-.27,.27]){p.box(x+u*w,y+1.5,-.75,1.1,1.1,.08,0xffc06a,lit);p.box(x+u*w,y+1.5,-.78,1.3,.12,.1,0xf4e8d0);p.box(x+u*w,y+1.5,5.55,1.1,1.1,.08,0xffc06a,lit)}
  p.box(x,y+1,-.75,.95,2,.1,0x4a342a,surface.wood);p.put('ball',x+w/2+.6,y+2.5,-1.6,.3,.38,.3,[0xffa24a,0xff7a4a,0xffd07a][i%3],lit);p.put('stem',x+w/2+.6,y+1.6,-1.6,.05,3.2,.05,0x4a342a);
  if(i%3===1)for(let j=0;j<5;j++)p.box(x-2+j,y+.4,-3.9,.7,.7,.7,[0xc89a5a,0x7a9aa0][j%2],surface.wood)
 }
}
// A camper with boards on its roof and an open side door, front toward -z.
function camper(p,k){
 const col=pick([0x3f9aa0,0xe8a13c,0xd2603c],k),cream=0xfff2dc;
 p.box(0,.95,0,1.9,.8,4.6,col);p.box(0,1.36,0,1.94,.08,4.64,cream);p.box(0,1.85,.1,1.8,.95,4.3,cream);p.box(0,2.36,.1,1.6,.12,4,cream);
 for(const s of [-1,1]){for(const z of [-1.2,0,1.2])p.box(s*.92,1.87,z+.1,.06,.62,1,0xffcf8a,lit);for(const z of [-1.45,1.45])p.put('drum',s*.9,.38,z,.38,.24,.38,0x20202a,surface.plain,0,0,PI/2);p.put('drum',s*.62,1,-2.32,.17,.06,.17,0xfff0c4,lit,0,PI/2)}
 p.box(0,1.95,-2.08,1.55,.66,.08,0x2a3a48);p.box(0,1.95,2.27,1.4,.6,.05,0x2a3a48);
 for(const [x,c] of [[-.4,0xf2703f],[.35,0x57c0b8]])p.put('ball',x,2.52,.1,.26,.06,1.6,c,surface.plain);
 for(let i=0;i<5;i++)p.face([1.9,2.15,i*.5-1.2],[1.9,2.15,i*.5-.7],[.95,2.35,i*.5-.7],[.95,2.35,i*.5-1.2],i%2?cream:col,surface.plain);for(const z of [-1.2,1.3])p.put('stem',1.9,1.05,z,.03,2.1,.03,0xd8d0c0)
}
// A cabin in the shape of an A, all glass in front, on a deck of logs; its foot
// goes 5 m into the slope.
function cabin(p,k,snow){
 const w=6.4,h=7.6,d=9,dark=0x4a3226,roof=pick([0x3e4a50,0x6a3a30,0x4a4038],k);
 p.box(0,-2.6,3,w+1.6,5,d+2.4,0x7c7468,surface.rock);p.box(0,.05,1.6,w+2.4,.3,d+5,0x9a7450,surface.wood);
 for(const s of [-1,1]){
  const a=[s*(w/2+.5),.1],b=[0,h+.5];for(const q of [0,.35])p.face([a[0]-s*q,a[1],-1],[a[0]-s*q,a[1],d],[b[0],b[1]-q,d],[b[0],b[1]-q,-1],q?dark:snow?0xf4f7fc:roof,q?surface.wood:snow?surface.snow:surface.roof);
  p.face([a[0],a[1],-1.02],[b[0],b[1],-1.02],[b[0],b[1]-.7,-1.02],[a[0]-s*.5,a[1],-1.02],0xe8d4b0,surface.wood);
  p.box(s*(w/2+1),1,-.6,.1,.1,5,dark,surface.wood);for(let i=0;i<4;i++)p.box(s*(w/2+1),.55,-3+1.6*i,.1,.95,.1,dark,surface.wood)
 }
 p.box(0,1,-2.9,w+2,.1,.1,dark,surface.wood);for(let i=0;i<8;i++)p.box(-w/2-.9+i*(w+1.8)/7,.55,-2.9,.1,.95,.1,dark,surface.wood);
 for(const z of [0,d-.4]){tri(p,[-w/2,.2,z],[w/2,.2,z],[0,h-.1,z],0x8a6242,surface.wood)}
 // Panes in three rows that narrow with the roof.
 [[.5,2.5,2.3],[2.8,4.6,1.45],[4.9,6.2,.7]].forEach(([y0,y1,x])=>{for(const s of [-1,1]){const e=x*(1-(y1-y0)*.15);p.face([s*.08,y0,-.06],[s*x,y0,-.06],[s*e,y1,-.06],[s*.08,y1,-.06],0xffc67a,lit)}});
 p.box(w*.2,h-.4,d*.6,.9,2.6,.9,0x8a8278,surface.rock);if(snow)p.box(w*.2,h+1,d*.6,1.1,.3,1.1,0xf4f7fc,surface.snow)
}
// The lighthouse on its rocks, red and white in a spiral, y=0 at the top of the
// island and its lamp at 46: a gallery, the keeper's red house, steps and a jetty.
const lampAt=46;
function lighthouse(p){
 const red=0xc8352f,pale=0xfff0dc,n=16,r=y=>5.6-2.3*(y/41)**.8,m=36;
 for(let k=0;k<15;k++){const a=k*2.4,o=8+2.2*sqrt(k);lump(p,o*cos(a)+4,-2.6-.35*k,o*sin(a),3.4+2.6*dice(k,1),2.6+1.6*dice(k,2),k,[0x7a5f50,0x8c6e5a,0x68524a][k%3],surface.rock,.4)}
 p.put('drum',0,.6,0,7.4,2.6,7.4,0xb8a890,surface.rock);p.put('drum',0,2,0,7.8,.4,7.8,pale,surface.plaster);
 for(let i=0;i<m;i++)for(let j=0;j<n;j++){
  const [y0,y1]=[2+i*41/m,2+(i+1)*41/m],f=(j,y,d=0)=>{const a=2*PI*(j+d)/n;return [r(y-2)*cos(a),y,r(y-2)*sin(a)]},q=((j/n*2+i/m*3.5)%1+1)%1;
  p.face(f(j,y0),f(j+1,y0),f(j+1,y1),f(j,y1),q<.5?red:pale,surface.plaster)
 }
 for(let i=0;i<4;i++){const y=8+9*i,a=-PI/2+(i%2?.6:-.35),d=r(y-2);p.box((d+.02)*cos(a),y,(d+.02)*sin(a),1.1,1.9,.5,0xffcf8a,lit,-a-PI/2);p.box((d+.1)*cos(a),y+1.2,(d+.1)*sin(a),1.5,.3,.8,0x8a2a28,surface.plaster,-a-PI/2)}
 // The gallery, the lamp room and its cap.
 p.put('cone',0,42.4,0,5.4,-2.4,5.4,pale,surface.plaster);p.put('drum',0,43.4,0,5.6,.5,5.6,red,surface.plaster);for(const h of [44.1,44.8])p.put('tube',0,h,0,5.4,.1,5.4,0x34303c);for(let i=0;i<16;i++)p.put('stem',5.4*cos(i*PI/8),44.2,5.4*sin(i*PI/8),.06,1.4,.06,0x34303c);
 p.put('drum',0,44.2,0,3.1,1.6,3.1,red,surface.plaster);p.put('drum',0,lampAt+.4,0,2.1,3,2.1,0xffe9b0,lit);for(let i=0;i<8;i++)p.put('stem',3*cos(i*PI/4),lampAt+.5,3*sin(i*PI/4),.13,3.6,.13,0x34303c);
 p.put('drum',0,lampAt+2.3,0,3.7,.4,3.7,pale,surface.plaster);p.put('dome',0,lampAt+2.5,0,3.4,3,3.4,red);p.put('ball',0,lampAt+5.9,0,.5,.5,.5,0xe8b84c);p.put('stem',0,lampAt+8,0,.08,4,.08,0x34303c);
 // The keeper's house.
 for(const [x,z,w,d,h] of [[15,1,11,7,4],[23,3,6,5,3]]){p.box(x,h/2,z,w,h+3,d,0xb8453a,surface.wood);const y=h+1.4;for(const s of [-1,1]){tri(p,[x+s*w/2,y,z-d/2],[x+s*w/2,y,z+d/2],[x+s*w/2,y+d*.42,z],0xb8453a,surface.wood);p.face([x-w/2-.6,y-.4,z+s*(d/2+.6)],[x+w/2+.6,y-.4,z+s*(d/2+.6)],[x+w/2+.6,y+d*.42+.2,z],[x-w/2-.6,y+d*.42+.2,z],0x4a4650,surface.roof)}for(let i=0;i<w/3-1;i++){p.box(x-w/2+2+3*i,h*.5+1,z-d/2-.05,1.4,1.5,.1,0xffc878,lit);p.box(x-w/2+2+3*i,h*.5+1,z-d/2-.1,1.8,.16,.16,pale)}}
 p.box(18,7.6,2,.9,2.6,.9,pale,surface.plaster)
}
const rounded=(x0,z0,x1,z1,r,n)=>[[x1-r,z0+r,-1],[x1-r,z1-r,0],[x0+r,z1-r,1],[x0+r,z0+r,2]].flatMap(([x,z,k])=>Array.from({length:n+1},(_,i)=>{const a=(k+i/n)*PI/2;return [x+r*cos(a),z+r*sin(a)]}));
// A windmill of thatch on a brick foot, 17 m to the axle, which sticks out to
// z=-hub; and its four sails.
const axle=17,snout=5.2;
function mill(p){
 const ring=(y0,r0,y1,r1,col,made)=>{for(let i=0;i<8;i++){const [a,b]=[i-.5,i+.5].map(j=>j*PI/4),f=(r,t,y)=>[r*sin(t),y,r*cos(t)];p.face(f(r0,a,y0),f(r0,b,y0),f(r1,b,y1),f(r1,a,y1),col,made)}};
 ring(-3,5.6,5,5.2,0x9a4a38,surface.plaster);ring(5,5,15.4,3.2,0x8a7048,surface.leaf);ring(15.4,3.7,16,3.7,0xf4ecdc,surface.plain);
 p.put('drum',0,5.1,0,7.4,.3,7.4,0x6a4a34,surface.wood);for(const h of [5.8,6.4])p.put('tube',0,h,0,7.2,.1,7.2,0xf4ecdc);for(let i=0;i<16;i++){const a=i*PI/8;p.put('stem',7.2*cos(a),5.8,7.2*sin(a),.08,1.3,.08,0xf4ecdc);if(i%2)limb(p,[[7*cos(a),5,7*sin(a),.12],[5.2*cos(a),2.6,5.2*sin(a),.12]],0x6a4a34,4)}
 for(const s of [-1,1])p.face([s*3.6,16,-4],[s*3.2,16,4.2],[0,20.4,3],[0,20.8,-3.4],0x7a6240,surface.leaf);p.face([-3.6,16,-4],[3.6,16,-4],[0,20.8,-3.4],[0,20.8,-3.4],0x2f6a4a,surface.wood);p.box(0,17,-3.9,3,.3,.3,0xf4ecdc);p.put('drum',0,axle,-4.4,.5,2,.5,0x4a342a,surface.wood,0,PI/2);
 p.box(0,1.6,-5.3,1.8,3.2,.3,0x2f6a4a,surface.wood);for(const [x,y,z] of [[-2.6,2.4,-5],[2.6,2.4,-5],[0,8,-4.7],[0,12,-4]])p.box(x,y,z,1,1.3,.3,0xffc878,lit);limb(p,[[0,16.4,4,.2],[0,5.6,9,.2]],0x6a4a34,4)
}
function sails(p){
 for(let i=0;i<4;i++){
  const a=i*PI/2,c=cos(a),n=sin(a),f=(r,w,z=0)=>[r*c-w*n,r*n+w*c,z+.06*w],bar=(r0,w0,r1,w1,t)=>{const d=Math.hypot(r1-r0,w1-w0),u=[(w0-w1)/d*t,(r1-r0)/d*t];p.face(f(r0-u[0],w0-u[1]),f(r1-u[0],w1-u[1]),f(r1+u[0],w1+u[1]),f(r0+u[0],w0+u[1]),0x6a4632,surface.wood)};
  bar(0,0,14,0,.2);bar(2.4,2,14,2,.07);for(let r=2.4;r<14.1;r+=1.45)bar(r,-.4,r,2,.06);
  p.face(f(2.4,.15,.05),f(13.9,.15,.05),f(13.9,1.95,.05),f(2.4,1.95,.05),[0xf6ecd8,0xd8503a][i%2],surface.plain)
 }
 p.put('drum',0,0,0,.6,.7,.6,0x4a342a,surface.wood,0,PI/2)
}
// A diner on a deck over the drop: chrome, red bands and big windows, with a sign on
// a mast that a car sees from afar.
function diner(p){
 const w=17,d=6.4,chrome=0xd8dce4,red=0xd8382f,line=rounded(-w/2,1.4,w/2,1.4+d,2.4,5),big=rounded(-w/2-1.4,.2,w/2+1.4,2.6+d,3,5);
 p.box(0,-.15,4,26,.4,13,0x9a7450,surface.wood);for(let x=-11;x<=11;x+=5.5)for(const z of [2,9.6])p.box(x,-7,z,.6,14,.6,0x5a4236,surface.wood);
 for(const [a,b] of [[[-13,10.4],[13,10.4]],[[-13,-2],[-13,10.4]],[[13,-2],[13,10.4]]])for(const y of [.6,1.1])p.box((a[0]+b[0])/2,y,(a[1]+b[1])/2,abs(b[0]-a[0])+.1,.08,abs(b[1]-a[1])+.1,chrome);
 const ring=(l,y0,y1,c,made=surface.plain)=>l.forEach((a,i)=>{const b=l[(i+1)%l.length];p.face([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],c,made)});
 ring(line,0,1,chrome);ring(line,1,1.25,red);ring(line,1.25,2.9,0xffcf8a,lit);ring(line,2.9,3.3,chrome);ring(big,3.3,3.65,0xff5a48,lit);ring(big,3.65,4.1,chrome);p.lid(big,3.3,0xfff0dc);p.lid(big,4.1,0x6a6470);
 for(let i=-4;i<5;i++)p.box(i*1.9,2.1,1.34,.16,1.7,.14,chrome);p.box(0,1.45,1.3,1.5,2.7,.14,0x3a2a34);p.box(0,1.7,1.2,1.1,1.9,.08,0xffe0b0,lit);
 metro.board(p,0,0,4.2,.6,9);p.box(0,5.4,1.3,9.6,2.6,.3,0x3a2430);
 // The sign: a mast, a star and an arrow of bulbs.
 p.box(-12,5,-.6,.5,10,.5,red);p.box(-12,9.2,-.6,.3,4.6,3.4,0x3a2430);for(const s of [-1,1]){for(let i=0;i<10;i++){const a=PI/2+i*PI/5,b=a+PI/5,f=(t,r)=>[-12+s*.2,9.4+r*sin(t),-.6+r*cos(t)];p.face([-12+s*.34,9.4,-.6],f(a,i%2?.7:1.7),f(b,i%2?1.7:.7),f(b,i%2?1.7:.7),0xffd060,lit)}}for(let i=0;i<9;i++)p.put('bud',-12,12.4-.16*i*i*.4,-.6+i*.42,.16,.16,.16,0xffe6a0,lit);
 for(const x of [-9.6,9.6])azure.parasol(azure.pen(p.m.clone().multiply(new T.Matrix4().makeTranslation(x,.05,8.4))),0,true);
 for(let i=0;i<7;i++)azure.person(azure.pen(p.m.clone().multiply(new T.Matrix4().makeRotationY(6*dice(i,3)).setPosition(-7+15*dice(i,1),.05,-.9+1.3*dice(i,2)))),i+4)
}
// A red barn with a silo and hay in front, its front toward -z.
function barn(p){
 const red=0xa8382c,pale=0xf4e6d0,g=[[-6,0],[-6,5],[-3.6,8.4],[0,9.8],[3.6,8.4],[6,5],[6,0]],d=15;
 for(const z of [0,d])for(let i=1;i<6;i++)tri(p,[g[0][0],g[0][1]-(i<6)*1.5,z],[g[i][0],g[i][1],z],[g[i+1][0],g[i+1][1]-(i===5)*1.5,z],red,surface.wood);
 for(const s of [-1,1])p.face([6*s,-1.5,0],[6*s,-1.5,d],[6*s,5,d],[6*s,5,0],red,surface.wood);
 for(let i=1;i<5;i++){const [a,b]=[g[i],g[i+1]],k=1.06;p.face([a[0]*k,a[1]+.2,-.8],[b[0]*k,b[1]+.2,-.8],[b[0]*k,b[1]+.2,d+.8],[a[0]*k,a[1]+.2,d+.8],0x5a5058,surface.roof)}
 p.box(0,2.1,-.08,4.4,4.2,.12,0xffb866,lit);for(const x of [-2.3,0,2.3])p.box(x,2.1,-.16,.3,4.4,.12,pale);for(const y of [0,4.3])p.box(0,y,-.16,4.8,.3,.12,pale);p.box(0,7,-.1,1.5,1.6,.12,0xffc878,lit);p.box(0,7,-.14,1.9,.2,.12,pale);
 p.put('drum',10,6,6,2.6,15,2.6,0xb8b0a8,surface.plaster);p.put('dome',10,13.5,6,2.7,2.2,2.7,0x8a8a96);
 for(let i=0;i<6;i++)p.put('drum',-10+2.8*i,.7,-7-1.5*(i%2),.9,1.3,.9,0xd8a848,surface.leaf,i*.7,PI/2)
}
// A clump of flowers of a field, 4 m along x; the colour comes with the place.
function blooms(p,k){for(let i=0;i<17;i++){const x=-2+4*(i+.5)/17,z=.75*(dice(k,i)-.5),y=.72+.22*dice(k,i+20);p.put('dot',x,y,z,.17,.13,.17,0xffffff,surface.leaf,i)}}
return {axle,snout,mill,sails,lampAt,lighthouse,diner,barn,blooms,cabin,tri,lump,limb,maple,crown,birch,spruce,shrub,tuft,boulder,islet,dory,racer,stilts,camper,pale}
})();
