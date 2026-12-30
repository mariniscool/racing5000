soraTest('personal best trace',({check})=>{
 const box=$('lineSetting'),ghosts=ghost.option,shown=ghosts.checked,saved=box.checked,key=soraBoard.key(soraBoard.board())+'-line';
 if(practice){
  check(box.disabled&&!bestLine.road.visible,'practice shows the line');return
 }
 try{
  box.checked=true;
  const before=localStorage.getItem(key);
  check(before&&JSON.parse(before).samples.length===3*(total/4+1),'missing completed trace');
  const savedLine=JSON.parse(before);
  check(savedLine.exits.length===soraBoard.load(soraBoard.board())[0].boosts,'missing exit markers');
  check(savedLine.samples.some((x,i)=>i%3===0&&!Number.isInteger(x)),'uninterpolated trace');
  run.s=100;run.time=10;bestLine.frame(run,true);
  check(bestLine.road.visible&&!$('lineDelta').hidden&&bestLine.road.geometry.drawRange.count===120,'trace not drawn');
  check($('lineDelta').textContent.startsWith('PB +'),'gap sign');
  const line=bestLine.road.geometry,version=line.attributes.position.version;
  const k=savedLine.exits[0];
  if(sunset||k!==undefined)check(line.attributes.color.getX(k*6)>.95,'release arrow not highlighted');
  run.s+=8;bestLine.frame(run,true);
  check(line.drawRange.start===168&&line.attributes.position.version===version,'trace rebuilt while driving');
  box.checked=false;bestLine.frame(run,true);
  check(!bestLine.road.visible&&$('lineDelta').hidden!==ghost.on,'the gap goes with the ghost');
  ghosts.checked=false;bestLine.frame(run,true);
  check(!bestLine.road.visible&&$('lineDelta').hidden,'cannot hide trace');
  box.checked=true;
  keepStorage([key],()=>{
   for(const broken of ['{',JSON.stringify({...JSON.parse(before),id:'old'})]){
    localStorage.setItem(key,broken);bestLine.reset();bestLine.frame(run,true);
    check(!bestLine.road.visible,'invalid trace displayed')
   }
  })
 }finally{box.checked=saved;ghosts.checked=shown;bestLine.reset()}
});

soraTest('showers and spray follow the district and the surface',({check})=>{
 if(!sunset)return;
 const q=graphics.chosen,{rain,spray,frame}=showerFX,clock=skyTime.value;
 // Drives 40 m from s in so many frames and returns the drops thrown up.
 const roll=(s,frames)=>{
  frame(s-1,run);const before=showerFX.thrown;
  for(let i=0;i<=frames;i++){skyTime.value+=40/43/frames;frame(s+40*i/frames,run)}
  return showerFX.thrown-before
 };
 try{
  run.speed=43;
  for(const level of [0,1,2]){
   graphics.choose(level);
   frame(120,run);check(spray.visible===(level>0),'shaders wait for the first rain');
   check(!roll(120,40)&&!rain.visible&&!spray.visible,'rain on Sun Pass');
   const slow=roll(finalCity+150,20),fast=roll(finalCity+150,80);
   check(rain.visible===(level>0)&&spray.visible===(level>0),'wrong rain level');
   check(level?slow>500&&abs(slow/fast-1)<.05:!slow,'spray depends on the frame rate: '+slow+' and '+fast);
   // Polished tracks hold the pools: beside them the wheels throw up less.
   if(level){const at=run.offset,drops=x=>{run.offset=x;let n=0;for(let s=200;s<1100;s+=100)n+=roll(finalCity+s,20);return n};
    const inside=drops(1.62*half(finalCity+150)/7),beside=drops(1.62*half(finalCity+150)/7+.78);run.offset=at;
    check(inside>beside*1.05,'spray misses the pools in the tracks: '+inside+' and '+beside)}
   run.air=true;check(!roll(finalCity+150,40),'spray in air');run.air=false
  }
  // A new ride starts the clock again: old drops must not come back with it.
  skyTime.value=0;frame(finalCity+150,run);
  check(!showerFX.thrown&&spray.geometry.attributes.from.array.every(v=>v===-1e4),'old spray left')
 }finally{graphics.choose(q);skyTime.value=clock}
});

soraTest('quality recovery has hysteresis',({check})=>{
 const q=graphics.chosen;
 try{
  graphics.choose(1);renderer.setPixelRatio(maxRatio);
  const feed=(n,dt)=>{for(let i=0;i<n;i++)adapt(dt)};
  feed(13,.05);check(graphics.level===0,'medium did not drop');
  feed(240,1/60);check(graphics.level===0,'premature recovery');
  feed(120,1/60);check(graphics.level===1,'did not recover');
  frames=budget=0;feed(13,.05);check(graphics.level===0,'second slowdown ignored');feed(360,1/60);
  check(graphics.level===0&&graphics.chosen===1,'repeated expensive retry')
 }finally{graphics.choose(q);reset()}
});

soraTest('forest coverage is independent of distance',({check})=>{
 const q=graphics.chosen;
 try{
  for(const [level,share] of [[0,.35],[1,.7],[2,1]]){
   graphics.choose(level);
   let count=0;
   for(const {userData:{forest:g}} of terrain.tiles.values())if(g){
    count++;
    check(g.instanceCount===Math.round(g.userData.trees*share),'density changed at level '+level)
   }
   check(count>0||!sunset,'no forest tested')
  }
 }finally{graphics.choose(q)}
});

soraTest('summit lift stays anchored across detail levels and restarts',({check})=>{
 if(!sunset)return;
 const q=graphics.chosen;
 try{
  stream(summit.lift);
  const station=()=>parts.find(p=>p.userData.lift)?.userData.lift;
  const lift=station();
  check(lift?.cars.length===2,'missing cabin pair');
  const snapshot=t=>{lift.update(t);return lift.cars.map(c=>c.position.clone())};
  const fixed=snapshot(0),running=snapshot(7);
  check(running.every((p,i)=>p.distanceTo(fixed[i])>4),'no motion');
  for(const level of [0,1,2]){
   graphics.choose(level);
   check(station()===lift,'quality duplicated the lift');
   for(let t=0;t<24;t+=.25){
    lift.update(t);
    check(lift.cars[0].position.distanceTo(lift.cars[1].position)>=5.39,'cabins intersect');
    check(lift.cars.every(c=>c.position.y-centers[summit.lift].y>13.8),'clearance')
   }
  }
  stream(150);check(!station(),'old lift retained');
  stream(summit.lift);const next=station();next.update(7);
  check(next!==lift&&next.cars.every((c,i)=>c.position.equals(running[i])),'lift not repeatable')
 }finally{graphics.choose(q);stream(practiceStart)}
});

soraTest('wheel contact on decks, touchdown and bus',({check})=>{
 if(!ramps.length)return;
 const d=createDrive(),[lip,lane]=rampLanes[0],saved={...pose};
 try{
  d.s=lip-6;d.offset=lane;d.y=stunt(d.s,lane);
  const slope=2*(d.y-stunt(d.s-.5,lane));
  pose.air=Math.atan(slope);
  const angle=chassisAngle(d,d.y,slope);
  for(const z of [-1.4,1.37]){
   const y=wheelHeight(d,.95,z,z,angle,d.y,slope);
   check(abs(y-.36+d.y-stunt(d.s-z,lane+.95))<1e-6,'tyre off ramp')
  }
  pose.air=-.21;pose.droop=.08;
  for(const under of [0,ROOF]){
   d.s=100;d.y=under;
   for(const z of [-1.4,1.37])check(abs(wheelHeight(d,.95,z,z,chassisAngle(d,under,0),under,0)-.36)<1e-6,'wheel through surface')
  }
  d.y=5;d.air=true;
  check(wheelHeight(d,.95,-1.4,-1.4,0,0,0)<.36,'no airborne droop')
 }finally{Object.assign(pose,saved)}
});
