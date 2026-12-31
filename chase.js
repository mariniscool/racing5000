'use strict';
// A chase: over the whole route away from the police (police.js). The road is closed
// but for them. Whoever reaches the line has escaped and is paid for it; whoever is too
// slow for too long with police around is caught, and keeps what they earned on the way.
// It has the shape of `race` (race.js), so play.js talks to either as contest(). Nothing
// is ranked or saved but money. At level 0 it does nothing.
const chase=(()=>{
 const menu=$('chaseMenu'),label=$('sectorLabel'),lamps=[0,1,2,3,4].map(()=>$('heat').appendChild(document.createElement('i')));
 let level=0,now=0,heat=1,over=false,cars=null,arrest=0,downs=0,passed=0,top=0,note='',noteTime=0,noteHue='',tapped=null,gapShown=0;
 function choose(n){
  if(n&&!practice){race.choose(0);driftRun.choose(0)}
  level=practice?0:n;heat=1;over=false;
  document.body.dataset.race=level||race.level||driftRun.level;
  for(const b of $('chaseLevels').children)b.setAttribute('aria-pressed',String(+b.dataset.level===level));
  $('chaseTrial').hidden=!level
 }
 // After an escape or an arrest comes another chase, after a restart the same one again, and so in a
 // replay.
 function restart(again){
  if(over&&!again){heat++;over=false}
  now=arrest=downs=passed=top=noteTime=0;note='';tapped=null;
  cars?.root.removeFromParent();
  if(!level)return;
  cars??=policeCars();scene.add(cars.root);graphics.compile(cars.root);
  police.reset(level,heat,run);cars.reset()
 }
 // The clock starts with the first gas, as in a time trial.
 const started=()=>now>0||pressed('KeyW')||pressed('ArrowUp');
 function keepTime(d,dt,from){
  now+=dt;d.time=now-(d.s<total?0:max(0,from+d.speed*dt-total)/max(d.speed,1));top=max(top,d.speed);
  if(d.feedback==='RAIL +0.5')d.feedback='RAIL'
 }
 function tell(text,money=0,hue='#ffe2a8'){
  if(money)purse.bonus(...money);
  note=text+(money?' +'+dollars(money[1]):'');noteHue=hue;noteTime=1.7
 }
 // Sparks and scraps where something was hit.
 function scraps(s,l,n,side=0){
  const a=heading(s);
  for(let i=0;i<n;i++){const v=(i%7-3)*2.2+side*4,along=run.speed*(.35+.09*(i%6));spark(at(s,l+(i%5-2)*.4,.5+.1*(i%4)),cos(a)*v+sin(a)*along,2+i%6,sin(a)*v-cos(a)*along)}
  for(const attr of Object.values(particleData))attr.needsUpdate=true
 }
 // A car that is hit hard: metal, the blow under it, pieces that fly, and both cars rock.
 function ram(e,d){
  const near=clamp(1.2-abs(e.s-d.s)/110),hard=near*min(1,.8*e.force);if(!near)return;
  crunch(.6*hard);ambience.slam(clamp((e.offset-d.offset)/4,-1,1),hard);scraps(e.s,e.offset,20,.6*e.side);cars.shed(e.s,e.offset,9,e.side,d.speed);
  if(e.u.pose){e.u.pose.rollRate-=2.4*e.side*e.force;e.u.pose.heaveRate+=1.5}
  if(e.why!=='nitro')return;
  thump(.95);if(d===run){pose.rollRate-=1.5*e.side*e.force;pose.yawRate-=1.1*e.side*e.force;pose.pitchRate-=.7;pose.heaveRate-=1}
 }
 // The siren of a car that is out dies with it.
 function fade(k,side){
  if(!audio||muted||k<=.05||mode!=='drive')return;
  const t=audio.currentTime,o=audio.createOscillator(),low=audio.createBiquadFilter(),gain=audio.createGain(),pan=audio.createStereoPanner();
  o.type='sawtooth';o.frequency.setValueAtTime(1180,t);o.frequency.exponentialRampToValueAtTime(150,t+1.25);low.type='lowpass';low.frequency.setValueAtTime(2600,t);low.frequency.exponentialRampToValueAtTime(380,t+1.25);
  gain.gain.setValueAtTime(.075*k,t);gain.gain.setTargetAtTime(0,t+.75,.16);pan.pan.value=clamp(side,-.7,.7);
  o.connect(low).connect(gain).connect(pan).connect(fxBus);o.start(t);o.stop(t+1.5)
 }
 // One step of the police, after the player's own from `from`. 'busted' ends the ride.
 function tick(d,dt,from=d.s){
  tapped=police.step(dt,d,from);cars.tick(dt);noteTime=max(0,noteTime-dt);
  for(const e of police.take()){
   if(e.type==='takedown'){
    const near=clamp(1.2-abs(e.s-d.s)/120);crunch(near);fade(near,(e.offset-d.offset)/5);if(abs(e.s-d.s)<90){ambience.slam(clamp(e.side,-1,1),near);thump(near);scraps(e.s,e.offset,26,e.side);cars.shed(e.s,e.offset,16,e.side,d.speed)}
    if(e.why!=='crash'&&abs(e.s-d.s)<130){downs++;tell('TAKEDOWN',['TAKEDOWNS',pay.takedown])}
   }
   if(e.type==='ram')ram(e,d);
   // Along the rail in a shower of sparks.
   if((e.type==='scrape'||e.type==='grind')&&abs(e.s-d.s)<90){ambience.scrape(.7*e.side,e.type==='scrape'?1:.55);scraps(e.s,e.offset+.9*e.side,e.type==='scrape'?14:5,-.5*e.side)}
   if(e.type==='block'){passed++;tell('ROADBLOCK',['ROADBLOCKS',pay.roadblock])}
   if(e.type==='jump'){passed++;tell('OVER THE ROADBLOCK',['ROADBLOCKS',pay.jump])}
   if(e.type==='lost')tell('LOST THEM',['LOST THEM',pay.lost],'#94ffe6');
   if(e.type==='fence'){crunch(.3);scraps(e.s,e.offset,12)}
   if(e.type==='spikes'){crunch(.4);scraps(e.s,e.offset,14);tell('TYRES HIT',0,'#ff9d8a')}
   if(e.type==='busted'){noteTime=0;kick=0}
  }
  if(police.flat>0&&floor(now*30)%2)scraps(d.s-1.4,d.offset+(floor(now*60)%2?.75:-.75),2);
  if(tapped&&d===run){run.bumps++;crunch(min(.45,tapped.hit/18));cars.shed(tapped.s,tapped.offset,min(4,floor(tapped.hit/3)),-tapped.side,d.speed)}
  if(police.held&&mode==='drive'&&(arrest+=dt)>1.9&&(d.speed<1||arrest>6)){over=true;return 'busted'}
  return null
 }
 // Behind the line the police give up, and round a caught car they stay.
 function rollOut(dt,s,speed){
  const d={...run,s,speed};
  for(let t=dt;t>1e-6;t-=.01){now+=.01;tick(d,.01,s)}
 }
 function state(m){
  $('chaseBtn').hidden=$('raceBtn').hidden;
  if(!level)return;
  label.hidden=m!=='drive';label.textContent='Chase · '+police.levels[level].name;
  if(m==='ready')$('start').textContent='START CHASE　❯❯';
  if(m==='finish'||m==='crash')$('start').textContent='NEXT CHASE　❯❯'
 }
 function finish(){over=true;return {won:true,rewards:[['ESCAPED',pay.chase[level]]]}}
 function summary(){
  const caught=police.held,tile=(what,value)=>'<span><i>'+what+'</i>'+value+'</span>';
  return (caught?'BUSTED':'ESCAPED')+'<small>'+(caught?((run.s/1000).toFixed(1)+' of '+(total/1000).toFixed(1)+' km · '):'<b>'+clock(run.time)+'</b>')+'Chase · '+police.levels[level].name+'</small><div class="sectors">'+
   tile('TAKEDOWNS',downs)+tile('ROADBLOCKS',passed)+tile('TOP SPEED',Math.round(top*3.6)+' KM/H')+tile('HEAT',police.heatAt(run.s))+'</div>'
 }
 // Heat, how near the police is, the bar that fills on the way to an arrest, the mirror.
 function draw(){
  const driving=level>0&&mode==='drive',seen=driving&&now>0;
  hud('chaseHud','hidden',!driving);hud('mirror','hidden',!driving);$('mirror').classList.toggle('none',!graphics.level);hud('held','hidden',!driving||!police.held);hud('chaseNote','opacity',driving&&noteTime>0?min(1,noteTime/.35):0);
  if(!level)return;
  cars.draw();
  if(!driving)return;
  const heat=police.heatAt(run.s),caught=police.caught,near=police.units.filter(u=>u.state==='hunt').map(u=>run.s-u.d.s),gap=near.length?min(...near.map(abs)):0;
  lamps.forEach((e,i)=>{const on=i<heat;if(e.className!==(on?'on':''))e.className=on?'on':''});
  if(abs(gap-gapShown)>.9||!gap)gapShown=gap;
  $('heat').ariaLabel='Heat '+heat+' of 5';hud('copGap','text',seen&&near.length?Math.round(gapShown)+' m':'—');hud('downs','text',String(downs));
  hud('bust','opacity',caught>.02?1:0);hud('bustFill','width',Math.round(caught*200)/2+'%');
  hud('mirror','borderColor',caught>.02?'rgb(255,'+Math.round(mix(230,40,min(1,caught*1.4)))+','+Math.round(mix(240,70,min(1,caught*1.4)))+')':'');
  if(noteTime>0){hud('chaseNote','text',note);hud('chaseNote','color',noteHue)}
 }
 // Sirens of the two nearest cars, the helicopter, and metal on metal, all made here.
 let voices=null;
 function voice(){
  const a=audio,master=a.createGain();master.connect(fxBus);
  const horns=[0,1].map(()=>{
   const o=a.createOscillator(),band=a.createBiquadFilter(),low=a.createBiquadFilter(),gain=a.createGain(),pan=a.createStereoPanner();
   o.type='sawtooth';band.type='peaking';band.frequency.value=1250;band.gain.value=9;band.Q.value=1.1;low.type='lowpass';low.frequency.value=1500;gain.gain.value=0;
   o.connect(band).connect(low).connect(gain).connect(pan).connect(master);o.start();return {o,low,gain,pan}
  });
  // Blades: low noise in beats, and a whine above it.
  const wind=a.createBufferSource(),low=a.createBiquadFilter(),beat=a.createGain(),lfo=a.createOscillator(),depth=a.createGain(),gain=a.createGain(),pan=a.createStereoPanner();
  wind.buffer=fxNoise;wind.loop=true;low.type='lowpass';low.frequency.value=330;beat.gain.value=.5;lfo.type='sawtooth';lfo.frequency.value=13;depth.gain.value=-.5;gain.gain.value=0;
  lfo.connect(depth).connect(beat.gain);wind.connect(low).connect(beat).connect(gain).connect(pan).connect(master);wind.start();lfo.start();
  voices={horns,blades:{gain,pan,low}}
 }
 function sound(t,active){
  if(!level&&!voices)return;
  if(!voices)voice();
  const on=active&&level>0,near=on?police.units.filter(u=>u.state==='hunt').sort((a,b)=>abs(a.d.s-run.s)-abs(b.d.s-run.s)):[];
  voices.horns.forEach((h,i)=>{
   const u=near[i],d=u?.d,far=d?Math.hypot(d.s-run.s,2*(d.offset-run.offset)):999,close=clamp(1-far/260);
   h.gain.gain.setTargetAtTime(.075*close*close*(i?.6:1),t,.12);if(!u)return;
   // It wails from afar and yelps when it is close, each car a little higher or lower.
   const x=police.clock+u.i*.7,yelp=far<28,rise=yelp?abs(((x*2.9)%1)*2-1):.5-.5*cos(x*1.75),pitch=(620+u.i*24+640*rise)*(1-clamp((d.speed-run.speed)*Math.sign(d.s-run.s)/340,-.2,.2));
   h.o.frequency.setTargetAtTime(pitch,t,yelp?.018:.05);h.low.frequency.setTargetAtTime(700+2600*close*close,t,.1);
   h.pan.pan.setTargetAtTime(clamp((d.offset-run.offset)/7,-.75,.75),t,.12)
  });
  const h=police.heli,b=voices.blades,close=on&&h?.on?clamp(1-Math.hypot(h.s-run.s,h.h)/210):0;
  b.gain.gain.setTargetAtTime(1.1*close*close,t,.2);b.low.frequency.setTargetAtTime(180+420*close,t,.2);b.pan.pan.setTargetAtTime(on&&h?clamp((h.l-run.offset)/22,-.7,.7):0,t,.2)
 }
 function crunch(k){
  if(!audio||muted||k<=.05||mode!=='drive')return;
  const t=audio.currentTime;
  for(const [from,to,len,amp,delay] of [[5200,240,.5,.5,0],[2600,500,.22,.4,.07],[900,90,.7,.5,.02]]){
   const n=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();
   n.buffer=fxNoise;f.type='bandpass';f.Q.value=.7;f.frequency.setValueAtTime(from,t+delay);f.frequency.exponentialRampToValueAtTime(to,t+delay+len);
   g.gain.setValueAtTime(0,t+delay);g.gain.linearRampToValueAtTime(amp*k,t+delay+.006);g.gain.exponentialRampToValueAtTime(.0001,t+delay+len);
   n.connect(f).connect(g).connect(fxBus);n.start(t+delay,Math.random());n.stop(t+delay+len+.02)
  }
 }
 police.levels.forEach((l,n)=>{
  if(!n)return;
  const b=document.createElement('button'),text=document.createElement('small'),prize=document.createElement('em');
  b.dataset.level=n;b.textContent=l.name;text.textContent=l.about;prize.textContent=dollars(pay.chase[n]);b.append(prize,text);
  b.onclick=()=>go(n);$('chaseLevels').append(b)
 });
 $('chaseTrial').onclick=()=>go(0);
 function go(n){menu.close();choose(n);reset();change('ready');window.draw();$('start').focus()}
 return {choose,restart,started,tick,keepTime,rollOut,state,finish,summary,draw,sound,near:d=>police.near(d),bumped:()=>tapped,
  get level(){return level},get held(){return level>0&&police.held},get clock(){return now},get lights(){return level?cars.lights:[]},get root(){return cars?.root},get downs(){return downs},set heat(n){heat=n;over=false}}
})();
