'use strict';
// The choice of a map: every road that is no test, side by side in pictures, with what a
// player has there. Its button stands under the name of the map. In practice and in a round
// of a cup that button leads back instead (leaderboard.js, cup.js).
const maps=(()=>{
 const list=Object.values(worlds).filter(w=>!w.hidden),panel=$('maps'),button=$('switch'),here=list.indexOf(world);
 // Asked every time: a step of the career can start on the page as it is.
 const fixed=()=>practice||!!(world.round||world.episode);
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
 function show(){
  $('mapList').replaceChildren(...list.map(card));panel.showModal();
  panel.querySelector('.map:not([aria-current])')?.focus()
 }
 if(!fixed()){
  button.replaceChildren('⇄ Change map',el('span','',here<0?'':here+1+' / '+list.length));button.setAttribute('aria-haspopup','dialog');
  button.onclick=e=>{if(fixed())return;e.preventDefault();show()}
 }
 $('mapsClose').onclick=()=>panel.close();
 // The link itself goes to the next map.
 return {list,show,state(){if(!fixed())button.href=link(list[(here+1)%list.length])}}
})();
