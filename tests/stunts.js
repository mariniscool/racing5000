// Stunts (game.js, drive.js, play.js): ramps launch the car and it lands on
// the road, pads give a boost of their own, and a jump's slow motion, camera
// and letterbox come back to rest. Rides without a ramp or pad skip.
function stuntJump(motion){
 const ramp=ramps.find(([lip])=>lip-40>=practiceStart&&lip+150<practiceEnd);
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
    shadow.getWorldPosition(v);out.shadow=v.y-road;out.car=car.position.y-road;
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
 if(!j)return;
 check(j.time>1.2&&j.time<1.6&&j.top>3&&j.top<4.5,'flight '+j.time.toFixed(2)+' s, '+j.top.toFixed(2)+' m high');
 check(j.landed,'landed on the road');
 check(abs(j.shadow-.072)<.02&&abs(j.car-.027-j.top)<.2,'shadow '+j.shadow.toFixed(3)+' m over the road, car '+j.car.toFixed(2));
 check(j.slow<.4&&j.amount>.95&&j.bars.includes('vh'),'slow motion '+j.slow.toFixed(2)+', camera '+j.amount.toFixed(2));
 // The flight took longer in real time than on the race clock.
 check(j.flew>j.time*1.5,j.flew.toFixed(2)+' s real for a '+j.time.toFixed(2)+' s flight');
 check(j.rest,'cinema at rest after landing');
});
soraTest('no slow motion or camera move with camera motion off',({check})=>{
 const j=stuntJump(0);
 if(!j)return;
 check(j.slow===1&&!j.bars&&abs(j.flew-j.time)<.05,'slow '+j.slow+', letterbox '+j.bars+', '+j.flew.toFixed(2)+' s real');
 check(j.landed&&j.rest,'landing');
});
soraTest('a boost pad gives its own boost, not a drift boost',({check})=>{
 const pad=pads.find(([s])=>s-30>=practiceStart&&s+60<practiceEnd);
 if(!pad)return;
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
