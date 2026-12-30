'use strict';
// Quality levels. All three draw the same world in the same light. LOW draws
// straight to the screen, without sun shadows or reflections. MEDIUM and HIGH
// compute the frame in high contrast and turn it into a picture at the end,
// with bloom, light shafts and the world's colour correction. MEDIUM has sun
// shadows up to 160 m, HIGH adds contact shadows, distant shadows and reflections in sea and rain.
// Nothing here reads or writes the simulation, so ranked runs are unchanged.
const graphics=(()=>{
 const names=['LOW','MEDIUM','HIGH'];
 let chosen=graphicsLevel,level=chosen,changed=false;
 // Set by play.js: adopts the new level's render size cap.
 let onLevel=null;
 const stats={targets:0,envBuilds:0,postFrames:0,mirrorFrames:0,aroundFrames:0,shadowFrames:0};
 // Where the camera is, from lighting().
 const seen={s:0,inside:0};
 const tune={contact:.92,threshold:1.05,near:.44,far:.31,vignette:.18,shafts:.45,flare:.56,haze:.0006};
 renderer.toneMapping=T.CustomToneMapping;

 // The sky as every shiny surface reflects it, on LOW only the cars: a picture of
 // each moment's sky, all made with the first frame, and `env`, their mix where the
 // car is now.
 const pmrem=new T.PMREMGenerator(renderer),skyScene=new T.Scene(),skyCopy=new T.Mesh(new T.SphereGeometry(50,48,24),skyMaterial());
 skyCopy.material.uniforms.solid.value=1;skyCopy.material.uniforms.moonWay=sky.material.uniforms.moonWay;skyScene.add(skyCopy);
 let env=null,views=[],mixed=-1;
 const shiny=new Set([trafficSkin]);
 car.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial)shiny.add(o.material)});
 function updateEnv(s){
  // Before the clouds are loaded there is a sky to compile for, or every shader is made twice.
  env??=pmrem.fromScene(skyScene,0,.1,100);
  if(horizon.ready&&!views.length){
   const now=skyTime.value;skyTime.value=0;
   for(const own of [...moments.map(m=>m.sky),...secrets.skies]){
    // The disc itself is left to the sun light's own highlight.
    mixSky(own,own,1);sky.onBeforeRender();skyNow.disc.fill(0);
    views.push(pmrem.fromScene(skyScene,0,.1,100));stats.envBuilds++
   }
   // A one-off hitch; the frame loop must not read it as slowness.
   skyTime.value=now;mixed=-1;changed=true
  }
  // Mixing two such pictures costs next to nothing, so it can follow the car.
  const {at,t}=momentAt(s),[a,b,k]=detour?detour.view(s):[max(at-1,0),at,t],now=a*1e4+b*100+k;
  if(views.length&&now!==mixed){mixed=now;post.blend(views[a],views[b],k,env)}
  scene.environment=level?env.texture:null;
  for(const m of shiny)m.envMap=level?null:env.texture
 }

 // A lost and restored graphics card takes the picture of the sky with it. Nobody drives on
 // while there is nothing to see, and the shaders are made again.
 renderer.domElement.addEventListener('webglcontextlost',()=>{if(mode==='drive')change('pause')});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{
  for(const view of views)view.dispose();
  views=[];env?.dispose();env=null;forest.lost();sun.castShadow=renderer.shadowMap.enabled=false;apply();requestAnimationFrame(draw)
 });

 // Sun shadows. Three's own shadow pass draws one map per range, side by side;
 // the surfaces read them with sunShade (sky.js). Every range has a fixed size
 // and moves in whole texels, so edges stand still while you drive under one sky.
 // Ranges: half the width of each, how far ahead its middle lies, and how far
 // toward the sun things still cast: on HIGH as far for each, or a tall tower
 // would lose its shadow in the nearest map. What reaches beyond that is pressed
 // flat onto the map's near side instead of cut off.
 T.ShaderLib.depth.vertexShader='flat varying vec2 vKind;varying vec3 vCorner;\n'+wayCode+'\n'+T.ShaderLib.depth.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>'+cardCode).replace('#include <project_vertex>','#include <project_vertex>\ngl_Position.z=max(gl_Position.z,-gl_Position.w);vKind=uv;int own=gl_VertexID%3;vCorner=vec3(own==0,own==1,own==2);');
 // Leaves throw the shadow of leaves (fuller() in materials.js).
 T.ShaderLib.depth.fragmentShader=T.ShaderLib.depth.fragmentShader.replace('#include <common>','#include <common>\nflat varying vec2 vKind;varying vec3 vCorner;\n#include <surface>').replace('#include <logdepthbuf_fragment>','#include <logdepthbuf_fragment>\nif(vKind.y>4000.){vec2 q,leafUv;float empty=leafAt(vKind,vCorner,q,leafUv).a;if(grown(empty,leafUv,1.3)<.5)discard;}');
 const shade=(()=>{
  const plans=[null,{size:4096,ranges:[[90,83,190]]},{size:2048,ranges:[[16,8,420],[54,40,420],[200,160,420]]}];
  // A camera for each range: three sends a camera's projection to a shader only when
  // the camera is another one than before, so a shared one drew the far maps partly
  // with the projection of the nearest.
  const shadow=sun.shadow,cams=[0,1,2].map(()=>new T.OrthographicCamera()),frustum=shadow._frustum,view=new T.Matrix4(),move=new T.Matrix4(),right=V(),up=V(),way=V(),at=V(),ahead=V(),turn=new T.Quaternion();
  const half=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),none=new T.DepthTexture(1,1);
  none.compareFunction=T.LessEqualCompare;none.needsUpdate=true;air.shadeMap.value=none;
  let plan=null;
  // What stands along the road is long and thin: a sphere round it is in every map, the
  // box of its own points only where it belongs. All its instances count, also those
  // that only HIGH draws.
  const boxes=new WeakMap(),still=new T.Matrix4();
  frustum.intersectsObject=o=>{
   if(!T.Frustum.prototype.intersectsObject.call(frustum,o))return false;
   if(o.geometry.isInstancedBufferGeometry||!o.matrixWorld.equals(still))return true;
   if(!boxes.has(o)){const many=o.isInstancedMesh,from=many?o:o.geometry,n=o.count;if(many)o.count=o.instanceMatrix.count;if(!from.boundingBox)from.computeBoundingBox();if(many)o.count=n;boxes.set(o,from.boundingBox)}
   return frustum.intersectsBox(boxes.get(o))
  };
  shadow.getViewportCount=()=>plan.ranges.length;
  shadow.getViewport=i=>shadow._viewports[i];
  shadow._viewports=[0,1,2].map(i=>new T.Vector4(i,0,1,1));
  shadow.updateMatrices=(light,i)=>{
   const [w,front,reach]=plan.ranges[i],texel=2*w/plan.size,cam=shadow.camera=cams[i];
   at.copy(camera.position).addScaledVector(ahead,front);
   const snap=(axis,step)=>Math.round(at.dot(axis)/step)*step,x=snap(right,texel),y=snap(up,texel),z=snap(way,1);
   cam.left=cam.bottom=-w;cam.right=cam.top=w;cam.near=0;cam.far=reach+w*2.6;cam.updateProjectionMatrix();
   cam.position.set(0,0,0).addScaledVector(right,x).addScaledVector(up,y).addScaledVector(way,z+reach);
   cam.quaternion.copy(turn);cam.updateMatrixWorld();
   view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);frustum.setFromProjectionMatrix(view);
   // For the shaders: from a place relative to the camera to the map.
   view.premultiply(half).multiply(move.makeTranslation(camera.position)).toArray(air.shadeMatrix.value,16*i);
   // Three's own lookup stays off: no material has to know about the maps.
   if(i===plan.ranges.length-1)light.castShadow=renderer.shadowMap.enabled=false
  };
  // Quantise by display size. A change in the adaptive resolution or a
  // small resize within one step can reuse the existing shadow atlas.
  function size(level){
   const {size,ranges}=plans[level],height=innerHeight*screenRatio(level);
   return min(size,512*Math.ceil(max(2,height*(level===1?4:2)/512)),floor(renderer.capabilities.maxTextureSize/ranges.length))
  }
  function resize(){if(plan&&plan.size!==size(level))use(level)}
  function use(level){
   if(shadow.map){shadow.map.dispose();shadow.map=null}
   plan=level?{...plans[level],size:size(level)}:null;air.shadeMap.value=none;air.shadeInfo.value.set(0,1,0,0);
   air.shadeFar.value.fromArray([0,1,2].map(i=>plan?.ranges[i]?.96*(plan.ranges[i][0]+plan.ranges[i][1]):1));
   if(!plan){sun.castShadow=renderer.shadowMap.enabled=false;return}
   const n=plan.ranges.length;
   const map=shadow.map=new T.WebGLRenderTarget(n*plan.size,plan.size,{format:T.RedFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter});
   const depth=map.depthTexture=new T.DepthTexture(n*plan.size,plan.size,T.UnsignedIntType);
   depth.compareFunction=T.LessEqualCompare;depth.minFilter=depth.magFilter=T.LinearFilter;
   shadow.mapSize.set(plan.size,plan.size);shadow._frameExtents.set(n,1);
   // Empty (all sun) until the first shadow pass; the mirror may look sooner.
   renderer.setRenderTarget(map);renderer.clear();renderer.setRenderTarget(null);
   air.shadeMap.value=depth
  }
  // Before the world is drawn: whether to draw the maps with it. Deep in a
  // tunnel and in the dark between sun and moon there is nothing to see.
  function frame(){
   const on=!!plan&&seen.inside<.99&&sun.color.r+sun.color.g+sun.color.b>.02;
   air.shadeInfo.value.set(on?plan.ranges.length:0,plan?plan.size:1,0,0);
   if(!on)return;
   way.copy(air.sunWay.value);right.set(0,1,0).cross(way).normalize();up.copy(way).cross(right);
   turn.setFromRotationMatrix(view.makeBasis(right,up,way));
   camera.getWorldDirection(ahead).setY(0).normalize();
   sun.castShadow=renderer.shadowMap.enabled=true;stats.shadowFrames++
  }
  // The soft dark under the car, where sky light can't reach either; wider on
  // LOW, where it is the car's only shadow. play.js lays it on the ground.
  const uniforms={core:{value:1},wide:{value:0},size:{value:new T.Vector2()},feet:{value:V()}};
  onCar(()=>{const {shade,track,axles}=model.shape.fit;uniforms.size.value.set(...shade);uniforms.feet.value.set(track+.05,-axles[0],-axles[1])});
  const contact=new T.Mesh(new T.PlaneGeometry(7,9),new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,fog:false,
   vertexShader:`varying vec2 p;void main(){p=position.xy;vec4 q=vec4(position,1.);
   #ifdef USE_INSTANCING
    q=instanceMatrix*q;
   #endif
   gl_Position=projectionMatrix*modelViewMatrix*q;}`,
   fragmentShader:`uniform float core,wide;uniform vec2 size;uniform vec3 feet;varying vec2 p;
    float box(vec2 q,vec2 b,float r){vec2 d=abs(q)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
    void main(){
     float a=.9*(1.-smoothstep(-.4,.6,box(p,size,.45)));
     a=max(a,wide*(1.-smoothstep(-.7,1.1,box(p,size+vec2(.1,.15),.5))));
     for(int i=0;i<4;i++){vec2 w=vec2(i<2?-feet.x:feet.x,mod(float(i),2.)<.5?feet.y:feet.z),q=(p-w)/vec2(.3,.5);
      a=max(a,.95*exp(-dot(q,q)*1.6));}
     gl_FragColor=vec4(0.,0.,0.,a*core);
    }`}));
  car.add(contact);
  return {use,resize,frame,contact,get ranges(){return plan?plan.ranges:[]}}
 })();

 // The sea on HIGH, or the road where it rains, mirrors the world above it: a
 // half-resolution pass from the camera mirrored in that plane, with its near
 // plane moved onto it (Lengyel's oblique clip). The sea leaves the sky out and
 // adds that itself where nothing was drawn (alpha 0).
 const mirror=(()=>{
  const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true});
  const eye=new T.PerspectiveCamera(),look=V(),up=V(),foot=V(),ray=V(),plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4(),clear=new T.Color();
  const u=water.material.uniforms;u.mirror.value=target.texture;
  const flip=(v,n,k)=>v.addScaledVector(n,-2*(v.dot(n)-k));
  function draw(){
   camera.updateMatrixWorld();
   // One target, two planes. Fade to the sky at the handoff so the old
   // reflection never jumps to the new plane on the approaches to a bridge.
   const wet=world.rain.some(([a,b])=>seen.s>a-60&&seen.s<b+20);
   const sea=wet?world.waterMirror(seen.s):1,road=sea<.5;
   u.mirrorFade.value=abs(2*sea-1)*(1-clamp(2*seen.inside));
   u.mirrored.value=level<2||seen.inside>.5?0:road?2:water.visible&&terrain.seesWater(camera)?1:0;
   if(!u.mirrored.value)return;
   const w=max(1,renderer.domElement.width>>1),h=max(1,renderer.domElement.height>>1);
   if(target.width!==w||target.height!==h)target.setSize(w,h);
   // The plane through the road under the car, along its slope and its bank, or the sea.
   if(road){const s=seen.s;ray.copy(at(s+30)).sub(at(s-12));up.copy(at(s,1)).sub(at(s,-1)).cross(ray).normalize();foot.copy(at(s))}
   else{up.set(0,1,0);foot.copy(water.position)}
   const k=foot.dot(up);
   look.set(0,0,-1).applyQuaternion(camera.quaternion).add(camera.position);
   eye.position.copy(flip(ray.copy(camera.position),up,k));flip(look,up,k);
   eye.up.set(0,1,0).applyQuaternion(camera.quaternion);flip(eye.up,up,0);
   eye.lookAt(look);eye.updateMatrixWorld();
   const m=eye.projectionMatrix.copy(camera.projectionMatrix),e=m.elements;
   u.mirrorMatrix.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(m).multiply(eye.matrixWorldInverse);
   // The road itself lies in its plane, where it would cover the mirror one frame and
   // not the next: it stays out, and so does what is painted on it.
   pavement.visible=!road;plane.set(up,road?-k-.3:-k).applyMatrix4(eye.matrixWorldInverse);
   clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
   q.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
   clip.multiplyScalar(2/clip.dot(q));e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;
   eye.projectionMatrixInverse.copy(m).invert();
   // The mirror sees its own rays: lamps and haze are placed from its eye, and
   // it does without shadow maps.
   const alpha=renderer.getClearAlpha(),count=air.shadeInfo.value.x,hidden=(road?[water]:[water,sky]).filter(o=>o.visible);renderer.getClearColor(clear);
   air.shadeInfo.value.x=0;placeLights(eye.position);
   for(const o of hidden)o.visible=false;renderer.setClearColor(0,0);
   // What reads the mirror is drawn into it too, and must not read it then.
   u.mirror.value=null;
   u.mirrored.value=-u.mirrored.value;
   forest.whole(true);renderer.setRenderTarget(target);renderer.render(scene,eye);renderer.setRenderTarget(null);forest.whole(false);
   u.mirrored.value=-u.mirrored.value;u.mirror.value=target.texture;
   pavement.visible=true;for(const o of hidden)o.visible=true;renderer.setClearColor(clear,alpha);
   air.shadeInfo.value.x=count;placeLights(camera.position);
   stats.mirrorFrames++
  }
  return {draw,release(){target.setSize(1,1)}}
 })();

 // What the car drives past, in its paint and windows (car.js), on HIGH: the world without
 // the sky, in a small cube round the car. One of its sides is drawn a frame, never the one
 // below. Until its next turn the shader moves each side along with the car, so what
 // passes glides over the body instead of jumping. It shows every landmark within reach, also
 // one that the picture leaves out by now, or that would vanish from the rear window.
 const around=(()=>{
  const target=new T.WebGLCubeRenderTarget(1,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),eyes=new T.CubeCamera(.3,320,target),{cube,cubed,since}=passing,centres=since.value.map(()=>V(1e6)),here=V(),clear=new T.Color(),turns=[5,0,4,1,2];
  let turn=0;
  eyes.coordinateSystem=renderer.coordinateSystem;eyes.updateCoordinateSystem();
  function draw(){
   cubed.value=+(level>1&&car.visible);if(!cubed.value)return;
   if(target.width!==256)target.setSize(256,256);
   here.copy(car.position);here.y+=.8;
   // After a jump, as to the start, all sides at once.
   const far=centres[5].distanceToSquared(here)>1600,u=water.material.uniforms,hidden=[car,sky,plume].filter(o=>o.visible),gone=landmarks.filter(o=>!o.visible),alpha=renderer.getClearAlpha(),count=air.shadeInfo.value.x,tall=heightPixels.value;
   renderer.getClearColor(clear);renderer.setClearColor(0,0);for(const o of hidden)o.visible=false;for(const o of gone)o.visible=true;
   u.mirrored.value=0;air.shadeInfo.value.x=0;heightPixels.value=256;cube.value=null;
   eyes.position.copy(here);eyes.updateMatrixWorld();placeLights(here);forest.whole(true);
   for(const i of far?turns:[turns[turn=(turn+1)%5]]){centres[i].copy(here);renderer.setRenderTarget(target,i);renderer.render(scene,eyes.children[i])}
   renderer.setRenderTarget(null);forest.whole(false);for(const o of hidden)o.visible=true;for(const o of gone)o.visible=false;placeLights(camera.position);
   cube.value=target.texture;heightPixels.value=tall;air.shadeInfo.value.x=count;renderer.setClearColor(clear,alpha);
   centres.forEach((p,i)=>since.value[i].copy(here).sub(p));stats.aroundFrames++
  }
  return {draw,release(){target.setSize(1,1);for(const p of centres)p.setScalar(1e6)}}
 })();

 // From light to picture: bloom, light shafts, tone mapping and grade.
 const post=(()=>{
  const layer=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;layer.add(quad);
  const plain=`varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`;
  const pass=(uniforms,fragmentShader,vertexShader=plain)=>new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false,toneMapped:false,fog:false});
  const bright=pass({frame:{value:null},texel:{value:new T.Vector2()},threshold:{value:0},exposure:{value:1}},`
   uniform sampler2D frame;uniform vec2 texel;uniform float threshold,exposure;varying vec2 coord;
   vec3 pick(vec2 o){
    vec3 c=texture2D(frame,coord+o*texel).rgb*exposure;if(any(isnan(c)))c=vec3(0.);c=min(c,vec3(24.));float v=max(c.r,max(c.g,c.b));
    // Ease into the halo so a small lamp doesn't blink at the threshold.
    float excess=v-threshold,knee=clamp(excess+.4,0.,.8);
    return c*max(excess,knee*knee/1.6)/max(v,1e-4)/(1.+.12*v);
   }
   void main(){gl_FragColor=vec4((pick(vec2(-1.,-1.))+pick(vec2(1.,-1.))+pick(vec2(-1.,1.))+pick(vec2(1.,1.)))*.25,1.);}`);
  const blur=pass({src:{value:null},dir:{value:new T.Vector2()}},`
   uniform sampler2D src;uniform vec2 dir;varying vec2 coord;
   void main(){
    vec3 c=texture2D(src,coord).rgb*.227027;
    c+=(texture2D(src,coord+dir*1.384615).rgb+texture2D(src,coord-dir*1.384615).rgb)*.316216;
    c+=(texture2D(src,coord+dir*3.230769).rgb+texture2D(src,coord-dir*3.230769).rgb)*.070270;
    gl_FragColor=vec4(c,1.);
   }`);
  // Light shafts: a radial blur of the bright sky toward the projected sun, at
  // quarter resolution. Dark silhouettes (ridges, trees, buildings) between
  // the samples cut the rays.
  const rays=pass({frame:{value:null},sun:{value:new T.Vector2()},aspect:{value:1},samples:{value:32},decay:{value:.96}},`
   uniform sampler2D frame;uniform vec2 sun;uniform float aspect,decay;uniform int samples;varying vec2 coord;
   void main(){
    // A per-pixel jitter of the first sample hides the stepping between samples.
    vec2 dp=(sun-coord)/float(samples);
    vec2 p=coord+dp*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec3 sum=vec3(0.);float w=1.;
    for(int i=0;i<32;i++){
     if(i>=samples)break;
     vec3 c=min(texture2D(frame,p).rgb,vec3(3.));float luma=dot(c,vec3(.2126,.7152,.0722));
     vec2 d=(p-sun)*vec2(aspect,1.);
     // Off-screen samples would repeat the clamped edge texels as streaks.
     float on=step(0.,p.x)*step(p.x,1.)*step(0.,p.y)*step(p.y,1.);
     sum+=c*smoothstep(.5,1.4,luma)*exp(-dot(d,d)*34.)*w*on;w*=decay;p+=dp;
    }
    gl_FragColor=vec4(sum/float(samples),1.);
   }`);
  // HIGH: contact shadows at half resolution, in the spare target of the first
  // bloom blur. Reconstruct the visible surface from the resolved camera depth.
  const depth={value:null},lensInfo={value:new T.Vector4()};
  const depthCode=`
   uniform highp sampler2D depth;uniform vec4 lensInfo;
   float metres(vec2 uv){return 1./mix(lensInfo.z,lensInfo.w,texture2D(depth,uv).r);}`;
  const occlusion=pass({depth,lensInfo},`${depthCode}
   varying vec2 coord;
   vec3 point(vec2 uv){return vec3((uv-.5)*lensInfo.xy,-1.)*metres(uv);}
   // At a silhouette take the neighbour on the same side of the edge.
   vec3 tangentAt(vec3 p,vec2 uv,vec2 stepUV){
    vec3 a=p-point(uv-stepUV),b=point(uv+stepUV)-p;
    return abs(a.z)<abs(b.z)?a:b;
   }
   void main(){
    vec2 size=vec2(textureSize(depth,0)),uv=(floor(coord*size)+.5)/size;
    vec3 p=point(uv);float z=-p.z;
    if(z>85.){gl_FragColor=vec4(0.,z,0.,1.);return;}
    vec3 dx=tangentAt(p,uv,vec2(1./size.x,0.)),dy=tangentAt(p,uv,vec2(0.,1./size.y));
    vec3 n=normalize(cross(dx,dy)+vec3(0.,0.,1e-12));
    // A spiral in metres, with a different starting angle per pixel.
    float a=6.283*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec2 dir=vec2(cos(a),sin(a)),radius=1.35/(z*lensInfo.xy);
    float sum=0.;
    for(int i=0;i<16;i++){
     float t=(float(i)+1.)/16.;
     vec2 q=clamp(uv+dir*radius*t*t,vec2(0.),1.-.5/size);
     vec3 v=point((floor(q*size)+.5)/size)-p;
     float d=dot(v,v);
     sum+=max(0.,(dot(n,v)-.012)*inversesqrt(d+.0001)-.06)*max(0.,1.-d*.45);
     dir=mat2(-.7374,.6755,-.6755,-.7374)*dir;
    }
    gl_FragColor=vec4(min(.56,sum*.135)*(1.-smoothstep(42.,85.,z)),z,0.,1.);
   }`);
  const add=pass({depth,lensInfo,contact:{value:null},shade:{value:0},frame:{value:null},near:{value:null},far:{value:null},rays:{value:null},shafts:{value:0},exposure:{value:1},
   haze:{value:new T.Vector4()},flare:{value:new T.Vector4()},strength:{value:new T.Vector2()},
   lift:{value:skyNow.lift},gamma:{value:skyNow.gamma},gain:{value:skyNow.gain},saturation:{value:1},vignette:{value:0},aspect:{value:1}},`
   uniform sampler2D frame,near,far,rays;uniform vec2 strength;uniform vec3 lift,gamma,gain;uniform vec4 haze,flare;
   uniform float vignette,aspect,shafts,exposure,saturation;varying vec2 coord;flat varying float shown;
   ${toneCode}
   ${depthCode}
   uniform sampler2D contact;uniform float shade;
   // Keep the shadows off the sky and off objects in front of them.
   float shadowAt(vec2 uv){
    float z=metres(uv);if(z>85.)return 0.;
    vec2 size=vec2(textureSize(contact,0)),base=floor(uv*size)+.5;
    float sum=0.,weight=.01;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
     vec2 q=base+vec2(x,y),w=1.5-abs(q-uv*size);
     vec2 tap=texture2D(contact,q/size).rg;
     float k=w.x*w.y*(1.-smoothstep(.06,.22+.012*z,abs(tap.g-z)));
     sum+=tap.r*k;weight+=k;
    }
    return sum/weight;
   }
   // A ghost of the sun on the line from it through the centre of the lens: a
   // small disc with a brighter rim, like a reflection between lens elements.
   vec3 ghost(float at,float r,vec3 tint){float l=length((coord-mix(flare.xy,vec2(.5),at))*vec2(aspect,1.));return tint*(1.-smoothstep(.88*r,r,l))*(.35+.65*smoothstep(.45*r,.92*r,l));}
   void main(){
    // Heat haze: a faint shimmer in a band just above the road's vanishing
    // point (haze.xy), amplitude haze.z, time haze.w.
    vec2 at=coord;
    if(haze.z>0.){
     float band=smoothstep(haze.y-.01,haze.y+.003,coord.y)*(1.-smoothstep(haze.y+.012,haze.y+.045,coord.y))
      *(1.-smoothstep(.04,.18,abs(coord.x-haze.x)*aspect));
     at.x+=band*haze.z*(sin(coord.y*190.+haze.w*6.)+.5*sin(coord.y*83.-haze.w*3.7+coord.x*31.));
    }
    vec3 c=texture2D(frame,at).rgb*exposure;
    if(shade>0.)c*=1.-shadowAt(at)*shade*(1.-smoothstep(.52,1.6,max(c.r,max(c.g,c.b))));
    c+=texture2D(near,coord).rgb*strength.x+texture2D(far,coord).rgb*strength.y;
    if(shafts>0.){
     // Four soft taps over the noise of the first sample, or it shows as dots in shade and clear sky.
     vec2 t=1.5/vec2(textureSize(rays,0));c+=(texture2D(rays,coord+t).rgb+texture2D(rays,coord-t).rgb+texture2D(rays,coord+vec2(t.x,-t.y)).rgb+texture2D(rays,coord-vec2(t.x,-t.y)).rgb)*.25*shafts;
    }
    if(shown>0.){
     vec2 d=(coord-flare.xy)*vec2(aspect,1.);
     c+=shown*(vec3(1.,.48,.3)*.35*exp(-abs(d.y)*100.-abs(d.x)*2.2)
      +ghost(.55,.022,vec3(1.,.5,.25)*.12)+ghost(1.3,.04,vec3(.2,.8,1.)*.07)+ghost(2.2,.048,vec3(.9,.3,.9)*.05));
    }
    c=filmic(max(c,0.));
    float luma=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(luma),c,saturation),0.);
    // The grade works on what the eye sees: the encoded picture.
    c=mix(c*12.92,1.055*pow(c,vec3(.41666))-.055,step(.0031308,c));
    c=mix(c,c*c*(3.-2.*c),.22);
    c=pow(clamp(c*gain+lift*(1.-c),0.,1.),1./gamma);
    vec2 v=(coord-.5)*vec2(aspect,1.);
    c*=1.-vignette*smoothstep(.4,1.1,length(v)/length(vec2(aspect*.5,.5)));
    // Half a step of noise keeps skies free of bands.
    gl_FragColor=vec4(c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,1.);
   }`,`
   // Lens flare (flare.xy the sun, z its strength): only as much as the sun disc
   // shows in the frame, so ridges, towers and the car hide it.
   uniform sampler2D frame;uniform vec4 flare;uniform float aspect;varying vec2 coord;flat varying float shown;
   void main(){
    coord=uv;gl_Position=vec4(position.xy,0.,1.);shown=0.;
    if(flare.z>0.){
     vec2 e=vec2(.012/aspect,.012);
     vec3 t=texture2D(frame,flare.xy).rgb+texture2D(frame,flare.xy+e).rgb+texture2D(frame,flare.xy-e).rgb
      +texture2D(frame,flare.xy+vec2(e.x,-e.y)).rgb+texture2D(frame,flare.xy-vec2(e.x,-e.y)).rgb;
     shown=flare.z*smoothstep(1.6,5.,dot(t*.2,vec3(.2126,.7152,.0722)));
    }
   }`);
  const spot=V(),probe=V(),target=o=>new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:T.HalfFloatType,...o});
  // The frame itself, four samples a pixel, and pairs at half, quarter and
  // eighth size. They exist only above LOW.
  let frame=null,pairs=[],size='';
  function release(){if(frame)frame.dispose();for(const t of pairs.flat())t.dispose();frame=null;pairs=[];size='';depth.value=add.uniforms.contact.value=null;add.uniforms.shade.value=0}
  function fit(w,h){
   const key=w+'x'+h+level;if(key===size)return;release();size=key;
   frame=target({depthBuffer:true,samples:4});frame.setSize(w,h);
   if(level>1)frame.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
   pairs=(level>1?[1,2,3]:[2,3]).map(k=>[0,1].map(()=>{const t=target();t.setSize(max(1,w>>k),max(1,h>>k));return t}));
   stats.targets++
  }
  const mixer=pass({a:{value:null},b:{value:null},t:{value:0}},'uniform sampler2D a,b;uniform float t;varying vec2 coord;void main(){gl_FragColor=mix(texture2D(a,coord),texture2D(b,coord),t);}');
  function blend(a,b,t,to){const u=mixer.uniforms;u.a.value=a.texture;u.b.value=b.texture;u.t.value=t;draw(mixer,to);renderer.setRenderTarget(null)}
  function draw(material,to){quad.material=material;renderer.setRenderTarget(to);renderer.render(layer,lens)}
  function spread([from,via],x,y=x){
   blur.uniforms.src.value=from.texture;blur.uniforms.dir.value.set(x/from.width,0);draw(blur,via);
   blur.uniforms.src.value=via.texture;blur.uniforms.dir.value.set(0,y/from.height);draw(blur,from)
  }
  function begin(){if(!level)return;fit(renderer.domElement.width,renderer.domElement.height);renderer.setRenderTarget(frame)}
  function end(){
   if(!level)return;
   stats.postFrames++;
   const w=frame.width,h=frame.height,clear=renderer.autoClear,high=level>1,exposure=skyNow.look[0];
   renderer.autoClear=false;
   bright.uniforms.frame.value=frame.texture;bright.uniforms.threshold.value=tune.threshold;bright.uniforms.exposure.value=exposure;
   // Four bilinear taps cover a 4x4 block on MEDIUM, a 2x2 on HIGH.
   bright.uniforms.texel.value.set((high?.5:1)/w,(high?.5:1)/h);
   draw(bright,pairs[0][0]);spread(pairs[0],1);
   for(let i=1;i<pairs.length;i++){
    blur.uniforms.src.value=pairs[i-1][0].texture;blur.uniforms.dir.value.set(0,0);draw(blur,pairs[i][0]);
    // Leave the tight halo round. Stretch just the outer glow of night lights.
    const nightGlow=i===pairs.length-1?max(skyNow.dark[2],seen.inside):0;
    spread(pairs[i],1.6+1.3*nightGlow,1.6-.7*nightGlow)
   }
   const u=add.uniforms,last=pairs.at(-1),shaft=last[1];
   u.frame.value=frame.texture;u.near.value=pairs[0][0].texture;u.far.value=last[0].texture;u.exposure.value=exposure;
   // The sun's disc, projected; shafts fade off screen, at night and inside.
   const fade=clamp(skyNow.disc[0]/4)*clamp(skyNow.sunAt[1]/.05+1)*(1-seen.inside);let shafts=0;u.flare.value.z=0;
   if(fade>.01){
    spot.copy(air.airSun.value).multiplyScalar(900).add(camera.position);
    const ahead=probe.copy(spot).applyMatrix4(camera.matrixWorldInverse).z<0;
    spot.project(camera);
    const out=max(abs(spot.x),abs(spot.y))-1;
    shafts=ahead?tune.shafts*fade*(high?1:.75)*(1-clamp(out/.45)):0;
    // The flare needs the sun on screen: it fades in over the edge's last tenth.
    if(ahead&&out<0)u.flare.value.set(.5+.5*spot.x,.5+.5*spot.y,tune.flare*fade*(high?1:.75)*min(1,-out/.1),0);
   }
   u.shafts.value=shafts;u.rays.value=shaft.texture;
   if(shafts>0){
    const r=rays.uniforms;r.frame.value=frame.texture;r.sun.value.set(.5+.5*spot.x,.5+.5*spot.y);r.aspect.value=w/h;r.samples.value=high?32:20;r.decay.value=.29**(1/r.samples.value);
    draw(rays,shaft)
   }
   // Heat haze, on HIGH only.
   const heat=high?tune.haze*fade:0;
   // Anchored on the road 260 m ahead (no allocation); skipped if that point is behind the camera.
   const road=centers[floor(seen.s)+260];
   if(heat>0&&probe.copy(road).applyMatrix4(camera.matrixWorldInverse).z<0){probe.copy(road).project(camera);u.haze.value.set(.5+.5*probe.x,.5+.5*probe.y,heat,skyTime.value)}
   else u.haze.value.z=0;
   u.saturation.value=skyNow.look[1];u.vignette.value=tune.vignette;u.aspect.value=w/h;
   depth.value=frame.depthTexture;u.shade.value=high?tune.contact:0;
   u.contact.value=high?pairs[0][1].texture:null;
   if(high){
    const m=camera.projectionMatrix.elements;
    lensInfo.value.set(2/m[0],2/m[5],1/camera.near,1/camera.far);
    draw(occlusion,pairs[0][1])
   }
   u.strength.value.set(tune.near,tune.far);
   draw(add,null);
   renderer.autoClear=clear
  }
  return {begin,end,blend,release,uniforms:add.uniforms}
 })();
 // The rear-view mirror of a chase, over the finished picture where `glass` stands on the
 // page: the road behind with all that is in `group`, without what stands far beside it.
 const rear=(()=>{
  const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4}),eye=new T.PerspectiveCamera(30,4,.5,330),layer=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1),view=new T.Vector4(),look=V();
  const pane=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{frame:{value:target.texture},exposure:{value:1},aspect:{value:4}},
   vertexShader:'varying vec2 coord;void main(){coord=vec2(1.-uv.x,uv.y);gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`uniform sampler2D frame;uniform float exposure,aspect;varying vec2 coord;
    ${toneCode}
    void main(){
     // Round corners, and a little darker toward the rim, as glass is.
     vec2 q=abs(coord-.5)*vec2(aspect,1.);float edge=length(max(q-vec2(aspect,1.)*.5+.16,0.));if(edge>.16)discard;
     vec3 c=filmic(texture2D(frame,coord).rgb*exposure);c=mix(c*12.92,1.055*pow(c,vec3(.41666))-.055,step(.0031308,c));
     gl_FragColor=vec4(c*(1.-.45*smoothstep(.2,.5,max(abs(coord.x-.5),abs(coord.y-.5)))),1.);
    }`});
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),pane);quad.frustumCulled=false;layer.add(quad);
  return (group,glass)=>{
   if(!level)return;
   const box=glass.getBoundingClientRect(),ratio=renderer.getPixelRatio(),w=floor(box.width*ratio),h=floor(box.height*ratio);if(w<8||h<4)return;
   if(target.width!==w||target.height!==h)target.setSize(w,h);
   // The road of four sections back, and what stands along the first two: in a city, where
   // the frame is full, for 5,000 triangles, elsewhere for 14,000.
   const s=seen.s,was=[],near=new Map();let spent=0;
   for(const o of parts.filter(o=>o.userData.s>s-200&&o.userData.s<s+4).sort((a,b)=>b.userData.s-a.userData.s)){
    const bare=o.children.filter(m=>m.isMesh&&!m.isInstancedMesh&&m.material!==pavement);
    spent+=bare.reduce((n,m)=>n+(m.geometry.index||m.geometry.attributes.position).count/3,0);
    near.set(o,[...o.userData.detail||[],...spent>(town(o.userData.s)?5e3:14e3)||near.size>1?bare:[]])
   }
   const sees=new Set([group,sky,sun,scene.children.find(o=>o.isAmbientLight||o.isHemisphereLight),plume]);
   for(const o of scene.children){
    const road=near.has(o);
    if(sees.has(o)||o.isLight||road){if(road){was.push([o,o.visible]);o.visible=true;for(const d of near.get(o)){was.push([d,d.visible]);d.visible=false}}}
    else if(o.visible){was.push([o,true]);o.visible=false}
   }
   eye.aspect=pane.uniforms.aspect.value=w/h;eye.updateProjectionMatrix();
   eye.position.copy(at(max(-40,s+1.5),run.offset*.92,1.75+run.y));look.copy(at(max(-44,s-34),run.offset*.55,1.05));eye.lookAt(look);eye.updateMatrixWorld();
   const count=air.shadeInfo.value.x,at0=sky.position.clone(),auto=renderer.autoClear,tall=heightPixels.value;air.shadeInfo.value.x=0;heightPixels.value=h;sky.position.copy(eye.position);placeLights(eye.position);
   group.userData.mirrored(true);renderer.setRenderTarget(target);renderer.render(scene,eye);renderer.setRenderTarget(null);group.userData.mirrored(false);
   air.shadeInfo.value.x=count;heightPixels.value=tall;sky.position.copy(at0);placeLights(camera.position);for(const [o,v] of was)o.visible=v;
   renderer.getViewport(view);renderer.autoClear=false;renderer.setViewport(box.left,innerHeight-box.bottom,box.width,box.height);
   pane.uniforms.exposure.value=skyNow.look[0]*1.12;renderer.render(layer,lens);
   renderer.setViewport(view);renderer.autoClear=auto
  }
 })();
 // One frame of the world, in all its passes.
 function render(){
  around.draw();mirror.draw();shade.frame();post.begin();
  renderer.render(scene,camera);post.end()
 }

 // Every lamp that lights what stands round it: street lamps and the lights
 // beside them every 32 m, tunnel lamps every 16 m. Each fades in slowly ahead
 // and out behind by its own distance along the road, so none switches on in view. Lamps
 // on both sides and neon reach less far, which keeps them within LAMPS.
 const places=[],white=new T.Color(1,1,1);let placed=null;
 function findLamps(s){
  const from=floor(s/8)*8-24,now=from+secrets.sees*1e5;if(now===placed)return;placed=now;places.length=0;
  // Lamps are paler than their glow; neon keeps its colour.
  const add=(s,l,h,color,power,reach,indoor=false,pale=.3)=>{const {r,g,b}=new T.Color(color).lerp(white,pale);places.push({s,p:at(s,l,h),r,g,b,power,reach,indoor})};
  // Those of a secret place, also where they shine out onto the road.
  places.push(...secrets.lamps(from));
  if(secrets.beyond<from+208)along(null,()=>{for(let i=max(0,Math.ceil(from/8)*8,Math.ceil(secrets.beyond/8)*8);i<min(from+208,total+500);i+=8){
   const {lamp,tunnelLight}=colorsAt(i);
   if(tunnel(i)){if(i%16===0)add(i,0,6,tunnelLight[1],7*gloom(i),160,true);continue}
   if(i%32||nearZebra(i))continue;
   const sides=[-1,1].filter(d=>world.lamp(i,d)&&!forkAt(i,d)?.gap(i));
   for(const d of sides)add(i,d*(5.8+out(i,d)),7.4,lamp[3],15,sides.length>1?104:168);
   for(const d of [-1,1]){const extra=world.neon(i,d);if(extra)add(i,extra[1],extra[2],extra[0],9,72,false,0)}
  }})
 }
 // Lights as the shaders want them, from the eye that looks at them.
 function placeLights(eye){
  const lamps=skyNow.dark[2],a=air.lampAt.value,c=air.lampHue.value;let n=0;
  // The flames of a boost light the road, rails and walls beside the car. One
  // place is kept for them, so no lamp goes out as they start.
  const nitro=blaze.power.value*(9+7*blaze.burst.value);
  // The red and blue of the police, and the lamps of a scene, come before lamps further on.
  const most=LAMPS-!nitro,turning=scenes.on?scenes.lamps:contest().lights;
  if(nitro>0){const {x,y,z}=car.position,h=heading(seen.s);n=1;a[0]=x-3*sin(h)-eye.x;a[1]=y+.7-eye.y;a[2]=z+3*cos(h)-eye.z;a[3]=nitro;c[0]=.12;c[1]=.55;c[2]=1}
  for(const {p,r,g,b,power} of turning){if(!power||n===most)continue;const i=n*4,j=3*n++;a[i]=p.x-eye.x;a[i+1]=p.y-eye.y;a[i+2]=p.z-eye.z;a[i+3]=power;c[j]=r;c[j+1]=g;c[j+2]=b}
  for(const {s,p,r,g,b,power,reach,indoor} of places){
   const d=s-seen.s,far=clamp((reach-d)/(.4*reach))*clamp((d+24)/8)*(indoor?1:lamps)*power;
   if(far<.05||n===most)continue;
   const i=n*4,j=3*n++;a[i]=p.x-eye.x;a[i+1]=p.y-eye.y;a[i+2]=p.z-eye.z;a[i+3]=far;c[j]=r;c[j+1]=g;c[j+2]=b
  }
  if(n<LAMPS)a[n*4+3]=0;
  const beam=air.beamAt.value,yaw=heading(seen.s)-body.rotation.y,climb=car.rotation.x-.035;
  air.beamWay.value.set(sin(yaw)*cos(climb),sin(climb),-cos(yaw)*cos(climb));
  beam.set(car.position.x-eye.x,car.position.y+.6-eye.y,car.position.z-eye.z,car.visible?lamps*(1-.8*seen.inside)*3.4:0);
  beam.x+=air.beamWay.value.x*2.3;beam.y+=2.3*sin(car.rotation.x);beam.z+=air.beamWay.value.z*2.3
 }

 let cold;
 function apply(){
  cold=true;changed=true;
  if(!level)post.release();
  if(level<2){mirror.release();around.release()}
  shade.use(level);
  shade.contact.material.uniforms.wide.value=level?0:.8;underShade.opacity=level?.6:.9;
  worldDetail(level);terrain.level(level);
  if(onLevel)onLevel()
 }
 // Every frame, before render(): the sky and the lights of this moment.
 function lighting(s,inside){
  updateEnv(s);lights(s,inside);
  // Once the level's environment is ready.
  if(cold){cold=false;compile(scene)}
 }
 function lights(s,inside){
  seen.s=s;seen.inside=inside;
  setSky(s,inside);
  renderer.toneMappingExposure=skyNow.look[0];
  const {deep,shallow}=water.material.uniforms,{sea}=colorsAt(s);deep.value.set(sea[0]);shallow.value.set(sea[1]);
  findLamps(s);placeLights(camera.position);
 }
 // Has the shaders of all in o made beforehand, also of what is hidden or out of sight: the
 // browser does that beside the game, but a frame that needs one at once waits for it.
 function compile(o){if(renderer.getContext().isContextLost())return;post.begin();renderer.compile(o,camera,scene);renderer.setRenderTarget(null)}
 // What stands hidden in group o, drawn once out of sight, so that no frame of a ride waits
 // for its shaders and buffers. At LOW there is no frame of its own to draw it in.
 function warm(o){
  changed=true;
  if(!level){renderer.compile(o,camera,scene);return}
  const others=scene.children.filter(c=>c.visible&&c!==o&&!c.isLight),culled=[],{autoUpdate}=renderer.shadowMap;
  o.traverse(c=>{if(c.frustumCulled){c.frustumCulled=false;culled.push(c)}});
  for(const c of others)c.visible=false;
  const was=o.visible;o.visible=true;renderer.shadowMap.autoUpdate=false;
  try{post.begin();renderer.setScissorTest(true);renderer.setScissor(0,0,1,1);renderer.render(scene,camera)}
  finally{
   renderer.setScissorTest(false);renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=autoUpdate;o.visible=was;
   for(const c of others)c.visible=true;for(const c of culled)c.frustumCulled=true
  }
 }
 function save(){try{localStorage.setItem('sora-quality',String(chosen))}catch{}}
 // The settings choice. Adaptive resolution may sit one level below it.
 function choose(q){chosen=level=clamp(Math.round(q),0,topLevel);save();apply()}
 function lower(){if(!level||level<chosen)return false;level--;apply();return true}
 function restore(){if(level!==chosen){level=chosen;apply()}}
 // False once after a level change, env rebuild or warm(), for the frame that paid for it.
 function settled(){const c=changed;changed=false;return !c}
 // Meshes that existed before graphics.js cast by what they are: solid parts do.
 car.traverse(o=>{if(o.isMesh&&!o.material.transparent&&!o.material.isMeshBasicMaterial)o.castShadow=true});
 apply();
 // The light and exposure of a room of its own, off the road (showroom.js).
 function indoors(sky){seen.s=seen.inside=0;mixSky(sky,sky,1);renderer.toneMappingExposure=skyNow.look[0];water.material.uniforms.mirrored.value=0}
 return {indoors,warm,compile,set onLevel(f){onLevel=f},tune,choose,lower,restore,lighting,lights,render,rear,settled,stats,names,shade,post,places,
  // crash.js: the paint of a car part, and how much brighter than white fire is.
  carMaterial:m=>m,look:{get fire(){return level?4:1}},
  get level(){return level},get chosen(){return chosen},get env(){return env},get envMap(){return env&&env.texture}}
})();
