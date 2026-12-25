'use strict';
// The five drivers of a race (race.js). They have the player's rules but one: their
// tyres hold any bend, so they never crash into a wall, also where they don't drift.
// Each car is a createDrive() that driveStep moves over the same road, and a driver
// only decides how to steer and when to press gas, brake and Space. Nothing here
// touches the page or the scene, and all dice are thrown at the start, so the same
// race with the same player ends the same way every time.
const rivals=(()=>{
 // Colour, the lane they like on a straight (m), how much later than the others
 // they leave the grid (s) and how much faster they cruise (m/s).
 const drivers=[
  {name:'RIKO',color:0xe0283c,home:1.8,late:.05,pace:.8},
  {name:'NOOR',color:0xf2ede4,home:-1.6,late:.12,pace:.45},
  {name:'VEGA',color:0x7a4de8,home:3.4,late:.2,pace:0},
  {name:'DASH',color:0xf6b21c,home:-3.2,late:.3,pace:-.4},
  {name:'MILO',color:0x2f7df0,home:.4,late:.4,pace:-.8}];
 // cruise: the speed they let the gas go at (m/s, in the coupé that tops out at 70; in
 // another car the same share of its own).
 // wait: how much of the player's lead or lag they answer, in m/s at 250 m: behind
 // they cruise faster, ahead slower. drift: the share of bends they take for nitro,
 // from which part of the bend on. fault: the share of bends that goes wrong. pads and
 // jumps: the share of those they go for. line: how far to the inside they dare.
 const levels=[null,
  {name:'EASY',about:'Drift through the bends',cruise:60,wait:3,drift:.05,from:.2,fault:.24,pads:.08,jumps:.2,line:.45,late:.45},
  {name:'MEDIUM',about:'Use the nitro too',cruise:66,wait:1.5,drift:.42,from:.3,fault:.14,pads:.5,jumps:.5,line:.75,late:.2},
  {name:'HARD',about:'Every boost counts',cruise:70,wait:3,drift:.62,from:.34,fault:.08,pads:.8,jumps:.5,line:.9,late:0}];
 // The grid: two rows of three behind the start line, the player last. The road is
 // built from 32 m before the start, and the camera hangs 8 m behind the player.
 const slot=i=>({s:3.4-5.4*i,offset:i%2?2.3:-2.3});
 const stunts=[...ramps.map(([lip,lane])=>[lip,15,lane*spread(lip),1.4]),...busJump>0?[[busJump,22,1.3,1.75]]:[]].sort((a,b)=>a[0]-b[0]);
 const LENGTH=4.3,WIDTH=1.92;
 let field=[],level=levels[1];

 // They all drive the player's car.
 function reset(n,seed,car){
  level=levels[n];
  let dice=seed*7919%2147483647;
  const rand=()=>(dice=dice*16807%2147483647)/2147483647;
  for(let i=0;i<9;i++)rand();
  // Another order on the grid every race.
  const order=[0,1,2,3,4];
  for(let i=4;i>0;i--){const j=floor(rand()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
  field=drivers.map((who,i)=>{
   const place=slot(order[i]),d=Object.assign(createDrive(car),place,{follow:place.offset,glued:true});
   return {i,name:who.name,color:who.color,home:who.home,d,to:place.offset,tick:2*i,time:0,braking:false,touch:0,
    go:who.late+level.late*rand(),cruise:(level.cruise+who.pace)*handling[car].top/handling.coupe.top,
    // What they will do in each bend, at each pad and at each ramp.
    bends:bends.map(()=>({drift:rand()<level.drift,fault:rand()<level.fault?['early','late','wide','brake'][floor(4*rand())]:''})),
    pads:pads.map(()=>rand()<level.pads),jumps:stunts.map(()=>rand()<level.jumps)}
  })
 }
 // How far a car's middle can go to each side.
 const room=(s,side)=>4.55+out(s,side);
 // The line a driver would take alone: their own lane on a straight, the inside of a
 // bend, over a pad or a ramp they want.
 function line(r,s,v){
  const d=r.d,k=turn(min(s+.45*v,total+400)),side=Math.sign(k);
  const bend=clamp(abs(k)/.16),wide=r.fault==='wide'&&abs(k)>.12;
  let x=mix(r.home*spread(s),side*(wide?-room(s,-side)-1:level.line*(d.drifting?3:room(s,side))),wide?1:bend);
  pads.forEach(([p,lane],i)=>{if(r.pads[i]&&p>s&&p-s<110&&!wide)x=lane*spread(p)});
  stunts.forEach(([lip,,lane],i)=>{if(r.jumps[i]&&lip>s&&lip-s<130)x=lane});
  return x
 }
 // Where to steer: of all places across the road the one nearest that line with
 // the fewest cars in the way.
 function choose(r,cars){
  const d=r.d,{s,offset,speed}=d,want=line(r,s,speed);
  let best=1e9,to=r.to;
  const near=cars.filter(c=>c!==d&&abs(c.y-d.y)<2.5&&c.s-s>-14&&c.s-s<90);
  for(let x=-room(s,-1);x<=room(s,1);x+=.4){
   let cost=.35*(x-want)**2+.05*(x-offset)**2+.12*(x-r.to)**2;
   for(const c of near){
    const gap=c.s-s,closing=speed-c.speed,at=c.offset+.25*c.lateral,far=abs(x-at)/(2.5+abs(c.slip));
    if(far<1)cost+=(1-far)*(abs(gap)<5.6?60:gap>0?30*clamp(1.1-(gap-5.6)/(8+2.4*max(0,closing))):closing<-1?14*(1+gap/14):0);
    // Not through a car alongside.
    if(abs(gap)<5.6&&(x-at)*(offset-at)<0)cost+=80
   }
   // Onto a ramp straight, or past it with room to spare.
   stunts.forEach(([lip,len,lane,half])=>{
    const gap=lip-s,over=abs(x-lane);
    if(gap>-2&&gap<len+75&&over<half+1.5&&(over>half-.6||abs(want-lane)>.1))cost+=25
   });
   if(cost<best){best=cost;to=x}
  }
  r.to=to
 }
 // How to steer toward the place `to` across the road, holding the car against the push
 // of the bend.
 function steerTo(d,to,k,road){
  const {steer,push:thrown}=d.tune,pace=clamp(d.speed/30),push=k*thrown*(.38+.62*pace),carried=clamp(road.tilt*52,-abs(push),abs(push));
  const edge=clamp((abs(d.offset)-3.85-road.half+7)/1.58),hold=push-carried+d.offset*(.78+3.4*edge)*7/road.half;
  const sideways=clamp(1.7*(to-d.offset),-6,6);
  return clamp((hold+3.1*sideways+4*(sideways-d.lateral))/steer,-1,1)
 }
 function drive(r,dt,cars,ahead){
  const d=r.d,s=d.s,v=d.speed,{top}=handling[d.car],road=roadAt(s),k=turn(s),over=s>=total;
  const i=bends.findIndex(([from,len])=>s>=from-20&&s<from+len),plan=r.bends[i],from=i<0?0:(s-bends[i][0])/bends[i][1];
  r.fault=plan&&!over?plan.fault:'';
  if(r.tick++%10===0)choose(r,cars);
  const side=Math.sign(k);
  let input=steerTo(d,r.to,k,road);
  // Drift for nitro: Space from a set part of the bend, until it is charged and the
  // bend opens. Early and late are the player's own two mistakes.
  const ready=d.ready&&(abs(k)<.62*abs(d.peak)||d.hold>1.22);
  let hand=!!plan?.drift&&!over&&v>22&&!d.boost&&!d.air&&(d.drifting||from>level.from&&from<.8&&abs(k)>.12&&!r.drifted);
  if(d.drifting&&(r.fault==='early'?d.hold>.3:r.fault!=='late'&&ready||d.hold>1.6||abs(k)<.05))hand=false;
  if(d.drifting&&!hand)r.drifted=true;
  if(from<.1||from>.95)r.drifted=false;
  if(hand&&input*side<.5)input=side*(d.offset*side>3.6?.36:.55);
  // The speed they want, and never into the car in front.
  let cruise=over?clamp((total+380-s)*.4,0,26):r.cruise-(ahead===null?0:level.wait*clamp((s-ahead)/250,-1,1));
  // On the gas what a boost gave ebbs away slowest.
  const free=cruise,ebbing=!over&&v>top;
  let brake=over?v>cruise+2:r.fault==='brake'&&from>-.05&&from<.22&&v>34;
  for(const c of cars){
   const gap=c.s-s;
   if(c===d||gap<=0||gap>90||abs(c.offset-d.offset)>2.15+.8*abs(c.slip)||abs(c.y-d.y)>1.5)continue;
   // At a standstill nobody can steer: behind a car that hardly moves they keep the
   // room it takes to swing out, and creep past it.
   const slow=clamp(1-c.speed/8),free=max(0,gap-5.4-12*slow),safe=max(c.speed+min(1.1*free,sqrt(32*free)),4*slow);
   cruise=min(cruise,safe);if(v>safe+4)brake=true
  }
  r.braking=brake;
  const before=onPad(s,d.offset);
  driveStep(d,dt,input,brake,hand&&!brake,k,total+400,(v<cruise||ebbing&&cruise===free)&&!brake,stunt,road);
  if(!d.air&&d.y<.5&&!before&&onPad(d.s,d.offset))d.pad=padTime
 }
 // How far two cars are into each other sideways, 0 if they aren't.
 function touching(a,b,more=0){
  const x=b.offset-a.offset,z=b.s-a.s;
  if(abs(z)>5.2+more||abs(x)>4||abs(a.y-b.y)>1.1)return 0;
  let least=9;
  // Along the sides of either car, as they stand on the road.
  for(const t of [a.slip,b.slip])for(const [ux,uz] of [[cos(t),-sin(t)],[sin(t),cos(t)]]){
   const reach=c=>WIDTH/2*abs(ux*cos(c.slip)-uz*sin(c.slip))+LENGTH/2*abs(ux*sin(c.slip)+uz*cos(c.slip));
   least=min(least,reach(a)+reach(b)+more-abs(ux*x+uz*z))
  }
  return max(0,least)
 }
 // A light tap. Nose to tail the car behind loses its nitro and a little speed to
 // the one in front; side by side both move over. Returns how hard they met.
 function meet(a,b,dt){
  if(a.safe||b.safe)return -1;
  const depth=touching(a,b);if(!depth)return -1;
  const x=b.offset-a.offset;
  if(abs(x)<1.3){
   const [rear,front]=a.s<b.s?[a,b]:[b,a],closing=rear.speed-front.speed;
   // Bit by bit: after a jump one can land on top of the other.
   rear.s=min(rear.s,max(front.s-LENGTH-.02,rear.s-12*dt));
   // It slips off to the side it is on, or two slow cars would stay stuck.
   const side=rear.offset<front.offset?-1:1;
   rear.offset+=(abs(rear.offset+side)<5.3+out(rear.s,side)?side:-side)*1.2*dt;
   if(closing<=0)return 0;
   rear.boost=rear.pad=0;front.speed+=.3*closing;rear.speed-=.75*closing;
   return closing
  }
  const way=Math.sign(x),closing=(a.lateral-b.lateral)*way,step=min(depth,7*dt);
  // The one with a rail or a ramp beside it stays, and the other makes the room.
  const free=(d,to)=>abs(to)<5.3+out(d.s,to)&&stunt(d.s,to)<d.y+.3,pa=a.offset-way*step/2,pb=b.offset+way*step/2,fa=free(a,pa),fb=free(b,pb);
  if(fa)a.offset-=way*step*(fb?.5:1);
  if(fb)b.offset+=way*step*(fa?.5:1);
  if(closing<=0)return 0;
  a.lateral-=.65*closing*way;b.lateral+=.65*closing*way;
  return closing
 }
 // One step of the race for all five, `clock` seconds after the start. player is the
 // player's car, or null when it is done. Returns the hardest tap the player got.
 function step(dt,clock,player){
  const cars=field.map(r=>r.d);if(player)cars.push(player);
  for(const r of field){
   if(clock<r.go)continue;
   drive(r,dt,cars,player&&player.s);
   if(!r.time&&r.d.s>=total)r.time=clock-(r.d.s-total)/max(r.d.speed,1)
  }
  let tap=null;
  for(let i=0;i<5;i++){
   const a=field[i].d;
   for(let j=i+1;j<5;j++)meet(a,field[j].d,dt);
   if(!player)continue;
   const r=field[i],hit=meet(a,player,dt);
   // One tap until they are clear of each other.
   if(hit>=0){if(!r.touch&&hit>1&&(!tap||hit>tap.hit))tap={hit,r};if(hit>1||r.touch)r.touch=.3}
   else r.touch=max(0,r.touch-dt)
  }
  return tap
 }
 // The times of those still on the road when the player is done: the rest of the race
 // is driven at once, on copies.
 function rest(clock){
  const now=field;field=structuredClone(field);
  for(let i=0;i<30000&&field.some(r=>!r.time);i++)step(.01,clock+=.01,null);
  const times=field.map(r=>r.time);field=now;return times
 }
 const near=d=>field.some(r=>touching(r.d,d,.5));
 return {drivers,levels,slot,reset,step,rest,touching,near,meet,steerTo,room,get field(){return field}}
})();
// What the opponents' cars share with the police (police.js). First their shape, from
// the arrays of car-rival.js or car-police.js.
function carShape({position,normal,color,part,index,from=0}){
 const read=(data,type)=>new type(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer);
  const g=new T.BufferGeometry(),linear=v=>v<11?v/3294.6:((v/255+.055)/1.055)**2.4;
  for(const [name,data,n,convert] of [['position',read(position,Int16Array),3,v=>v/1e4],['normal',read(normal,Int8Array),3,v=>v/127],['color',read(color,Uint8Array),3,linear],['part',read(part,Uint8Array),1,v=>v]])
   g.setAttribute(name,new T.BufferAttribute(Float32Array.from(data,convert),n));
  g.setDrawRange(from,Infinity);return g.setIndex(new T.BufferAttribute(read(index,Uint16Array),1))
 }
// One material for all parts. Roughness, metalness, clear coat and own light of each, as
// in car.js. Only paint takes the driver's colour; brake lights shine brighter. `more`
// gives other parts, `code` what the vertex shader does with them.
function carSkin(parts,more={},pars='',code=''){
 const looks={paint:[.4,.25,1,0],gloss:[.3,0,1,0],matte:[.85,0,0,0],metal:[.3,.85,0,0],lamp:[.3,0,0,2],stop:[.3,0,0,1.3],glass:[.05,0,1,0],tyre:[.85,0,0,0],rim:[.32,.8,0,0],spokes:[.32,.8,0,0],...more};
 const at4=parts.map(p=>'vec4('+looks[p].map(v=>v.toFixed(2)).join()+')').join(),is=p=>'own=='+parts.indexOf(p);
 const skin=new T.MeshPhysicalMaterial({vertexColors:true,clearcoat:1,clearcoatRoughness:.05});
 skin.onBeforeCompile=s=>{
  s.vertexShader='attribute float part,braking;flat varying vec4 look;\n'+pars+s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
int own=int(part+.5);look=vec4[](${at4})[own];
if(!(${is('paint')}))vColor.rgb=color;
if(${is('glass')})vColor.rgb=vec3(.0052,.0065,.0137);
if(${is('lamp')})vColor.rgb*=vec3(1.,.863,.565);
if(${is('stop')})vColor.rgb*=mix(vec3(1.,.0056,.0723),vec3(1.7,.15,.17),braking);`+code);
  s.fragmentShader='flat varying vec4 look;\n'+s.fragmentShader
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=look.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=look.y;')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*look.w;if(look.w>0.)diffuseColor.rgb=vec3(0.);')
   .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=look.z;')
 };
 skin.customProgramCacheKey=()=>'car'+at4+code;return skin
}
// Makes meshes of n of the same in a group; `shadow` is how much of the index casts one.
const manyIn=root=>(geo,mat,n,shadow=0)=>{const o=new T.InstancedMesh(geo,mat,n);o.frustumCulled=false;o.castShadow=shadow>0;root.add(o);
  if(shadow){const {start}=geo.drawRange;o.onBeforeShadow=()=>geo.setDrawRange(0,shadow);o.onAfterShadow=()=>geo.setDrawRange(start,Infinity)}
  return o
 };
// The player's car throws the shadow of these plain shapes as well: a shadow doesn't show
// the 60,000 triangles of its own. In the picture itself they draw nothing.
{
 const plain=new T.MeshBasicMaterial(),shapes=new Map(),casters=[body,...wheels.map(w=>w.children[0])].map(parent=>{
  const o=mesh(new T.BufferGeometry(),plain,parent);
  o.onBeforeShadow=()=>o.geometry.setDrawRange(0,Infinity);o.onAfterShadow=()=>o.geometry.setDrawRange(0,0);return o
 });
 car.traverse(o=>{o.castShadow=casters.includes(o)});
 onCar(()=>{
  const {id}=model,{body,wheel}=rivalCar[id];
  if(!shapes.has(id))shapes.set(id,[body,wheel].map(shape=>{
   const {attributes,index}=carShape(shape),g=new T.BufferGeometry().setAttribute('position',attributes.position).setIndex(new T.BufferAttribute(index.array.slice(0,shape.casts),1));
   g.setDrawRange(0,0);return g
  }));
  casters.forEach((o,i)=>o.geometry=shapes.get(id)[+(i>0)])
 })
}
// Glows of lamps, none smaller than `least` pixels.
function glowPoints(count,least=0){
 const lamps=new T.BufferGeometry();
 for(const [name,n] of [['position',3],['hue',3],['size',1]])lamps.setAttribute(name,new T.BufferAttribute(new Float32Array(count*n),n).setUsage(T.DynamicDrawUsage));
 const glow=new T.Points(lamps,new T.ShaderMaterial({...added,uniforms:{map:{value:spriteTex},pixels:heightPixels,least:{value:least}},
  vertexShader:`#include <air>
  attribute vec3 hue;attribute float size;uniform float pixels,least;varying vec3 c;
  void main(){
   vec3 ray=position-cameraPosition;vec4 v=viewMatrix*vec4(position,1.);
   gl_PointSize=min(max(size*pixels*projectionMatrix[1][1]*.5/max(.5,-v.z),least*step(.01,size)),500.);
   // Drawn half a metre toward the eye, or the bumper cuts it off.
   v.xyz*=1.+.5/min(v.z,-1.);c=hue*(1.-hazeAmount(ray));gl_Position=projectionMatrix*v;
  }`,
  fragmentShader:`uniform sampler2D map;varying vec3 c;
  void main(){gl_FragColor=vec4(c,texture2D(map,gl_PointCoord).a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`}));
 glow.frustumCulled=false;glow.renderOrder=3;return glow
}
// How the five look: the player's car in their own colours, from car-rival.js. All
// five bodies are one draw, all their wheels another, and so are their shadows, lights
// and flames, so a race costs a dozen draws.
function rivalCars(){
 const N=5,root=new T.Group(),{fit,tail:[lampX,lampY,lampZ]}=model.shape,{track,radius,axles,pipes:[pipeX,pipeY,pipeZ]}=fit,light=rivalCar[model.id];
 const many=manyIn(root);
 const skin=carSkin(rivalCar.parts),bodyGeo=carShape(light.body),wheelGeo=carShape(light.wheel),braking=new T.InstancedBufferAttribute(new Float32Array(N),1);
 bodyGeo.setAttribute('braking',braking);
 const bodies=many(bodyGeo,skin,N,light.body.casts),rims=many(wheelGeo,skin,4*N,light.wheel.casts);
 const flat=(w,d)=>new T.PlaneGeometry(w,d).rotateX(-PI/2);
 // The same dark under each as under the player's, or they seem to float.
 const {contact}=graphics.shade,under=contact.material.clone();under.uniforms={...contact.material.uniforms,core:{value:1}};
 const shades=many(contact.geometry,under,N);
 // The head lamps on the road ahead of each car, by night.
 const pool=new T.MeshBasicMaterial({map:spriteTex,color:0xffcb83,...added}),pools=many(flat(5,15),pool,N);
 // The flames of a boost, as long as it is strong.
 const fire=flame.clone();fire.uniforms={power:{value:1},burst:{value:.3},seconds:skyTime,heat:blaze.heat};
 const flames=many(flameGeo,fire,2*N);flames.renderOrder=3;
 // The glow of the tail lamps, and a blue one at the pipes during a boost.
 const glow=glowPoints(4*N),lamps=glow.geometry;root.add(glow);
 const spot=new T.Object3D(),frame=new T.Object3D(),tail=new T.Object3D(),wheel=new T.Object3D(),p=V(),none=new T.Matrix4().makeScale(0,0,0);
 spot.rotation.order=frame.rotation.order=wheel.rotation.order='YXZ';spot.add(frame,tail,wheel);
 const puffs=new Float32Array(N),spins=new Float32Array(N),tint=new T.Color();
 function reset(){
  puffs.fill(0);
  rivals.field.forEach((r,i)=>bodies.setColorAt(i,tint.set(r.color)));bodies.instanceColor.needsUpdate=true
 }
 // Smoke from tyres that slide and sparks off the rail, near enough to see.
 function tick(dt){
  rivals.field.forEach(({d,pose},i)=>{
   spins[i]=(spins[i]+min(d.speed/radius,26)*dt)%(2*PI);
   if(abs(d.s-run.s)>150)return;
   if(d.impact===1)burst(false,d);
   const slide=d.speed>12&&!d.air&&d.drifting?clamp((abs(pose.yaw)-.14)/.38):0;
   for(puffs[i]+=dt*slide*(graphics.level?20:9);puffs[i]>=1;puffs[i]--){
    const f=Math.random,side=f()<.5?-1:1,q=at(d.s-axles[1],d.offset+side*track-axles[1]*sin(pose.yaw),.15+d.y),a=heading(d.s),out=(pose.yaw>0?-1:1)*(1.5+3.5*f()),v=d.speed*(.7+.15*f()),n=puffIndex++%smokeCount,u=smoke.attributes;
    u.from.setXYZW(n,q.x,q.y,q.z,run.time);u.move.setXYZW(n,sin(a)*v+cos(a)*out,.4+.9*f(),sin(a)*out-cos(a)*v,f());u.look.setXYZ(n,1.6+f(),.55*slide,slope(d.s))
   }
  })
 }
 const slope=s=>{const i=floor(s);return (centers[i+2].y-centers[i-2].y)/4};
 function draw(){
  const dark=night.value,far=air.airState.value.y*.84,q=[lamps.attributes.position,lamps.attributes.hue,lamps.attributes.size];
  skin.envMap=teal.envMap;pool.opacity=.5*dark;pools.visible=dark>.02;
  rivals.field.forEach(({d,pose,braking:stop},i)=>{
   const ahead=d.s-run.s,seen=ahead>-16&&ahead<far,power=clamp(max(d.boost,d.pad)/.35);
   braking.setX(i,+stop);
   if(!seen){
    for(const o of [bodies,shades,pools])o.setMatrixAt(i,none);
    for(let j=0;j<4;j++){rims.setMatrixAt(4*i+j,none);q[2].setX(4*i+j,0)}
    for(let j=0;j<2;j++)flames.setMatrixAt(2*i+j,none);
    return
   }
   const {yaw}=pose,lift=d.y-stunt(d.s,d.offset);
   spot.position.copy(at(d.s,d.offset,.027+d.y));
   spot.rotation.set(Math.atan((at(d.s+2,d.offset).y-at(d.s-2,d.offset).y)/4),-heading(d.s),-lean(d.s));
   frame.position.set(0,pose.heave,0);frame.rotation.set(pose.pitch+pose.air,-yaw,pose.roll);
   spot.updateMatrixWorld(true);bodies.setMatrixAt(i,frame.matrixWorld);
   [-1,1].forEach((side,j)=>axles.forEach((z,n)=>{
    // The wheel is made for the right side; on the left it stands turned round.
    const x=side*track;
    wheel.position.set(x*cos(yaw)-z*sin(yaw),radius-pose.droop-z*sin(pose.air),z*cos(yaw)+x*sin(yaw));
    wheel.rotation.set(-side*spins[i],-yaw-(n?0:pose.wheel)+(side<0?PI:0),0);wheel.updateMatrixWorld();
    rims.setMatrixAt(4*i+2*j+n,wheel.matrixWorld)
   }));
   // On the ground below the car: its shadow, and the light of its lamps.
   tail.position.set(0,.05-max(0,lift),0);tail.rotation.set(-PI/2,0,-yaw);tail.scale.setScalar(1/(1+.12*max(0,lift)));tail.updateMatrixWorld();
   shades.setMatrixAt(i,tail.matrixWorld);
   tail.rotation.set(0,-yaw,0);tail.translateZ(-8);tail.position.y=.066;tail.scale.setScalar(1);tail.updateMatrixWorld();pools.setMatrixAt(i,tail.matrixWorld);
   for(const j of [0,1]){
    const side=2*j-1;
    q[0].setXYZ(4*i+j,...p.set(side*lampX,lampY,lampZ+.03).applyMatrix4(frame.matrixWorld));
    tint.set(0xff1146).multiplyScalar(stop?1:.34+.4*dark);q[1].setXYZ(4*i+j,tint.r,tint.g,tint.b);q[2].setX(4*i+j,stop?1.35:.95);
    q[0].setXYZ(4*i+2+j,...p.set(side*pipeX,pipeY+.01,pipeZ+.22).applyMatrix4(frame.matrixWorld));
    q[1].setXYZ(4*i+2+j,.03*power,.37*power,1*power);q[2].setX(4*i+2+j,power?1.6:0);
    wheel.position.copy(p.set(side*pipeX,pipeY,pipeZ+.08).applyMatrix4(frame.matrix));wheel.rotation.copy(frame.rotation);wheel.scale.set(1,1,max(1e-4,power));wheel.updateMatrixWorld();
    flames.setMatrixAt(2*i+j,power?wheel.matrixWorld:none);wheel.scale.setScalar(1)
   }
  });
  for(const o of [bodies,rims,shades,pools,flames])o.instanceMatrix.needsUpdate=true;
  braking.needsUpdate=true;for(const a of q)a.needsUpdate=true
 }
 // The recorded engine of the nearest car, from its own side.
 let voice=null;
 function sound(t,active){
  if(!voice){
   const gain=audio.createGain(),pan=audio.createStereoPanner(),low=audio.createBiquadFilter();
   gain.gain.value=0;low.type='lowpass';low.frequency.value=2600;low.connect(gain).connect(pan).connect(fxBus);voice={gain,pan,source:null};
   recording(audio,recordings.engineMid,b=>{const s=voice.source=audio.createBufferSource();s.buffer=b;s.loop=true;s.connect(low);s.start()})
  }
  const {d}=rivals.field.reduce((a,b)=>abs(b.d.s-run.s)<abs(a.d.s-run.s)?b:a),near=active?clamp(1-Math.hypot(d.s-run.s,2*(d.offset-run.offset))/70):0;
  voice.gain.gain.setTargetAtTime(.5*near*near,t,.08);
  voice.pan.pan.setTargetAtTime(clamp((d.offset-run.offset)/5,-.8,.8),t,.1);
  voice.source?.playbackRate.setTargetAtTime(enginePitch(d.speed).rpm/recordings.engineMid.rpm*(1+.03*(max(d.boost,d.pad)>0)),t,.05)
 }
 return {root,reset,tick,draw,sound}
}
