'use strict';
// What grows and stands along the open road of Sunset Pass: trees, rocks and the
// things of its shores. Models draw with the pen of props-azure.js.
const wild=(()=>{
const {dice,pick}=azure;
// A lump of leaves or stone: a ball with dents, r wide and h high, lighter on top.
// With a rough one of twenty facets for what stands further off. What lies wholly
// under `floor` is in the ground and left out.
let balls;
function lump(p,x,y,z,r,h,k,col,made=surface.tuft,rough=.34,d=r,fine=1,floor=-1e9){
 if(made.cell!==undefined){foliage(p.m.clone().multiply(new T.Matrix4().makeTranslation(x,y,z)),r,h,d,col,made,k,fine?1:1.25);return}
 const ball=(balls??=[0,1].map(n=>new T.IcosahedronGeometry(1,n)))[fine],a=ball.attributes.position,c=new T.Color(col),tint=new T.Color(),v=[V(),V(),V()];
 bulk=bulkOf(ball,r,h,d);
 for(let i=0;i<a.count;i+=3){
  let up=0,sunk=true;
  for(const j of [0,1,2]){const q=v[j].fromBufferAttribute(a,i+j),f=1-rough*dice(Math.round(q.x*40)+k*3.7,Math.round(q.y*40)*1.3+Math.round(q.z*40)*2.1);up+=q.y/3;q.set(x+r*q.x*f,y+h*q.y*f,z+d*q.z*f);sunk&&=q.y<floor;q.applyMatrix4(p.m)}
  if(sunk)continue;
  tint.copy(c).multiplyScalar(.86+.3*up+.16*(dice(i,k)-.5));for(const q of v)emit(made,q,tint)
 }
 bulk=1/0
}
// One triangle.
function tri(p,a,b,c,col,made){const t=new T.Color(col);for(const v of [a,b,c])emit(made,p.q(...v),t)}
// A trunk along points [x, y, z, radius].
function limb(p,line,col=0x5a4030,n=6){
 for(let i=0;i<line.length-1;i++){const [a,b]=[line[i],line[i+1]],f=([x,y,z,r],j)=>[x+r*cos(2*PI*j/n),y,z+r*sin(2*PI*j/n)];for(let j=0;j<n;j++)p.face(f(a,j),f(a,j+1),f(b,j+1),f(b,j),col,surface.bark)}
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
  lump(p,lean*.7+o*cos(a),y,o*sin(a),r,r*.78,k*11+i,new T.Color(pale[i%4]).multiplyScalar(low?.82:1.05).getHex(),surface.crown,.34,r,low&&i%2?0:i>6?1:i%2)
 }
}
// An old one, 13 m high, that leans over the road along +x: its lowest leaves hang 6 m above it.
function arbour(p,k){
 const wind=dice(k,1)-.5,fork=[.9,3.9,.4*wind,.46];
 limb(p,[[0,-1.6,0,.85],[.15,.7,0,.6],fork],0x8c6a50,7);
 for(const [x,y,z,r] of [[3.4,7.4,-1.2,.2],[6.4,8.9,.8,.1],[2,8,3,.16],[-1.4,7.6,1.4,.18],[-.8,8.2,-2.6,.15],[1,10.4,0,.14]])limb(p,[fork,[mix(fork[0],x,.45),mix(fork[1],y,.55),z*.4,mix(.42,r,.6)],[x,y,z,r]],0x7a5a46,5);
 [[3.1,8.5,-2.7,2.5],[3.9,8.7,2.2,2.4],[6.2,9.2,-.7,2.3],[7.8,8.6,1.5,1.7],[6.1,8.5,-3.5,1.7],[1.1,10.9,.1,2.8],[-2.3,8.4,1.9,2.3],[-1.7,8.3,-2.5,2.4],[.5,8.7,3.7,2.1],[3.6,10.6,.3,2.3],[-.5,6.6,-.2,1.9]]
  .forEach(([x,y,z,r],i)=>lump(p,x,y+.5*(dice(k,i+30)-.5),z+wind,r*(.9+.25*dice(k,i+10)),r*.74,k*13+i,new T.Color(pale[(i+k)%4]).multiplyScalar(y>10?1.06:i%3?.94:.84).getHex(),surface.crown,.34,r))
}
// The same from afar.
function crown(p,k){
 limb(p,[[0,-2,0,.42],[0,4,0,.2]],0x5a4030,4);
 for(let i=0;i<6;i++){const a=i*2.1+k,o=i<3?1.9:i<5?1.1:0,r=i<3?2+.4*dice(k,i):1.7;lump(p,o*cos(a),i<3?4.5+.6*dice(k,i+5):i<5?6.2:7.5,o*sin(a),r,r*.82,k*5+i,new T.Color(pale[(i+k)%4]).multiplyScalar(i<3?.85:1.05).getHex(),surface.crown,.3,r,0)}
}
// A slim one with a pale trunk and small leaves.
function birch(p,k){
 const lean=.9*(dice(k,1)-.5);
 for(let i=0;i<5;i++){const y=i*1.5-.6;limb(p,[[lean*y*.12,y,0,.17-.025*i],[lean*(y+1.5)*.12,y+1.5,0,.145-.025*i]],i%2?0xe8e0d2:0xbcb0a4,5)}
 for(let i=0;i<15;i++){const t=i/14,a=i*2.4+k,y=2.7+5.2*t,o=1.25*sin(PI*min(1,.18+.8*t))*(.75+.4*dice(k,i)),r=.95-.35*t;lump(p,lean*y*.12+o*cos(a),y,o*sin(a),r*1.1,r*.85,k*7+i,pale[(i+k)%4],surface.crown,.36,r,0)}
}
// A spruce, 12 m high: whorls of boughs round its trunk, the lowest the longest. `white` has
// snow on them.
function spruce(p,k,white){
 const greens=[0x36573a,0x416541,0x2f4d33],made=white?surface.frost:surface.spruce,c=new T.Color(),way=V(),n=14;
 const bough=(x,y,z,up,wide,col,light)=>spray(p.q(x,y,z),way.set(x,up*(Math.hypot(x,z)+.01),z).applyMatrix3(leafWay.setFromMatrix4(p.m)).normalize(),wide,c.set(col).multiplyScalar(light),made);
 limb(p,[[0,-1.5,0,.4],[0,4,0,.24],[0,11,0,.05]],0x4a342a,5);
 for(let i=0;i<n;i++){
  const t=i/n,y=1.6+9.5*t**.94,r=3*(1-t)**.85+.3,m=Math.round(5+7*(1-t)),wide=mix(1.1,2.3,(1-t)**.7);
  for(let j=0;j<m;j++){
   const a=i*2.4+k+(j+.5*dice(k*9+i,j))*2*PI/m,long=r*(.82+.32*dice(k+i,j+20)),col=greens[white?1:(i+j)%3],light=.92+.16*dice(k*3+i,j+40);
   for(let o=long>1.4?0:1;o<2;o++){const q=o?max(.15,long-.42*wide):long*.32;bough(q*cos(a),y-.3*q*(1-.6*t)+(o?0:.25),q*sin(a),.78,wide*(.88+.24*dice(k+i,j+60)),col,light*(o?1:.75))}
  }
 }
 bough(0,11.5,.01,99,1.5,greens[1],1.1)
}
// A fir as it is drawn on the mountain side: eight tiers of drooping branches.
function fir(p,k){
 const greens=[0x2c4a38,0x35583f,0x27422f],n=9;limb(p,[[0,-1.5,0,.42],[0,3,0,.3]],0x4a342a,5);
 for(let i=0;i<8;i++){
  const t=i/8,y=1.7+9.1*t,r=2.9*(1-t)**.85+.25,turn=i*.9+k;bulk=r;
  const rim=j=>{const a=turn+PI*j/n,q=r*(j%2?.6:1)*(.86+.28*dice(k*9+i,j%(2*n)));return [q*cos(a),y-(j%2?.12:.5+.25*dice(k+i,j%(2*n)))*(1-.5*t),q*sin(a)]};
  for(let j=0;j<2*n;j++)tri(p,rim(j),rim(j+1),[0,y+2.5-1.1*t,0],new T.Color(greens[(i+j)%3]).multiplyScalar(.9+.25*t),surface.crown)
 }
 bulk=1/0
}
// A low shrub, and a tuft of dry grass.
function shrub(p,k){for(let i=0;i<6;i++){const a=i*1.3+k,o=i?.85:0,r=.55+.3*dice(k,i);lump(p,o*cos(a),(i?.25:.6)+.2*dice(k,i+3),o*sin(a),r,r*.8,k*5+i,pale[(i+k)%4],surface.crown,.34,r,0,.05)}}
function tuft(p,k){
 for(let i=0;i<14;i++){const a=i*2.4+k,h=.3+.3*dice(k,i),o=.3*sqrt(i/3),x=o*cos(a),z=o*sin(a),w=.03,b=.45*h;tri(p,[x-w*sin(a),0,z+w*cos(a)],[x+w*sin(a),0,z-w*cos(a)],[x+b*cos(a),h,z+b*sin(a)],[0xc8a45a,0xdabb70,0xa88a48][i%3],surface.plain)}
}
// Loose rock: one large and some small ones round it.
function boulder(p,k){
 lump(p,0,.35,0,1.5,1.15,k,0xffffff,surface.ledge,.42,1.25,1,-.1);lump(p,1.5,.1,.5*dice(k)-.2,.7,.55,k+9,0xeee6da,surface.ledge,.45,.7,0);lump(p,-1.2,.1,.7,.55,.45,k+17,0xe6ddd0,surface.ledge,.45,.5,0)
}
// An island of rock in the sea with a pine or two that the wind has bent; the
// waterline is y=0.
function islet(p,k){
 const tall=k%3===1,h=tall?9+6*dice(k,1):5+4*dice(k,1),w=4+3.5*dice(k,2),name=tall?'stack':'skerry',{points}=azure.sculpture(name),wide=tall?w/17:w/15,high=h/(tall?42:14.5),stone=[[0xc89a7c,0x8f6650],[0xb88a72,0x7c5a4a]][k%2],turn=k*1.3;
 const frame=(x,z,sx,sy,a)=>azure.pen(p.m.clone().multiply(new T.Matrix4().makeRotationY(a).scale(V(sx,sy,sx)).setPosition(x,0,z)));
 frame(0,0,wide,high,turn).crag(name,stone,tall?24:7,0x8a8a3c);frame(-1.7*w,.6*w,w/42,w/38,turn+2).crag('skerry',stone);frame(1.8*w,-.5*w,w/52,w/44,turn+4).crag('skerry',stone);
 // How high the rock is at x, z.
 const top=(x,z)=>{const c=cos(turn),s=sin(turn),u=(x*c-z*s)/wide,v=(x*s+z*c)/wide;let y=0;for(let i=0;i<points.length;i+=3)if((points[i]-u)**2+(points[i+2]-v)**2<(tall?12:9))y=max(y,points[i+1]);return y*high};
 for(const [x,l,s] of [[-.2*w,1.4,1],[.35*w,.8,.72]].slice(0,1+(k%3>0))){
  const y=top(x,0)+.2,t=x+l*3.2*s;
  limb(p,[[x,y-.8,0,.34*s],[x+l*s,y+1.8*s,0,.24*s],[x+l*2.4*s,y+3.6*s,0,.17*s],[t,y+5.4*s,0,.08*s]],0x5a3c2c,5);
  for(const [dx,dy,r] of [[0,5.6,2],[-1.9,4.6,1.5],[1.6,4.5,1.4],[-3.4,3.2,1.1]])lump(p,t+dx*s,y+dy*s,.7*dice(k,dx)-.3,r*s,.62*r*s,k*3+dy*9,dy>5?0x4a6b48:0x3b5a40,surface.pine)
 }
 for(let i=0;i<4;i++){const x=(i-1.5)*.32*w,z=.8*(i%2)-.4;lump(p,x,top(x,z)+.15,z,1.1,.45,k+i+30,[0xb0683c,0x8a7a3c,0xc27a40][i%3],surface.tuft)}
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
 p.box(0,-2.6,3,w+1.6,5,d+2.4,0x7c7468,surface.ledge);p.box(0,.05,1.6,w+2.4,.3,d+5,0x9a7450,surface.wood);
 for(const s of [-1,1]){
  const a=[s*(w/2+.5),.1],b=[0,h+.5];for(const q of [0,.35])p.face([a[0]-s*q,a[1],-1],[a[0]-s*q,a[1],d],[b[0],b[1]-q,d],[b[0],b[1]-q,-1],q?dark:snow?0xf4f7fc:roof,q?surface.wood:snow?surface.snow:surface.roof);
  p.face([a[0],a[1],-1.02],[b[0],b[1],-1.02],[b[0],b[1]-.7,-1.02],[a[0]-s*.5,a[1],-1.02],0xe8d4b0,surface.wood);
  p.box(s*(w/2+1),1,-.6,.1,.1,5,dark,surface.wood);for(let i=0;i<4;i++)p.box(s*(w/2+1),.55,-3+1.6*i,.1,.95,.1,dark,surface.wood)
 }
 p.box(0,1,-2.9,w+2,.1,.1,dark,surface.wood);for(let i=0;i<8;i++)p.box(-w/2-.9+i*(w+1.8)/7,.55,-2.9,.1,.95,.1,dark,surface.wood);
 for(const z of [0,d-.4]){tri(p,[-w/2,.2,z],[w/2,.2,z],[0,h-.1,z],0x8a6242,surface.wood)}
 // Panes in three rows that narrow with the roof.
 [[.5,2.5,2.3],[2.8,4.6,1.45],[4.9,6.2,.7]].forEach(([y0,y1,x])=>{for(const s of [-1,1]){const e=x*(1-(y1-y0)*.15);p.face([s*.08,y0,-.06],[s*x,y0,-.06],[s*e,y1,-.06],[s*.08,y1,-.06],0xffc67a,lit)}});
 p.box(w*.2,h-.4,d*.6,.9,2.6,.9,0x8a8278,surface.ledge);if(snow)p.box(w*.2,h+1,d*.6,1.1,.3,1.1,0xf4f7fc,surface.snow)
}
// The lighthouse on its rocks, red and white in a spiral, y=0 at the top of the
// island and its lamp at 46: a gallery, the keeper's red house, steps and a jetty.
const lampAt=46;
function lighthouse(p){
 const red=0xc8352f,pale=0xfff0dc,n=16,r=y=>5.6-2.3*(y/41)**.8,m=36;
 for(let k=0;k<15;k++){const a=k*2.4,o=8+2.2*sqrt(k);lump(p,o*cos(a)+4,-2.6-.35*k,o*sin(a),3.4+2.6*dice(k,1),2.6+1.6*dice(k,2),k,[0x7a5f50,0x8c6e5a,0x68524a][k%3],surface.ledge,.4)}
 p.put('drum',0,.6,0,7.4,2.6,7.4,0xb8a890,surface.ledge);p.put('drum',0,2,0,7.8,.4,7.8,pale,surface.plaster);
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
 const w=17,d=6.4,chrome=0xd8dce4,red=0xd8382f,line=azure.rounded(-w/2,1.4,w/2,1.4+d,2.4,5),big=azure.rounded(-w/2-1.4,.2,w/2+1.4,2.6+d,3,5);
 p.box(0,-.15,4,26,.4,13,0x9a7450,surface.wood);for(let x=-11;x<=11;x+=5.5)for(const z of [2,9.6])p.box(x,-7,z,.6,14,.6,0x5a4236,surface.wood);
 for(const [a,b] of [[[-13,10.4],[13,10.4]],[[-13,-2],[-13,10.4]],[[13,-2],[13,10.4]]])for(const y of [.6,1.1])p.box((a[0]+b[0])/2,y,(a[1]+b[1])/2,abs(b[0]-a[0])+.1,.08,abs(b[1]-a[1])+.1,chrome);
 const ring=(l,y0,y1,c,made=surface.plain)=>l.forEach((a,i)=>{const b=l[(i+1)%l.length];p.face([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],c,made)});
 ring(line,0,1,chrome);ring(line,1,1.25,red);ring(line,1.25,2.9,0xffcf8a,lit);ring(line,2.9,3.3,chrome);ring(big,3.3,3.65,0xff5a48,lit);ring(big,3.65,4.1,chrome);p.lid(big,3.3,0xfff0dc);p.lid(big,4.1,0x6a6470);
 for(let i=-4;i<5;i++)p.box(i*1.9,2.1,1.34,.16,1.7,.14,chrome);p.box(0,1.45,1.3,1.5,2.7,.14,0x3a2a34);p.box(0,1.7,1.2,1.1,1.9,.08,0xffe0b0,lit);
 metro.board(p,0,0,4.2,.6,9);p.box(0,5.4,1.3,9.6,2.6,.3,0x3a2430);
 // The sign: a mast, a star and an arrow of bulbs.
 p.box(-12,5,-.6,.5,10,.5,red);p.box(-12,9.2,-.6,.3,4.6,3.4,0x3a2430);for(const s of [-1,1]){for(let i=0;i<10;i++){const a=PI/2+i*PI/5,b=a+PI/5,f=(t,r)=>[-12+s*.2,9.4+r*sin(t),-.6+r*cos(t)];p.face([-12+s*.34,9.4,-.6],f(a,i%2?.7:1.7),f(b,i%2?1.7:.7),f(b,i%2?1.7:.7),0xffd060,lit)}}for(let i=0;i<9;i++)p.put('bud',-12,12.4-.16*i*i*.4,-.6+i*.42,.16,.16,.16,0xffe6a0,lit);
 for(const x of [-9.6,9.6])azure.parasol(azure.pen(p.m.clone().multiply(new T.Matrix4().makeTranslation(x,.05,8.4))),0,true);
 for(let i=0;i<7;i++)azure.passer(azure.pen(p.m.clone().multiply(new T.Matrix4().makeRotationY(6*dice(i,3)).setPosition(-7+15*dice(i,1),.05,-.9+1.3*dice(i,2)))),i+4)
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
// A wall of rock that climbs in steps with grass on them, from x0 to x1 in a frame whose
// front looks toward -z. front(x, y) says where the land behind it stands. Each fall, w
// wide at x, comes through a notch in the rim down to `lip`, keeps only the ledges in
// `stops` and drops straight between them.
const LEDGES=[-11,13,32,56,76,98,122,148,178,214],flow=(x,k)=>{const i=floor(x),f=x-i;return mix(dice(i,k),dice(i+1,k),f*f*(3-2*f))};
function gorge(p,{x0,x1,top,front,falls}){
 const last=LEDGES.length-1,near=x=>{let best=[0,falls[0]];for(const f of falls){const u=clamp((f.w/2+10-abs(x-f.x))/8),n=u*u*(3-2*u);if(n>best[0])best=[n,f]}return best};
 // From the foot up: where a step begins, bulges and ends.
 const profile=x=>{
  const [n,f]=near(x),roof=falls.reduce((y,f)=>min(y,f.lip+1.7*max(0,abs(x-f.x)-f.w/2-.5)*(.8+.5*dice(floor(x/3),f.x))),top(x)),high=LEDGES.map((y,k)=>min(roof,k?y+(1-n)*13*(flow(x/19,k)-.5):y)),line=[];let edge=-1e9;
  for(let k=0;k<last;k++){
   if(k&&high[k]>=roof-.1)break;
   const steps=min(6,high.findIndex(h=>h>=roof-.1)-k),own=front(x,high[k])-3.5-(1-n)*(2.6*steps+6*flow(x/8,k+20)**2+9*flow(x/23,k+40)),from=max(0,...f.stops.filter(q=>q<=k)),fall=front(f.x,f.high(from))-6-8*(f.stops.length-f.stops.filter(q=>q<=k).length);
   const z=max(edge+.5,mix(own,fall,n)),h=high[k+1]-high[k],lean=mix(1+.07*h,.5,n);
   line.push([high[k],z],[high[k]+h*(.35+.3*dice(floor(x),k)*(1-n)),z+lean*.5-(1-n)*2.2*dice(floor(x*3),k+9)],[high[k+1],z+lean]);edge=z+lean
  }
  line.push([roof+.4,edge+26]);return {line,near:n}
 };
 for(const f of falls)f.high=k=>LEDGES[k];
 const rock=[0x9a8d7c,0x877c70,0xa89a86,0x7c756e],wet=new T.Color(0x4f5850),hanging=new T.Color(0x6c8440),next=new T.Color(),moss=[0x7d8f3e,0x6c8a3a,0x8a9446],c=new T.Color();let before=null;
 for(let x=x0,i=0;x<=x1;x+=3,i++){
  const now=profile(x);
  if(before){
   // Two neighbours with other numbers of steps: the shorter one waits at its top.
   const a=before.line,b=now.line,m=max(a.length,b.length)-1,at=(l,j)=>l[j<l.length-1?j:j>=m?l.length-1:l.length-2];
   for(let j=0;j<m;j++){
    const [a0,a1,b0,b1]=[at(a,j),at(a,j+1),at(b,j),at(b,j+1)],flat=j%3===2||j===m-1,wide=max(a1[1]-a0[1],b1[1]-b0[1]),damp=max(now.near,before.near);
    const green=flat&&wide>1.2,k=j/3|0;
    if(green){p.face([x-3,a0[0],a0[1]],[x,b0[0],b0[1]],[x,b1[0],b1[1]],[x-3,a1[0],a1[1]],moss[(i+j)%3],surface.grass);continue}
    // Rock in soft bands, wet beside the water, with moss that hangs over the rims.
    const corner=(i,q,up)=>{const tone=2.99*flow(i/5,k+60),n=floor(tone);c.set(rock[n]).lerp(next.set(rock[n+1]),tone-n).multiplyScalar(.9+.2*dice(i,j+50));return [c.lerp(wet,.7*damp).lerp(hanging,.85*up*clamp(3*flow(i/3,k+80)-1)).clone(),p.q(i*3+x0,...q)]};
    const low=j%3?.35:0,high=j%3?1:.35,v=[corner(i-1,a0,low),corner(i,b0,low),corner(i,b1,high),corner(i-1,a1,high)];
    for(const n of [0,1,2,0,2,3])emit(surface.ledge,v[n][1],v[n][0])
   }
  }
  before=now
 }
 // The ledges with room for something, as [x, y, z of the rim, width].
 const ledges=[];for(let x=x0+6;x<x1-4;x+=4.5){const {line,near:n}=profile(x);if(n<.05)for(let j=2;j<line.length-1;j+=3){const wide=min(line[j+1][1]-line[j][1],14);if(wide>2.6)ledges.push([x,line[j][0],line[j][1],wide])}}
 return {profile,ledges}
}
// A brook in the ravine it has worn: from its mouth in the rim up along `path`, some `cut`
// metres below the land there, in pools with a step between them. What comes back is a
// list of [x, z, level, sideways x, sideways z], the mouth first.
function brook({path,lip,cut=11},land){
 const line=new T.CatmullRomCurve3(path.map(([x,z])=>V(x,0,z))),n=Math.round(line.getLength()/3);let level=lip,rise=8;
 return Array.from({length:n+1},(_,i)=>{
  const q=line.getPointAt(i/n),d=line.getTangentAt(i/n),bed=land(q.x,q.z)-mix(cut,1.5,(i/n)**2);
  if(i>2&&bed>level+rise){level=bed-1;rise=5+7*dice(i,3)}else level+=.25;
  return [q.x,q.z,level,d.z,-d.x]
 })
}
// The banks of that ravine, over land that is lowered below it, with boulders in the bends.
function ravine(p,w,bed,land,grass){
 const inner=w/2,out=[27,17,11,6.5,3,.4,-inner*.55],across=[...out.map(a=>-(a+inner)),0,...out.map(a=>a+inner).reverse()],c=new T.Color(),shade=new T.Color(),stones=[0x8f867a,0xa39a8a,0x77736c];let before=null;
 const row=bed.map(([x,z,level,ax,az],i)=>across.map((v,j)=>{
  const a=abs(v)-inner,X=x+ax*v,Z=z+az*v,own=land(X,Z);
  if(a<=0)return [X,level-.5,Z];
  const rim=max(own+.6,a<9?level+2+1.4*dice(i,j):-1e9),u=clamp((a-.3)/(5.5+3*dice(i>>1,j>7?1:2)));
  return [X+.9*dice(i,j+20),a>20?own-1.6:mix(level-.4,rim,u*u*(3-2*u)),Z+.9*dice(j,i+30)]
 }));
 for(let i=1;i<row.length;i++)for(let j=1;j<across.length;j++){
  const [a,b,e,f]=[row[i-1][j-1],row[i-1][j],row[i][j],row[i][j-1]],steep=abs(b[1]-a[1])>1.15*abs(across[j]-across[j-1])||min(abs(across[j]),abs(across[j-1]))<inner+3;
  if(steep)c.set(stones[floor(2.99*dice(i>>1,j))]).multiplyScalar(.75+.25*dice(i,j));else c.set(grass[0]).lerp(shade.set(grass[1]),.25*dice(i,j));
  p.face(a,b,e,f,c.getHex(),steep?surface.ledge:surface.grass)
 }
 bed.forEach(([x,z,level,ax,az],i)=>{for(const s of [-1,1])if(dice(i,s+5)<(i<3?1:.5)){const v=s*(inner+.6+1.6*dice(i,s+7)),k=(i?1.3:2.6)+1.5*dice(i,s+9);lump(p,x+ax*v,level+.3*k,z+az*v,k,k*.8,i*3+s,stones[i%3],surface.ledge,.3)}})
}
// The way of the water from the source to the sea, as [x, y, z, sideways x, sideways z,
// width, metres fallen since the last edge]: down the brook, over the rim and from ledge
// to ledge down the wall, in an arc that leaves the rock.
function descent(f,bed,line){
 const way=[],wide=f.w;
 const drop=(x,y0,z0,y1,z1,ax,az,w0,w1)=>{const h=y0-y1,n=max(3,Math.ceil(h/2.5));for(let i=1;i<=n;i++){const u=i/n;way.push([mix(x[0],x[1],sqrt(u)),y0-h*u,mix(z0,z1,sqrt(u)),ax,az,mix(w0,w1,u),max(.1,h*u)])}};
 for(let i=bed.length-1;i>0;i--){
  const [x,z,y,ax,az]=bed[i],[x1,z1,y1,bx,bz]=bed[i-1],w=wide*(.8-.35*i/bed.length);
  way.push([x,y+.3,z,ax,az,w,0]);if(y-y1>2)drop([mix(x,x1,.1),x1],y+.3,mix(z,z1,.1),y1+.3,z1,bx,bz,w,w*1.1)
 }
 const steps=[];for(let j=2;j<line.length-1;j+=3){const [y,z]=line[j],after=j===line.length-2?-1e9:line[j+1][1];if(j===line.length-2||after-z>2.5)steps.push([y,z])}
 let from=null;const down=steps.reverse();
 down.forEach(([y,z],k)=>{
  const foot=k+1<down.length?down[k+1][0]:-8.4,w0=wide*(.72+.2*k),w1=w0*1.45,reach=1.15*sqrt(y-foot);
  if(from)way.push([f.x,y+.3,mix(from,z,.5),1,0,w0,0]);
  way.push([f.x,y+.35,z+.5,1,0,w0,0]);drop([f.x,f.x],y+.3,z-.2,foot+.3,z-.8-reach,1,0,w0,w1);from=z-.8-reach
 });
 return way
}
// Rocks that stand in the rims: at both ends, and two that part a broad stream.
function rims(p,way){
 way.forEach(([x,y,z,ax,az,w,h],i)=>{if(h||!((way[i+1]?.[6]||0)>0))return;const drop=way.slice(i+1).findIndex(q=>!q[6]),far=drop<0?9:drop;if(far<3)return;
  for(const [u,k] of w>11?[[-1.08,2.1],[-.42,1.1],[.34,1.25],[1.08,2.3]]:[[-1.15,1.1],[1.15,1.25]]){const r=k*(.8+.5*dice(i,k*10));lump(p,x+ax*u*w/2,y+.1*r,z+az*u*w/2-.5,r,r*.85,i+k*9,0x6d6a62,surface.ledge,.3)}
  // A long drop breaks on knobs of rock on its way.
  if(w>11&&far>11)for(const [u,q,r] of [[-1.02,.42,3.3],[.3,.56,3.1],[1.04,.3,3.6]]){const [X,Y,Z,,,W]=way[i+1+floor(q*far)];lump(p,X+u*W/2,Y,Z+(u<1&&u>-1?-.5:.5),r*1.1,r*1.2,i+r*7,0x625f58,surface.ledge,.32,r*1.3)}
 })
}
// Water in white threads that stretch as they fall. A second, thinner veil hangs before
// each long drop. The edges are soft and fray further down.
let running,drifting;
const noise=`float rnd(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),f.x),mix(rnd(i+vec2(0.,1.)),rnd(i+1.),f.x),f.y);}`;
function falling(m,ways){
 const pos=[],way=[],own=[],index=[],v=V(),n=10;
 for(const line of ways)for(const veil of [0,1]){
  let run=0,open=false;
  line.forEach(([x,y,z,ax,az,w,h],j)=>{
   if(j)run+=Math.hypot(x-line[j-1][0],y-line[j-1][1],z-line[j-1][2]);
   const last=line[j+1]?.[6]||0;if(veil&&!h&&!last){open=false;return}
   const wide=w*(veil?1.12:1),front=veil?.5+.09*h:0;
   for(let i=0;i<=n;i++){const u=2*i/n-1;v.set(x+ax*u*wide/2,y,z+az*u*wide/2-(h?front+1.1*(1-u*u)*min(1,h/4):0)).applyMatrix4(m);v.y+=h<4?(.45*cos(9*u+line[0][0])-.35)*(1-h/4)*min(1,w/9):0;pos.push(v.x,v.y,v.z);way.push(u,run,h,wide);own.push(veil,line[0][0])}
   if(open)for(let i=0;i<n;i++){const o=pos.length/3-n-1+i,q=o-n-1;index.push(q,q+1,o+1,q,o+1,o)}
   open=true
  })
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('way',new T.Float32BufferAttribute(way,4));g.setAttribute('own',new T.Float32BufferAttribute(own,2));g.setIndex(index);
 running??=new T.ShaderMaterial({name:'waterfall',side:T.DoubleSide,fog:false,transparent:true,depthWrite:false,
  vertexShader:`attribute vec4 way;attribute vec2 own;varying vec4 at;varying vec2 kind;varying vec3 ray;void main(){at=way;kind=own;ray=position-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`#define LASTING
#include <air>
varying vec4 at;varying vec2 kind;varying vec3 ray;
${noise}
void main(){float t=airState.z,u=at.x,h=at.z,x=u*at.w*.5+kind.x*31.+kind.y,falls=smoothstep(0.,1.5,h),deep=clamp(h/26.,0.,1.),veil=kind.x;
 // Along a brook the pattern drifts; in a fall it stretches with the speed.
 float q=mix(at.y*.3-t*1.5,sqrt(h+1.5)*2.5-t*(2.9+.5*veil),falls),far=clamp(fwidth(x)*1.5,0.,1.);
 x+=.8*(noise(vec2(x*.35,q*.7))-.5);
 float a=noise(vec2(x*.42,q*.6)),b=noise(vec2(x*1.25+5.,q*.95)),c=mix(noise(vec2(x*3.6+9.,q*1.25)),.5,far),body=.42*a+.36*b+.26*c;
 // Rocks in the rim part the water; it closes again on its way down.
 float parted=1.;if(at.w>11.){parted=min(smoothstep(.03,.13,abs(u-.34-.06*b)),smoothstep(.02,.10,abs(u+.42+.05*a)));parted=mix(1.,mix(parted,1.,smoothstep(5.,20.,h)),falls);}
 float edge=1.-abs(u),fray=mix(.10,.42,deep),soft=smoothstep(0.,mix(.10,.30,deep),edge-fray*(1.-smoothstep(.2,.75,body))*.55);
 float white=mix(smoothstep(.44,.64,body)*.8+.1,clamp(.34*smoothstep(.3,.6,body)+h*.16,0.,1.),falls);
 float solid=mix(.9,mix(.96,smoothstep(.30,.52,body)*.8+.2,deep*.9),falls),alpha=soft*parted*mix(solid,smoothstep(.42,.74,body)*.7*smoothstep(1.,7.,h),veil);
 vec3 tone=mix(vec3(.10,.36,.42),mix(vec3(.27,.50,.66),vec3(1.),smoothstep(.24,.66,.42*a+.36*b+.34*c)),clamp(white,0.,1.));
 vec3 n=normalize(vec3(0.,.75,0.)-normalize(vec3(ray.x,0.,ray.z))*.65);
 gl_FragColor=vec4(haze(tone*(lightOn(ray,n)*.74+.1*(1.-airDark.z)),ray),alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
 const mesh=new T.Mesh(g,running);g.computeBoundingSphere();mesh.renderOrder=1;group.add(mesh)
}
// Mist where the water lands: soft clouds that rise, spread and fade.
function vapour(places){
 const g=new T.PlaneGeometry(2,2);
 drifting??=new T.ShaderMaterial({name:'vapour',transparent:true,depthWrite:false,fog:false,
  vertexShader:`uniform vec4 airState;varying vec2 at;varying vec3 ray;varying float life,own;void main(){at=position.xy;vec3 c=instanceMatrix[3].xyz;float r=length(instanceMatrix[0].xyz);own=fract(c.x*.37+c.z*.71);
 float age=fract(airState.z*.11+own);life=smoothstep(0.,.25,age)*smoothstep(1.,.45,age);r*=.6+.9*age;c.y+=r*.9*age;c+=(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*at.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*at.y)*r;
 ray=c-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(c,1.);}`,
  fragmentShader:`#define LASTING
#include <air>
varying vec2 at;varying vec3 ray;varying float life,own;
${noise}
void main(){float d=length(at),a=smoothstep(.95,0.,d+.75*(.6*noise(at*2.1+own*40.+airState.z*.13)+.4*noise(at*4.7-own*17.-airState.z*.2)-.38))*life*.34;
 gl_FragColor=vec4(haze(vec3(.95,.98,1.)*(lightOn(ray,vec3(0.,1.,0.))*.8+.1),ray),a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
 const o=new T.InstancedMesh(g,drifting,places.length);places.forEach((q,i)=>o.setMatrixAt(i,q));o.computeBoundingSphere();o.boundingSphere.radius+=20;o.renderOrder=2;group.add(o)
}
return {axle,snout,mill,sails,lampAt,lighthouse,diner,barn,blooms,cabin,tri,lump,limb,maple,arbour,crown,birch,fir,spruce,white:(p,k)=>spruce(p,k,true),shrub,tuft,boulder,islet,dory,racer,stilts,camper,pale,gorge,brook,ravine,descent,rims,falling,vapour}
})();
