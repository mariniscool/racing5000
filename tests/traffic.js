// Traffic regression checks (audit critical 1 and 2, medium practice).
// Drives with the bend-following bot of the core session: steer when
// turn(s) passes thr, hold the drift button for `hold` s, and optionally
// from `delay` s after each pedestrian warning brake until the walker yields
// (below 90 km/h), unless `ignore`. react(t) may override the keys t s
// after that warning while the walker is on the road.
function trafficRide({thr=.1,hold=.75,delay=0,ignore=false,react=null,until=practiceEnd,each=()=>{}}={}){
 // Finishing would store a ranked result: stub it out for these rides.
 const save=saveResult;saveResult=()=>{};
 reset();change('ready');clearInput();muted=true;toggle();
 let h=0,armed=true,since=0;
 for(let i=0;i<30000&&mode==='drive'&&run.s<until;i++){
  const k=turn(run.s),walker=traffic.crossS()!==null;
  if(walker&&armed&&traffic.hazard()){armed=false;since=0}
  if(!walker)armed=true;
  keys.KeyD=k>thr;keys.KeyA=k<-thr;h=Math.abs(k)>thr?h+.01:0;
  keys.Space=h>0&&h<hold;keys.KeyS=walker&&!ignore&&!traffic.calm()&&since>=delay;keys.KeyW=!keys.KeyS;
  if(react&&!armed)react(since);since+=.01;
  step(.01);each();
 }
 const out={mode,s:run.s,why:crashReason};
 saveResult=save;reset();change('ready');clearInput();
 return out;
}
soraTest('braking below 90 for a walker is safe, ignoring them is not',({check})=>{
 for(let delay=0;delay<=1.001;delay+=.1)for(const hold of [0,.75]){
  const r=trafficRide({delay,hold});
  check(!(r.mode==='crash'&&r.why==='walker'),'walker hit braking after '+delay.toFixed(1)+' s at '+r.s.toFixed(1));
 }
 if(practice)return;
 for(const hold of [0,.75]){
  const r=trafficRide({hold,ignore:true});
  check(r.mode==='crash'&&r.why==='walker','ignored walker not hit, ride ended at '+r.s.toFixed(1)+' '+r.why);
 }
});
soraTest('walker never walks into a stopped car',({check})=>{
 for(const c of crossings)for(const g of [.5,1,2,3,5,10,30,59]){
  traffic.reset(c-200);
  let hit=false;
  run.speed=0;run.offset=1.76;
  for(let i=0;i<2500&&!hit;i++){run.s=c-g;hit=traffic.tick(run,.01)}
  check(!hit,'stopped '+g+' m before '+c);
  // Well back, they cross instead of waiting forever.
  check(g<6||traffic.crossS()===null,'walker still waiting '+g+' m before '+c);
 }
 traffic.reset(practiceStart);
});
soraTest('walker steps back when the car drives off or swerves',({check})=>{
 // Audit H1 repros: stop after the warning (no keys or holding right),
 // then drive on.
 for(const [thr,hold,delay,right] of [[.04,0,.25,false],[.06,.75,1,true]]){
  let stopped=false;
  const r=trafficRide({thr,hold,react(t){
   if(t<delay){stopped=false;return}
   if(stopped)return;
   keys.KeyS=true;keys.KeyW=keys.KeyA=false;keys.KeyD=right;stopped=run.speed===0;
  }});
  check(!(r.mode==='crash'&&r.why==='walker'),'stop and go '+thr+' hit at '+r.s.toFixed(1));
 }
 // Slow down as asked, then swerve: they must not be chased into the car.
 for(const right of [true,false]){
  const r=trafficRide({thr:.06,hold:0,react(){if(traffic.calm()){keys.KeyD=right;keys.KeyA=!right}}});
  check(!(r.mode==='crash'&&r.why==='walker'),'swerve '+(right?'right':'left')+' hit at '+r.s.toFixed(1));
 }
});
soraTest('no head-on crash for any steer/drift style',({check})=>{
 if(practice)return;
 for(const thr of [.02,.04,.06,.08,.1,.12,.15])for(const hold of [0,.3,.5,.75,1,1.2]){
  const r=trafficRide({thr,hold});
  check(r.mode==='finish',thr+'/'+hold+' ended at '+r.s.toFixed(1)+' '+r.why);
 }
});
soraTest('oncoming car warns to keep right',({check})=>{
 toggle();
 traffic.reset(practiceStart);
 run.s=practiceStart+1;run.speed=40;
 // Spawn an oncoming car regardless of route by stepping to a pass.
 for(let s=run.s;s<practiceEnd&&traffic.other.visible===false;s+=5){
  run.s=s;traffic.tick(run,.001);traffic.draw(run);
 }
 if(!traffic.other.visible||traffic.walker.visible)return;
 run.s+=60;run.offset=1;traffic.draw(run);
 check($('hazard').textContent.startsWith('Oncoming car · keep right')&&!$('hazard').classList.contains('urgent'),'calm label');
 run.offset=-1;traffic.draw(run);
 check($('hazard').textContent.startsWith('Oncoming car · KEEP RIGHT')&&$('hazard').classList.contains('urgent'),'left of centre urgent');
 change('ready');traffic.reset(practiceStart);
});
soraTest('practice only warns of events it reaches',({check})=>{
 if(!practice)return;
 for(let n=0;n<40;n++){
  let car=false,met=false,road=null;
  const r=trafficRide({each(){
   traffic.draw(run);
   if(traffic.other.visible&&!$('hazard').hidden&&$('hazard').textContent.startsWith('Oncoming car'))car=true;
   if(traffic.other.visible&&traffic.other.position.distanceTo(at(run.s))<6)met=true;
   if(traffic.crossS()!==null)road=traffic.crossS();
  }});
  check(r.mode==='finish','practice ride ended at '+r.s.toFixed(1)+' '+r.why);
  check(!car||met,'oncoming car warned but never met');
  // A yielding walker may clear the road first; the car must still get there.
  check(road===null||r.s>=road,'walker at '+road+' warned but never reached');
 }
});
soraTest('every ranked crossing has a walker',({check})=>{
 if(practice)return;
 for(let lap=0;lap<2;lap++){
  const seen=[];
  let previous=null;
  const r=trafficRide({each(){
   const s=traffic.crossS();
   if(s!==null&&s!==previous)seen.push(s);
   previous=s;
  }});
  check(r.mode==='finish'&&seen.join()===crossings.join(),'saw '+seen+' expected '+crossings);
 }
});

soraTest('one left whoosh per pass',({check})=>{
 if(practice)return;
 toggle();
 const saved=[audio,muted,fxNoise],tones=[],pan={},param={setValueAtTime:v=>tones.push(v),exponentialRampToValueAtTime:v=>tones.push(v)};
 let count=0;
 try{
  fxNoise={};audio={currentTime:0,
   createBufferSource:()=>({connect:x=>x,start(){count++},stop(){}}),
   createBiquadFilter:()=>({frequency:param,connect:x=>x}),
   createGain:()=>({gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect:x=>x}),
   createStereoPanner:()=>({pan,connect(){}})};
  for(const quiet of [true,false]){
   muted=quiet;traffic.reset();run.s=shortRide?400:338;run.offset=2;
   for(let i=0;i<400;i++){traffic.tick(run,.01);run.s+=.5}
   check(count===(quiet?0:1),'whoosh count '+count)
  }
  check(pan.value<0&&tones.join()==='1800,300','sweep and direction')
 }finally{[audio,muted,fxNoise]=saved}
});
