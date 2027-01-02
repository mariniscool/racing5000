'use strict';
let mode='ready',run=createDrive(model.id,wallet.parts(model.id)),keys={},held={},last=0,muted=false,music=true;
let crashing=false,crashReason='',accumulator=0;
let outro=0,finishSpeed=0;
function pressed(k){return !!keys[k]}
const metres=practiceEnd-practiceStart;
// Later practice sectors start rolling at a fixed 205 km/h, closer to a
// ranked split. Ranked rides and the first sector always start standing.
const rollingStart=practice&&practiceStart>0?57:0;
const clock=t=>{let n=Math.round(t*100);return [floor(n/6000),floor(n/100)%60,n%100].map(n=>String(n).padStart(2,'0')).join(':').replace(/:(\d\d)$/,'.$1')};
$('length').textContent='/ '+(metres/1000).toFixed(2)+' KM';
function spark(p,x,y,z){
 const j=particle++%sparkCount;
 for(let n=j*6;n<j*6+6;n++){
  particleData.position.setXYZ(n,p.x,p.y,p.z);particleData.velocity0.setXYZ(n,x,y,z);
  particleData.startTime.setX(n,run.time);particleData.tintMode.setX(n,0)
 }
}
function burst(finish,d=run){
 const count=finish?48:8;
 for(let i=0;i<count;i++){
  const side=finish?(i%2?1:-1):Math.sign(d.offset);
  const a=heading(d.s),v=-side*(3+i%11);
  spark(at(d.s,side*(finish?4.8:6.7+out(d.s,side)),finish?2:.38),cos(a)*v,3+i%13,sin(a)*v)
 }
 for(const attr of Object.values(particleData))attr.needsUpdate=true
}
function celebrate(record){
 burst(true);
 if(!audio||muted)return;
 ambience.cheer(record);
 if(!record||!jukebox.sting('win'))(record?[60,64,67,72,79]:[60,64,67]).forEach((key,i)=>note(key,.42,.065,audio.currentTime+i*.095,finishBus))
}
// What a pause does to the car: a drift lets go. A replay does it at the same moment.
function ease(){run.drifting=run.ready=run.handDown=false;run.charge=run.hold=run.slide=run.feedbackTime=0}
function change(m){
 if(replay.on){replay.change(m);return}
 const finishing=m==='finish'&&mode!=='finish',ended=finishing&&contest().level?contest().finish():null;
 // Read now: another tab may have been faster since this page loaded.
 const best=finishing&&!practice&&!ended?soraBoard.best():0;
 const record=ended?ended.won:best>0&&Math.round(run.time*100)<Math.round(best*100);
 // Who beats a friend has won, whatever their own record is.
 const won=finishing&&!ended&&challenge.line?run.time<challenge.line.time-.005:record;
 if(finishing)celebrate(won);
 $('notice').style.color=won?'#ffda78':'';
 if(finishing&&!ended){saveResult(run);bestLine.finish(run)}
 if(finishing)purse.finish([...ended?ended.rewards:soraBoard.rewards(run,record),...career.finish()],run);
 if(m==='pause'){ease();replay.paused();accumulator=0}
 // Keys still held through a pause or a restart drive on; a drift needs a fresh press.
 if(m==='drive')for(const k in held)if(held[k]&&k!=='Space')keys[k]=true;
 if(m==='finish'||m==='crash')replay.ready(m);
 mode=m;frames=budget=0;graphics.settled();
 $('notice').hidden=m==='crash'&&crashing;
 document.body.dataset.state=m;
 $('menu').hidden=m==='drive'||crashing;
 $('switch').hidden=m==='drive'||m==='pause'||crashing;
 $('fastRetry').hidden=!(m==='crash'&&crashing);
 if(m==='crash'&&chase.held){purse.finish([]);$('notice').innerHTML=chase.summary()+payout()}
 else if(m==='crash'){
  const cause=crashReason==='walker'?'Pedestrian':'Oncoming car';
  $('notice').innerHTML='CRASH<small>'+cause+'<br>'+Math.round(run.s-practiceStart)+' m driven'+(purse.total?'<br>'+dollars(purse.total)+' earned':'')+'</small>'
 }else $('notice').innerHTML=m==='pause'?'PAUSED':m==='finish'?(contest().level?contest():soraBoard).summary(run)+payout():'';
 $('start').textContent=(m==='crash'||m==='finish')?'RETRY　❯❯':m==='pause'?'RESUME　❯❯':'START RIDE　❯❯';
 $('pause').textContent=m==='drive'?'Ⅱ':'▶';
 $('pause').ariaLabel=m==='drive'?'Pause':'Drive';
 if(m!=='drive'){clearInput();hud('drift','opacity',0)}
 maps.state();soraBoard.state(m);race.state(m);chase.state(m);driftRun.state(m);cup.state(m);career.state(m);challenge.state(m);volume();
 // The way to play that is on, and its level.
 const now=practice?'practiceBtn':challenge.on?'friendsBtn':career.step?'careerBtn':cup.title?'cupBtn':chase.level?'chaseBtn':driftRun.level?'driftBtn':race.level?'raceBtn':'trialBtn';
 for(const b of $('modes').querySelectorAll('button:not(#garageBtn,#secretBtn)')){
  if(b.id===now)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');
  if(b.id!=='careerBtn')b.lastElementChild.textContent=b.id!==now?'':practice?'Sector '+(practiceIndex+1):cup.title?'Round '+(world.round.index+1):chase.level?police.levels[chase.level].name:race.level?rivals.levels[race.level].name:''
 }
 $('secretBtn').hidden=$('garageBtn').hidden||!!(world.round||world.episode);$('secretBtn').lastElementChild.textContent=secrets.tally;
 // Not made yet when the game starts.
 if(m!=='drive'&&typeof showroom==='object')showroom.refresh()
}
// What a ride earned, under its result, and what that brings within reach.
function payout(){
 if(!purse.total)return '';
 const next=showroom.next,short=next&&shop.cars[next.id]-wallet.money;
 return '<div class="payout"><b>+'+dollars(purse.total)+'</b><span>'+purse.lines.map(([what,n])=>what+' '+dollars(n)).join(' · ')+(next?'<br>'+(short>0?next.name+' '+dollars(short)+' TO GO':'YOU CAN BUY THE '+next.name):'')+'</span></div>'
}
// Puts the car at the start. again: a tape, to drive that very ride again (replay.js): it takes no other
// dice, counts as no new try, pays nothing and leaves the times alone.
function reset(again){
 secrets.reset();crashFX.stop();crashing=false;nitroPull=0;traffic.reset(practiceStart,again?.luck);resetSparks();
 const {car,parts}=again||replay.load();run=createDrive(car,parts);run.s=practiceStart;
 if(!again){soraBoard.reset();bestLine.reset();purse.start(!practice&&!world.hidden,!driftRun.level)}
 race.restart(again);chase.restart(again);driftRun.restart(again);
 gear=shiftEnd=kick=0;headroom=retryDelay=0;graphics.restore();
 accumulator=0;outro=finishSpeed=0;clearInput();
 landedAt=-9;ambience.reset();

 clearTyres();Object.assign(pose,stance());
}
function toggle(){
 // A round of a cup is driven once.
 if(cup.done&&mode!=='drive'&&mode!=='pause'){cup.advance();return}
 if(career.won&&mode!=='drive'&&mode!=='pause'){career.advance();return}
 if(challenge.on&&!challenge.line){challenge.leave();return}
 if(mode==='finish'||mode==='crash')reset();
 if(mode==='drive')change('pause');
 else{change('drive');last=performance.now();if(!muted)sound()}
}
function clearInput(){keys={}}
// A recorded engine, wind and tyre wash; the music is in jukebox.js.
let filter,timbre,finishBus,gear=0,shiftEnd=0,layers=[],busEngine,busLoop;
let audio,speaker,engine,hiss,wind,echo;
function sound(){
 if(!window.AudioContext)return;
 if(!audio){
  const a=audio=new AudioContext();
  // All sound goes through here, so that M silences also what is already playing.
  speaker=a.createGain();speaker.connect(a.destination);
  const gain=()=>{let g=a.createGain();g.gain.value=0;g.connect(speaker);return g};
  engine=gain();hiss=gain();finishBus=gain();
  // The engine is recorded: loops of a real straight six held at known rpm, which
  // volume() cross-fades and re-pitches to the car's rpm. A low-pass filter
  // closes when the throttle lifts.
  filter=a.createBiquadFilter();filter.type='lowpass';
  // Each car's own voice colours the same recording (`voice` in car.js); the coupé's is flat.
  timbre=a.createBiquadFilter();timbre.type='peaking';timbre.Q.value=.8;timbre.gain.value=0;filter.connect(timbre).connect(engine);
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
  ambience.begin(a)
 }
 audio.resume()
}
function note(key,length,amp,t,bus){
   // The signs of the game are not part of a replay.
   if(replay.on)return;
   const a=audio;
   const tone=a.createOscillator(),gain=a.createGain();
   tone.frequency.value=440*2**((key-69)/12);
   gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(amp,t+.09);
   gain.gain.exponentialRampToValueAtTime(.0001,t+length);
   tone.connect(gain).connect(bus);tone.start(t);tone.stop(t+length+.03)
  }
// Six gears: each revs to 7000 rpm before the next one drops it, so the engine still
// climbs and shifts on the last stretch to the top speed. The top gear holds about
// 5300 rpm at the coupé's 252 km/h cruise, and as much at the top speed of any other car.
function enginePitch(speed){
 speed*=handling.coupe.top/handling[model.id].top;
 const tops=[14,24,35,46,57,97],gear=tops.findIndex((v,i)=>speed<v||i===5);
 return {gear,rpm:900+6100*speed/tops[gear]}
}
function volume(){
 if(!audio)return;
 // A camera of a replay may hear the car from afar.
 const t=audio.currentTime,active=mode==='drive'&&!muted&&!replay.still,d=run,{gain:far,pitch:shift}=replay.on?replay.ear:{gain:1,pitch:1};
 speaker.gain.setTargetAtTime(muted?0:1,t,.01);
 fxBus.gain.setTargetAtTime(active?far:scenes.on&&!muted?1:0,t,.017);
 tyreSound(d,t);boostSound(d,nitroPull,t);
 // Off the ground the wheels spin free and the engine flares under throttle.
 const pitch=enginePitch(d.speed),gas=pressed('KeyW')||pressed('ArrowUp'),[key,hz,colour]=model.voice,rpm=key*pitch.rpm*(1+nitroPull*.1+(d.air&&gas?.12:0));
 timbre.frequency.setTargetAtTime(hz,t,.05);timbre.gain.setTargetAtTime(colour,t,.05);
 if(active&&pitch.gear>gear)shiftEnd=t+.07;
 gear=pitch.gear;
 // Each loop plays at rpm/its rpm; the two nearest the rpm share the sound.
 layers.forEach((layer,i)=>{
  const next=layers[rpm>layer.rpm?i+1:i-1],x=next?Math.log(rpm/layer.rpm)/Math.log(next.rpm/layer.rpm):0;
  layer.gain.gain.setTargetAtTime(cos(clamp(x)*PI/2),t,.04);
  layer.source?.playbackRate.setTargetAtTime(rpm/layer.rpm*shift,t,.03)
 });
 filter.frequency.setTargetAtTime(gas||nitroPull>.1?9000:1500,t,.07);
 engine.gain.setTargetAtTime(active?far*(t<shiftEnd?.35:1)*(gas?.6:.45):0,t,.016);
 const bus=traffic.bus(),near=bus?clamp(1-abs(bus.s-d.s)/90):0;
 busEngine.gain.setTargetAtTime(active?.5*near*near:0,t,.1);
 busLoop?.playbackRate.setTargetAtTime(.8+.2*(bus?bus.v:BUS)/BUS,t,.1);
 finishBus.gain.setTargetAtTime(mode==='finish'&&!muted?1:0,t,.01);
 wind.frequency.setTargetAtTime(480+d.speed*12+900*rushing(d)+abs(d.slip)*1850,t,.1);
 hiss.gain.setTargetAtTime(active?far*far*(nitroPull*.084+d.speed*.00073+.055*rushing(d)+abs(d.slip)*.1+d.impact*.14):0,t,.09);
 race.sound(t,active);chase.sound(t,active);passBy(d,active);
 echo.gain.setTargetAtTime(active&&tunnel(d.s)?.38*gloom(d.s):0,t,.14);
 ambience.frame(d,t);jukebox.frame(t)
}

// How much sea the road runs along, none in tunnels without a view of it.
const shore=s=>tunnel(s)&&!openSide(s)?0:world.surf(s);

// Visual weight transfer, never read by the simulation. The body swings into a
// drift ahead of the simulated slip angle (a spring on the slip plus a share
// of its rate), overshoots a touch and fishtails as it straightens. It rolls
// out of bends with the lateral load, more while sliding, and pitches with
// throttle and brake. The front wheels steer, and while the rear slides they
// turn toward where the car is going. Off ramps the body follows the deck and
// then the flight path (nose up off the lip, down coming down), the wheels
// hang, and a landing sinks the body on its springs. lift follows the height
// above the road smoothly, for the camera.
const stance=()=>({yaw:0,yawRate:0,roll:0,rollRate:0,pitch:0,pitchRate:0,slip:0,wheel:0,air:0,airRate:0,droop:0,heave:0,heaveRate:0,lift:0,liftRate:0}),pose=stance();
function settle(dt,d,k,p=pose){
 const pull=(x,v,to,w,z)=>v+(w*w*(to-x)-2*z*w*v)*dt;
 const lead=d.slip+.17*(d.slip-p.slip)/dt;p.slip=d.slip;
 p.yawRate=pull(p.yaw,p.yawRate,lead,16,.48);p.yaw=clamp(p.yaw+p.yawRate*dt,-.8,.8);
 // Lateral load v²k/31 (k turns over 31 m); a positive roll lowers the left side.
 const load=d.air?0:d.speed*d.speed*k/31;
 p.rollRate=pull(p.roll,p.rollRate,clamp(load*.0031+d.slide*Math.sign(d.slip)*.02,-.075,.075),9,.32);p.roll+=p.rollRate*dt;
 p.pitchRate=pull(p.pitch,p.pitchRate,d.accel*.0012,11,.38);p.pitch+=p.pitchRate*dt;
 p.wheel=mix(d.steer*.3,clamp(-p.yaw*.9,-.55,.55),clamp(d.slide*1.25));
 p.airRate=pull(p.air,p.airRate,Math.atan2(d.vy,max(d.speed,1))*(d.air?1.3:1),d.air?6:30,d.air?.8:.7);p.air+=p.airRate*dt;
 p.droop+=((d.air?.08:0)-p.droop)*min(1,dt*(d.air?6:30));
 p.heaveRate=pull(p.heave,p.heaveRate,0,14,.3);p.heave+=p.heaveRate*dt;
 p.liftRate=pull(p.lift,p.liftRate,d.y,5,1);p.lift+=p.liftRate*dt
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
 uniforms:{seconds:skyTime,dye:driftRun.dye},transparent:true,side:T.DoubleSide,depthWrite:false,
 polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4,
 vertexShader:`attribute vec4 mark;uniform float seconds;varying vec3 m;varying float age;
 void main(){age=seconds-mark.x;m=vec3(mark.yz,mark.w*step(mark.x,seconds)*(1.-smoothstep(7.,15.,seconds-mark.x)));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform vec4 dye;varying vec3 m;varying float age;
 void main(){
  float edge=smoothstep(0.,.2,m.y)*(1.-smoothstep(.8,1.,m.y)),tread=.8+.2*sin(m.y*37.7),wear=.74+.26*sin(m.x*1.9+3.*sin(m.x*.37));
  // Behind a chain of a drift run the rubber glows for a moment.
  float hot=dye.w*exp(-6.*max(age,0.));
  gl_FragColor=vec4(mix(vec3(.006,.005,.007),dye.rgb*2.2,hot),mix(.72*wear*tread,.95,hot)*m.z*edge);
  if(dye.w>0.){
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }
 }`
}),scene);
lines.frustumCulled=false;
// Tyre smoke: soft puffs that leave the sliding tyres with a share of the car's
// speed, slow down, swell and rise, lit like the world by the sky, the lamps and
// the sun (wrapped: light passes through smoke) and glowing where they stand in
// front of it. One instanced quad per puff; dead puffs leave the view in
// the vertex shader.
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
 uniforms:{seconds:skyTime,puff:{value:puffMap},carAt:{value:V()},dye:driftRun.dye,tone:{value:V()}},
 vertexShader:`#include <air>
 attribute vec4 from,move;attribute vec3 look;uniform float seconds;uniform vec3 carAt;
 varying vec2 uv0,corner,spin,screen,hero;varying vec3 ray,sunView,upView,shine,glow;varying float alpha,front,lift,soot;
 void main(){
  float life=1.1+.9*fract(move.w*7.31),t=seconds-from.w,age=t/life;
  if(t<0.||age>=1.){gl_Position=vec4(0.,0.,2.,1.);return;}
  // The wake carries a puff along at first; drag slows it while it swells.
  float a=move.w*6.283+(move.w-.5)*1.4*t,r=look.x*(.3+.7*(1.-exp(-4.5*t)));
  vec3 p=from.xyz+move.xyz*(1.-exp(-1.5*t))/1.5+vec3(.5*sin(move.w*40.+t),.9,.5*cos(move.w*29.+t))*.5*t*t/(1.+.5*t);
  spin=vec2(cos(a),sin(a));corner=mat2(spin,-spin.y,spin.x)*position.xy;
  vec4 v=viewMatrix*vec4(p,1.);v.xy+=corner*r;
  uv0=position.xy*.5+.5;ray=p-cameraPosition;
  // Height above the road (its slope look.z where the puff left the tyre), so
  // the quad fades out where it would cut into the asphalt with a hard edge.
  lift=p.y+r*(corner.x*viewMatrix[1][0]+corner.y*viewMatrix[1][1])-from.y+.155-look.z*length(move.xz)*(1.-exp(-1.5*t))/1.5;
  sunView=(viewMatrix*vec4(sunWay,0.)).xyz;upView=viewMatrix[1].xyz;
  shine=sunTint*sunShade(ray,vec3(0.,1.,0.))*(1.-airState.x);glow=glowLight(ray,vec3(0.,1.,0.));
  // Puffs fade in, thin out as they swell, and never fill the lens.
  // Less than nothing in look.y is black smoke, from something that burns.
  soot=step(look.y,-.001);alpha=abs(look.y)*smoothstep(0.,.08,age)*pow(1.-age,1.5)*smoothstep(.4,2.6,-v.z);
  // An invisible puff at the lens would still shade the whole screen.
  if(alpha<.003){gl_Position=vec4(0.,0.,2.,1.);return;}
  // Smoke between the lens and the car thins over the car's place on screen.
  vec4 c=viewMatrix*vec4(carAt,1.),cc=projectionMatrix*c;
  gl_Position=projectionMatrix*v;
  screen=gl_Position.xy/gl_Position.w*vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.3);hero=cc.xy/cc.w*vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.3);
  front=smoothstep(-.5,1.5,v.z-c.z);
 }`,
 fragmentShader:`#include <air>
 uniform sampler2D puff;uniform vec4 dye;uniform vec3 tone;
 varying vec2 uv0,corner,spin,screen,hero;varying vec3 ray,sunView,upView,shine,glow;varying float alpha,front,lift,soot;
 void main(){
  vec4 tex=texture2D(puff,uv0);float a=tex.a*alpha*smoothstep(0.,.45,lift)*mix(1.,.28+.72*smoothstep(.16,.46,distance(screen,hero)),front);
  if(a<.004)discard;
  // The lumps' normals turn with the quad; light wraps round them (light
  // passes through smoke), thin edges glow toward it.
  vec2 q=tex.xy*2.-1.;vec3 n=normalize(vec3(spin.x*q.x-spin.y*q.y,spin.y*q.x+spin.x*q.y,tex.z*2.-1.)+vec3(corner*.35,0.));
  vec3 c=tone*(mix(groundLight,skyLight,.5+.5*dot(n,upView))*(1.-.88*airState.x)+shine*max(.4+.6*dot(n,sunView),0.)+glow)*.318;
  c+=shine*(.05+.12*(1.-tex.a))*pow(max(dot(normalize(ray),sunWay),0.),5.);
  // In a drift run the smoke glows in the colour of the multiplier.
  c=mix(c,dye.rgb*(.3+.75*dot(c,vec3(.33))),.85*dye.w);
  gl_FragColor=vec4(haze(c*(1.-.86*soot),ray),a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));
plume.frustumCulled=false;plume.renderOrder=2;scene.add(plume);
const heightPixels={value:1};
let markIndex=0,markSent=0,puffIndex=0,puffSent=0;
const markEdge=[new Float32Array(9),new Float32Array(9)],markNext=new Float32Array(9),markLive=[false,false],puffDue=[0,0],dustDue=[0,0];
// Uploads the ring buffer entries written since the last frame (one or two ranges).
function upload(geo,names,from,to,size,per){
 if(to===from)return;
 const n=min(to-from,size),start=(to-n)%size,parts=start+n>size?[[start,size-start],[0,start+n-size]]:[[start,n]];
 for(const name of names){const a=geo.attributes[name];for(const [s,c] of parts)a.addUpdateRange(s*per*a.itemSize,c*per*a.itemSize);a.needsUpdate=true}
}
function clearTyres(){
 marks.attributes.mark.array.fill(0);smoke.attributes.from.array.fill(-1e4);
 for(const a of [marks.attributes.mark,smoke.attributes.from]){a.clearUpdateRanges();a.needsUpdate=true}
 markIndex=markSent=puffIndex=puffSent=0;markLive.fill(false);puffDue.fill(0);dustDue.fill(0)
}
// Snowfall in Snow Peak above LOW: flakes in a 60 m box that follows the
// camera, falling and swaying with the clock, thinning toward the edge of the
// snow and out of tunnels. They are drawn only while there is snow to show.
const flakes=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(Array.from({length:4500},(_,i)=>dr()*(i%3===1?24:60)),3)),new T.ShaderMaterial({
 uniforms:{clock:skyTime,pixels:heightPixels,amount:{value:0}},transparent:true,depthWrite:false,
 vertexShader:`uniform float clock,pixels,amount;varying float a;
 void main(){
  float size=fract(position.z*.71),gust=sin(.48*clock+position.x*.035);
  vec3 q=position+vec3(1.6*sin(position.y*.7+clock*.8)+3.*gust,-(1.7+1.4*size)*clock,1.6*cos(position.x*.6+clock*.7));
  vec3 p=cameraPosition+mod(q-cameraPosition+vec3(30,8,30),vec3(60,24,60))-vec3(30,8,30);
  vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
  gl_PointSize=clamp(pixels*projectionMatrix[1][1]*(.04+.06*size)/max(.2,-v.z),1.,10.);
  a=amount*smoothstep(1.5,4.,-v.z)*(1.-smoothstep(18.,30.,-v.z));
 }`,
 fragmentShader:`#include <air>
 varying float a;void main(){vec2 p=gl_PointCoord*2.-1.;gl_FragColor=vec4(skyLight*.7+sunTint*.12+.05,a*max(0.,1.-dot(p,p)));}`
}));
flakes.frustumCulled=false;flakes.renderOrder=2;flakes.visible=false;scene.add(flakes);
// The rear tyres' contact points follow the body's pose; they lay the marks
// and smoke, and a short burnout as the car pulls away.
function tyres(dt,d){
 if(d.air||d.y>ROOF-.5){markLive.fill(false);return}
 const yaw=pose.yaw,h=heading(d.s),slide=d.speed>12?clamp((abs(yaw)-.14)/.38)*(d.drifting?1:.25):0;
 // Tyres that let go in a bend taken too fast smoke before they lose it.
 const amount=d.wreck?0:max(slide,min(1,8*d.skid),d.speed<10&&d.time<2.5&&(pressed('KeyW')||pressed('ArrowUp'))?.5:0);
 // Sand and powder snow on the road fly up behind the wheels, and dye the smoke.
 const sandy=min(1,showerFX.amid(world.sand,d.s)),dust=tunnel(d.s)||d.speed<9?0:max(sandy,snowy(d.s)?.8:0)*clamp(d.speed/45);
 plume.material.uniforms.tone.value.set(.84,.82-.2*sandy,.86-.45*sandy);
 const f=Math.random,out=yaw>0?-1:1,fx=sin(h),fz=-cos(h),rx=cos(h),rz=sin(h),i0=floor(d.s),slope=(centers[i0+2].y-centers[i0-2].y)/4;
 const {track,axles}=model.shape.fit,wide=track+.04,rear=axles[1]+.01;
 for(let j=0;j<2;j++){
  const side=j?1:-1,p=at(d.s-side*wide*sin(yaw)-rear*cos(yaw),d.offset+side*wide*cos(yaw)-rear*sin(yaw),.035+d.y);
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
  dustDue[j]+=graphics.level?dt*dust*(.3*d.speed+6):0;
  for(;dustDue[j]>=1;dustDue[j]--){
   const i=puffIndex++%smokeCount,a=smoke.attributes,forward=d.speed*(.5+.25*f()),aside=side*(.4+2.2*f());
   a.from.setXYZW(i,p.x+(f()-.5)*.4,p.y+.12,p.z+(f()-.5)*.4,d.time);
   a.move.setXYZW(i,fx*forward+rx*aside,.5+1.5*f(),fz*forward+rz*aside,f());
   a.look.setXYZ(i,1+1.5*f(),(.34+.36*f())*dust,slope)
  }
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
const ground=(s,o)=>onDetour(s)?0:max(stunt(s,o),traffic.roof(s,o));
function step(dt){
 replay.step();
 const rules=contest();
 if(rules.level){if(!rules.started(dt))return}
 else if(run.time===0&&!pressed('KeyW')&&!pressed('ArrowUp'))return;
 // On the bus's roof the car just goes along. Space held through the ride
 // needs a fresh press to drift, as after a pause.
 // Nor does somebody drive who is being arrested: the car brakes.
 const riding=traffic.bus()?.ride>=0&&traffic.bus().ride<RIDE||chase.held;
 if(riding)keys.Space=false;
 const input=riding?0:(world.mirrored?-1:1)*(Number(pressed('KeyD')||pressed('ArrowRight'))-Number(pressed('KeyA')||pressed('ArrowLeft')));
 const brake=chase.held||!riding&&(pressed('KeyS')||pressed('ArrowDown'));
 const wasReady=run.ready,boosts=run.boosts,bumps=run.bumps,pad=run.pad,feedback=run.feedbackTime,parked=run.time===0,gas=!riding&&(pressed('KeyW')||pressed('ArrowUp'));
 const slid=run.drifting,air=run.air,s0=run.s,o0=run.offset,y0=run.y,wrecks=run.wrecks,v0=run.speed;
 if(parked&&rollingStart&&run.s===practiceStart&&gas&&!brake)run.speed=max(run.speed,rollingStart);
 driveStep(run,dt,input,brake,pressed('Space'),turn(run.s),practiceEnd,gas,ground,roadAt(run.s));purse.step(run,slid,boosts,run.s-s0);exhaust(run,dt,gas);
 secrets.step(run,s0,dt);
 if(run.air&&!air)takeoff();else if(air&&!run.air)touchdown();
 // The clock starts when the car leaves its start, also for later sectors.
 if(parked&&run.s===practiceStart&&!run.speed)run.time=0;
 if(rules.level)rules.keepTime(run,dt,s0);
 for(let w of wheels)w.rotation.x=(w.rotation.x-run.speed*dt/model.shape.fit.radius)%(2*PI);
 settle(dt,run,turn(run.s));
 // Nobody runs into a car that has just crashed, until it is up to speed and clear.
 if(run.safe&&run.safe<.1&&(rules.level?rules:traffic).near(run))run.safe=.1;
 const collision=rules.level?rules.tick(run,dt,s0):traffic.tick(run.safe||detour?{...run,offset:99}:run,dt);
 if(collision==='busted'){crashFX.stop();change('crash');return}
 if(run.wrecks>wrecks)crashFX.begin('wall',v0,run);
 if(crashFX.wall)crashFX.advance(dt);
 if(collision){
  crashReason=collision;crashFX.begin(collision,run.speed);crashing=true;
  run.boost=run.pad=run.speed=run.y=run.vy=0;run.air=false;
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
 if(run.boosts>boosts||run.pad>pad){kick=1;pose.pitchRate+=.35;effectSound(true,run.boosts===boosts)}
 if(run.bumps>bumps){run.chain=0;bump()}
 else if(run.impact===1){burst(false);bonk(.12);ambience.scrape(Math.sign(run.offset))}
 else if(run.feedbackTime>feedback)bonk();
 tyres(dt,run);shower(run,dt);
 if(!rules.level&&!replay.on)soraBoard.progress(run);
 if(!rules.level&&(!replay.on||replay.fresh))bestLine.sample(run,s0,o0,y0,dt,boosts);
 if(run.s>=practiceEnd){finishSpeed=run.speed;change('finish')}
}
// A bump into a car: a thump and sparks where the two met, and a jolt.
function bump(){
 const b=(contest().level?contest():traffic).bumped(),a=heading(b.s);
 thump(.45);ambience.scrape(-b.side,.7);pose.rollRate+=.8*b.side;pose.heaveRate-=.6;
 for(let i=0;i<12;i++){
  const v=-b.side*(2+i%5),up=2+i%4,ahead=run.speed*(.5+.05*(i%6));
  spark(at(b.s,b.offset,.45),cos(a)*v+sin(a)*ahead,up,sin(a)*v-cos(a)*ahead)
 }
 for(const attr of Object.values(particleData))attr.needsUpdate=true
}
// How long a pad boosts (s), and when the last jump came down.
const padTime=1.4;
let landedAt=-9;
const smoothstep=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
// Jumps. At take-off the flight is foreseen to its landing on the same surface.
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
 // Off the bus ramp with 0.6 m to spare over the roof, the bus is aimed at the
 // landing.
 const onto=abs(run.s-busJump)<9&&run.y+run.vy**2/2/GRAVITY>ROOF+.6&&foresee(true);
 if(onto)traffic.aim(...onto);
 // Neither a hop nor driving off the bus's nose sounds like a jump.
 if(run.y<ROOF-.5&&(onto||foresee(false))[1]>.45)liftoff()
}
// Landing: a thump, sparks off the underbody and dust at the wheels by how
// hard the car came down, and the body sinks on its springs.
function touchdown(){
 const k=run.landing,a=heading(run.s),f=Math.random,n=Math.round(26*k);
 landedAt=run.time;pose.heaveRate-=2*k;
 if(k>.1)thump(k);
 for(let i=0;i<n;i++){
  const side=i%2?1:-1,v=side*(1+i%5),ahead=run.speed*(.4+.05*(i%7));
  spark(at(run.s-.5*(i%4),run.offset+side*.55,.1+run.y),cos(a)*v+sin(a)*ahead,1+i%4,sin(a)*v-cos(a)*ahead)
 }
 if(n)for(const attr of Object.values(particleData))attr.needsUpdate=true;
 const i0=floor(run.s),slope=(centers[i0+2].y-centers[i0-2].y)/4,u=smoke.attributes,{track,axles}=model.shape.fit;
 for(let w=0;w<4;w++){
  const side=w%2?1:-1,p=at(run.s-axles[w<2?0:1],run.offset+side*(track+.05),.155+run.y),i=puffIndex++%smokeCount,ahead=run.speed*(.7+.1*f()),out=side*(1.5+2*f());
  u.from.setXYZW(i,p.x,p.y,p.z,run.time);
  u.move.setXYZW(i,sin(a)*ahead+cos(a)*out,.5+.6*f(),-cos(a)*ahead+sin(a)*out,f());
  u.look.setXYZ(i,1.8+1.2*f(),.5*k,slope)
 }
}
// Blur the edges of the rendered frame: a little at speed, more during nitro. The HUD stays in the DOM.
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
    float rim=smoothstep(.2,.62,length(ray));
    float clearCar=smoothstep(.125,.22,length((coord-hero)*vec2(aspect,1.35)));
    float strength=rim*clearCar*amount;
    vec3 base=texture2D(frame,coord).rgb;
    if(strength<.005){gl_FragColor=vec4(base,1.);return;}
    vec3 trail=vec3(0.);
    for(int i=0;i<10;i++){
     if(i>=samples)break;
     float t=float(i)/float(samples-1);
     vec3 col=texture2D(frame,coord-ray*strength*t*.085).rgb;
     trail+=col*(1.+.38*smoothstep(.64,1.,max(col.r,col.b)));
    }
    vec3 rgb=mix(base,trail/float(samples),min(.88,strength*1.35));
    gl_FragColor=vec4(rgb+vec3(.006,.021,.033)*strength,1.);
   }`
 });
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),mat);plane.frustumCulled=false;layer.add(plane);
 const zero=new T.Vector2();
 return function(amount,s){
  graphics.render();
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
  uniforms.samples.value=amount<.45||renderer.getPixelRatio()<maxRatio*.84?5:10;
  uniforms.aspect.value=camera.aspect;
  uniforms.amount.value=amount;
  renderer.render(layer,lens)
 }
})();
let nitroPull=0,kick=0;
// How fast it is to look at and to hear, without a boost: 0 up to 110 km/h, 1 at the
// coupé's top speed. Drives the asphalt's streaks, the wind and the blur at the edges.
const rushing=d=>smoothstep(30,handling.coupe.top,d.speed);

// HUD values are only written to the DOM when they change.
const hudShown={};
function hud(id,prop,value){
 const shown=hudShown[id]??=({});
 if(shown[prop]===value)return;
 shown[prop]=value;const e=$(id);
 if(prop==='text')e.textContent=value;else if(prop==='hidden')e.hidden=value;
 else e.style[prop]=value
}
// The ranked car follows its centre. Render the four contact patches
// separately, without feeding suspension or camera data back into driveStep.
function chassisAngle(d,under,slope){
 // Ease out of the dive as the surface approaches. The bus roof is flat.
 const deckAngle=Math.atan(slope),travel=d.air&&d.vy>0?1:smoothstep(0,.8,d.y-under);
 return mix(deckAngle+clamp(pose.air-deckAngle,-.035,.035),pose.air,travel)
}
function wheelHeight(d,x,z,localZ,angle,under,slope){
 const {radius}=model.shape.fit,free=-pose.droop-localZ*sin(angle);
 if(d.air&&d.y-under>.8)return radius+free;
 // The leading wheel can pass the lip before the centre takes off.
 // Keep the lip tangent there instead of snapping to the lower road.
 const deck=stunt(d.s-z,d.offset+x),plane=under-z*slope;
 const surface=under===ROOF||abs(deck-plane)>.33?plane:deck;
 const contact=surface-d.y;
 return radius+(d.air?max(contact,free):clamp(contact,free-.13,free+.13))
}
function draw(){
 // Not while the garage has the car and the sun (showroom.js).
 if(typeof showroom==='object'&&showroom.open)return showroom.draw();
 if(typeof podium==='object'&&podium.open)return podium.draw();
 if(scenes.indoors)return scenes.draw();
 const {speed,offset,time,follow,surge}=run;
 const endEase=.5-.5*cos(PI*outro);
 const s=run.s+finishSpeed*.73*(1-(1-outro)**3);
 stream(s);along(null,()=>traffic.draw(run,secrets.beyond));race.draw();chase.draw();driftRun.draw();bestLine.frame(run,mode==='drive'&&!contest().level&&!replay.on);skyTime.value=time+scenes.clock+2.19*outro+(crashFX.wall?0:crashFX.age);ghost.draw();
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
  w.userData.spokes.visible=spin<1;w.userData.blur.visible=spin>0;w.userData.blur.material.opacity=.92*spin
 }
 // The dark under the car and the glow of its tail lights lie on the surface
 // below it (a ramp deck or the road); with height they shrink and fade, but a
 // soft shadow stays to show the height.
 const tilt=Math.atan(slope)-PI/2,fade=1/(1+.3*lift);
 const {contact}=graphics.shade;
 contact.position.y=.05-lift;contact.rotation.set(tilt,0,-yaw);contact.scale.setScalar(1-.35*(1-fade));contact.material.uniforms.core.value=fade;
 const braking=chase.held||pressed('ArrowDown')||pressed('KeyS');
 for(let f of tail)f.material.opacity=braking?1:.76;
 red.color.set(braking?0xff555a:0xff114c);
 // A calm chase camera that looks down the route. With speed it widens and comes
 // lower and closer, so the car stays as large while the road runs past faster; a
 // boost widens it 6 degrees more. It stays level and never shakes, swings or cuts
 // away; how fast a boost is shows round it.
 boostVisual(run,nitroPull,tilt,lift);
 const driving=mode==='drive';
 const fast=clamp(surge),wide=clamp(camera.aspect-.55);
 // Rise gradually on the approach to a broad junction so the driver
 // can see the crossing over the roof. Keep the view level throughout.
 let rise=0;
 if(!reduceMotion)for(const [a,b] of junctions)rise=max(rise,smoothstep(a-132,a,s)*(1-smoothstep(b-18,b+108,s)));
 const back=7.05+rise*2.4-.7*fast+max(0,1-camera.aspect)*4-1.11*endEase;
 camera.position.copy(at(s-back,follow+wide*4.25*endEase,2+rise*2.82-.12*fast-.89*endEase+.8*pose.lift)).add(secrets.jolt.eye);
 camera.lookAt(at(s+9+4*fast,offset*.76,.48-.44*rise+.09*fast+.55*pose.lift).add(secrets.jolt.look).lerp(at(s,offset,1.22),endEase));
 camera.fov=55+13*fast+6*nitroPull+19*clamp((1.3-camera.aspect)*1.6);
 if(mode==='crash'&&!chase.held||crashFX.wall)crashFX.animate(run);
 if(scenes.on)scenes.aim(s);else if(photo.on)photo.aim();else if(replay.on)replay.aim(s);
 camera.updateProjectionMatrix();sky.position.copy(camera.position);along(null,()=>terrain.frame(camera.position));forest.frame(camera.position);
 let inside=0;
 for(const t of tunnelRanges)
   inside+=gloom(t[0])*clamp((s-t[0]+6)/12)*clamp((t[1]-s+6)/12);
 if(detour)inside=detour.inside(s);
 const flareStrength=braking?1:.42;
 roadUniforms.brakes.value.w=car.visible&&tail[0].visible?flareStrength*fade:0;
 const reach=model.shape.tail[2]+.85;
 tailGlow.position.set(-reach*sin(yaw),.086-lift-reach*slope,reach*cos(yaw));
 tailGlow.rotation.set(tilt,0,-yaw);
 underglow.position.y=.045-lift;underglow.rotation.set(tilt,0,-yaw);underglow.material.uniforms.power.value=fade*(.45+1.05*max(night.value,min(1,inside)));
 // How far the road shows, and where it dissolves (materials.js).
 const sight=renderer.getPixelRatio()<min(.7,maxRatio*.75)?270:395+further();air.airState.value.y=sight;
 graphics.lighting(s,inside);sift();
 let snow=0;for(let d=-30;d<=30;d+=10)snow+=snowy(s+d)&&!tunnel(s+d);
 showerFX.frame(s,run);
 flakes.material.uniforms.amount.value=snow/7;flakes.visible=snow>0&&graphics.level>0;
 for(let part of parts)part.visible=part.userData.s<s+sight&&part.userData.s>s-(roaming()?sight:88);
 secrets.draw(s);
 for(const part of parts)if(part.visible&&part.userData.lift)part.userData.lift.update(skyTime.value);
 hud('pedalHint','hidden',run.time>0);
 hud('timer','text',clock(time));
 hud('earned','text',mode!=='finish'&&purse.total?'+'+dollars(purse.total):'');
 const driven=max(0,run.s-practiceStart);
 hud('km','text',(driven/1000).toFixed(2));hud('bar','width',driven/metres*100+'%');
 hud('route','text',mode==='ready'?world.name:detour?detour.name+(s>=detour.start?' · '+secrets.hits+'/3':''):world.district(max(0,s)));
 const warn=abs(offset)>4.85+out(s,offset)&&!roadAt(s).paved,boosting=max(run.boost,run.pad)>0,miss=run.feedbackTime>0,ride=traffic.bus()?.ride,riding=ride>=0&&ride<RIDE;
 // A flight's air time shows for 1.6 s after landing, unless a drift needs the coach.
 const aired=!run.air&&run.airTime>.3&&run.time-landedAt<1.6&&!run.drifting;
 const show=mode==='drive'&&(run.drifting||boosting||warn||miss||aired||riding);
 hud('drift','opacity',show?1:0);
 const remaining=max(0,1.45-run.hold);
 const grade=run.ready?exitGrade(exitBoost(run.peak,turn(run.s))):run.boost>0?run.grade:'';
 const chain=run.chain>1?' ×'+run.chain:'';
 const reward=run.boost>0?grade+' · '+run.boostLength.toFixed(2)+' S'+chain+(purse.last?' · +'+dollars(purse.last):''):'';
 hud('coach','text',miss?'✕ '+run.feedback:warn?'STEER BACK':riding?'BUS RIDE':aired?'AIR '+run.airTime.toFixed(1)+' s':boosting?(run.boost>0?reward:'BOOST PAD'):run.ready?'RELEASE · '+grade+' · '+remaining.toFixed(1)+' s':driftRun.text||(run.charge?'DRIFT':'STEER IN'));
 const accent=miss||warn?'#ff8b76':aired||riding||grade==='PERFECT'?'#ffd36e':grade==='GREAT'?'#85ffe4':boosting?'#77dcff':run.ready?'#71ffda':'#ffb857';
 // A miss flashes the full bar in the accent colour, then fades it.
 hud('slip','width',100*(miss?1:riding?1-ride/RIDE:aired?min(1,run.airTime/2):boosting?(run.boost>0?run.boost/(run.boostLength||1.65):run.pad/padTime):run.ready?clamp(remaining/.91):run.charge||driftRun.angle)+'%');
 hud('slip','opacity',miss?clamp(run.feedbackTime/.8):1);
 hud('slip','background',accent);
 hud('slip','boxShadow','0 0 15px '+accent);
 hud('coach','color',miss?'#ff9d8a':run.ready||boosting||aired||riding?accent:'#fff');
 drawDial(run,boosting);career.draw();
 plume.material.uniforms.carAt.value.copy(car.position).y+=.8;
 upload(marks,['position','mark'],markSent,markIndex,markCount,6);markSent=markIndex;
 upload(smoke,['from','move','look'],puffSent,puffIndex,smokeCount,1);puffSent=puffIndex;
 heightPixels.value=renderer.domElement.height;volume();roadUniforms.rush.value=rushing(run);rushPass(driving&&(!roaming()||replay.follows&&!photo.on)?max(nitroPull,graphics.level?.42*rushing(run):0):0,s);
 if(driving&&chase.level&&!replay.on)graphics.rear(chase.root,$('mirror'))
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
// What goes on after a ride, in the ride and in its replay: a crash burns out, and the car rolls out
// behind the line. False when nothing does any more.
function after(dt){
 if(mode==='crash'&&crashing){
  crashing=crashFX.advance(dt);
  if(!crashing)change('crash');
  return true
 }
 if(mode==='finish'&&outro<1){
  outro=reduceMotion?1:min(1,outro+dt/2.19);
  run.speed=finishSpeed*(1-outro)**2;
  // A ride that ends in the air comes down, and a boost lets go.
  if(run.air){run.vy-=GRAVITY*dt;run.y=outro<1?max(0,run.y+run.vy*dt):0;run.air=run.y>0}
  nitroPull*=exp(-dt*3.2);
  if(contest().level)contest().rollOut(dt,run.s+finishSpeed*.73*(1-(1-outro)**3),run.speed);
  for(let name of ['slip','steer','accel','offset','follow','surge'])run[name]*=exp(-dt*3.2);
  for(let t=dt;t>1e-6;t-=.01)settle(min(.01,t),run,0);
  for(let w of wheels)w.rotation.x-=run.speed*dt/model.shape.fit.radius;
  return true
 }
 // Round a car that was caught the police stay, while the camera comes round it.
 if(mode==='crash'&&chase.held&&outro<1){outro=reduceMotion?1:min(1,outro+dt/3.4);chase.rollOut(dt,run.s,0);return true}
 return false
}
function tick(now){
 let raw=max(0,(now-last)/1000);
 // A graphics level change compiles shaders in the frame after it; that
 // delay is neither a hitch to pause for nor a slow frame.
 if(!graphics.settled())raw=min(raw,1/30);
 last=now;
 if(photo.on)photo.frame(min(.15,raw));
 else if(replay.on)replay.frame(min(.15,raw));
 else if(after(min(.15,raw)))draw();
 else if(mode==='drive'){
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
onresize=()=>{resize();maxRatio=renderer.getPixelRatio();graphics.shade.resize();draw()};
// A new graphics level brings its own size cap. Keep any adaptive reduction
// in proportion, so a slow device doesn't jump back to full size.
graphics.onLevel=()=>{
 const scale=renderer.getPixelRatio()/maxRatio;
 maxRatio=screenRatio();renderer.setPixelRatio(min(maxRatio,maxRatio*scale))
};
for(const [game,key,{levels}] of [[race,'race',rivals],[chase,'chase',police],[driftRun,'drift',driftRun]]){const n=Number(routeParams.get(key));game.choose(levels[n]&&!(world.round||world.episode)?n:0)}
cup.enter();career.enter();challenge.enter();
reset();change('ready');draw();
// The textures are there now (materials.js).
addEventListener('load',()=>{draw();$('loader').remove()});
requestAnimationFrame(()=>{draw();requestAnimationFrame(tick)});
