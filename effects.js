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
let popEnd=0,popNext=0,popLight=0,gasWas=false;
function resetSparks(){
 particle=emitTimer=0;particleData.startTime.array.fill(-3);particleData.startTime.needsUpdate=true;
 popEnd=popLight=0;gasWas=false
}
resetSparks();
function shower(d,dt){
 const turbo=max(d.boost,d.pad)>0;
 const yaw=pose.yaw;
 if(d.air||!turbo&&(!d.drifting||abs(yaw)<.2||d.speed<15))return;
 emitTimer+=dt;
 if(emitTimer<.012)return;
 emitTimer=0;
 const a=heading(d.s)+yaw;
 const count=reduceMotion?1:turbo?4:d.ready?9:6;
 for(let sign of [-1,1]){
  const rear=turbo?2.24:1.45,track=turbo?.68:1;
  const p=at(d.s-rear*cos(yaw)-sign*track*sin(yaw),
    d.offset+sign*track*cos(yaw)-rear*sin(yaw),(turbo?.27:.14)+d.y);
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
const jets=[-1,1].map((side,i)=>{
 const glow=grounded(flare(body,V(side*.695,.242,2.38),1.55,0x44dbff,.95),i);
 const jet=mesh(new T.ConeGeometry(.104,1,9),basic(0x82faff),body,side*.69,.23,2.2);
 jet.rotation.x=PI/2;
 return {jet,glow}
});
// Exhaust pops: lifting off the throttle at speed fires a few cracks with
// orange flashes at the pipes for about half a second. Sound and light only.
const pops=[-1,1].map((side,i)=>grounded(flare(body,V(side*.69,.23,2.38),1.1,0xff9442,0),i));
function exhaust(d,dt,gas){
 if(gasWas&&!gas&&d.speed>22){popEnd=d.time+.55;popNext=d.time+.04}
 gasWas=gas;popLight=max(0,popLight-dt*16);
 if(d.time>=popNext&&d.time<popEnd){popNext=d.time+.05+.14*Math.random();popLight=1;crack()}
}
function crack(){
 if(!audio||muted||mode!=='drive')return;
 const t=audio.currentTime,src=audio.createBufferSource(),low=audio.createBiquadFilter(),gain=audio.createGain();
 src.buffer=fxNoise;low.type='lowpass';low.frequency.value=500+600*Math.random();
 gain.gain.setValueAtTime(.3+.25*Math.random(),t);gain.gain.exponentialRampToValueAtTime(.001,t+.07);
 src.connect(low).connect(gain).connect(fxBus);src.start(t,1.5*Math.random());src.stop(t+.08)
}
function boostVisual(d){
 const power=mode==='drive'?clamp(max(d.boost,d.pad)/.35):0,pop=mode==='drive'?popLight:0;
 for(const i of [0,1]){
  const x=1.38*i-.69,z=2.38,yaw=pose.yaw;
  roadY[i].value=at(d.s-z*cos(yaw)-x*sin(yaw),d.offset+x*cos(yaw)-z*sin(yaw),.027).y
 }
 for(const p of pops){p.visible=pop>0;p.material.opacity=pop}
 for(const {jet,glow} of jets){
  glow.visible=jet.visible=power>0;
  jet.scale.y=power*(.81+.12*sin(d.time*39));
  jet.position.z=2.2+.5*jet.scale.y;
  glow.material.opacity=power*.95
 }
 return power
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
 chirp(76,412,t,.63,.1);
 const rush=audio.createBufferSource(),bp=audio.createBiquadFilter(),gain=audio.createGain();
 rush.buffer=fxNoise;bp.type='bandpass';bp.Q.value=.85;
 bp.frequency.setValueAtTime(280,t);bp.frequency.exponentialRampToValueAtTime(2400,t+.21);
 bp.frequency.exponentialRampToValueAtTime(310,t+1.15);
 gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.49,t+.07);
 gain.gain.exponentialRampToValueAtTime(.0001,t+1.2);
 rush.connect(bp).connect(gain).connect(fxBus);rush.start(t);rush.stop(t+1.21)
}

