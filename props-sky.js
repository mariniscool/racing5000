'use strict';
// What Sky Road is built from: the moon gate in the snow, bridges like the eye of a needle, the
// harbour of the airships, the hands of stone, what the wind turns on the ridge, and the ring of
// the sun. Models draw with the pen of props-azure.js: x along the street, y up, z away from it.
const aloft=(()=>{
const {dice,pick,oblong}=azure,{rod}=metro,timber=0x3c2838,snow=0xeef2fc,brass=0xe8b04c;
// Milo, Dash, Vega, Noor, Riko and Yuna.
const six=[0x3f8dff,0xffb81c,0x8a5cff,0xfff4e4,0xff3448,0x7dffe6],dyed=[...six.slice(0,5),0x40d4f4]; // the last as cloth, in warm light
const mixed=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),clamp(t)).getHex();
// A paper lantern, r metres round, under x, y, z.
function lantern(p,x,y,z,r,col){
 p.put('stem',x,y-.15*r,z,.04,.5*r,.04,timber);for(const h of [.42,2.02])p.put('post',x,y-h*r,z,.46*r,.16*r,.46*r,timber);
 p.put('bud',x,y-1.22*r,z,r*.9,r*.98,r*.9,col,lit,dice(x,z)*3);p.put('stem',x,y-2.35*r,z,.05*r,.6*r,.05*r,col)
}
// One on a post with an arm, over the edge of the road along -z.
function post(p){p.box(0,.2,0,.6,.5,.6,0x6e6484,surface.rock);p.box(0,2.3,0,.2,4.6,.2,timber,surface.wood);p.box(0,4.4,-.7,.16,.16,2,timber,surface.wood);p.box(0,3.7,-.45,.1,.1,1.4,timber,surface.wood,0,-.85);p.put('cone',0,4.8,0,.3,.5,.3,0x3c4a90);lantern(p,0,4.3,-1.4,.46,0xffa04a);lantern(p,0,4.1,-.7,.26,0xff6a5a)}
// A line from a to b with lanterns on it, sagging in the middle.
function string(p,a,b,sag,n,r,cols){
 const f=t=>[0,1,2].map(i=>mix(a[i],b[i],t)-(i===1)*4*sag*t*(1-t));
 for(let i=0;i<n;i++){const [q,w]=[f(i/n),f((i+1)/n)];p.face(q,w,[w[0],w[1]+.06,w[2]],[q[0],q[1]+.06,q[2]],timber,surface.plain);const m=f((i+.5)/n);lantern(p,m[0],m[1]+.1,m[2],r*(.85+.4*dice(i,a[0])),cols[i%cols.length])}
}
// A ring of stones that stands on its edge, round the origin: r0 to r1 wide, z0 to z1 deep, in n
// blocks. tone(i) is the colour of a block, or null for a gap.
function hoop(p,r0,r1,z0,z1,n,tone,made=surface.sandstone,gap=.012){
 for(let i=0;i<n;i++){
  const col=tone(i);if(col===null)continue;const o=.12*(dice(i,n)-.5),a=2*PI*i/n+gap,b=2*PI*(i+1)/n-gap,f=(r,t,z)=>[r*sin(t),r*cos(t),z],m=(a+b)/2;bulk=(r1-r0);
  for(const [u,v] of [[a,m],[m,b]]){
   p.face(f(r0,v,z0-o),f(r0,u,z0-o),f(r1,u,z0-o),f(r1,v,z0-o),col,made);p.face(f(r0,u,z1+o),f(r0,v,z1+o),f(r1,v,z1+o),f(r1,u,z1+o),col,made);
   p.face(f(r1,u,z0),f(r1,u,z1),f(r1,v,z1),f(r1,v,z0),col,made);p.face(f(r0,u,z1),f(r0,u,z0),f(r0,v,z0),f(r0,v,z1),col,made)
  }
  bulk=1/0
 }
}
// A line of light on a ring, w wide, on the plane z.
const glow=(p,r,w,z,col,n=72,from=0,to=2*PI)=>{for(let i=0;i<n;i++){const [a,b]=[i,i+1].map(j=>from+(to-from)*j/n),f=(q,t)=>[q*sin(t),q*cos(t),z],c=typeof col==='function'?col((i+.5)/n):col;p.face(f(r-w/2,b),f(r-w/2,a),f(r+w/2,a),f(r+w/2,b),c,lit)}};
// The moon gate at the start: a ring of old stone round the road under a cap of snow, with a
// lamp for each of the six, and a wall with a roof to either side. Its middle is 4.6 m up.
const gateUp=4.6;
function moonGate(p,lamps=true){
 const q=azure.pen(p.m.clone().multiply(new T.Matrix4().makeTranslation(0,gateUp,0))),stones=[0x8a86a8,0x7a7698,0x989ab8,0x706c90];
 hoop(q,12.7,16,-2.2,2.2,30,i=>stones[floor(dice(i,4)*4)],surface.rock);hoop(q,12.3,13.2,-2.6,2.6,60,i=>i%2?0xa8a4c4:0x9a96b8,surface.rock,.004);
 glow(q,14.6,.16,-2.42,0x6af0e0);glow(q,12.75,.2,-2.63,0xffd48a);
 // Snow on its back, thickest on top.
 for(let i=0;i<13;i++){const a=(i-6)*.19,r=16.2,k=cos(a);wild.lump(q,r*sin(a),r*cos(a),0,2+.5*dice(i,1),.9*k+.25,i,snow,surface.snow,.25,2.9,1)}
 six.forEach((c,i)=>{
  const a=(2.5-i)*.42,x=14.4*sin(a),y=14.4*cos(a);q.put('drum',x,y,-2.5,1.25,.5,1.25,0x4a4668,surface.steel,0,PI/2);q.put('drum',x,y,-2.75,1.02,.2,1.02,brass,surface.smooth,0,PI/2);if(!lamps)return;q.put('ball',x,y,-2.8,.8,.8,.55,c,lit);
  flare(group,q.q(x,y,-4),9,c,.55)
 });
 for(const s of [-1,1]){
  const line=oblong(min(s*15,s*27),-1,max(s*15,s*27),1);p.walls(line,-9,3.4,0x6e6a8c,99,99);p.ledge(line,-1,.5,.3,0x8e8aac,surface.rock);
  p.slope(azure.grown(line,1),3.3,azure.grown(line,-.95),5,0x3a4470);for(let i=0;i<5;i++)wild.lump(p,s*(16.4+2.4*i),4.5,0,1.7,.6,i+20*s,snow,surface.snow,.2,1.3,1);
  p.box(s*27.4,.4,0,2.4,18,2.8,0x7a7698,surface.rock);p.put('cone',s*27.4,11,0,2.6,3.4,2.6,0x3a4470,surface.roof);wild.lump(p,s*27.4,11.6,0,1.6,1.4,3,snow,surface.snow,.2,1.6,1);
  for(const x of [18,22.4])lantern(p,s*x,3.2,-1.7,.62,0xffb45a);p.box(s*27.4,6.4,-1.45,1,1.9,.2,0xffc46a,lit);flare(group,p.q(s*20,2.4,-2.4),9,0xffa050,.45)
 }
}
// The gate as the last ride of the story finds it: its lamps dark, and shut by a full moon. cue(n)
// lights the first n of them; with the sixth the moon melts away from its middle. open: how far, 0 to 1.
function seal(m){
 const root=new T.Group(),since=six.map(()=>1e9),now=()=>skyTime.value,far=1e9,uniforms={seconds:skyTime,gone:{value:0}};let from=far;
 root.applyMatrix4(m.clone().multiply(new T.Matrix4().makeTranslation(0,gateUp,0)));
 const moon=new T.Mesh(new T.CircleGeometry(12.7,90),new T.ShaderMaterial({uniforms,transparent:true,side:T.DoubleSide,vertexShader:`#include <air>
  varying vec2 p;varying vec3 ray;void main(){p=position.xy;vec4 w=modelMatrix*vec4(position,1.);ray=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`#include <air>
  uniform float seconds,gone;varying vec2 p;varying vec3 ray;
  float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(23.53,54.38)))*43758.54);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  void main(){
   float r=length(p)/12.7,a=.12*seconds*(1.-r);vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p;
   float cloud=.5*noise(q*.32+7.)+.3*noise(q*.8+3.)+.2*noise(q*2.1),sea=smoothstep(.42,.62,cloud),k=.55*r+.62*noise(p*.55+seconds*.05)+.2*noise(p*1.9)-1.5*gone;
   if(k<0.)discard;
   vec3 c=mix(vec3(.86,.93,1.),vec3(.36,.52,.86),sea)*(.62+.1*sin(seconds*.8))+vec3(.2,.75,.8)*pow(r,7.);
   c+=vec3(.75,1.5,1.35)*exp(-k*16.)*step(.001,gone);
   gl_FragColor=vec4(haze(c,ray),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));
 moon.onBeforeRender=()=>{uniforms.gone.value=open()};root.add(moon);
 const open=()=>clamp((now()-from)/2.6);
 six.forEach((c,i)=>{
  const a=(2.5-i)*.42,hue=new T.Color(c),mat=new T.MeshBasicMaterial({color:0}),ball=new T.Mesh(new T.SphereGeometry(.8,14,10),mat),halo=flare(root,V(14.4*sin(a),14.4*cos(a),-4.2),9,c,0);
  ball.position.set(14.4*sin(a),14.4*cos(a),-2.8);ball.scale.z=.7;root.add(ball);
  // A lamp flares up as it is lit, and then burns.
  ball.onBeforeRender=()=>{const t=now()-since[i],on=clamp(t/.25),first=on*exp(-2.2*max(0,t-.25));mat.color.copy(hue).multiplyScalar(.05+1.25*on+1.6*first);halo.material.opacity=.6*on+.4*first;halo.scale.setScalar(9+15*first)}
 });
 return {root,cue(n,at_once=reduceMotion){since.forEach((t,i)=>{if(i<n&&t===1e9)since[i]=at_once?-1e9:now()});if(n>5&&from===far)from=at_once?-1e9:now()+.7;if(at_once&&n>5)moon.visible=false},get open(){return open()}}
}
// A pylon like the eye of a needle: two legs that meet in a point `high` metres over the deck and
// again far below it, with lines of light along the inside. The road goes through the eye.
const eye=(y,high,low)=>y>8?12.6*max(0,1-((y-8)/(high-8))**2)**.72:mix(2.2,12.6,sin(PI/2*clamp((y+low)/(low+8)))**.8);
function pylon(p,hue,hue2,high=66,low=70){
 const n=26,ys=Array.from({length:n+1},(_,i)=>i<10?mix(-low,0,i/10):high*(1-(1-(i-10)/(n-10))**1.35)),steel=[0xdfe6fa,0xc4cfee];
 for(const s of [-1,1])for(let i=0;i<n;i++){
  const [y,Y]=[ys[i],ys[i+1]],x=eye(y,high,low),X=eye(Y,high,low),t=y=>mix(1.7,.8,clamp(y/high)),d=y=>mix(2.4,1.1,clamp(y/high)),r=[[-1,-1],[1,-1],[1,1],[-1,1]],f=(y,x,[a,b])=>[s*(x+a*t(y)*.5+t(y)*.5),y,b*d(y)*.5];
  for(let j=0;j<4;j++)p.face(f(y,x,r[j]),f(y,x,r[(j+1)%4]),f(Y,X,r[(j+1)%4]),f(Y,X,r[j]),steel[(i+j)%2],surface.smooth);
  if(y>=-14)for(const z of [-1,1]){const g=(y,x)=>[s*(x+t(y)*.32),y,z*(d(y)*.5+.05)],a=g(y,x),b=g(Y,X),w=.17;p.face([a[0]-w,a[1],a[2]],[a[0]+w,a[1],a[2]],[b[0]+w,b[1],b[2]],[b[0]-w,b[1],b[2]],mixed(hue,hue2,y/high),lit)}
 }
 // The beam under the deck, the bar high up, and the light in the point.
 p.box(0,-3.5,0,25,1.5,2.6,steel[1],surface.smooth);const y=high*.62,w=eye(y,high,low);p.box(0,y,0,2*w+1,1,1.2,steel[0],surface.smooth);p.box(0,y-.62,0,2*w,.16,.5,mixed(hue,hue2,.6),lit);
 p.put('dot',0,high+3.2,0,1.5,5.4,1.5,mixed(hue2,0xffffff,.45),lit);p.put('dot',0,high+3.2,0,2.6,.5,2.6,hue2,lit);flare(group,p.q(0,high+3,0),34,hue2,.7);flare(group,p.q(0,y-1,0),12,hue,.4)
}
// The cables of a hanging bridge from s0 to s1 with its pylons at t0 and t1, and a light at
// every hanger.
function cables(s0,s1,t0,t1,hue,hue2,high=66){
 const p=azure.pen(new T.Matrix4()),top=high*.74,low=4.6,edge=s=>9.75+out(s,1);
 const h=s=>s<t0?mix(1.4,top,((s-s0)/(t0-s0))**1.5):s>t1?mix(1.4,top,((s1-s)/(s1-t1))**1.5):low+(top-low)*(2*(s-t0)/(t1-t0)-1)**2;
 for(const d of [-1,1]){
  const f=s=>{const y=h(s);return at(s,d*mix(edge(s),eye(top,high,70)+1.1,clamp((y-low)/(top-low))),y)};
  for(let s=s0;s<s1;s+=8){
   const a=f(s),b=f(min(s1,s+8)),c=mixed(hue,hue2,(s-s0)/(s1-s0));rod(p,[a.x,a.y,a.z],[b.x,b.y,b.z],.34,0xd8e0f6);
   p.put('dot',a.x,a.y-.45,a.z,.34,.42,.34,c,lit);if(s%16===(s0%16))flare(group,a,7,c,.42);
   const m=a.clone().lerp(b,.5);p.put('dot',m.x,m.y-.4,m.z,.22,.28,.22,c,lit);
   if(h(s)>2.2){const e=at(s,d*edge(s),.2);rod(p,[a.x,a.y,a.z],[e.x,e.y,e.z],.09,0xb8c4e4)}
  }
 }
}
// The old beacon on the needle: a stone tower with a stair round it and its lamp at beaconAt.
const beaconAt=27;
function beacon(p){
 const stone=[0x8a86a6,0x767292];for(let i=0;i<8;i++){const y=3*i-2,r=4.4-.24*i;p.put('tube',0,y+1.5,0,r,3.02,r,stone[i%2],surface.rock)}
 for(let i=0;i<26;i++){const a=i*.42,r=5-.24*i*.31;p.box(r*cos(a),i*.8,r*sin(a),1.4,.3,1,0x9a96b6,surface.rock,-a)}for(const [y,a] of [[6,.4],[12,2],[18,3.6],[9,4.8]])p.box(4.2*sin(a),y,-4.2*cos(a)*(1-y*.012),.9,1.8,.6,0xffc070,lit,-a);
 p.put('drum',0,22.4,0,4.4,.7,4.4,0x9a96b6,surface.rock);for(let i=0;i<12;i++)p.put('stem',4.2*cos(i*PI/6),23.4,4.2*sin(i*PI/6),.07,1.3,.07,0x2c2a44);p.put('tube',0,24,0,4.2,.1,4.2,0x2c2a44);
 p.put('drum',0,24,0,2.4,2.6,2.4,stone[0],surface.rock);p.put('drum',0,beaconAt-.3,0,1.9,3.2,1.9,0xfff0c0,lit);for(let i=0;i<8;i++)p.put('stem',2.3*cos(i*PI/4),beaconAt-.3,2.3*sin(i*PI/4),.12,3.4,.12,0x2c2a44);
 p.put('cone',0,beaconAt+2.8,0,3.6,3,3.6,0x34406e,surface.roof);wild.lump(p,0,beaconAt+3.6,0,1.7,1.3,4,snow,surface.snow,.2,1.7,1);p.put('stem',0,beaconAt+5.6,0,.1,3,.1,brass);flare(group,p.q(0,beaconAt-.3,0),40,0xffe2a0,.9)
}
// A house of the harbour in the air: a shop below, timber above that comes further out with every
// floor, and a steep roof with a bell-shaped foot. w wide, the ground falls to `low` behind it.
const walls=[0xe88a6a,0x4f9aa0,0xe8b45a,0xa486d0,0xd86a86,0x6a8ad0,0xf0d8b0,0x74b08a],roofs=[0x3c4a90,0x74345c,0x2a6478,0x5a3a80];
function house(p,k,{w=8.6,d=10,floors=2+floor(2*dice(k,1)),low=-4,shop=true}={}){
 const col=pick(walls,k,2),roof=pick(roofs,k,3),g=shop?4:3.4,frame=(f)=>oblong(-w/2-.28*f,-.42*f,w/2+.28*f,d),warm=0xffc27a;
 p.walls(frame(0),low,g,0x6e6484,99,99);
 if(shop){metro.shopWindow(p,floor(6*dice(k,4)),-w/2+.5,w/2-2.1,.5,3.3,-.05);p.box(w/2-1.15,1.45,-.05,1.2,2.7,.16,pick([0x2f6a78,0x8a3a4a,0x4a3a78],k,5));p.box(w/2-1.15,2.2,-.15,.8,.9,.06,warm,lit);p.awning(-.8,3.75,-.2,w-2.6,pick([0xe0503c,0x2f8f9a,0xe8a03c,0x7a5ac0],k,6),1.5)}
 else p.walls(oblong(-w/2,-.02,w/2,.4),.6,g,col,2.9,3.4);
 let H=g;
 for(let f=1;f<=floors;f++){
  const line=frame(f),y=g+3.1*(f-1);H=y+3.1;p.walls(line,y,H,glazed(k%3===1?1:0,col),w/Math.round(w/2.2),3.1);p.lid(line.slice().reverse(),y,timber,surface.wood);
  p.box(0,y+.14,-.42*f-.06,w+.56*f+.2,.34,.3,timber,surface.wood);p.box(0,H-.1,-.42*f-.05,w+.56*f+.2,.26,.26,timber,surface.wood);
  const n=Math.round(w/2.2);for(let i=0;i<=n;i++)p.box((i/n-.5)*(w+.56*f),y+1.55,-.42*f-.05,.22,2.8,.16,timber,surface.wood);
  // Flowers under some of the windows, lit from the room.
  if(dice(k,f+9)<.6)for(let i=0;i<n;i++)if(dice(k+i,f)<.7){const x=(i+.5)/n*(w+.56*f)-(w+.56*f)/2;p.box(x,y+.55,-.42*f-.3,1.3,.26,.4,0x6a4030,surface.wood);for(let j=0;j<5;j++)p.put('dot',x-.5+.25*j,y+.8+.08*(j%2),-.42*f-.34,.17,.17,.17,pick([0xff5a7a,0xffc04a,0xff8ac0,0xf4f0ff],k,j+i))}
 }
 // The roof: a wide foot, then steep, its ridge along the street or away from it.
 const o=floors,e=azure.grown(frame(o),.85),m=azure.grown(frame(o),-.55),along=k%3>0,mz=(d-.42*o)/2,R=H+1+(along?d:w)*.52,ridge=along?oblong(-w/2+.5,mz-.05,w/2-.5,mz+.05):oblong(-.05,.5,.05,d-1);
 p.slope(e,H-.35,m,H+1,roof);p.slope(m,H+1,ridge,R,roof);p.lid(e.slice().reverse(),H-.36,timber,surface.wood);p.box(0,R+.05,mz,along?w-.8:.36,.3,along?.36:d-1.4,mixed(roof,0xffffff,.25),surface.plaster);
 // A dormer, the chimney, a string of lights under the eaves and a lantern at the corner.
 if(along){p.box(0,H+1.7,.75,1.9,2,2.2,col,surface.plaster);p.box(0,H+1.75,-.4,1.2,1.3,.1,warm,lit);p.slope(oblong(-1.3,-.7,1.3,2.2),H+2.6,oblong(-.05,-.5,.05,2.4),H+4,roof)}else{const c=new T.Color(col);for(const v of [[-w/2+.6,H+1,.02],[w/2-.6,H+1,.02],[0,R-.4,.02]])emit(surface.plaster,p.q(...v),c);p.put('drum',0,H+2.2,0,.6,.16,.6,warm,lit,0,PI/2)}
 p.box(w*.3,R-.4,d*.62,.85,2.6,.85,0x5a4a60,surface.brick);wild.lump(p,-w*.2,H+.4,-.2,.3,.1,k,snow,surface.snow,.2,.2,0);
 for(let i=0;i<9;i++)p.put('dot',(i/8-.5)*(w+.56*o+.9),H-.5-.12*sin(PI*i/8),-.42*o-.92,.1,.13,.1,warm,lit);
 lantern(p,w/2+.28*o-.5,H-.6,-.42*o-.8,.36,pick([0xff7a3c,0xffb04a,0xff5a6a],k,8))
}
// The house of the harbour: a tower with a bell under its roof, a clock that shines, and a deck
// round it for who waits for a ship.
const bellAt=41;
function bellTower(p){
 const stone=[0x8e88ac,0x7c769c],sq=(r,z=0)=>oblong(-r,z-r,r,z+r),warm=0xffcf8a;
 p.walls(sq(5.4),-14,30,0x837da2,99,99);for(let i=0;i<14;i++)for(const [x,z] of [[-5.4,-5.4],[5.4,-5.4],[5.4,5.4],[-5.4,5.4]])p.box(x,-12+3.1*i,z,i%2?1.9:1.4,1.5,i%2?1.4:1.9,stone[i%2],surface.rock);
 for(const y of [8,15,22])for(const x of [-1.8,1.8])p.box(x,y,-5.45,1.1,2.8,.2,warm,lit);p.ledge(sq(5.4),29.4,1,.9,0xb4b0cc,surface.rock);p.ledge(sq(5.4),5,.5,.4,0xb4b0cc,surface.rock);
 for(const [a,x,z] of [[0,0,-5.6],[PI/2,-5.6,0],[-PI/2,5.6,0]]){p.put('drum',x,26,z,2.9,.4,2.9,0x3a3458,surface.steel,a,PI/2);p.put('drum',x*1.05,26,z*1.05,2.5,.12,2.5,0xfff0cc,lit,a,PI/2);for(let i=0;i<12;i++){const u=i*PI/6,c=2.1*cos(u);p.box(x*1.08+(x?0:c),26+2.1*sin(u),z*1.08+(x?c:0),.24,.24,.24,0x3a3458)}for(const [u,l] of [[.9,1.7],[2.5,1.2]])rod(p,[x*1.08,26,z*1.08],[x*1.08+(x?0:l*cos(u)),26+l*sin(u),z*1.08+(x?l*cos(u):0)],.2,0x3a3458)}
 // The room of the bell stands open, and glows.
 for(const x of [-4.4,4.4])for(const z of [-4.4,4.4])p.box(x,35,z,1.5,11,1.5,stone[0],surface.rock);p.box(0,40.6,0,10.6,1.2,10.6,0xb4b0cc,surface.rock);p.lid(sq(5.2).reverse(),39.9,0x5a4a60,surface.wood);p.put('cone',0,34.4,0,2.6,4.2,2.6,brass,surface.smooth);p.put('drum',0,32.2,0,2.9,.5,2.9,brass,surface.smooth);p.put('ball',0,31.7,0,.5,.6,.5,0x6a4a30);p.put('drum',0,30.6,0,3.4,.2,3.4,0xffb45a,lit);flare(group,p.q(0,35,0),26,0xffb060,.7);
 p.slope(azure.grown(sq(5.4),1.2),41,sq(4.2),44,0x3c4a90);p.slope(sq(4.2),44,sq(.12),58,0x3c4a90);p.put('ball',0,58.6,0,.7,.7,.7,brass,surface.smooth);p.put('stem',0,61,0,.12,5,.12,brass);p.face([.1,62.6,0],[3.4,62.2,0],[2.6,61.4,0],[.1,61.2,0],0xff5a4a,surface.plain);for(const s of [-1,1])p.put('ball',s*6,41.6,-6,.4,.6,.4,warm,lit)
}
// An airship, 50 m long: a striped hull of cloth, lit from inside, over a wooden ship with a row
// of windows. Its bow is toward -z and its deck at y=0. k picks the colours.
const liveries=[[0xf2603c,0xffe2b0,0x2f8f9a],[0x2f8fa8,0xfff0d8,0xf2b03c],[0x8a4ac8,0xffd8a0,0xff6a8a],[0xe8a02c,0xfff4e0,0xd8483c],[0xd83a5a,0xffe8d0,0x3f6ac8]];
function airship(p,k){
 const [a,b,c]=liveries[k%5],n=24,rows=22,long=27,up=13.5,r=t=>7.4*sqrt(max(0,1-abs(2*t-1)**(t<.5?2.3:1.9)))**1.1,f=(t,j)=>{const u=2*PI*j/n,q=r(t)*(1+.03*cos(PI*(j%2)));return [q*cos(u),up+q*.94*sin(u),mix(-long,long,t)]};bulk=9;
 for(let i=0;i<rows;i++)for(let j=0;j<n;j++){const t=i/rows,T1=(i+1)/rows,band=i===6||i===15;p.face(f(t,j),f(t,j+1),f(T1,j+1),f(T1,j),band?c:i<2||i>19?a:(j>>1)%3===0?a:b,surface.sheer)}bulk=1/0;
 p.put('cone',0,up,-long-.5,1.1,2.4,1.1,brass,surface.smooth,0,-PI/2);
 // Fins at the stern, with a band in the third colour.
 for(let i=0;i<4;i++){const u=i*PI/2+PI/4,g=(q,z)=>[q*cos(u),up+q*sin(u),z];p.face(g(3.4,15),g(4.6,15.5),g(9.6,23),g(9.6,27.5),a,surface.sheer);p.face(g(3.4,15),g(9.6,27.5),g(9,28.6),g(1.2,25.6),c,surface.sheer)}
 // The ship below it.
 const hull=[[-9,.1,1.2,-.2],[-6,1.7,0,-2.1],[-1,2.3,-.3,-2.9],[5,2.1,-.2,-2.7],[9,1.3,.5,-1.6]],wood=[0x8a5236,0x74422e];
 for(let i=0;i<4;i++){const [[z,w,y,l],[Z,W,Y,L]]=[hull[i],hull[i+1]];for(const s of [-1,1]){p.face([s*w,y,z],[s*W,Y,Z],[s*W*.75,(Y+L)/2-.2,Z],[s*w*.75,(y+l)/2-.2,z],wood[i%2],surface.wood);p.face([s*w*.75,(y+l)/2-.2,z],[s*W*.75,(Y+L)/2-.2,Z],[0,L,Z],[0,l,z],wood[1],surface.wood);p.face([s*w*1.03,y+.25,z],[s*W*1.03,Y+.25,Z],[s*W*1.03,Y,Z],[s*w*1.03,y,z],c,surface.plain)}p.face([-w,y-.02,z],[w,y-.02,z],[W,Y-.02,Z],[-W,Y-.02,Z],0xb88a5a,surface.wood)}
 p.box(0,1.5,2.4,3.3,2.9,9,0xf4e4cc,surface.plaster);p.box(0,3.1,2.4,3.9,.35,9.8,a,surface.roof);for(const s of [-1,1])for(let i=0;i<6;i++)p.box(s*1.68,1.7,-1.2+1.45*i,.1,1.3,1,0xffd08a,lit);for(const z of [-2.15,6.95])p.box(0,1.7,z,2.2,1.3,.1,0xffd08a,lit);
 for(const s of [-1,1]){for(const z of [-7,-2.6,2,6.6,9])p.put('stem',s*mix(1.3,2.2,.5+z*.02),4.6,z,.05,7.6,.05,0x4a3a40,surface.plain,0,0,s*.16);
  // The engines on their arms; the screws turn by themselves (screw()).
  rod(p,[s*2,1,5.4],[s*5.4,2.4,6],.28,0x5a4a50);p.put('drum',s*5.6,2.5,6,.62,2.6,.62,brass,surface.smooth,0,PI/2);
  metro.bulbs(p,[s*2,.6,-8.4],[s*2,.6,9],.5,[0xffdf9c],1.1)}
 lantern(p,0,.2,-9.6,.5,0xff9a4a);p.put('dot',0,up+r(.5)+.4,0,.3,.5,.3,0xff3a50,lit);flare(group,p.q(0,1.6,1),20,0xffb870,.5)
}
const screws=[[-5.6,2.5,7.6],[5.6,2.5,7.6]];
function screw(p){p.put('bud',0,0,0,.3,.3,.4,brass);for(let i=0;i<3;i++){const a=i*2*PI/3,f=(x,y)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),.1];p.face(f(-.16,.2),f(.16,.2),f(.42,2),f(-.1,2.1),0xf4e4cc,surface.plain)}}
// A pier for them: planks on beams out over the clouds, z metres long, with a mast at its end, a
// lantern at every post and what waits to be loaded.
function pier(p,k,long=34){
 p.box(0,-.25,long/2,7,.5,long,0x8a6248,surface.wood);for(let z=2;z<long;z+=5.5){p.box(0,-.8,z,7.8,.5,.6,0x5a3e34,surface.wood);for(const s of [-1,1]){rod(p,[s*3,-1,z],[s*1.2,-9,max(0,z-12)],.4,0x5a3e34,surface.wood);p.box(s*3.4,.65,z,.22,1.7,.22,0x5a3e34,surface.wood);lantern(p,s*3.4,2.1,z,.27,z%2?0xffb45a:0xff7a4a);p.put('stem',s*3.4,1.5,z,.06,1.2,.06,0x3a2a34)}}
 for(const s of [-1,1])for(const y of [.75,1.3])p.box(s*3.4,y,long/2,.08,.08,long-1,0x4a3440);
 p.put('post',0,8,long-1.6,.5,17,.5,0xf0e4d0,surface.wood);for(let i=0;i<4;i++)p.put('drum',0,2+4*i,long-1.6,.56,1,.56,0xe0503c);p.put('drum',0,16.8,long-1.6,1.3,.4,1.3,brass,surface.smooth);p.put('ball',0,17.8,long-1.6,.6,.7,.6,0xff4a50,lit);flare(group,p.q(0,17.8,long-1.6),9,0xff5a50,.6);
 for(let i=0;i<7;i++){const x=(dice(k,i)<.5?-1:1)*(1.6+.9*dice(k,i+9)),z=long*(.3+.55*dice(k,i+20)),h=.8+.5*dice(k,i+30);p.box(x,h/2,z,1.1,h,1,pick([0xa8744a,0x8a5a3c,0xc08a54],k,i),surface.wood,dice(k,i+4));if(i%3===0)p.put('drum',x*.6,.55,z+1.6,.45,1.1,.45,0x7a4a34,surface.wood)}
}
// The head of a dragon of lanterns and one of the discs of its long body, which follow each other
// along +x.
function dragonHead(p){
 p.put('ball',0,0,0,2.1,1.7,1.6,0xff5a30,lit);p.put('cone',-2.4,-.5,0,1.1,2.6,1.2,0xffa83a,lit,0,0,PI/2);p.box(-2.4,-1.4,0,2.4,.3,1.6,0xffd05a,lit,0,0,.25);
 for(const s of [-1,1]){p.put('ball',-1.2,1,s*1,.6,.6,.5,0xfff8e0,lit);p.put('ball',-1.65,1.1,s*1.15,.26,.3,.26,0x201020);wild.limb(p,[[.2,1.3,s*.8,.22],[1.4,3,s*1.5,.14],[2.8,3.6,s*1.7,.04]],0xffd05a,4);wild.limb(p,[[-3.2,-.3,s*.6,.1],[-4.6,.6,s*1.6,.07],[-5,2,s*2.2,.03]],0xfff0b0,3)}
 for(let i=0;i<7;i++){const a=i*.9;p.face([1.2,.9*cos(a),.9*sin(a)],[1.4,1.5*cos(a+.35),1.5*sin(a+.35)],[3.4,2.5*cos(a+.1),2.5*sin(a+.1)],[1.4,1.5*cos(a-.35),1.5*sin(a-.35)],i%2?0x3fd0c0:0xffc84a,surface.sheer)}
}
function dragonDisc(p,k){
 const [a,b]=[[0xff6a34,0xffc04a],[0xffa03a,0xff5a3c]][k%2];p.put('drum',0,0,0,1.5,.5,1.5,a,lit,0,0,PI/2);p.put('drum',0,0,0,1.05,.56,1.05,b,lit,0,0,PI/2);p.put('tube',0,0,0,1.6,.16,1.6,0x7a2030,surface.plain,0,0,PI/2);
 p.face([-.4,1.5,0],[.5,1.5,0],[.8,2.5,0],[.1,2.2,0],0x3fd0c0,surface.sheer);for(const s of [-1,1])p.put('stem',0,-.3,s*2.2,.04,1.6,.04,0xffe0a0,surface.plain,0,PI/2+s*.3)
}
// A lantern that is let go: paper round a flame, 1 m wide.
const wish=(p,k)=>{const c=[0xff8a3a,0xffa84a,0xff6a48][k%3];p.put('post',0,.75,0,.5,1.1,.5,c,lit);p.put('post',0,1.38,0,.36,.2,.36,mixed(c,0xffffff,.2),lit);p.put('post',0,.14,0,.44,.14,.44,0xfff0b8,lit)};
// One of the hands that carry the road: a palm of old stone under the deck, its arm down in the
// clouds, and round the wrist a cord that glows. In the frame of the sculpture.
function giant(p){p.sculpt('giant',Array.from({length:11},(_,i)=>i>9?0x7dffe6:i>8?0xd8cce8:0xa89cc0),{5:surface.rock,9:surface.rock,10:lit})}
// The mills of the ridge, one for each of the six: a tower of stone with lit windows on a needle
// of rock, and high in front of it a wheel of cloth like a pinwheel, 38 m across. The wheel turns
// round its own origin and hangs at vaneAt.
const vaneAt=[0,33,-6.4],vaneSize=19;
function vaneTower(p,k){
 const c=six[k%6],stone=[0x9c8fae,0x8a7d9e];for(let i=0;i<9;i++){const y=4*i-4,r=5.2-.3*i;p.put('tube',0,y+2,0,r,4.02,r,stone[i%2],surface.rock)}
 for(const [y,a] of [[5,.2],[12,-.5],[19,.35],[26,-.15]])p.box(5*sin(a)*(1-y*.016),y,-5.15*cos(a)*(1-y*.0135),1.1,2.2,.5,0xffc070,lit,-a);p.box(0,.6,-5.3,2.2,4.4,.6,0x5a3a34,surface.wood);p.box(0,3.2,-5.6,3,.5,1,stone[0],surface.rock);
 p.put('drum',0,29.4,0,4.6,.7,4.6,0xb4a8c4,surface.rock);for(let i=0;i<14;i++)p.put('stem',4.4*cos(i*PI/7),30.4,4.4*sin(i*PI/7),.07,1.4,.07,0x4a3440);p.put('tube',0,31.1,0,4.4,.1,4.4,0x4a3440);
 p.put('drum',0,31.8,0,3,4.6,3,0xe8d8c8,surface.plaster);p.put('cone',0,37,0,4.4,6.4,4.4,mixed(c,0x30285a,.35),surface.roof);p.put('ball',0,40.6,0,.5,.7,.5,brass,surface.smooth);
 rod(p,[0,33,0],[0,33,-7.4],.9,0x5a3e34,surface.wood);for(let i=0;i<16;i++){const a=i*PI/8;p.put('dot',4.9*cos(a),29,4.9*sin(a),.2,.26,.2,0xffc27a,lit)}
}
function vane(p,k){
 const c=dyed[k%6],n=8,rows=6,cols=5,cream=0xfff2dc;
 for(let i=0;i<n;i++){
  // Its front edge runs straight out along a spar; the cloth bellies forward and runs back to the hub.
  const u=2*PI*i/n,f=(r,v)=>{const w=min(1,(1-r)/.42),a=u+v*w*.74;return [vaneSize*r*cos(a),vaneSize*r*sin(a),-vaneSize*.17*sin(PI*.8*v)*w*r**.7]};bulk=9;
  for(let a=0;a<rows;a++)for(let b=0;b<cols;b++)p.face(f(a/rows,b/cols),f(a/rows,(b+1)/cols),f((a+1)/rows,(b+1)/cols),f((a+1)/rows,b/cols),b===cols-1||a===rows-1?(i%2?c:cream):i%2?cream:c,surface.sheer);bulk=1/0;
  const tip=f(1,0);rod(p,[0,0,.05],tip,.16,0x5a3e34,surface.wood);p.put('dot',tip[0],tip[1],-.1,.42,.42,.42,mixed(c,0xffffff,.3),lit)
 }
 p.put('bud',0,0,-.5,1.5,1.5,1.7,brass,surface.smooth);p.put('dot',0,0,-2.2,.7,.7,.5,c,lit)
}
// Cloths for the wind in the six colours. One hangs from the origin; the line they hang on runs
// between two poles, w metres to either side of the road and y up.
const cloth=(p,k)=>{const c=dyed[k%6],pale=mixed(c,0xffffff,.62);for(let i=0;i<4;i++)p.face([-.43,-.25*i,0],[-.43,-.25*(i+1),0],[.43,-.25*(i+1),0],[.43,-.25*i,0],i===1||i===2?pale:c,surface.plain)};
const hang=(x,w,y)=>y-1.7*(1-(x/w)**2);
function line(p,w,y){
 for(const s of [-1,1]){p.put('post',s*w,y/2-3,0,.14,y+6,.14,0xe8d8c0,surface.wood);p.put('ball',s*w,y+.1,0,.24,.3,.24,brass,surface.smooth)}
 for(let i=0;i<10;i++){const [a,b]=[i,i+1].map(j=>w*(j/5-1));p.face([a,hang(a,w,y),0],[b,hang(b,w,y),0],[b,hang(b,w,y)+.05,0],[a,hang(a,w,y)+.05,0],timber,surface.plain)}
}
// A banner beside the road, 9 m tall, with the sun on it: the pole stands, the cloth waves.
const pole=p=>{p.box(0,.2,0,.7,.4,.7,0x8a7d9e,surface.rock);p.put('post',0,4.4,0,.09,9,.09,0xf4ece0,surface.smooth);p.put('ball',0,9.05,0,.17,.2,.17,brass,surface.smooth);p.put('stem',.75,8.62,0,.045,1.6,.045,0xf4ece0,surface.smooth,0,0,PI/2)};
function banner(p,k){
 const c=dyed[k%6],n=12,m=3,f=(i,j,z=0)=>[.1+1.35*j/m,8.55-6.6*i/n,z],white=0xfff4e2;
 for(let i=0;i<n;i++)for(let j=0;j<m;j++)p.face(f(i,j),f(i+1,j),f(i+1,j+1),f(i,j+1),i===8||i===10?white:c,surface.sheer);
 for(const z of [-.08,.08])for(let i=0;i<14;i++){const g=t=>[.775+.52*cos(t),6.7+.52*sin(t),z],a=i*PI/7,b=a+PI/7;p.face([.775,6.7,z],g(a),g(b),g(b),white,surface.sheer)}
}
// A pole with the streamers of a spring day, and one of them, 5 m long along +x: a carp of cloth
// with its mouth at the origin.
function mastOf(p,h=11){p.put('post',0,h/2-1,0,.13,h+2,.13,0xf4ece0,surface.smooth);p.put('ball',0,h+.2,0,.3,.3,.3,brass,surface.smooth);for(let i=0;i<6;i++){const a=i*PI/3;p.face([0,h-.35,0],[.75*cos(a),h-.35+.75*sin(a),0],[.75*cos(a+.5),h-.35+.75*sin(a+.5),0],[0,h-.35,0],i%2?0xff5a4a:0xffc84a,surface.plain)}}
const scales=[[0x2f3f7a,0x5a78c8],[0xe03a48,0xff8a7a],[0x2f8fb8,0x8ad8f0],[0xf08a2c,0xffd07a],[0x7a4ac0,0xc0a0ff],[0x2fa070,0x9ae0b0]];
function carp(p,k){
 const [a,b]=scales[k%6],n=11,m=8,r=t=>t<.12?.42+.16*sin(t/.12*PI/2):.58*(1-.62*((t-.12)/.88)**1.2),f=(i,j)=>{const t=i/n,u=2*PI*j/m;return [4.4*t,r(t)*cos(u)*1.05,r(t)*sin(u)*.8]};
 for(let i=0;i<n;i++)for(let j=0;j<m;j++)p.face(f(i,j),f(i,j+1),f(i+1,j+1),f(i+1,j),i<1?0xffffff:j===3||j===4?0xfff4e8:(i+j)%2?a:b,surface.sheer);
 for(const s of [-1,1]){p.put('dot',.62,.18,s*.44,.17,.17,.06,0xffffff);p.put('dot',.58,.18,s*.49,.09,.09,.05,0x181428);p.face([1.3,-.2,s*.4],[1.9,-.25,s*.4],[2.3,-.75,s*.85],[1.7,-.8,s*.8],b,surface.sheer)}
 p.face([4.35,.2,0],[4.35,-.2,0],[5.5,-.75,.1],[5.1,0,0],a,surface.sheer);p.face([4.35,.2,0],[5.1,0,0],[5.5,.75,-.1],[5.5,.75,-.1],a,surface.sheer);p.face([1.4,.56,0],[2.7,.42,0],[2.4,.95,0],[1.9,1,0],a,surface.sheer)
}
// A pinwheel, 1.1 m across, round the origin; its stick is stick().
const petals=[[0xff4a5a,0xffd04a],[0x3f9aff,0xfff4e0],[0xff8a3a,0xffffff],[0xa05aff,0xffa0d8],[0x2fc0a0,0xfff08a],[0xff6ab0,0x8ae0ff]];
function pinwheel(p,k){const [a,b]=petals[k%6];for(let i=0;i<8;i++){const u=i*PI/4,f=(r,t,z)=>[r*cos(u+t),r*sin(u+t),z];p.face([0,0,-.02],f(.55,0,-.02),f(.5,.5,-.2),f(.3,.62,-.16),i%2?a:b,surface.plain)}p.put('dot',0,0,-.14,.09,.09,.06,brass)}
const stick=p=>p.put('stem',0,0,0,.035,2.4,.035,0xf4ece0);
// A kite with a tail of bows, its face to -z.
function kite(p,k){
 const [a,b]=petals[k%6];p.face([0,2,0],[1.35,.5,.12],[0,.5,0],[0,.5,0],a,surface.sheer);p.face([0,2,0],[-1.35,.5,.12],[0,.5,0],[0,.5,0],b,surface.sheer);p.face([0,.5,0],[1.35,.5,.12],[0,-2.2,0],[0,-2.2,0],b,surface.sheer);p.face([0,.5,0],[-1.35,.5,.12],[0,-2.2,0],[0,-2.2,0],a,surface.sheer);
 for(let i=0;i<9;i++){const x=.5*sin(i*.9),y=-2.6-.75*i;p.face([x-.4,y+.16,0],[x+.4,y-.16,0],[x+.4,y+.16,0],[x-.4,y-.16,0],i%2?a:b,surface.plain);p.box(x*.6,y+.35,0,.04,.8,.04,0xf4ece0)}
}
// A crane in flight, its bill toward -z: white, with black in its wings and red on its crown.
function crane(p){
 wild.limb(p,[[0,.1,-2.9,.05],[0,.2,-1.7,.12],[0,.05,-.7,.3],[0,0,.4,.28],[0,.05,1.2,.08]],0xfbf8f2,6);wild.limb(p,[[0,.06,-3.5,.02],[0,.12,-2.8,.12]],0xc8a860,4);p.put('dot',0,.24,-2.7,.1,.07,.2,0xe83a3a);for(const s of [-1,1]){wild.limb(p,[[s*.1,-.06,1,.04],[s*.14,-.1,2.6,.025]],0x3a3440,3);
  p.face([s*.2,.12,-.7],[s*2.3,.3,-.95],[s*2.3,.26,.35],[s*.2,.1,.55],0xffffff,surface.plain);p.face([s*2.3,.3,-.95],[s*4.4,.12,-.3],[s*4.1,.12,.35],[s*2.3,.26,.35],0xf4f0ec,surface.plain);p.face([s*.2,.09,.5],[s*2.3,.25,.3],[s*2.1,.22,.95],[s*.4,.08,.9],0x24202e,surface.plain);p.face([s*3.2,.2,-.7],[s*4.4,.12,-.3],[s*4.9,.08,.3],[s*3.6,.14,.4],0x24202e,surface.plain)}
}
// A sheep of the ridge, and a lamb.
function sheep(p,k){
 const one=(x,z,q,a)=>{const s=azure.pen(p.m.clone().multiply(new T.Matrix4().makeRotationY(a).scale(V(q,q,q)).setPosition(x,0,z)));for(const [u,v] of [[-.25,-.4],[.25,-.4],[-.25,.4],[.25,.4]])s.put('stem',u,.3,v,.06,.7,.06,0x3a3038);
  wild.lump(s,0,.85,.05,.55,.5,k,0xfff6ea,surface.snow,.2,.8,1);s.put('ball',0,1.05-.45*(k%2),-.95,.19,.25,.32,0x3a3038);wild.lump(s,0,1.25-.45*(k%2),-.8,.22,.16,k+4,0xfff6ea,surface.snow,.2,.2,0);for(const e of [-1,1])s.put('dot',e*.27,1.12-.45*(k%2),-.85,.16,.06,.09,0x3a3038)};
 one(0,0,1,0);if(k%3===0)one(1.3,.5,.62,1.1)
}
// The ring of the sun behind the finish, round the origin, 46 m wide inside: stone in four rings with
// gold between them, rays all round, and the six colours over the road.
const ringIn=46,ringOut=60;
function sunRing(p){
 const amber=[0xffc08a,0xffb078,0xffd0a0],n=72;
 hoop(p,ringIn+1.5,ringOut-3,-3.4,3.4,n,i=>amber[floor(dice(i,2)*3)],surface.sheer,.004);hoop(p,ringIn,ringIn+2.4,-4.6,4.6,n*2,i=>i%2?0xfff0d8:0xffe0bc,surface.sheer,.002);hoop(p,ringOut-4,ringOut-1,-4.2,4.2,n,i=>i%2?0xffd8a8:0xffc894,surface.sheer,.002);
 for(const [r,w] of [[ringIn+3,.6],[ringOut-4.6,.5]])glow(p,r,w,-4.7,t=>mixed(0xffc860,0xff9a48,.5+.5*sin(t*40)),144);
 // Rays of glass all round, long and short by turns, with a lamp in the stone below each.
 for(let i=0;i<48;i++){
  const a=2*PI*(i+.5)/48,long=i%2?5:11,f=(r,t,z)=>[r*sin(a+t),r*cos(a+t),z],w=i%2?.02:.03,col=i%2?0xffdca8:0xfff0d0;
  for(const z of [-1,1]){const tip=f(ringOut-1+long,0,0),l=f(ringOut-1.4,-w,0),r=f(ringOut-1.4,w,0),m=f(ringOut-1.4,0,z*2);p.face(l,m,tip,tip,col,surface.sheer);p.face(m,r,tip,tip,mixed(col,0xffa070,.3),surface.sheer)}
  if(i%2)p.put('dot',...f((ringIn+ringOut)/2-.6,0,-3.9),1.1,1.1,.5,brass,surface.smooth);else p.put('dot',...f((ringIn+ringOut)/2-.6,0,-3.8),.5,2.2,.4,0xffe0a0,lit,0,0,-a)
 }
 six.forEach((c,i)=>{const a=(i-2.5)*.3,x=(ringIn+6.2)*sin(a),y=(ringIn+6.2)*cos(a);p.put('drum',x,y,-4,3.5,1.6,3.5,0xffd48a,surface.smooth,0,PI/2);p.put('drum',x,y,-4.9,2.9,.6,2.9,0x6a4450,surface.steel,0,PI/2);p.put('ball',x,y,-5.1,2.3,2.3,1.3,c,lit);flare(group,p.q(x,y,-9),30,c,.6)})
}
// A little house for prayers far off on a top: three roofs with their windows lit.
function shrine(p,k){
 const c=pick([0xffb45a,0xff8a4a,0xffd07a],k),n=2+k%3;p.box(0,-6,0,12,14,12,0x6a6484,surface.rock);let y=1;
 for(let i=0;i<=n;i++){const r=5-1.1*i,h=3.4-.3*i;p.box(0,y+h/2,0,2*r*.72,h,2*r*.72,0xa8443c,surface.plaster);for(const s of [-1,1]){p.box(0,y+h/2,s*r*.73,r*.8,h*.6,.1,c,lit);p.box(s*r*.73,y+h/2,0,.1,h*.6,r*.8,c,lit)}y+=h;p.slope(oblong(-r*1.25,-r*1.25,r*1.25,r*1.25),y-.3,oblong(-r*.6,-r*.6,r*.6,r*.6),y+1.5,0x3c4a90);y+=1.4}
 p.put('stem',0,y+1.6,0,.16,4,.16,brass);flare(group,p.q(0,5,0),30,c,.6)
}
// Flowers with petals: cosmos, marigolds, blue asters and daisies.
function bloom(p,k){
 const [a,b,heart]=[[0xff74b4,0xffb4da,0xffd24a],[0xffb42c,0xff8436,0x8a4420],[0x7a6cff,0xb09cff,0xffe48a],[0xfff8ee,0xffd4e8,0xffb82e]][k%4];
 p.put('bud',0,.06,0,1.5,.2,1.5,0x6f9440,surface.tuft);
 for(let i=0;i<8;i++){
  const t=i*2.4+k,r=.66*sqrt(i),x=r*cos(t),z=r*sin(t),y=.44+.3*dice(k,i),q=.22+.08*dice(i,k),lean=.16*(dice(i,k+5)-.5);p.face([x-.018,.1,z],[x+.018,.1,z],[x+.012,y,z],[x-.012,y,z],0x5f8a3c,surface.leaf);
  for(let j=0;j<5;j++){const u=j*1.2566+i,f=(w,h,d)=>[x+q*d*cos(u+w),y+h*q+lean*d*cos(u+w),z+q*d*sin(u+w)];p.face([x,y,z],f(-.52,.3,.74),f(0,.46,1.08),f(.52,.3,.74),i%3?a:b,surface.smooth)}
  p.put('dot',x,y+.05,z,.075,.06,.075,heart,surface.smooth)
 }
}
return {bloom,six,mixed,lantern,post,string,hoop,glow,gateUp,moonGate,seal,pylon,cables,beacon,beaconAt,house,bellTower,bellAt,airship,screws,screw,pier,dragonHead,dragonDisc,wish,giant,vaneAt,vaneTower,vane,cloth,hang,line,pole,banner,mastOf,carp,pinwheel,stick,kite,crane,sheep,sunRing,ringIn,ringOut,shrine}
})();
