'use strict';
// The road, for every world: its line through space, the stunts on it, and the
// asphalt, kerbs, rails, lamps, signs, crossings and tunnels of each section.
// Everything comes from the world's own data (worlds.js).
const centers=[],angles=[],{bends,pads,ramps,tunnels:tunnelRanges}=world;
// Per metre like the two above: half the road's width, its soft shoulder left
// and right, and its fall to the right per metre, from the bends' own banks.
const halves=[],shoulders=[[],[]],tilts=[];
// Without a bus jump its lip lies far before the start.
const busJump=world.busJump??-1e5,crossings=world.crossings.flatMap(c=>c.at);
const within=(ranges,s)=>ranges.some(([a,b])=>s>=a&&s<b);
// The road to a secret place (secrets.js). While the car is on one it lies in the arrays
// above in place of the road between its two ends, so at(), turn(), roadAt() and all that
// follows them go along it, and s stays what it is: the metres of the ride.
let detour=null;
const onDetour=s=>detour!==null&&s>=detour.from&&s<detour.to;
function lay({from,own}){[centers,angles,halves,...shoulders,tilts].forEach((road,k)=>own[k].forEach((v,i)=>{own[k][i]=road[from+i];road[from+i]=v}))}
function take(path){if(path===detour)return;if(detour)lay(detour);detour=path;if(path)lay(path)}
// Runs fn on that road, or on the road of the world with null, wherever the car is.
function along(path,fn){const was=detour;take(path);try{return fn()}finally{take(was)}}
// Where the edge of the road opens to such a road: [{side,from,to,site}], see secrets.js.
const forks=[],forkAt=(s,d)=>forks.find(f=>f.side===d&&s>=f.from&&s<f.to);
const tunnel=s=>onDetour(s)||within(tunnelRanges,s);
// The tunnel at s, the side on which it opens to the view (0 if neither) and how
// much of sun and sky it shuts out.
const bore=s=>tunnelRanges.find(([a,b])=>s>=a&&s<b),openSide=s=>onDetour(s)?0:bore(s)?.[4]||0,gloom=s=>tunnel(s)?openSide(s)?.45:1:0;
const town=s=>within(world.streets,s),snowy=s=>within(world.snow,s);
// The world's colours at s. Where one area passes into the next they are mixed, in
// steps too small to see, each made once.
const mixedColors=new Map();
function colorsAt(s){
 const {areas,colors}=world,i=areas.findLastIndex(([from])=>s>from);if(i<0)return colors;
 const [from,over,to]=areas[i],step=Math.round(32*T.MathUtils.smoothstep(s,from,from+over));if(step===32)return to;
 const blend=(a,b)=>a===b?a:typeof a==='number'?new T.Color(a).lerp(new T.Color(b),step/32).getHex():Array.isArray(a)?a.map((v,i)=>blend(v,b[i%b.length])):Object.fromEntries(Object.keys(a).map(k=>[k,blend(a[k],b[k])]));
 let c=mixedColors.get(i*32+step);if(!c)mixedColors.set(i*32+step,c=blend(i?areas[i-1][2]:colors,to));
 return c
}
function heading(s){
if(detour)return between(angles,s);
let a=0;
for(const [start,len,turn] of bends)
a+=turn*(.5-.5*cos(PI*clamp((s-start)/len)));
return a}
for(let i=-45,x=0,z=45;i<=total+660;i++){
const a=heading(i);centers[i]=V(x,world.height(i),z);angles[i]=a;x+=sin(a);z-=cos(a);
halves[i]=(typeof world.width==='function'?world.width(i):world.width)/2;
for(const j of [0,1])shoulders[j][i]=world.shoulder(i,2*j-1);
tilts[i]=Math.tan(bends.reduce((t,[start,len,turn,bank=0])=>t+Math.sign(turn)*bank*sin(PI*clamp((i-start)/len))**2,0))}
const between=(list,s)=>{const i=floor(s);return mix(list[i],list[i+1],s-i)};
const half=s=>between(halves,s);
// Lanes spread with the road: 1.65, 4.7 and -3.52 are places on a 14 m road.
const spread=s=>half(s)/7;
// How much further out the edge is than on a 14 m road, on side d (-1 or 1).
// All that stands along the road counts from there: d*(9.5+out(s,d)).
const out=(s,d)=>half(s)-7+between(shoulders[d<0?0:1],s);
// How far the surface lies below the centre line at l: the road and its verges
// lean as one, and the slopes beside them level out again up to 43 m away.
function drop(s,l){
 const t=between(tilts,s);if(!t)return 0;
 const d=l<0?-1:1,edge=9.5+out(s,d),a=abs(l);
 return t*d*(a<edge?a:edge*clamp((43-a)/(43-edge)))
}
function at(s,l=0,h=0){let i=floor(s),a=mix(angles[i],angles[i+1],s-i);return centers[i].clone().lerp(centers[i+1],s-i).add(V(cos(a)*l,h-drop(s,l),sin(a)*l))}
// The angle the road leans to the right, for all that lies or stands on it.
const lean=s=>Math.atan(between(tilts,s));
// The road under the car, for driveStep. One object, filled again each step.
const underCar={...plainRoad};
function roadAt(s){
 const i=floor(s);
 underCar.half=half(s);underCar.left=between(shoulders[0],s);underCar.right=between(shoulders[1],s);underCar.paved=false;
 if(!detour)for(const f of forks)if(f.open&&s>=f.from&&s<f.leave){underCar[f.side<0?'left':'right']+=f.room(s);underCar.paved=true}
 underCar.tilt=between(tilts,s);underCar.slope=world.hills?centers[i+1].y-centers[i].y:0;
 return underCar
}
const turn=s=>angles[floor(s+24)]-angles[floor(s-7)];
// Road coordinates of a world point near distance s, without allocating. Where the road has no
// more points, 45 m before the start, it counts straight on from the last one.
function toRoad(p,s,to){
 for(let k=0;k<2;k++){const i=clamp(floor(s),-45,total+659),c=centers[i],a=angles[i],dx=p.x-c.x,dz=p.z-c.z;s=i+dx*sin(a)-dz*cos(a);const l=dx*cos(a)+dz*sin(a);to.set(s,l,p.y-mix(c.y,centers[i+1].y,s-i)+drop(s,l))}
 return to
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
const rampLanes=ramps.map(([s,lane])=>[s,lane*spread(s)]),padLanes=pads.map(([s,lane])=>[s,lane*spread(s)]);
function stunt(s,o){
 if(onDetour(s))return 0;
 let h=0;
 for(const [lip,lane] of rampLanes)if(abs(o-lane)<1.9)h=max(h,deck(s-lip+15,15,1.25));
 return abs(o-1.3)<2.25?max(h,deck(s-busJump+22,22,2)):h
}
// A pad is 5.6 m long round its s and 2.6 m wide.
const onPad=(s,o)=>!onDetour(s)&&padLanes.some(([p,lane])=>abs(s-p)<2.8&&abs(o-lane)<1.4);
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
 const w=s=>half(s)-7;
 for(let d of [-1,1]){
  const l=(7.65+w(s-5))*d;
  box(s-5,l,2.1,.12,4,.12,0x231832);
  box(s-5,l,3.54,1.81,1.81,.15,0x272139);
  const a=(x,y)=>at(s-5.1,l+x,y);
  quad(pedestrianSign,a(-.87,2.67),a(.87,2.67),a(.87,4.41),a(-.87,4.41),0xffffff);
  box(s-5,l,4.56,1.42,.16,.17,0xffcb43,lit);
  flare(group,at(s-5.15,l,4.57),4,0xffac20,.65);
  for(let n=0;n<6;n++)box(s-11-3*n,d*(6.53+w(s-11-3*n)),.042,.15,.035,.43,0xffb33e,lit)
 }
 stripe(s-4,s-3.68,-6.25-w(s-4),6.25+w(s-4),.014,0xfff3cf);
}
// Gantries over the open road sign two places with the distance to go.
function roadSign(name,km){
 const map=texture(512,256,c=>{c.fillStyle='#191834';c.fillRect(0,0,512,256);c.strokeStyle='#adffe4';c.lineWidth=8;c.strokeRect(14,14,484,228);
  c.textAlign='center';c.font='italic 1000 72px Arial';c.fillStyle='#fff2d8';c.fillText(name,256,114,450);c.fillStyle='#adffe4';c.fillText(km,256,206,450)});
 turned(map);
 return new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:true})
}
const gantries=new Map(world.signs.map(([s,...signs])=>[s,signs.map(([name,to])=>roadSign(name,((to-s)/1000).toFixed(1)+' KM'))]));
function gantry(s){
 const L=out(s,-1),R=out(s,1);
 for(const d of [-1,1]){const l=d*(8.7+out(s,d));box(s,l,4.75,.5,9.5,.5,0x2a1b37);box(s,l,.3,1,.6,1,0x3a2e46)}
 for(const y of [6.15,9.35])box(s+.45,(R-L)/2,y,17.9+L+R,.3,.3,0x2c2340);
 gantries.get(s).forEach((sign,i)=>{
  const l=7.2*i-3.6;
  box(s+.2,l,7.75,6.9,3.6,.14,0x191834);
  quad(sign,at(s,l-3.3,6.05),at(s,l+3.3,6.05),at(s,l+3.3,9.45),at(s,l-3.3,9.45),0xffffff);
  box(s-.5,l,9.8,5.6,.12,.3,0xfff0c4,lit);flare(group,at(s-.6,l,9.7),4,0xfff0c4,.45)
 })
}
// A suspended span, with its feet outside both kerbs. Local x points left.
function festoon(s,h,sag,count,hang){
 const p=azure.pen(azure.stand(s,0,0,-PI/2)),edge=d=>d*(8.66+out(s,-d));
 const knot=i=>{const t=i/count;return [mix(edge(-1),edge(1),t),h+sag*(2*t-1)**2,0]};
 for(const d of [-1,1]){const x=edge(d);p.box(x,(h+sag-2)/2,0,.14,h+sag+2,.14,0x353048)}
 for(let i=0;i<count;i++){
  const a=knot(i),b=knot(i+1);metro.rod(p,a,b,.052,0x342839);hang(p,a,b,i)
 }
}
// Three boards per bend, away from the pedestrian approaches.
const arrows=new Set();
for(const [start,len] of bends){
 const mid=2*Math.round((start+.42*len)/2);
 for(let j of [-16,0,16])if(!crossings.some(x=>abs(x-mid-j)<37))arrows.add(mid+j)
}
const tint=s=>new T.Color(gloom(s)>.5?colorsAt(s).tunnel[0]:colorsAt(s).road).multiplyScalar((gloom(s)>.5?1.45:.73)+.35*cos(s*PI/16)**6+.12*sin(s*.083));
// Glowing chevrons on pads and ramp decks: uv.y numbers the chevrons, and a
// light runs along them toward the front with the clock.
const chevronMat=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,
 uniforms:{seconds:skyTime,fogColor:{value:scene.fog.color},fogDensity:{get value(){return scene.fog.density}}},
 vertexShader:`varying vec3 tint;varying float k,depth;
void main(){vec4 v=modelViewMatrix*vec4(position,1.);tint=color;k=uv.y;depth=-v.z;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`uniform float seconds,fogDensity;uniform vec3 fogColor;varying vec3 tint;varying float k,depth;
void main(){
 float run=smoothstep(.55,1.,fract(k*.25-seconds*1.8)),d=fogDensity*depth;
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
 for(const [lip,lane] of rampLanes)if(here(lip))jumpRamp(lip,lane,1.4,15,1.25);
 if(here(busJump))jumpRamp(busJump,1.3,1.75,22,2,true);
 for(const [p,lane] of padLanes)if(here(p))boostPad(p,lane)
}
const finish=signTex('FINISH','#191834','#adffe4');
// A beam over the road or a part of it leans with it, end to end.
const span=(s,l,y,w,h,d,col,mat)=>box(s,l,y,w/cos(lean(s)),h,d,col,mat,0,-lean(s));
// A pillar between two openings of a tunnel, with a haunch to each side in `ways`.
function pillar(s,d,ways){
 const {tunnel:walls}=colorsAt(s),p=(n,l,y)=>at(s+n,d*(l+out(s,d)),y);
 box(s,d*(8.05+out(s,d)),2.6,.7,5.3,1.8,walls[1]);
 for(const f of ways){
  for(const l of [7.76,8.4])quad(surface.concrete,p(.9*f,l,3.9),p(.9*f,l,5.2),p(3.1*f,l,5.2),p(3.1*f,l,5.2),walls[1]);
  quad(surface.concrete,p(.9*f,7.76,3.9),p(.9*f,8.4,3.9),p(3.1*f,8.4,5.2),p(3.1*f,7.76,5.2),walls[6])
 }
}
// The rock beside a portal's headwall, from its end down to the land. ahead: 1 at
// the entrance, -1 at the exit.
function flank(s,d,ahead,col){
 const rows=[[-3,()=>-30],[-1.4,y=>y],[13,y=>y-6]].map(([n,high])=>[17.6,15.8,11.5,7.5,1].map((y,i)=>
  at(s+.6+ahead*(n-1.3*(i&1)),d*(26+7*i+out(s,d)),high(y))));
 const was=indoor,made=colorsAt(s).land.drawn?surface.ledge:surface.rock;indoor=0;
 for(let r=0;r<2;r++)for(let i=0;i<4;i++){
  const p=rows[r],q=rows[r+1];
  for(const f of (i+r)&1?[[p[i],p[i+1],q[i]],[p[i+1],q[i+1],q[i]]]:[[p[i],p[i+1],q[i+1]],[p[i],q[i+1],q[i]]])quad(made,...f,f[2],col)
 }
 indoor=was
}
const nearZebra=s=>crossings.some(x=>abs(s-x)<=12);
// A broad cross street supplies its own surface and paint across both verges.
const junctions=world.crossings.flatMap(({at,span})=>span?at.map(s=>[s-span,s+span]):[]);
// A negative width marks paint. It shares the asphalt's texture coordinates
// and reflections, including where a stripe runs diagonally across the road.
function roadPaint(a,b,c,d,h,col){
 const color=new T.Color(col);
 for(const [s,l] of [a,b,c,c,d,a])emit(pavement,at(s,l,h),color,.5+l/14,s/14,-half(s))
}
function stripe(s,e,l,r,y,col,l2=l,r2=r){
 roadPaint([s,l],[s,r],[e,r2],[e,l2],y,col)
}
// The road from s to s+2. Its numbers are those of a 14 m road: w and w2 widen
// it at the near and the far end, and a pair for each side moves the edge.
function roadStep(s){
const e=s+2,t=tunnel(s),clear=!nearZebra(s),onZebra=crossings.some(x=>abs(s+1-x)<2);
const {line,zebra:stripes,verge,gravel,rail,wall,lamp,bend,tunnel:walls,tunnelLight:glow,portal,land}=colorsAt(s);
// In a tunnel: how far in, how far to go, the side with a view and whether it is open to it here.
const tube=bore(s),into=t&&s-tube[0],left=t&&tube[1]-s,view=openSide(s),gallery=view&&into>=16&&left>16;
const w=half(s)-7,w2=half(e)-7,lane=spread(s),narrow=half(s)<5.5;
const junction=within(junctions,s);
if(crossings.includes(s)&&!junction)zebra(s);
if(onZebra&&!junction)for(let n=floor(6.1+w),i=-n;i<=n;i++)stripe(s,e,i-.325,i+.325,.028,stripes);
if(gantries.has(s))gantry(s);
// The asphalt's u counts metres from the centre, 14 to a tile; half the width goes
// along for the shader.
const near=tint(s),far=tint(e),asphalt=(s,l,c)=>emit(pavement,at(s,l),c,.5+l/14,s/14,half(s));
// Where the lean changes the asphalt twists: narrow lanes keep it under the lines.
for(let i=0,n=tilts[s]===tilts[e]?1:14;i<n;i++){
 const u=2*i/n-1,v=2*(i+1)/n-1,l=u*(7+w),r=v*(7+w),l2=u*(7+w2),r2=v*(7+w2);
 asphalt(s,l,near);asphalt(s,r,near);asphalt(e,r2,far);asphalt(e,r2,far);asphalt(e,l2,far);asphalt(s,l,near)
}
if(junction)return;
// One lane each way has a dashed centre line, two have the double one.
if(narrow&&!onZebra&&!(s&4))stripe(s,e,-.06,.06,.012,line[0]);
// A strip along the edge on side d, l to r metres out on a 14 m road, h high at r.
const edge=(d,l,r,y,col,h,m)=>{const o=out(s,d),o2=out(e,d);strip(s,e,d*(l+o),d*(r+o),y,col,h,m,d*(l+o2),d*(r+o2))};
for(const d of [-1,1]){
const o=out(s,d),o2=out(e,d),fork=forkAt(s,d);
if(onZebra)edge(d,7,9.5,.01,verge[2],.23);
else{
 if(!narrow)stripe(s,e,d*.06,d*.15,.012,line[0]);
 if(!fork?.gap(s)||s%8<4)stripe(s,e,d*(6.28+w),d*(6.4+w),.013,line[1],d*(6.28+w2),d*(6.4+w2));
 if(!narrow&&s%10===0&&clear){
  const l=d*3.1*lane,r=d*3.1*spread(s+3);
  stripe(s,s+3,l,l+d*.105,.014,line[2],r,r+d*.105)
 }
 if(o>w||o2>w2)strip(s,e,d*(7+w),d*(7+o),.004,gravel[s/2&1],.02,surface.gravel,d*(7+w2),d*(7+o2));
 // Flush painted apex blocks follow the bank. Leave the outside of the
 // bend to the direction boards, and never paint across a fork or a crossing.
 const curve=turn(s+1)*d;
 if(clear&&!t&&!fork&&curve>.075){
  const inner=6.49+.46*clamp((curve-.075)*7);
  stripe(s,e,d*(6.45+w),d*(inner+w),.016,s&4?line[1]:bend[2],d*(6.45+w2),d*(inner+w2))
 }
 if(!fork?.gap(s)){edge(d,7,7.15,0,verge[0],.23,surface.concrete);edge(d,7.15,9.5,.23,verge[1],.23,town(s)?surface.concrete:snowy(s)?surface.snow:surface.gravel)}
}
if(fork?.gap(s)){fork.site(s,d);continue}
if(t){
 // Open to the view from 16 m inside each mouth: a parapet, pillars 16 m apart and
 // a lintel. Outside lies the ground of the open road.
 const opened=gallery&&d===view;
 if(opened){
  edge(d,7.8,7.8,.2,walls[1],1);edge(d,7.72,8.42,1,walls[3],1);
  edge(d,7.8,7.8,5.2,walls[3],7);edge(d,7.8,8.42,5.2,walls[6],5.2)
 }else{
  edge(d,7.8,7.8,.2,walls[1],7);edge(d,7.72,7.72,1,walls[2],1.3);
  edge(d,7.74,7.74,4.9,walls[3],5.1)
 }
 if(d===view){
  const was=indoor;indoor=0;world.side(s,d);
  if(opened)edge(d,8.35,8.35,-.2,walls[1],1);else edge(d,8.35,8.35,.1,land.rock[0],5.3,surface.rock);
  indoor=was;
  // None beside the last one, when the length leaves too little between them.
  if(left===16||opened&&into%16===0&&left>22)pillar(s,d,left===16?[-1]:into===16?[1]:[-1,1])
 }
 if(!opened&&into%24<6){
  const k=into%24;
  edge(d,7.59,7.59,1.9+k*.19,glow[2],2.08+k*.19,lit);
  edge(d,7.59,7.59,4.35-k*.19,glow[2],4.53-k*.19,lit)
 }
 if(s%8===0){if(!opened)box(s,(7.67+o)*d,3.35,.2,6.7,.16,walls[4]);box(s,d*3*lane,6.49,.38,.07,5,glow[0],lit);flare(group,at(s,d*3*lane,6.3),4,glow[1],.55)}
 continue
}
(fork?.beside||world.side)(s,d);
const guard=!onZebra&&world.rail(s,d);
if(guard==='wall'){
 // A low wall of stone with a lighter coping.
 edge(d,7.22,7.22,.1,wall[0],.78,surface.ashlar);edge(d,7.16,7.66,.78,wall[2],.78);edge(d,7.16,7.16,.7,wall[2],.78);edge(d,7.6,7.6,-.4,wall[1],.78)
}else if(guard){
 // Two triangles for 2 m of steel; every other plate laps over the last, bolted at a post.
 const c=new T.Color(rail[0]),l=d*(7.27+o),l2=d*(7.27+o2),was=indoor;if(s%4===0)indoor=.004;
 for(const [n,m,y] of [[s,l,.48],[s,l,.94],[e,l2,.94]])emit(surface.beam,at(n,m,y),c);
 for(const [n,m,y] of [[e,l2,.94],[e,l2,.48],[s,l,.48]])emit(surface.beamEnd,at(n,m,y),c);
 indoor=was;
 if(s%4===0){box(s,d*(7.4+o),.5,.1,1.02,.17,rail[2],surface.steel);if(s%8===0)box(s,d*(7.36+o),1.05,.09,.1,.05,rail[3],lit)}
}
if(clear&&s%32===0&&world.lamp(s,d)){
 shape(pole,s,d*(7.45+o),3.9,.1,7.8,.1,lamp[0]);
 span(s,d*(6.58+o),7.78,1.9,.12,.12,lamp[1]);
 span(s,d*(5.81+o),7.68,.7,.14,.53,lamp[2],lit);
 flare(group,at(s,d*(5.81+o),7.52),5.5,lamp[3],.9)
}
if(clear&&turn(s+5)*d<-.06&&arrows.has(s)){
 const p=(n,h)=>at(s+n,d*(7.38+o),h),q=(n,h)=>at(s+n,d*(7.31+o),h);
 quad(lit,p(-2,1.27),p(2,1.27),p(2,3.55),p(-2,3.55),bend[0]);
 for(const f of [-1,1])quad(lit,q(-1.6,2.4+f*.95),q(-.32,2.4+f*.95),q(1.7,2.4),q(.5,2.4),bend[1]);
 flare(group,at(s,d*(7.2+o),2.4),5,bend[2],.48)
}
}
const L=out(s,-1),R=out(s,1),mid=(R-L)/2,more=L+R;
if(t){
 strip(s,e,-8-L,8+R,6.6,walls[5],undefined,undefined,-8-out(e,-1),8+out(e,1));
 for(const d of [-1,1]){
  if(forkAt(s,d)?.gap(s))continue;
  const opened=gallery&&d===view;
  if(!opened)edge(d,7.61,7.61,1.44,glow[2],1.51,lit);
  edge(d,7.6,6.35,5.51,walls[6],6.58);
  edge(d,7.36,7.36,.32,glow[3],.43,lit);
  if(s%8===0&&!opened)box(s,d*(7.57+out(s,d)),3.03,.22,2.31,.15,glow[4],lit)
 }
 if(s%8===0)span(s,mid,6.49,15.7+more,.2,.16,walls[7])
}
// Portals: a headwall wide and tall enough to hide where the mountain over
// the tunnel (terrain.js) meets the road's cutting. The rock face is set back
// round a pale concrete frame; in the snow it wears some.
if(t!==tunnel(s-1)){
 // Where the tunnel opens to a view, the wall ends just past the road.
 const ice=snowy(s),open=view||openSide(s-1),rock=world.flanks,far=d=>(d===open?11:rock?28:32)+out(s,d);
 // No sky between the wall of the open side and the headwall.
 if(open){const p=(l,y)=>at(s,open*(l+out(s,open)),y);quad(surface.concrete,p(7.7,0),p(8.1,0),p(8.1,6.7),p(7.7,6.7),portal[1])}
 if(rock)for(const d of [-1,1])if(d!==open)flank(s,d,t?1:-1,ice?0xcdc6e2:portal[0]);
 box(s+.6,(far(1)-far(-1))/2,12.4,far(1)+far(-1),11.8,2.4,ice?0x544c70:portal[0]);
 for(const d of [-1,1])box(s+.6,(far(d)/2+4+out(s,d)/2)*d,rock?-12:-4.5,far(d)-out(s,d)-8,rock?37:22,2.4,ice?0x5f577e:portal[1]);
 box(s-.4,mid,7.35,19.4+more,1.5,1.4,portal[2]);for(const d of [-1,1])box(s-.4,(9+out(s,d))*d,3.3,1.4,6.6,1.4,portal[3]);
 box(s-1.15,mid,6.74,16+more,.22,.11,portal[4],lit);
 for(const [l,w,h] of [[-27,10,8],[-14,9,6],[-1,11,7],[12,8,6],[25,11,9]])if(l*open<9)shape(stone,s+1.5,open?open*min(l*open,far(open)+1-w):l,17.6,w,h,6,ice?0xcdc6e2:portal[0],solid,l*.3,.2)
}
if(s===6||s===total)for(let j=0;j<3;j++)for(let n=floor(14+2*w),m=-n;m<n;m++)strip(s+j*.5,s+j*.5+.5,m*.5,m*.5+.5,.024,(j+m)%2?0x241a32:0xffe1c9);
if(s===total){for(const d of [-1,1])box(s,(6.9+out(s,d))*d,4,.45,8,.45,0x241933);quad(finish,at(s,-7-L,5),at(s,7+R,5),at(s,7+R,8.5),at(s,-7-L,8.5),0xffffff)}
}
// Now the world can make its own materials and one-off pieces.
world.setup();
