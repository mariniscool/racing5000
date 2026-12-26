'use strict';
// The championship as it is played (cups.js says what it is). A round is a race on a page
// of its own, ?cup=<id>, since a page holds one world. This file starts that race, counts
// its points, and shows the choice of cups, the standings and, over podium.js, the
// prize-giving. Outside a cup only its button and the choice of cups are there.
const cup=(()=>{
 const on=practice?null:world.round,panel=$('cup'),body=$('cupBody'),goButton=$('cupGo'),places=['','1ST','2ND','3RD','4TH','5TH','6TH'];
 const prizes=c=>c.rounds.length===cups.ROUNDS?pay.tour[c.level]:pay.cup[c.level];
 const title=on?on.cup.name+' · ROUND '+(on.index+1)+' OF '+on.cup.rounds.length:'';
 // After the finish: the results so far, whether that was the last round and what was won.
 let done=null,page='',next=()=>{},timers=[];
 const el=(tag,cls,...inside)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.append(...inside);return e};
 const nameOf=i=>i===cups.PLAYER?'YOU':rivals.drivers[i].name;
 const nowhere='This browser saves nothing, so a cup can\'t go on from one race to the next';
 const address=id=>'?cup='+id;

 // At the start of the page: the race of this round. The same round of the same cup is
 // the same race, however often it is started again.
 function enter(){
  // A paint that was won but couldn't be stored then.
  for(const c of cups.list)if(cups.best(c.id)===1)wallet.award('paint',c.paint);
  if(on){race.choose(on.cup.level);race.heat=on.number*on.cup.rounds.length+on.index}
  else if(!practice&&cups.find(routeParams.get('cup')))addEventListener('load',()=>show('menu'))
 }
 // The race is over, order as race.js has it. It counts at once: who leaves the page now
 // goes on with the next round. Returns what the cup itself pays.
 function finish(order){
  if(!on||done)return [];
  const came=[];order.forEach((r,at)=>came[r?r.i:cups.PLAYER]=at+1);
  const {id,name,level,paint}=on.cup,kept=cups.record(id,on.number,on.index,came);
  // Another tab may have driven this round before, or started the cup over.
  const now=cups.on(id),results=!kept&&now?.number===on.number&&now.results.length>on.index?now.results:[...on.results,came],table=cups.standings(results),last=kept&&results.length===on.cup.rounds.length;
  const {place}=table.find(r=>r.i===cups.PLAYER);
  done={results,table,last,place,kept,paint:null,money:0};
  if(!last||!kept)return [];
  if(place===1&&wallet.award('paint',paint))done.paint=shop.paint.find(p=>p.id===paint);
  done.money=prizes(on.cup)[place-1]||0;
  return [[name+' '+places[place],done.money]]
 }
 function state(m){
  $('cupBtn').hidden=practice||$('switch').hidden;
  if(!on)return;
  for(const id of ['practiceBtn','trialBtn','raceBtn','chaseBtn','driftBtn'])$(id).hidden=true;
  $('switch').href=worlds[on.road].query;$('switch').textContent='Leave the cup ↗';
  $('sectorLabel').textContent=title;
  if(done){if(m!=='drive'&&m!=='pause')$('start').textContent='STANDINGS　❯❯'}
  else if(m==='ready')$('start').textContent='START ROUND '+(on.index+1)+'　❯❯'
 }

 // One round as a picture with its name; came: where the player ended in it.
 function picture(round,came,cls=''){
  const img=el('img');img.src=round.mirrored&&cupPictures[round.picture+'-mirrored']||cupPictures[round.picture];img.alt='';
  return el('div','round'+(round.mirrored?' turned':'')+cls,img,el('span','',round.name.toUpperCase(),el('small','',round.about)),...came?[el('b','',places[came])]:[])
 }
 const views={
  // The three cups to choose from.
  menu(){
   $('cupState').textContent='Championship · World Tour';$('cupTitle').textContent='CHOOSE A CUP';
   $('cupHint').textContent=cups.saved?'Points for a race: '+cups.points.join(', ')+'. Your cup waits for you when you leave.':nowhere;
   $('cupGarage').hidden=false;goButton.hidden=true;
   const list=el('div','cups');
   for(const {id} of cups.list){
    const now=cups.on(id),c=cups.find(id,now),best=cups.best(c.id),paint=shop.paint.find(p=>p.id===c.paint),img=el('img');img.src=podium.picture(c.id,best&&best<4?best:1);img.alt=best?'Your best: '+places[best]:'';
    const rounds=el('div',now&&!now.tour?'rounds classic':'rounds',...c.rounds.map((r,i)=>picture(r,now?.results[i]?.[cups.PLAYER],now?i<now.results.length?' past':i===now.results.length?' now':'':'')));
    const start=el('button','go',now?now.results.length?'ROUND '+(now.results.length+1)+'　❯❯':'START　❯❯':best?'DRIVE AGAIN　❯❯':'START　❯❯'),again=el('button','again','START OVER');
    start.dataset.cup=c.id;start.onclick=()=>begin(c.id);
    // Points are only thrown away on a second press.
    again.hidden=!now?.results.length;again.onclick=()=>{if(again.dataset.sure===undefined){again.dataset.sure='';again.textContent='SURE?'}else{cups.drop(c.id);begin(c.id)}};again.onblur=()=>{delete again.dataset.sure;again.textContent='START OVER'};
    list.append(el('section',c.id,el('header','',img,el('div','',el('h3','',c.name),el('small','',rivals.levels[c.level].name+(best?' · BEST '+places[best]:'')))),
     el('p','about',c.about),rounds,el('p','',el('b','',dollars(prizes(c)[0])),' and the paint',el('i'),paint.name),el('div','pair',start,again)))
   }
   return list
  },
  // What the round did to the standings: first as they were, then everyone moves.
  standings(){
   const {results,table,last}=done,before=cups.standings(results.slice(0,-1)),came=results.at(-1);
   $('cupState').textContent=last?on.cup.name+' · final standings':on.cup.name+' · after round '+results.length+' of '+on.cup.rounds.length;
   $('cupTitle').textContent=last?done.place===1?'YOU WIN THE CUP':'YOU ARE '+places[done.place]:'STANDINGS';
   $('cupHint').textContent=!done.kept?'Another tab went on with this cup: this race did not count':!cups.saved?nowhere:last?'':'Your cup waits for you if you stop here';$('cupGarage').hidden=last;goButton.hidden=false;
   goButton.textContent=last?'PRIZE-GIVING　❯❯':!done.kept?'GO ON　❯❯':'ROUND '+(results.length+1)+'　❯❯';next=last?()=>show('podium'):()=>{const {id}=on.cup;if(cups.on(id))cups.start(id);if(!cups.saved){$('cupHint').textContent=nowhere;return}api.go(address(id))};
   const list=el('ol'),rows=table.map(r=>{
    const was=before.find(b=>b.i===r.i),li=el('li',r.i===cups.PLAYER?'you':''),place=el('span'),sum=el('span','sum'),plus=el('span','plus','+'+cups.points[came[r.i]-1]);
    li.style.setProperty('--hue',r.i===cups.PLAYER?'#f0609a':'#'+rivals.drivers[r.i].color.toString(16).padStart(6,'0'));
    const all=el('span','came',...results.map(p=>el('span',p[r.i]===1?'first':'',p[r.i])));all.ariaLabel='Places: '+results.map(p=>p[r.i]).join(', ');
    li.append(el('div','',place,el('i'),el('span','',nameOf(r.i)),all,plus,sum));
    return {li,set(now){const x=now?r:was;li.style.setProperty('--at',x.place-1);place.textContent=x.place;sum.textContent=x.points}}
   });
   for(const {li,set} of rows){list.append(li);set(results.length===1)}
   timers.push(setTimeout(()=>rows.forEach(({set})=>set(true)),650));
   const side=el('aside');
   if(last){const img=el('img','trophy');img.src=podium.picture(on.cup.id,done.place<4?done.place:1);img.alt='';side.append(el('small','',done.place<4?'Your trophy':'The trophy'),img)}
   else if(done.kept)side.append(el('small','','Next race'),picture(on.cup.rounds[results.length]));
   return el('div','table',list,side)
  },
  podium(){
   const {place,paint,money,table}=done;
   $('cupState').textContent=on.cup.name+' · prize-giving';$('cupTitle').textContent=place===1?'CHAMPION':places[place]+' PLACE';
   $('cupHint').textContent='';$('cupGarage').hidden=false;goButton.hidden=false;goButton.textContent='MORE CUPS　❯❯';next=()=>show('menu');
   podium.enter(on.cup,table.map(r=>r.i));
   const prize=el('div');prize.id='cupPrize';
   prize.append(el('b','',(place===1?'CHAMPION':places[place]+' PLACE')+(money?'　+'+dollars(money):'')));
   prize.append(place===1?paint?'And the paint '+paint.name+', for every car you own. It is in the garage.':'You had its paint already.':'First place wins the paint '+shop.paint.find(p=>p.id===on.cup.paint).name+'.');
   return prize
  }
 };
 function show(name){
  timers.forEach(clearTimeout);timers=[];if(page==='podium'&&name!=='podium')podium.leave();
  // The page first: whatever goes wrong in it must not hide the game.
  const view=views[name]();page=name;panel.className=name;document.body.dataset.cup='';body.replaceChildren(view);
  if(!panel.open)panel.showModal();
  // The pictures of the trophies went over the frame.
  if(name!=='podium')window.draw();
  (goButton.hidden?body.querySelector('.now')?.closest('section').querySelector('.go')||body.querySelector('.go'):goButton).focus()
 }
 function begin(id){
  const had=cups.on(id);cups.start(id);
  // Without a place to keep it the next page would know nothing of the cup.
  if(!cups.saved){if(!had)cups.drop(id);show('menu');$('cupHint').textContent=nowhere;return}
  api.go(address(id))
 }
 // The podium gives the car back at once: the garage may want it next.
 function shut(){timers.forEach(clearTimeout);timers=[];if(page==='podium')podium.leave();page='';delete document.body.dataset.cup;body.replaceChildren()}
 panel.addEventListener('close',()=>{if(page&&!panel.open){shut();$('start').focus()}});
 goButton.onclick=()=>next();
 const close=()=>{shut();panel.close();$('start').focus()};
 $('cupClose').onclick=close;
 $('cupGarage').onclick=()=>{shut();panel.close();$('garageBtn').click()};
 $('cupBtn').onclick=()=>show(done&&!done.last?'standings':'menu');
 const api={enter,finish,state,show,advance:()=>show('standings'),go:url=>location.assign(url),get title(){return title},get done(){return done},get page(){return page}};
 return api
})();
