// Stunts (road.js, drive.js, play.js): ramps launch the car and it lands on
// the road, pads give a boost of their own, and the chase camera films it all in
// real time. Rides without a ramp or pad skip.
soraTest('a ramp launches the car and it lands on the road',({check})=>{
 const ramp=rampLanes.find(([lip])=>lip-40>=practiceStart&&lip+150<practiceEnd);
 if(!ramp)return check(practice||!sunset,'no jump');
 const [lip,lane]=ramp,raf=window.requestAnimationFrame;let flew=0,top=0,shadow,height,far=0,near=99;
 window.requestAnimationFrame=()=>0;
 try{
  toggle();run.s=lip-30;run.offset=lane;run.speed=70;run.surge=1;keys.KeyW=true;
  last=1000;
  for(let t=1000,i=0;i<600&&mode==='drive'&&(run.s<lip+5||run.air);i++){
   tick(t+=1000/60);
   if(run.air){flew+=1/60;top=max(top,run.y);const d=camera.position.distanceTo(car.position);far=max(far,d);near=min(near,d)}
   if(run.air&&!shadow&&run.vy<0){
    const v=V(),road=at(run.s,run.offset,0).y;
    graphics.shade.contact.getWorldPosition(v);shadow=v.y-road;height=car.position.y-road-run.y
   }
  }
 }finally{window.requestAnimationFrame=raf}
 const time=run.airTime;
 check(time>1.2&&time<1.6&&top>3.6&&top<4.9,'flight '+time.toFixed(2)+' s, '+top.toFixed(2)+' m high');
 check(!run.air&&run.y===0&&mode==='drive','landed on the road');
 check(abs(shadow-.077)<.02&&abs(height-.027)<.2,'shadow '+shadow.toFixed(3)+' m over the road, car '+height.toFixed(2));
 check(abs(flew-time)<.05,'slow motion: '+flew.toFixed(2)+' s real for a '+time.toFixed(2)+' s flight');
 check(near>6.15&&far<8.85,'the camera left the chase: '+near.toFixed(1)+' to '+far.toFixed(1)+' m');
});
soraTest('a boost pad gives its own boost, not a drift boost',({check})=>{
 const pad=padLanes.find(([s])=>s-30>=practiceStart&&s+60<practiceEnd);
 if(!pad)return check(practice||!sunset,'no boost pad');
 const [s,lane]=pad;
 toggle();run.s=s-20;run.offset=lane;run.speed=64;keys.KeyW=true;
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
function busRun(speed,lane){
 if(busJump<practiceStart||busJump+250>practiceEnd)return null;
 const out={ride:-1,coach:'',slid:false};
 toggle();run.s=busJump-480;run.offset=lane;keys.KeyW=true;
 for(let i=0;i<1500&&mode==='drive'&&run.s<busJump+300;i++){
  if(!run.air&&run.s<busJump)run.speed=speed;
  keys.KeyD=run.offset<lane-.3;keys.KeyA=run.offset>lane+.3;
  if(!out.held&&traffic.bus()?.ride>=0)keys.Space=out.held=true;
  step(.01);
  const b=traffic.bus();out.slid||=run.drifting&&run.y>1;
  if(b.ride>=0&&b.ride<RIDE){
   out.ride=b.ride;
   if(b.ride>1&&!out.coach){draw();out.coach=$('coach').textContent}
  }
 }
 return Object.assign(out,{mode,bumps:run.bumps,road:!run.air&&run.y===0,ahead:run.s-traffic.bus().s})
}
soraTest('a fast car rides the bus, a slow one never touches it',({check})=>{
 const j=busRun(70,1.65);
 if(!j)return check(practice||!sunset,'no jump');
 check(!j.slid,'drifted on the roof');
 check(j.ride>RIDE-.02&&j.coach==='BUS RIDE','ride '+j.ride.toFixed(2)+' s, '+j.coach);
 check(j.mode==='drive'&&!j.bumps&&j.road&&j.ahead>6,j.mode+', bumps '+j.bumps+', '+j.ahead.toFixed(1)+' m ahead of the bus');
 reset();change('ready');clearInput();
 const k=busRun(43,2.7);
 check(k.ride<0&&k.mode==='drive'&&!k.bumps&&k.road,'slow: ride '+k.ride+', '+k.mode+', bumps '+k.bumps);
});
soraTest('the bus takes a car from either side of its ramp',({check})=>{
 const j=busRun(70,2.7);
 if(!j)return check(practice||!sunset,'no jump');
 check(j.ride>RIDE-.02&&!j.bumps,'ride '+j.ride.toFixed(2)+' s');
});
soraTest('a ride that ends in the air comes down in the finish',({check})=>{
 const save=saveResult,raf=window.requestAnimationFrame;saveResult=()=>{};window.requestAnimationFrame=()=>0;
 try{
  toggle();run.s=practiceEnd-.3;run.speed=50;run.air=true;run.y=4;run.vy=2;keys.KeyW=true;
  step(.01);
  check(mode==='finish','mode '+mode);
  last=1000;for(let t=1000;t<4000;)tick(t+=1000/60);
  check(!run.air&&run.y===0,'y '+run.y.toFixed(2));
 }finally{saveResult=save;window.requestAnimationFrame=raf}
});
