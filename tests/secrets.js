// The secret places (secrets.js): ways in, the ride through them, what they cost and pay.
// Drives past place p as a bot does, into it when `into`, in what car whatever. The other
// traffic is out of the way.
function secretRide(p,{into=true,nitro=false,reaction=null,each=()=>{}}={}){
 const {tick}=traffic;reset();change('ready');clearInput();toggle();traffic.flow().length=0;traffic.tick=()=>null;
 run.s=max(0,p.from-420);run.speed=60;run.time=20;
 const {bumps,wrecks}=run;let steps=0,next=0,since=-1,target=0;
 try{
  while(mode==='drive'&&(detour||run.s<p.to+60)&&steps++<6000){
   const wants=into&&!detour&&run.s>p.gap[0]-300&&run.s<p.leave+4,aim=p.side*(run.s<p.gap[0]?3.4:6.6),soon=run.offset+.3*run.lateral;
   if(reaction!==null&&detour===p&&run.s>=p.start){
    if(since<0)since=steps;
    if(next<3&&steps-since>=reaction)target=p.badges[next].l;
    soraKeys({nitro,dodge:{KeyD:soon<target-.22,KeyA:soon>target+.22}})
   }else soraKeys({nitro,dodge:wants?{KeyD:soon<aim-.25,KeyA:soon>aim+.25}:null});
   step(.01);each()
   if(detour===p&&next<3&&run.s>=p.badges[next].s){next++;since=steps}
  }
 }finally{traffic.tick=tick}
 return {time:steps/100,ok:mode==='drive'&&run.bumps===bumps&&run.wrecks===wrecks}
}
const openRoad=practice||world.round?[]:secrets.places;
soraTest('every car drives through every secret place, and none wins time on nitro',({check})=>{
 if(!openRoad.length)return;
 const was=model.id;
 try{for(const {id} of garage){
  takeCar(id);
  for(const p of openRoad)for(const nitro of [false,true]){
   const past=secretRide(p,{into:false,nitro});check(!secrets.taken.length,p.id+': the bot of the route went in');
   let inside=0;const through=secretRide(p,{nitro,each(){if(detour===p)inside++}});
   check(inside>300&&secrets.taken.join()===String(p.k),id+' did not get into '+p.id);
   check(through.ok&&!detour,id+' hit something in '+p.id);
   if(nitro)check(through.time>past.time-.1,id+' wins '+(past.time-through.time).toFixed(2)+' s in '+p.id)
  }
 }}finally{takeCar(was);localStorage.removeItem('sora-car')}
});
soraTest('a secret place joins the route where it leaves it, and steers gently',({check})=>{
 for(const p of openRoad){
  const a=[at(p.from,0),at(p.to,0)],b=along(p,()=>[at(p.from,0),at(p.to-.001,0)]);
  check(a.every((v,i)=>v.distanceTo(b[i])<.1),p.id+' ends beside the route');
  check(p.to%64===32,p.id+' ends inside a section, and the world would show too late');
  check(at(p.door,p.side*p.x(p.door)).distanceTo(along(p,()=>at(p.sill,0)))<.6,p.id+': the door is '+at(p.door,p.side*p.x(p.door)).distanceTo(along(p,()=>at(p.sill,0))).toFixed(2)+' m off');
  let sharp=0;along(p,()=>{for(let s=p.from;s<p.to;s+=4)sharp=max(sharp,abs(turn(s)))});
  check(sharp<=.55,p.id+' turns '+sharp.toFixed(2));check(detour===null,'left on the side road')
 }
});
soraTest('a car on the edge goes in, one in its lane drives on, and the camera glides',({check})=>{
 if(!openRoad.length)return;
 const enter=(p,o,steer)=>withoutPicture(()=>{
  reset();change('ready');clearInput();toggle();traffic.flow().length=0;run.s=p.leave-1;run.speed=60;run.time=20;run.offset=o*p.side;run.steer=steer*p.side;keys.KeyW=true;
  draw();const from=camera.position.clone();let far=0,last=from;
  for(let i=0;i<30;i++){step(.01);draw();far=max(far,camera.position.distanceTo(last));last=camera.position.clone()}
  return [detour===p,far]
 });
 for(const p of openRoad){
  const [inside,far]=enter(p,5.6,0);check(inside&&far<1.1,p.id+': '+(inside?'the camera jumps '+far.toFixed(2)+' m':'the edge does not go in'));
  check(enter(p,3.6,1)[0],p.id+' leaves out who steers for it');
  check(!enter(p,3.6,0)[0]&&!enter(p,-3.6,-1)[0],p.id+' takes in who drives by')
 }
});
soraTest('secret places are closed in a race, a chase and a drift run',({check})=>{
 if(!openRoad.length)return;
 const tries=()=>openRoad.some(p=>{reset();toggle();run.s=p.leave-1;run.speed=60;run.time=20;run.offset=5.6*p.side;keys.KeyW=true;secrets.step(Object.assign(run,{s:p.leave+.2}),p.leave-1,.01);draw();return detour||!p.groups.some(g=>g.userData.fence&&g.visible)});
 secrets.build();
 for(const [name,on] of [['race',v=>race.choose(v)],['chase',v=>chase.choose(v)],['drift run',v=>driftRun.choose(v)]])
  try{on(1);check(contest().level>0,'no '+name);check(!tries(),name+' lets a car in, or shows no fence')}finally{on(0);reset();change('ready')}
 draw();check(openRoad.every(p=>!p.groups.some(g=>g.userData.fence&&g.visible)),'the fence stays')
});
soraTest('a secret place stays within 350 draw calls and 800,000 triangles on MEDIUM, and leaves the world as it was',({check})=>{
 if(!openRoad.length)return;
 const was=graphics.chosen,shows=()=>[terrain.root,water,sky,...landmarks].map(o=>o.visible).join();
 try{
  graphics.choose(1);secrets.build();
  const look=(p,s,offset)=>{take(p);run.s=s;run.offset=offset;run.follow=.73*offset;run.speed=60;stream(s);draw()};
  for(const p of openRoad){
   look(null,p.to+30,1);const before=shows();
   for(const [s,on] of [[p.gap[0]-60,0],[p.leave-10,0],[p.deep-2,1],[p.start+4,1],[(p.start+p.end)/2,1],[p.light+6,1],[p.to-20,1]]){
    look(on?p:null,s,on?0:4*p.side);const {calls,triangles}=frameCost();
    check(calls<=350&&triangles<=8e5,p.id+': '+calls+' draw calls and '+triangles+' triangles at '+s);
    check(!on||terrain.root.visible===(s<p.deep||s>=p.light)&&(terrain.root.visible||!turf.visible),p.id+': the hills or their grass at '+s)
   }
   look(null,p.to+30,1);check(shows()===before,p.id+' leaves something hidden or shown')
  }
 }finally{take(null);graphics.choose(was);reset()}
});
soraTest('the sky over a side road meets that of the route at both its ends, clouds and all',({check})=>{
 const seen=(p,s)=>along(p,()=>{setSky(s,0);const {from,to,mix}=horizon;return [...Object.values(skyNow),from.value,to.value,[mix.value]].flatMap(v=>[...v])});
 for(const p of openRoad)for(const s of [p.from,p.to]){const a=seen(null,s),b=seen(p,s);check(a.length>60&&a.every((x,i)=>abs(x-b[i])<1e-4),p.id+' has another sky at '+s)}
 setSky(run.s)
});
soraTest('a secret pays once, all of a road win a paint, and broken storage loses nothing',({check})=>{
 if(!openRoad.length)return;
 keepStorage(['sora-secrets','sora-garage'],()=>{
  secrets.log.forget();localStorage.setItem('sora-secrets','{broken');localStorage.removeItem('sora-garage');
  const {money}=wallet,find=p=>{reset();toggle();take(p);run.s=p.start-.1;run.speed=60;run.time=20;run.offset=0;keys.KeyW=true;step(.01)};
  const paint=shop.paint.find(x=>x.secret===world.id),all=shop.paint.find(x=>x.secret==='all');
  openRoad.forEach((p,i)=>{
   check(!wallet.has('paint',paint.id)&&!wallet.buy('paint',paint.id,'coupe'),'the paint came early');
   find(p);check(secrets.log.has(p.id)&&$('secretNote').textContent.includes(p.name)&&wallet.money===money+(i+1)*pay.secret,p.id+' paid '+(wallet.money-money));
   find(p);check(wallet.money===money+(i+1)*pay.secret&&$('secretNote').textContent.startsWith('SECRET PLACE'),p.id+' pays twice')
  });
  check(wallet.has('paint',paint.id)&&!wallet.has('paint',all.id),'the paint of the road');
  check(secrets.tally.startsWith(openRoad.length+' /'),'counts '+secrets.tally);
  secrets.list();check($('secretList').querySelectorAll('img').length===openRoad.length&&$('secretList').querySelectorAll('.hint').length>=3,'the list')
 });
});
soraTest('every secret place has its own sound all the way, and nothing of the world outside',({check})=>{
 for(const p of secrets.places)along(p,()=>{for(const s of [p.deep+1,(p.start+p.end)/2,p.light-1]){
  const heard=Object.entries(ambience.levels({s,offset:0})).filter(([,[loud]])=>loud>0).map(([name])=>name);
  check(heard.join()===p.sound[0],p.id+' at '+Math.round(s)+' sounds of '+heard)
 }})
});
soraTest('three badges in one visit pay once per set and keep their collection',({check})=>{
 if(!openRoad.length)return;
 keepStorage(['sora-secrets','sora-garage'],()=>{
  secrets.log.forget();localStorage.setItem('sora-secrets','["future"]');
  try{
   for(const p of openRoad){
    function visit(miss){
     reset();change('ready');toggle();take(p);
     const money=wallet.money;
     for(const [i,{s,l}] of p.badges.entries()){
      check(s>p.start&&s<p.end&&abs(l)+1.4<half(s),'unreachable '+p.id);
      run.s=s+.4;run.offset=miss&&i===1?(l>0?-4:4):l;
      secrets.step(run,s-.4,.01)
     }
     return wallet.money-money
    }
    check(visit(true)===0&&secrets.hits===2,'a missed badge paid in '+p.id);
    check(visit(false)===pay.set&&secrets.log.has('set-'+p.id),'first set '+p.id);
    check(visit(false)===pay.repeat&&secrets.hits===3,'repeat '+p.id)
   }
   check(JSON.parse(localStorage.getItem('sora-secrets')).includes('future'),'unknown discovery lost')
  }finally{secrets.log.forget();reset()}
 })
});
