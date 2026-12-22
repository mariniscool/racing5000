// Graphics quality levels, bloom and car reflections (graphics.js).
const graphicsButton=q=>document.querySelector('#quality [data-quality="'+q+'"]');
function graphicsFrames(n){for(let i=0;i<n;i++)draw()}

soraTest('quality level saved and restored',({check})=>{
 // integration.test.py saves another level for each query before the game loads.
 const saved=soraSavedLevel??2;
 check(graphicsLevel===saved&&graphics.chosen===saved,'level '+graphicsLevel+' instead of '+saved);
 for(const q of [0,1,2]){
  graphicsButton(q).click();
  check(graphics.chosen===q&&graphics.level===q,'level '+q);
  check(localStorage.getItem('sora-quality')===String(q),'saved '+q);
  check(graphicsButton(q).getAttribute('aria-pressed')==='true'&&
   [0,1,2].every(o=>o===q||graphicsButton(o).getAttribute('aria-pressed')==='false'),'buttons '+q);
 }
 graphics.choose(saved);
});

soraTest('LOW keeps the original look',({check})=>{
 const was=graphics.chosen;
 try{
  graphics.choose(0);graphicsFrames(3);
  const {exposure,sky,sun:[,power,,drop],fog:[,,density]}=sunset?{exposure:1,sky:0,sun:[0,2.15,1.7,.93],fog:[0,0,.0042]}:world.light[0];
  const frames=graphics.stats.bloomFrames,body=car.children[0].children.filter(o=>o.isMesh);
  graphicsFrames(5);
  check(renderer.toneMapping===T.NoToneMapping&&renderer.toneMappingExposure===exposure,'tone mapping at LOW');
  check(graphics.stats.bloomFrames===frames,'bloom ran at LOW');
  check(grade.value===sky&&!graphics.envMap,'sky grade or env map at LOW');
  check(body.some(o=>o.material===teal)&&!body.some(o=>o.material.isMeshPhysicalMaterial),'car paint at LOW');
  check(sun.intensity===power-night.value*drop&&scene.fog.density===density,'light values at LOW');
  check(maxRatio===min(devicePixelRatio,1.5,1600/innerWidth)&&renderer.getPixelRatio()<=maxRatio,'render size cap at LOW');
  graphics.choose(2);graphicsFrames(2);
  check(renderer.toneMapping===T.ACESFilmicToneMapping&&graphics.stats.bloomFrames===frames+2,'HIGH pipeline');
  check(body.some(o=>o.material.isMeshPhysicalMaterial&&o.material.clearcoat>0&&o.material.envMap===graphics.envMap),'clearcoat paint with sky reflections');
 }finally{graphics.choose(was)}
});

soraTest('bloom targets and env map are reused',({check})=>{
 const was=graphics.chosen;
 try{
  for(const q of [2,1]){
   graphics.choose(q);graphicsFrames(3);
   const targets=graphics.stats.bloomTargets,builds=graphics.stats.envBuilds;
   graphicsFrames(20);
   check(graphics.stats.bloomTargets===targets,'bloom targets reallocated at level '+q);
   check(graphics.stats.envBuilds===builds,'env map rebuilt every frame at level '+q);
  }
  // Along the whole route the sky only changes in a few dusk steps.
  const builds=graphics.stats.envBuilds,targets=graphics.stats.bloomTargets;
  for(let s=practiceStart;s<practiceEnd;s+=(practiceEnd-practiceStart)/60){run.s=s;draw()}
  check(graphics.stats.envBuilds-builds<=9,(graphics.stats.envBuilds-builds)+' env builds along the route');
  check(graphics.stats.bloomTargets===targets,'bloom targets reallocated along the route');
 }finally{graphics.choose(was);reset()}
});

soraTest('no WebGL errors at any level',({check})=>{
 const was=graphics.chosen,gl=renderer.getContext();
 try{
  gl.getError();
  for(const q of [0,1,2]){
   graphics.choose(q);
   toggle();run.speed=40;run.boost=.8;nitroPull=1;graphicsFrames(3);change('pause');
   check(gl.getError()===gl.NO_ERROR,'WebGL error at level '+q);
  }
 }finally{graphics.choose(was);reset()}
});

soraTest('slow frames drop one level before the pixel ratio',({check})=>{
 const was=graphics.chosen,r0=renderer.getPixelRatio(),m0=maxRatio;
 try{
  graphics.choose(2);const top=maxRatio;renderer.setPixelRatio(top);
  toggle();keys.KeyW=true;last=1000;
  // 13 frames of 50 ms are the first decision.
  gameloopFrames(gameloopSteady(1000,14,1000/20));
  check(graphics.level===1&&graphics.chosen===2&&maxRatio===screenRatio()&&maxRatio<=top&&renderer.getPixelRatio()===maxRatio,'first step: level '+graphics.level+', ratio '+renderer.getPixelRatio());
  gameloopFrames(gameloopSteady(last,30,1000/20));
  check(graphics.level===1&&renderer.getPixelRatio()<maxRatio,'second step: level '+graphics.level+', ratio '+renderer.getPixelRatio());
  check(localStorage.getItem('sora-quality')==='2','adaptive drop was saved');
  reset();
  check(graphics.level===2,'level not restored on the next ride');
 }finally{renderer.setPixelRatio(r0);maxRatio=m0;graphics.choose(was);reset()}
});

soraTest('sky reflection rebuild is not a hitch or a slow frame',({check})=>{
 if(practice||!world.dusk)return;
 const was=graphics.chosen;
 try{
  graphics.choose(2);toggle();keys.KeyW=true;last=1000;
  gameloopFrames(gameloopSteady(1000,5,1000/60));
  const builds=graphics.stats.envBuilds;
  // Jump to dusk so the next frame rebuilds the env map, then a 400 ms gap.
  run.s=dusk+.16*nightfall;gameloopFrames([last+16]);
  check(graphics.stats.envBuilds===builds+1,'no env rebuild at dusk');
  gameloopFrames([last+400]);
  check(mode==='drive','env rebuild paused the ride');
  gameloopFrames([last+400]);
  check(mode==='pause','a real 400 ms gap no longer pauses');
 }finally{graphics.choose(was);reset()}
});

// Item 4: car shadow.
function graphicsCalls(){renderer.render(scene,camera);return renderer.info.render.calls}
soraTest('car shadow: none at LOW, contact on MEDIUM, shadow map on HIGH',({check})=>{
 const was=graphics.chosen,{catcher,contact}=graphics.shade;
 try{
  graphics.choose(0);graphicsFrames(2);
  check(!renderer.shadowMap.enabled&&!sun.castShadow&&!catcher.visible&&!contact.visible&&shadow.visible&&low.visible,'shadow pieces at LOW');
  check(sun.position.equals(V(5,6,-3))&&sun.target.position.equals(V(0,0,0)),'sun moved at LOW');
  // The new pieces must not add a single draw call at LOW.
  const calls=graphicsCalls();car.remove(catcher,contact);
  check(graphicsCalls()===calls,'draw calls at LOW');car.add(catcher,contact);
  graphics.choose(1);graphicsFrames(2);
  check(!renderer.shadowMap.enabled&&contact.visible&&!catcher.visible&&!shadow.visible&&!low.visible,'contact shadow on MEDIUM');
  check(contact.material.uniforms.lean.value.length()>.3,'contact shadow leans away from the sun');
  graphics.choose(2);graphicsFrames(2);
  check(renderer.shadowMap.enabled&&sun.castShadow&&catcher.visible&&sun.shadow.mapSize.x<=1024&&sun.shadow.mapSize.y<=1024,'shadow map on HIGH');
  check(sun.target.position.distanceTo(car.position)<.01,'shadow camera follows the car');
  const map=sun.shadow.map;graphicsFrames(20);
  check(sun.shadow.map===map,'shadow map reallocated');
  let casters=0;scene.traverse(o=>{if(o.isMesh&&o.castShadow&&o.visible){let c=o;while(c&&c!==car)c=c.parent;if(!c)casters++}});
  check(!casters,casters+' casters outside the car');
  // Measured by day, also for practice sectors that start at night.
  run.s=min(practiceStart,dusk);draw();const open=catcher.material.opacity;
  if(tunnelRanges.length){run.s=(tunnelRanges[0][0]+tunnelRanges[0][1])/2;draw();
  check(catcher.material.opacity<open*.1&&!catcher.visible&&!renderer.shadowMap.autoUpdate,'shadow and its depth pass off in tunnels')}
  // Practice sectors that end before full night skip the night check.
  run.s=practiceEnd-5;draw();
  check(practiceEnd<dusk+.46*nightfall||catcher.material.opacity<open*.5,'shadow fades at night');
 }finally{graphics.choose(was);reset()}
});

// Item 5: grade and vignette inside the bloom composite, and no film grain.
soraTest('grade and vignette on MEDIUM and HIGH, no film grain',({check})=>{
 const was=graphics.chosen,m0=motionLevel,r0=reduceMotion,u=graphics.bloom.uniforms,{tune}=graphics;
 try{
  graphics.choose(0);graphicsFrames(2);const frames=graphics.stats.bloomFrames;graphicsFrames(3);
  check(graphics.stats.bloomFrames===frames,'composite ran at LOW');
  graphics.choose(1);motionLevel=1;reduceMotion=false;run.s=practiceStart;graphicsFrames(2);
  check(u.vignette.value===tune.vignette&&u.vignette.value>0,'MEDIUM: vignette '+u.vignette.value);
  check(u.lift.value.distanceTo(tune.lift[0].clone().lerp(tune.lift[1],night.value))<1e-6,'grade follows night');
  graphics.choose(2);graphicsFrames(2);
  check(!('grain' in u)&&!('grain' in tune),'no film grain on HIGH');
  motionLevel=0;reduceMotion=true;graphicsFrames(1);
  check(u.vignette.value===tune.vignette,'reduced motion keeps the vignette');
  if(sunset&&!practice&&!shortRide){
   run.s=practiceEnd-5;graphicsFrames(1);
   check(night.value===1&&u.gain.value.distanceTo(tune.gain[1])<1e-9,'night grade at the end of the route');
  }
 }finally{motionLevel=m0;reduceMotion=r0;graphics.choose(was);reset()}
});

// Item 8: light shafts, lens flare and heat haze, reusing the bloom targets.
soraTest('shafts and heat haze: haze scaled by motion, HIGH only, none in tunnels',({check})=>{
 const was=graphics.chosen,m0=motionLevel,r0=reduceMotion,u=graphics.bloom.uniforms,{tune}=graphics;
 try{
  // Sunset Pass's first bend looks into the low sun; elsewhere the first place that does, by day and outside a tunnel.
  let place=95;
  const view=()=>{run.s=place;graphicsFrames(1)};
  graphics.choose(2);motionLevel=1;reduceMotion=false;view();
  const facing=()=>u.shafts.value>0&&u.flare.value.z>0;
  if(!sunset){
   const clear=()=>facing()&&!night.value&&!tunnelRanges.some(([a,b])=>place>a-10&&place<b+10);
   while(!clear()&&place<total-50){place+=50;view()}
   if(!clear())return
  }
  check(facing(),'HIGH shafts and flare toward the sun: '+u.shafts.value+', '+u.flare.value.z);
  check(renderer.info.programs.every(p=>!p.diagnostics||p.diagnostics.runnable),'a shader failed to compile');
  check(u.haze.value.z===tune.haze,'HIGH haze '+u.haze.value.z);
  motionLevel=.5;view();check(abs(u.haze.value.z-tune.haze*.5)<1e-9,'haze scales with motion: '+u.haze.value.z);
  motionLevel=0;reduceMotion=true;view();check(u.haze.value.z===0&&u.shafts.value>0,'reduced motion: haze '+u.haze.value.z);
  motionLevel=1;reduceMotion=false;
  graphics.choose(1);view();check(u.shafts.value>0&&u.haze.value.z===0,'MEDIUM: shafts only');
  if(!tunnelRanges.length)return;
  run.s=(tunnelRanges[0][0]+tunnelRanges[0][1])/2;graphicsFrames(1);check(u.shafts.value===0&&u.flare.value.z===0,'no sun shafts or flare in tunnels');
 }finally{motionLevel=m0;reduceMotion=r0;graphics.choose(was);reset()}
});

// The sea mirrors the world above it on HIGH, by the sea and outside tunnels,
// with the screen's own shader programs.
soraTest('sea mirror: HIGH only, by the sea, none in tunnels, no extra shaders',({check})=>{
 if(!shore(95))return;
 const was=graphics.chosen,u=water.material.uniforms,program=()=>renderer.properties.get(terrain.landMat).currentProgram;
 try{
  run.s=95;graphics.choose(1);graphicsFrames(2);
  check(!u.mirrored.value,'mirror on MEDIUM');
  graphics.choose(2);graphicsFrames(2);
  const frames=graphics.stats.mirrorFrames,textures=renderer.info.memory.textures;graphicsFrames(3);
  check(u.mirrored.value===1&&graphics.stats.mirrorFrames===frames+3,'no mirror by the sea on HIGH');
  check(renderer.info.memory.textures===textures,'mirror allocates per frame');
  renderer.render(scene,camera);const main=program();graphics.mirror();
  check(main&&program()===main,'the mirror pass compiled its own shaders');
  if(!tunnelRanges.length)return;
  run.s=(tunnelRanges[0][0]+tunnelRanges[0][1])/2;graphicsFrames(2);
  check(!u.mirrored.value,'mirror in a tunnel');
 }finally{graphics.choose(was);reset()}
});

// Above LOW the rim spokes blur into a disc at speed instead of strobing.
soraTest('wheel spokes blur at speed above LOW only',({check})=>{
 const was=graphics.chosen,w=wheels[0].userData;
 try{
  graphics.choose(2);run.speed=30;draw();check(!w.spokes.visible&&w.blur.visible,'spokes at speed on HIGH');
  run.speed=2;draw();check(w.spokes.visible&&!w.blur.visible,'blur when slow');
  graphics.choose(0);run.speed=30;draw();check(w.spokes.visible&&!w.blur.visible,'blur at LOW');
 }finally{graphics.choose(was);reset()}
});
