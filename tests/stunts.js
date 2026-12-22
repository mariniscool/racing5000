// Stunts (road.js, drive.js, play.js): ramps launch the car and it lands on
// the road, pads give a boost of their own, and a jump's slow motion, camera
// and letterbox come back to rest. Rides without a ramp or pad skip.
function stuntJump(motion){
 const ramp=rampLanes.find(([lip])=>lip-40>=practiceStart&&lip+150<practiceEnd);
 if(!ramp)return null;
 const [lip,lane]=ramp,saved=[motionLevel,reduceMotion],out={flew:0,top:0,slow:1,amount:0,frames:0};
 motionLevel=motion;reduceMotion=!motion;
 const raf=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;
 try{
  toggle();run.s=lip-30;run.offset=lane;run.speed=55;keys.KeyW=true;
  // Real frames at 60 Hz through the flight, so slow motion shows in tick().
  last=1000;
  for(let t=1000;out.frames<600&&mode==='drive'&&(run.s<lip+5||run.air);out.frames++){
   tick(t+=1000/60);
   if(run.air){out.flew+=1/60;out.top=max(out.top,run.y);out.slow=min(out.slow,cinema.slow);out.amount=max(out.amount,cinema.amount)}
   if(run.air&&!out.apex&&run.vy<0){
    out.apex=true;const v=V(),road=at(run.s,run.offset,0).y;
    graphics.shade.contact.getWorldPosition(v);out.shadow=v.y-road;out.car=car.position.y-road;
    out.bars=$('cinema').style.boxShadow
   }
  }
  out.time=run.airTime;out.landed=!run.air&&run.y===0&&mode==='drive';
  for(let i=0;i<50;i++)step(.01);
  draw();out.rest=cinema.amount===0&&cinema.slow===1&&!$('cinema').style.boxShadow;
 }finally{window.requestAnimationFrame=raf;[motionLevel,reduceMotion]=saved}
 return out
}
soraTest('a ramp launches the car, it lands on the road and the cinema ends',({check})=>{
 const j=stuntJump(1);
 if(!j)return check(practice||!sunset,'no jump');
 check(j.time>1.2&&j.time<1.6&&j.top>3&&j.top<4.5,'flight '+j.time.toFixed(2)+' s, '+j.top.toFixed(2)+' m high');
 check(j.landed,'landed on the road');
 check(abs(j.shadow-.077)<.02&&abs(j.car-.027-j.top)<.2,'shadow '+j.shadow.toFixed(3)+' m over the road, car '+j.car.toFixed(2));
 check(j.slow<.4&&j.amount>.95&&j.bars.includes('vh'),'slow motion '+j.slow.toFixed(2)+', camera '+j.amount.toFixed(2));
 // The flight took longer in real time than on the race clock.
 check(j.flew>j.time*1.5,j.flew.toFixed(2)+' s real for a '+j.time.toFixed(2)+' s flight');
 check(j.rest,'cinema at rest after landing');
});
soraTest('no slow motion or camera move with camera motion off',({check})=>{
 const j=stuntJump(0);
 if(!j)return check(practice||!sunset,'no jump');
 check(j.slow===1&&!j.bars&&abs(j.flew-j.time)<.05,'slow '+j.slow+', letterbox '+j.bars+', '+j.flew.toFixed(2)+' s real');
 check(j.landed&&j.rest,'landing');
});
soraTest('a boost pad gives its own boost, not a drift boost',({check})=>{
 const pad=padLanes.find(([s])=>s-30>=practiceStart&&s+60<practiceEnd);
 if(!pad)return check(practice||!sunset,'no boost pad');
 const [s,lane]=pad;
 toggle();run.s=s-20;run.offset=lane;run.speed=50;keys.KeyW=true;
 for(let i=0;i<60&&!run.pad;i++)step(.01);
 check(run.pad>1.3&&!run.boosts&&!run.boost,'pad '+run.pad+', boosts '+run.boosts);
 draw();check($('coach').textContent==='BOOST PAD'&&jets.every(j=>j.jet.visible),'coach '+$('coach').textContent);
 const v=run.speed;for(let i=0;i<100;i++)step(.01);
 check(run.speed>v+4,'speed '+v.toFixed(1)+' to '+run.speed.toFixed(1));
 // Standing on a pad, braking or not, does not fire it again and again.
 run.s=s;run.speed=run.pad=0;keys.KeyW=false;keys.KeyS=true;for(let i=0;i<30;i++)step(.01);
 keys.KeyS=false;keys.KeyW=true;step(.01);
 check(!run.pad,'pad fired again while standing on it');
});
// The bus jump (traffic.js, play.js): off its ramp fast enough the car lands
// on the bus's roof, rides it RIDE s and drives off its nose onto the road;
// too slow for the roof it comes down on the road. Never a bump, from either
// side of the ramp, and Space held on the roof starts no drift. Rides and
// sectors without the bus skip.
function busRun(speed,motion,lane){
 if(busJump<practiceStart||busJump+250>practiceEnd)return null;
 const saved=[motionLevel,reduceMotion],out={ride:-1,cine:0,coach:'',bars:'',slid:false};
 motionLevel=motion;reduceMotion=!motion;
 try{
  toggle();run.s=busJump-480;run.offset=lane;keys.KeyW=true;
  for(let i=0;i<1500&&mode==='drive'&&run.s<busJump+300;i++){
   if(!run.air&&run.s<busJump)run.speed=speed;
   keys.KeyD=run.offset<lane-.3;keys.KeyA=run.offset>lane+.3;
   if(!out.held&&traffic.bus()?.ride>=0)keys.Space=out.held=true;
   step(.01);
   const b=traffic.bus();out.slid||=run.drifting&&run.y>1;
   if(b.ride>=0&&b.ride<RIDE){
    out.ride=b.ride;out.cine=max(out.cine,cinema.amount);
    if(b.ride>1&&!out.coach){draw();out.coach=$('coach').textContent;out.bars=$('cinema').style.boxShadow}
   }
  }
  Object.assign(out,{mode,bumps:run.bumps,road:!run.air&&run.y===0,ahead:run.s-traffic.bus().s})
 }finally{[motionLevel,reduceMotion]=saved}
 return out
}
soraTest('a fast car rides the bus, a slow one never touches it',({check})=>{
 const j=busRun(55,1,1.65);
 if(!j)return check(practice||!sunset,'no jump');
 check(!j.slid,'drifted on the roof');
 check(j.ride>RIDE-.02&&j.coach==='BUS RIDE'&&j.cine>.95&&j.bars.includes('vh'),'ride '+j.ride.toFixed(2)+' s, '+j.coach+', camera '+j.cine.toFixed(2));
 check(j.mode==='drive'&&!j.bumps&&j.road&&j.ahead>6,j.mode+', bumps '+j.bumps+', '+j.ahead.toFixed(1)+' m ahead of the bus');
 reset();change('ready');clearInput();
 const k=busRun(38,1,2.7);
 check(k.ride<0&&k.mode==='drive'&&!k.bumps&&k.road,'slow: ride '+k.ride+', '+k.mode+', bumps '+k.bumps);
});
soraTest('no letterbox on the bus with camera motion off',({check})=>{
 const j=busRun(55,0,2.7);
 if(!j)return check(practice||!sunset,'no jump');
 check(j.ride>RIDE-.02&&!j.bars&&!j.bumps,'ride '+j.ride.toFixed(2)+' s, letterbox '+j.bars);
});
soraTest('a ride that ends in the air comes down in the finish',({check})=>{
 const save=saveResult,raf=window.requestAnimationFrame;saveResult=()=>{};window.requestAnimationFrame=()=>0;
 try{
  toggle();run.s=practiceEnd-.3;run.speed=50;run.air=true;run.y=4;run.vy=2;keys.KeyW=true;
  flight={time:2,land:practiceEnd+40,offset:run.offset,shot:2,sig:1,bus:false};cinema.amount=1;step(.01);
  check(mode==='finish','mode '+mode);
  last=1000;for(let t=1000;t<4000;)tick(t+=1000/60);
  check(!run.air&&run.y===0&&!cinema.amount&&!$('cinema').style.boxShadow,'y '+run.y.toFixed(2)+', cinema '+cinema.amount);
 }finally{saveResult=save;window.requestAnimationFrame=raf}
});
