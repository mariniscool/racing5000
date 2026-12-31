// Layout: pause menu, held input, sound settings and the drift lesson before the first ride.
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
 // A real keyboard stops repeating W once P is pressed.
 for(let i=0;i<100&&mode==='drive';i++)step(.01);
 check(keys.KeyW&&run.speed===expected&&run.s===distance,'held W diverged from uninterrupted driving');
 keyUp('KeyW');
 check(!keys.KeyW,'W release');
 keyDown('KeyW',true);toggle();keyDown('KeyW',true);
 check(mode==='pause'&&!keys.KeyW,'repeat drove while paused');
 keyUp('KeyW');
});

soraTest('held key after a restart',({check})=>{
 keyDown('KeyW');keyDown('Space');step(.01);
 // Another key ends the repeats of one that stays down.
 keyDown('KeyR');check(mode==='ready'&&!keys.KeyW,'R did not restart');
 keyDown('Enter');for(let i=0;i<100;i++)step(.01);
 check(mode==='drive'&&run.speed>5,'held W stood still after a restart');
 check(!keys.Space,'a held Space drifted without a fresh press');
 keyUp('KeyW');keyUp('Space');check(!keys.KeyW,'W release')
});

soraTest('a held Enter presses one button',({check})=>{
 const press=repeat=>!$('start').dispatchEvent(new KeyboardEvent('keydown',{code:'Enter',key:'Enter',bubbles:true,cancelable:true,repeat}));
 check(!press(false)&&press(true),'the repeat presses the button that has the focus next');
 $('raceMenu').showModal();
 check(!$('raceMenu').querySelector('.close').dispatchEvent(new KeyboardEvent('keydown',{code:'NumpadEnter',key:'Enter',bubbles:true,cancelable:true,repeat:true})),'the same in a window');
 $('raceMenu').close()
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

soraTest('drift lesson before the first ride',({check})=>{
 const lesson=$('driftFirst');
 try{
  // The first ride of this visit began with it (integration.test.py).
  check(localStorage.getItem('sora-drift-lesson')==='1','lesson not remembered');
  check(driftPicture.startsWith('data:image/webp;base64,')&&getComputedStyle(lesson).backgroundImage.includes('image/webp'),'no photo');
  keyDown('KeyW');check(mode==='drive'&&!lesson.open,'lesson shown twice');keyUp('KeyW')
 }finally{reset();change('ready')}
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
// Its result isn't driven: the board forgets it, so the ride before stays the best.
soraTest('single key retry and ranked share',({check})=>keepStorage([boardKey(),boardKey()+'-daily',boardKey()+'-sectors'],()=>{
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
 // A last tap on the gas leaves the result alone, also without the roll-out.
 const start=performance.now(),later=ms=>{performance.now=()=>start+ms;keyDown('KeyW');keyUp('KeyW');delete performance.now};
 outro=1;later(2000);check(mode==='finish','a tap on the gas wiped the result');
 later(3000);check(mode==='drive'&&run.time===0,'finish retry');
 crashing=true;crashFX.begin('car',40);change('crash');
 keyDown('ArrowUp');check(mode==='crash','skipped crash');
 crashFX.advance(.31);keyDown('ArrowUp');
 check(mode==='drive'&&keys.ArrowUp&&!crashing,'crash retry');keyUp('ArrowUp')
}));
soraTest('speedometer',({check})=>{
 const at=(kmh,boost=0)=>{run.speed=kmh/3.6;run.boost=boost;draw();return parseFloat($('revs').getAttribute('stroke-dasharray'))};
 const figures=()=>[...$('dial').querySelectorAll('.figure')].map(f=>f.getAttribute('d')),dial=$('dial').classList;
 toggle();
 at(8);const [,,eight]=figures();check(eight&&!figures()[0]&&!figures()[1],'8 km/h needs one figure');
 at(188);check(figures()[2]===eight&&figures()[1]===eight&&figures()[0]&&$('speed').textContent==='188 km/h','188 km/h');
 // The stripes follow the revs: they fall back as the next gear comes in, and
 // only a boost sends them past the edge of the screen.
 check(at(50)>at(51)&&at(120)<at(125)&&at(260)<620,'stripes do not follow the gears');
 check(!dial.contains('boost')&&at(200,1)>650&&dial.contains('boost'),'no boost on the speedometer');
 change('pause');draw();check(!dial.contains('boost'),'boost runs on in the pause menu');
 check(getComputedStyle($('dial')).getPropertyValue('--stripe0').startsWith('rgb'),'stripes have no colour')
});
soraTest('ways to play',({check})=>{
 check(document.fonts.check('italic 900 20px Pass')&&document.fonts.check('500 20px Pass'),'the letters of the game are not there');
 if(practice||world.round)return;
 const on=()=>[...document.querySelectorAll('#modes [aria-current]')].map(b=>b.id).join(),back=()=>{$('trialBtn').click();return !race.level&&!chase.level&&!driftRun.level&&mode==='ready'&&on()==='trialBtn'};
 try{
  check(on()==='trialBtn','starts at '+on());
  for(const [start,id] of [[()=>$('raceLevels').children[1].click(),'raceBtn'],[()=>$('chaseLevels').children[2].click(),'chaseBtn'],[()=>$('driftGo').click(),'driftBtn']]){start();check(on()===id&&back(),id+' and back: '+on())}
  $('raceLevels').children[1].click();check($('raceBtn').textContent.endsWith(rivals.levels[2].name),'no level beside RACE: '+$('raceBtn').textContent)
 }finally{back()}
});
soraTest('choice of a map',({check})=>{
 const button=$('switch'),panel=$('maps');
 if(practice||world.round){check(!button.hasAttribute('aria-haspopup')&&!button.textContent.includes('map'),'offers a map: '+button.textContent);return}
 try{
  check(button.textContent.includes('Change map')&&worlds[new URL(button.href).searchParams.get('world')]!==world,'the button: '+button.textContent+' '+button.href);
  $('chaseLevels').children[1].click();button.click();
  const cards=[...panel.querySelectorAll('.map')],mine=cards.filter(c=>c.hasAttribute('aria-current'));
  check(panel.open&&cards.length===maps.list.length&&mine.length===(world.hidden?0:1)&&mine.every(c=>c.querySelector('h3').textContent===world.name),'the cards');
  check(cards.every((c,i)=>{const w=maps.list[i],q=new URL(c.href).searchParams;return locked(w)?q.has('career')&&c.classList.contains('locked'):worlds[q.get('world')]===w&&q.get('chase')==='2'}),'the chase does not come along');
  check(cards.includes(document.activeElement)&&!mine.includes(document.activeElement),'another map is not the first to press');
  for(const w of maps.list)check(mapPictures[w.id]?.length===1+w.sectors.length&&mapPictures[w.id].every(p=>p.startsWith('data:image/webp;base64,')),'pictures of '+w.name);
  keyDown('KeyW');check(mode==='ready','drives off behind the choice');keyUp('KeyW');
  mine[0]?.click();check(!panel.open||!mine.length,'the map you are on does not go back');panel.close();
  // A road that is still locked shows the way to it.
  if(maps.list.some(locked)){button.click();panel.querySelector('.locked').click();check(!panel.open&&$('career').open&&mode==='ready','a locked map does not lead to the career');$('careerClose').click()}
 }finally{panel.close();$('trialBtn').click()}
});
soraTest('pictures',({check})=>{
 for(const [name,src] of Object.entries(art))check(/^data:image\/(webp;base64|svg\+xml),/.test(src),name+' is no picture');
 for(const {id} of shop.parts)check(art[id],'part without a picture: '+id);
 for(const id of ['raceMenu','chaseMenu','driftMenu'])check($(id).querySelector('.art img')?.naturalWidth>0,'no picture in '+id)
});
soraTest('click beside a window',({check})=>{
 for(const [open,id] of [['options','settings'],['podium','raceBoard']]){
  const w=$(id),at=(x,y)=>w.dispatchEvent(new MouseEvent('click',{clientX:x,clientY:y,bubbles:true}));
  try{
   $(open).click();const r=w.getBoundingClientRect();
   at(r.left+20,r.bottom-9);check(w.open,id+' closes by a click on it');at(r.right-20,r.bottom-9);check(!w.open,id+' stays open')
  }finally{w.close()}
 }
});
