// Game loop, HUD and audio cue regressions (play.js, crash.js).
// tick() is driven with synthetic timestamps; requestAnimationFrame is
// stubbed meanwhile so the real loop is not scheduled twice.
function gameloopFrames(times){
 const raf=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;
 try{for(const t of times)tick(t)}finally{window.requestAnimationFrame=raf}
}
const gameloopSteady=(from,count,ms)=>Array.from({length:count},(_,i)=>from+(i+1)*ms);
// A minimal stand-in for the Web Audio graph that records oscillators.
function gameloopFakeAudio(fn){
 const saved=[audio,muted],tones=[],param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}});
 audio={currentTime:0,
  createOscillator:()=>{const o={type:'sine',frequency:param(),connect:x=>x,start(){},stop(){}};tones.push(o);return o},
  createGain:()=>({gain:param(),connect:x=>x})};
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
  check($('notice').textContent.includes('Beeld onderbroken'),gap+' ms notice');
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
