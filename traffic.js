'use strict';
// A single encounter at a time. Spawn locations are spaced away from crossings.
// Below this speed (m/s, 90 km/h) a car has heeded a crossing warning.
const HEED=25;
const traffic=(()=>{
 const other=makeOncoming(),walker=makeWalker(),lane=-3.52;
 scene.add(other,walker);
 // Marker stays above the walker, visible against bright shop windows.
 const icon=texture(96,96,c=>{
  c.lineJoin='round';c.lineWidth=7;c.strokeStyle='#35132e';c.fillStyle='#ffdc78';
  c.beginPath();c.moveTo(12,21);c.lineTo(48,40);c.lineTo(84,21);
  c.lineTo(84,52);c.lineTo(48,79);c.lineTo(12,52);c.closePath();c.fill();c.stroke()
 });
 const marker=new T.Sprite(new T.SpriteMaterial({map:icon,transparent:true,depthWrite:false}));
 walker.add(marker);
 const warning=$('hazard');
 let passes,walks,carAt=null,road=null,side=1,across=0;
 let warned=false,passed=false,calm=false,last=0;
 function reset(start=0){
  // Ranked events use road positions, never the player's speed. The
  // pedestrian's direction (+1 is to the right) and timing vary by district.
  const random=typeof practice!=='undefined'&&practice;
  const choose=(a,b)=>random&&Math.random()<.5?b:a,end=random?practiceEnd:total;
  // Ranked uses the first pass and every crossing. Practice picks at random among the
  // options met before the sector ends (an oncoming car is met within
  // 180 m of its pass), so no warning leads to an event never reached.
  const pick=(options,ok,all=false)=>{
   if(!random)return (all?options:options.slice(0,1)).filter(ok);
   const c=options.filter(ok);return c.length?[c[floor(Math.random()*c.length)]]:[]
  };
  passes=(shortRide?[[400,1200]]:[[338],[3450],[4910],[8420]])
    .flatMap(o=>pick(o.map(n=>n+(random?Math.random()*70-35:0)),n=>n>=start&&n+180<=end));
  walks=(shortRide?[[0,1,-1,168]]:[[0,1,-1,168],[2,3,1,310]])
    .flatMap(([i,j,side,lead])=>pick([crossings[i],crossings[j]],s=>s-start>=145&&s<end,true)
    .map(s=>({s,side:choose(side,-side),lead:random?155+Math.random()*160:lead})));
  warned=false;
  carAt=road=null;walker.rotation.set(0,0,0);marker.visible=true;other.visible=walker.visible=false;warning.hidden=true;
 }
 // Project both vehicle footprints on the road and car axes.
 function overlap(d,x,z,w,l){
  const c=cos(d.slip),q=sin(d.slip),a=abs(q);
  return abs(x)<w+c+2.15*a && abs(z)<l+a+2.15*c &&
   abs(x*c-z*q)<1+w*c+l*a && abs(x*q+z*c)<2.15+w*a+l*c;
 }
 // One left-panned sweep per encounter, independent of render frequency.
 function whoosh(){
  if(!audio||muted||!fxNoise||mode!=='drive')return;
  const t=audio.currentTime,source=audio.createBufferSource(),band=audio.createBiquadFilter(),gain=audio.createGain();
  source.buffer=fxNoise;band.type='bandpass';band.frequency.setValueAtTime(1800,t);
  band.frequency.exponentialRampToValueAtTime(300,t+.46);
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.22,t+.14);
  gain.gain.exponentialRampToValueAtTime(.0001,t+.48);
  source.connect(band).connect(gain);
  if(audio.createStereoPanner){
   const pan=audio.createStereoPanner();pan.pan.value=-.8;gain.connect(pan).connect(fxBus)
  }else gain.connect(fxBus);
  source.start(t);source.stop(t+.5)
 }
 function tick(d,dt){
  if(carAt===null&&d.s>=passes[0]){passes.shift();carAt=d.s+215;passed=false}
  if(carAt!==null){
   carAt-=16*dt;
   const gap=carAt-d.s;
   if(overlap(d,lane-d.offset,gap,.96,2.1))return 'car';
   if(!passed&&gap<9){passed=true;whoosh()}
   if(gap< -16)carAt=null;
  }
  if(road===null&&walks.length&&walks[0].s-d.s<=walks[0].lead){
   const event=walks.shift();
   road=event.s;side=event.side;across=-7.55;calm=false;last=d.offset;
  }
  warned=(carAt!==null&&carAt>d.s&&carAt-d.s<200)||
    (road!==null&&road>d.s&&across<7.7);
  if(road===null)return;
  const gap=road-d.s;
  // Until the car has slowed below 90 km/h the walker steps into its lane and
  // stays there. After that they yield to it for good and run clear of
  // its path: before its centre line back to their own kerb, past it on to
  // the far one, faster than the assist swings the car after them. A car
  // standing still 6 m or more back lets them cross. Depends only on the
  // car's state, so ranked runs stay deterministic.
  if(gap>-3&&d.speed<HEED)calm=true;
  // Judge the car's line half a second ahead, so a swerving car isn't chased.
  const ahead=across-side*(d.offset+(d.offset-last)/max(dt,.001)*.5);last=d.offset;
  const yieldTo=gap>-3&&calm&&(d.speed>0||gap<6);
  across=yieldTo?(ahead<0?max(-7.55,across-6*dt):across+6*dt):
   calm||gap<=-3?across+1.65*dt:clamp(side*d.offset,across-2.5*dt,across+2.5*dt);
  if(overlap(d,side*across-d.offset,gap,.29,.29))return 'walker';
  if(gap< -14||across>7.7)road=null;
 }
 function draw(d){
  let label='',distance=0,shout=false;
  other.visible=carAt!==null;walker.visible=road!==null;
  if(other.visible){
   other.position.copy(at(carAt,lane,.028));
   other.rotation.set(Math.atan((at(carAt+1).y-at(carAt-1).y)/2),-heading(carAt),0,'YXZ');
   distance=carAt-d.s;
   // Shout when the player is left of the centre line.
   if(distance>0&&distance<200){shout=d.offset< -.3;label=shout?'Oncoming car · KEEP RIGHT':'Oncoming car · keep right'}
  }
  if(walker.visible){
   walker.position.copy(at(road,side*across,abs(across)>7.13?.24:.034));
   marker.visible=mode!=='crash';
   walker.rotation.set(0,-heading(road)+(side<0?PI:0),0,'YXZ');
   for(const part of walker.children)if(part.isMesh&&part.material.transparent)part.visible=true;
   walker.userData.walk(across*5.2);
   const size=clamp((road-d.s)*.033,.68,3.8);
   marker.scale.setScalar(size);
   marker.position.y=2.04+size*.5;
   distance=road-d.s;
   if(distance>0)label=(side>0?'Crossing right →':'← Crossing left')+(calm?' · they wait':' · brake below 90');
  }
  warning.hidden=!label||mode!=='drive';
  if(!warning.hidden){
   warning.textContent=label+'　'+Math.ceil(distance)+' m';
   warning.classList.toggle('urgent',walker.visible||shout)
  }
 }
 reset();
 return {tick,draw,reset,hazard:()=>warned,calm:()=>calm,walker,other,crossX:()=>side*across,crossS:()=>road,direction:()=>side}
})();
