'use strict';
// The career as it is played (story.js says what it is). A step is a ride of one of the
// ways to play, on a page of its own, ?career=<step>, since a page holds one world. This
// file starts that ride, says whether its goal is reached, pays, and shows the five
// chapters with the map that grows. Outside the career only its button is there.
const career=(()=>{
 let step=practice?null:world.episode||null,result=null,tries=0;
 const panel=$('career'),label=$('sectorLabel'),radio=$('radio'),rows=$('careerRows'),places=['','WIN','TOP TWO','TOP THREE'],medals=['','BRONZE','SILVER','GOLD','SORA'];
 const el=(tag,cls,...inside)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.append(...inside);return e};
 const hue=c=>'#'+c.toString(16).padStart(6,'0'),duel=c=>c.steps.at(-1),beaten=c=>!!duel(c)&&story.done(duel(c).id);
 const nowhere='This browser saves nothing, so the story can\'t go on from one ride to the next';

 // What a step asks, in a few words.
 const asks=s=>s.asks||({ride:'REACH THE FINISH',race:places[s.goal],duel:'BEAT '+s.chapter.id.toUpperCase(),chase:s.goal?s.goal+' TAKEDOWNS AND ESCAPE':'ESCAPE',drift:medals[s.goal]+' OR BETTER',secret:'FIND THE PLACE IN THE PHOTO'})[s.kind];
 const crewOf=s=>s.crew?.map(id=>({name:story.people[id].name,color:story.people[id].color,car:rivals.duels[id]?.car}));
 // Whatever was chosen before the step is off.
 const clear=()=>{race.choose(0);chase.choose(0);driftRun.choose(0)};
 // The ride of this step, always the same one.
 function set(){
  clear();
  if(step.kind==='duel')race.choose(1,{alone:step.chapter.id});
  if(step.kind==='race')race.choose(step.level,{crew:crewOf(step)});
  if(step.kind==='chase')chase.choose(step.level);
  if(step.kind==='drift')driftRun.choose(1);
  again()
 }
 // The place a step asks for, and whether this ride went through it.
 const found=()=>secrets.taken.includes(secrets.places.find(p=>p.id===step.find)?.k);
 // Whose car stands in a scene: of the one the chapter is about, if they are there and not on the phone.
 const there=lines=>!step.chapter.walks&&lines.some(([who,how])=>who===step.chapter.id&&how!=='call'&&how!=='message')?step.chapter.id:null;
 const again=()=>{const c=contest();if(c.level&&step.heat)c.heat=step.heat};
 function enter(){
  // A paint that was won but couldn't be stored then.
  for(const c of [...story.chapters,story.last])if(beaten(c))wallet.award('paint',c.id);
  if(step){set();addEventListener('load',()=>intro())}
  else if(!practice&&routeParams.has('career'))addEventListener('load',()=>show())
 }
 // The scene before a step plays by itself the first time.
 function intro(){
  if(story.seen(step.id)||!step.before){$('start').focus();return}
  scenes.play(step.before,{who:['ride','duel','race'].includes(step.kind)?null:there(step.before),team:step.teams?.[0],from:step.chapter,indoors:step.id==='wake'},()=>{story.see(step.id);world.gate?.cue(6);$('start').focus()})
 }
 // Starts a step: here when this page has its world already, or else on its own page.
 function begin(s){
  if(!story.saved){show();$('careerHint').textContent=nowhere;return}
  const url='?career='+s.id;
  if(world.id!==s.road||s.look||s.mirrored||s.crowd||s.empty||world.round||world.episode||practice||world.mirrored||routeParams.has('light')){api.go(url);return}
  step=world.episode=s;result=null;tries=0;try{history.replaceState(null,'',url)}catch{}
  if(s.car&&model.id!==s.car){model=garage.find(c=>c.id===s.car);for(const refit of refits)refit()}
  shut();set();reset();change('ready');window.draw();intro()
 }
 // The ride is over: whether the goal is reached. Returns what the step itself pays, once.
 function finish(){
  if(!step)return [];
  const place=()=>race.order().indexOf(null)+1,won={ride:()=>true,race:()=>place()<=step.goal,duel:()=>place()===1,chase:()=>chase.downs>=(step.goal||0),drift:()=>driftRun.medal>=step.goal,secret:found}[step.kind]();
  const first=won&&story.win(step.id);
  if(won&&step.kind==='duel')wallet.award('paint',step.chapter.id);
  result={won,first};if(!won)tries++;
  return first?[['CAREER',step.pays]]:[]
 }
 function state(m){
  $('careerBtn').hidden=practice||$('switch').hidden;
  const next=story.next();
  $('careerBtn').lastElementChild.textContent=next?next.chapter.number+' · '+next.title:'Done';
  if(!step)return;
  for(const id of ['practiceBtn','trialBtn','raceBtn','chaseBtn','driftBtn','cupBtn'])$(id).hidden=true;
  // The story says which car it is.
  if(step.car)$('garageBtn').hidden=true;
  $('switch').href=worlds[step.road].query;$('switch').textContent='Leave the career ↗';
  label.hidden=m!=='drive';label.textContent=step.title+' · '+asks(step);
  // The next try is the same ride.
  if(m!=='drive'&&m!=='pause')again();
  if(m==='ready'){
   result=null;said=-1;radio.hidden=true;
   $('notice').innerHTML='<div class="goal"><i>'+step.chapter.number+'.'+step.number+'　'+step.title+'</i>'+asks(step)+'<small>'+step.about+'</small></div>';
   $('start').textContent=(tries?'TRY AGAIN':'START')+'　❯❯'
  }
  // Who is caught or crashes has not reached the goal.
  if(m==='crash'&&!result){result={won:false};tries++}
  if(m==='finish'||m==='crash'&&!crashing){
   $('notice').insertAdjacentHTML('beforeend','<div class="goal"><i>'+(result.won?'GOAL REACHED':'NOT YET')+'</i>'+(result.won?'':asks(step))+'</div>');
   $('start').textContent=result.won?'CONTINUE　❯❯':'TRY AGAIN　❯❯'
  }
 }
 // After a step that is done: its scene, and then the next step or the map.
 function advance(){
  const s=step,go=()=>{const next=story.next();if(result.first&&next&&s.kind!=='duel')begin(next);else show(s.kind==='duel'&&result.first?s.chapter:null)};
  if(!s.after){go();return}
  // Both cars stand still behind the line.
  clear();reset();const offset=world.mirrored?2.4:-2.4;Object.assign(run,{s:total+world.stage,offset,follow:offset});outro=1;
  scenes.play(s.after,{who:there(s.after),team:s.teams?.[1],from:s.chapter},go)
 }

 // ---- What is said on the way, with the hand of who says it at the wheel, top left. Never a warning.
 let said=-1,until=0;
 function say(who,words,seconds=3.4){
  $('radioFace').innerHTML=scenes.hand(who,'wheel');$('radioName').textContent=story.people[who].name;$('radioWords').textContent=words;
  radio.style.setProperty('--who',hue(story.people[who].color));radio.hidden=false;until=run.time+seconds;jukebox.blip();scenes.speak(who,words,'radio',.16)
 }
 function draw(){
  if(!step||mode!=='drive'||replay.on){if(!radio.hidden&&mode!=='pause')radio.hidden=true;return}
  const talk=step.radio||[],n=talk.findLastIndex(([at])=>run.s>=at*total);
  // Another try starts with what they think of the last one.
  if(said<0&&tries&&step.lost&&run.s>=.02*total){said=max(0,n);const [who,,words]=step.lost[(tries-1)%step.lost.length];say(who,words)}
  else if(n>said){said=n;const [,ahead,behind,who=step.chapter.id]=talk[n];say(who,behind&&race.level&&race.order()[0]!==null?behind:ahead)}
  if(step.find&&said<9&&found()){said=9;say(step.chapter.id,step.found)}
  if(!radio.hidden&&run.time>until)radio.hidden=true
 }

 // ---- The five chapters: who, what is done, and the map under them.
 // Five pieces of one map, torn where they meet: x of each tear at the top and the bottom.
 const tears=[[0,0],[203,192],[396,408],[604,590],[801,812],[1000,1000]];
 const edge=(i,down)=>{const [a,b]=tears[i],n=9,list=[];for(let k=0;k<=n;k++){const t=k/n,jag=i%5&&k%n?((k*7+i*3)%5-2)*3.4:0;list.push([mix(a,b,t)+jag,230*t])}return (down?list:list.reverse()).map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L')};
 // The road over all five: from the sea up through the mountains to above the clouds.
 const ROUTE='M-10 196C60 190 92 150 150 158S236 206 292 176S360 96 430 112S520 176 584 146S640 66 712 78S800 128 852 92S930 30 1010 22';
 const land='<rect width="1000" height="230" fill="#f4e3c1"/><path d="M0 230V176C70 150 130 206 210 196S330 120 410 148S560 210 640 170S800 120 880 132S960 84 1000 70V230Z" fill="#e2c491"/><path d="M0 230V214C120 196 260 224 380 204S620 222 760 196S920 176 1000 150V230Z" fill="#8fc4c0"/>'+
  [[318,96,60],[372,118,40],[520,92,70],[612,120,46],[740,58,62],[800,88,40],[905,70,54]].map(([x,y,h])=>`<path d="M${x-h*.8} ${y+h*.7}L${x} ${y-h*.3}L${x+h*.8} ${y+h*.7}Z" fill="#d6ae80"/><path d="M${x} ${y-h*.3}L${x+h*.8} ${y+h*.7}H${x+h*.1}Z" fill="#c2946c"/>`).join('')+
  [[852,34],[930,96],[690,28],[968,58]].map(([x,y])=>`<path d="M${x-44} ${y+12}q4 -18 22 -14q10 -18 28 -6q24 -4 24 20Z" fill="#fffaf0"/>`).join('')+
  `<path d="${ROUTE}" fill="none" stroke="#fff6e8" stroke-width="13"/><path d="${ROUTE}" fill="none" stroke="#e0503c" stroke-width="7" stroke-dasharray="15 9"/>`;
 const torn=i=>`M${edge(i,true)}L${edge(i+1,false)}Z`;
 // One piece as a hand holds it up (scenes.js), 172 by 104, with its words.
 function piece(c){
  const i=c.number-1,x=tears[i][0]-6,w=tears[i+1][0]-tears[i][0]+16;
  return `<svg width="172" height="104" viewBox="${x} 0 ${w} 230" preserveAspectRatio="none" overflow="visible"><defs><clipPath id="tornPiece"><path d="${torn(i)}"/></clipPath></defs><path class="rim" style="stroke-width:15" d="${torn(i)}"/><g clip-path="url(#tornPiece)">${land}</g><path d="${torn(i)}" fill="none" stroke="#170c26" stroke-width="4.4" stroke-linejoin="round"/></svg><text x="86" y="${c.number%2?34:78}" font-size="17" text-anchor="middle" fill="#4a2438" stroke="#f4e3c1" stroke-width="5" paint-order="stroke">${c.piece}</text>`
 }
 function map(fresh){
  return '<svg viewBox="0 0 1000 230" preserveAspectRatio="none" aria-hidden="true"><defs>'+story.chapters.map((c,i)=>`<clipPath id="tear${i}"><path d="${torn(i)}"/></clipPath>`).join('')+'</defs>'+
   story.chapters.map((c,i)=>beaten(c)?`<g class="piece${fresh===c?' fresh':''}"><g clip-path="url(#tear${i})">${land}</g><path d="${torn(i)}" fill="none" stroke="#fffaf0" stroke-width="3"/></g>`:`<path d="${torn(i)}" fill="#fff6e80f" stroke="#fff6e83d" stroke-width="2" stroke-dasharray="7 7"/>`).join('')+
   '</svg><div class="words">'+story.chapters.map(c=>'<b>'+(beaten(c)?c.piece:'?')+'</b>').join('')+'</div>'
 }
 function show(fresh=null){
  const next=story.next(),now=next?.chapter,count=story.chapters.filter(beaten).length,[end]=story.last.steps;
  $('careerState').textContent='Career · '+(count?count+' of 5 pieces of the map':'Five drivers, five pieces of a map');
  $('careerTitle').textContent=!next?'TEAM SORA':next===end?'THE MAP IS WHOLE':'THE ROAD TO SKY ROAD';
  $('careerHint').textContent=story.saved?'':nowhere;
  rows.replaceChildren(...story.chapters.map(c=>{
   const own=beaten(c),open=c===now||own,all=c.steps.length;
   const card=el('section',own?'own':open?'now':'shut',el('div','who'),el('header','',el('h3','',story.people[c.id].name),el('small','',open?c.title:c.car)));
   card.style.setProperty('--who',hue(story.people[c.id].color));card.firstChild.innerHTML=scenes.hand(c.id,story.people[c.id].sign);
   const list=el('ol');
   if(open)for(const s of c.steps){
    const done=story.done(s.id),b=el('button',done?'done':s===next?'next':'',el('span','',s.title),el('i','',done?'DONE':asks(s)));b.disabled=!done&&s!==next;b.onclick=()=>begin(s);
    if(done)b.title='Drive it again';list.append(el('li','',b))
   }
   else list.append(el('li','closed',c.number===(now?.number||0)+1?'NEXT':'CHAPTER '+c.number));
   card.append(list);return card
  }));
  $('careerMap').innerHTML=map(fresh);
  // Where the map ends the last ride begins.
  if(count===5){const b=el('button',next?'go':'go done',end.chapter.title,el('i','',next?asks(end):'DONE'));b.onclick=()=>begin(end);$('careerMap').append(b)}
  const foot=$('careerNext');
  if(next){
   const img=el('img');img.src=cupPictures[next.road+(next.look?'-'+next.look:'')]||mapPictures[next.road]?.[0]||'';img.alt='';
   foot.replaceChildren(img,el('div','',el('small','',next.chapter.number+'.'+next.number+'　'+worlds[next.road].name+' · '+next.about),el('b','',next.title+'　'),el('em','',dollars(next.pays)+(next.kind==='duel'?' + '+shop.paint.find(p=>p.id===next.chapter.id).name:''))));
   $('careerGo').textContent=next.id==='wake'?'OPEN THE GARAGE　❯❯':'GO　❯❯';$('careerGo').onclick=()=>begin(next)
  }else{
   const img=el('img');img.src=mapPictures[end.road]?.[0]||'';img.alt='';foot.replaceChildren(img,el('div','',el('small','','The gate behind the observatory stays open now, for everything the other roads have'),el('b','','SKY ROAD IS OPEN')));
   $('careerGo').textContent='DRIVE IT　❯❯';$('careerGo').onclick=()=>api.go(worlds[end.road].query)
  }
  document.body.dataset.career='';if(!panel.open)panel.showModal();$('careerGo').focus();
  if(fresh)jukebox.sting('piece')
 }
 function shut(){delete document.body.dataset.career;if(panel.open)panel.close()}
 // Closed by the player, not because a step begins. One that was finished has nothing left to do here.
 function leave(){
  if(document.body.dataset.career===undefined)return;
  shut();if(result?.won){reset();if(step)set();reset();change('ready')}
  window.draw();$('start').focus()
 }
 panel.addEventListener('close',leave);$('careerClose').onclick=leave;
 $('careerBtn').onclick=()=>show();
 const api={enter,intro,finish,state,draw,advance,show,begin,asks,piece,go:url=>location.assign(url),get step(){return step},get won(){return !!result?.won},get result(){return result},get open(){return panel.open}};
 return api
})();
