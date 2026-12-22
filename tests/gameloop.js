// Game loop, HUD and audio cue regressions (play.js, crash.js).
// tick() is driven with synthetic timestamps; requestAnimationFrame is
// stubbed meanwhile so the real loop is not scheduled twice.
function gameloopFrames(times){
 // These tests are about time, so the frames aren't drawn: on a processor that
 // would take minutes.
 const raf=window.requestAnimationFrame,{render}=graphics;window.requestAnimationFrame=()=>0;graphics.render=()=>{};
 try{for(const t of times)tick(t)}finally{window.requestAnimationFrame=raf;graphics.render=render}
}
const gameloopSteady=(from,count,ms)=>Array.from({length:count},(_,i)=>from+(i+1)*ms);
// A minimal stand-in for the Web Audio graph that records oscillators.
function gameloopFakeAudio(fn){
 const saved=[audio,muted],tones=[],param=()=>({value:0,setValueAtTime(v){this.value=v},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}});
 audio={currentTime:0,
  createOscillator:()=>{const o={type:'sine',frequency:param(),connect:x=>x,start(){},stop(){}};tones.push(o);return o},
  createGain:()=>({gain:param(),connect:x=>x}),
  createBiquadFilter:()=>({frequency:param(),Q:param(),connect:x=>x}),
  createStereoPanner:()=>({pan:param(),connect:x=>x})};
 muted=false;
 try{fn()}finally{[audio,muted]=saved}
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

soraTest('hazard cue differs from the drift chime',({check})=>{
 const tones=gameloopFakeAudio(()=>warnDriver());
 check(tones.length===2&&tones.every(o=>o.type==='square'&&o.frequency.value<500),
  'hazard cue: '+tones.map(o=>o.type+' '+o.frequency.value));
 check(!gameloopFakeAudio(()=>{muted=true;warnDriver()}).length,'hazard cue while muted');
});

soraTest('surf follows the shore, gulls call only where gulls fly',({check})=>{
 if(sunset)check(shore(100)===1&&shore(tunnelRanges[0][0]+50)===0&&shore(cityOut+20)===0&&shore(cityIn+40)===.4&&shore(finalCity+40)===0,'shore levels');
 let s=null;
 for(let j=floor((practiceStart+32)/64);j*64-32<practiceEnd&&s===null;j++)if(detailItems(j*64-32).gull)s=j*64;
 if(s===null)return check(practice||!sunset,'no gulls');
 const calls=()=>gameloopFakeAudio(()=>{nextCall=0;gulls(1)}).filter(o=>o.type==='sawtooth');
 // The flock's detail at HIGH and at LOW without a level change: a change
 // rebuilds the sky on the next frame, and the frame loop excuses that frame
 // from pausing, which would leak into the next test.
 try{
  toggle();run.s=s;draw();worldDetail(2);
  const cry=calls();
  check(cry.length>=1&&cry.length<=4&&cry.every(o=>o.frequency.value>500&&o.frequency.value<1100),'gull call: '+cry.map(o=>o.frequency.value));
  check(!gameloopFakeAudio(()=>{muted=true;nextCall=0;gulls(1)}).length,'gulls while muted');
  // LOW shows no gulls, so none call.
  worldDetail(0);
  check(!calls().length,'gulls at LOW');
 }finally{nextCall=0;worldDetail(graphics.level);reset();draw();graphics.settled()}
});

soraTest('hazard banner hidden outside driving',({check})=>{
 if(practice||!crossings.length)return;
 toggle();
 run.s=crossings[0]-140;run.speed=45;run.time=1;
 for(let i=0;i<100;i++)traffic.tick(run,.01);
 // At dusk that frame can rebuild the sky, which excuses the next from pausing.
 draw();graphics.settled();
 const shown=()=>getComputedStyle($('hazard')).display!=='none';
 check(shown(),'banner not shown while driving');
 last=1000;gameloopFrames([2500]);
 check(mode==='pause'&&!shown(),'banner shown after screen hidden');
 toggle();last=3000;gameloopFrames([3010]);check(shown(),'banner back after resume');
 change('pause');check(!shown(),'banner shown during pause');
});

soraTest('input and HUD writes',({check})=>{
 toggle();
 draw();
 const watch=new MutationObserver(()=>{});
 watch.observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true});
 draw();
 // #hazard is written by traffic.draw (traffic.js), not by play.js.
 const writes=watch.takeRecords().filter(r=>!(r.target instanceof HTMLCanvasElement)&&r.target.id!=='hazard');watch.disconnect();
 check(!writes.length,'unchanged frame wrote '+writes.map(r=>(r.target.id||r.target.parentNode?.id)+':'+(r.attributeName||r.type)));
});

soraTest('crash camera scales with motion setting',({check})=>{
 const saved=[motionLevel,reduceMotion];
 const move=level=>{
  motionLevel=level;reduceMotion=level===0;
  reset();change('ready');run.s=300;run.speed=40;run.offset=-2;draw();
  const p=camera.position.clone(),fov=camera.fov;
  crashFX.begin('car',40);crashing=true;mode='crash';crashFX.advance(.3);draw();
  const d=camera.position.distanceTo(p)+abs(camera.fov-fov);
  crashFX.stop();crashing=false;mode='ready';return d
 };
 try{
  const full=move(1),low=move(.05),none=move(0);
  check(full>.1&&none<1e-6,'full '+full+' none '+none);
  check(low<full*.15,'5% moved '+(low/full*100).toFixed(0)+'% of full');
 }finally{[motionLevel,reduceMotion]=saved;reset();change('ready')}
});

soraTest('night arrives with Light City, the aurora on Snow Peak',({check})=>{
 if(!sunset)return;
 run.s=practiceEnd-60;draw();
 if(practiceEnd===total)check(night.value>.8&&aurora.value===1,'night at the finish '+night.value+' aurora '+aurora.value);
 run.s=3000;draw();check(night.value===0&&aurora.value===0,'dusk before the cliffs');
 run.s=finalCity+100;draw();check(night.value===1&&aurora.value===0,'no night in Light City')
 run.s=practiceStart;draw();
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
 for(const threshold of [13,24,35,46]){
  const a=enginePitch(threshold-.1),b=enginePitch(threshold);
  check(b.gear===a.gear+1&&b.rpm<a.rpm&&enginePitch(threshold+1).rpm>b.rpm&&a.rpm<7100,'shift '+threshold)
 }
 check(marks.attributes.position.count===markCount*6&&smoke.instanceCount===smokeCount,'trail capacity');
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
soraTest('kick, rail hit and finish effects',({check})=>{
 const motion=[motionLevel,reduceMotion];
 try{
  toggle();motionLevel=1;reduceMotion=false;
  kick=0;draw();const f=camera.fov;
  kick=1;draw();check(camera.fov===f+5&&Number($('speed').style.scale)===1.18,'boost kick');
  reduceMotion=true;draw();check(camera.fov===f,'reduced kick');
  resetSparks();burst(false);check(particle===0,'reduced sparks');
  reduceMotion=false;run.offset=5.6;keys.KeyW=true;step(.01);
  check(particle===8&&run.impact===1,'rail burst');
  check(gameloopFakeAudio(()=>bonk(.12)).length===1,'rail thud');
  const tones=gameloopFakeAudio(()=>celebrate(true));
  check(tones.length===5&&particle===56,'record arpeggio and sparks');
  check(gameloopFakeAudio(()=>celebrate(false)).length===3,'finish arpeggio');
 }finally{[motionLevel,reduceMotion]=motion}
});
