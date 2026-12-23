'use strict';
(()=>{
 const options=$('settings'),sectors=$('practiceMenu'),races=$('raceMenu'),cars=$('carMenu');
 const modalOpen=()=>boardOpen()||options.open||sectors.open||races.open||cars.open;
 const drivingKeys=['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyA','KeyD','KeyS','KeyW','Space'];
 const startButton=$('start'),pauseButton=$('pause');
 const share=$('shareTime');
 share.hidden=practice;
 share.onclick=async()=>{
  if(practice||mode!=='finish')return;
  const text='SORA · '+world.label.toUpperCase()+' · '+model.name+' · '+clock(run.time);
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
 // The cars, each with how it compares to the best of all five.
 const traits=[['SPEED',h=>h.top],['GRIP',h=>h.steer/h.push],['SLIDE',h=>h.slide],['NITRO',h=>h.nitro]]
  .map(([name,of])=>[name,h=>of(h)/max(...Object.values(handling).map(of))]);
 for(const c of garage){
  const b=document.createElement('button'),about=document.createElement('small'),bars=document.createElement('span');
  b.dataset.car=c.id;b.append(c.name,about,bars);about.textContent=c.about;bars.className='bars';bars.ariaHidden='true';
  for(const [name,of] of traits){
   const row=document.createElement('span'),bar=document.createElement('i');
   row.textContent=name;bar.style.width=Math.round(44*of(handling[c.id])**2)+'px';row.append(bar);bars.append(row)
  }
  b.onclick=()=>{cars.close();takeCar(c.id);reset();change('ready');showCar();draw();startButton.focus()};
  $('carList').append(b)
 }
 function showCar(){for(const b of $('carList').children)b.setAttribute('aria-pressed',String(b.dataset.car===model.id))}
 showCar();
 $('carBtn').onclick=()=>openPanel(cars);
 for(const dialog of [sectors,races,options,cars]){
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{
   if(e.target!==dialog)return;
   const box=dialog.getBoundingClientRect();
   if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close()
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
  const retry=mode==='finish'&&soraBoard.shownFor()>2500||mode==='crash'&&crashFX.age>=.3;
  if((mode==='ready'||retry)&&['ArrowUp','KeyW'].includes(e.code))toggle();
  if(mode==='drive'&&drivingKeys.includes(e.code))keys[e.code]=true
 });
 window.addEventListener('keyup',e=>{keys[e.code]=held[e.code]=false});
 function suspend(){held={};clearInput();pause()}
 window.addEventListener('blur',suspend);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
})();
