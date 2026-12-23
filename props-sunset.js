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
return {cabin,tri,lump,limb,maple,crown,birch,spruce,shrub,tuft,boulder,islet,dory,racer,stilts,camper,pale}
})();
