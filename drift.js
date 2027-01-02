'use strict';
// A drift run: over the whole route on a closed road, for points instead of time. The
// first part is the judge, which has the rules and no DOM or WebGL; driftRun below it is
// the mode, with the shape of `race` (race.js), so play.js talks to it as contest().
//
// Sliding earns points for every metre: more for a wide angle and for speed, less on
// straight road, and nothing after LONGEST metres to one side. They go in a pot. Every bend drifted into and every zone drifted through raises the
// multiplier. The chain lives on while the next bend or zone comes within LINK seconds,
// for which the time on nitro doesn't count: swinging over a straight won't do. Then the
// pot times the multiplier is banked. A tap on the rail banks the pot without
// its multiplier, a crash loses it. There are no dice: the same driving earns the same.
const judge=(()=>{
 const LINK=3,MOST=10,ANGLE=.2,METRE=10,STRAIGHT=.4,ZONE=500,AIR=500,GRADES={GOOD:1000,GREAT:1800,PERFECT:3000},LONGEST=250;
 // The bends as the car feels them, [from, to, side], and the straights between.
 const corners=[];
 for(let s=0,c=null;s<=total;s++){
  const k=turn(s),side=abs(k)<.1?0:Math.sign(k);
  if(c&&side!==c[2]){if(c[1]-c[0]>40)corners.push(c);c=null}
  if(side){c??=[s,s,side];c[1]=s}
 }
 // Zones to drift through: lanes `wide` to either side of `lane`. One in every bend, two
 // on the inside to one on the outside, and on long straights three in a row, left and
 // right by turns, to swing through. need: how much of its length has to be drifted.
 const zones=[],wide=1.9;
 const zone=(from,to,side,need)=>{const s=(from+to)/2;zones.push({from:round(from),to:round(to),side,lane:side*min(4,half(s)-wide-1.6),need,got:0,done:false})};
 // Pads and ramps lie in the right half of the road.
 const round=Math.round,right=[...ramps.map(([s])=>[s-25,s+75]),...pads.map(([s])=>[s-12,s+12]),[busJump-40,busJump+110]],both=crossings.map(s=>[s-16,s+16]);
 const busy=(from,to,side)=>[...both,...side>0?right:[]].some(([a,b])=>a<to&&b>from);
 corners.forEach(([a,b,side],i)=>zone(a+.2*(b-a),a+.78*(b-a),i%3===1?-side:side,.45));
 const LONG=64,GAP=70;
 [[-1,200],...corners].forEach(([,b],i)=>{
  const end=(corners[i]?.[0]??total)-50;
  let side=i%2?1:-1,n=0;
  for(let s=b+60;s+LONG<end;){
   if(busy(s,s+LONG,side)||min(half(s),half(s+LONG))<5.5){s+=4;continue}
   zone(s,s+LONG,side,.25);side*=-1;s+=LONG+(++n%3?GAP:180)
  }
 });
 zones.sort((a,b)=>a.from-b.from);
 // The middle of a zone at s: where the road gets wider it keeps its distance to the edge.
 const lane=(z,s)=>z.lane+z.side*(half(s)-half((z.from+z.to)/2));
 let score=0,pot=0,links=0,left=0,slid=0,way=0,last=null,inBend=0,wrecks=0,boosts=0,air=false,sliding=false,events=[],stats;
 const times=()=>min(MOST,1+links),tens=n=>10*round(n/10);
 function reset(d){
  score=pot=links=left=slid=inBend=0;last=null;wrecks=d.wrecks;boosts=d.boosts;air=sliding=false;events=[];
  stats={best:0,links:0,longest:0,bends:0,zones:0,perfect:0};
  for(const z of zones){z.got=0;z.done=false}
  for(const c of corners)c.done=false
 }
 // The chain is over; by is what it is multiplied with, 0 if it is lost.
 function end(type,by){
  const points=tens(pot*by);
  if(pot>=10)events.push({type,points,times:by,lost:tens(pot*times())-points});
  score+=points;if(points)stats.best=max(stats.best,points);
  pot=links=left=0
 }
 function link(type,points=0){links++;pot+=points;left=LINK;stats.links=max(stats.links,links);stats[type+'s']++;events.push({type,points,times:times()})}
 // After every step of the car, which came from `from`.
 function step(d,dt,from){
  const metres=d.s-from,s=d.s;
  if(d.wrecks>wrecks){wrecks=d.wrecks;end('lost',0)}
  else if(d.impact===1)end('tap',1);
  const angle=abs(d.slip);sliding=d.drifting&&!d.air&&!d.wreck&&d.speed>=19&&angle>ANGLE;
  // One drift is one way: swinging over to the other side begins the next. Who holds one
  // key all the way earns nothing more.
  if(!d.drifting||sliding&&way!==Math.sign(d.slip)){slid=0;way=Math.sign(d.slip)}
  if(sliding&&slid>LONGEST)sliding=false;
  const z=zones.find(z=>s>=z.from&&s<z.to),within=sliding&&z&&abs(d.offset-lane(z,s))<wide;
  let holds=within||d.air||d.boost>0;
  if(sliding){
   const c=corners.find(([a,b,side])=>s>=a&&s<b&&side===way);
   if(!pot)left=LINK;
   pot+=metres*METRE*(c?1:STRAIGHT)*(.6+.9*min(1,(angle-ANGLE)/.45))*d.speed/60;
   slid+=metres;stats.longest=max(stats.longest,slid);
   if(c&&slid>12){left=LINK;holds=true}
   if(c&&c!==last){last=c;inBend=0}
   if(c&&!c.done&&(inBend+=metres)>25){c.done=true;link('bend')}
  }
  if(!holds&&(left=max(0,left-dt))===0&&pot)end('bank',times());
  if(within&&!z.done&&(z.got+=metres/(z.to-z.from))>=z.need){z.done=true;link('zone',ZONE)}
  if(d.boosts>boosts){boosts=d.boosts;if(pot){pot+=GRADES[d.grade];left=LINK;if(d.grade==='PERFECT')stats.perfect++;events.push({type:'exit',grade:d.grade,points:GRADES[d.grade]})}}
  if(air&&!d.air&&pot&&d.airTime>.3){const points=tens(AIR*d.airTime);pot+=points;events.push({type:'air',points})}
  air=d.air
 }
 return {MOST,LINK,wide,zones,corners,lane,reset,step,close:()=>end('bank',times()),take(){const e=events;events=[];return e},
  get score(){return score},get pot(){return tens(pot)},get times(){return times()},get left(){return left/LINK},get sliding(){return sliding},get slid(){return slid},get stats(){return stats}}
})();
// The mode: its zones on the road, the pot on screen, the colour of the smoke, the result
// and the best five runs of each road, kept in this browser.
const driftRun=(()=>{
 const KEY='sora-drift',CASH=15,medals=['BRONZE','SILVER','GOLD','SORA'],goals=world.drift;
 const menu=$('driftMenu'),label=$('sectorLabel'),points=n=>Math.round(n).toLocaleString('en-US');
 // From ×2 on, by twos: the smoke, the tyre marks and the badge take this colour.
 const hues=['#ffffff','#5dffd6','#4fb8ff','#a47bff','#ff5fb4','#ffc13d'],hue=()=>judge.times<2?0:min(5,judge.times>>1);
 const dye={value:new T.Vector4(1,1,1,0)},tone=new T.Color();
 let level=0,now=0,words='',noteTime=0,noteHue='',noteRank=0,shown=0,result=null,mesh=null,memory=null;
 // What is stored, repaired: {board: [{score, car, tuned, links}, ...]}, the best first.
 function read(){
  let kept=null;try{kept=JSON.parse(localStorage.getItem(KEY))}catch{}
  const all=Object.create(null);
  for(const from of [kept,memory])if(from&&typeof from==='object')for(const [board,list] of Object.entries(from))if(Array.isArray(list))
   (all[board]??=[]).push(...list.filter(x=>Number.isFinite(x?.score)&&x.score>0&&garage.some(c=>c.id===x.car)));
  for(const board in all){
   const seen=new Set();
   all[board]=all[board].filter(x=>{const id=x.id||x.score+x.car;return !seen.has(id)&&seen.add(id)}).sort((a,b)=>b.score-a.score).slice(0,5)
  }
  return all
 }
 const list=()=>read()[world.board]||[];
 function save(run){
  const all=read();if(run)all[world.board]=[...(all[world.board]||[]),run].sort((a,b)=>b.score-a.score).slice(0,5);
  try{localStorage.setItem(KEY,JSON.stringify(all));memory=null}catch{memory=all}
 }
 const earned=score=>goals?goals.filter(g=>score>=g).length:0;
 function choose(n){
  if(n){race.choose(0);chase.choose(0)}
  level=practice||!n?0:1;
  document.body.dataset.race=level||chase.level||race.level;
  $('driftTrial').hidden=!level
 }
 function restart(again){
  now=noteTime=noteRank=shown=0;if(!again)result=null;dye.value.w=0;
  if(mesh)mesh.visible=false;
  if(!level)return;
  if(!mesh)scene.add(mesh=paint());
  judge.reset(run);judge.zones.forEach(light)
 }
 const started=()=>now>0||pressed('KeyW')||pressed('ArrowUp');
 function keepTime(d,dt,from){
  now+=dt;d.time=now-(d.s<total?0:max(0,from+d.speed*dt-total)/max(d.speed,1));
  if(d.feedback==='RAIL +0.5')d.feedback='RAIL'
 }
 function tell(text,rank,color='#ffe2a8'){
  if(noteTime>.9&&rank<noteRank)return;
  words=text;noteRank=rank;noteHue=color;noteTime=1.7
 }
 const chime=(keys,step,length,amp)=>{if(audio&&!muted)keys.forEach((key,i)=>window.note(key,length,amp,audio.currentTime+i*step,fxBus))};
 function hear(){
  for(const e of judge.take()){
   if(e.type==='bend'||e.type==='zone'){
    // A step up the scale for every step of the multiplier.
    chime([[62,64,66,69,71,74,76,78,81,83][e.times-1],...e.type==='zone'?[86]:[]],.07,.3,.05);
    if(e.type==='zone'){tell('ZONE +'+points(e.points),1,'#ffffff');if(world.episode?.crowd)ambience.cheer(false,.8)}
    if(e.times>1&&!reduceMotion)$('chainTimes').animate([{scale:1.6},{scale:1}],{duration:220,easing:'ease-out'})
   }
   if(e.type==='exit')tell(e.grade+' +'+points(e.points),1,e.grade==='PERFECT'?'#ffd36e':'#85ffe4');
   if(e.type==='air')tell('AIR +'+points(e.points),1);
   if(e.type==='bank'||e.type==='tap'){
    purse.bonus('DRIFTS',50*Math.round(e.points/CASH/50));
    if(e.type==='tap'&&e.lost>0)tell('RAIL · ONLY +'+points(e.points),3,'#ff9d8a');
    else if(e.points>=1000){tell('BANKED +'+points(e.points),2);chime(e.times>4?[74,78,81,86]:[74,81],.06,.35,.055)}
   }
   if(e.type==='lost'&&e.lost>=1000)tell('CHAIN LOST −'+points(e.lost),3,'#ff9d8a')
  }
 }
 // Misses of the nitro cost no points here, so they aren't told.
 const quiet=['RELEASED TOO EARLY','HELD TOO LONG','NITRO STILL ACTIVE','WAIT FOR THE BEND','STEER INTO THE BEND','HIT THE RAIL','TOO CLOSE TO RAIL','RELEASE · TRY AGAIN'];
 function tick(d,dt,from=d.s){
  const z=judge.zones.find(z=>d.s>=z.from&&d.s<z.to),got=z?.got;
  judge.step(d,dt,from);if(z&&z.got!==got)light(z);
  if(quiet.includes(d.feedback))d.feedbackTime=0;
  noteTime=max(0,noteTime-dt);hear();
  // The smoke turns to the colour of the multiplier in a moment.
  const h=hue(),{value}=dye,k=1-exp(-9*dt);tone.set(hues[h]);
  value.x+=(tone.r-value.x)*k;value.y+=(tone.g-value.y)*k;value.z+=(tone.b-value.z)*k;value.w+=((h?1:0)-value.w)*k;
  return null
 }
 function finish(){
  judge.close();hear();noteTime=0;
  const {score}=judge,before=list()[0]?.score||0,n=earned(score);
  result={score,before,medal:n,id:Date.now()+'-'+Math.random().toString(36).slice(2)};
  if(score&&!world.hidden)save({score,car:model.id,tuned:soraBoard.tuned,links:judge.stats.links,id:result.id});
  return {won:before>0&&score>before,rewards:[[n?medals[n-1]:'FINISH',pay.drift[n]]]}
 }
 const toGo=score=>{const n=earned(score);return goals&&n<4?[medals[n],goals[n]-score]:null};
 function summary(){
  const {stats:t}=judge,{score,before,medal}=result,next=toGo(score),tile=(what,value)=>'<span><i>'+what+'</i>'+value+'</span>';
  return (medal?medals[medal-1]:before&&score>before?'NEW BEST':'FINISH')+'<small><b>'+points(score)+'</b>'+
   (!before?'First run':score>before?'New best, +'+points(score-before):points(before-score)+' behind your best')+(next?' · '+next[0]+' '+points(next[1])+' TO GO':'')+'</small><div class="sectors">'+
   tile('BEST CHAIN',points(t.best))+tile('MULTIPLIER','×'+min(judge.MOST,1+t.links))+tile('ZONES',t.zones+' / '+judge.zones.length)+tile('BENDS',t.bends+' / '+judge.corners.length)+tile('LONGEST',Math.round(t.longest)+' M')+tile('PERFECT',t.perfect)+'</div>'
 }
 function state(m){
  $('driftBtn').hidden=$('raceBtn').hidden;
  if(!level)return;
  label.hidden=m!=='drive';label.textContent='Drift run';
  if(m==='ready')$('start').textContent='START DRIFT RUN　❯❯';
  if(m==='finish')$('start').textContent='DRIFT AGAIN　❯❯'
 }
 function draw(){
  const driving=level>0&&mode==='drive',on=driving&&judge.pot>0,h=hue();
  hud('driftHud','hidden',!driving);hud('chain','opacity',on?1:0);hud('driftNote','opacity',driving&&noteTime>0?min(1,noteTime/.35):0);
  if(!level)return;
  // Only the zones in sight.
  const s=run.s,first=judge.zones.findIndex(z=>z.to>s-15),last=judge.zones.findLastIndex(z=>z.from<s+420);
  mesh.visible=first>=0&&last>=first;
  if(mesh.visible)mesh.geometry.setDrawRange(judge.zones[first].at,judge.zones[last].at+judge.zones[last].count-judge.zones[first].at);
  if(!driving)return;
  shown=shown>judge.score?judge.score:min(judge.score,shown+max(10,(judge.score-shown)*.12));
  hud('driftScore','text',points(shown));
  const next=toGo(judge.score);hud('driftGoal','text',next?next[0]+' '+points(next[1])+' TO GO':goals?'SORA':'');
  if(noteTime>0){hud('driftNote','text',words);hud('driftNote','color',noteHue)}
  if(!on)return;
  hud('chainPot','text',points(judge.pot));hud('chainTimes','text','×'+judge.times);hud('chainTimes','background',hues[h]);
  hud('chainLeft','width',Math.round(judge.left*200)/2+'%');hud('chainLeft','background',judge.left<.4?'#ff8b76':hues[h])
 }
 // The zones: light on the asphalt with arrows that run along, and a low curtain of light
 // on the outer edge, so they show from afar. All in one draw; `state` holds how much of
 // its zone is drifted, and 2 when that is enough.
 function paint(){
  const at_=[],look=[],tall=[];
  const put=(s,l,h,x,y,k,high)=>{const p=at(s,l,h);at_.push(p.x,p.y,p.z);look.push(x,y,k);tall.push(high)};
  for(const z of judge.zones){
   z.at=at_.length/3;const n=Math.ceil((z.to-z.from)/3),outer=Math.sign(z.lane)||1;
   for(let i=0;i<n;i++){
    const a=mix(z.from,z.to,i/n),b=mix(z.from,z.to,(i+1)/n);
    // A chevron needs its middle, so the floor is two strips.
    for(const [u,v] of [[-1,0],[0,1]]){
     const q=(s,x)=>put(s,judge.lane(z,s)+x*judge.wide,.05,s-z.from,x,0,z.to-z.from);
     q(a,u);q(a,v);q(b,v);q(a,u);q(b,v);q(b,u)
    }
    const w=(s,y)=>put(s,judge.lane(z,s)+outer*judge.wide,.05+y*(.75+1.5*exp(-(s-z.from)/4)),s-z.from,y,1,z.to-z.from);
    w(a,0);w(b,0);w(b,1);w(a,0);w(b,1);w(a,1)
   }
   z.count=at_.length/3-z.at
  }
  const geo=new T.BufferGeometry();
  for(const [name,data,n] of [['position',at_,3],['look',look,3],['tall',tall,1]])geo.setAttribute(name,new T.Float32BufferAttribute(data,n));
  geo.setAttribute('state',new T.BufferAttribute(new Float32Array(at_.length/3),1).setUsage(T.DynamicDrawUsage));
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,uniforms:{seconds:skyTime},
   vertexShader:`attribute vec3 look;attribute float state,tall;varying vec3 l,ray;varying float done,size;
   void main(){l=look;done=state;size=tall;ray=position-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   fragmentShader:`#include <air>
   uniform float seconds;varying vec3 l,ray;varying float done,size;
   void main(){
    float ends=smoothstep(0.,1.5,l.x)*smoothstep(0.,1.5,size-l.x),a;
    // Pink to go through, over violet to mint as it fills, gold when it is won.
    vec3 c=done>1.5?vec3(1.,.55,.08):done<.5?mix(vec3(1.,.07,.42),vec3(.3,.16,1.),done*2.):mix(vec3(.3,.16,1.),vec3(.08,1.,.62),done*2.-1.);
    if(l.z<.5){
     float x=abs(l.y),v=fract((l.x+2.2*x)/5.-seconds*1.6),arrow=smoothstep(.0,.12,v)*(1.-smoothstep(.42,.56,v))*smoothstep(1.,.9,x);
     float rim=smoothstep(.9,.95,x)+1.-ends;a=.16+.5*arrow+min(1.,rim)*.8;c*=1.+1.1*arrow+1.6*min(1.,rim);
    }else{a=pow(1.-l.y,1.6)*.72;c*=1.7;}
    float far=length(ray);
    gl_FragColor=vec4(haze(c*1.35,ray),min(a,.95)*smoothstep(400.,300.,far));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`}));
  mesh.frustumCulled=false;mesh.renderOrder=1;return mesh
 }
 // Whom VEGA's shows draw (story.js): along every zone, at the start and at the finish people stand behind
 // both rails with a phone up. The screens glow, the closer you are the higher they jump, and all over
 // the place somebody takes a picture.
 function crowd(){
  const {dice,stand,passer,plant}=azure,screens=[0xd4ecff,0xffe3f2,0xe2ffe9,0xfff1d0],blink='fract(sin(dot(vec2(float(gl_InstanceID),floor(clock*6.)),vec2(12.99,78.23)))*4375.5)';
  const fan=(p,k)=>{passer(p,k,'fan');p.box(-.34,2,-.05,.13,.24,.03,screens[k%4],lit)};
  const star=p=>{for(const size of [[.8,.06,.06],[.06,.95,.06],[.06,.06,.8]])p.put('dot',0,0,0,...size,0xffffff,lit)};
  // Not close to the cars that stand at the start in a scene.
  for(const [from,to] of [[-44,-22],[34,70],...judge.zones.map(z=>[z.from-10,z.to+10]),[total-70,total+10]])landmark('Crowd '+from,()=>{
   const people=[[],[],[],[]],phones=[];
   for(const d of [-1,1])for(let s=from,k=floor(s)+d;s<to;s+=graphics.level>1?1:1.5,k++){
    const n=min(to,s+.7*dice(k,1));if(tunnel(n)||forkAt(n,d)||dice(k,2)<.16)continue;
    const l=d*(8.72+.62*dice(k,3)+out(n,d)),turned=.7*dice(k,4)-.35,size=.88+.2*dice(k,5);
    people[floor(4*dice(k,6))].push(stand(n,l,.23,turned,size));if(k%2)phones.push(stand(n,l,.23+2.02*size,turned,size))
   }
   people.forEach((list,k)=>plant(fan,list,{k:k+4+4*floor(from/60),key:'crowd',small:true,reach:1,code:`
    float n=float(gl_InstanceID),close=1.-smoothstep(25.,110.,distance(cameraPosition.xz,instanceMatrix[3].xz)),hop=max(0.,sin(clock*8.+n*2.4))*step(.45,fract(n*.618));
    transformed.y+=(.05+.24*close)*hop*hop;transformed.x+=.05*position.y*sin(clock*2.6+n);`}));
   if(!reduceMotion)plant(star,phones,{key:'flash',small:true,reach:1,code:`float f=${blink};transformed*=step(.94,f)*(1.3-fract(clock*6.));`})
  },[from-430,to+30])
 }
 if(world.episode?.crowd){const own=world.landmarks;world.landmarks=()=>{own();crowd()}}
 function light(z){
  const a=mesh.geometry.attributes.state;a.array.fill(z.done?2:min(1,z.got/z.need),z.at,z.at+z.count);
  a.addUpdateRange(z.at,z.count);a.needsUpdate=true
 }
 function open(){
  $('driftGoals').replaceChildren(...(goals||[]).map((g,i)=>{const e=document.createElement('span'),name=document.createElement('i');name.textContent=medals[i];e.append(name,points(g),Object.assign(document.createElement('em'),{textContent:dollars(pay.drift[i+1])}));return e}));
  const best=list();$('driftBest').hidden=!best.length;
  $('driftRows').replaceChildren(...best.map((x,i)=>{const row=document.createElement('p');for(const text of [i+1,garage.find(c=>c.id===x.car).name+(x.tuned?' · PARTS':''),points(x.score)]){const e=document.createElement('span');e.textContent=text;row.append(e)}return row}))
 }
 $('driftGo').onclick=()=>go(1);$('driftTrial').onclick=()=>go(0);
 function go(n){menu.close();choose(n);reset();change('ready');window.draw();$('start').focus()}
 return {retry(){if(memory)save()},levels:[null,{}],choose,restart,started,tick,keepTime,rollOut(){},state,finish,summary,draw,open,list,sound(){},near:()=>false,bumped:()=>null,lights:[],dye,
  // What the drift bar says while the car slides, wherever the nitro has nothing to say.
  get text(){return level&&judge.sliding?'DRIFT · '+Math.round(abs(run.slip)*57.3)+'° · '+Math.round(judge.slid)+' M':''},
  get angle(){return level&&judge.sliding?min(1,abs(run.slip)/.72):0},
  get level(){return level},get clock(){return now},get medal(){return result?.medal||0},get root(){return mesh}}
})();
// What is on besides the time trial; without any, a race at level 0.
const contest=()=>chase.level?chase:driftRun.level?driftRun:race;
