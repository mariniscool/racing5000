'use strict';
(()=>{
 const options=$('settings'),sectors=$('practiceMenu');
 const modalOpen=()=>boardOpen()||options.open||sectors.open;
 const drivingKeys=['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyA','KeyD','KeyS','KeyW','Space'];
 const startButton=$('start'),pauseButton=$('pause');
 const share=$('shareTime');
 share.hidden=practice;
 share.onclick=async()=>{
  if(practice||mode!=='finish')return;
  const text='SORA · '+(shortRide?'2,6':'7,8')+' KM · '+clock(run.time);
  if(navigator.share){
   try{await navigator.share({text});return}catch(e){if(e.name==='AbortError')return}
  }
  try{
   await navigator.clipboard.writeText(text);
   share.textContent='GEKOPIEERD';
   setTimeout(()=>share.textContent='DEEL TIJD',1600)
  }catch{window.prompt('KOPIEER TIJD',text)}
 };
 function pause(){if(mode==='drive')change('pause')}
 function openPanel(dialog){
  pause();dialog.showModal();dialog.scrollTop=0
 }
 $('practiceBtn').onclick=()=>openPanel(sectors);
 $('options').onclick=()=>openPanel(options);
 for(const dialog of [sectors,options]){
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{
   if(e.target!==dialog)return;
   const box=dialog.getBoundingClientRect();
   if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close()
  })
 }
 const query=shortRide?'?kort&':'?';
 $('tryDrift').href=query+'practice=1';
 $('backToRace').href=shortRide?'?kort':'?lang';
 sectorStarts.forEach((start,i)=>{
  const link=document.createElement('a'),dist=document.createElement('small');
  link.href=query+'practice='+(i+1);
  link.textContent='0'+(i+1)+'　'+['Zonnepas','Havenstad','Bergroute','Lichtstad'][i];
  const length=(sectorStarts[i+1]??total)-start;
  dist.textContent=length.toLocaleString('nl-NL')+' m';link.append(dist);
  $('sectorLinks').append(link)
 });
 const slider=$('motion');
 function displayMotion(){
  slider.value=String(motionLevel*100);
  $('motionText').textContent=reduceMotion?'Stabiel':Math.round(motionLevel*100)+'%';
  slider.setAttribute('aria-valuetext',$('motionText').textContent)
 }
 // The first visit shows the drift lesson on the start screen, once.
 const lesson=$('firstLesson');
 for(const part of $('lesson').querySelectorAll('ol,a')){const copy=part.cloneNode(true);copy.removeAttribute('id');lesson.append(copy)}
 lesson.querySelector('.close').onclick=()=>{lesson.hidden=true};
 try{if(!localStorage.getItem('sora-lesson')){localStorage.setItem('sora-lesson','1');lesson.hidden=false}}catch{}
 displayMotion();
 slider.oninput=()=>{
  motionLevel=slider.valueAsNumber/100;
  reduceMotion=motionLevel===0;
  displayMotion();
  try{localStorage.setItem('sora-motion',String(motionLevel))}catch{}
 };
 // Graphics quality, saved per browser.
 const qualityButtons=[...document.querySelectorAll('#quality button')];
 function showQuality(){
  qualityButtons.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.quality===graphics.chosen)));
  $('qualityText').textContent=['Klassiek','Gloed','Alles aan'][graphics.chosen]
 }
 qualityButtons.forEach(b=>b.onclick=()=>{graphics.choose(+b.dataset.quality);showQuality();draw()});
 showQuality();
 $('fastRetry').onclick=()=>{if(mode==='crash')toggle()};
 function restart(){reset();change('ready');draw()}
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
  if(modalOpen()||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
  if(e.target.closest?.('input,textarea,select,[contenteditable]'))return;
  if(['Enter','Space'].includes(e.code)&&e.target.closest?.('button,a,summary'))return;
  if(drivingKeys.includes(e.code)||e.code==='Enter')e.preventDefault();
  // A key still held through a pause or restart only sends repeats.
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
  const retry=mode==='finish'&&outro*2.19>=.3||mode==='crash'&&crashFX.age>=.3;
  if((mode==='ready'||retry)&&['ArrowUp','KeyW'].includes(e.code))toggle();
  if(mode==='drive'&&drivingKeys.includes(e.code))keys[e.code]=true
 });
 window.addEventListener('keyup',e=>{keys[e.code]=false});
 function suspend(){clearInput();pause()}
 window.addEventListener('blur',suspend);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
 const buttons=[...document.querySelectorAll('#touch [data-key]')];
 function paint(){
  buttons.forEach(b=>b.classList.toggle('pressed',pressed(b.dataset.key)))
 }
 function bind(e,button){
  const key=button.dataset.key;
  fingers.set(e.pointerId,key==='Space'?'both':key);
  paint()
 }
 for(const button of buttons){
  button.onpointerdown=e=>{
   if(mode!=='drive'||modalOpen())return;
   e.preventDefault();
   button.setPointerCapture(e.pointerId);
   bind(e,button)
  };
  button.onpointermove=e=>{
   if(!fingers.has(e.pointerId)){
    // A finger kept down through a pause or restart takes over again.
    if(mode!=='drive'||modalOpen()||!button.hasPointerCapture(e.pointerId))return;
    fingers.set(e.pointerId,'')
   }
   const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-key]');
   if(target&&target.parentElement===button.parentElement)bind(e,target);
   else{
    // Bridge the small gaps between adjacent pedals; leaving the cluster
    // releases input until the same pointer slides back onto a button.
    const r=button.parentElement.getBoundingClientRect();
    if(e.clientX<r.left-10||e.clientX>r.right+10||e.clientY<r.top-10||e.clientY>r.bottom+10){
     fingers.set(e.pointerId,'');paint()
    }
   }
  };
  button.onlostpointercapture=button.onpointercancel=button.onpointerup=e=>{
   fingers.delete(e.pointerId);paint()
  };
 }
})();
