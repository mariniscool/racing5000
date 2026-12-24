'use strict';
// The speedometer: a bend of a mountain pass, open to the edge of the screen,
// with the speed inside it. Three stripes in the colours of the sky (worlds.js)
// drive round it with the engine's revs, so they fall back at every gear as the
// sound does. A boost turns them ice blue and sends them off the screen. The menus
// (index.html) wear the same colours.
const drawDial=(()=>{
 // The figures are the game's own: centre lines in a box of 28 by 46.
 const figures=['M11 0H17Q28 0 28 11V35Q28 46 17 46H11Q0 46 0 35V11Q0 0 11 0Z','M5 9L17 0V51.5',
  'M0 13V11Q0 0 11 0H17Q28 0 28 11V13Q28 20 22 24L5 35Q0 38.5 0 46H33','M-4 0H27L13 18.5H17Q28 18.5 28 29.5V35Q28 46 17 46H11Q0 46 0 35V33',
  'M21 51.5V0H18L0 34H33','M30 0H2L1 19.5H17Q28 19.5 28 30.5V35Q28 46 17 46H11Q0 46 0 35V33',
  'M21-4L3 21Q0 25.5 0 31V35Q0 46 11 46H17Q28 46 28 35V31Q28 20 17 20H4','M-5 0H27L9 51',
  'M11 21Q1.5 21 1.5 12V10Q1.5 0 11 0H17Q26.5 0 26.5 10V12Q26.5 21 17 21H11Q0 21 0 32V35Q0 46 11 46H17Q28 46 28 35V32Q28 21 17 21',
  'M7 50L25 25Q28 20.5 28 15V11Q28 0 17 0H11Q0 0 0 11V15Q0 26 11 26H24'];
 // Radius and width of the stripes, from the outside in.
 const stripes=[[82,14],[69,8],[60.5,4.5]],bend=(r,x=330)=>`M${x} ${100+r}H112A${r} ${r} 0 0 1 112 ${100-r}H${x}`;
 const lanes=more=>stripes.map(([r,w],i)=>`<path d="${bend(r)}" stroke="var(--stripe${i})" stroke-width="${w}"${more}/>`).join('');
 const dial=$('dial');
 dial.innerHTML=`<span id="speed"></span><svg viewBox="0 0 320 200" aria-hidden="true"><g transform="translate(37) skewX(-11)">
<path d="${bend(89)}Z" fill="#170c26" fill-opacity=".66"/>${lanes(' opacity=".2"')}
<mask id="driven" maskUnits="userSpaceOnUse" x="0" y="0" width="340" height="200"><path id="revs" d="${bend(73)}" stroke="#fff" stroke-width="40"/></mask>
<g mask="url(#driven)">${lanes('')}${lanes(' class="rush"')}</g>
<g stroke="#fff6e8" stroke-width="11.5">${[92,146,200].map(x=>`<path class="figure" transform="translate(${x-14} 67) scale(1.27)"/>`).join('')}</g>
<text x="244" y="131" fill="#fff6e8">km/h</text></g></svg>`;
 const slots=[...dial.querySelectorAll('.figure')],hue=new T.Color(),shown=[];
 // Write only what changes, as hud() does.
 const set=(key,value,write)=>{if(shown[key]!==value)write(shown[key]=value)};
 return (d,boosting)=>{
  boosting&&=mode==='drive';
  const speed=String(Math.round(d.speed*3.6));
  set('speed',speed,()=>{
   $('speed').textContent=speed+' km/h';
   slots.forEach((slot,i)=>set('figure'+i,figures[speed.at(i-3)]||'',path=>slot.setAttribute('d',path)))
  });
  // Idle just enters the bend, the cruise leaves it and 7000 rpm comes near the edge.
  set('revs',boosting?700:Math.round(14+enginePitch(d.speed).rpm*.0795),length=>$('revs').setAttribute('stroke-dasharray',length+' 999'));
  set('boost',boosting,on=>dial.classList.toggle('boost',on));
  stripes.forEach((_,i)=>set('hue'+i,hue.fromArray(skyNow.stripes,3*i).getStyle(),colour=>document.documentElement.style.setProperty('--stripe'+i,colour)))
 }
})();
