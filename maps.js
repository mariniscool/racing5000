'use strict';
// The choice of a map: every road that is no test, side by side in pictures, with what a
// player has there. One that the career has yet to open stands among them, locked. The button
// stands under the name of the map. In practice, in a round of a cup and against a friend it leads
// back instead (leaderboard.js, cup.js, challenge.js).
const maps=(()=>{
 const list=Object.values(worlds).filter(w=>!w.hidden),free=list.filter(w=>!locked(w)),panel=$('maps'),button=$('switch'),here=free.indexOf(world);
 // Asked every time: a step of the career can start on the page as it is.
 const fixed=()=>practice||challenge.on||!!(world.round||world.episode);
 const el=(tag,cls,...inside)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.append(...inside);return e};
 // A map opens in the way to play that is on, at its level.
 const link=w=>w.query+(chase.level?'&chase='+chase.level:driftRun.level?'&drift=1':race.level?'&race='+race.level:'');
 function card(w){
  const [large,...areas]=mapPictures[w.id].map(src=>{const img=new Image;img.src=src;img.alt='';return img}),mine=w===world,best=soraBoard.best(w.board);
  const a=el('a','map',el('div','view',large,el('b','',mine?'YOU ARE HERE':'DRIVE HERE　❯❯')),el('h3','',w.name),el('p','',(w.length/1000).toFixed(1)+' km',el('span','',best?'Best '+clock(best):'Not driven yet')),
   el('div','areas',...areas.map((img,i)=>el('figure','',el('div','',img),el('figcaption','',w.sectors[i][1])))));
  a.href=link(w);w.light[0][2].stripes.forEach((c,i)=>a.style.setProperty('--stripe'+i,'#'+c.toString(16).padStart(6,'0')));
  if(mine){a.setAttribute('aria-current','true');a.onclick=e=>{e.preventDefault();panel.close()}}
  return a
 }
 // A road the career has yet to open: its picture in the dark, and the pieces of the map to it.
 function closed(w){
  const pieces=story.chapters.map(c=>({c,own:story.done(c.steps.at(-1).id)})),found=pieces.filter(p=>p.own).length,img=new Image;img.src=mapPictures[w.id][0];img.alt='';
  const a=el('a','map locked',el('div','view',img,el('i'),el('b','',found===5?'THE GATE IS OPEN　❯❯':'LOCKED')),el('h3','',w.name),el('p','','Not on any map',el('span','',found+' of 5 pieces')),
   el('div','areas',...pieces.map(({c,own})=>{const f=el('figure',own?'own':'',el('div','',own?c.piece:'?'),el('figcaption','',story.people[c.id].name));f.style.setProperty('--who','#'+story.people[c.id].color.toString(16).padStart(6,'0'));return f})));
  a.href='?career';a.onclick=e=>{e.preventDefault();panel.close();career.show()};return a
 }
 function show(){
  $('mapList').replaceChildren(...list.map(w=>locked(w)?closed(w):card(w)));panel.showModal();
  panel.querySelector('.map:not([aria-current])')?.focus()
 }
 if(!fixed()){
  button.replaceChildren('⇄ Change map',el('span','',here<0?'':here+1+' / '+list.length));button.setAttribute('aria-haspopup','dialog');
  button.onclick=e=>{if(fixed())return;e.preventDefault();show()}
 }
 $('mapsClose').onclick=()=>panel.close();
 // The link itself goes to the next map.
 return {list,show,state(){if(!fixed())button.href=link(free[(here+1)%free.length])}}
})();
