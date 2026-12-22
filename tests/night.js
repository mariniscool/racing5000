// Lamps and headlights (graphics.js finds them, sky.js lets them shine).
function nightFrames(n){for(let i=0;i<n;i++)draw()}
// The lamps the shaders get this frame: place in the world and strength.
const lampsNow=()=>{
 const a=air.lampAt.value,out=[];
 for(let i=0;i<LAMPS&&a[i*4+3]>0;i++)out.push({p:V(a[i*4],a[i*4+1],a[i*4+2]).add(camera.position),power:a[i*4+3]});
 return out
};

soraTest('lamps shine at night and in tunnels, on every level',({check})=>{
 const was=graphics.chosen;
 try{
  for(const q of [0,1,2]){
   graphics.choose(q);run.s=practiceStart;nightFrames(2);
   const day=air.beamAt.value.w;run.s=practiceEnd-5;run.offset=1.5;nightFrames(2);
   if(sunset&&night.value===1){
    check(lampsNow().length>2,'dark at night at level '+q);
    check(air.beamAt.value.w>1&&(practice||air.beamAt.value.w>day),'headlights at level '+q+': '+air.beamAt.value.w);
    // The headlights sit at the car's nose and shine ahead.
    const nose=V().copy(air.beamAt.value).add(camera.position).sub(car.position);
    check(nose.length()<2.6&&nose.dot(air.beamWay.value)>2,'headlights '+nose.length().toFixed(2)+' m from the car');
    // On a climb too, they hit the road well ahead.
    const far=at(run.s+30,run.offset).sub(camera.position).sub(air.beamAt.value),along=far.dot(air.beamWay.value);
    check(far.addScaledVector(air.beamWay.value,-along).y<.6,'the road 30 m ahead lies '+far.y.toFixed(2)+' m above the headlights');
   }
   const dark=tunnelRanges.find(t=>!t[4]);if(!dark)continue;
   const [lo,hi]=dark;run.s=(lo+hi)/2;nightFrames(1);
   check(lampsNow().filter(l=>l.power>5).length>3,'a dark tunnel at level '+q);
   check(air.beamAt.value.w<=.8,'headlights as bright in the tunnel as outside')
  }
 }finally{graphics.choose(was);reset()}
});

soraTest('light comes only from lamps that stand there, and never switches on in view',({check})=>{
 const was=graphics.chosen,bad=[];
 try{
  graphics.choose(1);
  let before=new Map();
  for(let s=max(practiceStart,practiceEnd-700);s<practiceEnd-10;s+=2){
   graphics.lighting(s,0);
   for(const o of graphics.places)if(!o.indoor&&o.power>9){
    const side=[-1,1].find(d=>at(o.s,d*(5.8+out(o.s,d)),7.4).distanceTo(o.p)<.5);
    if(!side||!world.lamp(o.s,side)||nearZebra(o.s))bad.push('no lamp at '+o.s)
   }
   const lit=new Map(lampsNow().map(l=>[l.p.x.toFixed(1)+','+l.p.z.toFixed(1),l.power]));
   for(const [k,power] of lit)if(before.size&&abs(power-(before.get(k)||0))>4.1&&!tunnel(s))bad.push('a lamp jumps by '+(power-(before.get(k)||0)).toFixed(1)+' at '+s);
   before=lit
  }
  check(!bad.length,bad.length+': '+bad.slice(0,4).join(', '));
 }finally{graphics.choose(was);reset()}
});

// Every light from neon() has its tube: a glowing part of the section beside it.
soraTest('neon light comes from a tube',({check})=>{
 const all=[];
 for(let s=Math.ceil(practiceStart/32)*32;s<practiceEnd;s+=32)for(const d of [-1,1])if(world.neon(s,d)&&!nearZebra(s))all.push([s,d]);
 for(let i=0;i<all.length;i+=Math.ceil(all.length/8)){
  const [s,d]=all[i],p=at(s,...world.neon(s,d).slice(1)),v=V();stream(s);
  const tubes=parts.find(o=>s>=o.userData.s&&s<o.userData.s+64).children.find(o=>o.material===lit)?.geometry.attributes.position;
  let near=false;for(let j=0;tubes&&j<tubes.count&&!near;j++){v.fromBufferAttribute(tubes,j);near=Math.hypot(v.x-p.x,v.z-p.z)<.2&&abs(v.y-p.y)<4}
  check(near,'no tube at '+s+'/'+d)
 }
});

soraTest('the lights allocate nothing per frame and stand still without motion',({check})=>{
 const was=graphics.chosen,m0=motionLevel,r0=reduceMotion,gl=renderer.getContext();
 try{
  gl.getError();
  for(const q of [1,2,0]){
   graphics.choose(q);run.s=practiceEnd-5;nightFrames(3);
   const objects=Object.values(air).map(u=>u.value),mem={...renderer.info.memory},programs=renderer.info.programs.length;
   const used=[pavement,lit,solid].map(m=>renderer.properties.get(m).currentProgram);
   nightFrames(6);
   check(Object.values(air).every((u,i)=>u.value===objects[i]),'uniform values reallocated at level '+q);
   check(renderer.info.memory.geometries===mem.geometries&&renderer.info.memory.textures===mem.textures&&renderer.info.programs.length===programs,'geometries, textures or programs grew at level '+q);
   check([pavement,lit,solid].every((m,i)=>renderer.properties.get(m).currentProgram===used[i]),'recompiled per frame at level '+q);
   check(gl.getError()===gl.NO_ERROR,'WebGL error at level '+q);
   const values=lampsNow().map(l=>l.power.toFixed(3)).join();motionLevel=0;reduceMotion=true;nightFrames(1);
   check(lampsNow().map(l=>l.power.toFixed(3)).join()===values,'the lamps follow the motion setting');
   motionLevel=m0;reduceMotion=r0;
  }
 }finally{motionLevel=m0;reduceMotion=r0;graphics.choose(was);reset()}
});

const bright=a=>.2*a[0]+.7*a[1]+.1*a[2];
soraTest('morning, noon, sunset and night each light a world their own way',({check})=>{
 const flat=Object.entries(skies).map(([name,o])=>[name,flatSky(o)]);
 for(const [name,o] of flat){
  check(o.from.y>=sin(.35),name+': the light is so low that everything stands in shadow');
  check(Object.values(o).flat().every(v=>typeof v==='object'||Number.isFinite(v)),name+': a value is missing');
  for(const [other,p] of flat)if(other<name)check(o.from.distanceTo(p.from)>.1&&V(...o.mid).distanceTo(V(...p.mid))>.15,name+' looks like '+other)
 }
 const asked=pickLight(new URLSearchParams('light=morning'),[]),none=pickLight(new URLSearchParams('light=constructor'),world.light);
 check(asked.length===1&&asked[0]===skies.morning&&none===world.light,'?light= picks another sky');
 const sky=Object.fromEntries(flat);
 check(bright(sky.night.tint)<.4*bright(sky.noon.tint)&&bright(sky.night.top)<.1*bright(sky.noon.top),'night is not dark');
 for(const w of Object.values(worlds))check(w.light.length&&w.light.length<3&&w.light.every(o=>Object.keys(skies.noon).every(k=>o[k]!==undefined)),w.id+': an incomplete sky')
});

soraTest('one world looks different in the morning, at noon, at sunset and at night',({check})=>{
 if(world.id!=='test')return;
 const was=graphics.chosen,own={...daySky},gl=renderer.getContext(),seen={};
 try{
  for(const name in skies){
   Object.assign(daySky,flatSky(skies[name]));graphics.choose(1);run.s=100;draw();
   // The mean colour of a patch of sky and one of road, in the picture itself.
   const w=gl.drawingBufferWidth>>3,h=gl.drawingBufferHeight>>3,mean=(x,y)=>{
    const a=new Uint8Array(4*w*h),sum=[0,0,0];gl.readPixels(x*w,y*h,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
    for(let i=0;i<a.length;i++)if(i%4<3)sum[i%4]+=a[i]/w/h;return sum};
   const now=seen[name]=[...mean(3,7),...mean(1,1)];
   for(const other in seen){
    if(other===name)break;
    const apart=now.reduce((d,v,i)=>d+abs(v-seen[other][i]),0);
    check(apart>60,name+' differs from '+other+' by '+apart.toFixed(0))
   }
   if(name==='night')check(bright(now)<.5*bright(seen.noon),'night as bright as noon')
  }
 }finally{Object.assign(daySky,own);graphics.choose(was);reset()}
});
