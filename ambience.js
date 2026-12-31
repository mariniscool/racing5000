'use strict';
// What there is to hear beside the car: what the world lists in `sounds` (worlds.js),
// the sea along its shore, gulls, and its weather. All are recordings (sounds.js). It is
// there while you drive and at the finish, softer in tunnels.
const ambience=(()=>{
 const steady=world.sounds.filter(o=>!o.lead),calls=world.sounds.filter(o=>o.lead);
 // One loop per recording, however many places have it. All start with the first ride,
 // as decoding one on the way would cost a frame.
 const voices={};let bus=null,muffle=null,shots=null,away=false,last=0,nextGull=0,gull=null,clap=null,shout=null,wreck=null,hiss=null;
 function begin(a){
  bus=a.createGain();bus.gain.value=0;muffle=a.createBiquadFilter();muffle.type='lowpass';muffle.frequency.value=18000;muffle.connect(bus).connect(ears(a));shots=a.createGain();shots.connect(muffle);
  const names=new Set([...steady.map(o=>o.play),...world.secrets.map(o=>o.sound?.[0]).filter(Boolean)]);
  if(world.rain.length)names.add('rain');if(world.sand.length||world.snow.length)names.add('gale');
  if([...Array(floor(total/50)+1).keys()].some(i=>world.surf(50*i)>0))names.add('waves');
  for(const name of names){
   const gain=a.createGain(),pan=a.createStereoPanner(),voice=voices[name]={gain,pan,source:null};
   gain.gain.value=0;gain.connect(pan).connect(muffle);
   recording(a,recordings[name],b=>{const s=voice.source=a.createBufferSource();s.buffer=b;s.loop=true;s.connect(gain);s.start(0,b.duration*Math.random())})
  }
  recording(a,recordings.gull,b=>{gull=b});recording(a,recordings.cheer,b=>{shout=b});
  recording(a,recordings.crash,b=>{wreck=b});
  // Tyres hiss on a wet road.
  if(world.rain.length){const noise=a.createBufferSource(),high=a.createBiquadFilter();noise.buffer=fxNoise;noise.loop=true;high.type='highpass';high.frequency.value=2600;hiss=a.createGain();hiss.gain.value=0;noise.connect(high).connect(hiss).connect(fxBus);noise.start()}
  if(world.thunder.length)recording(a,recordings.thunder,b=>{clap=b});
  for(const o of calls)recording(a,recordings[o.play],b=>{o.buffer=b})
 }
 // How loud everything is for a car at d: [strength, side] by recording.
 // What comes from more than one place adds up, and comes from where most of it does.
 function heardAt(d){
  const heard={},add=(name,much,side=0)=>{if(much<=0)return;const h=heard[name]??=[0,0];h[0]+=much*much;h[1]+=side*much*much};
  const here=at(d.s,d.offset),a=heading(d.s),s=d.s;
  // In a secret place nothing of the world outside.
  const quiet=detour&&s>=detour.deep&&s<detour.light;
  if(quiet&&detour.sound)add(detour.sound[0],detour.sound[1]);
  for(const o of quiet?[]:steady){
   if(!o.at){add(o.play,(o.level??1)*showerFX.amid([[o.from,o.to]],s));continue}
   const p=at(...o.at),x=p.x-here.x,z=p.z-here.z,far=Math.hypot(x,z),near=clamp(1-far/o.reach);
   add(o.play,(o.level??1)*near*near,far<1?0:(x*cos(a)+z*sin(a))/far*clamp(far/12))
  }
  if(!quiet)add('waves',.75*shore(s),.5);
  add('rain',.7*min(1,showerFX.amid(world.rain,s)));
  add('gale',min(1,showerFX.amid(world.sand,s)**2));add('gale',.45*showerFX.amid(world.snow,s));
  for(const h of Object.values(heard)){h[1]/=h[0];h[0]=sqrt(h[0])}
  return heard
 }
 // One sound at a time, from its own side.
 function once(buffer,{level=1,side=0,rate=1,from=0,length=0,wait=0,low=0}){
  if(!audio||muted||!buffer)return;
  const t=audio.currentTime+wait,src=audio.createBufferSource(),gain=audio.createGain(),pan=audio.createStereoPanner();
  src.buffer=buffer;src.playbackRate.value=rate;gain.gain.value=level;pan.pan.value=side;
  if(low){const f=audio.createBiquadFilter();f.type='lowpass';f.frequency.value=low;src.connect(f).connect(gain)}else src.connect(gain);
  gain.connect(pan).connect(shots);
  if(length){gain.gain.setValueAtTime(level,t+length-.08);gain.gain.linearRampToValueAtTime(0,t+length);src.start(t,from,length*rate+.1)}else src.start(t,from)
 }
 // Gulls call where gulls fly (so never at LOW, which shows none), rarer by night.
 function gulls(t){
  if(t<nextGull)return;
  const near=parts.some(p=>abs(p.userData.s+32-run.s)<96&&p.userData.detail?.some(o=>o.geometry===detailGeo.gull&&o.count));
  nextGull=t+(near?2.5+6*Math.random()*(1+night.value):1);
  if(near)once(gull,{level:.25+.6*Math.random()**2,side:.3+.6*Math.random(),rate:.88+.24*Math.random()})
 }
 // Called every frame. A call sounds as the car comes within `lead` metres of its place.
 function frame(d,t){
  if(!bus)return;
  // At the finish it goes on, but not in the garage, at the prize-giving or in another window.
  const on=!muted&&(mode==='drive'||mode==='finish'&&!away&&!showroom.open&&!podium.open),inside=mode==='drive'||mode==='finish'?gloom(d.s)*(detour?.sound&&d.s>=detour.deep&&d.s<detour.light?.3:1):0;
  bus.gain.setTargetAtTime(on?.4*(1-.8*inside):0,t,on?.35:.05);muffle.frequency.setTargetAtTime(inside>.3?700:inside?5000:18000,t,.2);
  const heard=heardAt(d);
  for(const name in voices){
   const v=voices[name],[much,side]=heard[name]||[0,0];
   v.gain.gain.setTargetAtTime(much,t,.25);if(much)v.pan.pan.setTargetAtTime(clamp(side,-.9,.9),t,.2)
  }
  hiss?.gain.setTargetAtTime(d.air?0:.1*clamp(d.speed/70)*min(1,showerFX.amid(world.rain,d.s))*(1-inside),t,.1);
  // The storm blows harder than the wind over the snow.
  voices.gale?.source?.playbackRate.setTargetAtTime(.8+.25*min(1,showerFX.amid(world.sand,d.s))+.06*sin(.7*t)+.04*sin(1.9*t),t,.3);
  if(mode==='drive'&&!muted&&!(detour&&d.s>=detour.deep&&d.s<detour.light)){
   gulls(t);
   for(const o of calls){const from=o.at[0]-o.lead;if(last<from&&d.s>=from&&d.s<from+40)once(o.buffer,{level:2*(o.level??1),side:clamp(o.at[1]/60,-.8,.8)})}
  }
  last=d.s
 }
 // A new ride: what still sounds of the last one, such as the cheering, fades out.
 function reset(){if(audio&&shots){shots.gain.setTargetAtTime(0,audio.currentTime,.05);shots=audio.createGain();shots.connect(muffle)}}
 // Thunder rolls in later and duller the further away it struck.
 function thunder(far){once(clap,{level:2.7-far/800,rate:.8+.3*Math.random(),wait:min(2.4,(far-300)/340),low:4200-2.4*far,side:.8*Math.random()-.4})}
 // The crowd at the finish, where the world has one.
 function cheer(won,level=won?1.7:1.1){if(calls.length+steady.length)once(shout,{level,rate:.97+.06*Math.random()})}
 // Metal: a whole crash on the bus of crash.js (false while there is no recording), the short
 // scrape of a rail or another car, from its side, or the slam of two cars (hard: 0 to 1).
 function smash(bus){
  if(!wreck)return false;
  const src=audio.createBufferSource(),gain=audio.createGain();src.buffer=wreck;gain.gain.value=.75;src.connect(gain).connect(bus);src.start();return true
 }
 function scrape(side,level=.9){once(wreck,{level,side:.6*side,rate:1.25+.3*Math.random(),from:.15+.5*Math.random(),length:.3})}
 function slam(side,hard){once(wreck,{level:.7+.8*hard,side:.5*side,rate:1.12-.25*hard+.12*Math.random(),length:.45+.5*hard})}
 // Who passes within a hair's breadth of an oncoming car hears about it, falling as it goes by.
 function honk(side){
  if(!audio||muted||mode!=='drive')return;
  const t=audio.currentTime+.05,low=audio.createBiquadFilter(),gain=audio.createGain(),pan=audio.createStereoPanner();
  low.type='lowpass';low.frequency.value=1900;pan.pan.value=side;gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.07,t+.03);gain.gain.setValueAtTime(.07,t+.35);gain.gain.exponentialRampToValueAtTime(.0001,t+.8);
  low.connect(gain).connect(pan).connect(fxBus);
  for(const hz of [392,494]){const o=audio.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(hz*1.06,t);o.frequency.exponentialRampToValueAtTime(hz*.88,t+.3);o.connect(low);o.start(t);o.stop(t+.82)}
 }
 return {begin,reset,frame,set away(b){away=b;volume()},thunder,cheer,once,smash,scrape,slam,honk,levels:heardAt,get voices(){return voices},gulls(t,b){const own=gull;gull=b;nextGull=0;gulls(t);gull=own;nextGull=0}}
})();
