'use strict';
// A separate local top ten for each route. No names or scores leave the browser.
const soraBoard=(()=>{
 const byId=id=>document.getElementById(id);
 const modal=byId('raceBoard'),name=byId('driverName'),rows=byId('rankRows');
 const tabs=[...modal.querySelectorAll('[data-length]')];
 const key=n=>'sora-top10-'+n;
 const memory=new Map();
 let durable=true,route=total,lastResult=null;
 function read(k){
  if(durable)try{return localStorage.getItem(k)}catch{durable=false}
  return memory.get(k)
 }
 function write(k,v){
  memory.set(k,v);
  if(durable)try{localStorage.setItem(k,v)}catch{durable=false}
 }
 function clean(s){return String(s||'').trim().replace(/\s+/g,' ').slice(0,14)||'Speler'}
 function load(n){
  let items;
  try{items=JSON.parse(read(key(n))||'null')}catch{}
  if(!Array.isArray(items)){
   const old=Number(read('sora-v2-'+n));
   items=Number.isFinite(old)&&old>0?[{name:'Eerder record',time:old,boosts:null,id:'legacy'}]:[];
  }
  return items.filter(x=>x&&Number.isFinite(x.time)&&x.time>0)
   .sort((a,b)=>a.time-b.time).slice(0,10)
 }
 const playerKey='sora-rider';
 // Capture both legacy times before the first finish can replace either value.
 for(const n of [2600,7800])write(key(n),JSON.stringify(load(n)));
 let player=clean(read(playerKey));
 function paint(){
  const scores=load(route);
  tabs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.length===route)));
  rows.replaceChildren();
  scores.forEach((score,i)=>{
   const row=rows.insertRow();
   const recent=score.id===lastResult?.id;
   if(recent)row.className='myLap';
   [i+1,clean(score.name),Number.isSafeInteger(score.boosts)?score.boosts:'–',clock(score.time)]
    .forEach(value=>{row.insertCell().textContent=value});
   if(recent){
    const tag=document.createElement('span');
    tag.textContent='Laatste rit';row.cells[1].append(tag);
   }
  });
  const own=lastResult?.route===route;
  const rank=own?scores.findIndex(s=>s.id===lastResult.id):-1;
  byId('boardHint').textContent=!scores.length?'Rijd deze route uit om je eerste tijd te plaatsen.':
   own&&rank===-1?'Laatste rit buiten de top 10 · '+clock(lastResult.time):'';
  byId('boardScope').textContent=durable?'Lokaal in deze browser':'Alleen deze sessie';
  byId('riderLabel').textContent=mode==='finish'&&own?'Naam voor deze en de volgende rit':'Naam voor de volgende rit';
 }
 function show(){
  if(mode==='drive')change('pause');
  route=total;name.value=player;paint();modal.showModal();modal.scrollTop=0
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
  if(!Number.isFinite(d.time)||d.time<=0)return;
  lastResult={id:Date.now()+'-'+Math.random().toString(36).slice(2),route:total,
   time:d.time,boosts:d.boosts,name:player};
  const scores=load(total);
  scores.unshift(lastResult);scores.sort((a,b)=>a.time-b.time);
  write(key(total),JSON.stringify(scores.slice(0,10)))
 }
 return {record,isOpen:()=>modal.open}
})();
function boardOpen(){return soraBoard.isOpen()}
function saveResult(d){soraBoard.record(d)}

