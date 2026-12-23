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
  const k=turn(run.s),walker=traffic.crossS()!==null,dodge=soraDodge();
  if(walker&&armed&&traffic.hazard()){armed=false;since=0}
  if(!walker)armed=true;
  keys.KeyD=dodge?dodge.KeyD:k>thr;keys.KeyA=dodge?dodge.KeyA:k<-thr;h=Math.abs(k)>thr?h+.01:0;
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
 if(practice||!crossings.length)return;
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
 if(practice||!world.traffic.oncoming.length)return;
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
   muted=quiet;traffic.reset();run.s=world.traffic.oncoming[0][0];run.offset=2;
   for(let i=0;i<400;i++){traffic.tick(run,.01);run.s+=.5}
   check(count===(quiet?0:1),'whoosh count '+count)
  }
  check(pan.value<0&&tones.join()==='1800,300','sweep and direction')
 }finally{[audio,muted,fxNoise]=saved}
});

// Same-direction traffic.
soraTest('same-direction traffic plan',({check})=>{
 const plan=traffic.plan(),count=plan.length;
 if(!practice){
  traffic.reset();
  check(JSON.stringify(traffic.plan())===JSON.stringify(plan),'ranked plan changes between rides');
  if(sunset)check(count>=10&&plan.some(p=>p.swerve),count+' cars, '+plan.filter(p=>p.swerve).length+' change lanes');
 }
 plan.forEach((p,i)=>{
  const end=p.from+420,label='car at '+p.from;
  check(p.from>=practiceStart+380&&end<=practiceEnd-150,label+' outside the ride');
  check(crossings.every(c=>end<c-95||p.from>c+60)&&(end<busJump-90||p.from>busJump+260),label+' meets a crossing or the bus ramp');
  check(!i||p.from-plan[i-1].from>=430&&p.kind!==plan[i-1].kind,label+' too close to or like the one before');
  for(const [lip,lane] of ramps)if(lip>p.from-20&&lip<end+20)check(p.lane!==lane&&!p.swerve,label+' in the lane of the ramp at '+lip);
 });
});
// A car ahead in the player's lane after a few seconds behind it.
function flowCar(){
 toggle();keys.KeyW=true;
 for(let i=0;i<9000&&!traffic.flow().length;i++){run.speed=50;step(.01)}
 const c=traffic.flow()[0];
 if(c){run.offset=c.offset;run.lateral=0}
 return c
}
soraTest('bumping a car costs half a second, never the ride',({check})=>{
 const c=flowCar(),time=run.time;
 if(!c)return check(practice||!sunset,'no car on a ranked ride');
 const v=c.v;run.s=c.s-12;run.speed=50;keys.KeyW=true;
 let bumped=0;
 // Straight behind it, also where the road bends. Its outer lane is longer, so a few
 // centimetres open there now and then, and the speed rises until they are closed.
 for(let i=0;i<120&&mode==='drive';i++){run.offset=c.offset;run.lateral=0;step(.01);if(run.bumps)bumped++}
 check(mode==='drive'&&run.bumps===1,'bumps '+run.bumps+' mode '+mode);
 check(run.time-time>=.5+1.19&&run.time-time<.5+1.21,'clock '+(run.time-time).toFixed(2));
 check((run.speed<=c.v+.01||abs(turn(run.s))>.1&&run.speed<c.v+2)&&c.s-run.s>=vehicleSizes[['hatch','sedan','taxi','van','pickup','truck','sports'][c.kind]][0]/2+2.14,'drove through the car');
 // Followed closely it moves over, once past a ramp in the other lane.
 const held=()=>ramps.some(([lip,lane])=>lane!==c.lane&&lip>c.s-30&&lip<c.s+150);
 for(let i=0,all=0;i<300&&all<3000&&!c.move;i+=!held(),all++)step(.01);
 check(c.move>0&&c.to!==c.lane,'car never moved over');
 // Held up behind it the whole time: one bump, and it never slowed down.
 check(run.bumps===1&&c.v>=v-.01,'bumps '+run.bumps+', car '+v.toFixed(1)+' to '+c.v.toFixed(1)+' m/s');
 change('ready');clearInput();
});
soraTest('cars signal and turn the way they change lanes',({check})=>{
 const c=flowCar();
 if(!c)return check(practice||!sunset,'no car on a ranked ride');
 c.move=1e-6;c.to=c.lane<3?4.7:1.65;
 for(let i=0;i<190;i++){run.s=c.s-30;traffic.tick(run,.01)}
 traffic.draw(run);
 const a=heading(c.s),right=V(cos(a),0,sin(a)),side=Math.sign(c.to-c.lane),centre=c.mesh.getWorldPosition(V());
 const lit=c.mesh.children.filter(o=>o.isSprite&&o.visible&&o.material.color.getHex()===0xffa424);
 check(lit.length===1&&Math.sign(lit[0].getWorldPosition(V()).sub(centre).dot(right))===side,'blinker on the wrong side');
 check(Math.sign(V(0,0,-1).applyQuaternion(c.mesh.quaternion).dot(right))===side,'turns the wrong way');
 change('ready');clearInput();
});
