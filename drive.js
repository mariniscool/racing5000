// Ranked times are not comparable across versions; bump on any change that
// alters ranked finish times.
const RANKED_VERSION=12;
// Arcade gravity in the air (m/s²) and the steepest climb off a lip (m/s).
const GRAVITY=15,LAUNCH=10.5;
// How each car drives. top: its speed without nitro, which adds nitro (m/s). pull:
// how hard it gets there (m/s²), less from a third of its top speed on. steer: how fast it answers the keys, against push,
// how hard a bend carries it out. slide: how far it keeps sliding in a drift, scrub:
// the speed that costs. charge: how soon a drift is good for nitro. soft: what a
// gravel shoulder takes off its speed. top, pull and nitro of the others are a share of
// the coupé's, so they keep up when it changes. Another number is another ranked time.
const handling={
  coupe:{top:70,pull:17,nitro:20,steer:14.8,push:35,slide:1.52,scrub:2,charge:2.45,soft:14},
  hatch:{top:.964,pull:1.133,nitro:1,steer:16,push:34,slide:1.3,scrub:1.4,charge:3.1,soft:12},
  cabrio:{top:.982,pull:.9,nitro:1.11,steer:14.4,push:35,slide:1.95,scrub:.8,charge:2.3,soft:14},
  rally:{top:.982,pull:1.2,nitro:.945,steer:14.8,push:31,slide:1.5,scrub:.8,charge:2.8,soft:3},
  hyper:{top:1.091,pull:1.467,nitro:1.11,steer:13.8,push:36,slide:1.2,scrub:3.5,charge:2,soft:17}
};
for(const [car,h] of Object.entries(handling))if(car!=='coupe')for(const k of ['top','pull','nitro'])h[k]*=handling.coupe[k];
// The same car with parts from the garage, each at level 0 to 3: {engine, nitro, tyres,
// drift}. Without any it is the very line above, so nothing changes for a stock car.
function tuned(car,parts){
  const h=handling[car],{engine=0,nitro=0,tyres=0,drift=0}=parts||{};
  if(!(engine||nitro||tyres||drift))return h;
  return {...h,top:h.top*(1+.008*engine),pull:h.pull*(1+.05*engine),nitro:h.nitro*(1+.045*nitro),
    steer:h.steer*(1+.015*tyres),push:h.push*(1-.02*tyres),soft:h.soft*(1-.12*tyres),
    charge:h.charge*(1+.06*drift),scrub:h.scrub*(1-.1*drift)};
}
// How fast a bend can be taken without a drift (m/s): k as below, tilt the road's fall
// to the right. The sharper the bend the slower, and a road that leans into it takes
// more. Faster than this the car runs wide, much faster it hits the wall, a crash that
// keeps it off the road for WRECK s. A drift holds any bend, and
// one that earns nitro also the rest of it and whatever comes while the nitro lasts and
// THROUGH s after, time enough for the next drift.
const GRIP=24,WRECK=1.3,THROUGH=.6;
function bendPace(k,car='coupe',tilt=0){
  const {steer,push}=handling[car]||car,lean=Math.min(.2,Math.max(-.2,tilt*Math.sign(k)));
  return GRIP*(steer/push*35/14.8)**.2*Math.sqrt((1+2*lean)/Math.max(1e-6,Math.abs(k)));
}
function exitGrade(seconds){
  return seconds>=2?'PERFECT':seconds>=1.6?'GREAT':'GOOD';
}
function exitBoost(peak,k){
  const opening=Math.sign(k)!==Math.sign(peak)?1:1-Math.abs(k)/Math.max(.01,Math.abs(peak));
  return 1.2+.8*Math.min(1,Math.max(0,opening/.5));
}
// Distances in metres, steering in [-1, 1], angles in radians. pad is the
// boost a pad gives (s left), apart from drift nitro (boost). y is the height
// above the road, vy its rate; airTime the current or last flight (s);
// landing the last touchdown's impact (0..1), fading out. wreck: how long the car still
// stands crashed against a wall (s), wrecks: how often it did, safe: how long nobody
// runs into it after that (s). skid: how much too fast for the bend it goes (0 and up).
// through: how long a drift that earned nitro still holds the road (s). glued: tyres that
// hold any bend, for the drivers of a race. tune: how it drives, a line of handling or
// that with parts.
function createDrive(car='coupe',parts) {
  return {car,tune:tuned(car,parts),s:0,speed:0,time:0,offset:2.15,lateral:0,slip:0,steer:0,
    hold:0,slide:0,impact:0,bumps:0,charge:0,boost:0,boosts:0,ready:false,spoiled:false,drifting:false,follow:1.57,surge:0,accel:0,
    feedback:"",feedbackTime:0,handDown:false,miss:"",carved:false,peak:0,boostLength:1.65,grade:"",perfect:0,chain:0,longest:0,
    pad:0,y:0,vy:0,air:false,airTime:0,landing:0,wreck:0,wrecks:0,safe:0,skid:0,through:0,glued:false};
}
// Crashed against something hard: driveStep puts the car back on the road WRECK s later.
function wreck(d){
  d.speed=d.lateral=d.steer=d.boost=d.pad=d.hold=d.slide=d.charge=d.chain=0;d.through=0;d.drifting=d.ready=false;d.spoiled=true;
  d.impact=1;d.wreck=WRECK;d.safe=WRECK+1.5;d.wrecks++;d.miss='';
}
// The road at a place, in metres: half its width, the soft shoulder past the
// asphalt on each side, tilt (its fall to the right per metre), slope (its
// climb per metre) and paved: whether the shoulder is as good as the road. Everything below is measured on this plain 14 m road and
// shifts with the real one: lanes by the width, the rail and what lies near it
// by how far out the edge is.
const plainRoad={half:7,left:0,right:0,tilt:0,slope:0,paved:false};
// ground(s, offset), optional, gives the height above the road of the
// surface there (0 off ramps). Without it the car never leaves the road.
function driveStep(d,dt,input,brake,hand,k,total,gas=false,ground,road=plainRoad) {
  const follow=(v,target,rate)=>v+(target-v)*(1-Math.exp(-rate*dt));
  const unit=x=>Math.min(1,Math.max(0,x));
  const limit=(v,m)=>Math.max(-m,Math.min(m,v));
  const pace=unit(d.speed/30),bend=unit(Math.abs(k)/.24);
  d.steer=follow(d.steer,input,9);
  const alignment=d.steer*Math.sign(k);
  const grip=unit((d.speed-9)/15);
  const car=d.tune,{half}=road,shoulder=d.offset<0?road.left:road.right,out=half-7+shoulder;
  // Off the ground: no drift, no tyre forces, and the steering only trims.
  const air=d.air,s0=d.s,o0=d.offset;
  d.feedbackTime=Math.max(0,d.feedbackTime-dt);d.safe=Math.max(0,d.safe-dt);
  // Crashed: the clock runs on, and the car gets back in its lane at that place.
  if(d.wreck>0){
    const lane=2.15*half/7;
    d.time+=dt;d.wreck=Math.max(0,d.wreck-dt);d.impact=Math.max(0,d.impact-dt*2.7);
    d.surge=follow(d.surge,0,3.8);d.accel=follow(d.accel,0,5);
    if(d.wreck<.6){d.offset=follow(d.offset,lane,8);d.slip=follow(d.slip,0,8);d.follow=follow(d.follow,lane*.73,8)}
    if(d.wreck<1e-9){d.wreck=d.impact=d.slip=d.skid=0;d.offset=lane;d.contact=false}
    return;
  }
  const miss=reason=>{
    d.feedback=reason;
    d.feedbackTime=1.1;
  };
  if(hand&&!d.handDown){
    d.feedbackTime=0;
    d.miss='';
    d.carved=false;
    if(brake&&!air)miss('RELEASE THE BRAKE');
    else if(d.speed<19&&!air)miss('AT LEAST 69 KM/H');
  }
  d.handDown=hand;
  const entry=hand&&!brake&&grip>.2&&!air;
  const released=d.drifting&&!hand;
  if(entry&&!d.drifting){
    d.charge=0;
    d.peak=0;
    d.spoiled=d.boost>0||d.impact>0;
    if(d.spoiled)d.miss=d.boost>0?'NITRO STILL ACTIVE':'HIT THE RAIL';
  }
  d.drifting=entry;
  if(entry&&Math.abs(k)>Math.abs(d.peak))d.peak=k;
  d.hold=entry?d.hold+dt:0;
  d.slide=follow(d.slide,entry?grip:0,entry?7:4);
  d.impact=Math.max(0,d.impact-dt*2.7);
  d.landing=Math.max(0,d.landing-dt*2.5);
  if(Math.abs(d.offset)<4.56+out)d.contact=false;
  d.boost=Math.max(0,d.boost-dt);
  d.pad=brake&&!air?0:Math.max(0,d.pad-dt);
  const edge=unit((Math.abs(d.offset)-3.85-out)/1.58);
  // Side velocity follows the steering. With less rear grip the car carries
  // its sideways momentum longer. Countersteering helps settle it.
  const counter=d.lateral*d.steer<0;
  const damping=3.1-d.slide*car.slide+(counter?1.6:0);
  // Too fast for the bend the tyres let go: the car slides out, whatever the wheel
  // and the edge of the road do. Not in a drift, nor in what is left of a bend
  // after one that earned nitro, or on that nitro.
  if(d.boost<=0&&(Math.abs(k)<.06||k*d.peak<0))d.through=Math.max(0,d.through-dt);
  const held=Math.max(d.slide,unit(d.through/.3));
  const load=air||d.glued?0:d.speed/bendPace(k,car,road.tilt)*(1-.85*held),skid=d.skid=Math.max(0,load-1);
  // The assist keeps the car in the same share of the road at any width.
  const assist=air?0:((input===0?1.42:.78)+edge*3.4*(1-unit(skid/.1)))*(7/half);
  // A bend pushes the car out. A road that leans into it takes some of that
  // push away, or all of it, but never pulls the car in; leaning out adds.
  const outward=k*car.push*(.38+.62*pace),carried=limit(road.tilt*52,Math.abs(outward));
  const drive=air?d.steer*4.4:d.steer*car.steer-(outward-carried)-Math.sign(k)*Math.min(60,130*skid);
  // Bias the released steering gently to the right, with less correction
  // on curves. Active steering can still use the full width of the road.
  const bias=input===0?(2.15-.95*bend)*(half/7):0;
  const push=drive*(1-.18*d.slide)-(d.offset-bias)*assist;
  d.lateral+=(push*pace-d.lateral*damping)*dt;
  d.offset+=d.lateral*pace*dt;
  const targetYaw=air?.03*d.steer*pace:(.18*k+.09*d.steer+.012*d.lateral+
    d.slide*(d.steer*.38+k*.54))*pace;
  d.slip=follow(d.slip,limit(targetYaw,.72),entry?5.8:8);
  // Project the whole body (including overhang and roll allowance)
  // onto the road's lateral axis before limiting the centre position.
  const halfWidth=1.13*Math.cos(d.slip)+2.25*Math.abs(Math.sin(d.slip));
  let hit=false;
  const railLimit=Math.min(5.48+out,7.10+out-halfWidth);
  // In the air the rails only hold the car on the road, without contact.
  if(Math.abs(d.offset)>railLimit){
    d.offset=Math.sign(d.offset)*railLimit;
    if(d.lateral*d.offset>0)d.lateral*=air?0:-.36;
    if(skid>.05&&d.offset*k<0){
      wreck(d);d.contact=true;d.time+=dt;
      miss('DRIFT THROUGH BENDS');
      return;
    }
    if(!d.contact&&!air){d.speed*=.91;d.impact=1;d.contact=true;d.time+=.5;hit=true}
  }
  // Charge only for sustained steering into a real corner. The release
  // is a single event, even when both fingers lift in the same frame.
  if(!air&&(brake||d.impact>0||Math.abs(d.offset)>5.12+out||d.speed<19)){
    if((d.drifting||released||hand)&&!d.spoiled){
      d.miss=brake?'BRAKE PRESSED':d.impact>0?'HIT THE RAIL':
        Math.abs(d.offset)>5.12+out?'TOO CLOSE TO RAIL':'AT LEAST 69 KM/H';
    }
    d.spoiled=true;
    d.boost=0;
  }
  if(d.hold>1.45&&!d.spoiled){d.spoiled=true;d.miss='HELD TOO LONG';}
  if(entry&&!d.spoiled){
    const carving=bend>.24&&alignment>.32&&Math.abs(d.slip)>.24;
    if(carving)d.carved=true;
    // Faster and sharper corners charge sooner.
    const rate=car.charge*Math.min(1.6,Math.max(.6,d.speed/40*Math.abs(k)/.22));
    d.charge=unit(d.charge+dt*(carving?rate:d.charge===1?0:-.6));
    if(alignment<-.35&&bend>.35){d.spoiled=true;d.miss='STEER INTO THE BEND';}
  }
  d.ready=!d.spoiled&&d.charge>=1;
  // A drift spoiled for lack of speed stays spoiled; once the car is fast
  // enough, tell the player to release and press again instead.
  const again='RELEASE · TRY AGAIN';
  if(d.spoiled&&hand&&d.speed>=19&&d.miss==='AT LEAST 69 KM/H')d.miss=again;
  if(released&&d.spoiled&&d.miss===again)d.feedbackTime=0;
  else if(d.spoiled&&d.miss&&(hand||released))miss(d.miss);
  else if(released&&!d.ready)miss(d.carved?'RELEASED TOO EARLY':bend<=.24?'WAIT FOR THE BEND':'STEER INTO THE BEND');
  // Each new rail contact costs half a second, so clean driving pays.
  if(hit){if(hand)d.miss='RAIL +0.5';miss('RAIL +0.5')}
  if(released&&d.ready){
    d.feedbackTime=0;
    // Releasing as the bend opens up gives a longer boost (1.2 to 2 s).
    d.boostLength=exitBoost(d.peak,k);
    d.grade=exitGrade(d.boostLength);
    if(d.grade==='PERFECT')d.perfect++;
    d.chain=d.grade==='GOOD'?0:d.chain+1;
    d.longest=Math.max(d.longest,d.chain);
    d.boost=d.boostLength;d.through=THROUGH;
    d.boosts++;
  }
  if(hit||released&&!d.ready)d.chain=0;
  if(!entry||d.spoiled){d.charge=0;d.ready=false}
  const power=unit(Math.max(d.boost,d.pad)/.4);
  // On the throttle the car holds its top speed through bends: only the
  // player (brake, lifting, drifting), nitro, rail hits and running wide
  // (past half the outer side of a bend), so steering into bends pays. Hills
  // do too, and wheels on a soft shoulder.
  const wide=unit(-Math.sign(k)*d.offset-half/2);
  const soft=shoulder>0&&!road.paved?unit(Math.abs(d.offset)+.95-half):0,pull=9.81*road.slope;
  const target=car.top+power*car.nitro-d.slide*car.scrub-wide*12-soft*car.soft-road.slope*35;
  // No throttle means rolling resistance, even when steering assist
  // straightens the car. Only active nitro can drive it on its own.
  const coast=-(2.4+.00165*d.speed*d.speed+1.6*d.slide+car.soft/3.5*soft);
  // Above the target (after nitro or while drifting), lifting the throttle
  // must never be faster than staying on it. Only braking exceeds coasting.
  // Quick to 100 km/h, then ever slower: the last stretch to the top takes longest, so
  // a straight keeps pulling. What a boost gave on top of it ebbs away slowly. Tyres
  // near the limit of a bend have nothing left to speed up with.
  const over=unit((d.speed-car.top)/4);
  const eased=.09+.91*(1-unit((d.speed/car.top-.36)/.64))**1.4,spare=1-unit((load-.85)/.13);
  const pulls=(car.pull*(eased+(1-eased)*power)+power*7)*spare;
  const engine=Math.max(over*(car.pull+power*7-5-car.soft*soft)-car.pull-power*7,Math.min(pulls,(target-d.speed)*1.75));
  // In the air nothing changes the speed.
  const a=air?0:brake?limit(-d.speed*3.5,23):
    (gas||power>0?Math.max(coast,engine):coast)-pull;
  d.accel=follow(d.accel,a,5);
  d.speed=Math.max(0,d.speed+a*dt);
  if(brake&&!air&&d.speed<.18)d.speed=0;
  d.follow=follow(d.follow,d.offset*.73-d.slip*1.55,5);
  d.surge=follow(d.surge,d.speed/handling.coupe.top,3.8);
  if(d.s>0||d.speed>0)d.time+=dt;
  // k is the heading change over about 31 m of road (positive turns right,
  // positive offset is right), so the inside line covers the bend sooner.
  d.s=Math.min(total,d.s+d.speed*dt*Math.min(1.1,Math.max(.9,1+d.offset*k/31)));
  if(ground)fly(d,dt,ground,s0,o0);
}
// Height over the surface. On it the car follows it and takes off where it
// falls away faster than gravity pulls; in the air it flies a parabola and
// lands only coming down onto a surface. A rise of more than 0.3 m beyond a
// 1:2 slope in one step is a wall, never climbed: from the side the car is
// kept out, like at a rail; head-on it is the caller's to handle.
function fly(d,dt,ground,s0,o0){
  const climb=d.y+.3+.5*(d.s-s0);
  let h=ground(d.s,d.offset);
  if(h>climb&&d.offset!==o0){
    const back=ground(d.s,o0);
    if(back<=climb){d.offset=o0;d.lateral*=-.3;h=back}
  }
  if(d.air){
    const top=d.y;
    d.airTime+=dt;
    d.y+=d.vy*dt-GRAVITY/2*dt*dt;d.vy-=GRAVITY*dt;
    const onto=d.y<=h&&top>=h-.3;
    if(onto||d.y<=0){
      d.landing=Math.min(1,Math.max(0,-d.vy/10));
      d.air=false;d.y=onto?h:0;d.vy=0;
    }
    return;
  }
  if(h>climb){d.vy=0;return}
  // The surface's rise rate from its slope just behind s.
  const ds=dt>0?(d.s-s0)/dt:0,rise=(s,o)=>(ground(s,o)-ground(s-.1,o))/.1*ds;
  const y=d.y,vy=Math.min(d.vy,LAUNCH),fall=f=>y+vy*f*dt-GRAVITY/2*(f*dt)**2;
  if(h<fall(1)){
    // Take off where the surface ends within the step (found by halving),
    // so the flight is the same at any frame rate.
    let lo=0,hi=1;
    for(let i=0;i<9;i++){const f=(lo+hi)/2;if(ground(s0+f*(d.s-s0),o0+f*(d.offset-o0))>=fall(f))lo=f;else hi=f}
    const s=s0+lo*(d.s-s0),o=o0+lo*(d.offset-o0),t=(1-lo)*dt,up=Math.min(LAUNCH,rise(s,o));
    d.air=true;d.airTime=t;d.y=ground(s,o)+up*t-GRAVITY/2*t*t;d.vy=up-GRAVITY*t;
    // A drift held over the lip ends quietly.
    d.drifting=d.ready=false;d.charge=d.hold=0;d.miss='';
    return;
  }
  d.vy=rise(d.s,d.offset);d.y=h;
}
