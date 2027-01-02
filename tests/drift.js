// The drift run (drift.js). drifted() drives a whole one: gas, Space through the bends and
// a key toward them like a beginner, or with `swing` also from zone to zone.
function drifted({swing=false,nitro=false,each=()=>{}}={}){
 driftRun.choose(1);reset();change('ready');clearInput();toggle();soraDrift=0;
 for(let i=0;i<40000&&mode==='drive';i++){
  if(!swing)soraKeys({nitro,dodge:null});
  else{
   const s=run.s,v=run.speed,z=judge.zones.find(z=>z.to>s+4&&!z.done),c=judge.corners.find(([a,b])=>s>=a-.2*v&&s<b),wide=half(s)-2.9;
   const near=z&&s>z.from-5,to=clamp(z&&z.from-s<.7*v?judge.lane(z,max(s,z.from)):c?c[2]*1.5:0,-wide,wide),off=to-run.offset-.25*run.lateral;
   let right=off>.12,left=off<-.12;if(!right&&!left&&near){right=run.steer>0;left=!right}
   Object.assign(keys,{KeyW:true,KeyS:false,Space:!!(c||z&&z.from-s<.5*v),KeyD:right,KeyA:left})
  }
  step(.01);each(i)
 }
 return {mode,score:judge.score,...judge.stats,wrecks:run.wrecks}
}
// Runs fn in a drift run and puts the time trial back.
const inDrift=fn=>keepStorage(['sora-garage','sora-car','sora-drift'],()=>{try{return fn()}finally{driftRun.choose(0);reset();change('ready');clearInput()}});
const medalOf=score=>world.drift.filter(g=>score>=g).length;
soraTest('the same drift run twice earns exactly the same',({check})=>{
 if(practice)return;
 inDrift(()=>{const first=JSON.stringify(drifted({swing:true}));check(first===JSON.stringify(drifted({swing:true})),'another score: '+first)})
});
soraTest('drifting through the bends earns silver in every car, the zones too SORA',({check})=>{
 if(practice||!realRide())return;
 inDrift(()=>{
  for(const {id} of garage){
   takeCar(id);
   const plain=drifted(),full=drifted({swing:true});
   check(plain.mode==='finish'&&medalOf(plain.score)>=2&&medalOf(plain.score)<4,id+' without zones: '+JSON.stringify(plain));
   check(medalOf(full.score)===4&&!full.wrecks&&full.zones>.7*judge.zones.length,id+' with zones: '+JSON.stringify(full))
  }
  takeCar('coupe')
 })
});
soraTest('holding one key all the way earns no medal',({check})=>{
 if(practice||!realRide())return;
 inDrift(()=>{
  for(const {id} of garage)for(const key of ['KeyA','KeyD']){
   takeCar(id);driftRun.choose(1);reset();change('ready');clearInput();toggle();
   Object.assign(keys,{KeyW:true,Space:true,[key]:true});for(let i=0;i<40000&&mode==='drive';i++)step(.01);
   check(mode==='finish'&&!medalOf(judge.score),id+' with '+key+': '+judge.score+' in '+mode)
  }
  takeCar('coupe')
 })
});
soraTest('every zone lies on the road, clear of ramps, pads and crossings',({check})=>{
 if(practice)return;
 const {zones,wide}=judge;
 if(realRide())check(zones.length>30&&zones.length<60,zones.length+' zones');
 zones.forEach((z,i)=>{
  const label='zone at '+z.from;
  check(z.to>z.from+20&&z.from>0&&z.to<total&&(!i||z.from>=zones[i-1].to),label+': its length or order');
  for(let s=z.from;s<=z.to;s+=4)check(abs(judge.lane(z,s))+wide<half(s)-.2,label+': over the edge');
  if(judge.corners.some(([a,b])=>z.from>=a&&z.to<=b))return;
  for(const [s,l] of [...ramps,...pads])check(!(s>z.from-10&&s<z.to+10&&abs(l*spread(s)-judge.lane(z,s))<wide+1.4),label+': on a ramp or pad');
  check(!crossings.some(s=>s>z.from-12&&s<z.to+12),label+': on a crossing')
 })
});
soraTest('a zone counts where it is drawn, also where the road gets wider or narrower',({check})=>{
 if(practice)return;
 inDrift(()=>{
  driftRun.choose(1);reset();const {position,look}=driftRun.root.geometry.attributes,p=V(),q=V(),car=createDrive();
  for(const z of judge.zones)for(let i=z.at;i<z.at+z.count;i+=18){
   // The middle of the arrows, where a piece of the zone begins.
   const s=z.from+look.getX(i+1);toRoad(p.fromBufferAttribute(position,i+1),s,q);check(!look.getY(i+1)&&abs(q.x-s)<.1,'not its middle');
   for(const [off,counts] of [[-1.8,true],[1.8,true],[-2,false],[2,false]]){
    judge.reset(car);Object.assign(car,{s:s+.6,offset:q.y+off,speed:60,drifting:true,slip:.5});judge.step(car,.01,s);
    if(s+.6<z.to)check(z.got>0===counts,'the zone at '+z.from+', '+off+' m off its middle at '+s.toFixed(0)+' m: '+z.got)
   }
  }
 })
});
// The judge alone, with a car that is told what to do.
soraTest('a chain is banked, cut short by the rail and lost in a crash',({check})=>{
 if(practice||judge.corners.length<4)return;
 const [first,second]=judge.corners,car=createDrive();
 const go=(from,to,change)=>{for(let s=from;s<to;s+=.6){Object.assign(car,{s:s+.6,speed:60,impact:0,...change});judge.step(car,.01,s)}};
 const slide=side=>({drifting:true,slip:.5*side}),straight={drifting:false,slip:0},stand=(seconds,change)=>{for(let t=0;t<seconds-1e-9;t+=.01){Object.assign(car,{impact:0,...straight,...change});judge.step(car,.01,car.s)}};
 // Outside every zone, so only bends count.
 const start=()=>{judge.reset(car);for(const z of judge.zones)z.done=true;go(first[0],first[1]-1,slide(way*first[2]));go(second[0],second[1]-1,slide(way*second[2]))};let way=1;
 way=-1;start();check(judge.times===1,'sliding out of a bend counted');way=1;
 start();const pot=judge.pot;
 check(judge.times===3&&pot>1000&&judge.score===0,'two bends: '+judge.times+', '+pot);
 stand(judge.LINK-.1);check(judge.score===0,'banked too early');
 stand(.2);check(abs(judge.score-3*pot)<=30&&!judge.pot&&judge.times===1,'banked '+judge.score+' of '+pot);
 start();stand(5,{boost:1});check(judge.pot===pot,'nitro did not stop the countdown');
 stand(5,{boost:0,air:true});check(judge.pot===pot,'nor did a jump');car.air=false;
 start();stand(.01,{impact:1});check(abs(judge.score-pot)<=10,'the rail left '+judge.score+' of '+pot);
 start();car.wrecks++;stand(.01);check(judge.score===0&&!judge.pot,'a crash left '+judge.score);
 // Swinging over a plain straight keeps nothing alive.
 start();let side=1;
 for(let i=0;i<350;i++){if(i%60===0)side*=-1;Object.assign(car,{s:second[1]+20,drifting:true,slip:.4*side});judge.step(car,.01,car.s-.1)}
 check(judge.score>=3*pot-30,'a straight kept the chain');
 judge.reset(run)
});
soraTest('a drift run pays and keeps its score, and leaves times, race and time trial as they were',({check})=>{
 if(practice){driftRun.choose(1);check(!driftRun.level&&$('driftBtn').hidden,'a drift run in practice');return}
 const ride=()=>{reset();change('ready');clearInput();toggle();keys.KeyW=true;const path=[];for(let i=0;i<900;i++){keys.KeyD=turn(run.s)>.1;keys.KeyA=turn(run.s)<-.1;step(.01);if(i%100===0)path.push(run.s,run.offset,run.time,traffic.flow().map(c=>c.s))}return JSON.stringify(path)};
 const duel=()=>inRace(()=>JSON.stringify(raced({level:2,heat:1}))),before=ride(),dueled=duel(),saved=stored();
 inDrift(()=>{
  localStorage.removeItem('sora-drift');
  const money=wallet.money,{score}=drifted(),text=$('notice').textContent,kept=driftRun.list();
  check(mode==='finish'&&!traffic.flow().length&&text.includes(score.toLocaleString('en-US')),mode+': '+text);
  if(world.hidden)check(!kept.length&&wallet.money===money,'a hidden world kept something');
  else{
   check(kept.length===1&&kept[0].score===score,'kept '+JSON.stringify(kept));
   check(wallet.money===money+purse.total&&purse.lines.length===2&&purse.lines[1][1]===pay.drift[medalOf(score)],'paid '+JSON.stringify(purse.lines));
   for(let i=0;i<6;i++){reset();toggle();keys.KeyW=true;run.s=judge.corners[0][0];run.speed=60;for(let j=0;j<60;j++){keys.Space=keys[turn(run.s)>0?'KeyD':'KeyA']=true;step(.01)}run.s=total-1;step(.01);step(.05)}
   check(driftRun.list().length===5&&driftRun.list()[0].score===score,'the best five: '+driftRun.list().map(x=>x.score))
  }
  check(!text.includes('Place'),'like a time trial: '+text)
 });
 check(stored()===saved,'something else was saved');
 check(ride()===before,'another ride after a drift run');check(duel()===dueled,'another race after a drift run');
 check(document.body.dataset.race==='0'&&$('start').textContent.includes('RIDE')&&!driftRun.dye.value.w,'menu after a drift run')
});
soraTest('the best runs survive whatever is stored',({check})=>{
 if(practice)return;
 inDrift(()=>{
  for(const raw of ['','null','7','[]','{nonsense','{"'+world.board+'":7}','{"'+world.board+'":[null,{"score":"x"},{"score":-4,"car":"coupe"},{"score":9,"car":"tank"},{"score":50,"car":"coupe"}]}']){
   localStorage.setItem('sora-drift',raw);$('driftBtn').click();
   const n=raw.includes('50')?1:0;
   check(driftRun.list().length===n&&$('driftRows').children.length===n&&$('driftBest').hidden===!n,'from '+raw);$('driftMenu').close()
  }
 })
});
soraTest('only one of race, chase and drift run is on',({check})=>{
 if(practice)return;
 inDrift(()=>{
  $('driftBtn').click();$('driftGo').click();
  check(driftRun.level===1&&contest()===driftRun&&!$('driftMenu').open&&document.activeElement===$('start')&&$('switch').href.includes('drift=1'),'the drift run did not come on');
  race.choose(2);check(!driftRun.level&&contest()===race&&race.level===2,'with a race');
  driftRun.choose(1);check(!race.level&&contest()===driftRun,'after a race');
  chase.choose(1);check(!driftRun.level&&contest()===chase,'with a chase');
  driftRun.choose(1);check(!chase.level&&contest()===driftRun&&document.body.dataset.race==='1','after a chase');
  $('driftTrial').click();check(contest()===race&&!race.level&&!driftRun.root.visible&&!$('switch').href.includes('drift'),'no way back')
 })
});
soraTest('a drift run on MEDIUM stays within 350 draw calls and 800,000 triangles',({check})=>{
 if(practice)return;
 const was=graphics.chosen;
 try{inDrift(()=>{
  graphics.choose(1);let last=-1e3;
  drifted({swing:true,each:()=>{if(mode!=='drive'||run.s<last+300)return;last=run.s;const {calls,triangles}=frameCost();check(calls<=350&&triangles<=8e5,calls+' draw calls and '+triangles+' triangles at '+Math.round(run.s))}})
 })}finally{graphics.choose(was)}
});
