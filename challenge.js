'use strict';
// Race a friend by link. Who finishes a time trial can send that ride: the link holds the car, its
// parts and every key that was pressed (the tape of replay.js). There is no server: the ride stands
// after the #, which a browser never sends along, and is kept nowhere else. Who opens the link drives
// that road in that car, lent for as long as it takes, against the ghost of the ride, and can send one
// back. All else is the time trial as ever.
//
// Before anything shows, the page drives the ride once more, out of sight. That gives the line its ghost
// follows, and it is the proof: a ride that doesn't end on the time in the link misses a piece, or comes
// from a game with other roads or other driving.
//
// This file loads before the page picks its world and car. What needs the game waits for enter().
const challenge=(()=>{
 // Where a link leads that was made in the offline file.
 const HOME='https://mariniscool.github.io/racing5000/';
 // Links hold numbers in the first two lists, so what is new goes at the end.
 const DIGITS='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',CARS=['coupe','hatch','cabrio','rally','hyper'],PARTS=['engine','nitro','tyres','drift'],LOOKS=['paint','rims','neon'];
 // The number of a paint, rims or neon, which stays when others join it in the shop.
 const mark=id=>[...id].reduce((n,c)=>(n*31+c.charCodeAt())%65521,7);
 // The longest ride that fits, in steps of 0.01 s.
 const MOST=65536;

 // ---- A ride as text, of letters and digits only: a chat app may cut a link at anything else. All of it
 // is one large number, which every choice multiplies by how many there were. In a `guess` what was chosen
 // often takes less, and that halves the link (rANS). Once everything is read exactly 1 is left.
 function guess(n){
  const seen=Array(n).fill(1);let all=n;
  return {
   get all(){return all},find(r){let v=0;while(r>=seen[v])r-=seen[v++];return v},
   share(v){const s=[seen.slice(0,v).reduce((a,b)=>a+b,0),seen[v],all];seen[v]+=24;all+=24;return s}
  }
 }
 // What stands in a link, in this order. put(v, n) writes v, one of n numbers, or reads it; pick(v, guess)
 // does so with one that is guessed. Changing anything here takes another format, the first number.
 function fields(put,pick,{car,parts,look=[],time,name=[],keys=[]}={}){
  const format=put(1,8),seat=CARS[put(CARS.indexOf(car),8)],levels=PARTS.map(p=>put(parts?.[p]||0,4)),worn=LOOKS.map((_,i)=>put(look[i],65536)),end=put(time,MOST),
   letters=Array.from({length:put(name.length,64)},(_,i)=>put(name[i],256)),pressed=[],keyed=guess(64),lasts=guess(16);
  let was=0,steps=0;
  for(let i=0,n=2*put(keys.length/2,MOST/4);i<n;i+=2){
   const now=pick(keys[i]^was,keyed)^was,e=pick(31-Math.clz32(keys[i+1]),lasts),long=(1<<e)+put(keys[i+1]-(1<<e),1<<e);
   pressed.push(now,long);was=now&31;steps+=long
  }
  return {format,car:seat,parts:levels.some(Boolean)?Object.fromEntries(PARTS.map((p,i)=>[p,levels[i]])):null,look:worn,time:end,name:letters,keys:pressed,steps,luck:1}
 }
 function write(ride){
  const list=[];let x=1n,text='';
  fields((v,n)=>{list.push([v,1,n]);return v},(v,g)=>{list.push(g.share(v));return v},{...ride,name:[...new TextEncoder().encode(ride.name)]});
  for(const [from,size,all] of list.reverse().map(a=>a.map(BigInt)))x=x/size*all+x%size+from;
  for(;x;x/=62n)text+=DIGITS[x%62n];
  return text
 }
 // The ride in a text, or null when it isn't whole. Anybody can write a link, so nothing in it is trusted.
 function read(text){
  if(!/^[0-9A-Za-z]{9,9000}$/.test(text))return null;
  let x=0n;for(let i=text.length;i--;)x=x*62n+BigInt(DIGITS.indexOf(text[i]));
  const left=n=>Number(x%BigInt(n)),take=(v,[from,size,all])=>{x=x/BigInt(all)*BigInt(size)+x%BigInt(all)-BigInt(from);return v};
  const r=fields((_,n)=>{const v=left(n);return take(v,[v,1,n])},(_,g)=>{const v=g.find(left(g.all));return take(v,g.share(v))});
  if(x!==1n||r.format!==1||!r.car||r.steps>=MOST)return null;
  return {...r,name:new TextDecoder().decode(new Uint8Array(r.name)).replace(/\p{C}/gu,'').replace(/\s+/g,' ').trim().match(/^.{0,14}/su)[0]||'Your friend'}
 }
 // The road and the ride in a text with a link in it, or null when there is none.
 function find(text){
  const road=worlds[/[?&]world=([\w-]+)/.exec(text)?.[1]],code=/#ride=(\w+)/.exec(text)?.[1];
  return !code||!road||road.hidden?null:{road,ride:read(code),query:'?world='+road.id+'#ride='+code}
 }

 // ---- The link this page was opened with, on a page of its own: no practice, cup or step of the career.
 // line: what its ghost follows (trail.js), with name, look and what each sector took. Null when the link
 // is broken, or its road still closed to this player.
 let asked=find(location.href),line=null;
 const on=()=>!!asked&&!practice&&!world.round&&!world.episode,given=()=>on()&&asked.road===world?asked.ride:null;
 // Another link in the same tab only changes what stands after the #.
 addEventListener('hashchange',()=>location.reload());
 function enter(text=location.href){
  asked=find(text);line=null;const ride=given();
  if(ride){
   bestLine.reset();
   if(replay.learn(ride)&&abs(Math.round(run.time*100)-ride.time)<3){
    const own=bestLine.drawn(run),{samples:a}=own,{stride}=bestLine,at=s=>{const i=min(floor(s/stride),a.length/3-2);return Math.ceil(mix(a[3*i],a[3*i+3],s/stride-i)-1e-3)/100};
    line={...own,time:ride.time/100,name:ride.name,look:Object.fromEntries(LOOKS.map((k,i)=>[k,shop[k].find(x=>mark(x.id)===ride.look[i])||shop[k][0]])),splits:sectorStarts.map((s,i)=>at(sectorStarts[i+1]??total)-at(s))}
   }
  }
  // The letters on the sign over the ghost come with the page.
  document.fonts.ready.then(ghost.meet)
 }
 // Where the way on leads from a link that doesn't work.
 const leave=()=>api.go(asked.ride&&asked.road!==world?'?career':'?world='+world.id);
 // Names go into the page as text, whatever is in them.
 const safe=s=>s.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
 // There nobody has the keys to drive with: the ride can only be watched. A phone with a pen passes for a mouse.
 const handheld=matchMedia('(hover:none) and (pointer:coarse)').matches||/Mobi/.test(navigator.userAgent);
 function state(m){
  const open=!practice&&!world.hidden&&!world.round&&!world.episode;
  $('friendsBtn').hidden=!open||$('switch').hidden;$('shareTime').hidden=!open;$('shareTime').textContent=line?'SEND BACK':'CHALLENGE';
  $('peek').hidden=!line||m!=='ready';$('peek').className=handheld?'go':'';$('start').hidden=$('help').hidden=!!line&&handheld;
  // The gap to a friend is what a ride against them is about.
  $('lineDelta').className=line?'rival':'';
  if(!on())return;
  for(const id of ['careerBtn','practiceBtn','trialBtn','raceBtn','chaseBtn','driftBtn','cupBtn','garageBtn'])$(id).hidden=true;
  $('switch').href='?world='+world.id;$('switch').textContent='Leave the challenge ↗';
  if(m!=='ready')return;
  const say=(small,large,text)=>{$('notice').innerHTML='<div class="goal"><i>'+small+'</i>'+large+'<small>'+text+'</small></div>'},name=asked.ride&&safe(asked.ride.name);
  if(line)say(name+' challenges you','BEAT '+clock(line.time),handheld?'You drive this game with a keyboard. Open the link on a computer to race, or watch the ride here.':name+' is the car of light. You both drive the '+model.name+(asked.ride.parts?' with the same parts':'')+'.');
  else{
   if(name&&asked.road!==world)say(name+' challenges you',asked.road.name+' IS STILL CLOSED','The career opens that road, and then this link works.');
   else say('A ride from a friend','THIS LINK IS BROKEN','A piece of it is missing, or it comes from another version of the game. Ask for a new one.');
   $('start').textContent='GO ON　❯❯'
  }
 }

 // ---- The window (index.html): a ride to send, and a link to open.
 let list=[],chosen=0;
 // What can be sent: the ride that just ended, and the best one on this road in this car if its keys were kept.
 function rides(){
  const own=mode==='finish'&&!contest().level?{name:'THIS RIDE',time:run.time,tape:replay.tape}:null,best=bestLine.best();
  return [own,best&&!(own&&abs(own.time-best.time)<.005)?{name:'BEST RIDE',time:best.time,tape:best.tape}:null].filter(r=>r?.tape?.steps&&r.tape.steps<MOST&&r.time*100<MOST)
 }
 const link=({tape,time},name)=>(/^http/.test(location.protocol)?location.origin+location.pathname:HOME)+'?world='+world.id+'#ride='+
  write({...tape,name,time:Math.round(time*100),look:LOOKS.map(k=>mark(wallet.look(tape.car)[k].id))});
 function fill(){
  const ride=list[chosen];$('send').hidden=!ride;$('sendNone').hidden=!!ride;if(!ride)return;
  $('sendRides').hidden=list.length<2;$('sendGo').textContent='COPY LINK　❯❯';$('sendHint').textContent='';
  $('sendRides').replaceChildren(...list.map((r,i)=>{const b=document.createElement('button');b.type='button';b.textContent=r.name;b.setAttribute('aria-pressed',String(i===chosen));b.onclick=()=>{chosen=i;fill()};return b}));
  $('sendWhat').textContent=world.name+' · '+model.name+(ride.tape.parts?' WITH PARTS':'');$('sendTime').textContent=clock(ride.time)
 }
 function show(){
  list=rides();chosen=0;fill();$('friendsTitle').textContent=line&&mode==='finish'?'Send one back':'Race a friend';
  $('sendName').value=soraBoard.player==='Player'?'':soraBoard.player;$('openLink').value=$('openHint').textContent=''
 }
 async function send(e){
  e.preventDefault();if($('sendName').value.trim())soraBoard.call($('sendName').value);
  const url=link(list[chosen],soraBoard.player==='Player'?'':soraBoard.player);
  try{await navigator.clipboard.writeText(url);$('sendGo').textContent='COPIED ✓';$('sendHint').textContent='Paste it in a chat with your friend.'}catch{window.prompt('COPY LINK',url)}
 }
 function paste(){
  const text=$('openLink').value,found=find(text);
  $('openHint').textContent=!text.trim()||found?.ride?'':'No whole ride link in there.';if(found?.ride){$('friends').close();api.go(found.query)}
 }
 addEventListener('load',()=>{$('send').onsubmit=send;$('openLink').oninput=paste;$('peek').onclick=()=>{dress(line.look);replay.open(asked.ride)}});
 const api={enter,state,show,write,read,find,link,leave,mark,go:url=>location.assign(url),
  get on(){return on()},get ride(){return given()},get line(){return line},get name(){return line?safe(line.name):''}};
 return api
})();
