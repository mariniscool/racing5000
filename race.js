'use strict';
// A race over the whole route against the five drivers of rivals.js. The road is
// closed: no other traffic and nobody crossing, so its full width is there to
// overtake on. Only the places count: a rail or a tap costs speed, never penalty
// time, and nothing is ranked or saved. play.js calls in; at level 0, the time
// trial, race does nothing.
const race=(()=>{
 const COUNTDOWN=2.4,places=['','1ST','2ND','3RD','4TH','5TH','6TH'];
 const menu=$('raceMenu'),label=$('sectorLabel');
 // now: seconds since the start. times: everyone's finish once the player is done.
 // duel: who it is against, alone (`duels` in rivals.js). cast: other names, colours and cars
 // for the five, where the story says who drives (story.js).
 let level=0,now=0,wait=0,lamp=0,heat=1,over=false,times=null,tapped=null,cars=null,duel=null,cast=null;
 const made=new Map();
 // All from first to last, the player as null.
 function order(){
  const time=r=>r?times?times[r.i]:r.time||1e9:times?run.time:1e9,s=r=>r?r.d.s:run.s;
  return [null,...rivals.field].sort((a,b)=>time(a)-time(b)||s(b)-s(a))
 }
 function choose(n,{alone=null,crew=null}={}){
  if(n){chase.choose(0);driftRun.choose(0)}
  level=practice?0:n;heat=1;over=false;duel=level?alone:null;cast=crew;
  document.body.dataset.race=level||chase.level||driftRun.level;
  for(const b of $('raceLevels').children)b.setAttribute('aria-pressed',String(+b.dataset.level===level));
  $('timeTrial').hidden=!level
 }
 // After a finish comes another race, after a restart the same one again, and so in a replay.
 function restart(again){
  if(over&&!again){heat++;over=false}
  now=0;wait=COUNTDOWN;lamp=9;times=tapped=null;
  cars?.root.removeFromParent();
  if(!level)return;
  // Under each car is the player's, but for a duel; in the story they look like their own.
  const own=duel?[rivals.duels[duel].car]:rivals.drivers.map((_,i)=>cast?.[i].car||model.id),key=own.join();
  if(!made.has(key))made.set(key,rivals.duels[duel]?.light?ghost.rider:fleet(own));
  cars=made.get(key);
  scene.add(cars.root);
  rivals.reset(level,heat,model.id,duel);
  if(cast)rivals.field.forEach((r,i)=>Object.assign(r,cast[i]));
  for(const r of rivals.field)r.pose=stance();
  cars.reset();
  Object.assign(run,rivals.start());run.follow=run.offset
 }
 // Counts down from three; true once the race is on.
 function started(dt){
  if(!wait)return true;
  const n=Math.ceil(wait/COUNTDOWN*3-1e-9);
  if(n<lamp){if(lamp===9)jukebox.cue();lamp=n;beep(67,.2)}
  wait=max(0,wait-dt);if(wait<1e-9){wait=0;beep(79,.6)}
  return false
 }
 function beep(key,length){if(audio&&!muted)note(key,length,.16,audio.currentTime,fxBus)}
 // One step of the others, after the player's own.
 function tick(d,dt){
  tapped=rivals.step(dt,now,d);
  for(const {d,pose} of rivals.field)settle(dt,d,turn(d.s),pose);
  cars.tick(dt);
  if(tapped&&d===run)run.bumps++
 }
 // The player's clock is the race's, without the penalties of a time trial.
 // At the line it stops at the moment of crossing, like the others' do.
 function keepTime(d,dt,from){
  now+=dt;d.time=now-(d.s<total?0:max(0,from+d.speed*dt-total)/max(d.speed,1));
  if(d.feedback==='RAIL +0.5')d.feedback='RAIL'
 }
 // While the player rolls out behind the line, s metres on, the others drive on.
 function rollOut(dt,s,speed){
  const d={...run,s,speed};
  for(let t=dt;t>1e-6;t-=.01){now+=.01;tick(d,.01)}
 }
 const title=()=>duel?'Duel · '+rivals.field[0].name:'Race · '+rivals.levels[level].name;
 function state(m){
  $('raceBtn').hidden=$('trialBtn').hidden=practice||$('switch').hidden;
  if(!level)return;
  label.hidden=m!=='drive';label.textContent=title();
  if(m==='ready')$('start').textContent=duel?'START DUEL　❯❯':'START RACE　❯❯';
  if(m==='finish')$('start').textContent='NEXT RACE　❯❯'
 }
 // Whether the player won, and the prize. Who is still on the road drives the rest at once.
 function finish(){times=rivals.rest(now);over=true;const place=order().indexOf(null)+1;return {won:place===1,rewards:duel?[[place===1?'DUEL WON':'DUEL',pay.duel[place-1]]]:[[places[place]+' PLACE',pay.race[level][place-1]],...cup.finish(order())]}}
 function summary(){
  const list=order(),at=list.indexOf(null)+1;
  const tiles=list.map((r,i)=>'<span'+(r?'':' class="you"')+'><i>'+(i+1)+' '+(r?r.name:'YOU')+'</i>'+clock(r?times[r.i]:run.time)+(cup.done?'<em>+'+cups.points[i]+' P</em>':'')+'</span>').join('');
  return (at===1?'YOU WIN':duel?list[0].name+' WINS':places[at]+' PLACE')+'<small><b>'+clock(run.time)+'</b>'+(cup.title||title())+' · '+run.boosts+' BOOSTS</small><div class="sectors">'+tiles+'</div>'
 }
 // The countdown, the player's place and how far off the cars before and behind are.
 function draw(){
  const driving=level>0&&mode==='drive',counting=driving&&(wait>0||now<.8);
  hud('raceHud','hidden',!driving);hud('count','hidden',!counting);
  if(counting)hud('count','text',wait?String(Math.ceil(wait/COUNTDOWN*3-1e-9)):'GO');
  if(!level)return;
  cars.draw();
  if(!driving)return;
  const list=order(),at=list.indexOf(null);
  hud('place','text',places[at+1]);
  for(const [id,r] of [['ahead',list[at-1]],['behind',list[at+1]]]){
   hud(id,'opacity',r?1:0);if(!r)continue;
   hud(id+'Name','text',r.name);hud(id+'Hue','background','#'+r.color.toString(16).padStart(6,'0'));
   hud(id+'Gap','text',(abs(r.d.s-run.s)/max(10,id==='ahead'?run.speed:r.d.speed)).toFixed(1)+' s')
  }
 }
 rivals.levels.forEach((l,n)=>{
  if(!n)return;
  const b=document.createElement('button'),text=document.createElement('small'),prize=document.createElement('em');
  b.dataset.level=n;b.textContent=l.name;text.textContent=l.about;prize.textContent=dollars(pay.race[n][0]);b.append(prize,text);
  b.onclick=()=>go(n);$('raceLevels').append(b)
 });
 $('timeTrial').onclick=$('trialBtn').onclick=()=>{chase.choose(0);driftRun.choose(0);go(0)};
 function go(n){menu.close();choose(n);reset();change('ready');window.draw();$('start').focus()}
 return {choose,restart,started,tick,keepTime,rollOut,state,finish,summary,draw,order,
  near:d=>rivals.near(d),lights:[],sound:(t,active)=>cars?.sound(t,active&&level>0),bumped:()=>tapped&&{s:(tapped.r.d.s+run.s)/2,offset:(tapped.r.d.offset+run.offset)/2,side:Math.sign(tapped.r.d.offset-run.offset)||1},
  get level(){return level},get duel(){return duel},get times(){return times},get clock(){return now},set heat(n){heat=n;over=false}}
})();
