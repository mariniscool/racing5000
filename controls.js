'use strict';
(()=>{
 const options=$('settings'),sectors=$('practiceMenu'),races=$('raceMenu'),chases=$('chaseMenu'),drifts=$('driftMenu'),hidden=$('secretMenu');
 const modalOpen=()=>boardOpen()||options.open||sectors.open||races.open||chases.open||drifts.open||hidden.open||$('garage').open||$('cup').open;
 const drivingKeys=['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyA','KeyD','KeyS','KeyW','Space'];
 const startButton=$('start'),pauseButton=$('pause');
 const share=$('shareTime');
 share.hidden=practice;
 share.onclick=async()=>{
  if(practice||mode!=='finish')return;
  const text='SORA · '+world.label.toUpperCase()+' · '+model.name+(soraBoard.tuned?' TUNED':'')+' · '+clock(run.time);
  if(navigator.share){
   try{await navigator.share({text});return}catch(e){if(e.name==='AbortError')return}
  }
  try{
   await navigator.clipboard.writeText(text);
   share.textContent='COPIED';
   setTimeout(()=>share.textContent='SHARE TIME',1600)
  }catch{window.prompt('COPY TIME',text)}
 };
 function pause(){if(mode==='drive')change('pause')}
 function openPanel(dialog){
  pause();dialog.showModal();dialog.scrollTop=0
 }
 $('practiceBtn').onclick=()=>openPanel(sectors);
 $('options').onclick=()=>openPanel(options);
 $('raceBtn').onclick=()=>openPanel(races);
 $('chaseBtn').onclick=()=>openPanel(chases);
 $('driftBtn').onclick=()=>{driftRun.open();openPanel(drifts)};
 $('secretBtn').onclick=()=>{secrets.list();openPanel(hidden)};
 for(const dialog of [sectors,races,chases,drifts,hidden,options]){
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{
   if(beside(dialog,e))dialog.close()
  })
 }
 $('tryDrift').href=world.query+'&practice=1';
 $('backToRace').href=world.query;
 world.sectors.forEach(([start,name],i)=>{
  const link=document.createElement('a'),dist=document.createElement('small');
  link.href=world.query+'&practice='+(i+1);
  link.textContent='0'+(i+1)+'　'+name;
  const length=(sectorStarts[i+1]??total)-start;
  dist.textContent=length.toLocaleString('en-US')+' m';link.append(dist);
  $('sectorLinks').append(link)
 });
 // The first visit shows the drift lesson on the start screen, once.
 const lesson=$('firstLesson');
 for(const part of $('lesson').querySelectorAll('ol,a')){const copy=part.cloneNode(true);copy.removeAttribute('id');lesson.append(copy)}
 lesson.querySelector('.close').onclick=()=>{lesson.hidden=true};
 try{if(!localStorage.getItem('sora-lesson')){localStorage.setItem('sora-lesson','1');lesson.hidden=false}}catch{}
 // Graphics quality, saved per browser.
 const qualityButtons=[...document.querySelectorAll('#quality button')];
 function showQuality(){
  qualityButtons.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.quality===graphics.chosen)));
  $('qualityText').textContent=['Fast','Balanced','Full'][graphics.chosen]
 }
 qualityButtons.forEach(b=>b.onclick=()=>{graphics.choose(+b.dataset.quality);showQuality();draw()});
 showQuality();
 $('fastRetry').onclick=()=>{if(mode==='crash')toggle()};
 function restart(){if(cup.done){cup.advance();return}reset();change('ready');draw()}
 $('restart').onclick=()=>{if(mode==='pause')restart()};
 startButton.onclick=()=>{if(mode!=='drive')toggle()};
 pauseButton.onclick=()=>{if(mode==='drive'||mode==='pause')toggle()};
 // Sound choices survive the page reload of a route switch.
 function showSound(){
  $('mute').classList.toggle('off',muted);
  $('mute').setAttribute('aria-pressed',String(muted));
  $('music').setAttribute('aria-pressed',String(music));
  $('soundSetting').setAttribute('aria-pressed',String(!muted));
  $('musicSetting').setAttribute('aria-pressed',String(music));
  try{localStorage.setItem('sora-sound',JSON.stringify({muted,music}))}catch{}
 }
 try{const saved=JSON.parse(localStorage.getItem('sora-sound'));
  if(saved){muted=saved.muted===true;music=saved.music===true}
 }catch{}
 showSound();
 $('mute').onclick=()=>{
  muted=!muted;
  if(muted)crashFX.mute();else sound();
  showSound();volume()
 };
 $('music').onclick=()=>{
  music=!music;
  if(music&&!muted)sound();
  showSound();volume()
 };
 $('soundSetting').onclick=()=>$('mute').click();
 $('musicSetting').onclick=()=>$('music').click();
 // Clicking a HUD icon with the mouse should not steal the next drift input.
 for(const b of document.querySelectorAll('nav button')){
  b.addEventListener('click',e=>{if(e.detail!==0)b.blur()})
 }
 window.addEventListener('keydown',e=>{
  // A held Enter would press one button after the other.
  if(e.repeat&&e.key==='Enter'){e.preventDefault();return}
  if(modalOpen()||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
  if(e.target.closest?.('input,textarea,select,[contenteditable]'))return;
  if(['Enter','Space'].includes(e.code)&&e.target.closest?.('button,a,summary'))return;
  if(drivingKeys.includes(e.code)||e.code==='Enter')e.preventDefault();
  if(drivingKeys.includes(e.code))held[e.code]=true;
  // A key still held through a restart only sends repeats.
  if(mode==='drive'&&drivingKeys.includes(e.code))keys[e.code]=true;
  if(e.repeat)return;
  switch(e.code){
   case 'KeyM':$('mute').click();return;
   case 'KeyN':$('music').click();return;
   case 'Escape':pause();return;
   case 'KeyP':pauseButton.click();return;
   case 'KeyR':restart();return;
   case 'Enter':
    if(mode!=='drive')toggle();
    return;
  }
  // The last tap on the gas must not wipe the result: that stands for 2.5 s first.
  const retry=mode==='finish'&&soraBoard.shownFor()>2500||mode==='crash'&&(chase.held?soraBoard.shownFor()>1500:crashFX.age>=.3);
  if((mode==='ready'||retry)&&['ArrowUp','KeyW'].includes(e.code))toggle();
  if(mode==='drive'&&drivingKeys.includes(e.code))keys[e.code]=true
 });
 window.addEventListener('keyup',e=>{keys[e.code]=held[e.code]=false});
 function suspend(){held={};clearInput();pause();ambience.away=true}
 window.addEventListener('blur',suspend);window.addEventListener('focus',()=>{ambience.away=false});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
})();
