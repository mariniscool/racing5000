// The police chase (police.js, chase.js). chased() drives a whole one: gas, Space held
// through sharp bends, a key toward them and round what is in the way. Without `nitro`
// it is a beginner, who never earns any.
// Its keys for one step. hunt: with nitro it goes for the police instead of round them.
function chaseKeys({nitro=false,hunt=false}={}){
 const s=run.s,wide=half(s)-1.6,l=run.offset;
 let to=null;
 const b=police.blocks.find(b=>!b.done&&b.s>s-3&&b.s-s<190);
 if(b)to=b.gap??(l>b.lane?1:-1)*5+b.lane;
 const x=police.spikes.find(x=>x.s>s&&x.s-s<150);
 if(x)to=x.offset>0?x.offset-4:x.offset+4;
 const rams=hunt&&run.boost>.2,u=to===null&&police.units.filter(u=>u.d&&u.state==='hunt'&&u.d.s-s>-1&&u.d.s-s<(rams?60:32)&&(rams||abs(u.d.offset-l)<2.5)).sort((a,b)=>a.d.s-b.d.s)[0];
 if(u)to=rams?u.d.offset:u.d.offset+(u.d.offset>0?-3.2:3.2);
 if(to!==null)to=clamp(to,-wide,wide);
 soraKeys({nitro,dodge:to===null?null:{KeyD:l<to-.35,KeyA:l>to+.35}})
}
function chased({level=1,heat=1,nitro=false,each=()=>{}}={}){
 chase.choose(level);chase.heat=heat;reset();change('ready');clearInput();toggle();soraDrift=0;
 for(let i=0;i<40000&&mode==='drive';i++){chaseKeys({nitro});step(.01);each(i)}
 return {mode,time:run.time,s:run.s,wrecks:run.wrecks,downs:chase.downs}
}
// Runs fn in a chase and puts the time trial back.
const inChase=fn=>keepStorage(['sora-garage','sora-car'],()=>{try{return fn()}finally{chase.choose(0);reset();change('ready');clearInput()}});
const realRide=()=>!world.hidden;
soraTest('the same chase twice ends exactly the same, the next one differs',({check})=>{
 if(practice)return;
 inChase(()=>{
  const trace=()=>{const path=[];return JSON.stringify([chased({level:3,heat:2,nitro:true,each:i=>{if(i%400===0)path.push(run.s,police.caught,...police.units.map(u=>u.d?.s))}}),path])};
  const first=trace();
  check(first===trace(),'another end of the same chase');
  const road=()=>JSON.stringify(police.blocks.map(b=>[b.s,b.gap])),before=road();
  reset();const next=road();toggle();for(let i=0;i<600;i++)step(.01);reset();
  check(before!==next||police.blocks.length<2,'the next chase is the same one');
  check(road()===next,'a restart changed the chase')
 })
});
// Nobody ever has to brake: whoever drifts and steers gets there, also without nitro.
soraTest('gas, drifts and steering are enough to escape',({check})=>{
 if(practice)return;
 let rides=0,escapes=0;
 inChase(()=>{
  for(const level of [1,2,3])for(let heat=1;heat<=(realRide()?level===1?12:8:2);heat++){
   const label=police.levels[level].name+' chase '+heat;let last=0,most=0;
   const r=chased({level,heat,nitro:level>1||heat%2===0,each:()=>{check(run.s>last-.3,label+': thrown back at '+Math.round(run.s));last=run.s;most=max(most,police.caught)}});
   // EASY is for everybody. This simple driver often loses the others, but not always.
   check(r.mode==='finish'||level>1&&police.held,label+' ended in '+r.mode+' at '+Math.round(r.s));
   if(level>1){escapes+=r.mode==='finish';rides++}
   if(level===1&&realRide())check(r.wrecks<=2&&most<.8,label+': '+r.wrecks+' crashes, caught '+most.toFixed(2))
  }
  check(!realRide()||escapes>=3&&escapes<=13,escapes+' escapes from '+rides+' chases')
 })
});
soraTest('every roadblock shows long before and leaves a way through',({check})=>{
 if(practice)return;
 inChase(()=>{
  let count=0;
  for(const level of [1,2,3])for(let heat=1;heat<9;heat++){
   chase.choose(level);chase.heat=heat;reset();
   for(const b of police.blocks){
    const label=police.levels[level].name+' '+heat+' at '+Math.round(b.s);count++;
    if(b.kind==='jump'){check(abs(b.s-b.lip-19)<1&&half(b.s)-1>2.4+abs(b.lane)-2*abs(b.lane)*(b.lane!==0),label+': no way past');continue}
    check(half(b.s)-.9>=abs(b.gap),label+': the gap is off the road');
    for(const c of b.cars)check(abs(c.offset-b.gap)>=1.6+2.35-.01&&abs(c.offset)<half(b.s)+1.8,label+': a car at '+c.offset.toFixed(1)+', gap '+b.gap.toFixed(1));
    for(const f of b.fences)check(abs(f.offset-b.gap)>=1.6+f.wide/2,label+': a fence in the gap');
    check(!tunnelRanges.some(([from,to])=>from<b.s+20&&to>b.s-70),label+': in a tunnel');
    for(let s=b.s-150;s<b.s;s+=10)check(abs(turn(s))<.13,label+': behind a bend')
   }
  }
  check(!realRide()||count>60,count+' roadblocks')
 })
});
soraTest('who stands still is busted, keeps the money and can go again',({check})=>{
 if(practice)return;
 inChase(()=>{
  chase.choose(3);reset();change('ready');draw();
  check($('chaseHud').hidden&&$('start').textContent.includes('CHASE'),'ready screen');
  toggle();keys.KeyW=true;for(let i=0;i<900;i++)step(.01);draw();
  check(!$('chaseHud').hidden&&!$('mirror').hidden,'no mirror');
  clearInput();let slowest=1e9;
  for(let i=0;i<6000&&mode==='drive';i++){run.speed=min(run.speed,3);step(.01);if(police.held)slowest=min(slowest,run.speed)}
  draw();
  check(police.held&&mode==='crash'&&slowest<.5,mode+' after a minute, caught '+police.caught.toFixed(2));
  check($('notice').textContent.startsWith('BUSTED')&&$('held').hidden&&$('start').textContent.includes('NEXT CHASE'),'reads '+$('notice').textContent);
  $('start').click();check(mode!=='crash'&&!police.held&&police.caught===0,'no new chase')
 })
});
soraTest('who stops in front of a roadblock is busted all the same',({check})=>{
 if(practice||!realRide())return;
 inChase(()=>{
  for(const n of [2,4]){
   chase.choose(2);reset();change('ready');toggle();keys.KeyW=true;for(let i=0;i<700;i++)step(.01);clearInput();
   const b=police.blocks[n];let i=0;
   for(;i<6000&&mode==='drive';i++){Object.assign(run,{s:b.s-9,speed:0,safe:0});step(.01)}
   check(police.held&&mode==='crash','9 m before the roadblock at '+Math.round(b.s)+' for '+i/100+' s: caught '+police.caught.toFixed(2))
  }
 })
});
soraTest('an arrest never runs over the line, and one tap of gas leaves its result standing',({check})=>{
 if(practice||total<3000)return;
 inChase(()=>{
  // Slow on the last metres with the police beside: that is still an escape.
  chase.choose(3);reset();change('ready');toggle();keys.KeyW=true;for(let i=0;i<700;i++)step(.01);
  Object.assign(run,{s:total-120,offset:0,y:0,air:false,safe:0});
  police.units.forEach(u=>{if(u.d){u.d.s=run.s-12;u.state='hunt'}});
  for(let i=0;i<3000&&mode==='drive';i++){run.speed=min(run.speed,9);step(.01)}
  const text=$('notice').textContent,won=purse.lines.some(([what])=>what==='ESCAPED');
  check(won===text.startsWith('ESCAPED')&&won===(mode==='finish'),mode+', paid '+won+': '+text);
  // Caught halfway.
  reset();change('ready');toggle();keys.KeyW=true;for(let i=0;i<900;i++)step(.01);clearInput();
  for(let i=0;i<6000&&mode==='drive';i++){run.speed=min(run.speed,3);step(.01)}
  check(mode==='crash'&&chase.held,'not caught');
  dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));check(mode==='crash','one tap wiped the result')
 })
});
soraTest('a police car beside the player attacks, one that stays there fills the bar, nitro empties it',({check})=>{
 if(practice||total<3000)return;
 inChase(()=>{
  // Straight on at full speed with one beside, from where the road is open.
  const start=police.spots.find(s=>s>500&&[0,60,120,180,240,300].every(q=>abs(turn(s+q))<.1))??police.spots[0];
  const meet=level=>{
   chase.choose(level);reset();change('ready');toggle();keys.KeyW=true;for(let i=0;i<700;i++)step(.01);
   police.blocks.length=police.spikes.length=0;
   Object.assign(run,{s:start,offset:0,speed:65,y:0,air:false,safe:0,boost:0,pad:0,lateral:0,drifting:false});
   const u=police.units.find(u=>u.d);for(const o of police.units)if(o!==u){o.d=null;o.state='away'}
   Object.assign(u.d,{s:start-1,offset:3.1,speed:65,y:0,air:false,lateral:0});Object.assign(u,{state:'hunt',act:'tail',wait:0});
   return u
  };
  for(const level of [1,2,3]){
   const u=meet(level),name=police.levels[level].name;let time=0,hit=false;
   while(u.act==='tail'&&time<9){step(.01);time+=.01}
   check(time<[0,6,4,2.5][level],name+': nothing for '+time.toFixed(1)+' s');
   Object.assign(meet(level),{act:'side',side:1,t:0,hit:0,blows:0,swung:false});time=0;
   while(!hit&&time<4){const v=run.speed,l=run.lateral,b=run.bumps;step(.01);time+=.01;hit=run.bumps>b&&run.speed<v*(1-.8*police.levels[level].bite)&&run.lateral<l-3}
   check(hit,name+': no swing')
  }
  const u=meet(3);let before=police.caught;
  for(let i=0;i<150;i++){Object.assign(run,{speed:65,offset:0,safe:0});if(!u.d)break;Object.assign(u.d,{s:run.s-1,offset:3.1,speed:65});step(.01)}
  const filled=police.caught;check(filled>before+.03,'beside for 1.5 s: '+filled);
  run.boost=1.5;for(let i=0;i<50;i++)step(.01);
  check(police.caught<=filled*.4,'nitro left '+police.caught+' of '+filled)
 })
});
// The whole way: boxed in on a full road, brought to a stop, and nothing of it left after.
soraTest('who is boxed in at full speed is stopped, not over the line and not through a roadblock',({check})=>{
 if(practice||total<3000)return;
 inChase(()=>{
  let caught=0;
  for(const from of [total*.3,total*.5,total*.7,total-420,total-320])for(const level of [2,3]){
   chase.choose(level);reset();change('ready');toggle();keys.KeyW=true;for(let i=0;i<700;i++)step(.01);
   Object.assign(run,{s:from,offset:0,y:0,air:false,safe:0,boost:0,pad:0,glued:true});police.spikes.length=0;
   police.units.forEach((u,i)=>{if(u.d){Object.assign(u.d,{s:run.s-2-6*i,offset:i%2?3:-3,speed:65,y:0,air:false});u.state='hunt'}});
   let at=0;
   for(let i=0;(i<4000||police.held)&&mode==='drive';i++){
    if(!police.held)run.speed=max(run.speed,60);
    step(.01);
    check(!police.units.some(u=>u.act==='tail'&&u.swung),'a car that let go still swings');
    if(police.held&&!at){at=run.s;check(run.speed>30&&!police.blocks.some(b=>!b.done&&b.s>run.s&&b.s-run.s<run.speed**2/46),'caught in front of a roadblock')}
   }
   check(!at||mode==='crash'&&run.s<total&&run.speed<1.1&&!run.air,'caught at '+Math.round(at)+', then '+mode+' at '+Math.round(run.s)+' with '+run.speed.toFixed(1));
   check(police.held===$('notice').textContent.startsWith('BUSTED'),'reads '+$('notice').textContent);
   caught+=at>0;reset();check(!run.glued&&!police.held,'the next ride starts caught')
  }
  check(caught>1||!realRide(),caught+' arrests')
 })
});
// A hit with nitro throws a police car aside; it comes back broken, until it has had enough.
soraTest('on nitro a police car is thrown aside, comes back broken and is out in the end, without it a push costs little',({check})=>{
 if(practice||total<3000)return;
 inChase(()=>{
  const start=police.spots.find(s=>s>500&&[0,60,120,180,240,300].every(q=>abs(turn(s+q))<.1))??police.spots[0];
  const place=(u,boost)=>{
   Object.assign(run,{s:start,offset:0,speed:70,y:0,air:false,safe:0,boost,pad:0,lateral:0,drifting:false});
   Object.assign(u.d,{s:start+3,offset:1.8,speed:62,y:0,air:false,lateral:0,contact:false});Object.assign(u,{state:'hunt',act:'tail',wait:9,daze:0,struck:0,touch:0})
  };
  for(const level of [1,2,3])for(const kind of [0,1]){
   chase.choose(level);reset();change('ready');toggle();keys.KeyW=true;for(let i=0;i<700;i++)step(.01);police.blocks.length=police.spikes.length=0;
   const name=police.levels[level].name+(kind?', heavy':''),u=police.units.find(u=>u.d);for(const o of police.units)if(o!==u){o.d=null;o.state='away'}
   Object.assign(u,{kind,armour:1});let hits=0;
   while(u.d&&hits<9){
    place(u,1.5);const downs=chase.downs,left=u.armour,boost=run.boost;hits++;let away=0;
    for(let i=0;i<60;i++){step(.01);if(u.d)away=max(away,abs(u.d.offset-run.offset))}
    check(run.speed>66&&run.boost>0&&!run.wrecks,name+': the player lost '+(70-run.speed).toFixed(1)+' m/s');
    if(!u.d){check(chase.downs===downs+1,name+': out without a takedown');break}
    check(u.armour<left-.15&&away>3&&u.d.speed<run.speed-6&&u.daze>0,name+', hit '+hits+': '+[left,u.armour,away,u.d.speed].map(x=>x.toFixed(2)));
    // Then it finds its wheels again, and it shows.
    for(let i=0;i<250;i++)step(.01);if(!u.d)break;
    check(!(u.daze>0)&&abs(u.twist-2*PI*Math.round(u.twist/2/PI))<.05,name+' still turns: '+u.twist.toFixed(2))
   }
   check(hits>=(kind?3:2)&&hits<=(kind?6:3),name+' is out after '+hits+' hits')
  }
  chase.choose(3);reset();change('ready');toggle();keys.KeyW=true;for(let i=0;i<700;i++)step(.01);
  police.blocks.length=police.spikes.length=0;const u=police.units.find(u=>u.d);if(!u)return;place(u,0);
  const downs=chase.downs;for(let i=0;i<40;i++)step(.01);
  check(chase.downs===downs&&run.speed>45&&!run.wrecks&&mode==='drive','without nitro: '+[chase.downs-downs,run.speed,run.wrecks,mode])
 })
});
soraTest('a police car between the camera and the player never hides the road',({check})=>{
 if(practice)return;
 inChase(()=>{
  chase.choose(3);reset();change('ready');toggle();keys.KeyW=true;for(let i=0;i<700;i++)step(.01);
  const u=police.units.find(u=>u.d);check(u,'nobody hunts');u.state='hunt';
  // How much of the cars is left out by where one is, for the camera and for the mirror, and
  // the size of their lamps.
  const list=()=>chase.root.children.filter(o=>o.isInstancedMesh&&o.visible&&o.geometry.attributes.siren?.itemSize===3)
   .flatMap(o=>[...Array(o.count)].map((_,i)=>o.geometry.attributes.siren.getZ(i)));
  const glow=chase.root.children.find(o=>o.isPoints).geometry,size=()=>[...Array(glow.drawRange.count)].reduce((sum,_,i)=>sum+glow.attributes.size.getX(i),0);
  const look=(ds,dl)=>{
   Object.assign(u.d,{s:run.s+ds,offset:run.offset+dl,y:0});for(const o of police.units)if(o!==u){o.d=null;o.state='away'}
   draw();const veil=max(...list()),lamps=size();chase.root.userData.mirrored(true);const back=[max(...list()),size()];chase.root.userData.mirrored(false);
   return {veil,lamps,back}
  };
  for(const [ds,dl] of [[-6,.5],[-9,-1]]){const o=look(ds,dl);check(o.veil>.95&&o.lamps<o.back[1]-1,'it stands in the way: '+JSON.stringify(o));check(!o.back[0],'it is gone from the mirror')}
  for(const [ds,dl] of [[-6,3.2],[0,2.4],[8,0]]){const o=look(ds,dl);check(!o.veil&&abs(o.lamps-o.back[1])<.01,'a car beside or ahead dissolves: '+JSON.stringify(o))}
 })
});
soraTest('spikes make the car slower for a while and nothing more',({check})=>{
 if(practice||total<3000)return;
 inChase(()=>{
  chase.choose(2);reset();change('ready');toggle();keys.KeyW=true;for(let i=0;i<500;i++)step(.01);
  const own=run.tune,top=own.top;
  police.spikes.push({s:run.s+20,offset:run.offset,half:2.3,age:2,used:false,from:{s:run.s,l:0,h:12}});
  for(let i=0;i<90;i++)step(.01);
  check(police.flat>3&&run.tune.top<top*.85&&!run.wrecks,'flat '+police.flat+', top '+run.tune.top);
  for(let i=0;i<500;i++)step(.01);
  check(!police.flat&&run.tune.top===top&&own.top===top,'still slow after: '+run.tune.top)
 })
});
soraTest('beside a strip of spikes there is always room to pass',({check})=>{
 if(practice||!realRide())return;
 inChase(()=>{
  let strips=0;
  for(const heat of [1,2,3]){const seen=new Set();chased({level:3,heat,nitro:true,each:()=>{for(const x of police.spikes)if(!seen.has(x)){
   seen.add(x);strips++;
   // To the rail, past what counts as a hit.
   const free=half(x.s)-.93+abs(x.offset)-x.half-.85;check(free>1,'only '+free.toFixed(2)+' m free at '+Math.round(x.s))
  }}})}
  check(strips>5,strips+' strips')
 })
});
soraTest('an escape pays, saves no time, and leaves race and time trial as they were',({check})=>{
 const ride=()=>{reset();change('ready');clearInput();toggle();keys.KeyW=true;const path=[];for(let i=0;i<900;i++){keys.KeyD=turn(run.s)>.1;keys.KeyA=turn(run.s)<-.1;step(.01);if(i%100===0)path.push(run.s,run.offset,run.time,traffic.flow().map(c=>c.s))}return JSON.stringify(path)};
 if(practice){chase.choose(2);check(chase.level===0&&$('chaseBtn').hidden,'a chase in practice');return}
 const duel=()=>inRace(()=>JSON.stringify(raced({level:2,heat:1}))),before=ride(),dueled=duel(),saved=stored();
 inChase(()=>{
  const money=wallet.money,{time}=chased({level:1,nitro:true}),text=$('notice').textContent;
  check(mode==='finish'&&text.startsWith('ESCAPED'),mode+': '+text);
  check(world.hidden||!realRide()||wallet.money>=money+pay.chase[1]&&purse.lines.some(([what,n])=>what==='ESCAPED'&&n===pay.chase[1]),'paid '+(wallet.money-money));
  check(!text.includes('RECORD')&&time>5&&!traffic.flow().length,'like a time trial: '+text)
 });
 check(stored()===saved,'a chase was saved');
 check(ride()===before,'another ride after a chase');check(duel()===dueled,'another race after a chase');
 check(document.body.dataset.race==='0'&&$('start').textContent.includes('RIDE'),'menu after a chase')
});
soraTest('a race and a chase never run together, and Enter starts the chosen one',({check})=>{
 if(practice)return;
 inChase(()=>{
  $('chaseBtn').focus();$('chaseBtn').click();$('chaseLevels').children[1].click();
  check(chase.level===2&&!race.level&&!$('chaseMenu').open&&document.activeElement===$('start'),'focus on '+document.activeElement.id);
  race.choose(1);check(!chase.level&&race.level===1&&contest()===race,'both at once');
  chase.choose(1);check(!race.level&&contest()===chase,'both at once');
  reset();change('ready');const seen=[];scene.traverse(o=>seen.push(o));check(seen.includes(chase.root),'no police on the road');
  chase.choose(0);reset();const now=[];scene.traverse(o=>now.push(o));check(!now.includes(chase.root),'the police stay in the time trial')
 })
});
soraTest('a chase on MEDIUM stays within 350 draw calls and 800,000 triangles',({check})=>{
 if(practice)return;
 const was=graphics.chosen;
 try{inChase(()=>{
  graphics.choose(1);
  const cost=label=>{const {calls,triangles}=frameCost();check(calls<=350&&triangles<=8e5,calls+' draw calls and '+triangles+' triangles '+label)};
  // Whole chases, looking more often where Sunrise Pass is at its fullest.
  const full=s=>world.id==='sunrise'&&s>6800&&s<7400;
  for(const heat of [2,6])chased({level:3,heat,nitro:true,each:i=>{if(i%(full(run.s)?60:300)===0&&mode==='drive')cost('at '+Math.round(run.s)+' in chase '+heat)}})
 })}finally{graphics.choose(was)}
});
