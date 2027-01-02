// Game loop, HUD and audio cue regressions (play.js, crash.js).
// tick() is driven with synthetic timestamps; requestAnimationFrame is
// stubbed meanwhile so the real loop is not scheduled twice.
// Keep the full simulation, camera, scene and HUD updates in checks which
// never sample the screen. Always restore the renderer before pixel tests.
function withoutPicture(fn){
 const {render,lighting}=graphics;graphics.render=()=>{};graphics.lighting=graphics.lights;
 try{return fn()}finally{graphics.render=render;graphics.lighting=lighting}
}
function gameloopFrames(times){
 const raf=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;
 try{withoutPicture(()=>{for(const t of times)tick(t)})}finally{window.requestAnimationFrame=raf}
}
const gameloopSteady=(from,count,ms)=>Array.from({length:count},(_,i)=>from+(i+1)*ms);
// A minimal stand-in for the Web Audio graph that records oscillators, and counts the
// recordings that start (`played`).
function gameloopFakeAudio(fn){
 const saved=[audio,muted,music],tones=Object.assign([],{played:0}),param=()=>({value:0,setValueAtTime(v){this.value=v},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(v){this.target=v}});
 audio={currentTime:0,
  createOscillator:()=>{const o={type:'sine',frequency:param(),connect:x=>x,start(){},stop(){}};tones.push(o);return o},
  createGain:()=>({gain:param(),connect:x=>x}),
  createBiquadFilter:()=>({frequency:param(),Q:param(),connect:x=>x}),
  createBufferSource:()=>({playbackRate:param(),connect:x=>x,start(){tones.played++},stop(){}}),
  createStereoPanner:()=>({pan:param(),connect:x=>x})};
 muted=music=false;
 try{fn()}finally{[audio,muted,music]=saved}
 return tones;
}

soraTest('frame gap pauses without simulating it',({check})=>{
 toggle();keys.KeyW=true;last=1000;
 gameloopFrames(gameloopSteady(1000,60,1000/60));
 check(mode==='drive'&&run.s>practiceStart,'drove normally');
 for(const gap of [350,1200]){
  const s=run.s,t=run.time;
  gameloopFrames([last+gap]);
  check(mode==='pause'&&run.s===s&&run.time===t,gap+' ms gap moved '+(run.s-s).toFixed(1)+' m');
  check($('notice').textContent.includes('Screen hidden'),gap+' ms notice');
  toggle();keys.KeyW=true;last=5000;gameloopFrames(gameloopSteady(5000,6,1000/60));
  check(mode==='drive'&&run.s>s,'resumed after '+gap+' ms');
 }
 // A stall before the first frame: no distance, no annoying pause at the start.
 reset();change('ready');toggle();keys.KeyW=true;last=1000;
 gameloopFrames([3500]);
 check(run.s===practiceStart&&run.time===0,'first-frame stall covered '+(run.s-practiceStart).toFixed(1)+' m');
 check(mode==='drive','first-frame stall paused a waiting player');
 gameloopFrames(gameloopSteady(3500,10,1000/60));
 check(run.s>practiceStart,'drives after the stall');
});

soraTest('adaptive resolution',({check})=>{
 const r0=renderer.getPixelRatio(),m0=maxRatio;
 try{
  // Pausing for a hitch must not count the hitch as a slow frame.
  toggle();keys.KeyW=true;last=1000;gameloopFrames(gameloopSteady(1000,10,1000/60));
  gameloopFrames([last+1200]);
  check(mode==='pause'&&renderer.getPixelRatio()>=r0,'pause hitch dropped the ratio to '+renderer.getPixelRatio());
  // A few short stutters (below the pause threshold) are clamped.
  if(mode!=='drive')toggle();
  last=1000;gameloopFrames([...gameloopSteady(1000,3,280),...gameloopSteady(1840,57,1000/60)]);
  check(renderer.getPixelRatio()>=r0,'stutters dropped the ratio to '+renderer.getPixelRatio());
  // A lowered ratio recovers at a steady 45 fps on a 60 Hz screen.
  check(mode==='drive','still driving');
  renderer.setPixelRatio(m0*.68);
  gameloopFrames(gameloopSteady(last,180,1000/45));
  check(renderer.getPixelRatio()>m0*.69,'no recovery at 45 fps: '+renderer.getPixelRatio());
  // Really slow frames still lower it, after one graphics level (graphics.js).
  renderer.setPixelRatio(m0);
  gameloopFrames(gameloopSteady(last,graphics.level?120:60,1000/20));
  check(renderer.getPixelRatio()<m0,'no drop at 20 fps');
 }finally{renderer.setPixelRatio(r0);maxRatio=m0;graphics.restore()}
});

soraTest('misses look and sound different from prompts',({check})=>{
 toggle();
 run.feedback='RELEASED TOO EARLY';run.feedbackTime=1;draw();
 check($('coach').textContent==='✕ RELEASED TOO EARLY','miss prefix: '+$('coach').textContent);
 check($('coach').style.color==='rgb(255, 157, 138)','miss color: '+$('coach').style.color);
 check(parseFloat($('slip').style.width)>0,'miss bar flash');
 run.feedbackTime=0;run.drifting=true;draw();
 check($('coach').textContent==='STEER IN'&&$('coach').style.color!=='rgb(255, 157, 138)','prompt styled as miss');
 run.drifting=false;
 // DRIFT with the brake held is a miss and plays one low bonk.
 keys.KeyW=keys.KeyS=keys.Space=true;
 let tones=gameloopFakeAudio(()=>step(.01));
 check(run.feedbackTime>0&&tones.length===1&&tones[0].frequency.value<200,'bonk: '+tones.map(o=>o.frequency.value));
 tones=gameloopFakeAudio(()=>step(.01));
 check(!tones.length,'bonk repeated while held');
 keys.Space=false;step(.01);keys.Space=true;
 tones=gameloopFakeAudio(()=>{muted=true;step(.01)});
 check(run.feedbackTime>0&&!tones.length,'bonk while muted');
});

soraTest('surf follows the shore, gulls call only where gulls fly',({check})=>{
 if(sunset)check(shore(100)===1&&shore(tunnelRanges[0][0]+50)===0&&shore(valley+20)===0&&shore(cityIn+40)===.4&&shore(finalCity+40)===0,'shore levels');
 let s=null;
 for(let j=floor((practiceStart+32)/64);j*64-32<practiceEnd&&s===null;j++)if(detailItems(j*64-32).gull)s=j*64;
 if(s===null)return check(practice||!sunset,'no gulls');
 const calls=(quiet=false)=>gameloopFakeAudio(()=>{muted=quiet;ambience.gulls(1,{duration:1})}).played;
 // The flock's detail at HIGH and at LOW without a level change: a change
 // rebuilds the sky on the next frame, and the frame loop excuses that frame
 // from pausing, which would leak into the next test.
 try{
  toggle();run.s=s;draw();worldDetail(2);
  const cries=calls();check(cries===1,cries+' gulls called');
  check(!calls(true),'gulls while muted');
  // LOW shows no gulls, so none call.
  worldDetail(0);
  check(!calls(),'gulls at LOW');
 }finally{worldDetail(graphics.level);reset();draw();graphics.settled()}
});

soraTest('input and HUD writes',({check})=>{
 toggle();
 draw();
 const watch=new MutationObserver(()=>{});
 watch.observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true});
 draw();
 const writes=watch.takeRecords().filter(r=>!(r.target instanceof HTMLCanvasElement));watch.disconnect();
 check(!writes.length,'unchanged frame wrote '+writes.map(r=>(r.target.id||r.target.parentNode?.id)+':'+(r.attributeName||r.type)));
});

soraTest('a key held through a pause drives on, but a drift needs a fresh press',({check})=>{
 const key=(type,code,repeat=false)=>dispatchEvent(new KeyboardEvent(type,{code,repeat}));
 toggle();for(const code of ['KeyW','Space'])key('keydown',code);check(pressed('KeyW')&&pressed('Space'),'keys');
 change('pause');toggle();for(const code of ['KeyW','Space'])key('keydown',code,true);
 check(pressed('KeyW')&&!pressed('Space'),'the repeats of a held Space start a drift');
 key('keyup','Space');key('keydown','Space');check(pressed('Space'),'a fresh press does nothing');for(const code of ['KeyW','Space'])key('keyup',code)
});
soraTest('M silences also what is already playing',({check})=>{
 if(!window.AudioContext)return;
 const was=[audio,muted,music],own=[...document.scripts].filter(s=>!s.text.includes('soraTest(')).map(s=>s.text).join('\n');
 check((own.match(/\b(?:a|audio)\.destination\b/g)||[]).length===1,'something goes past the one gain that is shut');
 // Without music and other cars, and with the audio of this test gone after it: others bring their own.
 const modes=[race,chase],sounds=modes.map(m=>m.sound);for(const m of modes)m.sound=()=>{};
 muted=music=false;sound();const gain=speaker.gain,heard=[];gain.setTargetAtTime=v=>heard.push(v);
 try{$('mute').click();check(muted&&heard.at(-1)===0,'it sounds on');$('mute').click();check(!muted&&heard.at(-1)===1,'it stays silent')}finally{delete gain.setTargetAtTime;modes.forEach((m,i)=>m.sound=sounds[i]);[audio,muted,music]=was}
});

// The first place from s on with a straight road for `length` m, clear of pads and ramps.
const soraStraight=(s,length=260)=>{
 for(let k=s;k<s+length&&s<total;k+=5)if(abs(turn(k))>.05||[...pads,...ramps].some(([p])=>abs(p-k)<20)){s=k+5;k=s-5}
 return s
};
// The camera only follows: whatever happens to the car, it stays level, and from
// one frame to the next it moves as evenly as the car does.
soraTest('the camera is calm, with no setting for it',({check})=>withoutPicture(()=>{
 check(!$('motion')&&localStorage.getItem('sora-motion')===null,'the camera motion setting is still there');
 const up=V(),level=()=>{up.set(1,0,0).applyQuaternion(camera.quaternion);return abs(up.y)<1e-9};
 // Behind the car, in metres along the road, across it and above it.
 const place=()=>[camera.position.distanceTo(car.position),camera.position.y-at(run.s-8,0).y,camera.fov];
 // On LOW: the camera is the same on every level, and this draws 260 frames.
 const was=graphics.chosen;graphics.choose(0);
 try{
 toggle();const straight=soraStraight(practiceStart,40);run.s=straight;run.speed=65;run.surge=.93;keys.KeyW=true;for(let i=0;i<50;i++){step(.01);run.s=straight}
 for(const [name,happens] of [['a rail hit',()=>{run.impact=1}],['a landing',()=>{run.landing=1}],['a bump',()=>{pose.rollRate+=.8;pose.heaveRate-=.6}],['a boost',()=>{run.boost=run.boostLength=1.6;run.boosts++;kick=1}]]){
  draw();let was=place();happens();
  for(let i=0;i<60;i++){
   step(.01);run.s=straight;draw();const now=place();
   check(level(),'tilted after '+name);
   check(now.every((v,j)=>abs(v-was[j])<[.12,.06,.6][j]),name+' moved the camera from '+was.map(v=>v.toFixed(2))+' to '+now.map(v=>v.toFixed(2)));
   was=now
  }
 }
 // A crash leaves it where it was.
 const p=camera.position.clone(),q=camera.quaternion.clone(),fov=camera.fov;
 crashFX.begin('car',40);crashing=true;mode='crash';
 for(let i=0;i<20;i++){crashFX.advance(.1);draw();check(camera.position.distanceTo(p)<.02&&camera.quaternion.angleTo(q)<.01&&camera.fov===fov,'the crash moved the camera')}
 }finally{crashFX.stop();crashing=false;graphics.choose(was)}
}));
soraTest('a boost shows and sounds without any setting',({check})=>{
 const s=soraStraight(practiceStart,40),sim=t=>{for(let i=0;i<t*100;i++){step(.01);run.s=s}};
 toggle();run.s=s;run.speed=70;run.surge=1;keys.KeyW=true;sim(.3);draw();
 const calm=camera.fov;
 const wind=gust.material.uniforms.amount;
 check(wind.value<.3&&!boostPool.visible&&jets.every(j=>!j.jet.visible),'a boost before the boost');
 const lamps=[...air.lampAt.value.slice(0,4)];
 const tones=gameloopFakeAudio(()=>{run.pad=0;effectSound(true)});
 check(tones.length===1&&tones[0].frequency.value===110,'no low hit in '+tones.map(o=>o.frequency.value));
 run.boost=run.boostLength=1.6;run.boosts++;kick=1;sim(.5);draw();
 check(gust.visible&&gust.material.uniforms.amount.value>.8&&boostPool.visible&&jets.every(j=>j.jet.visible&&j.hot.visible),'no wind, light or flames');
 check(camera.fov>calm+4&&camera.fov<calm+7,'the view widened '+(camera.fov-calm).toFixed(1)+' degrees');
 const [,,,power]=air.lampAt.value,[r,g,b]=air.lampHue.value;
 check(power>8&&b>g&&g>r&&power!==lamps[3],'the flames light nothing: '+power);
 sim(1.6);check(popLight>0||popEnd>run.time-.4,'no pops as the boost ends');
 sim(1);draw();check(wind.value<.3&&!boostPool.visible&&abs(camera.fov-calm)<.6,'the boost goes on, view '+camera.fov.toFixed(1)+' from '+calm.toFixed(1));
});

soraTest('the tyres howl through a drift and the boost sounds as long as it pulls',({check})=>{
 const saved=[squealBus,scrubBus,tyreBus,spool,squeals,rocketBus,rocket,puff,shot,slid,bite,turbo,haul];
 const param=()=>({value:0,setTargetAtTime(v){this.value=v}}),node=()=>({gain:param(),pan:param(),playbackRate:param(),frequency:param()});
 try{
  squealBus=node();scrubBus=node();tyreBus=node();rocketBus=node();rocket=node();spool={whistle:node(),gain:node()};turbo={whistle:node(),gain:node()};haul=node();
  squeals=[1,.8].map(rate=>({rate,loop:node()}));slid=false;bite=0;
  const drift=(slip,more)=>({drifting:true,slip,skid:0,speed:50,charge:.5,boost:0,pad:0,...more});
  tyreSound(drift(.6),5);const first=squealBus.gain.value,low=spool.whistle.frequency.value;
  tyreSound(drift(.6,{charge:1}),6);
  check(squealBus.gain.value>.4&&first>squealBus.gain.value,'no bite, or no howl: '+[first,squealBus.gain.value]);
  check(tyreBus.pan.value<0&&spool.gain.gain.value>0&&spool.whistle.frequency.value>low,'no turbo spooling up');
  tyreSound(drift(0,{drifting:false,charge:0}),7);
  check(!squealBus.gain.value&&!scrubBus.gain.value&&!spool.gain.gain.value,'tyres howl on a straight road');
  tyreSound(drift(0,{drifting:false,skid:.1}),8);check(squealBus.gain.value>0,'silent as the grip runs out');
  puff={};
  gameloopFakeAudio(()=>{
   mode='drive';effectSound(true);
   const drive=shot,level=drive.gain.target;boostSound(drift(0,{boost:1}),1,8);check(shot===drive&&haul.gain.value>0&&turbo.gain.gain.value>0&&rocketBus.gain.value>0,'the boost fell silent as it pulled');
   effectSound(true,true);const pad=shot;check(pad!==drive&&pad.gain.target<level&&!drive.gain.target,'a pad is no lighter than a drift boost');
   boostSound(drift(0),0,9);check(!shot&&!haul.gain.value&&!turbo.gain.gain.value&&!rocketBus.gain.value,'the sound outlives the boost')
  })
 }finally{mode='ready';[squealBus,scrubBus,tyreBus,spool,squeals,rocketBus,rocket,puff,shot,slid,bite,turbo,haul]=saved}
});

soraTest('too fast into a bend is a crash that puts the car back on the road',({check})=>withoutPicture(()=>{
 const bend=bends.map(([s,len])=>s+.45*len).find(s=>s>practiceStart+70&&s<practiceEnd-60&&abs(turn(s))>.18);
 if(!bend)return;
 const side=-Math.sign(turn(bend)),s0=bend-60,level=graphics.chosen;
 graphics.choose(0);try{
 toggle();run.s=s0;run.speed=85;run.offset=0;run.time=9;run.surge=1;keys.KeyW=true;traffic.reset(s0);
 for(let i=0;i<300&&!run.wreck;i++)step(.01);
 check(run.wrecks===1&&mode==='drive'&&crashFX.wall&&crashFX.root.visible===true,'no crash at '+run.s+' in '+mode);
 check(run.offset*side>3&&!run.speed&&run.feedback==='DRIFT THROUGH BENDS','the wrong wall: '+run.offset);
 draw();const lit=crashFX.root.visible,s=run.s,t=run.time;let was=camera.position.clone(),jump=0;
 // Nobody hits a car that lies there.
 for(let i=0;run.wreck&&i<150;i++){step(.01);step(.01);draw();jump=max(jump,camera.position.distanceTo(was));was.copy(camera.position)}
 check(lit&&mode==='drive'&&run.s===s&&abs(run.time-t-WRECK)<.03,'back after '+(run.time-t).toFixed(2)+' s in '+mode);
 check(jump<.6,'the camera jumped '+jump.toFixed(2)+' m');
 check(abs(run.offset-2.15*half(s)/7)<.01&&car.visible,'back at '+run.offset);
 for(let i=0;i<200;i++)step(.01);draw();
 check(run.speed>20&&!crashFX.wall&&!crashFX.root.visible,'the smoke stays, at '+run.speed);
 }finally{graphics.choose(level)}
}));

soraTest('nobody runs into a car that gets back on the road after a crash',({check})=>{
 const calm=(who,crowd)=>{
  Object.assign(run,{speed:0,offset:2.15*spread(run.s),lateral:0,wreck:.02,safe:WRECK*.02+1.5,bumps:0});
  for(let i=0;i<400;i++){
   const s=run.s;if(i<200)crowd();const moved=run.s-s;step(.01);
   check(!moved&&run.s>=s&&run.s-s<.8,who+' pushed it '+(run.s-s).toFixed(2)+' m');
   // Side by side for 2 s, longer than the crash protects by itself.
   if(i<200)check(run.safe>0&&!run.bumps,who+' hit it after '+(i/100)+' s')
  }
  check(!run.safe&&run.speed>30,who+': still out of reach at '+run.speed)
 };
 const p=traffic.plan()[0];
 if(p){
  toggle();keys.KeyW=true;run.s=p.from-300;run.time=9;step(.01);
  const c=traffic.flow()[0];check(c,'no slower car');
  calm('a slower car',()=>{c.lane=c.to=c.place=1.65;c.swerve=false;c.s=run.s+3})
 }
 if(practice||total<3000)return;
 race.choose(3);reset();change('ready');clearInput();toggle();
 try{
  for(let i=0;i<260;i++)step(.01);
  keys.KeyW=true;run.s=soraStraight(500,150);const r=rivals.field[0];
  rivals.field.forEach(o=>o.d.s=run.s+300);
  calm(r.name,()=>Object.assign(r.d,{s:run.s-2,offset:run.offset,speed:55}))
 }finally{race.choose(0);reset();change('ready');clearInput()}
});

soraTest('Sunset Pass: night in both cities, day between them, the aurora on Snow Peak',({check})=>{
 if(!sunset)return;
 const at=s=>{run.s=s;draw();return night.value+' '+aurora.value};
 check(at(cityIn+10)==='1 0'&&at(3000)==='1 0','no night in Harbor City');
 check(at(valley)==='0 0'&&at(3900)==='0 0','no day over Star Bridge');
 check(at(finalCity+100)==='1 0','no night in Light City');
 check(at(total-60)==='1 1','no aurora at the finish');
 reset();draw()
});

soraTest('practice clock starts on departure',({check,sim})=>{
 toggle();keys.KeyW=keys.KeyS=true;sim(1);
 check(run.time===0&&run.s===practiceStart,'gas and brake at rest counted '+run.time.toFixed(2)+' s');
 keys.KeyS=false;sim(.5);check(run.time>0,'clock after departure');
});

soraTest('rolling start for later practice sectors only',({check})=>{
 const launch=()=>{reset();change('ready');toggle();keys.KeyW=true;step(.01);return run.speed};
 const v=launch();
 if(practice&&practiceStart>0)check(v>=40&&v===launch(),'rolling start '+v);
 else check(v<1,'standing start '+v);
});
soraTest('engine gears and longer tyre trails',({check})=>{
 for(const threshold of [14,24,35,46,57]){
  const a=enginePitch(threshold-.1),b=enginePitch(threshold);
  check(b.gear===a.gear+1&&b.rpm<a.rpm&&enginePitch(threshold+1).rpm>b.rpm&&a.rpm<7100,'shift '+threshold)
 }
 check(marks.attributes.position.count===markCount*6&&smoke.instanceCount===smokeCount,'trail capacity');
 // On snow more flies up.
 while(snowy(run.s))run.s+=50;
 run.speed=40;run.drifting=true;pose.yaw=.5;
 for(let i=0;i<20;i++){run.s+=1;tyres(.05,run)}
 const rate=1.9*(graphics.level?22:10);
 check(markIndex===38&&abs(puffIndex-rate)<=.3*rate+1,'drift laid '+markIndex+' marks and '+puffIndex+' puffs');
 reset();
 check(!markIndex&&!puffIndex&&!pose.yaw&&marks.attributes.mark.array.every(v=>!v),'reset clears trails');
});
soraTest('exhaust pops when lifting at speed',({check})=>{
 toggle();run.speed=30;keys.KeyW=true;step(.01);keys.KeyW=false;
 for(let i=0;i<8;i++)step(.01);
 draw();check(popLight>0&&pops.every(p=>p.visible),'no pops after lifting at '+run.speed.toFixed(1)+' m/s');
 reset();draw();check(!popLight&&!pops.some(p=>p.visible),'pops left after reset');
});
soraTest('rail hit and finish effects',({check})=>{
 toggle();
 // The starting straight in Shibuya is 16 m wide. A fixed offset of
 // 5.6 m is still in the lane there. Measure from the actual right rail.
 resetSparks();keys.KeyW=true;
 if(out(run.s,1)>.5){
  run.offset=5.6;step(.01);check(!run.impact&&!particle,'hit inside a wide road')
 }
 run.offset=5.6+out(run.s,1);step(.01);
 check(particle===8&&run.impact===1,'rail burst');
 check(gameloopFakeAudio(()=>bonk(.12)).length===1,'rail thud');
 const tones=gameloopFakeAudio(()=>celebrate(true));
 check(tones.length===5&&particle===56,'record arpeggio and sparks');
 check(gameloopFakeAudio(()=>celebrate(false)).length===3,'finish arpeggio');
});
