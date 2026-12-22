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
[$('switch').href,$('switch').textContent]=world.next;
function spark(p,x,y,z){
 const j=particle++%sparkCount;
 for(let n=j*6;n<j*6+6;n++){
  particleData.position.setXYZ(n,p.x,p.y,p.z);particleData.velocity0.setXYZ(n,x,y,z);
  particleData.startTime.setX(n,run.time);particleData.tintMode.setX(n,0)
 }
}
function burst(finish){
 const count=reduceMotion?0:Math.round((finish?48:8)*motionLevel);
 for(let i=0;i<count;i++){
  const side=finish?(i%2?1:-1):Math.sign(run.offset);
  const a=heading(run.s),v=-side*(3+i%11)*motionLevel;
  spark(at(run.s,side*(finish?4.8:6.7+out(run.s,side)),finish?2:.38),cos(a)*v,(3+i%13)*motionLevel,sin(a)*v)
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
 if(finishing)celebrate(record);
 $('notice').style.color=record?'#ffda78':'';
 if(m==='finish'&&mode!=='finish'){
  saveResult(run);bestLine.finish(run);best=soraBoard.best()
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
 crashFX.stop();crashing=false;nitroPull=0;traffic.reset(practiceStart);resetSparks();run=createDrive();run.s=practiceStart;soraBoard.reset();bestLine.reset();
 gear=shiftEnd=kick=0;headroom=retryDelay=0;graphics.restore();
 accumulator=beat=nextBeat=0;hazardActive=false;outro=finishSpeed=0;clearInput();
 cinema.amount=0;cinema.slow=1;flight=null;landedAt=-9;

 clearTyres();Object.assign(pose,{yaw:0,yawRate:0,roll:0,rollRate:0,pitch:0,pitchRate:0,slip:0,wheel:0,air:0,airRate:0,droop:0,heave:0,heaveRate:0,lift:0,liftRate:0});
}
function toggle(){
 if(mode==='finish'||mode==='crash')reset();
 if(mode==='drive')change('pause');
 else{change('drive');last=performance.now();if(!muted)sound()}
}
function clearInput(){keys={}}
// A recorded engine, wind, tyre wash and an optional original ambient loop.
let filter,finishBus,gear=0,shiftEnd=0,layers=[],busEngine,busLoop;
let audio,engine,hiss,wind,musicGain,echo,sea,nextBeat=0,beat=0,nextCall=0;
function sound(){
 if(!window.AudioContext)return;
 if(!audio){
  const a=audio=new AudioContext();
  const gain=()=>{let g=a.createGain();g.gain.value=0;g.connect(a.destination);return g};
  engine=gain();hiss=gain();musicGain=gain();finishBus=gain();
  // The engine is recorded: loops of a real engine held at known rpm, which
  // volume() cross-fades and re-pitches to the car's rpm. A low-pass filter
  // closes when the throttle lifts.
  filter=a.createBiquadFilter();filter.type='lowpass';filter.connect(engine);
  layers=Object.values(recordings).filter(r=>r.rpm).sort((p,q)=>p.rpm-q.rpm).map(r=>{
   const layer={gain:a.createGain(),rpm:r.rpm,source:null};
   layer.gain.gain.value=0;layer.gain.connect(filter);
   recording(a,r,b=>{const s=layer.source=a.createBufferSource();s.buffer=b;s.loop=true;s.connect(layer.gain);s.start()});
   return layer
  });
  let noise=a.createBuffer(1,a.sampleRate*2,a.sampleRate),arr=noise.getChannelData(0);
  for(let i=0;i<arr.length;i++)arr[i]=Math.random()-.5;
  let n=a.createBufferSource();wind=a.createBiquadFilter();wind.type='lowpass';
  initFX(a,noise);
  n.buffer=noise;n.loop=true;n.connect(wind).connect(hiss);n.start();
  // The bus's recorded engine, by how near it is.
  busEngine=a.createGain();busEngine.gain.value=0;busEngine.connect(fxBus);
  recording(a,recordings.bus,b=>{const s=busLoop=a.createBufferSource();s.buffer=b;s.loop=true;s.connect(busEngine);s.start()});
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
// Five gears: each revs to 7000 rpm before the next one drops it, and the
// top gear holds about 5400 rpm at the 198 km/h cruise.
function enginePitch(speed){
 const gear=speed>=46?4:speed>=35?3:speed>=24?2:speed>=13?1:0;
 return {gear,rpm:900+6100*speed/[13,24,35,46,75][gear]}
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
 const chords=sections[districtIndex%sections.length];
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
 // Slow motion plays the car's sounds like a slowed tape, lower and duller.
 const tape=.55+.45*cinema.slow;
 skidBus.gain.setTargetAtTime(d.drifting?clamp(abs(d.slip)*.3,0,.19):0,t,.044);
 squeal?.playbackRate.setTargetAtTime((.9+abs(d.slip)*.3)*tape,t,.05);
 // Off the ground the wheels spin free and the engine flares under throttle.
 const pitch=enginePitch(d.speed),gas=pressed('KeyW')||pressed('ArrowUp'),rpm=pitch.rpm*(1+nitroPull*.06+(d.air&&gas?.12:0));
 if(active&&pitch.gear>gear)shiftEnd=t+.07;
 gear=pitch.gear;
 // Each loop plays at rpm/its rpm; the two nearest the rpm share the sound.
 layers.forEach((layer,i)=>{
  const next=layers[rpm>layer.rpm?i+1:i-1],x=next?Math.log(rpm/layer.rpm)/Math.log(next.rpm/layer.rpm):0;
  layer.gain.gain.setTargetAtTime(cos(clamp(x)*PI/2),t,.04);
  layer.source?.playbackRate.setTargetAtTime(rpm/layer.rpm*tape,t,.03)
 });
 filter.frequency.setTargetAtTime((gas||nitroPull>.1?9000:1500)*cinema.slow,t,.07);
 engine.gain.setTargetAtTime(active?(t<shiftEnd?.35:1)*(gas?.45:.34):0,t,.016);
 const bus=traffic.bus(),near=bus?clamp(1-abs(bus.s-d.s)/90):0;
 busEngine.gain.setTargetAtTime(active?.5*near*near:0,t,.1);
 busLoop?.playbackRate.setTargetAtTime((.8+.2*(bus?bus.v:BUS)/BUS)*tape,t,.1);
 finishBus.gain.setTargetAtTime(mode==='finish'&&!muted?1:0,t,.01);
 wind.frequency.setTargetAtTime(480+d.speed*12+abs(d.slip)*1850,t,.1);
 hiss.gain.setTargetAtTime(active?nitroPull*.084+d.speed*.00073+abs(d.slip)*.24+d.impact*.14:0,t,.09);
 echo.gain.setTargetAtTime(active&&tunnel(d.s)?.38:0,t,.14);
 sea.gain.setTargetAtTime(.24*shore(d.s),t,.7);gulls(t);
 musicGain.gain.setTargetAtTime(active&&music?1:0,t,.12);score()
}

// How much sea the road runs along, none in tunnels.
const shore=s=>tunnel(s)?0:world.surf(s);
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

// Visual weight transfer, never read by the simulation. The body swings into a
// drift ahead of the simulated slip angle (a spring on the slip plus a share
// of its rate), overshoots a touch and fishtails as it straightens. It rolls
// out of bends with the lateral load, more while sliding, and pitches with
// throttle and brake. The front wheels steer, and while the rear slides they
// turn toward where the car is going. Off ramps the body follows the deck and
// then the flight path (nose up off the lip, down coming down), the wheels
// hang, and a landing sinks the body on its springs. lift follows the height
// above the road smoothly, for the camera.
const pose={yaw:0,yawRate:0,roll:0,rollRate:0,pitch:0,pitchRate:0,slip:0,wheel:0,air:0,airRate:0,droop:0,heave:0,heaveRate:0,lift:0,liftRate:0};
function settle(dt,d,k){
 const pull=(x,v,to,w,z)=>v+(w*w*(to-x)-2*z*w*v)*dt;
 const lead=d.slip+.17*(d.slip-pose.slip)/dt;pose.slip=d.slip;
 pose.yawRate=pull(pose.yaw,pose.yawRate,lead,16,.48);pose.yaw=clamp(pose.yaw+pose.yawRate*dt,-.8,.8);
 // Lateral load v²k/31 (k turns over 31 m); a positive roll lowers the left side.
 const load=d.air?0:d.speed*d.speed*k/31;
 pose.rollRate=pull(pose.roll,pose.rollRate,clamp(load*.0031+d.slide*Math.sign(d.slip)*.02,-.075,.075),9,.32);pose.roll+=pose.rollRate*dt;
 pose.pitchRate=pull(pose.pitch,pose.pitchRate,d.accel*.0012,11,.38);pose.pitch+=pose.pitchRate*dt;
 pose.wheel=mix(d.steer*.3,clamp(-pose.yaw*.9,-.55,.55),clamp(d.slide*1.25));
 pose.airRate=pull(pose.air,pose.airRate,Math.atan2(d.vy,max(d.speed,1))*(d.air?1.3:1),d.air?6:30,d.air?.8:.7);pose.air+=pose.airRate*dt;
 pose.droop+=((d.air?.08:0)-pose.droop)*min(1,dt*(d.air?6:30));
 pose.heaveRate=pull(pose.heave,pose.heaveRate,0,14,.3);pose.heave+=pose.heaveRate*dt;
 pose.liftRate=pull(pose.lift,pose.liftRate,d.y,5,1);pose.lift+=pose.liftRate*dt
}
// Tyre marks: a rubber ribbon from each rear tyre while it slides, a segment
// per half metre, as wide as the tyre sweeps sideways. Each vertex holds its
// birth time, its place along and across the ribbon and how hard the tyre
// slid; the shader draws soft edges, a tread and patchy rubber, and fades the
// marks out after 7 to 15 s. Ring buffers upload only what changed.
const markCount=900,marks=new T.BufferGeometry();
for(const [name,n] of [['position',3],['mark',4]])
 marks.setAttribute(name,new T.BufferAttribute(new Float32Array(markCount*6*n),n).setUsage(T.DynamicDrawUsage));
const lines=mesh(marks,new T.ShaderMaterial({
 uniforms:{seconds:skyTime},transparent:true,side:T.DoubleSide,depthWrite:false,
 polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4,
 vertexShader:`attribute vec4 mark;uniform float seconds;varying vec3 m;
 void main(){m=vec3(mark.yz,mark.w*step(mark.x,seconds)*(1.-smoothstep(7.,15.,seconds-mark.x)));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 m;
 void main(){
  float edge=smoothstep(0.,.2,m.y)*smoothstep(1.,.8,m.y),tread=.8+.2*sin(m.y*37.7),wear=.74+.26*sin(m.x*1.9+3.*sin(m.x*.37));
  gl_FragColor=vec4(.05,.032,.07,.64*m.z*edge*tread*wear);
 }`
}),scene);
lines.frustumCulled=false;
// Tyre smoke: soft puffs that leave the sliding tyres with a share of the car's
// speed, slow down, swell and rise, lit like the world by the sky and the sun
// (wrapped: light passes through smoke) and glowing where they stand in front
// of the low sun. One instanced quad per puff; dead puffs leave the view in
// the vertex shader. Rise and swirl follow the camera-motion setting.
const smokeCount=320,smoke=new T.InstancedBufferGeometry();
smoke.setIndex([0,1,2,0,2,3]);
smoke.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
for(const [name,n] of [['from',4],['move',4],['look',3]])
 smoke.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(smokeCount*n),n).setUsage(T.DynamicDrawUsage));
smoke.instanceCount=smokeCount;
// A puff: lumpy coverage in alpha and the lumps' normals in RGB, so the shader
// can light its billows. Value noise of its own; the world's rnd() never moves.
const puffMap=(()=>{
 const n=128,data=new Uint8Array(n*n*4),h=new Float32Array(n*n);
 const hash=(x,y)=>{let t=Math.imul(x,374761393)+Math.imul(y,668265263)|0;t=Math.imul(t^t>>>13,1274126177);return ((t^t>>>16)>>>0)/4294967296};
 const lump=(x,y)=>{const i=floor(x),j=floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b)};
 const fbm=(x,y)=>{let sum=0,amp=.5;for(let o=0;o<4;o++){sum+=amp*lump(x,y);x*=2.03;y*=2.03;amp*=.5}return sum};
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=(x+.5)/n*2-1,v=(y+.5)/n*2-1,r=sqrt(u*u+v*v),f=fbm(u*2.6+11,v*2.6+5),k=(y*n+x)*4;
  h[y*n+x]=sqrt(max(0,1-r*r))*.8+f*.9;
  const edge=clamp((r+(f-.5)*.55-.88)/-.6);
  data[k+3]=255*edge*edge*(3-2*edge)*clamp((1-r)/.12)*(.55+.45*f)
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const g=(i,j)=>h[clamp(j,0,n-1)*n+clamp(i,0,n-1)],dx=(g(x+1,y)-g(x-1,y))*9,dy=(g(x,y+1)-g(x,y-1))*9,l=sqrt(dx*dx+dy*dy+1),k=(y*n+x)*4;
  data[k]=255*(.5-.5*dx/l);data[k+1]=255*(.5-.5*dy/l);data[k+2]=255*(.5+.5/l)
 }
 const t=new T.DataTexture(data,n,n);
 t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;
 return t
})();
const plume=new T.Mesh(smoke,new T.ShaderMaterial({transparent:true,depthWrite:false,
 uniforms:{seconds:skyTime,puff:{value:puffMap},motion:{get value(){return motionLevel}},dusk:night,
  fogColor:{value:scene.fog.color},fogDensity:{get value(){return scene.fog.density}},
  sunColor:{value:sun.color},sunPower:{get value(){return sun.intensity}},carAt:{value:V()},
  skyColor:{value:ambient.color},groundColor:{value:ambient.groundColor},skyPower:{get value(){return ambient.intensity}}},
 vertexShader:`attribute vec4 from,move;attribute vec3 look;uniform float seconds,motion,dusk;uniform vec3 carAt;
 varying vec2 uv0,corner,spin,screen,hero;varying vec3 eye,sunView,glowView;varying float alpha,front,lift;
 void main(){
  float life=1.1+.9*fract(move.w*7.31),t=seconds-from.w,age=t/life;
  if(t<0.||age>=1.){gl_Position=vec4(0.,0.,2.,1.);return;}
  // The wake carries a puff along at first; drag slows it while it swells.
  float calm=.45+.55*motion,a=move.w*6.283+(move.w-.5)*1.4*t,r=look.x*(.3+.7*(1.-exp(-4.5*t)))*(.75+.25*calm);
  vec3 p=from.xyz+move.xyz*(1.-exp(-1.5*t))/1.5+vec3(.5*sin(move.w*40.+t),.9,.5*cos(move.w*29.+t))*.5*t*t/(1.+.5*t)*calm;
  spin=vec2(cos(a),sin(a));corner=mat2(spin,-spin.y,spin.x)*position.xy;
  vec4 v=viewMatrix*vec4(p,1.);v.xy+=corner*r;
  uv0=position.xy*.5+.5;eye=v.xyz;
  // Height above the road (its slope look.z where the puff left the tyre), so
  // the quad fades out where it would cut into the asphalt with a hard edge.
  lift=p.y+r*(corner.x*viewMatrix[1][0]+corner.y*viewMatrix[1][1])-from.y+.155-look.z*length(move.xz)*(1.-exp(-1.5*t))/1.5;
  sunView=normalize((viewMatrix*vec4(.597,.717,-.358,0.)).xyz);
  glowView=normalize((viewMatrix*vec4(normalize(vec3(.39,.119-.2*dusk,-1.)),0.)).xyz);
  // Puffs fade in, thin out as they swell, and never fill the lens.
  alpha=look.y*smoothstep(0.,.08,age)*pow(1.-age,1.5)*smoothstep(.4,2.6,-v.z);
  // An invisible puff at the lens would still shade the whole screen.
  if(alpha<.003){gl_Position=vec4(0.,0.,2.,1.);return;}
  // Smoke between the lens and the car thins over the car's place on screen.
  vec4 c=viewMatrix*vec4(carAt,1.),cc=projectionMatrix*c;
  gl_Position=projectionMatrix*v;
  screen=gl_Position.xy/gl_Position.w*vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.3);hero=cc.xy/cc.w*vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.3);
  front=smoothstep(-.5,1.5,v.z-c.z);
 }`,
 fragmentShader:`uniform sampler2D puff;uniform vec3 fogColor,sunColor,skyColor,groundColor;uniform float fogDensity,sunPower,skyPower,dusk;
 varying vec2 uv0,corner,spin,screen,hero;varying vec3 eye,sunView,glowView;varying float alpha,front,lift;
 void main(){
  vec4 tex=texture2D(puff,uv0);float a=tex.a*alpha*smoothstep(0.,.45,lift)*mix(1.,.28+.72*smoothstep(.16,.46,distance(screen,hero)),front);
  if(a<.004)discard;
  // The lumps' normals turn with the quad; light wraps round them (light
  // passes through smoke), thin edges glow toward the low sun.
  vec2 q=tex.xy*2.-1.;vec3 n=normalize(vec3(spin.x*q.x-spin.y*q.y,spin.y*q.x+spin.x*q.y,tex.z*2.-1.)+vec3(corner*.35,0.));
  vec3 c=vec3(.86,.82,.92)*(mix(groundColor,skyColor,.5+.5*n.y)*skyPower+sunColor*sunPower*max(.4+.6*dot(n,sunView),0.))*.318;
  c+=sunColor*(1.-dusk)*sunPower*(.05+.12*(1.-tex.a))*pow(max(dot(normalize(eye),glowView),0.),5.);
  float d=fogDensity*length(eye);
  gl_FragColor=vec4(mix(c,fogColor,1.-exp(-d*d)),a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));
plume.frustumCulled=false;plume.renderOrder=2;scene.add(plume);
const heightPixels={value:1};
let markIndex=0,markSent=0,puffIndex=0,puffSent=0;
const markEdge=[new Float32Array(9),new Float32Array(9)],markNext=new Float32Array(9),markLive=[false,false],puffDue=[0,0];
// Uploads the ring buffer entries written since the last frame (one or two ranges).
function upload(geo,names,from,to,size,per){
 if(to===from)return;
 const n=min(to-from,size),start=(to-n)%size,parts=start+n>size?[[start,size-start],[0,start+n-size]]:[[start,n]];
 for(const name of names){const a=geo.attributes[name];for(const [s,c] of parts)a.addUpdateRange(s*per*a.itemSize,c*per*a.itemSize);a.needsUpdate=true}
}
function clearTyres(){
 marks.attributes.mark.array.fill(0);smoke.attributes.from.array.fill(-1e4);
 for(const a of [marks.attributes.mark,smoke.attributes.from]){a.clearUpdateRanges();a.needsUpdate=true}
 markIndex=markSent=puffIndex=puffSent=0;markLive.fill(false);puffDue.fill(0)
}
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
// The rear tyres' contact points follow the body's pose; they lay the marks
// and smoke, and a short burnout as the car pulls away.
function tyres(dt,d){
 if(d.air||d.y>ROOF-.5){markLive.fill(false);return}
 const yaw=pose.yaw,h=heading(d.s),slide=d.speed>12?clamp((abs(yaw)-.14)/.38)*(d.drifting?1:.25):0;
 const amount=max(slide,d.speed<10&&d.time<2.5&&(pressed('KeyW')||pressed('ArrowUp'))?.5:0);
 const f=Math.random,out=yaw>0?-1:1,fx=sin(h),fz=-cos(h),rx=cos(h),rz=sin(h),i0=floor(d.s),slope=(centers[i0+2].y-centers[i0-2].y)/4;
 for(let j=0;j<2;j++){
  const side=j?1:-1,p=at(d.s-side*.94*sin(yaw)-1.38*cos(yaw),d.offset+side*.94*cos(yaw)-1.38*sin(yaw),.035+d.y);
  const e=markEdge[j],w=.13+.11*abs(sin(yaw)),fall=w*Math.tan(lean(d.s));
  if(slide<.05)markLive[j]=false;
  else if(!markLive[j]||(p.x-(e[0]+e[3])/2)**2+(p.z-(e[2]+e[5])/2)**2>=.25){
   const along=markLive[j]?e[6]+sqrt((p.x-(e[0]+e[3])/2)**2+(p.z-(e[2]+e[5])/2)**2):0;
   markNext.set([p.x-rx*w,p.y+fall,p.z-rz*w,p.x+rx*w,p.y-fall,p.z+rz*w,along,slide,d.time]);
   if(markLive[j]){
    const id=markIndex++%markCount,pos=marks.attributes.position.array,m=marks.attributes.mark.array;
    [e,e,markNext,e,markNext,markNext].forEach((g,v)=>{
     const o=[0,3,3,0,3,0][v],i=id*6+v;
     pos[i*3]=g[o];pos[i*3+1]=g[o+1];pos[i*3+2]=g[o+2];m[i*4]=g[8];m[i*4+1]=g[6];m[i*4+2]=o/3;m[i*4+3]=g[7]
    })
   }
   e.set(markNext);markLive[j]=true
  }
  puffDue[j]+=dt*amount*(graphics.level?22:10);
  for(;puffDue[j]>=1;puffDue[j]--){
   const i=puffIndex++%smokeCount,a=smoke.attributes,forward=d.speed*(.7+.15*f()),spray=out*(1.5+3.5*f());
   a.from.setXYZW(i,p.x+(f()-.5)*.3,p.y+.12,p.z+(f()-.5)*.3,d.time);
   a.move.setXYZW(i,fx*forward+rx*spray,.4+.9*f(),fz*forward+rz*spray,f());
   a.look.setXYZ(i,(1.4+1.2*f())*(.6+.4*amount),(.4+.3*amount)*(.6+.4*f()),slope)
  }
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
// The surface under the car: the road, a ramp or the bus's roof.
const ground=(s,o)=>max(stunt(s,o),traffic.roof(s,o));
function step(dt){
 if(run.time===0&&!pressed('KeyW')&&!pressed('ArrowUp'))return;
 // On the bus's roof the car just goes along. Space held through the ride
 // needs a fresh press to drift, as after a pause.
 const riding=traffic.bus()?.ride>=0&&traffic.bus().ride<RIDE;
 if(riding)keys.Space=false;
 const input=riding?0:Number(pressed('KeyD')||pressed('ArrowRight'))-Number(pressed('KeyA')||pressed('ArrowLeft'));
 const brake=!riding&&(pressed('KeyS')||pressed('ArrowDown'));
 const wasReady=run.ready,boosts=run.boosts,bumps=run.bumps,pad=run.pad,feedback=run.feedbackTime,parked=run.time===0,gas=!riding&&(pressed('KeyW')||pressed('ArrowUp'));
 const air=run.air,s0=run.s,o0=run.offset,y0=run.y;
 if(parked&&rollingStart&&run.s===practiceStart&&gas&&!brake)run.speed=max(run.speed,rollingStart);
 driveStep(run,dt,input,brake,pressed('Space'),turn(run.s),practiceEnd,gas,ground,roadAt(run.s));exhaust(run,dt,gas);
 if(run.air&&!air)takeoff();else if(air&&!run.air)touchdown();
 // A flight onto the bus keeps its shot into the ride, which has its own.
 const p=run.air&&flight?run.airTime/flight.time:1,sig=run.air&&flight?flight.sig:0;
 cinema.amount=riding?min(1,cinema.amount+dt*2):sig?sig*smoothstep(0,.25,p)*(flight.bus?1:1-smoothstep(.75,1,p)):max(0,cinema.amount-dt*2);
 cinema.slow=run.air?1-.65*motionLevel*sig*smoothstep(.03,.38,p)*(1-smoothstep(.62,.97,p)):min(1,cinema.slow+dt*3);
 // The clock starts when the car leaves its start, also for later sectors.
 if(parked&&run.s===practiceStart&&!run.speed)run.time=0;
 for(let w of wheels)w.rotation.x=(w.rotation.x-run.speed*dt/.36)%(2*PI);
 settle(dt,run,turn(run.s));
 const collision=traffic.tick(run,dt);
 const active=traffic.hazard();
 if(active&&!hazardActive&&!collision)warnDriver();
 hazardActive=active;
 if(collision){
  crashReason=collision;crashFX.begin(collision,run.speed);crashing=true;
  run.boost=run.pad=run.speed=nitroPull=run.y=run.vy=cinema.amount=0;run.air=false;cinema.slow=1;
  change('crash');return;
 }
 // Fast initial pull, a short hold and a longer recovery.
 const envelope=clamp(max(run.boost,run.pad)/.76);
 nitroPull=mix(nitroPull,envelope,1-exp(-dt*(envelope>nitroPull?5.8:8)));
 if(!wasReady&&run.ready)effectSound(false);
 kick=max(0,kick-dt*4);
 // A boost pad fires as the car rolls onto it: a burst of its own that
 // neither counts as a drift boost nor spoils a drift.
 const padded=!run.air&&run.y<.5&&onPad(run.s,run.offset)&&!onPad(s0,o0);
 if(padded)run.pad=padTime;
 if(run.boosts>boosts||run.pad>pad){kick=1;pose.pitchRate+=.35;effectSound(true)}
 if(run.bumps>bumps){run.chain=0;bump()}
 else if(run.impact===1){burst(false);bonk(.12)}
 else if(run.feedbackTime>feedback)bonk();
 tyres(dt,run);shower(run,dt);
 soraBoard.progress(run);bestLine.sample(run,s0,o0,y0,dt,boosts);
 if(run.s>=practiceEnd){finishSpeed=run.speed;change('finish')}
}
// A bump into a car: a thump and sparks where the two met, and a jolt.
function bump(){
 const b=traffic.bumped(),a=heading(b.s),n=reduceMotion?0:Math.round(12*motionLevel);
 thump(.45);pose.rollRate+=.8*b.side;pose.heaveRate-=.6;
 for(let i=0;i<n;i++){
  const v=-b.side*(2+i%5)*motionLevel,up=(2+i%4)*motionLevel,ahead=run.speed*(.5+.05*(i%6));
  spark(at(b.s,b.offset,.45),cos(a)*v+sin(a)*ahead,up,sin(a)*v-cos(a)*ahead)
 }
 if(n)for(const attr of Object.values(particleData))attr.needsUpdate=true
}
// Jumps. At take-off the flight is foreseen to its landing on the same
// surface: that picks the shot, the same for each ramp on every ride, and how
// much of a moment it is (sig, none for a hop). cinema.amount (0..1) blends
// the chase camera into the shot and brings in the letterbox; cinema.slow
// scales the real time fed to the simulation, down to .35 round the apex and
// back to 1 by touchdown. Both follow the camera-motion setting, and the race
// clock is simulation time, so slow motion never costs time.
const cinema={amount:0,slow:1},padTime=1.4;
let flight=null,landedAt=-9;
const smoothstep=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
function takeoff(){
 // Where the car comes down (s) and after how long (t); onto the bus's roof
 // height on the way down if roof.
 const foresee=roof=>{
  let s=run.s,y=run.y,vy=run.vy,t=0;
  for(let last=y;t<4;last=y){
   t+=.01;s+=run.speed*.01;y+=vy*.01-GRAVITY*5e-5;vy-=GRAVITY*.01;
   const h=roof&&vy<0?ROOF:stunt(s,run.offset);if(y<=h&&last>=h-.3||y<=0)break
  }
  return [s,t]
 };
 // Off the bus ramp with 0.6 m to spare over the roof, the bus is aimed at
 // the landing and the crane behind keeps it in view. Leaving the roof is no
 // moment of its own: the ride's shot plays out.
 const onto=abs(run.s-busJump)<9&&run.y+run.vy**2/2/GRAVITY>ROOF+.6&&foresee(true),bus=onto&&traffic.aim(...onto);
 const [s,t]=bus?onto:foresee(false),i=ramps.findIndex(([lip])=>abs(run.s-lip)<9);
 flight={time:run.airTime+t,land:s,offset:run.offset,shot:i<0?2:i%3,sig:run.y>ROOF-.5?0:clamp((t-.45)/.5),bus};
 if(flight.sig>0)liftoff()
}
// Landing: a thump, sparks off the underbody and dust at the wheels by how
// hard the car came down, and the body sinks on its springs.
function touchdown(){
 const k=run.landing,a=heading(run.s),f=Math.random,n=reduceMotion?0:Math.round(26*k*motionLevel);
 landedAt=run.time;pose.heaveRate-=2*k;
 if(k>.1)thump(k);
 for(let i=0;i<n;i++){
  const side=i%2?1:-1,v=side*(1+i%5)*motionLevel,ahead=run.speed*(.4+.05*(i%7));
  spark(at(run.s-.5*(i%4),run.offset+side*.55,.1+run.y),cos(a)*v+sin(a)*ahead,(1+i%4)*motionLevel,sin(a)*v-cos(a)*ahead)
 }
 if(n)for(const attr of Object.values(particleData))attr.needsUpdate=true;
 const i0=floor(run.s),slope=(centers[i0+2].y-centers[i0-2].y)/4,u=smoke.attributes;
 for(let w=0;w<4;w++){
  const side=w%2?1:-1,p=at(run.s+(w<2?1.4:-1.4),run.offset+side*.95,.155+run.y),i=puffIndex++%smokeCount,ahead=run.speed*(.7+.1*f()),out=side*(1.5+2*f());
  u.from.setXYZW(i,p.x,p.y,p.z,run.time);
  u.move.setXYZW(i,sin(a)*ahead+cos(a)*out,.5+.6*f(),-cos(a)*ahead+sin(a)*out,f());
  u.look.setXYZ(i,1.8+1.2*f(),.5*k,slope)
 }
}
// The jump's shot relative to the car: along and across the road, the height
// above it, where it looks and the field of view. 0 tracks low on the left,
// from the front; 1 waits low beside the landing for the car to fly at it and
// past; 2 cranes up behind.
function jumpShot(s,offset){
 const f=flight,p=run.air?clamp(run.airTime/f.time):1,y=run.y,ride=traffic.bus()?.ride;
 // On the bus the camera comes down from the crane that filmed the jump,
 // swings out round the car's left and back behind it as the ride ends.
 if(ride>=0&&ride<RIDE+1){
  const q=clamp(ride/RIDE),u=smoothstep(0,.3,q),w=sin(PI*q),a=-2.19-.35*q+1.3*w,r=8.6+2.9*q-2.5*w;
  return [r*cos(a),r*sin(a),y+3.7-1.5*u,at(s+3-3*u,offset,mix(.5*y,y+.6,u)),54-4*u]
 }
 if(f.shot===0)return [4-8*p,-9,1.4+.3*y,at(s,offset,y+.5),46];
 if(f.shot===1){const a=s+14,b=f.land-8;return [(a+b-Math.hypot(a-b,12))/2-s,f.offset-6.5-offset,1.1,at(s,offset,y+.5),40]}
 return [-8+3*p,-7,1.2+y+2.5*p,at(s+3,offset,.5*y),54]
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
// Dusk follows route progress.
const [dusk,nightfall]=world.dusk||[1e5,1],polar=world.aurora;
// The shadow planes, at their heights over the surface under the car; all
// but the shadow-map catcher shrink as the car rises.
const shadowPlanes=[[shadow,.045,1],[low,.055,1],[graphics.shade.catcher,.035,0],[graphics.shade.contact,.05,1]];
// The ranked car follows its centre. Render the four contact patches
// separately, without feeding suspension or camera data back into driveStep.
function chassisAngle(d,under,slope){
 // Ease out of the dive as the surface approaches. The bus roof is flat.
 const deckAngle=Math.atan(slope),travel=d.air&&d.vy>0?1:smoothstep(0,.8,d.y-under);
 return mix(deckAngle+clamp(pose.air-deckAngle,-.035,.035),pose.air,travel)
}
function wheelHeight(d,x,z,localZ,angle,under,slope){
 const free=-pose.droop-localZ*sin(angle);
 if(d.air&&d.y-under>.8)return .36+free;
 // The leading wheel can pass the lip before the centre takes off.
 // Keep the lip tangent there instead of snapping to the lower road.
 const deck=stunt(d.s-z,d.offset+x),plane=under-z*slope;
 const surface=under===ROOF||abs(deck-plane)>.33?plane:deck;
 const contact=surface-d.y;
 return .36+(d.air?max(contact,free):clamp(contact,free-.13,free+.13))
}
function draw(){
 const {speed,offset,time,bank,follow,surge,impact}=run;
 const endEase=.5-.5*cos(PI*outro);
 const s=run.s+finishSpeed*.73*(1-(1-outro)**3);
 stream(s);traffic.draw(run);bestLine.frame(run,mode==='drive');skyTime.value=time+2.19*outro+crashFX.age;night.value=clamp((s-dusk)/nightfall);aurora.value=polar?clamp((s-polar[0])/polar[1]):0;
 // The car lies on the road: along its climb, and across it as it leans.
 const a=heading(s),pitch=Math.atan((at(s+2,offset).y-at(s-2,offset).y)/4),roll=lean(s);
 car.position.copy(at(s,offset,.027+run.y));car.rotation.set(pitch,-a,-roll,'YXZ');
 const yaw=pose.yaw,spin=graphics.level?clamp((speed-6)/6):0;
 const surface=ground(run.s,offset),under=surface>run.y+.05?0:surface,lift=run.y-under,slope=under>0&&under!==ROOF?2*(under-stunt(run.s-.5,offset)):0;
 const angle=chassisAngle(run,under,slope);
 body.rotation.set(pose.pitch+angle,-yaw,pose.roll,'YXZ');body.position.y=pose.heave;
 for(let w of wheels){
  w.rotation.order="YXZ";w.rotation.y=-yaw-(w.userData.z<0?pose.wheel:0);
  w.position.x=w.userData.x*cos(yaw)-sin(yaw)*w.userData.z;
  w.position.z=w.userData.z*cos(yaw)+sin(yaw)*w.userData.x;
  w.position.y=wheelHeight(run,w.position.x,w.position.z,w.userData.z,angle,under,slope);
  w.userData.spokes.visible=spin<1;w.userData.blur.visible=spin>0;w.userData.blur.material.opacity=.55*spin
 }
 shadow.rotation.z=low.rotation.z=-yaw;
 // Shadows and the tail-light glows lie on the surface under the car (a ramp
 // deck or the road), the headlight pool on the road; with height they shrink
 // and fade, but a soft shadow stays to show the height.
 const tilt=Math.atan(slope)-PI/2,fade=1/(1+.3*lift);
 for(const [o,y,shrink] of shadowPlanes){o.position.y=y-lift;o.rotation.x=tilt;o.scale.setScalar(1-shrink*.35*(1-fade))}
 shadow.material.opacity=.99*fade;low.material.opacity=.81*fade;lightMap.material.opacity=.52*fade;
 // Where the road ahead bends up or leans further than under the car, the pool
 // of light goes along, or the road would cut it off.
 const rise=max(0,Math.atan((at(s+18,offset).y-at(s,offset).y)/18)-pitch-.005);
 lightMap.rotation.set(rise-PI/2,lean(s+9)-roll,0);lightMap.position.y=.092-run.y+7.8*Math.tan(rise);
 const braking=pressed('ArrowDown')||pressed('KeyS');
 for(let f of tail)f.material.opacity=braking?1:.76;
 red.color.set(braking?0xff555a:0xff114c);
 // A damped chase camera keeps looking down the route as the rear swings out.
 const boostPower=boostVisual(run);
 const rush=mode==='drive'?nitroPull*motionLevel*(hazardActive?.16:1):0;
 const fast=mix(.55,clamp(surge),motionLevel),wide=clamp(camera.aspect-.55);
 const punch=mode==='drive'&&!reduceMotion?kick*kick*motionLevel:0;
 hud('speed','scale',1+.18*punch);
 const back=7.49-.6*punch+fast*1.66+1.54*rush+max(0,1-camera.aspect)*4-1.11*endEase;
 // Jumps: the chase camera rises with the car and swings round the car's
 // left into the jump's shot (in polar terms, so it never passes through
 // the car); a landing shakes it. All with the camera-motion setting.
 const cine=cinema.amount*motionLevel,shake=motionLevel*(impact*.035*sin(time*63)+run.landing*.08*sin(time*41));
 let along=-back,across=follow+wide*4.25*endEase-offset,up=2.38+fast*.49-.19*rush+shake-endEase*.89+.8*pose.lift;
 const target=at(s+9+4*fast,offset*.76,.04+fast*.09+.55*pose.lift);
 target.lerp(at(s,offset,1.22),endEase);
 let fov=54+5*punch+19*clamp((1.3-camera.aspect)*1.6)+fast*6.2+fast**4*3+rush*(camera.aspect<1?10:12.5);
 if(cine>0){
  const [a1,c1,u1,look,f1]=jumpShot(s,offset),t0=Math.atan2(across,along),t=mix(t0>0?t0-2*PI:t0,Math.atan2(c1,a1),cine),r=mix(Math.hypot(along,across),Math.hypot(a1,c1),cine);
  along=r*cos(t);across=r*sin(t);up=mix(up,u1,cine);target.lerp(look,cine);fov=mix(fov,f1,cine)
 }
 camera.position.copy(at(s+along,offset+across,up));
 camera.lookAt(target);if(!reduceMotion)camera.rotateZ(motionLevel*(1-cine)*(-.35*bank-.012*turn(s)-.6*roll));
 camera.fov=fov;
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
   glow.position.set(x*cos(yaw)-2.54*sin(yaw),.086-lift-2.54*slope,2.54*cos(yaw)+x*sin(yaw));
   glow.rotation.x=tilt;glow.rotation.z=-yaw;glow.material.opacity=flareStrength*(.46+.32*night.value)*fade
 }
 graphics.lighting(s,inside);
 const {catcher,contact}=graphics.shade;
 if(contact.visible){contact.material.uniforms.core.value*=fade;contact.material.uniforms.drop.value*=fade}
 if(catcher.visible)catcher.material.opacity*=.5+.5*fade;
 nightLights.nightBeam.value*=fade;
 let snow=0;for(let d=-30;d<=30;d+=10)snow+=snowy(s+d)&&!tunnel(s+d);
 showerFX.frame(s,run);
 flakes.material.uniforms.amount.value=snow/7;flakes.visible=snow>0&&graphics.level>0&&motionLevel>0;
 for(let part of parts)part.visible=part.userData.s<s+(renderer.getPixelRatio()<min(.7,maxRatio*.75)?270:395+further())&&part.userData.s>s-88-170*cine;
 for(const part of parts)if(part.visible&&part.userData.lift)part.userData.lift.update(skyTime.value,motionLevel);
 hud('pedalHint','hidden',run.time>0);
 hud('timer','text',clock(time));hud('speed','text',Math.round(speed*3.6));
 hud('km','text',((run.s-practiceStart)/1000).toFixed(2));hud('bar','width',(run.s-practiceStart)/metres*100+'%');
 hud('needle','dash',(speed*2.45)+' 240');
 hud('route','text',mode==='ready'?world.name:world.district(s));
 const warn=abs(offset)>4.85+out(s,offset),boosting=max(run.boost,run.pad)>0,miss=run.feedbackTime>0,ride=traffic.bus()?.ride,riding=ride>=0&&ride<RIDE;
 // A flight's air time shows for 1.6 s after landing, unless a drift needs the coach.
 const aired=!run.air&&run.airTime>.3&&run.time-landedAt<1.6&&!run.drifting;
 const show=mode==='drive'&&(run.drifting||boosting||warn||miss||aired||riding);
 hud('drift','opacity',show?1:0);
 const remaining=max(0,1.45-run.hold);
 const grade=run.ready?exitGrade(exitBoost(run.peak,turn(run.s))):run.boost>0?run.grade:'';
 const chain=run.chain>1?' ×'+run.chain:'';
 const reward=run.boost>0?grade+' · '+run.boostLength.toFixed(2)+' S'+chain:'';
 hud('coach','text',miss?'✕ '+run.feedback:warn?'STEER BACK':riding?'BUS RIDE':aired?'AIR '+run.airTime.toFixed(1)+' s':boosting?(run.boost>0?reward:'BOOST PAD'):run.ready?'RELEASE · '+grade+' · '+remaining.toFixed(1)+' s':run.charge?'DRIFT':'STEER IN');
 const accent=miss||warn?'#ff8b76':aired||riding||grade==='PERFECT'?'#ffd36e':grade==='GREAT'?'#85ffe4':boosting?'#77dcff':run.ready?'#71ffda':'#ffb857';
 // A miss flashes the full bar in the accent colour, then fades it.
 hud('slip','width',100*(miss?1:riding?1-ride/RIDE:aired?min(1,run.airTime/2):boosting?(run.boost>0?run.boost/(run.boostLength||1.65):run.pad/padTime):run.ready?clamp(remaining/.91):run.charge)+'%');
 hud('slip','opacity',miss?clamp(run.feedbackTime/.8):1);
 hud('slip','background',accent);
 hud('slip','boxShadow','0 0 15px '+accent);
 hud('coach','color',miss?'#ff9d8a':run.ready||boosting||aired||riding?accent:'#fff');
 hud('speed','color',boosting?'#83edff':'');
 hud('shade','boxShadow',boostPower?'inset 0 0 9vw rgba(31,195,255,'+.42*boostPower+')':'');
 // Letterbox bars and a darker edge while a jump is filmed.
 const bars=(11*cine).toFixed(2);
 hud('cinema','boxShadow',cine>.002?'inset 0 '+bars+'vh #000,inset 0 -'+bars+'vh #000,inset 0 0 16vw rgba(8,2,20,'+(.55*cine).toFixed(3)+')':'');
 plume.material.uniforms.carAt.value.copy(car.position).y+=.8;
 upload(marks,['position','mark'],markSent,markIndex,markCount,6);markSent=markIndex;
 upload(smoke,['from','move','look'],puffSent,puffIndex,smokeCount,1);puffSent=puffIndex;
 heightPixels.value=renderer.domElement.height;volume();rushPass(rush,s)
}

let frames=0,budget=0,refresh=1/30,maxRatio=renderer.getPixelRatio();
// Below 28 fps, first drop one graphics level, then lower the pixel ratio.
// Raise the ratio again above 36 fps, or when frames come as fast as the
// screen's measured refresh rate allows. Only retry the chosen level after
// sustained headroom at the size cap. Back off if that proves too expensive.
let headroom=0,retryDelay=0;
function adapt(raw){
 refresh=max(1/240,min(refresh,raw||1));
 frames++;budget+=min(raw,.1);
 if(frames>=60||frames>=8&&budget>.64){
  const ratio=renderer.getPixelRatio(),average=budget/frames;let next=ratio;
  if(graphics.level<graphics.chosen&&ratio>=maxRatio-.01&&average<1/50){
   headroom+=budget;
   if(headroom>=5+retryDelay){
    graphics.restore();headroom=0;retryDelay=min(60,10+retryDelay*2)
   }
  }else headroom=0;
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
  // A ride that ends in the air comes down, and the jump's shot lets go.
  if(run.air){run.vy-=GRAVITY*dt;run.y=outro<1?max(0,run.y+run.vy*dt):0;run.air=run.y>0}
  cinema.amount=outro<1?max(0,cinema.amount-dt*2):0;cinema.slow=1;
  for(let name of ['slip','steer','bank','accel','offset','follow','surge'])run[name]*=exp(-dt*3.2);
  for(let t=dt;t>1e-6;t-=.01)settle(min(.01,t),run,0);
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
   accumulator+=raw*cinema.slow;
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
