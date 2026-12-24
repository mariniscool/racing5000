// The race against five drivers (rivals.js, race.js). raced() drives a whole one the
// way a beginner does: gas, Space held through sharp bends, a key toward them and round
// cars ahead, nothing else. `slowly` takes the gas away where it returns true.
function raced({level=1,heat=1,slowly=()=>false,each=()=>{}}={}){
 race.choose(level);race.heat=heat;reset();change('ready');clearInput();toggle();
 for(let i=0;i<40000&&mode==='drive';i++){
  const c=rivals.field.map(r=>r.d).filter(c=>c.s>run.s&&c.s-run.s<28&&abs(c.offset-run.offset)<2.4&&c.speed<run.speed+1).sort((a,b)=>a.s-b.s)[0];
  soraKeys({dodge:c?{KeyD:c.offset<=0,KeyA:c.offset>0}:null});if(slowly())keys.KeyW=false;
  step(.01);each(i)
 }
 return {mode,time:run.time,place:race.order().indexOf(null)+1,result:race.order().map(r=>r?.name??'YOU').join(),summary:mode==='finish'?$('notice').textContent:''}
}
// Runs fn in a race and puts the time trial back.
const inRace=fn=>{try{return fn()}finally{race.choose(0);reset();change('ready');clearInput()}};
// All but the prize money.
const stored=()=>JSON.stringify(Object.entries(localStorage).filter(([k])=>k!=='sora-garage').sort());
soraTest('the same race twice ends exactly the same, the next one differs',({check})=>{
 if(practice)return;
 inRace(()=>{
  const trace=()=>{const path=[];return JSON.stringify([raced({level:2,heat:3,each:i=>{if(i%500===0)path.push(...rivals.field.map(r=>[r.d.s,r.d.offset,r.d.speed]))}}),path])};
  const first=trace();
  check(first===trace(),'another result from the same race');
  // A restart along the way is the same race, one after the finish another.
  const grid=()=>rivals.field.map(r=>r.d.s).join()+JSON.stringify(rivals.field.map(r=>r.bends)),before=grid();
  reset();const next=grid();toggle();for(let i=0;i<600;i++)step(.01);reset();
  check(before!==next,'the next race is the same one');
  check(grid()===next,'a restart changed the race')
 })
});
// Fifty on each of the two rides make a hundred. The player steers, drives slowly in
// places, or stands still in the middle of the road for a minute.
soraTest('nobody gets stuck in a hundred races, and drifting without nitro wins on EASY',({check})=>{
 if(practice)return;
 const races=world.id==='sunset'||world.id==='sunrise'?50:4;
 inRace(()=>{
  for(let n=0;n<races;n++){
   const level=1+n%3,kind=floor(n/3)%3,label=rivals.levels[level].name+' race '+(n+1);
   let was=null;
   let last=[];
   const parks=()=>kind===2&&run.s>total*.2&&run.time<total*.2/40+60,crawls=()=>kind===1&&run.s%900<200&&run.speed>12;
   const {mode:end,place,time}=raced({level,heat:n+1,slowly:()=>level>1&&(parks()||crawls()),each:i=>{
    // A tap or a landing on another car never throws anyone back.
    const at=[run,...rivals.field.map(r=>r.d)].map(d=>d.s);
    check(at.every((s,j)=>!i||s>last[j]-.3),label+': thrown back at '+Math.round(run.s));last=at;
    if(level>1&&parks()&&run.speed<12)run.speed=run.offset=0;
    if(i%400)return;
    const now=rivals.field.map(r=>r.d.s);
    if(was)rivals.field.forEach((r,j)=>check(r.time||run.time<4||now[j]-was[j]>20,label+': '+r.name+' stands still at '+now[j]));
    was=now
   }});
   check(end==='finish',label+' ended in '+end+' at '+run.s);
   // Who was still on the road has a time too: they drove on to the line.
   const times=race.order().map(r=>r?race.times[r.i]:time);
   check(times.every((t,i)=>t>0&&t<max(time,total/36+60)&&(!i||t>=times[i-1])),label+': '+times);
   check(rivals.field.every(r=>!r.d.wrecks),label+': a rival crashed');
   if(level===1&&races===50)check(place===1,label+': without nitro came '+place)
  }
 })
});
soraTest('the others drift through bends and brake for one only by mistake',({check})=>{
 if(practice)return;
 inRace(()=>{
  race.choose(3);reset();change('ready');toggle();
  let drifts=0,hot=0;
  // All alone, each far from the next, so nobody brakes for a car.
  rivals.field.forEach((r,i)=>{r.d.s=200*i;r.go=0;r.bends.forEach(b=>b.fault='')});
  for(let i=0;i<9000;i++){
   rivals.step(.01,i/100,null);
   for(const r of rivals.field)if(r.d.s<total){
    const near=rivals.field.some(o=>o!==r&&abs(o.d.s-r.d.s)<95);
    check(near||!r.braking,r.name+' brakes at '+Math.round(r.d.s));
    drifts+=r.d.drifting;hot=max(hot,r.d.speed/bendPace(turn(r.d.s)))
   }
  }
  check(total<3000||drifts>500&&hot>1.1,drifts+' steps of drift, '+hot.toFixed(2)+' of the pace')
 })
});
soraTest('a race counts down, shows places and saves no time',({check})=>{
 if(practice)return;
 const before=stored();
 inRace(()=>{
  race.choose(1);reset();change('ready');draw();
  check($('raceHud').hidden&&$('start').textContent.includes('RACE'),'ready screen');
  toggle();keys.KeyW=true;step(.01);draw();
  check(!$('count').hidden&&$('count').textContent==='3'&&run.speed===0,'countdown');
  for(let i=0;i<300;i++)step(.01);draw();
  check(run.speed>5&&run.time>.5&&$('count').hidden===(run.time>.8),'the race is on');
  check(!$('raceHud').hidden&&/^[1-6](ST|ND|RD|TH)$/.test($('place').textContent),'place '+$('place').textContent);
  check(!traffic.flow().length&&traffic.crossS()===null,'the road is not closed');
  const {summary,place}=raced({level:1});
  check($('notice').querySelectorAll('.sectors span').length===6&&$('notice').querySelector('.you'),'result: '+summary);
  check((place===1)===summary.startsWith('YOU WIN'),place+' reads '+summary)
 });
 check(stored()===before,'a race was saved');
});
soraTest('a tap in a race costs a little speed and never ends the ride',({check})=>{
 if(practice)return;
 inRace(()=>{
  race.choose(2);reset();change('ready');toggle();for(let i=0;i<400;i++)step(.01);
  const from=run.bumps;
  rivals.field.forEach((r,i)=>Object.assign(r.d,{s:run.s+(i?200+20*i:7),offset:i?0:run.offset,speed:20,y:0,air:false}));
  Object.assign(run,{speed:45,y:0,air:false});
  let least=45;for(let i=0;i<60;i++){step(.01);least=min(least,run.speed)}
  check(run.bumps===from+1&&mode==='drive','taps: '+(run.bumps-from)+', '+mode);
  check(least>20,'a tap left '+least+' m/s');
  check(run.time===race.clock,'penalty time in a race')
 })
});
soraTest('who crosses the line first has won, also within one step',({check})=>{
 if(practice)return;
 for(const [mine,theirs,place] of [[.05,.3,1],[.3,.05,2]])inRace(()=>{
  race.choose(2);reset();change('ready');toggle();for(let i=0;i<400;i++)step(.01);
  rivals.field.forEach((r,i)=>Object.assign(r.d,{s:i?total/2-20*i:total-theirs,offset:-3,speed:50,y:0,air:false}));
  Object.assign(run,{s:total-mine,offset:3,speed:50,y:0,air:false});step(.01);
  const at=race.order().indexOf(null)+1;
  check(mode==='finish'&&at===place,mine+' m before the line against '+theirs+' m came '+at)
 })
});
soraTest('Enter starts a race that was just chosen',({check})=>{
 if(practice)return;
 inRace(()=>{$('raceBtn').focus();$('raceBtn').click();$('raceLevels').children[1].click();
  check(race.level===2&&!$('raceMenu').open&&document.activeElement===$('start'),'focus on '+document.activeElement.id)})
});
soraTest('the time trial is what it was after a race',({check})=>{
 const ride=()=>{reset();change('ready');clearInput();toggle();keys.KeyW=true;const path=[];for(let i=0;i<900;i++){keys.KeyD=turn(run.s)>.1;keys.KeyA=turn(run.s)<-.1;step(.01);if(i%100===0)path.push(run.s,run.offset,run.time,traffic.flow().map(c=>c.s))}return JSON.stringify(path)};
 const before=ride();
 if(practice){
  race.choose(2);check(race.level===0&&$('raceBtn').hidden,'a race in practice');race.choose(0);return
 }
 inRace(()=>{race.choose(3);reset();change('ready');toggle();for(let i=0;i<900;i++)step(.01)});
 check(ride()===before,'another ride after a race');
 check(document.body.dataset.race==='0'&&$('start').textContent.includes('RIDE'),'menu after a race')
});
soraTest('a race on MEDIUM stays within 350 draw calls and 800,000 triangles',({check})=>{
 if(practice)return;
 const was=graphics.chosen;
 try{inRace(()=>{
  graphics.choose(1);
  race.choose(2);reset();change('ready');toggle();for(let i=0;i<300;i++)step(.01);
  for(let s=80;s<total;s+=total>4000?240:100){
   // All five close ahead: no frame of a race holds more.
   run.s=s;rivals.field.forEach((r,i)=>Object.assign(r.d,{s:s+8+i*14,offset:i%2?3:-3,y:0,air:false}));
   const {calls,triangles}=frameCost();
   check(calls<=350&&triangles<=8e5,calls+' draw calls and '+triangles+' triangles at '+s)
  }
 })}finally{graphics.choose(was)}
});
soraTest('in every car the others drive the same one, and EASY can be won without nitro',({check})=>{
 if(practice)return;
 const long=world.id==='sunset'||world.id==='sunrise',was=graphics.chosen;
 try{graphics.choose(1);inCars((id,fit)=>inRace(()=>{
  for(let heat=1;heat<=(long?4:1);heat++){
   const {mode:end,place,time}=raced({level:1,heat});
   check(end==='finish'&&(!long||place===1),id+': EASY race '+heat+' ended in '+end+', place '+place);
   check(rivals.field.every(r=>r.d.car===id)&&race.order().every(r=>!r||race.times[r.i]<time+40),id+': the others')
  }
  if(!long)return;
  const {mode:end,place}=raced({level:3,heat:1});
  check(end==='finish'&&place>1,id+': HARD without nitro ended in '+end+', place '+place);
  // The fullest frames of a race (the test above).
  reset();change('ready');toggle();for(let i=0;i<300;i++)step(.01);
  for(const s of world.id==='sunrise'?[7040,7280,7520]:[2480,4400,6310]){
   run.s=s;rivals.field.forEach((r,i)=>Object.assign(r.d,{s:s+8+i*14,offset:i%2?3:-3,y:0,air:false}));
   const {calls,triangles}=frameCost();
   check(calls<=350&&triangles<=8e5,id+': '+calls+' draw calls and '+triangles+' triangles at '+s)
  }
 }),garage.slice(1).map(c=>c.id))}finally{graphics.choose(was)}
});
