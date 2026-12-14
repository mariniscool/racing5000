'use strict';
// Quality levels: LAAG keeps the original look. MIDDEL and HOOG add ACES tone
// mapping with a retuned palette, sky reflections on the car, a car shadow,
// bloom and a colour grade.
// Nothing here reads or writes the simulation, so ranked runs are unchanged.
const graphics=(()=>{
 const names=['LAAG','MIDDEL','HOOG'];
 // Light values per look. Intensities: base, tunnel drop, night drop.
 const looks=[
  {exposure:1,sky:0,fog:[0x935477,0x42295a,.0042],sun:[0xffc19b,2.15,1.7,.93],hemi:[0xffe6f4,0xc086b5,1.63,.48,.25],
   road:[0xffc68c,0xff8fbd,22,59,.13],flash:1},
  {exposure:1.05,sky:1.3,fog:[0x8a586a,0x4b365c,.0042],sun:[0xffa874,3.3,2.7,1.3],hemi:[0xffdcc8,0xbb6f92,2.1,.75,.4],
   road:[0xffb26c,0xff7fb4,24,34,.05],flash:.35}
 ];
 let chosen=graphicsLevel,level=chosen,look=looks[level?1:0],changed=false;
 // Set by play.js: adopts the new level's render size cap.
 let onLevel=null;
 const stats={bloomTargets:0,envBuilds:0,bloomFrames:0};
 // Bloom, grade and vignette are static and ignore the motion slider; grain doesn't.
 const tune={threshold:.76,knee:.12,saturated:.8,near:.7,far:.6,
  // Grade per [sunset, night]: lift tints the darks, gamma the mids, gain the lights.
  lift:[V(.014,0,.024),V(0,.008,.034)],gamma:[V(1.02,1,.975),V(.98,1,1.04)],gain:[V(1.03,1,.955),V(.955,.985,1.05)],
  vignette:.24,grain:.05};

 // Car paint: the original Phong materials, and physical twins with a clearcoat
 // that reflect an environment map rendered from the game's own sky.
 const twins=new Map(),bases=new Map();
 function twin(base,o){
  const m=new T.MeshPhysicalMaterial(Object.assign({color:base.color,side:T.DoubleSide,flatShading:true},o));
  twins.set(base,m);bases.set(m,base);return m
 }
 const paintCoat={roughness:.38,metalness:.25,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1};
 for(const m of [teal,light,dark])twin(m,paintCoat);
 twin(glass,{roughness:.06,metalness:.1,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.5});
 twin(metal,{roughness:.45,metalness:.35,clearcoat:.5,envMapIntensity:1});
 twin(rim,{roughness:.3,metalness:.6,clearcoat:.6,envMapIntensity:.9});
 // Maps a car material (either flavour) to the one the current level uses.
 function carMaterial(m){const base=bases.get(m)||m;return level&&twins.get(base)||base}
 function dressCar(){car.traverse(o=>{if(o.isMesh&&(twins.has(o.material)||bases.has(o.material)))o.material=carMaterial(o.material)})}

 const pmrem=new T.PMREMGenerator(renderer),skyScene=new T.Scene();
 const skyCopy=new T.Mesh(new T.SphereGeometry(50,48,24),sky.material.clone());
 skyScene.add(skyCopy);
 let env=null,envKey=-1;
 // Rebuild only when the sky has visibly changed: eight dusk steps per route.
 function updateEnv(){
  const key=Math.round(night.value*8);
  if(!level||key===envKey)return;
  envKey=key;
  const u=skyCopy.material.uniforms;
  u.dusk.value=key/8;u.seconds.value=0;u.grade.value=look.sky;
  const next=pmrem.fromScene(skyScene,0,.1,100);
  for(const m of twins.values())m.envMap=next.texture;
  if(env)env.dispose();
  // The rebuild is a one-off hitch; the frame loop must not read it as slowness.
  env=next;stats.envBuilds++;changed=true
 }

 // Bloom: bright pass from the finished frame into half (HOOG) or quarter
 // (MIDDEL) resolution, separable blur, then a graded composite that replaces
 // the frame.
 const bloom=(()=>{
  const layer=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;layer.add(quad);
  const vertexShader=`varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`;
  const pass=(uniforms,fragmentShader,extra)=>new T.ShaderMaterial(Object.assign({uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false},extra));
  const bright=pass({frame:{value:null},texel:{value:new T.Vector2()},threshold:{value:tune.threshold},knee:{value:tune.knee},saturated:{value:tune.saturated}},`
   uniform sampler2D frame;uniform vec2 texel;uniform float threshold,knee,saturated;varying vec2 coord;
   vec3 pick(vec2 o){
    vec3 c=texture2D(frame,coord+o*texel).rgb;
    // Saturated lights count by their strongest channel, pale skies by luma.
    float peak=max(c.r,max(c.g,c.b)),luma=dot(c,vec3(.2126,.7152,.0722));
    float v=mix(luma,peak,saturated*clamp((peak-luma)*3.,0.,1.));
    float soft=clamp(v-threshold+knee,0.,2.*knee);soft=soft*soft/(4.*knee+1e-4);
    return min(c*max(soft,v-threshold)/max(v,1e-4),vec3(.32));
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
  // Composite, replacing the frame: frame plus bloom, a gentle lift/gamma/gain
  // grade that cools toward night, a static vignette and (HOOG) a light grain.
  const add=pass({frame:{value:null},near:{value:null},far:{value:null},strength:{value:new T.Vector2()},
   lift:{value:new T.Vector3()},gamma:{value:new T.Vector3()},gain:{value:new T.Vector3()},
   vignette:{value:0},aspect:{value:1},grain:{value:0},seed:{value:0}},`
   uniform sampler2D frame,near,far;uniform vec2 strength;uniform vec3 lift,gamma,gain;
   uniform float vignette,aspect,grain,seed;varying vec2 coord;
   void main(){
    vec3 c=texture2D(frame,coord).rgb+texture2D(near,coord).rgb*strength.x+texture2D(far,coord).rgb*strength.y;
    c=pow(clamp(c*gain+lift*(1.-c),0.,1.),1./gamma);
    vec2 v=(coord-.5)*vec2(aspect,1.);
    c*=1.-vignette*smoothstep(.4,1.1,length(v)/length(vec2(aspect*.5,.5)));
    // A structureless hash on the sky clock, strongest in the darks.
    vec3 h=fract(vec3(gl_FragCoord.xyx+seed*vec3(17.31,41.17,17.31))*.1031);h+=dot(h,h.yzx+33.33);
    c+=grain*(fract((h.x+h.y)*h.z)-.5)*(1.-.6*c);
    gl_FragColor=vec4(c,1.);
   }`);
  const zero=new T.Vector2(),target=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:T.UnsignedByteType});
  // Ping-pong pairs at half and quarter of the drawing buffer.
  const half=[target(),target()],quarter=[target(),target()];
  let frame=null,size='';
  function fit(w,h){
   const key=w+'x'+h;if(key===size)return;size=key;
   if(frame)frame.dispose();
   frame=new T.FramebufferTexture(w,h);frame.minFilter=frame.magFilter=T.LinearFilter;
   for(const t of half)t.setSize(max(1,w>>1),max(1,h>>1));
   for(const t of quarter)t.setSize(max(1,w>>2),max(1,h>>2));
   stats.bloomTargets++
  }
  function draw(material,to){quad.material=material;renderer.setRenderTarget(to);renderer.render(layer,lens)}
  function spread(from,via,px){
   const w=from.width,h=from.height;
   blur.uniforms.src.value=from.texture;blur.uniforms.dir.value.set(px/w,0);draw(blur,via);
   blur.uniforms.src.value=via.texture;blur.uniforms.dir.value.set(0,px/h);draw(blur,from)
  }
  const composite=function(){
   if(!level)return;
   stats.bloomFrames++;
   const w=renderer.domElement.width,h=renderer.domElement.height,clear=renderer.autoClear;
   fit(w,h);renderer.copyFramebufferToTexture(zero,frame);
   renderer.autoClear=false;
   const full=level>1,first=full?half:quarter;
   bright.uniforms.frame.value=frame;bright.uniforms.texel.value.set(full?.75/w:1.5/w,full?.75/h:1.5/h);
   draw(bright,first[0]);
   spread(first[0],first[1],1);
   if(full){
    // A wider, softer second glow from the quarter-resolution copy.
    blur.uniforms.src.value=half[0].texture;blur.uniforms.dir.value.set(0,0);draw(blur,quarter[0]);
    spread(quarter[0],quarter[1],1.6);
   }
   const u=add.uniforms,n=night.value;
   u.frame.value=frame;u.near.value=first[0].texture;u.far.value=quarter[0].texture;
   u.lift.value.lerpVectors(tune.lift[0],tune.lift[1],n);u.gamma.value.lerpVectors(tune.gamma[0],tune.gamma[1],n);
   u.gain.value.lerpVectors(tune.gain[0],tune.gain[1],n);u.vignette.value=tune.vignette;u.aspect.value=w/h;
   // Grain moves, so it follows the motion slider and is off with reduced motion.
   u.grain.value=full&&!reduceMotion?tune.grain*motionLevel:0;u.seed.value=floor(skyTime.value*24)%61;
   bright.uniforms.threshold.value=tune.threshold;bright.uniforms.knee.value=tune.knee;bright.uniforms.saturated.value=tune.saturated;
   u.strength.value.set(full?tune.near:tune.near+tune.far,full?tune.far:0);
   draw(add,null);
   renderer.autoClear=clear
  };
  composite.uniforms=add.uniforms;
  return composite
 })();

 // Car shadow. MIDDEL and HOOG swap the two fake planes for an analytic contact
 // shadow (a soft footprint and four tyre contacts); on MIDDEL it also leans
 // away from the sun. HOOG adds a 1024² sun shadow map that only the car casts
 // and only a catcher plane under the car receives, with a tight camera that
 // follows the car. The sun's direction never changes, so lighting is the same.
 const shade=(()=>{
  const dir=sun.position.clone().normalize(),home=sun.position.clone(),span=3.9;
  const cam=sun.shadow.camera;cam.left=cam.bottom=-span;cam.right=cam.top=span;cam.near=2;cam.far=26;cam.updateProjectionMatrix();
  sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0004;sun.shadow.radius=3;
  renderer.shadowMap.type=T.PCFShadowMap;
  car.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true});
  const catcher=new T.Mesh(new T.PlaneGeometry(2*span+2,2*span+2),new T.ShadowMaterial({color:0x12061c,opacity:.5,depthWrite:false}));
  catcher.rotation.x=-PI/2;catcher.position.y=.035;catcher.receiveShadow=true;catcher.visible=false;
  const uniforms={lean:{value:new T.Vector2()},core:{value:0},drop:{value:0}};
  const contact=new T.Mesh(new T.PlaneGeometry(7,9),new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,fog:false,
   vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform vec2 lean;uniform float core,drop;varying vec2 p;
    float box(vec2 q,vec2 b,float r){vec2 d=abs(q)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
    void main(){
     // Footprint under the body, then the body swept away from the sun with a
     // penumbra that widens and thins with height.
     float a=core*.92*(1.-smoothstep(-.4,.75,box(p,vec2(1.,2.3),.45)));
     for(int i=1;i<5;i++){float t=float(i)*.25,b=.1+.3*t;
      a=max(a,drop*(1.-.45*t)*(1.-smoothstep(-b,b,box(p-lean*t,vec2(.92,2.1),.5))));}
     for(int i=0;i<4;i++){vec2 w=vec2(i<2?-.95:.95,mod(float(i),2.)<.5?1.4:-1.37),q=(p-w)/vec2(.3,.5);
      a=max(a,core*.95*exp(-dot(q,q)*1.6));}
     gl_FragColor=vec4(.045,.018,.075,a);
    }`}));
  contact.rotation.x=-PI/2;contact.position.y=.05;contact.visible=false;
  car.add(catcher,contact);
  const q=new T.Quaternion(),v=new T.Vector3();
  let mapped=false;
  function use(on,map){
   shadow.visible=low.visible=!on;contact.visible=on;catcher.visible=mapped=map;
   renderer.shadowMap.enabled=sun.castShadow=renderer.shadowMap.autoUpdate=map;
   if(!map){sun.position.copy(home);sun.target.position.set(0,0,0);sun.target.updateMatrixWorld()}
  }
  function frame(inside,n){
   if(!contact.visible)return;
   const direct=(1-inside)*(1-.72*n);
   contact.rotation.z=shadow.rotation.z;
   uniforms.core.value=1-.25*inside;
   if(mapped){
    // Where the shadow has faded out (tunnels) the depth pass stops too;
    // castShadow stays on, so this never recompiles a shader.
    renderer.shadowMap.autoUpdate=catcher.visible=direct>.01;
    uniforms.drop.value=0;catcher.material.opacity=.6*direct;
    sun.target.position.copy(car.position);sun.position.copy(car.position).addScaledVector(dir,14);sun.target.updateMatrixWorld();
    return
   }
   // The ground offset of a point 1.3 m up, in the contact plane's own axes.
   uniforms.drop.value=.8*direct;
   contact.updateWorldMatrix(true,false);contact.getWorldQuaternion(q).invert();
   v.set(-dir.x/dir.y*1.3,0,-dir.z/dir.y*1.3).applyQuaternion(q);uniforms.lean.value.set(v.x,v.y)
  }
  return {use,frame,catcher,contact}
 })();

 function apply(){
  look=looks[level?1:0];changed=true;
  renderer.toneMapping=level?T.ACESFilmicToneMapping:T.NoToneMapping;
  renderer.toneMappingExposure=look.exposure;
  grade.value=look.sky;
  sun.color.set(look.sun[0]);ambient.color.set(look.hemi[0]);ambient.groundColor.set(look.hemi[1]);
  scene.fog.density=look.fog[2];
  dressCar();envKey=-1;
  if(!level&&env){for(const m of twins.values())m.envMap=null;env.dispose();env=null}
  shade.use(level>0,level>1);
  // Hooks for game.js: roadside detail and night lights follow the level. They
  // must be defined in game.js (or earlier) to see this first apply() at load.
  if(typeof worldDetail==='function')worldDetail(level);
  if(typeof nightLevel==='function')nightLevel(level);
  if(onLevel)onLevel()
 }
 const fogDay=new T.Color(),fogNight=new T.Color();
 // Per-frame light values, blended toward night along the route.
 function lighting(s,inside){
  const n=night.value,[,,road,tunnelRoad,nightRoad]=look.road;
  roadLight.intensity=(1-n*nightRoad)*(road+inside*tunnelRoad);
  roadLight.color.set(town(s)?look.road[1]:look.road[0]);
  sun.intensity=look.sun[1]-inside*look.sun[2]-n*look.sun[3];
  ambient.intensity=look.hemi[2]-look.hemi[3]*inside-look.hemi[4]*n;
  scene.fog.color.copy(fogDay.set(look.fog[0])).lerp(fogNight.set(look.fog[1]),n);
  for(const m of [teal,light,dark,glass])m.reflectivity=(m===glass?.46:.16)*(1-.83*inside);
  if(level){
   updateEnv();
   for(const [base,m] of twins)m.envMapIntensity=(base===glass?1.5:1)*(1-.85*inside)*(1-.35*n);
   shade.frame(inside,n)
  }
  if(typeof nightFrame==='function')nightFrame(s,inside,n)
 }
 function save(){try{localStorage.setItem('sora-quality',String(chosen))}catch{}}
 // The settings choice. Adaptive resolution may sit one level below it.
 function choose(q){chosen=level=clamp(Math.round(q),0,2);save();apply()}
 function lower(){if(!level||level<chosen)return false;level--;apply();return true}
 function restore(){if(level!==chosen){level=chosen;apply()}}
 // False once after a level change or env rebuild, for the frame that paid for it.
 function settled(){const c=changed;changed=false;return !c}
 apply();
 return {set onLevel(f){onLevel=f},looks,tune,choose,lower,restore,lighting,bloom,carMaterial,settled,stats,names,shade,
  get level(){return level},get look(){return look},get chosen(){return chosen},get envMap(){return env&&env.texture}}
})();
