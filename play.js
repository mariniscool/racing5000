'use strict';
let mode='ready',run=createDrive(),keys={},held={},last=0,muted=false,music=false;
let crashing=false,crashReason='',accumulator=0,hazardActive=false;
let best=soraBoard.best(),outro=0,finishSpeed=0;
function pressed(k){return !!keys[k]}
const metres=practiceEnd-practiceStart;
// Later practice sectors start rolling at a fixed 162 km/h, closer to a
// ranked split. Ranked rides and the first sector always start standing.
const rollingStart=practice&&practiceStart>0?45:0;
const clock=t=>{let n=Math.round(t*100);return [floor(n/6000),floor(n/100)%60,n%100].map(n=>String(n).padStart(2,'0')).join(':').replace(/:(\d\d)$/,'.$1')};
$('length').textContent='/ '+(metres/1000).toFixed(2)+' KM';
if(shortRide){$('switch').href='?lang';$('switch').textContent='Long ride · 11.0 km　⇄'}
// A replay is purely visual. Keep ten quantized poses per second of ranked time.
const replay=(()=>{
 const key='sora-ghost-v'+(typeof RANKED_VERSION==='undefined'?3:RANKED_VERSION)+'-'+total;
 const model=car.clone(),material=new T.MeshBasicMaterial({color:0x84f8ff,transparent:true,opacity:.2,depthWrite:false});
 model.traverse(o=>{
  // The ghost never casts the HIGH car shadow.
  if(o.isMesh&&!o.material.transparent){o.material=material;o.castShadow=false}
  else if(!o.isGroup)o.visible=false
 });
 model.visible=false;scene.add(model);
 let trace=[],saved;
 function reset(){
  model.visible=false;trace=[];saved=null;
  if(practice)return;
  try{
   const data=JSON.parse(localStorage.getItem(key));
   if(data?.time===soraBoard.best()&&Array.isArray(data.poses)&&data.poses.length<=6001&&
     data.poses.every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)&&v[0]>=0&&v[0]<=total*10&&abs(v[1])<=600&&abs(v[2])<=400))saved=data.poses
  }catch{}
  sample()
 }
 function sample(){
  if(practice)return;
  const n=Math.min(6000,floor(run.time*10+.00001));
  if(trace.length<=n){
   while(trace.length<n)trace.push(trace[trace.length-1]);
   trace.push([Math.round(run.s*10),Math.round(run.offset*100),Math.round(run.slip*100)])
  }
 }
 function save(){
  if(practice||run.time>600||trace.length<2)return;
  try{localStorage.setItem(key,JSON.stringify({time:run.time,poses:trace}))}catch{}
 }
 function draw(){
  model.visible=false;
  if(!saved||mode!=='drive'||reduceMotion||!motionLevel)return;
  const t=run.time*10,i=floor(t),a=saved[i],b=saved[i+1];
  if(!a||!b)return;
  const s=mix(a[0],b[0],t-i)/10,gap=s-run.s;
  if(gap<2||gap>250)return;
  model.position.copy(at(s,mix(a[1],b[1],t-i)/100,.027));
  model.rotation.set(Math.atan((at(s+2).y-at(s-2).y)/4),-heading(s)-mix(a[2],b[2],t-i)/100,0,'YXZ');
  material.opacity=.22*motionLevel*clamp((gap-2)/4);model.visible=true
 }
 return {reset,sample,save,draw,model,key}
})();
function burst(finish){
 const count=reduceMotion?0:Math.round((finish?48:8)*motionLevel);
 for(let i=0;i<count;i++){
  const side=finish?(i%2?1:-1):Math.sign(run.offset);
  const p=at(run.s,side*(finish?4.8:6.7),finish?2:.38),j=particle++%sparkCount;
  const a=heading(run.s),v=-side*(3+i%11)*motionLevel;
  for(let n=j*6;n<j*6+6;n++){
   particleData.position.setXYZ(n,p.x,p.y,p.z);
   particleData.velocity0.setXYZ(n,cos(a)*v,(3+i%13)*motionLevel,sin(a)*v);
   particleData.startTime.setX(n,run.time);particleData.tintMode.setX(n,0)
  }
 }
 if(count)for(const attr of Object.values(particleData))attr.needsUpdate=true
}
function celebrate(record){
 burst(true);
 if(!audio||muted)return;
 (record?[60,64,67,72,79]:[60,64,67]).forEach((key,i)=>note(key,.42,.065,audio.currentTime+i*.095,finishBus))
}
function change(m){
 const finishing=m==='finish'&&mode!=='finish';
 const record=finishing&&!practice&&best>0&&Math.round(run.time*100)<Math.round(best*100);
 const improved=finishing&&!practice&&(!best||run.time<best);
 if(finishing)celebrate(record);
 $('notice').style.color=record?'#ffda78':'';
 if(m==='finish'&&mode!=='finish'){
  saveResult(run);best=soraBoard.best();
  if(improved&&best===run.time)replay.save()
 }
 if(m==='pause'){
  run.drifting=run.ready=run.handDown=false;run.charge=run.hold=run.slide=0;
  run.feedbackTime=0;accumulator=0
 }
 // Keys still held through a pause drive on; a drift needs a fresh press.
 if(m==='drive'&&mode==='pause')for(const k in held)if(held[k]&&k!=='Space')keys[k]=true;
 mode=m;frames=budget=0;graphics.settled();
 $('notice').hidden=m==='crash'&&crashing;
 document.body.dataset.state=m;
 $('record').textContent=best?'Best ride  '+clock(best):'';
 $('record').hidden=!best||mode==='finish';
 $('menu').hidden=m==='drive'||crashing;
 $('switch').hidden=m==='drive'||m==='pause'||crashing;
 $('fastRetry').hidden=!(m==='crash'&&crashing);
 if(m==='crash'){
  const cause=crashReason==='walker'?'Crossing · brake below 90 km/h':'Oncoming car · keep right';
  $('notice').innerHTML='CRASH<small>'+cause+'<br>'+Math.round(run.s-practiceStart)+' m driven</small>'
 }else $('notice').innerHTML=m==='pause'?'PAUSED':m==='finish'?soraBoard.summary(run):'';
 $('start').textContent=(m==='crash'||m==='finish')?'RETRY　❯❯':m==='pause'?'RESUME　❯❯':'START RIDE　❯❯';
 $('pause').textContent=m==='drive'?'Ⅱ':'▶';
 $('pause').ariaLabel=m==='drive'?'Pause':'Drive';
 if(m!=='drive'){hud('shade','boxShadow','');clearInput();hud('drift','opacity',0)}
 soraBoard.state(m);volume();
}
function reset(){
 crashFX.stop();crashing=false;nitroPull=0;traffic.reset(practiceStart);resetSparks();run=createDrive();run.s=practiceStart;soraBoard.reset();
 replay.reset();gear=shiftEnd=kick=0;graphics.restore();
 accumulator=beat=nextBeat=0;hazardActive=false;outro=finishSpeed=0;prev=[];clearInput();dust=0;

 lines.geometry.setDrawRange(0,0);skid.fill(0);born.fill(-5);stamps.fill(-5);fogBuffer.attributes.stamp.needsUpdate=true;skidIndex=0;
}
function toggle(){
 if(mode==='finish'||mode==='crash')reset();
 if(mode==='drive')change('pause');
 else{change('drive');last=performance.now();if(!muted)sound()}
}
function clearInput(){keys={}}
// A low engine note, wind, tyre wash and an optional original ambient loop.
let filter,finishBus,gear=0,shiftEnd=0;
let audio,engine,hiss,osc,sub,wind,musicGain,echo,sea,nextBeat=0,beat=0,nextCall=0;
function sound(){
 if(!window.AudioContext)return;
 if(!audio){
  const a=audio=new AudioContext();
  const gain=()=>{let g=a.createGain();g.gain.value=0;g.connect(a.destination);return g};
  engine=gain();hiss=gain();musicGain=gain();
  osc=a.createOscillator();osc.type='sawtooth';
  filter=a.createBiquadFilter();filter.type='lowpass';osc.connect(filter).connect(engine);
  finishBus=gain();osc.start();
  sub=a.createOscillator();sub.type='sine';sub.connect(engine);sub.start();
  let noise=a.createBuffer(1,a.sampleRate*2,a.sampleRate),arr=noise.getChannelData(0);
  for(let i=0;i<arr.length;i++)arr[i]=Math.random()-.5;
  let n=a.createBufferSource();wind=a.createBiquadFilter();wind.type='lowpass';
  initFX(a,noise);
  n.buffer=noise;n.loop=true;n.connect(wind).connect(hiss);n.start();
  const delay=a.createDelay();delay.delayTime.value=.135;
  echo=gain();engine.connect(delay);hiss.connect(delay);delay.connect(echo);
  // The sea: the noise slowed to a low surf that swells with two slow waves,
  // brighter at the crest, from the sea side. volume() follows the shore.
  const surf=a.createBufferSource(),low=a.createBiquadFilter(),swell=a.createGain(),side=a.createStereoPanner();
  surf.buffer=noise;surf.loop=true;surf.playbackRate.value=.37;low.type='lowpass';low.frequency.value=650;
  swell.gain.value=.5;side.pan.value=.5;sea=a.createGain();sea.gain.value=0;
  for(const [hz,depth,param] of [[.11,.12,swell.gain],[.173,.08,swell.gain],[.11,300,low.frequency]]){
   const lfo=a.createOscillator(),g=a.createGain();lfo.frequency.value=hz;g.gain.value=depth;lfo.connect(g).connect(param);lfo.start()
  }
  surf.connect(low).connect(swell).connect(sea).connect(side).connect(fxBus);surf.start()
 }
 audio.resume()
}
function note(key,length,amp,t,bus){
   const a=audio;
   const tone=a.createOscillator(),gain=a.createGain();
   tone.frequency.value=440*2**((key-69)/12);
   gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(amp,t+.09);
   gain.gain.exponentialRampToValueAtTime(.0001,t+length);
   tone.connect(gain).connect(bus);tone.start(t);tone.stop(t+length+.03)
  }
function enginePitch(speed){
 const gear=speed>=46?4:speed>=35?3:speed>=24?2:speed>=13?1:0;
 return {gear,hz:85+speed*6-gear*48}
}
function score(){
 const a=audio;
 if(!music||muted||mode!=='drive')return;
 if(nextBeat<a.currentTime)nextBeat=a.currentTime+.04;
 // Related progressions, one per sector, and alternating lead phrases.
 const sections=[
  [[50,57,61,64],[45,52,59,61],[47,54,57,62],[43,50,54,59]],
  [[43,50,59,62],[45,52,61,64],[42,49,57,61],[47,54,62,66]],
  [[47,54,57,62],[43,50,54,59],[50,57,64,66],[45,52,59,64]],
  [[43,50,59,62],[50,57,61,66],[45,52,59,61],[50,57,62,66]],
  [[40,47,55,59],[45,52,57,61],[38,45,54,57],[43,50,57,62]]
 ];
 const districtIndex=sectorStarts.filter(start=>run.s>=start).length-1;
 const chords=sections[districtIndex];
 const patterns=[[2,-1,-1,1,-1,3,-1,2],[1,-1,2,-1,3,-1,0,-1],
   [3,-1,-1,2,-1,-1,1,-1],[0,-1,2,3,-1,1,-1,-1]];
 while(nextBeat<a.currentTime+.19){
  const t=nextBeat,step=beat%8,bar=floor(beat/8),chord=chords[bar%4];
  const playNote=(key,length,amp)=>note(key,length,amp,t,musicGain);
  if(step===0){chord.forEach(k=>playNote(k,4,.038));playNote(chord[0]-12,3,.06)}
  const lead=patterns[(bar+floor(bar/4)+districtIndex)%4][step];
  if(lead>=0)playNote(chord[lead]+12,1.45+.12*lead,.024);
  if(districtIndex%2&&step===4)playNote(chord[1]-12,1.2,.038);
  beat++;nextBeat+=.39
 }
}

function volume(){
 if(!audio)return;
 const t=audio.currentTime,active=mode==='drive'&&!muted,d=run;
 fxBus.gain.setTargetAtTime(active?1:0,t,.017);
 skidBus.gain.setTargetAtTime(d.drifting?clamp(abs(d.slip)*.76,0,.49):0,t,.044);
 whistle.frequency.setTargetAtTime(810+abs(d.slip)*760+70*sin(d.time*36),t,.037);
 const pitch=enginePitch(d.speed),rpm=pitch.hz+nitroPull*20;
 if(active&&pitch.gear>gear)shiftEnd=t+.07;
 gear=pitch.gear;
 filter.frequency.setTargetAtTime(420+(pressed('KeyW')||pressed('ArrowUp')?1300:0)+rpm*2,t,.04);
 osc.frequency.setTargetAtTime(rpm,t,.025);sub.frequency.setTargetAtTime(rpm*.5,t,.06);
 engine.gain.setTargetAtTime(active?(t<shiftEnd?.018:.05):0,t,.016);
 finishBus.gain.setTargetAtTime(mode==='finish'&&!muted?1:0,t,.01);
 wind.frequency.setTargetAtTime(480+d.speed*12+abs(d.slip)*1850,t,.1);
 hiss.gain.setTargetAtTime(active?nitroPull*.084+d.speed*.00073+abs(d.slip)*.24+d.impact*.14:0,t,.09);
 echo.gain.setTargetAtTime(active&&tunnel(d.s)?.38:0,t,.14);
 sea.gain.setTargetAtTime(.24*shore(d.s),t,.7);gulls(t);
 musicGain.gain.setTargetAtTime(active&&music?1:0,t,.12);score()
}

// How much sea the road runs along: the open bay, a calm harbour, none in
// tunnels, the woods or the last city.
const shore=s=>tunnel(s)||inWoods(s)||snowy(s)?0:!town(s)?1:s<finalCity?.4:0;
// Gulls call where gulls fly (so never at LOW, which shows none): one to four
// falling, raspy "kyow" notes from the sea side every few seconds, rarer by
// night, nearer calls louder and brighter.
function gulls(t){
 if(!audio||muted||mode!=='drive'||t<nextCall)return;
 const near=parts.some(p=>abs(p.userData.s+32-run.s)<96&&p.userData.detail?.some(o=>o.geometry===detailGeo.gull&&o.count));
 nextCall=t+(near?2+5*Math.random()*(1+night.value):1);
 if(!near)return;
 const far=Math.random(),f=1+.15*Math.random(),side=audio.createStereoPanner();
 side.pan.value=.3+.6*Math.random();side.connect(fxBus);
 for(let i=0,n=1+floor(4*Math.random());i<n;i++){
  const at=t+.05+.4*i,len=i?.24:.34,cry=audio.createOscillator(),rasp=audio.createOscillator(),depth=audio.createGain(),band=audio.createBiquadFilter(),gain=audio.createGain();
  cry.type='sawtooth';cry.frequency.setValueAtTime(900*f,at);cry.frequency.linearRampToValueAtTime((i?1350:1600)*f,at+.06);cry.frequency.exponentialRampToValueAtTime(650*f,at+len);
  rasp.frequency.value=63;depth.gain.value=70;rasp.connect(depth).connect(cry.frequency);
  band.type='bandpass';band.frequency.value=(1800-600*far)*f;band.Q.value=1.4;
  gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.07*(1-.6*far),at+.03);gain.gain.exponentialRampToValueAtTime(.0001,at+len);
  cry.connect(band).connect(gain).connect(side);
  for(const o of [cry,rasp]){o.start(at);o.stop(at+len+.02)}
 }
}

// Continuous world-space tyre ribbons. Each segment shares its end points
// with the following one. Expiry happens in the shader without extra draws.
const segmentCount=400,skid=new Float32Array(segmentCount*18),born=new Float32Array(segmentCount*6);
const tracks=new T.BufferGeometry();
tracks.setAttribute('position',new T.BufferAttribute(skid,3).setUsage(T.DynamicDrawUsage));
tracks.setAttribute('born',new T.BufferAttribute(born,1).setUsage(T.DynamicDrawUsage));
const lines=mesh(tracks,new T.ShaderMaterial({
 uniforms:{seconds:skyTime},transparent:true,side:T.DoubleSide,depthWrite:false,
 vertexShader:`attribute float born;uniform float seconds;varying float alpha;
 void main(){alpha=max(0.,1.-(seconds-born)*.30);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(.067,.041,.108,.7*alpha);}`
}),scene);
lines.frustumCulled=false;tracks.setDrawRange(0,0);
let prev=[],dust=0,skidIndex=0;
// One point draw for both trails. Every particle starts at a wheel contact
// point and carries the local velocity of the car for a short time.
const pcount=152,centres=new Float32Array(pcount*3),stamps=new Float32Array(pcount).fill(-5);
const velocity=new Float32Array(pcount*3);
const fogBuffer=new T.BufferGeometry();
for(let [key,data,n] of [['position',centres,3],['stamp',stamps,1],['motion',velocity,3]])
 fogBuffer.setAttribute(key,new T.BufferAttribute(data,n).setUsage(T.DynamicDrawUsage));
const heightPixels={value:1};
const plume=new T.Points(fogBuffer,new T.ShaderMaterial({
 uniforms:{seconds:skyTime,pixels:heightPixels},transparent:true,depthWrite:false,
 vertexShader:`
 attribute float stamp;attribute vec3 motion;
 uniform float seconds,pixels;
 varying float age;
 void main(){
  age=clamp((seconds-stamp)*1.58,0.,1.);
  vec3 p=position+age*motion;
  vec4 q=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*q;
  gl_PointSize=clamp(pixels*projectionMatrix[1][1]*(.67+age*1.14)/max(.2,-q.z),1.,224.);
 }`,
 fragmentShader:`
 varying float age;
 void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float haze=max(0.,1.-dot(p,p));
  gl_FragColor=vec4(.91,.82,.94,.205*haze*haze*(1.-age));
 }`
}));
let cloud=0,puffTimer=0;
plume.frustumCulled=false;plume.renderOrder=2;scene.add(plume);
// Snowfall in Snow Peak above LOW: flakes in a 60 m box that follows the
// camera, falling and swaying with the clock at the camera-motion speed,
// thinning toward the edge of the snow and out of tunnels. None with camera
// motion off. They are drawn only while there is snow to show.
const flakes=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(Array.from({length:4500},(_,i)=>dr()*(i%3===1?24:60)),3)),new T.ShaderMaterial({
 uniforms:{clock:skyTime,motion:{get value(){return motionLevel}},pixels:heightPixels,amount:{value:0}},transparent:true,depthWrite:false,
 vertexShader:`uniform float clock,motion,pixels,amount;varying float a;
 void main(){
  vec3 q=position+vec3(1.6*sin(position.y*.7+clock*.8),-2.4*clock,1.6*cos(position.x*.6+clock*.7))*motion;
  vec3 p=cameraPosition+mod(q-cameraPosition+vec3(30,8,30),vec3(60,24,60))-vec3(30,8,30);
  vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
  gl_PointSize=clamp(pixels*projectionMatrix[1][1]*.07/max(.2,-v.z),1.,10.);
  a=amount*smoothstep(1.5,4.,-v.z)*(1.-smoothstep(18.,30.,-v.z));
 }`,
 fragmentShader:`varying float a;void main(){vec2 p=gl_PointCoord*2.-1.;gl_FragColor=vec4(.92,.9,1.,a*max(0.,1.-dot(p,p)));}`
}));
flakes.frustumCulled=false;flakes.renderOrder=2;flakes.visible=false;scene.add(flakes);
function tyres(dt,d){
 dust+=dt;puffTimer+=dt;
 if(abs(d.slip)<.19||d.speed<14){prev=[];return}
 const layTrack=dust>=.016;
 if(layTrack)dust=0;
 const a=heading(d.s)+d.slip;
 for(let j=0;j<2;j++){
  let sign=j?1:-1;
  let along=-1.38*cos(d.slip)-sign*.94*sin(d.slip);
  let across=d.offset+sign*.94*cos(d.slip)-1.38*sin(d.slip);
  let pos=at(d.s+along,across,.04),delta=V(cos(a)*.17,0,sin(a)*.17);
  if(puffTimer>=.0095){
  let id=cloud++%pcount;
  stamps[id]=d.time;
  centres.set([pos.x,pos.y+.21,pos.z],id*3);
  velocity.set([.043*d.speed*sin(a)+sign*.34,.57+rnd()*.4,-.043*d.speed*cos(a)],id*3);
  for(let attr of Object.values(fogBuffer.attributes))attr.needsUpdate=true;
  }
  if(j===1&&puffTimer>=.0095)puffTimer=0;
  if(!layTrack)continue;
  let l=pos.clone().sub(delta),r=pos.clone().add(delta);
  if(prev[j]){
   const [u,v]=prev[j],id=skidIndex++%segmentCount;
   [u,v,r,u,r,l].forEach((p,i)=>p.toArray(skid,id*18+i*3));
   born.fill(d.time,id*6,id*6+6);
   born[id*6]=born[id*6+1]=born[id*6+5]=prev[j][2];
   tracks.setDrawRange(0,min(skidIndex,segmentCount)*6);
   tracks.attributes.position.needsUpdate=tracks.attributes.born.needsUpdate=true
  }
  prev[j]=[l,r,d.time];


 }
}
// A low square double beep, unlike the rising sine drift chime.
function warnDriver(){
 if(!audio||muted)return;
 const t=audio.currentTime;
 for(const delay of [0,.16]){
  const ping=audio.createOscillator(),gain=audio.createGain();
  ping.type='square';ping.frequency.value=392;
  gain.gain.setValueAtTime(0,t+delay);
  gain.gain.linearRampToValueAtTime(.026,t+delay+.01);
  gain.gain.setValueAtTime(.026,t+delay+.08);
  gain.gain.exponentialRampToValueAtTime(.0001,t+delay+.12);
  ping.connect(gain).connect(fxBus);ping.start(t+delay);ping.stop(t+delay+.13)
 }
}
// A short low thud for a failed drift, unlike any of the chimes.
function bonk(length=.2){
 if(!audio||muted)return;
 const t=audio.currentTime,tone=audio.createOscillator(),gain=audio.createGain();
 tone.type='triangle';tone.frequency.setValueAtTime(150,t);tone.frequency.exponentialRampToValueAtTime(62,t+length*.85);
 gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.11,t+.012);
 gain.gain.exponentialRampToValueAtTime(.0001,t+length);
 tone.connect(gain).connect(fxBus);tone.start(t);tone.stop(t+length+.02)
}
function step(dt){
 if(run.time===0&&!pressed('KeyW')&&!pressed('ArrowUp'))return;
 const input=Number(pressed('KeyD')||pressed('ArrowRight'))-Number(pressed('KeyA')||pressed('ArrowLeft'));
 const brake=pressed('KeyS')||pressed('ArrowDown');
 const wasReady=run.ready,boosts=run.boosts,feedback=run.feedbackTime,parked=run.time===0,gas=pressed('KeyW')||pressed('ArrowUp');
 if(parked&&rollingStart&&run.s===practiceStart&&gas&&!brake)run.speed=max(run.speed,rollingStart);
 driveStep(run,dt,input,brake,pressed('Space'),turn(run.s),practiceEnd,gas);
 // The clock starts when the car leaves its start, also for later sectors.
 if(parked&&run.s===practiceStart&&!run.speed)run.time=0;
 for(let w of wheels)w.rotation.x=(w.rotation.x-run.speed*dt/.36)%(2*PI);
 const collision=traffic.tick(run,dt);
 const active=traffic.hazard();
 if(active&&!hazardActive&&!collision)warnDriver();
 hazardActive=active;
 if(collision){
  crashReason=collision;crashFX.begin(collision,run.speed);crashing=true;
  run.boost=run.speed=nitroPull=0;
  change('crash');return;
 }
 // Fast initial pull, a short hold and a longer recovery.
 const envelope=run.boost>0?clamp(run.boost/.76):0;
 nitroPull=mix(nitroPull,envelope,1-exp(-dt*(envelope>nitroPull?5.8:8)));
 if(!wasReady&&run.ready)effectSound(false);
 kick=max(0,kick-dt*4);
 if(run.boosts>boosts){kick=1;effectSound(true)}
 if(run.impact===1){burst(false);bonk(.12)}
 else if(run.feedbackTime>feedback)bonk();
 replay.sample();
 tyres(dt,run);shower(run,dt);
 soraBoard.progress(run);
 if(run.s>=practiceEnd){finishSpeed=run.speed;change('finish')}
}
// Sample the rendered frame only during nitro. The HUD stays in the DOM.
// The centre of the road and the projected car have separate sharp zones.
const rushPass=(()=>{
 const layer=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const uniforms={samples:{value:10},frame:{value:null},amount:{value:0},focus:{value:new T.Vector2()},hero:{value:new T.Vector2()},aspect:{value:1}};
 const mat=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,
  vertexShader:`varying vec2 coord;
   void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`uniform sampler2D frame;
   uniform int samples;
   varying vec2 coord;
   uniform vec2 focus,hero;
   uniform float amount,aspect;
   void main(){
    vec2 ray=coord-focus;
    float rim=smoothstep(.15,.55,length(ray));
    float clearCar=smoothstep(.125,.22,length((coord-hero)*vec2(aspect,1.35)));
    float strength=rim*clearCar*amount;
    vec3 base=texture2D(frame,coord).rgb;
    if(strength<.005){gl_FragColor=vec4(base,1.);return;}
    vec3 trail=vec3(0.);
    for(int i=0;i<10;i++){
     if(i>=samples)break;
     float t=float(i)/float(samples-1);
     vec3 col=texture2D(frame,coord-ray*strength*t*.127).rgb;
     trail+=col*(1.+.38*smoothstep(.64,1.,max(col.r,col.b)));
    }
    vec3 rgb=mix(base,trail/float(samples),min(.88,strength*1.35));
    gl_FragColor=vec4(rgb+vec3(.006,.021,.033)*strength,1.);
   }`
 });
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),mat);plane.frustumCulled=false;layer.add(plane);
 const zero=new T.Vector2();
 return function(amount,s){
  graphics.mirror();renderer.render(scene,camera);graphics.bloom();
  if(amount<.015)return;
  const w=renderer.domElement.width,h=renderer.domElement.height;
  let frame=uniforms.frame.value;
  if(!frame||frame.image.width!==w||frame.image.height!==h){
   if(frame)frame.dispose();
   frame=new T.FramebufferTexture(w,h);
   frame.minFilter=frame.magFilter=T.LinearFilter;
   uniforms.frame.value=frame
  }
  renderer.copyFramebufferToTexture(zero,frame);
  function project(vec,out){
   vec.project(camera);out.set(.5+.5*vec.x,.5+.5*vec.y)
  }
  project(at(s+34,0,.4),uniforms.focus.value);
  project(car.position.clone().add(V(0,.72,0)),uniforms.hero.value);
  uniforms.samples.value=renderer.getPixelRatio()<maxRatio*.84?5:10;
  uniforms.aspect.value=camera.aspect;
  uniforms.amount.value=amount;
  renderer.render(layer,lens)
 }
})();
let nitroPull=0,kick=0;

// HUD values are only written to the DOM when they change.
const hudShown={};
function hud(id,prop,value){
 const shown=hudShown[id]??=({});
 if(shown[prop]===value)return;
 shown[prop]=value;const e=$(id);
 if(prop==='text')e.textContent=value;else if(prop==='hidden')e.hidden=value;
 else if(prop==='dash')e.setAttribute('stroke-dasharray',value);else e.style[prop]=value
}
// Dusk follows route progress, so the short ride also reaches night.
// Night falls over the same stretch on both rides: the long ride's last 3.2 km
// (the Neon Freeway and Snow Peak) run in full night, and an aurora rises
// over the first 900 m of the causeway.
const nightSpan=shortRide?total/7800:1,dusk=3000*nightSpan;
function draw(){
 const {speed,offset,slip,steer,time,bank,follow,surge,impact,accel}=run;
 const endEase=.5-.5*cos(PI*outro);
 const s=run.s+finishSpeed*.73*(1-(1-outro)**3);
 stream(s);traffic.draw(run);skyTime.value=time+2.19*outro+crashFX.age;night.value=clamp((s-dusk)/(4350*nightSpan));aurora.value=clamp((s-cityEnd)/900);
 const a=heading(s),pitch=Math.atan((at(s+2).y-at(s-2).y)/4);
 car.position.copy(at(s,offset,.027));car.rotation.set(pitch,-a,0,'YXZ');
 body.rotation.set(accel*.00096,-slip,-bank,'YXZ');
 for(let w of wheels){
  w.rotation.order="YXZ";w.rotation.y=-slip+(w.userData.z<0?steer*.19:0);
  w.position.x=w.userData.x*cos(slip)-sin(slip)*w.userData.z;
  w.position.z=w.userData.z*cos(slip)+sin(slip)*w.userData.x
 }
 calipers.forEach((c,i)=>{c.position.copy(wheels[i].position);c.rotation.y=wheels[i].rotation.y});
 shadow.rotation.z=low.rotation.z=underglow.rotation.z=-slip;
 const braking=pressed('ArrowDown')||pressed('KeyS');
 for(let f of tail)f.material.opacity=braking?1:.76;
 red.color.set(braking?0xff555a:0xff114c);
 // A damped chase camera keeps looking down the route as the rear swings out.
 const boostPower=boostVisual(run);
 const rush=mode==='drive'?nitroPull*motionLevel*(hazardActive?.16:1):0;
 const fast=mix(.55,clamp(surge),motionLevel),wide=clamp(camera.aspect-.55);
 replay.draw();
 const punch=mode==='drive'&&!reduceMotion?kick*kick*motionLevel:0;
 hud('speed','scale',1+.18*punch);
 const back=7.49-.6*punch+fast*1.66+1.54*rush+max(0,1-camera.aspect)*4-1.11*endEase;
 camera.position.copy(at(s-back,follow+wide*4.25*endEase,2.38+fast*.49-.19*rush+motionLevel*impact*.035*sin(time*63)-endEase*.89));
 const target=at(s+9+4*fast,offset*.76,.04+fast*.09);
 target.lerp(at(s,offset,1.22),endEase);
 camera.lookAt(target);if(!reduceMotion)camera.rotateZ(motionLevel*(-.35*bank-.012*turn(s)));
 camera.fov=54+5*punch+19*clamp((1.3-camera.aspect)*1.6)+fast*6.2+fast**4*3+rush*(camera.aspect<1?10:12.5);
 if(mode==='crash')crashFX.animate(run);
 camera.updateProjectionMatrix();sky.position.copy(camera.position);terrain.frame(camera.position);
 let inside=0;
 for(let [lo,hi] of tunnelRanges)
   inside+=clamp((s-lo+6)/12)*clamp((hi-s+6)/12);
 const lampStep=inside>.5?8:32,near=Math.round(s/lampStep)*lampStep;
 roadLight.position.copy(at(near,inside>.5?offset*.7:-3.3,inside>.5?5.7:6));
  const flareStrength=braking?1:.42;
 for(let j=0;j<2;j++){
   let x=(j?1:-1)*.71;
   const glow=tailGlow[j];
   glow.position.set(x*cos(slip)-2.54*sin(slip),.086,2.54*cos(slip)+x*sin(slip));
   glow.rotation.z=-slip;glow.material.opacity=flareStrength*(.46+.32*night.value)
 }
 underglow.material.opacity=.5*night.value*(1-inside);
 graphics.lighting(s,inside);
 let snow=0;for(let d=-30;d<=30;d+=10)snow+=snowy(s+d)&&!tunnel(s+d);
 flakes.material.uniforms.amount.value=snow/7;flakes.visible=snow>0&&graphics.level>0&&motionLevel>0;
 for(let part of parts)part.visible=part.userData.s<s+(renderer.getPixelRatio()<min(.7,maxRatio*.75)?270:395+further())&&part.userData.s>s-88;
 hud('pedalHint','hidden',run.time>0);
 hud('timer','text',clock(time));hud('speed','text',Math.round(speed*3.6));
 hud('km','text',((run.s-practiceStart)/1000).toFixed(2));hud('bar','width',(run.s-practiceStart)/metres*100+'%');
 hud('needle','dash',(speed*2.45)+' 240');
 hud('route','text',mode==='ready'?'Sunset Pass':district(s));
 const warn=abs(offset)>4.85,boosting=run.boost>0,miss=run.feedbackTime>0;
 const show=mode==='drive'&&(run.drifting||boosting||warn||miss);
 hud('drift','opacity',show?1:0);
 const remaining=max(0,1.45-run.hold);
 hud('coach','text',miss?'✕ '+run.feedback:warn?'STEER BACK':boosting?'NITRO  ×'+run.boosts:run.ready?'RELEASE · '+remaining.toFixed(1)+' s':run.charge?'DRIFT':'STEER IN');
 const accent=miss||warn?'#ff8b76':boosting?'#77dcff':run.ready?'#71ffda':'#ffb857';
 // A miss flashes the full bar in the accent colour, then fades it.
 hud('slip','width',100*(miss?1:boosting?run.boost/(run.boostLength||1.65):run.ready?clamp(remaining/.91):run.charge)+'%');
 hud('slip','opacity',miss?clamp(run.feedbackTime/.8):1);
 hud('slip','background',accent);
 hud('slip','boxShadow','0 0 15px '+accent);
 hud('coach','color',miss?'#ff9d8a':run.ready||boosting?accent:'#fff');
 hud('speed','color',boosting?'#83edff':'');
 hud('shade','boxShadow',boostPower?'inset 0 0 9vw rgba(31,195,255,'+.42*boostPower+')':'');
 heightPixels.value=renderer.domElement.height;volume();rushPass(rush,s)
}

let frames=0,budget=0,refresh=1/30,maxRatio=renderer.getPixelRatio();
// Below 28 fps, first drop one graphics level, then lower the pixel ratio.
// Raise the ratio again above 36 fps, or when frames come as fast as the
// screen's measured refresh rate allows. The level returns on the next ride.
function adapt(raw){
 refresh=max(1/240,min(refresh,raw||1));
 frames++;budget+=min(raw,.1);
 if(frames>=60||frames>=8&&budget>.64){
  const ratio=renderer.getPixelRatio(),average=budget/frames;let next=ratio;
  if(average>1/28){if(!graphics.lower())next=max(min(.56,maxRatio),ratio*(average>.08?.68:.84))}
  else if(average<min(.9/28,max(1/36,refresh*1.2)))next=min(maxRatio,ratio*1.07);
  if(abs(next-ratio)>.01)renderer.setPixelRatio(next);
  frames=budget=0
 }
}
function tick(now){
 let raw=max(0,(now-last)/1000);
 // A graphics level change compiles shaders in the frame after it; that
 // delay is neither a hitch to pause for nor a slow frame.
 if(!graphics.settled())raw=min(raw,1/30);
 let dt=min(.15,raw);last=now;
 if(mode==='crash'&&crashing){
  crashing=crashFX.advance(dt);
  if(!crashing)change('crash');
  draw()
 }
 if(mode==='finish'&&outro<1){
  outro=reduceMotion?1:min(1,outro+dt/2.19);
  run.speed=finishSpeed*(1-outro)**2;
  for(let name of ['slip','steer','bank','accel','offset','follow','surge'])run[name]*=exp(-dt*3.2);
  for(let w of wheels)w.rotation.x-=run.speed*dt/.36;
  draw()
 }
 if(mode==='drive'){
  // A 10 ms simulation keeps identical inputs comparable across frame rates.
  // Never simulate a gap the player could not see: pause during a run, and
  // just skip it while the car still waits at the start.
  if(raw>.3){
   if(run.time>0){change('pause');$('notice').innerHTML='PAUSED<small>Screen hidden · resume when ready</small>'}
   accumulator=0
  }else{
   adapt(raw);
   accumulator+=raw;
   while(accumulator>=.01&&mode==='drive'){step(.01);accumulator-=.01}
  }
  draw()
 }
 requestAnimationFrame(tick)
}
onresize=()=>{resize();maxRatio=renderer.getPixelRatio();draw()};
// A new graphics level brings its own size cap. Keep any adaptive reduction
// in proportion, so a slow device doesn't jump back to full size.
graphics.onLevel=()=>{
 const scale=renderer.getPixelRatio()/maxRatio;
 maxRatio=screenRatio();renderer.setPixelRatio(min(maxRatio,maxRatio*scale))
};
reset();change('ready');draw();$('loader').remove();
requestAnimationFrame(()=>{draw();requestAnimationFrame(tick)});
