// Wheel sparks and boost streaks share one dynamic mesh. Each spark has
// a start time, world-space velocity and gravity, independent of frame rate.
const sparkCount=168,particleGeo=new T.BufferGeometry();
const particleData={};
for(const [name,n] of Object.entries({position:3,velocity0:3,startTime:1,tintMode:1,corner:2})){
 const attr=new T.BufferAttribute(new Float32Array(sparkCount*6*n),n);
 particleData[name]=attr;particleGeo.setAttribute(name,attr.setUsage(T.DynamicDrawUsage))
}
for(let j=0;j<sparkCount;j++){
 const corners=[[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]];
 corners.forEach(([w,t],v)=>particleData.corner.setXY(j*6+v,w,t))
}
const sparks=new T.Mesh(particleGeo,new T.ShaderMaterial({
 uniforms:{seconds:skyTime},blending:T.AdditiveBlending,side:T.DoubleSide,
 depthWrite:false,transparent:true,forceSinglePass:true,
 vertexShader:`
 uniform float seconds;
 attribute vec3 velocity0;
 attribute float startTime,tintMode;
 attribute vec2 corner;
 varying float fade,side,kind;
 void main(){
   float a=seconds-startTime;
   float t=max(0.,a-corner.y*.024);
   vec3 p=position+t*velocity0;
   p.y-=8.*t*t;
   vec4 q=modelViewMatrix*vec4(p,1.);
   vec3 v=mat3(modelViewMatrix)*velocity0;
   vec2 axis=v.xy*q.z-q.xy*v.z;
   vec2 perp=normalize(vec2(-axis.y,axis.x)+vec2(.0001));
   q.xy+=perp*corner.x*(.021-.012*corner.y);
   side=corner.x;kind=tintMode;
   fade=(1.-smoothstep(.035,.19,a))*(1.-.7*corner.y);
   gl_Position=projectionMatrix*q;
 }`,
 fragmentShader:`
 varying float fade,side,kind;
 void main(){
   float core=1.-abs(side);
   vec3 c=kind>1.5?vec3(.11,.76,1.):kind>.5?vec3(.07,1.,.75):vec3(1.,.43,.055);
   gl_FragColor=vec4(pow(c+core*core*vec3(.63,.44,.28),vec3(2.2))*2.5,fade*core);
   #include <colorspace_fragment>
 }`
}));
sparks.frustumCulled=false;sparks.renderOrder=3;scene.add(sparks);
let particle=0,emitTimer=0;
let popEnd=0,popNext=0,popLight=0,gasWas=false,pushWas=false;
function resetSparks(){
 particle=emitTimer=0;particleData.startTime.array.fill(-3);particleData.startTime.needsUpdate=true;
 popEnd=popLight=0;gasWas=pushWas=false
}
resetSparks();
function shower(d,dt){
 const turbo=max(d.boost,d.pad)>0;
 const yaw=pose.yaw,{pipes,axles,track:wide}=model.shape.fit;
 if(d.air||!turbo&&(!d.drifting||abs(yaw)<.2||d.speed<15))return;
 emitTimer+=dt;
 if(emitTimer<.012)return;
 emitTimer=0;
 const a=heading(d.s)+yaw;
 const count=turbo?4:d.ready?9:6;
 for(let sign of [-1,1]){
  const rear=turbo?pipes[2]+.06:axles[1]+.08,track=turbo?pipes[0]-.01:wide+.1;
  const p=at(d.s-rear*cos(yaw)-sign*track*sin(yaw),
    d.offset+sign*track*cos(yaw)-rear*sin(yaw),(turbo?pipes[1]+.04:.14)+d.y);
  for(let n=0;n<count;n++){
   const j=particle++%sparkCount;
   const lateral=sign*(turbo?rnd()*1.7:.6+rnd()*7);
   const forward=turbo?6+rnd()*14:7+rnd()*22;
   const vx=cos(a)*lateral+sin(a)*forward,vz=sin(a)*lateral-cos(a)*forward;
   const vy=turbo?rnd()*1.6:.4+rnd()*5.4;
   for(let v=j*6;v<j*6+6;v++){
    particleData.position.setXYZ(v,p.x,p.y,p.z);
    particleData.velocity0.setXYZ(v,vx,vy,vz);
    particleData.startTime.setX(v,d.time-rndSeed(j));
    particleData.tintMode.setX(v,turbo?2:d.ready?1:0)
   }
  }
 }
 for(const attr of Object.values(particleData))attr.needsUpdate=true
}
function rndSeed(i){return (i*37%61)*.00025}
// The glows at the exhausts reach below the road: they fade toward it rather
// than end in a hard line where the road hides them, on each side its own.
const roadY=[{value:0},{value:0}];
function grounded(glow,i){
 glow.material.onBeforeCompile=s=>{
  s.uniforms.roadY=roadY[i];
  s.vertexShader='uniform float roadY;varying float lift;\n'+s.vertexShader.replace('mvPosition.xy += rotatedPosition;',
   'mvPosition.xy += rotatedPosition;lift=modelMatrix[3].y+rotatedPosition.x*viewMatrix[1][0]+rotatedPosition.y*viewMatrix[1][1]-roadY;');
  s.fragmentShader='varying float lift;\n'+s.fragmentShader.replace('#include <alphatest_fragment>','diffuseColor.a*=smoothstep(0.,.3,lift);\n#include <alphatest_fragment>')
 };
 return glow
}
// The boost's flames: a white-hot core in a blue plume with shock diamonds, long
// at the first kick. Each is a strip along the pipe that turns to the eye.
// LOW has no light brighter than white, so they burn lower there.
const blaze={power:{value:0},burst:{value:0},seconds:skyTime,heat:{get value(){return graphics.level?1:.5}}};
const flame=new T.ShaderMaterial({...added,side:T.DoubleSide,uniforms:blaze,
 vertexShader:`uniform float power,burst,seconds;varying vec2 p;
 void main(){
  mat4 pipe=modelViewMatrix;
  #ifdef USE_INSTANCING
  pipe=pipe*instanceMatrix;
  #endif
  float flicker=1.+.07*sin(seconds*71.+modelMatrix[3].x)+.05*sin(seconds*113.);
  vec4 a=pipe*vec4(0.,0.,0.,1.),b=pipe*vec4(0.,0.,power*flicker*(1.7+1.5*burst),1.),v=mix(a,b,position.y);
  v.xyz+=normalize(cross(b.xyz-a.xyz,v.xyz)+vec3(1e-5))*position.x*(.17+.09*burst);
  p=position.xy;gl_Position=projectionMatrix*v;
 }`,
 fragmentShader:`uniform float power,burst,seconds,heat;varying vec2 p;
 void main(){
  float t=p.y,r=mix(.5,1.,smoothstep(0.,.2,t))*sqrt(1.-t)*(1.+.08*sin(t*21.-seconds*90.)),d=abs(p.x)/max(r,.001);
  float plume=exp(-2.6*d*d)*(1.-smoothstep(.7,1.,d))*(1.-t*t),core=exp(-13.*d*d)*(1.-smoothstep(.1,.85,t)),diamond=exp(-7.*d*d)*pow(.5+.5*cos(t*29.),6.)*(1.-t);
  vec3 c=vec3(.03,.42,1.6)*plume+vec3(2.2,2.8,3.)*core+vec3(.7,1.7,2.)*diamond;
  gl_FragColor=vec4(c*heat*(1.+.6*burst),min(1.,power*1.5));
  #include <colorspace_fragment>
 }`});
const flameGeo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3)).setIndex([0,1,2,0,2,3]);
const jets=[-1,1].map((side,i)=>{
 const glow=grounded(flare(body,V(),1.5,0x2fa4ff,.7),i),hot=flare(body,V(),.42,0xc4f2ff);
 const jet=mesh(flameGeo,flame,body);jet.renderOrder=3;jet.frustumCulled=false;
 return {jet,glow,hot,side}
});
// Their light on the road; the rest of the world gets it from graphics.js.
const boostPool=mesh(new T.PlaneGeometry(5.4,8),new T.MeshBasicMaterial({map:spriteTex,color:0x1f9dff,...added}),car);
// The wind of speed, most of it in a boost: pale streaks along the road that rush past round the car,
// never across the road ahead. They stand still in the world but for a wind of
// their own, so they pass as fast as the car drives.
const gustCount=110,gusts=new T.InstancedBufferGeometry();
gusts.setIndex([0,1,2,0,2,3]);
gusts.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));
gusts.setAttribute('lot',new T.InstancedBufferAttribute(Float32Array.from({length:4*gustCount},(_,i)=>(i*[.61803399,.75487766,.56984029,.38196601][i%4]+.13*i)%1),4));
gusts.instanceCount=gustCount;
const gust=new T.Mesh(gusts,new T.ShaderMaterial({...added,side:T.DoubleSide,
 uniforms:{amount:{value:0},gone:{value:0},eye:{value:V()},way:{value:V()},pixel:{value:1}},
 vertexShader:`attribute vec4 lot;uniform float amount,gone,pixel;uniform vec3 eye,way;varying vec2 at;varying float a;
 void main(){
  vec3 right=normalize(cross(way,vec3(0.,1.,0.))),up=cross(right,way);
  float turn=lot.x*6.2832,r=3.4+8.*lot.y*lot.y,x=cos(turn)*r*1.3,y=sin(turn)*r*.8;
  y=y<-1.9?-3.8-y:y;
  float z=mod(lot.z*78.-gone*(.9+.3*lot.w),78.)-9.,l=(3.5+7.*lot.w)*(.4+.6*amount);
  vec4 p=viewMatrix*vec4(eye+right*x+up*y+way*z,1.),q=viewMatrix*vec4(eye+right*x+up*y+way*(z+l),1.);
  // As wide as a pixel at least; gone before it reaches the lens.
  float near=smoothstep(2.,7.,-p.z);if(near==0.){gl_Position=vec4(0.,0.,2.,1.);return;}
  vec2 along=q.xy/-q.z-p.xy/-p.z;vec4 v=mix(p,q,position.y);
  v.xy+=normalize(vec2(-along.y,along.x)+vec2(1e-5))*position.x*max(.014+.016*lot.w,-v.z*pixel*.8);
  at=position.xy;a=amount*(.35+.65*lot.w)*near*(1.-smoothstep(38.,69.,z));
  gl_Position=projectionMatrix*v;
 }`,
 fragmentShader:`varying vec2 at;varying float a;
 void main(){
  float s=(1.-at.x*at.x)*smoothstep(0.,.25,at.y)*(1.-at.y);
  gl_FragColor=vec4(vec3(.75,1.15,1.35),a*s);
  #include <colorspace_fragment>
 }`}));
gust.frustumCulled=false;gust.renderOrder=3;scene.add(gust);
// Exhaust pops: lifting off the throttle at speed, or the end of a boost, fires a
// few cracks with orange flashes at the pipes. Sound and light only.
const pops=[-1,1].map((side,i)=>grounded(flare(body,V(),1.1,0xff9442,0),i));
// All of it leaves the pipes of the car.
onCar(()=>{
 const [x,y,z]=model.shape.fit.pipes;
 for(const {jet,glow,hot,side} of jets){jet.position.set(side*x,y,z+.08);glow.position.set(side*(x+.005),y+.012,z+.2);hot.position.set(side*x,y+.01,z+.18)}
 pops.forEach((p,i)=>p.position.set((2*i-1)*x,y,z+.2))
});
function exhaust(d,dt,gas){
 const push=max(d.boost,d.pad)>0;
 if((gasWas&&!gas||pushWas&&!push)&&d.speed>22){popEnd=d.time+(gas?.3:.55);popNext=d.time+.04}
 gasWas=gas;pushWas=push;popLight=max(0,popLight-dt*16);
 if(d.time>=popNext&&d.time<popEnd){popNext=d.time+.05+.14*Math.random();popLight=1;crack()}
}
function crack(){
 if(!audio||muted||mode!=='drive')return;
 const t=audio.currentTime,src=audio.createBufferSource(),low=audio.createBiquadFilter(),gain=audio.createGain();
 src.buffer=fxNoise;low.type='lowpass';low.frequency.value=500+600*Math.random();
 gain.gain.setValueAtTime(.3+.25*Math.random(),t);gain.gain.exponentialRampToValueAtTime(.001,t+.07);
 src.connect(low).connect(gain).connect(fxBus);src.start(t,1.5*Math.random());src.stop(t+.08)
}
// Everything a boost shows, by how much of it is left; pull is its slower push.
function boostVisual(d,pull,tilt,lift){
 const driving=mode==='drive',power=driving?clamp(max(d.boost,d.pad)/.35):0,pop=driving?popLight:0,yaw=pose.yaw,[wide,,end]=model.shape.fit.pipes;
 for(const i of [0,1]){
  const x=(2*i-1)*wide,z=end+.2;
  roadY[i].value=at(d.s-z*cos(yaw)-x*sin(yaw),d.offset+x*cos(yaw)-z*sin(yaw),.027).y
 }
 for(const p of pops){p.visible=pop>0;p.material.opacity=pop}
 blaze.power.value=power;blaze.burst.value=driving?kick:0;
 for(const {jet,glow,hot} of jets){
  jet.visible=glow.visible=hot.visible=power>0;
  glow.material.opacity=power*(.5+.4*kick);glow.scale.setScalar(1.5+.9*kick);hot.material.opacity=power
 }
 boostPool.visible=power>0;boostPool.material.opacity=power*(.55+.45*kick)/(1+.5*lift);
 boostPool.position.set(-3.4*sin(yaw),.075-lift,3.4*cos(yaw));boostPool.rotation.set(tilt,0,-yaw);
 const u=gust.material.uniforms;
 // At speed there is always some of it.
 const wind=max(pull,.28*rushing(d));gust.visible=driving&&wind>.02;u.amount.value=wind;u.gone.value=1.7*d.s;u.pixel.value=1.2/renderer.domElement.height;
 u.way.value.copy(at(d.s+30)).sub(at(d.s+4)).normalize();u.eye.value.copy(at(d.s,.5*d.offset,1.9+d.y));
}
// Independent effects bus lets mute and pause cut off pending sounds.
let fxBus,skidBus,squeal,fxNoise;
// The skid is a recorded tyre squeal, looped; volume() sets its level and pitch.
function initFX(a,noise){
 fxBus=a.createGain();fxBus.gain.value=0;fxBus.connect(a.destination);
 fxNoise=noise;
 skidBus=a.createGain();skidBus.gain.value=0;skidBus.connect(fxBus);
 recording(a,recordings.skid,b=>{squeal=a.createBufferSource();squeal.buffer=b;squeal.loop=true;squeal.connect(skidBus);squeal.start()})
}
// Jumps: an airy rush on take-off and a heavy thump (strength 0..1) on landing.
function liftoff(){
 if(!audio||muted||mode!=='drive')return;
 const t=audio.currentTime,src=audio.createBufferSource(),band=audio.createBiquadFilter(),gain=audio.createGain();
 src.buffer=fxNoise;band.type='bandpass';band.Q.value=.7;
 band.frequency.setValueAtTime(350,t);band.frequency.exponentialRampToValueAtTime(1700,t+.3);band.frequency.exponentialRampToValueAtTime(420,t+1.3);
 gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.32,t+.1);gain.gain.exponentialRampToValueAtTime(.001,t+1.4);
 src.connect(band).connect(gain).connect(fxBus);src.start(t,.5*Math.random());src.stop(t+1.42)
}
// What stands beside the road rushes by at speed: a short breath of air from the side of
// every lamp post, and from both sides every 16 m between tunnel walls.
let passed=0;
function passBy(d,active){
 const inside=tunnel(d.s),beat=floor(d.s/(inside?16:32)),fresh=beat!==passed;passed=beat;
 if(!active||!fresh||!fxNoise||d.air)return;
 const loud=rushing(d),sides=[-1,1].filter(side=>inside||world.lamp(32*beat,side));if(loud<.15||!sides.length)return;
 const t=audio.currentTime,src=audio.createBufferSource(),band=audio.createBiquadFilter(),gain=audio.createGain(),pan=audio.createStereoPanner();
 src.buffer=fxNoise;band.type='bandpass';band.Q.value=.9;
 band.frequency.setValueAtTime(1500,t);band.frequency.exponentialRampToValueAtTime(380,t+.16);
 gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime((inside?.1:.075)*loud,t+.035);gain.gain.exponentialRampToValueAtTime(.0001,t+.18);
 pan.pan.value=sides.length>1?0:.75*sides[0];
 src.connect(band).connect(gain).connect(pan).connect(fxBus);src.start(t,1.5*Math.random());src.stop(t+.2)
}
function thump(k){
 if(!audio||muted||mode!=='drive')return;
 const t=audio.currentTime,tone=audio.createOscillator(),body=audio.createGain(),src=audio.createBufferSource(),low=audio.createBiquadFilter(),crunch=audio.createGain();
 tone.frequency.setValueAtTime(110,t);tone.frequency.exponentialRampToValueAtTime(36,t+.32);
 body.gain.setValueAtTime(0,t);body.gain.linearRampToValueAtTime(.55*k,t+.008);body.gain.exponentialRampToValueAtTime(.001,t+.5);
 tone.connect(body).connect(fxBus);tone.start(t);tone.stop(t+.52);
 src.buffer=fxNoise;low.type='lowpass';low.frequency.value=700+500*k;
 crunch.gain.setValueAtTime(.45*k,t);crunch.gain.exponentialRampToValueAtTime(.001,t+.22);
 src.connect(low).connect(crunch).connect(fxBus);src.start(t,Math.random());src.stop(t+.24)
}
function effectSound(boost){
 if(!audio||muted||mode!=='drive')return;
 const t=audio.currentTime;
 function chirp(f0,f1,at,duration,level){
  const tone=audio.createOscillator(),gain=audio.createGain();
  tone.type=boost?'triangle':'sine';
  tone.frequency.setValueAtTime(f0,at);tone.frequency.exponentialRampToValueAtTime(f1,at+duration);
  gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(level,at+.02);
  gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
  tone.connect(gain).connect(fxBus);tone.start(at);tone.stop(at+duration+.01)
 }
 if(!boost){chirp(660,740,t,.16,.042);chirp(988,1108,t+.066,.23,.034);return}
 thump(.6);chirp(76,412,t,.63,.07);
 const rush=audio.createBufferSource(),bp=audio.createBiquadFilter(),gain=audio.createGain();
 rush.buffer=fxNoise;bp.type='bandpass';bp.Q.value=.85;
 bp.frequency.setValueAtTime(280,t);bp.frequency.exponentialRampToValueAtTime(2400,t+.21);
 bp.frequency.exponentialRampToValueAtTime(310,t+1.15);
 gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.49,t+.07);
 gain.gain.exponentialRampToValueAtTime(.0001,t+1.2);
 rush.connect(bp).connect(gain).connect(fxBus);rush.start(t);rush.stop(t+1.21)
}

