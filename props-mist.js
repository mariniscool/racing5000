'use strict';
// What Mist Valley is built from: giant trees, ferns, the waterfall, the red
// bridge and the temple. Models draw with the pen of props-azure.js.
const mist=(()=>{
const {dice,pick}=azure,moss=[0x5f8a3a,0x73a045,0x4d7734],stones=[0x7f8272,0x8f917e,0x6d7164,0x9a9a86],leaves=[0x3f7a38,0x4f8f42,0x316633,0x5f9c4a];
const vermilion=0xc8402a,dark=0x3a2622,gold=0xe8b84c;
// A giant tree, some 45 m high, with roots like walls; k from 3 up is a lighter
// one for further away.
function giant(p,k){
 const plain=k>2,n=plain?6:10,h=40+9*dice(k,1),bark=[0x75503c,0x835c44,0x674636],r=2.1+.4*dice(k,2),rings=[[-3,1.9],[1,1.45],[5,1.1],[h*.45,.85],[h*.97,.24]];
 const at=(i,j)=>{const [y,f]=rings[i],a=2*PI*j/n,ridge=i<3?1+(j%2?-.13:.2)*(3-i)/2:1;return [r*f*ridge*cos(a),y,r*f*ridge*sin(a)]};
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++)p.face(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j),bark[(j+k)%3],surface.bark);
 if(!plain)for(let i=0;i<5;i++){const a=i*1.26+k,c=cos(a),s=sin(a),l=4.4+1.8*dice(k,i+3);p.face([r*.7*c,4.6,r*.7*s],[l*c-.35*s,-1,l*s+.35*c],[r*.9*c-.6*s,-1,r*.9*s+.6*c],[r*.7*c,4.6,r*.7*s],bark[i%3],surface.bark);p.face([r*.7*c,4.6,r*.7*s],[l*c-.35*s,-1,l*s+.35*c],[r*.9*c+.6*s,-1,r*.9*s-.6*c],[r*.7*c,4.6,r*.7*s],bark[(i+1)%3],surface.bark);if(i%2)p.put('bud',1.7*r*c,.4,1.7*r*s,1.1,.5,1.1,moss[i%3],surface.leaf)}
 // Boughs in whorls down to the middle of the trunk, sprays all along them, drooping under
 // their own weight.
 const whorls=plain?17:21,step=plain?2.1:1.6,c=new T.Color(),way=V();
 for(let i=0;i<whorls;i++){
  const t=i/whorls,y=h*(.4+.6*t**.9),l=8.4*(1-t)**.75+1.2,m=Math.round((plain?5:5.5)+2.5*(1-t));
  for(let j=0;j<m;j++){
   const a=i*2.4+k+(j+.6*dice(i,j+k))*2*PI/m,long=l*(.72+.42*dice(k+i,j)),u=cos(a),v=sin(a),n=Math.ceil(long/step);if(!plain&&i<9)p.put('stem',.3*long*u,y-.06*long,.3*long*v,.05+.02*long,.6*long,.05+.02*long,bark[0],surface.bark,-a,0,PI/2+.2);
   for(let o=0;o<n;o++){
    // Toward its tip a bough gets narrower; its sprays stand to the left and right of it.
    const q=long-(o+.45)*step,side=o?(o%2?1:-1)*(.35+.22*o)*min(1,step/2):0,wide=(plain?3.5:2.7)*(.86+.28*dice(i+k,j+o*9))*(.72+.28*(1-t));if(q<.6)break;
    spray(p.q(q*u-side*v,y-.012*q*q-.12*q+.5*dice(j,o+i),q*v+side*u),way.set(u-.4*side*v,.78,v+.4*side*u).applyMatrix3(leafWay.setFromMatrix4(p.m)).normalize(),wide,c.set(leaves[(i+j+k)%4]).multiplyScalar((1-.07*o)*(.9+.2*dice(k+i,j+o*7))),surface.spruce)
   }
  }
 }
 spray(p.q(0,h+1,0),way.set(0,1,0),2.6,c.set(leaves[k%4]),surface.spruce)
}
function fern(p,k){for(let i=0;i<8;i++){const a=i*.785+.3*dice(k,i),r=1.1+.5*dice(k,i+9),c=cos(a),s=sin(a),f=(t,w,y)=>[r*t*c-w*s,y,r*t*s+w*c];p.face(f(.1,0,0),f(.55,.2,.75),f(1,0,.5),f(.55,-.2,.75),[0x5f9c3e,0x78b04a,0x4b8a38][(i+k)%3],surface.leaf)}}
function stone(p,k){p.put('bud',0,.4,0,1.7,1.2,1.4,pick(stones,k),surface.moss,k);p.put('bud',.1,1.05,0,1.35,.65,1.1,moss[k%3],surface.leaf,k);p.put('bud',1.6,.1,.6,.8,.6,.7,pick(stones,k,2),surface.moss,k)}
function shrooms(p,k){for(let i=0;i<4;i++){const x=.8*cos(i*1.9+k),z=.7*sin(i*1.9+k),h=.5+.9*dice(k,i);p.put('stem',x,h/2,z,.12+.06*h,h,.12+.06*h,0xf2e8d4,surface.plain);p.put('bud',x,h,z,.34+.4*h,.2+.2*h,.34+.4*h,[0xd8432f,0xe07a34,0xd8432f][k%3],surface.plain)}}
// Low flowers for a meadow.
function meadow(p,k){const c=[[0x8a62c8,0xa27ad8],[0xe2453a,0xf0643c],[0xf4c63a,0xfff2d0]][k%3];for(let i=0;i<7;i++){const a=i*2.4,r=.45*sqrt(i);p.put('dot',r*cos(a)*1.5,.42+.2*dice(k,i),r*sin(a)*1.5,.17,k%3?.14:.4,.17,c[i%2],surface.plain)}p.put('bud',0,.08,0,1.7,.24,1.7,0x6f9440,surface.tuft)}
// A giant that fell across the road, from x0 to x1 with its middle at height y.
function fallen(p,x0,x1,y0,y1,r=2.7){
 const n=12,m=9,at=(i,j)=>{const t=i/n,a=2*PI*j/m,q=r*(1-.28*t)*(j%2?.93:1.06);return [mix(x0,x1,t),mix(y0,y1,t)+q*sin(a)+1.2*sin(PI*t),q*cos(a)+1.4*sin(t*4)]};
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const up=j>=1&&j<4;p.face(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j),up?moss[(i+j)%3]:[0x7a4a32,0x8a563a,0x6c4430][(i+j)%3],up?surface.grass:surface.bark)}
 for(let i=1;i<n;i++){const [x,y,z]=at(i,2);if(i%2)fernAt(p,x,y,z,i);if(i%3===1)for(let j=0;j<4;j++){const l=2+2.6*dice(i,j),[u,,w]=at(i,j%2?4:0);p.face([u+j*.5,y-r,w],[u+j*.5+.28,y-r,w],[u+j*.5+.18,y-r-l*.55,w],[u+j*.5+.1,y-r-l*.55,w],moss[j%3],surface.leaf)}}
}
const fernAt=(p,x,y,z,k)=>{for(let i=0;i<6;i++){const a=i*1.05+k,c=cos(a),s=sin(a);p.face([x,y-.1,z],[x+.7*c-.2*s,y+.7,z+.7*s+.2*c],[x+1.3*c,y+.4,z+1.3*s],[x+.7*c+.2*s,y+.7,z+.7*s-.2*c],[0x5f9c3e,0x78b04a][i%2],surface.leaf)}};
// A gate of the red bridge over a road w metres to each side, h high.
function gate(p,w,h){
 for(const d of [-1,1]){
  p.box(d*w,h/2-7,0,1.7,h+14,2,vermilion);for(const y of [-.2,h*.42,h-1.6])p.box(d*w,y,0,2.2,.7,2.5,dark);p.box(d*w,-9,0,3.6,9,4.4,stones[1],surface.moss);
  p.box(d*(w-1.5),h*.3,-.2,.9,1.5,.9,dark);p.box(d*(w-1.5),h*.3,-.2,.74,1.1,1,0xffd48a,lit);p.box(d*(w-1.2),h*.3+1,-.2,1.5,.16,.3,dark)
 }
 p.box(0,h*.62,0,2*w+2.6,1.2,1.3,vermilion);p.box(0,h*.62+2.6,0,1.5,4,.8,vermilion);p.box(0,h*.62+2.7,-.5,2.6,3.2,.3,dark);p.box(0,h*.62+2.7,-.7,1.9,2.5,.1,gold);
 // The top beam curves up toward its ends.
 for(let i=-4;i<4;i++){const f=x=>h+.0085*(x*8/w)**2*w/3,a=i*(w+2.6)/4,b=(i+1)*(w+2.6)/4;for(const [y,t,z,c] of [[-1.2,1.3,.8,vermilion],[.1,.55,1.25,dark]]){const q=(x,u,v)=>[x,f(x)+y+u*t,v*z];p.face(q(a,0,-1),q(b,0,-1),q(b,1,-1),q(a,1,-1),c,surface.plain);p.face(q(a,0,1),q(b,0,1),q(b,1,1),q(a,1,1),c,surface.plain);p.face(q(a,1,-1),q(b,1,-1),q(b,1,1),q(a,1,1),c,surface.plain);p.face(q(a,0,-1),q(b,0,-1),q(b,0,1),q(a,0,1),c,surface.plain)}}
}
// One of many red gates over a road w metres to each side, h high; its frame looks at
// the player.
function arch(p,w,h){
 for(const d of [-1,1]){p.put('post',d*w,h/2-4,0,.62,h+8,.62,vermilion,surface.plain);p.put('post',d*w,.3,0,.85,2.2,.85,dark,surface.plain)}
 p.box(0,h*.8,0,2*w+2.4,.75,.6,vermilion);p.box(0,h*.9,0,1.1,1.6,.5,dark);p.box(0,h*.9,-.3,.7,1.1,.1,gold);
 for(let i=-3;i<3;i++){const f=x=>h+1.1*abs(x/(w+2.4))**2.4,a=i*(w+2.4)/3,b=(i+1)*(w+2.4)/3;for(const [y,t,z,c] of [[-.75,.85,.5,vermilion],[.1,.45,.85,dark]]){const q=(x,u,v)=>[x,f(x)+y+u*t,v*z];p.face(q(a,0,-1),q(b,0,-1),q(b,1,-1),q(a,1,-1),c,surface.plain);p.face(q(a,0,1),q(b,0,1),q(b,1,1),q(a,1,1),c,surface.plain);p.face(q(a,1,-1),q(b,1,-1),q(b,1,1),q(a,1,1),c,surface.plain);p.face(q(a,0,-1),q(b,0,-1),q(b,0,1),q(a,0,1),c,surface.plain)}}
}
// A tree in blossom, some 10 m high, on a crooked trunk.
function blossom(p,k){
 const pink=[0xffbcd8,0xffd8ea,0xf59cc4,0xffe8f4],bark=[0x4c3830,0x5a4338];
 const limb=(a,b,r,q)=>{for(let j=0;j<5;j++){const f=(o,r,j)=>[o[0]+r*cos(j*1.2566),o[1],o[2]+r*sin(j*1.2566)];p.face(f(a,r,j),f(a,r,j+1),f(b,q,j+1),f(b,q,j),bark[j%2],surface.bark)}};
 const lean=.9*(dice(k,1)-.5),knee=[lean,2.1,.6*(dice(k,2)-.5)],fork=[lean*.2,3.9,0];limb([0,-1.4,0],knee,.5,.36);limb(knee,fork,.36,.3);
 for(let i=0;i<5;i++){
  const a=i*1.2566+k+.5*dice(k,i+3),r=2.7+1.1*dice(k,i+9),y=5.4+1.5*dice(k,i+15),x=r*cos(a),z=r*sin(a),w=2.1+.7*dice(k,i+21);
  limb(fork,[x*.8,y-.3,z*.8],.2,.07);p.put('bud',x,y,z,w,1.35+.4*dice(k,i+27),w,pink[(i+k)%4],surface.petals,a);
  if(i%2)p.put('bud',x*1.45,y-1.1,z*1.45,1.25,.8,1.25,pink[(i+k+1)%4],surface.petals,a)
 }
 p.put('bud',.3,7.7,0,2.7,1.6,2.6,pink[(k+1)%4],surface.petals,k);p.put('bud',-.5,8.9,.4,1.6,1,1.5,pink[(k+3)%4],surface.petals,k)
}
// An old one that leans over the road along +x: its blossom hangs 6 m above it.
function bower(p,k){
 const pink=[0xffbcd8,0xffd8ea,0xf59cc4,0xffe8f4],wind=dice(k,1)-.5,fork=[.9,3.7,.4*wind,.4];
 wild.limb(p,[[0,-1.6,0,.72],[.2,.8,0,.5],fork],0x7c5e50,7);
 for(const [x,y,z,r] of [[3.4,7.2,-1.4,.17],[6.2,8.5,.9,.08],[2,7.8,3,.14],[-1.4,7.2,1.4,.15],[-.8,7.9,-2.6,.13],[1,9.6,0,.12]])wild.limb(p,[fork,[mix(fork[0],x,.45),mix(fork[1],y,.55),z*.4,mix(.36,r,.6)],[x,y,z,r]],0x6e5246,5);
 [[3.1,8.1,-2.7,2.2],[3.9,8.3,2.2,2.1],[6.1,8.8,-.7,2],[7.6,8.2,1.4,1.5],[6,8,-3.4,1.5],[1.1,10,.1,2.4],[-2.2,8,1.9,2],[-1.6,7.9,-2.5,2.1],[.5,8.2,3.6,1.9],[3.4,9.9,.3,1.9]]
  .forEach(([x,y,z,r],i)=>p.put('bud',x,y+.5*(dice(k,i+30)-.5),z+wind,r*1.25,r*.8,r*1.25,pink[(i+k)%4],surface.petals,i+k))
}
// A stone tower of the temple, in tiers that shrink, some 24 m high.
// Every side has a calm face near the top.
function prasat(p,k,w=7,y0=0,tiers=6){
 let y=y0;
 for(let i=0;i<tiers;i++){
  const r=w*(1-.13*i),h=i?3.1-.18*i:4.6,c=pick(stones,k,i);p.box(0,y+h/2,0,2*r,h,2*r,c,surface.moss);p.box(0,y+h/2,0,2*r*.7,h,2*r*1.14,pick(stones,k,i+9),surface.moss);p.box(0,y+h/2,0,2*r*1.14,h,2*r*.7,pick(stones,k,i+9),surface.moss);
  p.box(0,y+h-.25,0,2*r*1.09,.5,2*r*1.09,0xa8a894,surface.moss);
  for(let j=0;j<4;j++)if(dice(k,i*4+j)<.7){const a=j*PI/2;p.put('bud',r*1.05*cos(a)+r*.4*sin(a),y+h+.1,r*1.05*sin(a)+r*.4*cos(a),1.5,.7,1.5,moss[(i+j)%3],surface.leaf)}
  if(i===2)for(let j=0;j<4;j++){
   // Brow, nose, lips and half-closed eyes.
   const a=j*PI/2,q=r*1.16,f=(x,u,z,W,H,D,col)=>p.box(x*cos(a)+(q+z)*sin(a),y+u,-x*sin(a)+(q+z)*cos(a),W,H,D,col,surface.moss,a);
   f(0,1.4,0,r*1.05,4.6,1,0x9a9a86);f(0,2.7,.55,r*.95,.4,.5,0x84866f);f(0,1.6,.75,.75,1.9,.8,0xa6a690);f(0,.15,.55,r*.5,.32,.5,0x84866f);f(0,-.25,.5,r*.44,.3,.4,0xa6a690);for(const e of [-1,1])f(e*r*.27,2.05,.55,r*.26,.3,.35,0x6d7164),f(e*r*.58,1.3,-.2,.5,2.6,.8,0x8f917e)
  }
  y+=h
 }
 p.put('cone',0,y+1.4,0,w*.32,2.8,w*.32,0xa8a894,surface.moss)
}
// Roots of a tree that sits on the stones: from [x, y, z] down in bends.
function roots(p,x,y,z,k,n=6){
 for(let i=0;i<n;i++){let a=[x+(i-n/2)*.9,y,z];for(let j=0;j<6;j++){const b=[a[0]+1.5*dice(k+i,j)-.75+(i-n/2)*.16,a[1]-y*.18,a[2]+(j===5?.4:-.05)],w=.34-.04*j;p.face([a[0]-w,a[1],a[2]],[a[0]+w,a[1],a[2]],[b[0]+w,b[1],b[2]],[b[0]-w,b[1],b[2]],0x8c7a58,surface.wood);p.face([a[0]-w,a[1],a[2]],[a[0],a[1],a[2]-w],[b[0],b[1],b[2]-w],[b[0]-w,b[1],b[2]],0x75644a,surface.wood);p.face([a[0]+w,a[1],a[2]],[a[0],a[1],a[2]-w],[b[0],b[1],b[2]-w],[b[0]+w,b[1],b[2]],0x9c8a66,surface.wood);a=b}}
}
function column(p,k){const h=3+6*dice(k,1);p.box(0,.3,0,2,1.4,2,stones[k%4],surface.moss);p.put('tube',0,h/2,0,.72,h,.72,stones[(k+1)%4],surface.moss);if(k%2)p.box(0,h+.3,0,2,.7,2,stones[(k+2)%4],surface.moss);p.put('bud',.3,h+(k%2?.7:.1),0,.9,.4,.9,moss[k%3],surface.leaf);if(k%3===0){p.put('tube',2.6,.5,1,.7,3.6,.7,stones[k%4],surface.moss,.4,PI/2)}}
// A stone lantern.
function lantern(p){p.box(0,.2,0,1.1,.6,1.1,stones[1],surface.moss);p.box(0,1.1,0,.42,1.5,.42,stones[3],surface.moss);p.box(0,2,0,.95,.2,.95,stones[1],surface.moss);p.box(0,2.45,0,.62,.7,.62,0xffce7e,lit);for(const x of [-1,1])for(const z of [-1,1])p.box(x*.33,2.45,z*.33,.12,.72,.12,stones[0],surface.moss);p.put('cone',0,3.1,0,.95,.65,.95,stones[2],surface.moss)}
// A rainbow in the spray, r metres wide, as light that is added to what is behind.
function rainbow(r){
 const at=[],hue=[],bands=[[.5,.1,.08],[.5,.27,.06],[.46,.42,.08],[.12,.42,.14],[.08,.26,.5],[.26,.1,.46]],n=36,w=r*.028;
 for(let b=0;b<6;b++)for(let i=0;i<n;i++){const q=(i,o)=>{const a=PI*i/n,d=r-w*(b+o);return [d*cos(a),d*sin(a),0]},c=i=>bands[b].map(v=>v*.42*sin(PI*i/n)**.6);for(const [j,o] of [[i,0],[i+1,0],[i+1,1],[i+1,1],[i,1],[i,0]]){at.push(...q(j,o));hue.push(...c(j))}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('color',new T.Float32BufferAttribute(hue,3));
 return new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false,...added}))
}
// Basalt: a row of six-sided pillars from x0 to x1 with their tops round y and
// their feet at foot, between z and z + deep.
function pillars(p,k,x0,x1,z,deep,y,foot,r=4.2){
 let i=0;for(let row=0;row*r*1.5<=deep;row++)for(let x=x0+(row%2)*r*.87;x<=x1;x+=r*1.74){i++;const top=y+(dice(k,i)-.6)*r*1.3+row*1.2,h=top-foot;p.put('post',x,foot+h/2,z+row*r*1.5,r,h,r,[0x4c5150,0x5b605c,0x42474a,0x676b62][floor(4*dice(k,i+99))],surface.moss);p.put('post',x,top+.1,z+row*r*1.5,r*.98,.9,r*.98,moss[i%3],surface.grass)}
}
// Water flies out from each shelf toward -z. Sample the arc in time, so
// the first metres turn smoothly from the pool into the vertical drop.
function cascades(frame,shelves){
 const ways=[],clouds=[];
 for(const [w,y,foot,z] of shelves){
  const reach=.96*sqrt(y-foot),lip=z-2;
  for(const [x,width] of [[-.27*w,.55*w],[.23*w,.51*w]]){
   const line=[[x,y,z+8,1,0,width,0]];
   for(let i=0;i<=8;i++){
    const t=i/8,h=(y-foot)*t*t;
    line.push([x,y-h,lip-reach*t,1,0,width*(1+.32*t),h])
   }
   ways.push(line)
  }
  for(let i=0;i<24;i++){
   const r=(.11*w+2)*(.7+.9*dice(i,y));
   clouds.push(frame.clone().multiply(new T.Matrix4().makeScale(r,r,r).setPosition(
    1.3*w*(dice(i,foot)-.5),foot+.45*r,lip-reach-3*dice(y,i))))
  }
 }
 wild.falling(frame,ways);wild.vapour(clouds)
}
// A water lily, and the leaves round it.
function lily(p,k){for(let i=0;i<6;i++){const a=i*2.4+k,r=1.5*sqrt(i);const x=r*cos(a),z=r*sin(a),q=.8+.4*dice(k,i),f=j=>[x+q*cos(j*PI/3),.05+.01*i,z+q*sin(j*PI/3)];for(const j of [0,3])p.face(f(j),f(j+1),f(j+2),f(j+3),[0x5c9a4a,0x6faa52,0x4b8642][i%3],surface.leaf)}for(let i=0;i<5;i++){const a=i*1.257;p.put('dot',.26*cos(a),.3,.26*sin(a),.2,.3,.2,k%2?0xf6a8c8:0xfff4f0)}p.put('dot',0,.35,0,.14,.24,.14,0xf4c63a)}
// The foot of the fallen giant: a wheel of roots that stands on its edge.
function rootplate(p,x,y,r){
 p.put('bud',x,y,0,1.6,r*.62,r*.62,0x5a3c2a,surface.moss);
 for(let i=0;i<15;i++){const a=i*2*PI/15,c=cos(a),s=sin(a),l=r*(.8+.45*dice(i,5)),w=.55;for(const [u,v,col] of [[.8,0,0x7a4a32],[-.8,0,0x6c4430],[0,w,0x8a563a],[0,-w,0x633d2b]])p.face([x+u-.6,y+1.2*s*r*.3-v*c,1.2*c*r*.3+v*s],[x+.6*u,y+l*.7*s-v*c*.5,l*.7*c+v*s*.5],[x+1.6*dice(i,2)-.3,y+l*s,l*c],[x+u+.4,y+1.2*s*r*.3+v*c,1.2*c*r*.3-v*s],col,surface.bark)}
}
// A wind turbine and its rotor, that turns round the origin.
const hub=46;
function mast(p){for(let i=0;i<4;i++){const y=i*hub/4,r=2-.32*i;for(let j=0;j<10;j++){const f=(y,r,j)=>[r*cos(j*PI/5),y,r*sin(j*PI/5)];p.face(f(y,r,j),f(y,r,j+1),f(y+hub/4,r-.32,j+1),f(y+hub/4,r-.32,j),i===3&&j%2?0xe8ecee:0xf6f7f5,surface.plain)}}p.box(0,hub,.4,2.2,2.2,6.4,0xf6f7f5);p.box(0,hub,3.7,1.8,1.8,.3,0xd8452f)}
function rotor(p){p.put('bud',0,0,0,1.3,1.3,1.5,0xf6f7f5);for(let i=0;i<3;i++){const a=i*2*PI/3,f=(x,y,z)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z];for(const [y,y2,z,w,w2,c] of [[1,6,0,.5,1.1,0xf6f7f5],[6,19,0,1.1,.6,0xf6f7f5],[19,23,0,.6,.15,0xd8452f]])p.face(f(-w*.4,y,z+.3),f(w,y,z-.2),f(w2,y2,z-.1),f(-w2*.4,y2,z+.1),c,surface.plain)}}
return {hub,mast,rotor,pillars,cascades,lily,rootplate,giant,fern,stone,shrooms,meadow,fallen,gate,arch,blossom,bower,prasat,roots,column,lantern,rainbow,moss,stones,vermilion}
})();
