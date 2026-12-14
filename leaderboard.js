'use strict';
// A separate local top ten for each route. No names or scores leave the browser.
const soraBoard=(()=>{
 const byId=id=>document.getElementById(id);
 const modal=byId('raceBoard'),name=byId('driverName'),rows=byId('rankRows');
 const tabs=[...modal.querySelectorAll('[data-length]')];
 // Ranked results are only compared within one rules version; older versions show in the archive.
 const version=typeof RANKED_VERSION!=='undefined'?RANKED_VERSION:3;
 const key=(n,v=version)=>'sora-ranked-v'+v+'-'+n;
 // Only values whose last write failed live here; they win over the stale stored copy.
 const memory=new Map();
 let durable=true,route=total,lastResult=null,archive=false,previous=null;
 let splits=[],nextSector=1;
 function read(k){
  if(memory.has(k))return memory.get(k);
  try{const v=localStorage.getItem(k);durable=true;return v}catch{durable=false;return null}
 }
 function write(k,v){
  try{localStorage.setItem(k,v);memory.delete(k)}catch{memory.set(k,v)}
 }
 function clean(s){return (typeof s==='string'?s:'').trim().replace(/\s+/g,' ').slice(0,14)||'Speler'}
 // Repair one stored result, or drop it when its time is unusable.
 function entry(x){
  if(!x||typeof x!=='object'||!Number.isFinite(x.time)||x.time<=0)return null;
  return {name:clean(x.name),time:x.time,boosts:Number.isSafeInteger(x.boosts)?x.boosts:null,
   id:typeof x.id==='string'?x.id:'',splits:Array.isArray(x.splits)&&x.splits.every(Number.isFinite)?x.splits:[]}
 }
 function list(k){
  try{const items=JSON.parse(read(k)||'null');return Array.isArray(items)?items:null}catch{return null}
 }
 function load(n,legacy=false,v=version){
  let items=list(legacy?'sora-top10-'+n:key(n,v));
  if(!items){
   const old=legacy?Number(read('sora-v2-'+n)):0;
   items=Number.isFinite(old)&&old>0?[{name:'Eerder record',time:old,boosts:null,id:'legacy'}]:[];
  }
  if(legacy)for(let o=3;o<v;o++)items=items.concat(list(key(n,o))||[]);
  // Stable sort: on a tie the earlier holder stays ahead.
  return items.map(entry).filter(Boolean).sort((a,b)=>a.time-b.time).slice(0,10)
 }
 const playerKey='sora-rider';
 let player=clean(read(playerKey));
 function paint(){
  const scores=load(route,archive);
  byId('archive').textContent=archive?'Terug naar klassement':'Eerdere spelversies';
  byId('boardTitle').textContent=archive?'Archief':'Klassement';
  byId('nameForm').hidden=archive;
  tabs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.length===route)));
  rows.replaceChildren();
  scores.forEach((score,i)=>{
   const row=rows.insertRow();
   const recent=!archive&&lastResult&&score.id===lastResult.id;
   if(recent)row.className='myLap';
   [i+1,clean(score.name),Number.isSafeInteger(score.boosts)?score.boosts:'–',clock(score.time)]
    .forEach(value=>{row.insertCell().textContent=value});
   if(recent){
    const tag=document.createElement('span');
    tag.textContent='Laatste rit';row.cells[1].append(tag);
   }
  });
  const own=!archive&&lastResult?.route===route;
  const rank=own?scores.findIndex(s=>s.id===lastResult.id):-1;
  byId('boardHint').textContent=archive?(scores.length?'Resultaten met eerdere spelregels.':'Geen oude ritten op deze afstand.'):!scores.length?'Rijd deze route uit om je eerste tijd te plaatsen.':
   own&&rank===-1?'Laatste rit buiten de top 10 · '+clock(lastResult.time):'';
  byId('boardScope').textContent=durable&&!memory.size?'Lokaal in deze browser':'Alleen deze sessie';
  byId('riderLabel').textContent=mode==='finish'&&own?'Naam voor deze en de volgende rit':'Naam voor de volgende rit';
 }
 function show(){
  if(mode==='drive')change('pause');
  route=total;archive=false;name.value=player;paint();modal.showModal();modal.scrollTop=0
 }
 function rename(){
  player=clean(name.value);name.value=player;write(playerKey,player);
  if(mode==='finish'&&lastResult?.route===route){
   const scores=load(route),entry=scores.find(s=>s.id===lastResult.id);
   if(entry){entry.name=player;write(key(route),JSON.stringify(scores))}
  }
  paint()
 }
 byId('podium').onclick=show;
 byId('archive').onclick=()=>{archive=!archive;paint()};
 byId('boardClose').onclick=()=>modal.close();
 byId('nameForm').onsubmit=e=>{e.preventDefault();rename();name.blur()};
 name.onfocus=()=>name.select();
 name.onchange=rename;
 tabs.forEach(b=>b.onclick=()=>{route=+b.dataset.length;paint()});
 modal.onclose=()=>byId('podium').blur();
 modal.onclick=e=>{
  if(e.target!==modal)return;
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()
 };
 function record(d){
  if(practice||!Number.isFinite(d.time)||d.time<=0)return;
  previous=load(total)[0]||null;
  lastResult={id:Date.now()+'-'+Math.random().toString(36).slice(2),route:total,
   time:d.time,boosts:d.boosts,name:player,splits:[...splits]};
  const scores=load(total);
  scores.push(lastResult);scores.sort((a,b)=>a.time-b.time);
  write(key(total),JSON.stringify(scores.slice(0,10)))
 }
 function reset(){
  nextSector=practice?practiceIndex+1:1;
  splits=[];lastResult=null;previous=null
 }
 function progress(d){
  const end=sectorStarts[nextSector]??total;
  if(nextSector>4||d.s<end)return;
  splits.push(d.time-splits.reduce((a,b)=>a+b,0));
  nextSector++
 }
 reset();
 const best=()=>load(total)[0]?.time||0;
 function summary(d){
  if(practice)return 'SECTOR '+(practiceIndex+1)+' VOLTOOID<small>'+clock(d.time)+' · Oefening zonder klassering</small>';
  const rank=lastResult?load(total).findIndex(s=>s.id===lastResult.id)+1:0;
  let headline='FINISH',progressText='Eerste rit';
  if(previous){
   const delta=Math.round(d.time*100)-Math.round(previous.time*100);
   if(delta<0)headline='NIEUW RECORD';
   progressText=delta===0?'Record geëvenaard':(Math.abs(delta)/100).toFixed(2).replace('.',',')+' s '+(delta<0?'sneller':'achter record')
  }
  const tiles=splits.map((sec,i)=>{
   const ref=previous?.splits?.[i];
   const diff=Number.isFinite(ref)?Math.round(sec*100)-Math.round(ref*100):null;
   const note=diff===null?'':'<em class="'+(diff>0?'lost':'')+'">'+(diff>0?'+':'')+(diff/100).toFixed(2).replace('.',',')+' s</em>';
   return '<span><i>S'+(i+1)+'</i>'+clock(sec)+note+'</span>'
  }).join('');
  return headline+'<small>'+clock(d.time)+' · '+(rank?'Plaats '+rank:'Buiten top 10')+' · '+d.boosts+' BOOSTS<br>'+progressText+'</small><div class="sectors">'+tiles+'</div>'
 }
 function state(m){
  const practiceBtn=byId('practiceBtn'),label=byId('sectorLabel'),pause=byId('pause');
  pause.hidden=m!=='pause'&&m!=='drive';
  pause.title=m==='pause'?'Verder (P)':'Pauze (P)';
  pause.setAttribute('aria-label',pause.title);
  practiceBtn.hidden=byId('switch').hidden;
  label.hidden=!practice||m!=='drive';
  if(practice){
   label.textContent='Oefening · sector '+(practiceIndex+1);
   byId('record').hidden=true;
   byId('switch').href=shortRide?'?kort':'?lang';
   byId('switch').textContent='Hele rit ↗';
   if(m==='ready')byId('start').textContent='OEFEN SECTOR '+(practiceIndex+1)+'　❯❯';
  }
  if(m==='drive')document.activeElement?.blur()
 }
 return {record,best,reset,progress,summary,state,key,load,isOpen:()=>modal.open}
})();
function boardOpen(){return soraBoard.isOpen()}
function saveResult(d){soraBoard.record(d)}
