'use strict';
// A separate local top ten for each world, by its board name, and each car. No names or scores leave the browser.
const soraBoard=(()=>{
 const byId=id=>document.getElementById(id);
 const modal=byId('raceBoard'),name=byId('driverName'),rows=byId('rankRows');
 const tabs=Object.values(worlds).filter(w=>!w.hidden&&!locked(w)||w===world).map(w=>{
  const b=document.createElement('button');b.textContent=w.label;b.board=w.board;byId('boardTabs').append(b);return b
 });
 const cars=garage.map(c=>{
  const b=document.createElement('button');b.textContent=c.name;b.car=c.id;byId('carTabs').append(b);return b
 });
 const kits=['STOCK','WITH PARTS'].map((name,i)=>{
  const b=document.createElement('button');b.textContent=name;b.kit=!!i;byId('kitTabs').append(b);return b
 });
 // Times only compare on the same road in the same car under the same rules: other
 // rules change RANKED_VERSION, another road its world's board. The coupé was there
 // first and has the plain name. A car with parts from the garage has a board apart, so
 // the times of a stock car stand as they are; tuned says which this ride is for.
 let tuned=false;
 const boardOf=(board,car,kit)=>board+(car==='coupe'?'':'-'+car)+(kit?'-tuned':'');
 const mine=()=>boardOf(world.board,model.id,tuned);
 const key=n=>'sora-ranked-v'+RANKED_VERSION+'-'+n;
 // Times from before the overhaul, up to version 8, were tests: the owner had them
 // thrown away. Version 8 goes once the rules are newer. Later times always stay.
 try{
  for(const k of Object.keys(localStorage))
   if(/^sora-(top10|v2)-/.test(k)||k.match(/^sora-ranked-v(\d+)-/)?.[1]<Math.min(RANKED_VERSION,9))localStorage.removeItem(k)
 }catch{}
 // Whole hundredths, as on screen. The clock adds up 0.01 s at a time, so two
 // equal rides differ by a hair and one of them would take the record.
 const cs=t=>Math.round(t*100)/100;
 // Pending boards must be merged with storage before the next write.
 const memory=new Map();
 let durable=true,route=world.board,seat=model.id,kit=false,lastResult=null,previous=null;
 let splits=[],nextSector=1;
 function read(k){
  try{const v=localStorage.getItem(k);durable=true;return v}catch{durable=false;return null}
 }
 function write(k,v,canSave=true){
  if(!canSave)return memory.set(k,v);
  try{localStorage.setItem(k,v);memory.delete(k)}catch{memory.set(k,v)}
 }
 function clean(s){return (typeof s==='string'?s:'').trim().replace(/\s+/g,' ').slice(0,14)||'Player'}
 // Repair one stored result, or drop it when its time is unusable.
 function entry(x){
  const time=Number.isFinite(x?.time)?cs(x.time):0,name=clean(x?.name);
  return time>0&&{name,time,boosts:Number.isSafeInteger(x.boosts)?x.boosts:null,
   id:typeof x.id==='string'&&x.id||name+time,splits:Array.isArray(x.splits)&&x.splits.every(Number.isFinite)?x.splits.map(cs):[]}
 }
 // The stored list, and the one this session couldn't store.
 const copies=k=>[read(k),memory.get(k)].map(raw=>{try{return JSON.parse(raw)}catch{}}).filter(Array.isArray);
 function load(n){
  // Updating an existing id keeps its place in the tie order, including on rename.
  const merged=new Map();
  for(const s of copies(key(n)).flat().map(entry))if(s)merged.set(s.id,s);
  // Stable sort: on a tie the earlier holder stays ahead.
  return [...merged.values()].sort((a,b)=>a.time-b.time).slice(0,10)
 }
 const playerKey='sora-rider';
 let player=clean(read(playerKey));
 function paint(){
  const on=boardOf(route,seat,kit),scores=load(on);
  tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.board===route)));
  cars.forEach(b=>b.setAttribute('aria-pressed',String(b.car===seat)));
  kits.forEach(b=>b.setAttribute('aria-pressed',String(b.kit===kit)));
  // Nothing to choose until the car has parts or a time with them.
  byId('kitTabs').hidden=!kit&&!shop.parts.some(p=>wallet.level(seat,p.id))&&!load(boardOf(route,seat,true)).length;
  rows.replaceChildren();
  scores.forEach((score,i)=>{
   const row=rows.insertRow();
   const recent=lastResult&&score.id===lastResult.id;
   if(recent)row.className='myLap';
   [i+1,clean(score.name),Number.isSafeInteger(score.boosts)?score.boosts:'–',clock(score.time)]
    .forEach(value=>{row.insertCell().textContent=value});
   if(recent){
    const tag=document.createElement('span');
    tag.textContent='Latest ride';row.cells[1].append(tag);
   }
  });
  const own=lastResult?.route===on;
  const rank=own?scores.findIndex(s=>s.id===lastResult.id):-1;
  byId('boardHint').textContent=!scores.length?'Finish this route to post your first time.':
   own&&rank===-1?'Latest ride outside the top 10 · '+clock(lastResult.time):'';
  if(on===mine()&&goalText())byId('boardHint').textContent+=' '+goalText();
  byId('boardScope').textContent=durable&&!memory.size?'Saved in this browser':'This session only';
  byId('riderLabel').textContent=mode==='finish'&&own?'Name for this and the next ride':'Name for the next ride';
 }
 function show(){
  if(mode==='drive')change('pause');
  route=world.board;seat=model.id;kit=tuned;name.value=player;paint();modal.showModal();modal.scrollTop=0
 }
 const call=v=>{player=clean(v);write(playerKey,player)};
 function rename(){
  call(name.value);name.value=player;
  const on=boardOf(route,seat,kit);
  if(mode==='finish'&&lastResult?.route===on){
   const scores=load(on),entry=scores.find(s=>s.id===lastResult.id);
   if(entry){entry.name=player;write(key(on),JSON.stringify(scores),durable)}
  }
  paint()
 }
 byId('podium').onclick=show;
 byId('boardClose').onclick=()=>modal.close();
 byId('nameForm').onsubmit=e=>{e.preventDefault();rename();name.blur()};
 name.onfocus=()=>name.select();
 name.onchange=rename;
 tabs.forEach(b=>b.onclick=()=>{route=b.board;paint()});
 cars.forEach(b=>b.onclick=()=>{seat=b.car;kit=false;paint()});
 kits.forEach(b=>b.onclick=()=>{kit=b.kit;paint()});
 modal.onclose=()=>byId('podium').blur();
 modal.onclick=e=>{
  if(beside(modal,e))modal.close()
 };
 function record(d){
  if(practice||!Number.isFinite(d.time)||d.time<=0)return;
  previous=load(mine())[0]||null;
  lastResult={id:Date.now()+'-'+Math.random().toString(36).slice(2),route:mine(),
   time:cs(d.time),boosts:d.boosts,name:player,splits:[...splits]};
  const scores=load(mine());
  scores.push(lastResult);scores.sort((a,b)=>a.time-b.time);
  write(key(mine()),JSON.stringify(scores.slice(0,10)),durable)
 }
 // Centiseconds. Drifting through the bends earns silver, a bot that gets the nitro too SORA.
 let targets;
 const medals=['BRONZE','SILVER','GOLD','SORA'];
 const seconds=n=>(Math.abs(n)/100).toFixed(2);
 // How many of the four a time earns.
 const earned=time=>targets?targets.filter(goal=>Math.round(time*100)<=goal).length:0;
 function medal(time){
  if(!targets)return '';
  const t=Math.round(time*100),i=earned(time);
  return (i?medals[i-1]:'')+(i===4?'':(i?' · ':'')+medals[i]+' '+seconds(t-targets[i])+' S TO GO')
 }
 // What the end of a ride pays (money.js), record: whether it beat the best time.
 const rewards=(d,record)=>[[earned(d.time)?medals[earned(d.time)-1]:'FINISH',pay.ride[earned(d.time)]],['NEW RECORD',record?pay.best:0]];
 let splitKey,dailyKey;
 const sectors=sectorStarts.length,valid=a=>a?.length===sectors&&a.every(t=>Number.isFinite(t)&&t>0);
 let reference,ideal,daily,reached,until=0,shown=0;
 function goals(){
  for(const best of copies(splitKey))if(best.length===sectors)ideal=ideal.map((t,i)=>cs(best[i])>0?Math.min(t,cs(best[i])):t);
  const now=new Date(),day=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000;
  const saved=copies(dailyKey).filter(d=>d[0]===day&&d[1]>0);
  daily=[day,saved.length?cs(saved[0][1]):cs(ideal[day%sectors]*.98),saved.some(d=>d[2]===true)]
 }
 // A sector counts as soon as it is driven, so a crash further on can't take it
 // away. Read first: another tab may have been faster. True when it meets the
 // daily goal for the first time.
 function bank(i,time){
  goals();ideal[i]=Math.min(ideal[i],time);
  write(splitKey,JSON.stringify(ideal),durable);
  if(i!==daily[0]%sectors)return false;
  if(daily[1]===Infinity)daily[1]=cs(time*.98);
  const met=!daily[2]&&time<=daily[1];daily[2]||=met;
  write(dailyKey,JSON.stringify(daily),durable);
  return met
 }
 function goalText(){
  if(practice)return '';
  return [valid(ideal)&&'IDEAL RIDE '+clock(ideal.reduce((a,b)=>a+b)),
   daily[1]<Infinity&&'DAILY GOAL S'+(daily[0]%sectors+1)+' '+clock(daily[1])+(daily[2]?' ✓':'')].filter(Boolean).join(' · ')
 }
 // The best time stands over the clock, or the one to beat of a friend (challenge.js), but for a moment
 // after every sector.
 function bestLabel(){
  const el=byId('record'),rival=mode==='ready'?null:challenge.line,t=rival?rival.time:best();until=0;
  el.textContent=t?(rival?'Beat':'Best ride')+'  '+clock(t):'';el.hidden=practice||!t||mode==='finish';
  el.className=el.style.color=''
 }
 function reset(){
  tuned=!!wallet.parts(model.id);
  splitKey=key(mine())+'-sectors';dailyKey=key(mine())+'-daily';
  targets=world.medals?.map((t,i)=>Math.round(t*model.medals[i>>1]));
  nextSector=1;splits=[];lastResult=null;previous=null;reached=false;until=0;
  reference=challenge.line?.splits||load(mine())[0]?.splits;ideal=sectorStarts.map(()=>Infinity);goals();
  byId('timer').style.color=''
 }
 function progress(d){
  if(practice)return;
  if(until&&d.time>=until)bestLabel();
  if(nextSector>sectors||d.s<(sectorStarts[nextSector]??total))return;
  const sec=cs(d.time-splits.reduce((a,b)=>a+b,0));
  const met=bank(nextSector-1,sec);
  splits.push(sec);reached||=met;if(met)purse.bonus('DAILY GOAL',pay.daily);
  if(nextSector<sectors){
   const toast=byId('record'),ref=reference?.[nextSector-1],diff=cs(sec-ref);
   toast.textContent='S'+nextSector+' '+(Number.isFinite(diff)?(diff<0?'−':'+')+Math.abs(diff).toFixed(2):clock(sec))+(met?' · DAILY GOAL ✓':'');
   toast.style.color=diff>0?'#ffac80':'#83ffda';toast.className='split';toast.hidden=false;until=d.time+2.5;
   // Gold clock: on record pace going into the last sector.
   if(nextSector===sectors-1&&valid(reference)&&cs(d.time)<cs(reference.slice(0,-1).reduce((a,b)=>a+b)))byId('timer').style.color='#ffda78'
  }
  nextSector++
 }
 reset();
 // On this road or on that of another board, in the car as it stands.
 const best=(board=world.board)=>load(boardOf(board,model.id,tuned))[0]?.time||0;
 function summary(d){
  if(practice)return 'SECTOR '+(practiceIndex+1)+' COMPLETE<small><b>'+clock(d.time)+'</b>Practice, not ranked</small>';
  const rank=lastResult?load(mine()).findIndex(s=>s.id===lastResult.id)+1:0;
  // Against a friend all of it compares with that ride.
  const rival=challenge.line,other=rival||previous;
  let headline='FINISH',progressText='First ride';
  if(other){
   const delta=Math.round(d.time*100)-Math.round(other.time*100),much=(Math.abs(delta)/100).toFixed(2)+' s ';
   if(rival)headline=delta<0?'YOU WIN':delta?'NOT YET':'DEAD HEAT';
   else if(delta<0)headline='NEW RECORD';
   progressText=delta===0?rival?'As fast as '+challenge.name:'Record matched':much+(rival?(delta<0?'faster than ':'behind ')+challenge.name:delta<0?'faster':'behind record')
  }
  const tiles=splits.map((sec,i)=>{
   const ref=other?.splits?.[i];
   const diff=Number.isFinite(ref)?Math.round(sec*100)-Math.round(ref*100):null;
   const note=diff===null?'':'<em class="'+(diff>0?'lost':'')+'">'+(diff>0?'+':'')+(diff/100).toFixed(2)+' s</em>';
   return '<span><i>S'+(i+1)+'</i>'+clock(sec)+note+'</span>'
  }).join('');
  return headline+'<small><b>'+clock(d.time)+'</b>'+(rival?challenge.name+' '+clock(rival.time):rank?'Place '+rank:'Outside top 10')+' · '+d.boosts+' BOOSTS'+(d.perfect?' · '+d.perfect+' PERFECT':'')+(d.longest>1?' · CHAIN ×'+d.longest:'')+'<br>'+progressText+(reached?' · Daily goal ✓':'')+(targets?'<br>'+medal(d.time):'')+'</small><div class="sectors">'+tiles+'</div>'
 }
 function state(m){
  bestLabel();
  if(m==='ready'||m==='finish')byId('timer').style.color='';
  if(m==='finish'||m==='crash')shown=performance.now();
  const practiceBtn=byId('practiceBtn'),label=byId('sectorLabel'),pause=byId('pause');
  pause.hidden=m!=='pause'&&m!=='drive';
  pause.title=m==='pause'?'Resume (P)':'Pause (P)';
  pause.setAttribute('aria-label',pause.title);
  practiceBtn.hidden=byId('garageBtn').hidden=byId('switch').hidden;
  label.hidden=!practice||m!=='drive';
  if(practice){
   label.textContent='Practice · sector '+(practiceIndex+1);
   byId('switch').href=world.query;
   byId('switch').textContent='Full ride ↗';
   if(m==='ready')byId('start').textContent='PRACTICE SECTOR '+(practiceIndex+1)+'　❯❯';
  }
  if(m==='drive')document.activeElement?.blur()
 }
 return {showingSplit:()=>until>0,shownFor:()=>performance.now()-shown,latestId:()=>lastResult?.id,medal,goalText,record,rewards,call,get player(){return player},get tuned(){return tuned},best,reset,progress,summary,state,key,load,board:mine}
})();
function saveResult(d){soraBoard.record(d)}
