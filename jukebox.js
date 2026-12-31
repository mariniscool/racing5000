'use strict';
// The music. A tune of tunes.js is two recordings that run together: what always plays, and what joins in
// while the car boosts or drifts long. In a tunnel it sounds from outside, in slow motion too, in the pause
// from another room.
// A race lets it start with the countdown, so that it falls in on GO.
const jukebox=(()=>{
 const loaded={};let out,wall,on=null,cue=false,swell=0;
 // What belongs here: every road has a tune of its own name, and the duels, the menu and the story have theirs.
 const wanted=()=>{
  if(!music||muted||document.hidden||podium.open)return '';
  if(mode==='ready'||mode==='finish'||scenes.playing||showroom.open||career.open)return world.episode||scenes.playing?'calm':'menu';
  return race.duel?'duel':tunes[world.id]?world.id:'sunset'
 };
 function load(name){
  return loaded[name]||=Promise.all([tunes[name].base,tunes[name].more].filter(Boolean).map(mp3=>{
   const text=atob(mp3),bytes=new Uint8Array(text.length);for(let i=0;i<bytes.length;i++)bytes[i]=text.charCodeAt(i);
   return audio.decodeAudioData(bytes.buffer)
  }))
 }
 function plug(){
  if(out)return;
  out=audio.createGain();out.gain.value=0;wall=audio.createBiquadFilter();wall.type='lowpass';wall.frequency.value=19000;wall.Q.value=.3;wall.connect(out).connect(audio.destination)
 }
 function stop(tune,seconds){
  const t=audio.currentTime;tune.gain.gain.cancelScheduledValues(t);tune.gain.gain.setTargetAtTime(0,t,seconds/3);for(const s of tune.sources||[])s.stop(t+seconds*2);tune.over=true
 }
 function start(name){
  const {lead,start,end}=tunes[name],asked=audio.currentTime,early=cue;if(on)stop(on,early?.12:.9);
  const tune=on={name,gain:audio.createGain(),more:audio.createGain()};tune.gain.connect(wall);tune.more.gain.value=0;tune.more.connect(tune.gain);
  load(name).then(parts=>{
   if(tune.over)return;
   // With the countdown it starts at its run-up, else past it, and it never starts behind the clock.
   const t=audio.currentTime+.03,from=early?t-asked:lead;
   tune.gain.gain.setValueAtTime(0,t);tune.gain.gain.linearRampToValueAtTime(1,t+(early?.02:.4));
   tune.sources=parts.map((buffer,i)=>{
    const s=audio.createBufferSource();s.buffer=buffer;s.loop=true;s.loopStart=start;s.loopEnd=end;s.connect(i?tune.more:tune.gain);s.start(t,from);return s
   })
  },()=>{delete loaded[name]})
 }
 // Something short over the music, which steps back for it: a duel that is won, a piece of the map.
 function sting(name){
  if(!audio||muted||!music)return false;
  plug();load(name).then(([buffer])=>{
   const s=audio.createBufferSource(),g=audio.createGain();s.buffer=buffer;g.gain.value=.5;s.connect(g).connect(audio.destination);s.start();held=audio.currentTime+buffer.duration*.55
  },()=>{});return true
 }
 let held=0;
 function frame(t){
  const name=wanted();
  if(!out&&!name)return;
  plug();
  if(name&&(on?.name!==name||cue))start(name);cue=false;
  if(!name&&on){stop(on,.25);on=null}
  const driving=mode==='drive',s=run.s,calm=on&&!tunes[on.name].more,deep=max(driving&&tunnel(s)?gloom(s):0,1-replay.pace),away=mode==='pause'||mode==='crash'||replay.still;
  out.gain.setTargetAtTime(name?(calm?.6:away?.25:.44)*(t<held?.25:1):0,t,t<held?.05:.25);
  wall.frequency.setTargetAtTime(away?520:19000*(.05)**deep,t,.16);
  // Nitro brings all of it at once, a drift by the time it is held long; then it ebbs away.
  const now=driving?max(nitroPull,clamp((run.hold-.55)/.8)):0;
  on?.more.gain.setTargetAtTime(now,t,now>swell?.09:.7);swell=now
 }
 // Two short tones: somebody comes on the radio.
 function blip(){if(audio&&!muted)[[83,0],[90,.07]].forEach(([k,d])=>note(k,.09,.03,audio.currentTime+d,fxBus))}
 return {frame,sting,blip,cue(){cue=true},get name(){return on?.name||''},get swell(){return swell}}
})();
