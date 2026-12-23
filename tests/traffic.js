// Traffic regression checks (audit critical 1 and 2, medium practice).
// Drives with the bend-following bot of the core session, in its simplest
// form, which never brakes and so crashes in bends: steer when turn(s) passes thr, hold the drift button for `hold` s, and go round
// cars and walkers.
function trafficRide({thr=.1,hold=.75,until=practiceEnd,each=()=>{}}={}){
 // Finishing would store a ranked result: stub it out for these rides.
 const save=saveResult;saveResult=()=>{};
 reset();change('ready');clearInput();muted=true;toggle();keys.KeyW=true;
 let h=0;
 for(let i=0;i<30000&&mode==='drive'&&run.s<until;i++){
  const k=turn(run.s);
  Object.assign(keys,soraDodge()??{KeyD:k>thr,KeyA:k<-thr});h=Math.abs(k)>thr?h+.01:0;
  keys.Space=h>0&&h<hold;
  step(.01);each();
 }
 const out={mode,s:run.s,why:crashReason};
 saveResult=save;reset();change('ready');clearInput();
 return out;
}
// Marin: the walker walks on in one go, never steps in front of the car on
// purpose, and never makes anyone brake.
soraTest('a walker crosses in one go, whatever the car does',({check})=>{
 if(practice)return;
 for(const {at:[c],side,lead} of world.crossings){
  const walk=(speed,offset)=>{
   traffic.reset(c-lead-50);Object.assign(run,{s:c-lead-20,speed,offset:offset(0)});
   const path=[];
   for(let t=0;run.s<c+12&&t<20;t+=.01){
    run.s+=speed*.01;run.offset=offset(t);
    // The places alone: the car goes through them here.
    const hit=traffic.tick(run,.01);if(hit==='walker')break;
    if(traffic.crossS()!==null)path.push(traffic.crossX()*side)
   }
   return path
  };
  const calm=walk(20,()=>2.15);
  check(abs(calm[0]+half(c)+.55)<.05&&calm.length>700,'starts at '+calm[0]);
  const slip=calm.findIndex((x,i)=>i&&abs(x-calm[i-1]-.0165)>1e-9&&abs(x-half(c)-.7)>1e-9);
  check(slip<0,'not one pace at '+c+': from '+calm[slip-1]+' to '+calm[slip]);
  for(const speed of [30,45,55,70,90,98])for(const offset of [()=>-4,()=>2.15,()=>5,t=>4*sin(4*t)]){
   const path=walk(speed,offset);
   check(path.length>100&&path.every((x,i)=>abs(x-calm[i])<1e-9),'the walker minds a car at '+speed+' m/s at '+c)
  }
 }
 traffic.reset(practiceStart)
});
soraTest('at any speed there is a way round a walker, without the brake',({check})=>{
 if(practice)return;
 for(const {at:[c],lead} of world.crossings)for(const speed of [25,35,40,45,50,55,60,66,73,80,90,98])for(const from of [-2,2.15,4.7]){
  const clear=[-1,1].some(way=>{
   reset();change('ready');toggle();keys.KeyW=true;traffic.reset(c-lead-60);
   Object.assign(run,{s:c-lead-40,offset:from});
   while(mode==='drive'&&run.s<c+20){
    run.speed=speed;
    Object.assign(keys,{KeyD:run.offset<from-.3,KeyA:run.offset>from+.3},soraPassWalker(1.3,way));step(.01)
   }
   return mode==='drive'
  });
  check(clear,'no way round at '+c+' at '+speed+' m/s, from '+from+' in 1.3 s')
 }
});
soraTest('walker never walks into a stopped car',({check})=>{
 for(const c of crossings)for(const g of [0,.5,1,2,3,5,10,30,59]){
  traffic.reset(c-200);
  let hit=false;
  run.speed=0;run.offset=1.76;
  for(let i=0;i<2500&&!hit;i++){run.s=c-g;hit=traffic.tick(run,.01)}
  check(!hit,'stopped '+g+' m before '+c);
  // Short of the crossing they walk on to the far kerb, on it they wait beside the car.
  const across=traffic.crossX()*traffic.direction();
  if(traffic.crossS()!==null)check(g<2.4?across<2.5:across>half(c),'walker at '+across+', car '+g+' m before '+c);
 }
 traffic.reset(practiceStart);
});
soraTest('a car that stopped beside a walker can drive off',({check})=>{
 // Audit H1: on gas alone the car swings a little toward them.
 if(practice)return;
 const hits=[];let beside=0;
 for(const {at:places,lead} of world.crossings)for(const c of places)for(let g=-2;g<=2.4;g+=.4)for(const from of [-2,0,1.6,3.2,4.8]){
  reset();change('ready');toggle();traffic.reset(c-lead-60);
  Object.assign(run,{s:c-lead+1,offset:from,speed:0,follow:from});traffic.tick(run,.01);run.s=c-g;
  let x;do{x=traffic.crossX();if(traffic.tick(run,.01))break}while(traffic.crossX()!==x);
  beside+=abs(x-run.offset)<2;
  keys.KeyW=true;for(let i=0;i<400&&mode==='drive'&&run.s<c+20;i++)step(.01);
  if(mode==='crash')hits.push(c+' m, stopped '+g.toFixed(1)+' m before, at '+from)
 }
 check(!crossings.length||beside>20,'only '+beside+' stops beside a walker');
 check(!hits.length,hits.length+' hits on driving off: '+hits.slice(0,4).join('; '));
 // One that stops just behind their back doesn't hold them up.
 for(const {at:places,lead} of world.crossings)for(const c of places)for(const past of [.03,.1,.2,.3]){
  traffic.reset(c-lead-60);Object.assign(run,{s:c-lead+1,offset:4,speed:0,slip:0});traffic.tick(run,.01);
  const way=traffic.direction();while(traffic.crossX()*way<0)traffic.tick(run,.01);
  const from=traffic.crossX();Object.assign(run,{s:c,offset:from-way*(1.29+past)});
  for(let i=0;i<100;i++)traffic.tick(run,.01);
  check(abs((traffic.crossX()-from)*way-WALK)<1e-6,'held up by a car behind them at '+c+', '+past+' m past it')
 }
});
soraTest('no head-on crash for any steer/drift style',({check})=>{
 if(practice)return;
 for(const thr of [.02,.04,.06,.08,.1,.12,.15])for(const hold of [0,.3,.5,.75,1,1.2]){
  const r=trafficRide({thr,hold});
  check(r.mode==='finish',thr+'/'+hold+' ended at '+r.s.toFixed(1)+' '+r.why);
 }
});
soraTest('no text or beep warns of traffic',({check})=>{
 if(!world.traffic.oncoming.length||practice)return;
 toggle();run.s=world.traffic.oncoming[0][0];run.offset=2;traffic.tick(run,.01);draw();
 const text=()=>[...document.body.childNodes].filter(e=>e.nodeType===1&&e.checkVisibility?.()&&!/SCRIPT|STYLE/.test(e.tagName)).map(e=>e.innerText).join(' ');
 for(let i=0;i<30;i++){traffic.tick(run,.01);run.s+=.5}
 draw();check(traffic.other.visible&&!/oncoming|keep right|crossing|brake below/i.test(text()),'a warning: '+text())
});
soraTest('practice only sends out what it reaches',({check})=>{
 if(!practice)return;
 for(let n=0;n<40;n++){
  let car=false,met=false,road=null;
  const r=trafficRide({each(){
   traffic.draw(run);
   if(traffic.other.visible)car=true;
   if(traffic.other.visible&&traffic.other.position.distanceTo(at(run.s))<6)met=true;
   if(traffic.crossS()!==null)road=traffic.crossS();
  }});
  check(r.mode==='finish','practice ride ended at '+r.s.toFixed(1)+' '+r.why);
  check(!car||met,'oncoming car sent out but never met');
  check(road===null||r.s>=road,'walker at '+road+' sent out but never reached');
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
