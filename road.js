'use strict';
// The road, for every world: its line through space, the stunts on it, and the
// asphalt, kerbs, rails, lamps, signs, crossings and tunnels of each section.
// Everything comes from the world's own data (worlds.js).
const centers=[],angles=[],{bends,pads,ramps,tunnels:tunnelRanges}=world;
// Without a bus jump its lip lies far before the start.
const busJump=world.busJump??-1e5,crossings=world.crossings.flatMap(c=>c.at);
const within=(ranges,s)=>ranges.some(([a,b])=>s>=a&&s<b);
const tunnel=s=>within(tunnelRanges,s),town=s=>within(world.streets,s),snowy=s=>within(world.snow,s);
function heading(s){
let a=0;
for(const [start,len,turn] of bends)
a+=turn*(.5-.5*cos(PI*clamp((s-start)/len)));
return a}
for(let i=-45,x=0,z=45;i<=total+660;i++){
const a=heading(i);centers[i]=V(x,world.height(i),z);angles[i]=a;x+=sin(a);z-=cos(a)}
function at(s,l=0,h=0){let i=floor(s),a=mix(angles[i],angles[i+1],s-i);return centers[i].clone().lerp(centers[i+1],s-i).add(V(cos(a)*l,h,sin(a)*l))}
const turn=s=>angles[floor(s+24)]-angles[floor(s-7)];
// Road coordinates of a world point near distance s, without allocating.
function toRoad(p,s,out){
 for(let k=0;k<2;k++){const i=floor(s),c=centers[i],a=angles[i],dx=p.x-c.x,dz=p.z-c.z;s=i+dx*sin(a)-dz*cos(a);out.set(s,dx*cos(a)+dz*sin(a),p.y-c.y)}
 return out
}
// Whether a point near distance s keeps r metres from every road point up to
// `reach` metres along, so no other bend runs through what stands there.
function roadClear(p,s,r,reach=700){
 for(let k=max(-44,floor(s)-reach);k<min(total+650,s+reach);k+=3){const c=centers[k];if((c.x-p.x)**2+(c.z-p.z)**2<r*r)return false}
 return true
}
// A ramp deck rises over x from its foot to a lip of height top at len: a
// curve into a 3 m straight lip, so a launch is the same at any frame rate.
const deck=(x,len,top)=>{const c=len-3,m=top/(c/2+3);return x<=0||x>len?0:x<c?m*x*x/(2*c):m*(x-c/2)};
// The drivable surface's height above the road: lane ramps 2.8 m wide, 15 m
// to a 1.25 m lip, and the bus jump 3.5 m wide from just over the centre
// line, 22 m to a 2 m lip, leaving the outer lane to the bus. The car rides
// a deck with its centre up to half a metre past the edge.
function stunt(s,o){
 let h=0;
 for(const [lip,lane] of ramps)if(abs(o-lane)<1.9)h=max(h,deck(s-lip+15,15,1.25));
 return abs(o-1.3)<2.25?max(h,deck(s-busJump+22,22,2)):h
}
// A pad is 5.6 m long round its s and 2.6 m wide.
const onPad=(s,o)=>pads.some(([p,lane])=>abs(s-p)<2.8&&abs(o-lane)<1.4);
const pedestrianSign=new T.MeshBasicMaterial({side:T.DoubleSide,map:texture(192,192,c=>{
 c.fillStyle='#ffcb48';c.fillRect(0,0,192,192);
 c.fillStyle='#13234b';c.fillRect(9,9,174,174);
 c.fillStyle='#fff9e9';c.beginPath();c.moveTo(96,18);c.lineTo(174,157);c.lineTo(18,157);c.fill();
 c.fillStyle=c.strokeStyle='#18192d';c.lineCap='round';c.lineJoin='round';c.lineWidth=10;
 c.beginPath();c.arc(100,65,10,0,Math.PI*2);c.fill();
 for(const path of [[98,82,92,109,74,134],[92,109,108,116,114,134],[74,103,98,82,119,102]]){
 c.beginPath();for(let i=0;i<path.length;i+=2)c.lineTo(path[i],path[i+1]);c.stroke()}
 for(let i=0;i<6;i++)c.fillRect(49+i*16,144,10,6)
})});
function zebra(s){
 for(let d of [-1,1]){
  const l=7.65*d;
  box(s-5,l,2.1,.12,4,.12,0x231832);
  box(s-5,l,3.54,1.81,1.81,.15,0x272139);
  const a=(x,y)=>at(s-5.1,l+x,y);
  quad(pedestrianSign,a(-.87,2.67),a(.87,2.67),a(.87,4.41),a(-.87,4.41),0xffffff);
  box(s-5,l,4.56,1.42,.16,.17,0xffcb43,lit);
  flare(group,at(s-5.15,l,4.57),4,0xffac20,.65);
  for(let n=0;n<6;n++)box(s-11-3*n,d*6.53,.042,.15,.035,.43,0xffb33e,lit)
 }
 strip(s-4,s-3.68,-6.25,6.25,.025,0xfff3cf);
}
// Gantries over the open road sign two places with the distance to go.
function roadSign(name,km){
 const map=texture(512,256,c=>{c.fillStyle='#191834';c.fillRect(0,0,512,256);c.strokeStyle='#adffe4';c.lineWidth=8;c.strokeRect(14,14,484,228);
  c.textAlign='center';c.font='italic 1000 72px Arial';c.fillStyle='#fff2d8';c.fillText(name,256,114,450);c.fillStyle='#adffe4';c.fillText(km,256,206,450)});
 return new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:true})
}
const gantries=new Map(world.signs.map(([s,...signs])=>[s,signs.map(([name,to])=>roadSign(name,((to-s)/1000).toFixed(1)+' KM'))]));
function gantry(s){
 for(const d of [-1,1]){box(s,d*8.7,4.75,.5,9.5,.5,0x2a1b37);box(s,d*8.7,.3,1,.6,1,0x3a2e46)}
 for(const y of [6.15,9.35])box(s+.45,0,y,17.9,.3,.3,0x2c2340);
 gantries.get(s).forEach((sign,i)=>{
  const l=7.2*i-3.6;
  box(s+.2,l,7.75,6.9,3.6,.14,0x191834);
  quad(sign,at(s,l-3.3,6.05),at(s,l+3.3,6.05),at(s,l+3.3,9.45),at(s,l-3.3,9.45),0xffffff);
  box(s-.5,l,9.8,5.6,.12,.3,0xfff0c4,lit);flare(group,at(s-.6,l,9.7),4,0xfff0c4,.45)
 })
}
// Three boards per bend, away from the pedestrian approaches.
const arrows=new Set();
for(const [start,len] of bends){
 const mid=2*Math.round((start+.42*len)/2);
 for(let j of [-16,0,16])if(!crossings.some(x=>abs(x-mid-j)<37))arrows.add(mid+j)
}
const tint=s=>new T.Color(tunnel(s)?world.colors.tunnel[0]:world.colors.road).multiplyScalar((tunnel(s)?1.45:.73)+.35*cos(s*PI/16)**6+.12*sin(s*.083));
// Glowing chevrons on pads and ramp decks: uv.y numbers the chevrons, and a
// light runs along them toward the front with the clock (still with camera
// motion off).
const chevronMat=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,
 uniforms:{seconds:skyTime,motion:animate.motion,fogColor:{value:scene.fog.color},fogDensity:{get value(){return scene.fog.density}}},
 vertexShader:`varying vec3 tint;varying float k,depth;
void main(){vec4 v=modelViewMatrix*vec4(position,1.);tint=color;k=uv.y;depth=-v.z;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`uniform float seconds,motion,fogDensity;uniform vec3 fogColor;varying vec3 tint;varying float k,depth;
void main(){
 float run=motion>0.?smoothstep(.55,1.,fract(k*.25-seconds*1.8)):0.,d=fogDensity*depth;
 gl_FragColor=vec4(mix(tint*(.8+.7*run),fogColor,1.-exp(-d*d)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
// V-shaped bands b long along x from 0 to len, swept back v at the edges
// (half-width w), cycling through [material, colour] pairs; p(x, u) places a
// point x along and u across.
function chevrons(p,len,w,b,v,looks){
 for(let k=0;k*b<len+v;k++){
  const [m,c]=looks[k%looks.length],q=(x,u)=>p(clamp(x-v*abs(u)/w,0,len),u),x=k*b;
  quad(m,q(x,-w),q(x,0),q(x+b,0),q(x+b,-w),c,k,k);quad(m,q(x,0),q(x,w),q(x+b,w),q(x+b,0),c,k,k)
 }
}
// Boost pads: cyan chevrons on a dark glassy plate with lit edges.
function boostPad(s,lane){
 const p=(x,u)=>at(s-2.8+x,lane+u,.03);
 chevrons(p,5.6,1.15,.7,.8,[[lit,0x17132e],[chevronMat,0x3fe9ff]]);
 for(const d of [-1,1])quad(lit,p(0,d*1.15),p(0,d*1.3),p(5.6,d*1.3),p(5.6,d*1.15),0x9cfbff);
 flare(group,at(s,lane,.4),4.5,0x37dcff,.32)
}
// Jump ramps: a chevron deck rising to the lip on solid sides, lit strips
// along the top edges and lamps at the lip. The bus jump spans both own
// lanes with two-tone chevrons, striped sides, a row of lamps along its lip,
// arrow boards on the approach and flags.
function jumpRamp(lip,lane,w,len,top,bus){
 const foot=lip-len,p=(x,u,y=0)=>at(foot+x,lane+u,deck(x,len,top)+y),n=Math.ceil(len);
 chevrons(p,len,w,bus?1.3:1,bus?2:.9,bus?[[solid,0x2b2040],[chevronMat,0xffa23a],[solid,0x2b2040],[chevronMat,0xff4f9b]]:[[solid,0x2b2040],[chevronMat,0xffa23a]]);
 for(const d of [-1,1]){
  for(let i=0;i<n;i++){
   const x0=i*len/n,x1=(i+1)*len/n,u=d*w,r=(x,y)=>at(foot+x,lane+u,y);
   quad(solid,r(x0,0),r(x1,0),p(x1,u),p(x0,u),bus&&i%2?0xffa23a:0x3a2a50);
   quad(lit,p(x0,u+d*.015,-.28),p(x1,u+d*.015,-.28),p(x1,u+d*.015,-.04),p(x0,u+d*.015,-.04),bus?0xff6aa8:0x6ff3ff)
  }
  box(lip-.1,lane+d*(w-.12),top+.1,.2,.2,.2,0xfff0c4,lit);flare(group,at(lip-.1,lane+d*(w-.12),top+.12),4,0xffb054,1)
 }
 quad(solid,at(lip,lane-w,0),at(lip,lane+w,0),at(lip,lane+w,top),at(lip,lane-w,top),0x2a2038);
 quad(lit,at(lip+.015,lane-w,top-.2),at(lip+.015,lane+w,top-.2),at(lip+.015,lane+w,top-.06),at(lip+.015,lane-w,top-.06),0xffd28a);
 if(!bus)return;
 for(let u=-w+.75;u<w;u+=1.5){box(lip-.1,lane+u,top+.08,.16,.16,.16,0xfff6d8,lit);flare(group,at(lip-.1,lane+u,top+.1),1.8,0xffc070,.7)}
 for(const d of [-1,1]){
  // Flags on poles at the lip, arrow boards facing the approach.
  const l=d*7.7,a=(x,u,y)=>at(foot-24,l+u,y);
  box(lip,l,3.1,.12,6.2,.12,0x2a1b37);quad(lit,at(lip,l,6.1),at(lip,l,4.8),at(lip,l+d*1.7,5.45),at(lip,l+d*1.7,5.45),d<0?0x5ff3ff:0xff4f9b);
  box(foot-24,l,1.1,.12,2.2,.12,0x2a1b37);quad(lit,a(-1,1.6),a(1,1.6),a(1,3.4),a(-1,3.4),0x241634);
  for(const y of [2.05,2.75])quad(lit,a(-.75,y-.2),a(0,y+.25),a(.75,y-.2),a(0,y+.08),0xffa23a);
  flare(group,a(0,2.5),5,0xff8a3a,.45)
 }
}
// Both lanes' ramps, the bus jump and the pads that start in a section.
function stunts(start){
 const here=s=>s>=start&&s<start+64;
 for(const [lip,lane] of ramps)if(here(lip))jumpRamp(lip,lane,1.4,15,1.25);
 if(here(busJump))jumpRamp(busJump,1.3,1.75,22,2,true);
 for(const [p,lane] of pads)if(here(p))boostPad(p,lane)
}
const finish=signTex('FINISH','#191834','#adffe4');
const nearZebra=s=>crossings.some(x=>abs(s-x)<=12);
// The road from s to s+2.
function roadStep(s){
const e=s+2,t=tunnel(s),clear=!nearZebra(s),onZebra=crossings.some(x=>abs(s+1-x)<2);
const {line,zebra:stripes,verge,rail,lamp,bend,tunnel:walls,tunnelLight:glow,portal}=world.colors;
if(crossings.includes(s))zebra(s);
if(onZebra)for(let i=-6;i<=6;i++)strip(s,e,i-.325,i+.325,.028,stripes);
if(gantries.has(s))gantry(s);
quad(pavement,at(s,-7),at(s,7),at(e,7),at(e,-7),tint(s),s/14,e/14,tint(e));
for(const d of [-1,1]){
if(onZebra)strip(s,e,7*d,9.5*d,.01,verge[2],.23);
else{
 strip(s,e,d*.06,d*.15,.012,line[0]);
 strip(s,e,d*6.28,d*6.4,.013,line[1]);
 if(s%10===0&&clear)strip(s,s+3,d*3.1,d*3.18,.014,line[2]);
 strip(s,e,7*d,7.15*d,0,verge[0],.23);strip(s,e,7.15*d,9.5*d,.23,verge[1])
}
if(t){
 strip(s,e,7.8*d,7.8*d,.2,walls[1],7);strip(s,e,7.72*d,7.72*d,1,walls[2],1.3);
 strip(s,e,7.74*d,7.74*d,4.9,walls[3],5.1);
 if(s%8===0){box(s,7.67*d,3.35,.2,6.7,.16,walls[4]);box(s,d*3,6.49,.38,.07,5,glow[0],lit);flare(group,at(s,d*3,6.3),4,glow[1],.55)}
 continue
}
world.side(s,d);
if(world.rail(s,d)){
 for(const y of [.53,.95]){
  strip(s,e,d*7.28,d*7.28,y,rail[0],y+.18);
  strip(s,e,d*7.17,d*7.35,y+.18,rail[1])
 }
 if(s%4===0){box(s,d*7.37,.67,.2,1.34,.2,rail[2]);box(s,d*7.23,1.14,.16,.13,.22,rail[3],lit)}
}
if(clear&&s%32===0&&world.lamp(s,d)){
 box(s,d*7.45,3.9,.13,7.8,.13,lamp[0]);
 box(s,d*6.58,7.78,1.9,.12,.12,lamp[1]);
 box(s,d*5.81,7.68,.7,.14,.53,lamp[2],lit);
 flare(group,at(s,d*5.81,7.52),5.5,lamp[3],.9)
}
if(clear&&turn(s+5)*d<-.06&&arrows.has(s)){
 const p=(n,h)=>at(s+n,d*7.38,h),q=(n,h)=>at(s+n,d*7.31,h);
 quad(lit,p(-2,1.27),p(2,1.27),p(2,3.55),p(-2,3.55),bend[0]);
 for(const f of [-1,1])quad(lit,q(-1.6,2.4+f*.95),q(-.32,2.4+f*.95),q(1.7,2.4),q(.5,2.4),bend[1]);
 flare(group,at(s,d*7.2,2.4),5,bend[2],.48)
}
}
if(t){
 strip(s,e,-8,8,6.6,walls[5]);
 for(const d of [-1,1]){
  strip(s,e,7.61*d,7.61*d,1.44,glow[2],1.51);
  strip(s,e,7.6*d,6.35*d,5.51,walls[6],6.58);
  strip(s,e,7.36*d,7.36*d,.32,glow[3],.43);
  if(s%8===0)box(s,d*7.57,3.03,.22,2.31,.15,glow[4],lit)
 }
 if(s%8===0)box(s,0,6.49,15.7,.2,.16,walls[7])
}
// Portals: a headwall wide and tall enough to hide where the mountain over
// the tunnel (terrain.js) meets the road's cutting. The rock face is set back
// round a pale concrete frame; in the snow it wears some.
if(t!==tunnel(s-1)){
 const ice=snowy(s);
 box(s+.6,0,12.4,64,11.8,2.4,ice?0x544c70:portal[0]);for(const d of [-1,1])box(s+.6,20*d,-4.5,24,22,2.4,ice?0x5f577e:portal[1]);
 box(s-.4,0,7.35,19.4,1.5,1.4,portal[2]);for(const d of [-1,1])box(s-.4,9*d,3.3,1.4,6.6,1.4,portal[3]);
 box(s-1.15,0,6.74,16,.22,.11,portal[4],lit);
 for(const [l,w,h] of [[-27,10,8],[-14,9,6],[-1,11,7],[12,8,6],[25,11,9]])shape(stone,s+1.5,l,17.6,w,h,6,ice?0xcdc6e2:portal[0],solid,l*.3,.2)
}
if(s===6||s===total)for(let j=0;j<3;j++)for(let m=-14;m<14;m++)strip(s+j*.5,s+j*.5+.5,m*.5,m*.5+.5,.024,(j+m)%2?0x241a32:0xffe1c9);
if(s===total){for(const d of [-1,1])box(s,6.9*d,4,.45,8,.45,0x241933);quad(finish,at(s,-7,5),at(s,7,5),at(s,7,8.5),at(s,-7,8.5),0xffffff)}
}
// Now the world can make its own materials and one-off pieces.
world.setup();
