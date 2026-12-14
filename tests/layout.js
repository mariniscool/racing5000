// Layout and touch: pause menu, held input, sound settings and first-visit lesson.
const keyDown=(code,repeat=false)=>window.dispatchEvent(new KeyboardEvent('keydown',{code,repeat}));
const keyUp=code=>window.dispatchEvent(new KeyboardEvent('keyup',{code}));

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
