'use strict';
// Snow Peak. Build in a rigid frame at the centre of each landmark so roofs,
// windows and wires stay joined even on the two tightest hairpins.
const summit=(()=>{
 const lift=9264;
 const lodges=new Map([[9910,0],[9932,1],[10112,2],[10492,1],[10514,2],[10748,0]]);
 function frame(s){
  const origin=at(s),a=angles[s],c=cos(a),b=sin(a);
  return (x,y,z)=>V(origin.x+c*x-b*z,origin.y+y,origin.z+b*x+c*z)
 }
 // Box faces batched with the existing section. Positive z faces approaching cars.
 function block(p,x,y,z,w,h,d,color,mat=solid,face=quad){
  const corners=[];
  for(const k of [-1,1])for(const j of [-1,1])for(const i of [-1,1])
   corners.push(p(x+i*w/2,y+j*h/2,z+k*d/2));
  for(const [a,b,c,e] of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[6,7,3,2],[0,1,5,4]])
   face(mat,corners[a],corners[b],corners[c],corners[e],color)
 }
 function lodge(s,kind){
  const point=frame(s),base=[.5,-1.2,.1][kind],x=[17,19,17.5][kind];
  const p=(u,v,w)=>point(x+u,base+v,w);
  const wood=[0x633443,0x483451,0x663643][kind],snow=0xd9d3f6,rail=0x291e3c;
  const h=kind===1?4.7:7.1,z=kind===2?6:5;
  // Retaining wall down to the sea floor, snow shelf, exposed timber.
  block(p,0,-21,0,11,42,2*z+2,0x39314e);
  block(p,0,0,0,11.4,.48,2*z+2.3,snow);
  block(p,0,h/2,0,8,h,2*z,wood);
  for(const side of [-1,1]){
   const g=(v,w)=>p(side*v,h+w,z);
   quad(solid,g(0,0),g(4,0),g(4,0),g(0,2.9),wood);
   quad(solid,p(0,h,-z),p(side*4,h,-z),p(side*4,h,-z),p(0,h+2.9,-z),wood);
   const roof=(u,v,t)=>p(side*u,h+3-.7*u+v,t*(z+.95));
   quad(solid,roof(0,.35,-1),roof(5.2,.35,-1),roof(5.2,.35,1),roof(0,.35,1),snow);
   quad(solid,roof(5.2,0,-1),roof(5.2,.35,-1),roof(5.2,.35,1),roof(5.2,0,1),snow);
   for(const t of [-1,1])quad(solid,roof(0,0,t),roof(5.2,0,t),roof(5.2,.35,t),roof(0,.35,t),snow);
   block(p,side*4.05,h-.68,0,.24,.22,2*z+1.6,rail)
  }
  // Warm attic light, eaves and a contrasting floor beam.
  const diamond=(r,d,c)=>quad(lit,p(-r,h+1,d),p(0,h+1+r,d),p(r,h+1,d),p(0,h+1-r,d),c);
  diamond(.88,z+.04,rail);diamond(.66,z+.06,0xffab79);
  block(p,0,h-.12,z+.14,8.5,.19,.3,rail);
  if(kind!==1)block(p,0,3.35,z+.13,8.5,.29,.26,rail);
  block(p,2.55,h+1.6,-2,1.15,3.8,1.18,rail);
  block(p,2.55,h+3.55,-2,1.4,.28,1.45,snow);
  for(let y=1.92;y<h-1;y+=2.87){
   for(const u of [-2.5,0,2.5]){
    block(p,u,y,z+.03,1.57,1.64,.18,rail);
    for(const dx of [-.35,.35])block(p,u+dx,y,z+.14,.6,1.33,.04,u===0?0xffab79:0xfa886b,lit)
   }
   for(let j=-3;j<=3;j+=2){
    block(p,-4.05,y,j, .16,1.5,1.55,rail);
    block(p,-4.15,y,j,.05,1.18,1.24,j===1&&kind===2?0x4c446a:0xffab79,lit)
   }
   block(p,-4.6,y-1.11,0,1.42,.19,2*z,rail);
   block(p,-5.22,y-.3,0,.11,.11,2*z,snow);
   for(let j=-z;j<=z;j+=2)block(p,-5.22,y-.7,j,.09,.85,.09,rail)
  }
  flare(group,p(-4.3,2,3),4,0xff8844,.48);
  flare(group,p(0,h-2,z+.32),5,0xff9a52,.55)
 }
 // A pair of counterbalanced cars. Endpoints share the same parabola as
 // the cable segments. Only the two cabins move, no per-frame mesh rebuild.
 const height=t=>14+11*t-4*t*(1-t)*2.1;
 function cableway(s){
  const p=frame(s);
  for(const end of [0,1]){
   const x=end?-32:18,y=height(end);
   if(end)block(p,x,y-13,0,10,18,11,0x362944);
   else{
    // Open trestle over the drop with a glazed lift shaft to street level.
    block(p,x,-16,0,9.7,34,10.7,0x3e354f);
    block(p,x,1,0,11,.5,12,0xd1c7ec);
    block(p,x,5.35,0,3.4,8.7,3.8,0x402c4b);
    for(const k of [-1,1]){
     for(const j of [-1,1])block(p,x+k*4,5.35,j*4.5,.57,8.7,.57,0x653c52);
     block(p,x+1.73*k,5.4,0,.08,7.8,1.8,0xfa886b,lit);
     block(p,x+k*.7,5.4,1.95,.58,7.8,.08,0xffab79,lit);
     for(const z of [-4.6,4.6]){
      quad(solid,p(x-4*k,5.6,z),p(x-4*k,6.25,z),p(x+4*k,9.9,z),p(x+4*k,9.25,z),0x6a4561)
     }
    }
    for(const h of [3.8,6.5])block(p,x,h,0,3.75,.28,4.1,0x262039);
    block(p,x,5.7,0,9.6,.38,10,0xa8a0cc);
    block(p,x,1.8,5.45,10,.12,.1,0xffc28a,lit)
   }
   block(p,x,y-4,0,10.8,.65,12,0xcac0ee);
   for(const z of [-5,0,5])block(p,x,y-1.6,z,9,5.5,.4,0x43263e);
   block(p,x,y-1.45,5.22,8,2.5,.12,0xffab79,lit);
   for(let i=-3;i<=3;i+=2)block(p,x+i,y-1.45,5.33,.18,2.6,.15,0x2d233b);
   block(p,x,y+.55,0,11,1.35,12.3,0x722e43);
   block(p,x,y+1.32,0,11.4,.44,12.6,0xcfc9ec);
   block(p,x,y+.34,6.17,10.7,.12,.1,0xffc28a,lit);
   flare(group,p(x,y-1,5.55),6,0xff8844,.55)
  }
  const cars=[];
  for(const side of [-1,1]){
   const z=side*2.7;
   const cable=(t,h)=>p(18-50*t,height(t)+h,z);
   for(let i=0;i<32;i++){
    const a=i/32,b=(i+1)/32;
    quad(lit,cable(a,-.048),cable(b,-.048),cable(b,.048),cable(a,.048),0x241d38)
   }
   // Build each cabin in local coordinates for its moving transform.
   const data={p:[],c:[]};
   const face=(mat,a,b,c,d,hex)=>{
    const tint=new T.Color(hex);
    for(const v of [a,b,c,c,d,a]){data.p.push(v.x,v.y,v.z);data.c.push(tint.r,tint.g,tint.b)}
   };
   const panel=(...args)=>block(V,...args,face);
   panel(0,-.7,0,.15,1.55,.17,0x28213e,lit);
   panel(0,-1.45,0,3.25,.33,2.6,0xffe6ee,lit);
   panel(0,-2.36,0,2.94,1.56,2.3,0x2d2448,lit);
   for(const k of [-1,1]){
    for(const x of [-.68,.68])panel(x,-2.24,k*1.17,1.16,1.04,.04,0xffab79,lit);
    panel(k*1.49,-2.24,0,.04,1.04,1.87,0xfa886b,lit)
   }
   panel(0,-3.22,0,3.02,.92,2.37,side>0?0xde395b:0x249ab0,lit);
   panel(0,-3.74,0,2.65,.18,2.04,0x241e36,lit);
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(data.p,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(data.c,3));
   const car=new T.Mesh(geo,lit);car.rotation.y=-angles[s];group.add(car);cars.push(car)
  }
  const left=p(-32,0,0),right=p(18,0,0),normal=V(-sin(angles[s]),0,cos(angles[s]));
  group.userData.lift={cars,update(time,motion){
   const u=.5+.46*sin(time*.27*motion+.4);
   for(let i=0;i<2;i++){
    const t=i?u:1-u;
    cars[i].position.lerpVectors(right,left,t).addScaledVector(normal,i?2.7:-2.7);
    cars[i].position.y+=height(t)
   }
  }}
 }
 function build(s){
  if(s===lift)cableway(s);
  else if(lodges.has(s))lodge(s,lodges.get(s))
 }
 return {build,lift,lodges}
})();
