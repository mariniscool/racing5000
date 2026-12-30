// Quality levels, sun shadows, mirrors and the picture at the end (graphics.js).
const graphicsButton=q=>document.querySelector('#quality [data-quality="'+q+'"]');
function graphicsFrames(n){for(let i=0;i<n;i++)draw()}

// Looked at here after the first frame, before the clouds are loaded: a shader made
// without the sky to reflect would be made once more with it. Portraits of trees have none.
const skylessShaders=graphics.level?renderer.info.programs.filter(p=>{
 const code=renderer.getContext().getShaderSource(p.fragmentShader);
 return code.includes('#define STANDARD')&&!code.includes('#define USE_ENVMAP')&&!p.cacheKey.endsWith('portrait')
}).length:0;
soraTest('no shader is made twice at the start',({check})=>check(!skylessShaders,skylessShaders+' shaders without the sky'));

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

// Draw calls and triangles of one whole frame, every pass included.
function frameCost(){
 draw();renderer.info.autoReset=false;renderer.info.reset();draw();
 const {calls,triangles}=renderer.info.render;renderer.info.autoReset=true;return {calls,triangles}
}

soraTest('LOW draws straight to the screen, in the same light',({check})=>{
 const was=graphics.chosen,light=()=>[...skyNow.skyLight,...skyNow.low,...air.sunTint.value.toArray()].join();
 try{
  graphics.choose(0);graphicsFrames(3);
  const {postFrames,shadowFrames,mirrorFrames}=graphics.stats,low=light();
  graphicsFrames(5);
  check(graphics.stats.postFrames===postFrames&&graphics.stats.shadowFrames===shadowFrames&&graphics.stats.mirrorFrames===mirrorFrames,'extra passes at LOW');
  check(!scene.environment&&!air.shadeInfo.value.x&&!sun.castShadow&&!renderer.shadowMap.enabled,'reflections or shadows at LOW');
  check(renderer.toneMapping===T.CustomToneMapping&&abs(renderer.toneMappingExposure-skyNow.look[0])<1e-6,'tone mapping at LOW');
  check(maxRatio===min(devicePixelRatio,1.5,1600/innerWidth)&&renderer.getPixelRatio()<=maxRatio,'render size cap at LOW');
  graphics.choose(2);graphicsFrames(2);
  check(graphics.stats.postFrames===postFrames+2&&scene.environment===graphics.envMap,'HIGH pipeline');
  check(light()===low,'the light differs per level');
 }finally{graphics.choose(was)}
});

soraTest('LOW asks for no shadow map, also not after a frame that was never drawn',({check})=>{
 const was=graphics.chosen;
 try{
  // As a lost graphics card leaves it: the shadow pass that switches this off never ran.
  graphics.choose(1);draw();sun.castShadow=renderer.shadowMap.enabled=true;
  graphics.choose(0);check(!sun.castShadow&&!renderer.shadowMap.enabled,'shadows left on');draw()
 }finally{graphics.choose(was)}
});

soraTest('no landmark waits for its shaders until it shows',({check})=>{
 const was=graphics.chosen;
 try{
  for(const q of [1,2]){
   graphics.choose(q);draw();
   for(const g of landmarks)g.traverse(o=>{for(const m of [o.material||[]].flat())check(renderer.properties.get(m).programs?.size,'level '+q+': '+g.name)})
  }
 }finally{graphics.choose(was)}
});

soraTest('render targets and env map are reused',({check})=>{
 const was=graphics.chosen;
 try{
  for(const q of [2,1]){
   graphics.choose(q);graphicsFrames(3);
   const {targets,envBuilds}=graphics.stats,map=sun.shadow.map;
   graphicsFrames(6);
   check(graphics.stats.targets===targets&&sun.shadow.map===map,'targets reallocated at level '+q);
   check(graphics.stats.envBuilds===envBuilds,'env map rebuilt every frame at level '+q);
  }
  // However often the light changes along the route, the pictures of its skies
  // were made at the start.
  const {targets,envBuilds}=graphics.stats;
  for(let s=practiceStart;s<practiceEnd;s+=(practiceEnd-practiceStart)/24){run.s=s;draw()}
  check(graphics.stats.envBuilds===envBuilds&&envBuilds===moments.length+secrets.skies.length,(graphics.stats.envBuilds-envBuilds)+' env builds along the route');
  check(graphics.stats.targets===targets,'targets reallocated along the route');
 }finally{graphics.choose(was);reset()}
});

soraTest('switching levels leaves nothing behind',({check})=>{
 const was=graphics.chosen,{memory}=renderer.info;
 try{
  // Once round first: textures and shapes that load on first sight.
  for(const q of [0,1,2,0]){graphics.choose(q);graphicsFrames(2)}
  const seen={};
  for(const q of [1,2,0,2,0,1]){
   graphics.choose(q);graphicsFrames(2);
   const now=memory.geometries+' geometries, '+memory.textures+' textures';
   check((seen[q]??=now)===now,'level '+q+': '+now+' after '+seen[q]);
   check(q===2||!renderer.properties.get(water.material.uniforms.mirror.value).__webglTexture,'the mirror stays behind at level '+q)
  }
 }finally{graphics.choose(was);reset()}
});

soraTest('a frame on MEDIUM stays within 350 draw calls and 800,000 triangles',({check})=>{
 const was=graphics.chosen,length=practiceEnd-practiceStart;
 try{
  graphics.choose(1);
  for(let i=0;i<9;i++){
   run.s=practiceStart+length*(i+.5)/9;const {calls,triangles}=frameCost();
   check(calls<=350&&triangles<=8e5,calls+' draw calls and '+triangles+' triangles at '+Math.round(run.s)+' m')
  }
 }finally{graphics.choose(was);reset()}
});

// A pixel that is not a number spreads into a black square in bloom and mirror.
soraTest('every pixel of a frame is a number',({check})=>{
 const was=graphics.chosen,gl=renderer.getContext(),w=240,h=136,to=new T.WebGLRenderTarget(w,h,{type:T.FloatType}),a=new Float32Array(4*w*h);
 try{
  graphics.choose(2);
  for(let i=0;i<6;i++){
   run.s=practiceStart+(practiceEnd-practiceStart)*(i+.5)/6;draw();
   renderer.setRenderTarget(to);renderer.render(scene,camera);renderer.readRenderTargetPixels(to,0,0,w,h,a);renderer.setRenderTarget(null);
   check(a.every(Number.isFinite),'not a number at '+Math.round(run.s)+' m')
  }
  // It came from faces seen exactly from their edge: see flatNormal in materials.js.
  for(const p of renderer.info.programs)check(!/normalize\(\s*cross\(\s*(dFdx\([^)]*\),\s*dFdy\([^)]*\)|fdx, fdy)\s*\)\s*\)/.test(gl.getShaderSource(p.fragmentShader)),'a shader measures a flat normal without flatNormal')
 }finally{renderer.setRenderTarget(null);to.dispose();graphics.choose(was);reset()}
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

soraTest('a new graphics level is not a hitch or a slow frame',({check})=>{
 if(practice)return;
 const was=graphics.chosen;
 try{
  graphics.choose(2);toggle();keys.KeyW=true;last=1000;
  gameloopFrames(gameloopSteady(1000,5,1000/60));
  graphics.choose(1);gameloopFrames([last+400]);
  check(mode==='drive','the first frame of a level paused the ride');
  gameloopFrames([last+400]);
  check(mode==='pause','a real 400 ms gap no longer pauses');
 }finally{graphics.choose(was);reset()}
});

// Where a place in the world falls in a shadow map, in texels.
function shadeTexel(p,i){
 const e=air.shadeMatrix.value.slice(16*i,16*i+16),{x,y,z}=p.clone().sub(camera.position),n=air.shadeInfo.value.y;
 return [0,1].map(k=>(e[k]*x+e[4+k]*y+e[8+k]*z+e[12+k])*n)
}
soraTest('sun shadows stand still while the car drives',({check})=>{
 const was=graphics.chosen,ranges=[0,1,3],off=v=>abs(v-Math.round(v));
 try{
  for(const q of [0,1,2]){
   graphics.choose(q);graphicsFrames(2);
   if(!practice)check(air.shadeInfo.value.x===ranges[q],air.shadeInfo.value.x+' shadow ranges at level '+q);
   check(!sun.castShadow&&!renderer.shadowMap.enabled,'three looks up the shadows itself at level '+q);
  }
  // The maps move over the ground in whole texels, whatever the car does, and
  // the light keeps its direction until it has gone out.
  const way=air.sunWay.value.clone();let first=null,seen=0;
  for(let i=0;i<24&&run.s<practiceEnd-60;i++){
   run.s+=1.37;run.offset=2*sin(i);draw();
   if(!air.shadeInfo.value.x||air.sunWay.value.distanceTo(way)>1e-9)break;
   const spot=at(practiceStart+30,3,0),now=graphics.shade.ranges.map((_,k)=>shadeTexel(spot,k));first??=now;seen++;
   now.forEach(([x,y],k)=>check(off(x-first[k][0])<.05&&off(y-first[k][1])<.05,'range '+k+' slides at '+run.s.toFixed(1)+': '+off(x-first[k][0]).toFixed(3)+', '+off(y-first[k][1]).toFixed(3)));
  }
  check(practice||seen===24,'no shadows by day');
  const dark=tunnelRanges.find(t=>!t[4]);if(!dark)return;
  run.s=(dark[0]+dark[1])/2;graphicsFrames(1);
  const {shadowFrames}=graphics.stats;graphicsFrames(2);
  check(!air.shadeInfo.value.x&&graphics.stats.shadowFrames===shadowFrames,'shadow maps drawn deep in a tunnel');
 }finally{graphics.choose(was);reset()}
});

soraTest('grade and vignette on MEDIUM and HIGH, no film grain',({check})=>{
 const was=graphics.chosen,u=graphics.post.uniforms,{tune}=graphics;
 try{
  graphics.choose(1);run.s=practiceStart;graphicsFrames(2);
  check(u.vignette.value===tune.vignette&&u.vignette.value>0,'MEDIUM: vignette '+u.vignette.value);
  graphics.choose(2);graphicsFrames(2);
  check(!('grain' in u)&&!('grain' in tune),'no film grain on HIGH');
  if(sunset&&!practice){
   run.s=practiceEnd-5;graphicsFrames(1);
   check([...u.gain.value].every((v,i)=>abs(v-skies.night.gain[i])<1e-6),'night grade at the end of the route');
  }
 }finally{graphics.choose(was);reset()}
});

// Light shafts, lens flare and heat haze, reusing the bloom's targets.
soraTest('shafts and heat haze: haze on HIGH only, none in tunnels',({check})=>{
 const was=graphics.chosen,u=graphics.post.uniforms,{tune}=graphics;
 try{
  // Sunset Pass's first bend looks into the low sun; elsewhere the first place that does, by day and outside a tunnel.
  let place=95;
  const view=()=>{run.s=place;graphicsFrames(1)};
  graphics.choose(2);view();
  const facing=()=>u.shafts.value>0&&u.flare.value.z>0;
  if(!sunset){
   // No need to rasterise the whole road looking for daylight on a night map.
   if(moments.every(({sky})=>sky.dark[2]>0))return;
   const clear=()=>facing()&&!night.value&&!tunnelRanges.some(([a,b])=>place>a-10&&place<b+10);
   while(!clear()&&place<total-50){place+=50;view()}
   if(!clear())return
  }
  check(facing(),'HIGH shafts and flare toward the sun: '+u.shafts.value+', '+u.flare.value.z);
  check(renderer.info.programs.every(p=>!p.diagnostics||p.diagnostics.runnable),'a shader failed to compile');
  check(u.haze.value.z===tune.haze,'HIGH haze '+u.haze.value.z);
  graphics.choose(1);view();check(u.shafts.value>0&&u.haze.value.z===0,'MEDIUM: shafts only');
  const dark=tunnelRanges.find(t=>!t[4]);if(!dark)return;
  run.s=(dark[0]+dark[1])/2;graphicsFrames(1);check(u.shafts.value===0&&u.flare.value.z===0,'no sun shafts or flare in tunnels');
 }finally{graphics.choose(was);reset()}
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
  check(!renderer.info.programs.some(p=>p.diagnostics&&!p.diagnostics.runnable)&&program(),'a shader failed in the mirror');
  const dark=tunnelRanges.find(t=>!t[4]);if(!dark)return;
  run.s=(dark[0]+dark[1])/2;graphicsFrames(2);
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

// How light a place in the world is on the screen, 0 to 1. Reads the last frame.
function lightAt(p){
 const gl=renderer.getContext(),v=p.clone().project(camera),c=new Uint8Array(4*9);
 gl.readPixels(floor((.5+.5*v.x)*gl.drawingBufferWidth)-1,floor((.5+.5*v.y)*gl.drawingBufferHeight)-1,3,3,gl.RGBA,gl.UNSIGNED_BYTE,c);
 return c.reduce((sum,x,i)=>i%4<3?sum+x:sum,0)/(255*27)
}
// The road lay in the plane of its own mirror and covered it one frame and not the next.
soraTest('reflections in the wet road do not blink',({check})=>{
 if(!sunset)return;
 const was=graphics.chosen,gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight>>2;
 try{
  graphics.choose(2);let last=null,most=0;
  // Five centimetres a frame through a bend of Light City: the picture hardly changes.
  for(let i=0;i<8;i++){
   run.s=6300+.05*i;draw();
   const now=new Uint8Array(4*w*h);gl.readPixels(0,h>>1,w,h,gl.RGBA,gl.UNSIGNED_BYTE,now);
   if(last){let sum=0;for(let k=0;k<now.length;k++)sum+=abs(now[k]-last[k]);most=max(most,sum/now.length)}
   last=now
  }
  check(most<4,'the road changes by '+most.toFixed(1)+' of 255 between two frames')
 }finally{graphics.choose(was);reset()}
});
// The far maps were drawn with the projection of the nearest: shadows came and went.
soraTest('the shadow of the arch lies there before you reach it',({check})=>{
 if(world.id!=='sunrise'||practice)return;
 const was=graphics.chosen;
 try{
  for(const q of [1,2]){
   graphics.choose(q);
   const from=(s,place)=>{run.s=s;draw();return lightAt(at(place,-4.5,.03))},sunny=from(2482,2497);
   for(const s of [2530,2550,2570])check(from(s,2600)<.7*sunny,'level '+q+': no shadow at 2600 m seen from '+s+' m: '+from(s,2600).toFixed(2)+' beside '+sunny.toFixed(2)+' in the sun')
  }
 }finally{graphics.choose(was);reset()}
});
// The boxes that pick what goes in a shadow map were made of what MEDIUM draws.
soraTest('HIGH casts the shadows of what MEDIUM leaves out',({check})=>{
 if(!sunset)return;
 const was=graphics.chosen;let n=0;
 try{
  graphics.choose(1);for(const s of [4000,730]){run.s=s;draw()}graphics.choose(2);draw();
  for(const part of parts)for(const o of part.userData.detail||[])if(o.castShadow&&o.visible&&o.boundingBox){
   const had=o.boundingBox;n++;o.boundingBox=null;o.computeBoundingBox();
   check(had.containsBox(o.boundingBox),'a box is too small at '+part.userData.s+' m')
  }
  check(n>9,'only '+n+' boxes')
 }finally{graphics.choose(was);reset()}
});
