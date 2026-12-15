// Night lights (game.js, graphics item 6): headlights, wet neon road, glowing windows.
function nightFrames(n){for(let i=0;i<n;i++)draw()}
const nightValues=()=>[nightLights.nightBeam.value,nightLights.nightWet.value,nightLights.nightGlow.value];
// The shader source a material was last drawn with.
function nightSource(m){
 const p=renderer.properties.get(m).currentProgram,gl=renderer.getContext();
 return p?gl.getAttachedShaders(p.program).map(s=>gl.getShaderSource(s)).join(''):''
}

soraTest('night lights: nothing at LOW',({check})=>{
 const was=graphics.chosen;
 try{
  graphics.choose(0);run.s=practiceEnd-5;nightFrames(2);
  check(nightQuality===0&&nightValues().every(v=>v===0),'night uniforms at LOW: '+nightValues());
  check(![pavement,lit].some(m=>/night/.test(nightSource(m))),'night shader code at LOW');
  // The night lights add no objects: the same draw calls with them compiled in.
  renderer.render(scene,camera);const calls=renderer.info.render.calls;
  nightLevel(2);renderer.render(scene,camera);
  check(renderer.info.render.calls===calls,'draw calls changed');
 }finally{graphics.choose(was);reset()}
});

soraTest('night lights rise with night on MEDIUM and HIGH',({check})=>{
 const was=graphics.chosen;
 try{
  for(const q of [1,2]){
   graphics.choose(q);run.s=practiceStart;nightFrames(2);
   if(!night.value)check(nightValues().every(v=>v===0),'lit by day at level '+q+': '+nightValues());
   run.s=practiceEnd-5;run.offset=1.5;nightFrames(2);
   if(night.value){
    check(nightValues().every(v=>v>0),'dark at night at level '+q+': '+nightValues());
    check(/nightBeam/.test(nightSource(pavement))&&/windowA/.test(nightSource(lit)),'night shader code at level '+q);
    // The headlights sit at the car's nose in road coordinates.
    const c=nightLights.nightCar.value;
    check(abs(c.x-run.s-2.2)<.3&&abs(c.y-1.5)<.3,'headlights at '+c.x.toFixed(2)+'/'+c.y.toFixed(2));
   }
   if(!practice&&!shortRide)check(night.value===1&&nightLights.nightWet.value>0,'no wet road at the end of the long route');
   // Tunnels are bright already: no headlight pool there.
   const [lo,hi]=tunnelRanges.at(-1);run.s=(lo+hi)/2;
   if(run.s>practiceStart&&run.s<practiceEnd){nightFrames(1);if(night.value)check(nightLights.nightBeam.value===0&&nightLights.nightGlow.value>0,'headlights in the tunnel')}
  }
 }finally{graphics.choose(was);reset()}
});

soraTest('night lights are static and allocate nothing per frame',({check})=>{
 const was=graphics.chosen,m0=motionLevel,r0=reduceMotion,gl=renderer.getContext();
 try{
  gl.getError();
  for(const q of [1,2,0]){
   graphics.choose(q);run.s=practiceEnd-5;nightFrames(3);
   const objects=Object.values(nightLights).map(u=>u.value),mem={...renderer.info.memory},programs=renderer.info.programs.length;
   const used=[pavement,lit].map(m=>renderer.properties.get(m).currentProgram);
   nightFrames(20);
   check(Object.values(nightLights).every((u,i)=>typeof u.value==='number'||u.value===objects[i]),'uniform values reallocated at level '+q);
   check(renderer.info.memory.geometries===mem.geometries&&renderer.info.memory.textures===mem.textures&&renderer.info.programs.length===programs,'geometries, textures or programs grew at level '+q);
   check([pavement,lit].every((m,i)=>renderer.properties.get(m).currentProgram===used[i]),'recompiled per frame at level '+q);
   check(gl.getError()===gl.NO_ERROR,'WebGL error at level '+q);
   // Nothing moves, so reduced motion changes nothing.
   const values=nightValues().join();motionLevel=0;reduceMotion=true;nightFrames(1);
   check(nightValues().join()===values,'night lights follow the motion setting');
   motionLevel=m0;reduceMotion=r0;
  }
 }finally{motionLevel=m0;reduceMotion=r0;graphics.choose(was);reset()}
});
