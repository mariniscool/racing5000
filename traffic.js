'use strict';
// A single encounter at a time. Spawn locations are spaced away from crossings.
// Below this speed (m/s, 90 km/h) a car has heeded a crossing warning.
const HEED=25;
// The bus at the bus jump: its pace (m/s), how long a car rides it (s) and
// the height of its roof (m).
const BUS=34,RIDE=3,ROOF=vehicleSizes.bus[2];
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
 // Lanes are named by their place on a 14 m road: 1.65, 4.7 and the oncoming
 // car's. Everyone drives where that lane runs on the road they are on, and a
 // walker crosses it from kerb to kerb.
 const oncomingX=()=>lane*spread(carAt),kerb=()=>half(road)-7;
 let warned=false,passed=false,calm=false,last=0;
 // Same-direction traffic: a few cars, vans and trucks in the player's two
 // lanes, slower than the player. Each shows up 320 m ahead on road it never
 // leaves, clear of crossings and the bus jump; past a ramp it keeps to the
 // other lane, and met near a boost pad it ends up off the pad's lane. Some
 // signal and change lanes as the player closes in, and a car followed
 // closely for a while moves over. Below twice their speed they ease off to
 // half the player's pace, so a slow player still meets them on that clear
 // road. None appears where the road has one lane each way. None drives into
 // the back of another. Ranked rides use one plan per
 // route, practice a new one each ride.
 const kinds=['hatch','sedan','taxi','van','pickup','truck','sports'],AHEAD=320;
 const fleet=kinds.map((kind,i)=>[0,1].map(v=>{const m=makeVehicle(kind,i+3*v);m.visible=false;scene.add(m);return m}));
 const swap=lane=>lane<3?4.7:1.65;
 let plan=[],cars=[],pace=0,contact=null;
 // The bus jump, on rides and sectors it fits in. The bus shows up 320 m ahead
 // in the outer lane where a car at 198 km/h meets it at the ramp, and keeps
 // to where a car at the player's speed (151 km/h or more) would find it at
 // take-off. Off the ramp
 // that fast play.js aims it: at the speed that has it under the landing, it
 // pulls in under the car while the car is above its roof. A car that lands
 // on the roof rides the bus for 3 s as it speeds up toward 180 km/h, then is
 // let go 12 m/s faster with a pad's boost and drives off its nose. After the
 // ride the bus falls back like the rest; after a jump too slow for its roof
 // it drives on.
 const coach=makeVehicle('bus',world.traffic.bus),lip=stunt(busJump,1.3),slope=lip-stunt(busJump-1,1.3);
 coach.visible=false;scene.add(coach);
 let busDue=false,aim=false;
 // How far past the lip the bus is to be at take-off: the car's lead over
 // it while flying from the lip down to its roof, plus 1.2 m.
 function reach(u){
  const up=min(LAUNCH,slope*u),T=(up+sqrt(max(0,up*up-2*GRAVITY*(ROOF-lip))))/GRAVITY;
  return (u-BUS)*T+1.2
 }
 // At least 16 m, so a car off the ramp's right side is above the roof by
 // the time it reaches the bus.
 const busMark=d=>{const u=max(42,d.speed);return busJump+max(16,reach(u))-(busJump-d.s)*BUS/u};
 function busSpeed(c,d,dt){
  const ease=v=>c.v+(v-c.v)*min(1,dt);
  // Off the ramp with the bus not aimed, a bus ahead drives on out of the way.
  if(c.ride<0&&!aim&&d.air&&d.s>busJump&&d.s<busJump+9)c.gone=true;
  if(c.gone&&c.s>d.s)return ease(55);
  if(c.ride>=RIDE||c.ride<0&&!aim&&d.s>busJump)return ease(min(BUS,pace/2));
  if(c.ride>=0)return c.v+(50-c.v)*min(1,dt/2);
  if(aim)return c.v;
  return clamp(BUS+(busMark(d)-c.s)*.6,12,55)
 }
 // The bus pulls in on a critically damped spring. On its roof the car goes
 // with it, sliding up to 1 m ahead of its middle, as it eases into a lane.
 function busLane(c,d,dt,L){
  // It reaches as far as 0.4 m right of the centre line, or stays in its lane.
  if(aim&&d.air&&d.y>ROOF&&c.s-L/2>busJump)c.to=d.offset>-.7?clamp(d.offset,.4,4.7):4.7;
  if(aim&&!d.air)aim=false;
  if(c.ride<0&&!d.air&&d.y>ROOF-.1&&roof(d.s,d.offset)){c.ride=0;c.rel=d.s-c.s;c.shove=1}
  if(c.ride>=0&&c.ride<RIDE)c.to+=((c.to<3.2?1.65:4.7)-c.to)*min(1,dt);
  c.lat+=(36*(c.to-c.place)-12*c.lat)*dt;c.place+=c.lat*dt;c.offset=c.place*spread(c.s);
  if(c.move)c.move+=dt;
  if(c.ride<0)return;
  if(c.ride<RIDE){
   c.rel+=(1-c.rel)*min(1,dt*6);
   d.s=c.s+c.rel;d.offset=c.offset;d.speed=c.v;d.lateral=0;
   if(c.ride+dt>=RIDE){d.speed+=12;d.pad=padTime}
  }
  c.ride+=dt
 }
 // The roof as ground for drive.js: its height over the 12 m bus less 0.4 m
 // at each end, within 1.2 m of its middle.
 function roof(s,o){const c=cars.find(c=>c.bus);return c&&abs(s-c.s)<5.6&&abs(o-c.offset)<1.2?ROOF:0}
 const narrow=[];
 for(let s=0;s<total;s+=2)if(half(s)<5.5){if(narrow.at(-1)?.[1]===s)narrow.at(-1)[1]=s+2;else narrow.push([s,s+2])}
 function lay(random,start,end){
  let seed=world.traffic.seed;
  const rand=random?Math.random:()=>(seed=seed*16807%2147483647)/2147483647,order=[0,1,2,3,4,5,6];
  for(let i=6;i>0;i--){const j=floor(rand()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
  const busy=[...crossings.map(c=>[c-95,c+60]),[busJump-90,busJump+260],...narrow];
  plan=[];
  for(let from=start+380,next=from;from+420<=end-150;from+=10){
   if(from<next||busy.some(([a,b])=>from+420>=a&&from<=b))continue;
   const [ramp,...more]=ramps.filter(([lip])=>lip>from-20&&lip<from+440),pad=pads.find(([spot])=>spot>from+180&&spot<from+440);
   // With ramps in both lanes there is none left for a car.
   if(more.some(([,lane])=>lane!==ramp[1]))continue;
   let lane=rand()<.5?1.65:4.7,swerve=rand()<.45;
   if(ramp){lane=swap(ramp[1]);swerve=false;if(pad&&pad[1]===lane)continue}
   else if(pad)lane=swerve?pad[1]:swap(pad[1]);
   plan.push({from,lane,swerve,kind:order[plan.length%7],variant:rand()<.5?0:1,speed:21+8*rand(),warn:3.3+1.1*rand()});
   next=from+430+250*rand();
  }
 }
 // Lane changes: signal for 1.1 s, then move over in 1.6 s. Never into a
 // ramp's lane short of it, nor next to another car.
 function laneChange(c){
  const to=swap(c.lane),x=to*spread(c.s);
  if(ramps.some(([lip,lane])=>lane===to&&lip>c.s-30&&lip<c.s+150)||
   cars.some(o=>o!==c&&abs(o.s-c.s)<25&&abs(o.offset-x)<1.6))return;
  c.swerve=false;c.move=1e-6;c.to=to;c.behind=0
 }
 function flow(d,dt){
  // Held up against a car the player's pace holds, or the car would slow
  // with them.
  if(!cars.some(c=>c.touch))pace+=(d.speed-pace)*min(1,dt/1.5);
  while(plan.length&&d.s>=plan[0].from-AHEAD){
   const p=plan.shift(),mesh=fleet[p.kind].find(m=>!cars.some(c=>c.mesh===m));
   if(mesh&&d.s<p.from-AHEAD+50)cars.push({...p,s:p.from,place:p.lane,offset:p.lane*spread(p.from),mesh,to:p.lane,move:0,behind:0,shove:0,yaw:0,gap:AHEAD,touch:false,v:p.speed});
  }
  if(busDue&&busJump-d.s<=765){
   busDue=false;
   const s=max(d.s+150,busJump+reach(55)-(busJump-d.s)*BUS/55);
   cars.push({bus:true,s,place:4.7,offset:4.7*spread(s),lane:4.7,to:4.7,lat:0,mesh:coach,move:0,shove:0,yaw:0,gap:AHEAD,touch:false,v:BUS,ride:-1,rel:0});
  }
  for(const c of cars){
   const before=c.offset,[L,W,H]=vehicleSizes[c.mesh.userData.type];
   c.v=c.bus?busSpeed(c,d,dt):max(6,min(c.speed,pace/2));
   for(const o of cars)if(o.s>c.s&&o.s-c.s<22&&abs(o.offset-c.offset)<2)c.v=min(c.v,o.v);
   c.s+=c.v*dt;c.shove=max(0,c.shove-dt*1.5);
   const gap=c.s-d.s,x=c.offset-d.offset;
   if(c.bus)busLane(c,d,dt,L);
   else if(!c.move){
    c.behind=gap>0&&gap<L/2+14&&abs(x)<W/2+1.2?c.behind+dt:0;
    if(c.swerve&&gap>0&&gap<max(40,(d.speed-c.v)*c.warn)||c.behind>1.2)laneChange(c);
   }else{
    c.move+=dt;const u=clamp((c.move-1.1)/1.6);
    c.place=mix(c.lane,c.to,u*u*(3-2*u));
    if(u===1){c.move=0;c.lane=c.to}
   }
   if(!c.bus)c.offset=c.place*spread(c.s);
   c.yaw=Math.atan((c.offset-before)/max(.01,c.v*dt));
   // A bump costs half a second like the rail, once until they are clear of
   // each other. Nose to tail the player can't pass through; side by side
   // they are pushed apart. Not off the bus's nose.
   if(d.y<H-.3&&!(c.ride>=RIDE&&d.air)&&overlap(d,x,gap,W/2,L/2)){
    if(!c.touch){
     c.touch=true;c.shove=1;d.bumps++;d.time+=.5;d.boost=d.pad=0;
     d.feedback='BUMP +0.5';d.feedbackTime=1.1;if(d.drifting){d.spoiled=true;d.miss='BUMP +0.5'}
     contact={s:(c.s+d.s)/2,offset:(c.offset+d.offset)/2,side:Math.sign(x)};
    }
    if(abs(x)<W/2+.4){
     if(gap>0){d.speed=min(d.speed,c.v);d.s=min(d.s,c.s-L/2-2.15)}
     else{d.speed=max(d.speed,c.v);d.s=max(d.s,c.s+L/2+2.15)}
    }else{
     d.offset=c.offset-Math.sign(x)*(W/2+1.05);if(d.lateral*x>0)d.lateral*=-.36
    }
   }else if(!overlap(d,x,gap,W/2+.5,L/2+1))c.touch=false;
   if(gap<=0&&c.gap>0&&abs(x)<6&&d.y<2.5)whoosh(x>0?.6:-.6,.12);
   c.gap=gap;
  }
  cars=cars.filter(c=>c.s-d.s>-90&&c.s-d.s<480);
 }
 function drawFlow(){
  for(const m of [...fleet.flat(),coach])m.visible=false;
  for(const c of cars){
   const m=c.mesh,blink=c.move>0&&c.move<2.7&&c.move*2.8%1<.55;
   m.visible=true;m.position.copy(at(c.s,c.offset,.028));
   m.rotation.set(Math.atan((at(c.s+1,c.offset).y-at(c.s-1,c.offset).y)/2),-heading(c.s)-c.yaw+.06*c.shove*sin(c.shove*19),-lean(c.s),'YXZ');
   m.userData.lights(c.shove>.1,blink&&c.to<c.lane,blink&&c.to>c.lane,night.value);
  }
 }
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
  passes=world.traffic.oncoming
    .flatMap(o=>pick(o.map(n=>n+(random?Math.random()*70-35:0)),n=>n>=start&&n+180<=end));
  walks=world.crossings
    .flatMap(({at,side,lead})=>pick(at,s=>s-start>=145&&s<end,true)
    .map(s=>({s,side:choose(side,-side),lead:random?155+Math.random()*160:lead})));
  warned=false;lay(random,start,end);cars=[];pace=0;contact=null;
  busDue=busJump>=start&&busJump+250<=end;aim=false;
  for(const m of [...fleet.flat(),coach])m.visible=false;
  carAt=road=null;walker.rotation.set(0,0,0);marker.visible=true;other.visible=walker.visible=false;warning.hidden=true;
 }
 // Project both vehicle footprints on the road and car axes.
 function overlap(d,x,z,w,l){
  const c=cos(d.slip),q=sin(d.slip),a=abs(q);
  return abs(x)<w+c+2.15*a && abs(z)<l+a+2.15*c &&
   abs(x*c-z*q)<1+w*c+l*a && abs(x*q+z*c)<2.15+w*a+l*c;
 }
 // One sweep per car passed, independent of render frequency: left for an
 // oncoming car, softer and to its side for one overtaken.
 function whoosh(side=-.8,level=.22){
  if(!audio||muted||!fxNoise||mode!=='drive')return;
  const t=audio.currentTime,source=audio.createBufferSource(),band=audio.createBiquadFilter(),gain=audio.createGain();
  source.buffer=fxNoise;band.type='bandpass';band.frequency.setValueAtTime(1800,t);
  band.frequency.exponentialRampToValueAtTime(300,t+.46);
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(level,t+.14);
  gain.gain.exponentialRampToValueAtTime(.0001,t+.48);
  source.connect(band).connect(gain);
  if(audio.createStereoPanner){
   const pan=audio.createStereoPanner();pan.pan.value=side;gain.connect(pan).connect(fxBus)
  }else gain.connect(fxBus);
  source.start(t);source.stop(t+.5)
 }
 function tick(d,dt){
  flow(d,dt);
  if(carAt===null&&d.s>=passes[0]){passes.shift();carAt=d.s+215;passed=false}
  if(carAt!==null){
   carAt-=16*dt;
   const gap=carAt-d.s;
   if(overlap(d,oncomingX()-d.offset,gap,.96,2.1))return 'car';
   if(!passed&&gap<9){passed=true;whoosh()}
   if(gap< -16)carAt=null;
  }
  if(road===null&&walks.length&&walks[0].s-d.s<=walks[0].lead){
   const event=walks.shift();
   road=event.s;side=event.side;across=-7.55-kerb();calm=false;last=d.offset;
  }
  warned=(carAt!==null&&carAt>d.s&&carAt-d.s<200)||
    (road!==null&&road>d.s&&across<7.7+kerb());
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
  across=yieldTo?(ahead<0?max(-7.55-kerb(),across-6*dt):across+6*dt):
   calm||gap<=-3?across+1.65*dt:clamp(side*d.offset,across-2.5*dt,across+2.5*dt);
  if(overlap(d,side*across-d.offset,gap,.29,.29))return 'walker';
  if(gap< -14||across>7.7+kerb())road=null;
 }
 function draw(d){
  let label='',distance=0,shout=false;
  drawFlow();
  other.visible=carAt!==null;walker.visible=road!==null;
  if(other.visible){
   other.position.copy(at(carAt,oncomingX(),.028));
   other.rotation.set(Math.atan((at(carAt+1,oncomingX()).y-at(carAt-1,oncomingX()).y)/2),-heading(carAt),-lean(carAt),'YXZ');
   distance=carAt-d.s;
   // Shout when less than 1.1 m is left between the two, on a 14 m road left of
   // the centre line.
   if(distance>0&&distance<200){shout=d.offset<oncomingX()-lane-.3;label=shout?'Oncoming car · KEEP RIGHT':'Oncoming car · keep right'}
  }
  if(walker.visible){
   walker.position.copy(at(road,side*across,abs(across)>7.13+kerb()?.24:.034));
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
 return {tick,draw,reset,flow:()=>cars,plan:()=>plan,bumped:()=>contact,roof,bus:()=>cars.find(c=>c.bus),
  // Aim the bus at a landing on its roof at land (s), time (s) from now, if
  // it can get there; false if not.
  aim(land,time){
   const c=cars.find(c=>c.bus),need=c&&(land+1.2-c.s)/time;
   if(!(c?.ride<0&&need>12&&need<60))return false;
   aim=true;c.v=need;c.move=1e-6;return true
  },hazard:()=>warned,calm:()=>calm,walker,other,crossX:()=>side*across,crossS:()=>road,direction:()=>side}
})();
