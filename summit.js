'use strict';
// Snow Peak. Build in a rigid frame at the centre of each landmark so roofs,
// windows and wires stay joined where the road bends.
const summit=(()=>{
 const lift=7846;
 const lodges=new Map([[7752,0],[7774,1],[7800,2],[7892,1],[7916,0]]);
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
// A chalet of logs, its gable to the road at z=0: a stone foot down to `foot`, balconies
 // with lights, a thick roof of snow with icicles. k tells which.
 const logs=[0x7a4a34,0x5c3c38,0x8a5636],snow=0xf2f5fc,dark=0x33222a;
 function chalet(p,k,foot=-8){
  const {dice,pick}=azure,w=[12.4,14.6,11][k%3],floors=[2,2,3][k%3],d=11,h=3.1*floors,g=1,top=g+h,peak=top+w*.36,col=logs[k%3];
  p.box(0,(foot+g)/2,d/2+.2,w+.5,g-foot,d+.8,0x6a6478,surface.rock);p.box(0,g-.1,-1.3,w+2.6,.3,3.2,0x7a5a44,surface.wood);for(const x of [-w/2-.8,0,w/2+.8])p.box(x,(foot+g)/2,-2.5,.5,g-foot,.5,dark,surface.wood);
  p.box(0,g+h/2,d/2,w,h,d,col,surface.wood);for(const z of [-.01,d+.01])wild.tri(p,[-w/2,top,z],[w/2,top,z],[0,peak,z],col,surface.wood);
  for(const s of [-1,1]){
   // Boards below, snow on top, both far over the walls.
   const f=(u,z,y)=>[s*u,mix(peak+.3,top+.1,u/(w/2))+y,z],e=w/2+1.5;
   p.face(f(0,-2.2,0),f(e,-2.2,0),f(e,d+1.2,0),f(0,d+1.2,0),dark,surface.wood);p.face(f(0,-2.4,.7),f(e+.1,-2.4,.6),f(e+.1,d+1.3,.6),f(0,d+1.3,.7),snow,surface.snow);p.face(f(0,-2.4,.7),f(e+.1,-2.4,.6),f(e+.1,-2.4,.06),f(0,-2.4,.06),0xdfe6f4,surface.snow);p.face(f(e+.1,-2.4,.6),f(e+.1,d+1.3,.6),f(e+.1,d+1.3,.06),f(e+.1,-2.4,.06),0xe6ecf8,surface.snow);
   for(let i=0;i<9;i++){const u=e*(i+.5)/9,q=f(u,-2.35,-.1);p.put('dot',q[0],q[1],q[2],.13,.13,.13,[0xffdf9c,0xff8a6a,0x8ae0ff][k%3===1?i%3:0],lit)}
   for(let i=0;i<7;i++)p.put('cone',s*(e+.05),top+.1-(w/2+1.5-w/2)*.72-.35-.2*dice(k,i),-1.8+1.9*i,.1,-.7-.7*dice(i,k),.1,0xcfe4f4)
  }
  // Windows with shutters, a balcony before each upper floor, and the attic's.
  for(let f=0;f<floors;f++){
   const y=g+1.65+3.1*f,n=k%3===1?4:3;for(let i=0;i<n;i++){const x=(i-(n-1)/2)*w/n;if(!f&&i===(n>>1)){p.box(x,y-.35,-.08,1.4,2.5,.16,dark,surface.wood);p.box(x,y-.1,-.18,.8,1.6,.08,0xffc070,lit);continue}
    p.box(x,y,-.06,1.7,1.6,.14,0xf0e2cc);p.box(x,y,-.14,1.4,1.3,.08,dice(k+i,f)<.85?0xffb45e:0x40324a,lit);p.box(x,y,-.2,.1,1.35,.06,dark);p.box(x,y,-.2,1.45,.1,.06,dark);for(const s of [-1,1])p.box(x+s*1.1,y,-.1,.45,1.6,.1,[0xa83838,0x3a6a5a,0x44609a][k%3],surface.wood)}
   if(f){const b=y-1.75;p.box(0,b,-.9,w+.6,.22,1.8,dark,surface.wood);p.box(0,b+1,-1.75,w+.6,.16,.16,dark,surface.wood);p.box(0,b+1.14,-1.75,w+.6,.14,.26,snow,surface.snow);for(let i=0;i<=12;i++)p.box((i/12-.5)*(w+.4),b+.5,-1.75,.12,1,.1,dark,surface.wood)}
   for(const s of [-1,1])for(let i=0;i<3;i++)p.box(s*(w/2+.02),y,2+3.2*i,.12,1.3,1.4,dice(k+i,f+s+5)<.7?0xffb45e:0x40324a,lit)
  }
  p.box(0,top+.9,-.1,1.7,1.6,.12,0xf0e2cc);p.box(0,top+.9,-.18,1.4,1.3,.08,0xffc87a,lit);p.box(0,top+.9,-.24,.1,1.4,.06,dark);
  p.box(w*.24,peak,d*.6,1.2,3.4,1.2,0x7a7282,surface.rock);p.box(w*.24,peak+1.8,d*.6,1.5,.35,1.5,snow,surface.snow);
  for(const s of [-1,1]){p.box(s*(w/2+.7),g+2.4,-2.3,.34,.46,.34,0xffc070,lit);p.box(s*(w/2+.7),g+1.1,-2.3,.12,2.2,.12,dark)}
 }
 // The chapel above the village: a steeple with a lit bell room and a star.
 function chapel(p){
  p.box(0,-2,6,8.6,6,13,0x6a6478,surface.rock);p.box(0,3.4,6,7.6,5,12,0xf0e6da,surface.plaster);wild.tri(p,[-3.8,5.9,-.02],[3.8,5.9,-.02],[0,10,-.02],0xf0e6da,surface.plaster);
  for(const s of [-1,1]){p.face([s*4.6,5.2,-.8],[s*4.6,5.2,12.8],[0,10.6,12.8],[0,10.6,-.8],snow,surface.snow);for(let i=0;i<3;i++){p.box(s*3.82,3.6,3+3*i,.1,2.4,1,0xffb45e,lit);p.put('drum',s*3.82,4.8,3+3*i,.5,.1,.5,0xffb45e,lit,0,0,PI/2)}}
  p.box(0,7,1.2,3.6,14,3.6,0xf0e6da,surface.plaster);p.box(0,2.2,-.7,1.6,3,.2,0x5a3a2c,surface.wood);p.put('drum',0,8.6,-.65,.9,.1,.9,0xffd08a,lit,0,PI/2);for(let i=0;i<4;i++){const a=i*PI/2;p.box(1.82*sin(a),12.2,1.2+1.82*cos(a),1.5,2.2,.1,0xffc070,lit,a)}
  p.slope(azure.oblong(-2.3,-1.1,2.3,3.5),14,azure.oblong(-.05,1.15,.05,1.25),22,snow,surface.snow);p.put('stem',0,23,1.2,.07,2.4,.07,0xe8b84c);star(p,0,24.6,1.2,.9)
 }
 function star(p,x,y,z,r,c=0xffe08a){for(const s of [-1,1])for(let i=0;i<10;i++){const [a,b]=[i,i+1].map(j=>PI/2+j*PI/5),f=(t,q)=>[x+q*cos(t),y+q*sin(t),z];p.face([x,y,z+s*r*.25],f(a,i%2?r*.45:r),f(b,i%2?r:r*.45),f(b,i%2?r:r*.45),c,lit)}}
 // A spruce under snow, wound with lights and a star on top.
 function feast(p,k){
  wild.spruce(p,k,true);for(let i=0;i<54;i++){const t=(i+.5)/54,a=i*.72+k,r=2.75*(1-t)**.85+.25;p.put('dot',r*cos(a),1.9+9.6*t,r*sin(a),.16,.16,.16,[0xffd890,0xff6a5a,0x7ae0ff,0xffd890,0x8aff9a][i%5],lit)}star(p,0,12.3,0,.95)
 }
 // A rock with a cap of snow, a bank of snow, and who stands in it.
 function rock(p,k){wild.lump(p,0,.5,0,1.8,1.7,k,[0x7a7686,0x6a6878][k%2],surface.rock,.4,1.5,1,0);wild.lump(p,.05,1.35,0,1.45,.9,k+3,snow,surface.snow,.3,1.2,1,1.05);wild.lump(p,2,0,.5,.9,.8,k+9,0x6e6a7a,surface.rock,.4,.8,0,0);wild.lump(p,2,.45,.5,.75,.5,k+11,snow,surface.snow,.3,.65,0,.35)}
 const bank=(p,k)=>{wild.lump(p,0,0,0,2.7,.95,k,snow,surface.snow,.3,1.1,1,0);wild.lump(p,2.2,-.1,.4,1.7,.7,k+5,0xe4eaf6,surface.snow,.3,.9,0,0)};
 function snowman(p,k){
  for(const [y,r] of [[.55,.72],[1.5,.52],[2.2,.36]])p.put('ball',0,y,0,r,r,r,snow,surface.snow);p.put('cone',0,2.2,-.5,.07,.5,.07,0xf08030,surface.plain,0,-PI/2);p.put('drum',0,1.86,0,.4,.16,.4,[0xd8403a,0x3a80c0][k%2]);p.put('drum',0,2.55,0,.42,.05,.42,0x22202c);p.put('drum',0,2.76,0,.27,.42,.27,0x22202c);
  for(const s of [-1,1]){p.put('dot',s*.12,2.3,-.33,.05,.05,.05,0x181820);wild.limb(p,[[s*.4,1.6,0,.04],[s*1.1,2+.2*(k%2),0,.02]],0x4a3428,3)}for(const y of [1.3,1.6])p.put('dot',0,y,-.52,.05,.05,.05,0x181820)
 }
 function skier(p,k){azure.person(p,k);for(const s of [-1,1]){p.box(s*.16,.05,-.1,.12,.05,1.9,[0xf04a4a,0x3a9ae0,0xf4c040][k%3]);wild.limb(p,[[s*.42,1.05,-.25,.02],[s*.5,0,.35,.02]],0xd8d8e0,3)}}
 // An arch of old ice over the road, lit from inside: its front to the player, 15 m
 // to either side and 17 m high at its lowest.
 function iceArch(p){
  const n=17,{dice}=azure,f=(a,r)=>[(15.5+r)*cos(a),16.5*sin(a)+r*sin(a),0];
  for(let i=0;i<=n;i++){
   const a=PI*i/n,low=1-sin(a),[x,y]=f(a,2.6+1.6*low);wild.lump(p,x,y-.4,0,3.6+2.6*low+dice(i,1),3.4+1.8*low,i,[0xe4f6ff,0xcdeafa,0xf2fbff][i%3],surface.snow,.36,4.2+3*low+1.5*dice(i,2));
   if(i&&i<n){const [u,v]=f(a,-.1);for(const [z,k] of [[-3.4,1],[0,.8],[3,1]])p.put('dot',u,v,z-low*2,.42,1.5*k,.42,i%2?0x3ab8f0:0x7a96ff,lit,0,0,a-PI/2+.3*dice(i,z)-.15);for(const [e,c] of [[1.4,0x46b8f0],[3.6,0x2f7ad0],[5.2,0x6a78e8]]){const b=a+.12*dice(i,e),[x,y]=f(b,e+low);p.put('dot',x,y-.4,(e>5?-2.1:-2.6)-2.8*low-dice(e,i),.24,1.1+.9*dice(i,e),.24,c,lit,0,.5,b-PI/2+.9*dice(e,i+3)-.45)}if(low<.8)wild.lump(p,x,y+2.6,.4,3.2,1.2,i+40,snow,surface.snow,.3,3.6,0)}
   // Icicles, short over the lanes.
   for(let j=0;j<4;j++){const b=a+(j-1.5)*.05,q=f(b,-.4),long=(.9+2.2*dice(i,j+9))*(.45+.6*low);if(b>.25&&b<PI-.25)p.put('cone',q[0],q[1]-long/2,(j-1.5)*1.3,.26,-long,.26,0xd8f2ff)}
  }
  for(const s of [-1,1])for(let i=0;i<9;i++){const a=i*2.4,r=1.2+1.9*sqrt(i),h=5.4-1.35*sqrt(i);p.put('dot',s*(21+r*cos(a)),h*.35,-3+r*sin(a)*1.3,.5+.08*h,h,.5+.08*h,[0x6adcff,0x8aa8ff,0xb4f0ff][i%3],i%3?surface.plain:lit,a,.18*cos(a),.2*sin(a))}
 }
 // A bowl of fire on a stand, and its flame.
 const bowl=p=>{p.put('drum',0,.15,0,.7,.3,.7,0x4a4658);p.put('post',0,.8,0,.16,1.4,.16,0x3a3648);p.put('cone',0,1.6,0,.75,-.7,.75,0x4a4658);p.put('drum',0,1.96,0,.62,.08,.62,0xffa040,lit)};
 const flame=(p,k)=>{for(let i=0;i<6;i++){const a=i*1.05;p.put('dot',.34*cos(a),2.3+.12*(i%3),.34*sin(a),.2,.5+.16*(i%3),.2,[0xff5a14,0xff7a1c][i%2],lit,i)}p.put('dot',0,2.7,0,.26,1.05,.26,0xffa030,lit,k);p.put('dot',0,2.3,0,.4,.4,.4,0xffd880,lit)};
 const flicker='float f=max(0.,transformed.y-2.);transformed.y+=f*(.22*sin(t*9.)+.14*sin(t*15.3));transformed.xz+=f*.13*vec2(sin(t*5.7),cos(t*6.9));';
 // The observatory beyond the finish: a round house of stone under a ribbed dome whose
 // slit stands open, with a smaller dome, a stair with lamps and a mast.
 function observatory(p){
  const stone=0xb4aecb,pale=0xe6e2f2,n=24,ring=(r,y,h,c,made=surface.plain)=>p.put('tube',0,y,0,r,h,r,c,made);
  p.put('drum',0,-24,0,33,48,33,0x5a5470,surface.rock);
  // It stands on a crag of its own, above the trees.
  for(let i=0;i<22;i++){const a=i*2*PI/22,k=azure.dice(i,3),x=(33+3*k)*cos(a),z=(33+3*k)*sin(a);p.put('bud',x,-13+3*k,z,6.5,11+4*k,6.5,[0x5a5470,0x676180,0x4e4862][i%3],surface.rock,i);p.put('bud',x,-2.6+6*k,z,5,1.7,5,pale,surface.snow,i)}
  p.put('drum',0,.3,0,34,.6,34,pale,surface.snow);for(let i=0;i<40;i++){const a=i*PI/20;p.put('stem',33*cos(a),1.2,33*sin(a),.09,1.5,.09,0x3a3650);if(i%4===0)p.put('ball',33*cos(a),2.3,33*sin(a),.36,.4,.36,0xffd08a,lit)}ring(33,1.9,.12,0x3a3650);
  p.put('drum',0,8,0,21,16,21,stone,surface.plaster);p.put('drum',0,16.6,0,22.4,1.2,22.4,pale,surface.plaster);ring(22.5,15.8,.4,0xffb868,lit);ring(21.3,.9,1.2,0x7a7490,surface.rock);
  for(let i=0;i<n;i++){const a=(i+.5)*2*PI/n,c=cos(a),s=sin(a);p.box(21.1*s,8,21.1*c,1.3,15,.9,pale,surface.plaster,a);const b=i*2*PI/n;for(const [y,h] of [[4.4,3.8],[11.2,4.6]]){p.box(21*sin(b),y,21*cos(b),2.7,h,.3,0xffb45e,lit,b);p.box(21.15*sin(b),y,21.15*cos(b),.16,h,.2,0x3a3650,surface.plain,b);p.box(21.15*sin(b),y+.4,21.15*cos(b),2.7,.16,.2,0x3a3650,surface.plain,b)}}
  // The dome in strips; the one that looks over the road is open.
  const R=20.6,m=9,q=(i,j)=>{const a=i*2*PI/n,e=j*PI/2/m;return [R*cos(e)*sin(a),17.2+R*sin(e),R*cos(e)*cos(a)]},open=n/2-5;
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)if(!(abs(i-open)<1&&j>0))p.face(q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1),(i+j)%2?0xe2e2f0:0xd0d0e4,surface.plaster);
  for(let i=0;i<n;i+=2)for(let j=0;j<m;j++){const [a,b]=[q(i,j),q(i,j+1)].map(v=>[v[0]*1.012,17.2+(v[1]-17.2)*1.012,v[2]*1.012]);metro.rod(p,a,b,.38,i%4?0x9a96b4:0x79dfff,i%4?solid:lit)}
  p.put('ball',0,22,0,15,13,15,0x2a5a58,lit);p.put('tube',0,17.6,0,20.9,.7,20.9,0x58ffa0,lit);
  {const a=(open+.5)*2*PI/n,e=.72,o=[cos(e)*sin(a),sin(e),cos(e)*cos(a)];metro.rod(p,[o[0]*8,18+o[1]*8,o[2]*8],[o[0]*24,18+o[1]*24,o[2]*24],4,0xf4f2fa);metro.rod(p,[o[0]*23.6,18+o[1]*23.6,o[2]*23.6],[o[0]*24.4,18+o[1]*24.4,o[2]*24.4],4.4,0x3a3650);metro.rod(p,[o[0]*24.2,18+o[1]*24.2,o[2]*24.2],[o[0]*24.6,18+o[1]*24.6,o[2]*24.6],3.2,0x9affc8,lit)}
  p.put('drum',-27,4,-12,8,8,8,stone,surface.plaster);p.put('tube',-27,8.2,-12,8.3,.5,8.3,0xffb868,lit);p.put('dome',-27,8.4,-12,8,7.6,8,0xdadaea,surface.plaster);for(let i=0;i<7;i++)p.box(-27+8*sin(i*.9),4.2,-12+8*cos(i*.9),1.8,3,.3,0xffb45e,lit,i*.9);
  p.put('stem',26,24,14,.5,48,.5,0x4a4660);for(let y=8;y<46;y+=8)p.box(26,y,14,2.4,.2,.2,0x4a4660);p.put('ball',26,48.6,14,1,1.2,1,0xff2448,lit)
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
  group.userData.lift={cars,update(time){
   const u=.5+.46*sin(time*.27+.4);
   for(let i=0;i<2;i++){
    const t=i?u:1-u;
    cars[i].position.lerpVectors(right,left,t).addScaledVector(normal,i?2.7:-2.7);
    cars[i].position.y+=height(t)
   }
  }}
 }
 function build(s){
  if(s===lift)cableway(s)
 }
 return {build,lift,lodges,chalet,chapel,star,feast,rock,bank,snowman,skier,iceArch,bowl,flame,flicker,observatory}
})();
