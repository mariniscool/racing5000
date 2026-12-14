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
