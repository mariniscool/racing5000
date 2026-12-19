soraTest('personal best trace',({check})=>{
 const box=$('lineSetting'),saved=box.checked,key=soraBoard.key(total)+'-line';
 if(practice){
  check(box.disabled&&!bestLine.road.visible,'practice shows the line');return
 }
 try{
  box.checked=true;
  const before=localStorage.getItem(key);
  check(before&&JSON.parse(before).samples.length===3*(total/4+1),'missing completed trace');
  run.s=100;run.time=10;bestLine.frame(run,true);
  check(bestLine.road.visible&&!$('lineDelta').hidden&&bestLine.road.geometry.drawRange.count===120,'trace not drawn');
  check($('lineDelta').textContent.startsWith('PB +'),'gap sign');
  box.checked=false;bestLine.frame(run,true);
  check(!bestLine.road.visible&&$('lineDelta').hidden,'cannot hide trace');
  box.checked=true;
  keepStorage([key],()=>{
   for(const broken of ['{',JSON.stringify({...JSON.parse(before),id:'old'})]){
    localStorage.setItem(key,broken);bestLine.reset();bestLine.frame(run,true);
    check(!bestLine.road.visible,'invalid trace displayed')
   }
  })
 }finally{box.checked=saved;bestLine.reset()}
});

soraTest('showers follow the district, surface and motion setting',({check})=>{
 const q=graphics.chosen,m=motionLevel,r=showerFX.rain;
 try{
  run.speed=43;motionLevel=1;
  for(const level of [0,1,2]){
   graphics.choose(level);
   showerFX.frame(120,run);check(!r.visible,'rain on Sun Pass');
   showerFX.frame(finalCity+150,run);check(r.visible===(level>0),'wrong rain level');
   const count=r.geometry.drawRange.count;
   run.air=true;showerFX.frame(finalCity+150,run);run.air=false;
   check(r.geometry.drawRange.count<count,'spray in air')
  }
  motionLevel=0;showerFX.frame(finalCity+150,run);check(!r.visible,'reduced motion rain')
 }finally{graphics.choose(q);motionLevel=m}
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
  for(const [level,share] of [[0,.3],[1,.6],[2,1]]){
   graphics.choose(level);
   let count=0;
   for(const {userData:{forest:g}} of terrain.tiles.values())if(g){
    count++;
    check(g.instanceCount===Math.round(g.userData.trees*share),'density changed at level '+level)
   }
   check(count>0,'no forest tested')
  }
 }finally{graphics.choose(q)}
});
