// Layout and touch: pause menu, held input, sound settings and first-visit lesson.
const keyDown=(code,repeat=false)=>window.dispatchEvent(new KeyboardEvent('keydown',{code,repeat}));
const keyUp=code=>window.dispatchEvent(new KeyboardEvent('keyup',{code}));

soraTest('pause restart',({check,sim})=>{
 const restart=$('restart'),seen=()=>restart.checkVisibility();
 check(!seen(),'restart shown before the run');
 toggle();keys.KeyW=true;sim(1.5);
 check(!seen(),'restart shown while driving');
 toggle();
 check(mode==='pause'&&seen(),'no restart in the pause menu');
 restart.click();
 check(mode==='ready'&&run.s===practiceStart&&!run.time&&!run.speed&&!seen(),'restart did not reset to the start');
});

soraTest('held key after pause',({check})=>{
 keyDown('KeyW');
 check(mode==='drive'&&keys.KeyW,'W did not start the run');
 const hold=n=>{for(let i=0;i<n&&mode==='drive';i++){keyDown('KeyW',true);step(.01)}};
 hold(200);
 const expected=run.speed,distance=run.s;
 keyUp('KeyW');reset();change('ready');keyDown('KeyW');
 hold(100);
 keyDown('KeyP');check(mode==='pause','P did not pause');
 keyDown('KeyP');check(mode==='drive','P did not resume');
 hold(100);
 check(keys.KeyW&&run.speed===expected&&run.s===distance,'held W diverged from uninterrupted driving');
 keyUp('KeyW');
 check(!keys.KeyW,'W release');
 keyDown('KeyW',true);toggle();keyDown('KeyW',true);
 check(mode==='pause'&&!keys.KeyW,'repeat drove while paused');
});

soraTest('held finger after pause',({check})=>{
 const gas=document.querySelector('[data-key="ArrowUp"]'),find=document.elementFromPoint;
 let captured=true;
 gas.setPointerCapture=()=>{};gas.hasPointerCapture=()=>captured;
 document.elementFromPoint=()=>gas;
 try{
  toggle();
  gas.onpointerdown({pointerId:7,preventDefault(){}});
  check(pressed('ArrowUp'),'finger on GAS');
  toggle();toggle();
  check(mode==='drive'&&!pressed('ArrowUp'),'pause kept the finger');
  gas.onpointermove({pointerId:7,clientX:1,clientY:1});
  check(pressed('ArrowUp'),'held finger not re-bound after pause');
  gas.onpointerup({pointerId:7});
  check(!pressed('ArrowUp'),'finger release');
  captured=false;
  gas.onpointermove({pointerId:8,clientX:1,clientY:1});
  check(!pressed('ArrowUp'),'a stray pointer pressed GAS');
 }finally{
  delete gas.setPointerCapture;delete gas.hasPointerCapture;document.elementFromPoint=find
 }
});

soraTest('sound settings saved',({check})=>{
 const before=localStorage.getItem('sora-sound'),wasMusic=music;
 try{
  $('musicSetting').click();
  check(music===!wasMusic,'music setting');
  const saved=JSON.parse(localStorage.getItem('sora-sound'));
  check(saved.music===music&&saved.muted===muted,'sound choice not saved');
  check($('music').getAttribute('aria-pressed')===String(music)&&$('musicSetting').getAttribute('aria-pressed')===String(music),'music buttons out of sync');
  check($('soundSetting').getAttribute('aria-pressed')===String(!muted)&&$('mute').classList.contains('off')===muted,'sound buttons out of sync');
  keyDown('KeyN');
  check(music===wasMusic&&JSON.parse(localStorage.getItem('sora-sound')).music===wasMusic,'N shortcut');
 }finally{
  if(music!==wasMusic)music=wasMusic;
  if(before===null)localStorage.removeItem('sora-sound');else localStorage.setItem('sora-sound',before)
 }
});

soraTest('first visit lesson',({check})=>{
 const lesson=$('firstLesson'),wasHidden=lesson.hidden;
 check(localStorage.getItem('sora-lesson')==='1','first visit not remembered');
 check(lesson.querySelectorAll('li').length===3&&lesson.querySelector('a').href.includes('practice=1'),'lesson content');
 lesson.hidden=false;
 try{
  check(lesson.checkVisibility()&&!lesson.matches(':modal')&&!lesson.contains(document.activeElement),'lesson blocks the start screen');
  keyDown('KeyW');
  check(mode==='drive'&&!lesson.checkVisibility(),'lesson stayed over the run');
  keyUp('KeyW');
 }finally{lesson.hidden=wasHidden}
});

soraTest('HUD text clears adjacent rows',({check})=>{
 const glyph=id=>{
  const range=document.createRange();
  range.selectNodeContents($(id).lastChild);
  return range.getBoundingClientRect()
 };
 check(glyph('brand').bottom<=glyph('route').top,'brand overlaps route');
 toggle();run.time=1;run.feedback='STEER INTO THE BEND';run.feedbackTime=1;draw();
 const dial=$('dial').getBoundingClientRect(),coach=glyph('coach');
 check(coach.right<=dial.left||coach.top>=dial.bottom||coach.bottom<=dial.top,'coach overlaps speed');
});
soraTest('single key retry and ranked share',({check})=>{
 toggle();run.time=50;change('finish');
 keyDown('KeyW');check(mode==='finish','skipped outro');
 check($('shareTime').checkVisibility()===!practice,'share eligibility');
 if(!practice){
  let sent;
  const before=Object.getOwnPropertyDescriptor(navigator,'share');
  Object.defineProperty(navigator,'share',{configurable:true,value:({text})=>{sent=text}});
  try{$('shareTime').click();check(sent.includes('00:50.00'),'shared time')}
  finally{if(before)Object.defineProperty(navigator,'share',before);else delete navigator.share}
 }
 outro=.2;keyDown('KeyW');
 check(mode==='drive'&&keys.KeyW&&run.time===0,'finish retry');keyUp('KeyW');
 crashing=true;crashFX.begin('car',40);change('crash');
 keyDown('ArrowUp');check(mode==='crash','skipped crash');
 crashFX.advance(.31);keyDown('ArrowUp');
 check(mode==='drive'&&keys.ArrowUp&&!crashing,'crash retry');keyUp('ArrowUp')
});
