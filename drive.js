// Ranked times are not comparable across versions; bump on any change that
// alters ranked finish times.
const RANKED_VERSION=7;
// Distances in metres, steering in [-1, 1], angles in radians.
function createDrive() {
  return {s:0,speed:0,time:0,offset:2.15,lateral:0,slip:0,steer:0,
    hold:0,slide:0,impact:0,charge:0,boost:0,boosts:0,ready:false,spoiled:false,drifting:false,bank:0,follow:1.57,surge:0,accel:0,
    feedback:"",feedbackTime:0,handDown:false,miss:"",carved:false,peak:0,boostLength:1.65};
}
function driveStep(d,dt,input,brake,hand,k,total,gas=false) {
  const follow=(v,target,rate)=>v+(target-v)*(1-Math.exp(-rate*dt));
  const unit=x=>Math.min(1,Math.max(0,x));
  const limit=(v,m)=>Math.max(-m,Math.min(m,v));
  const pace=unit(d.speed/30),bend=unit(Math.abs(k)/.24);
  d.steer=follow(d.steer,input,9);
  const alignment=d.steer*Math.sign(k);
  const grip=unit((d.speed-9)/15);
  d.feedbackTime=Math.max(0,d.feedbackTime-dt);
  const miss=reason=>{
    d.feedback=reason;
    d.feedbackTime=1.1;
  };
  if(hand&&!d.handDown){
    d.feedbackTime=0;
    d.miss='';
    d.carved=false;
    if(brake)miss('RELEASE THE BRAKE');
    else if(d.speed<19)miss('AT LEAST 69 KM/H');
  }
  d.handDown=hand;
  const entry=hand&&!brake&&grip>.2;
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
  const excess=unit((d.hold-1.05)/.85);
  d.impact=Math.max(0,d.impact-dt*2.7);
  if(Math.abs(d.offset)<4.56)d.contact=false;
  d.boost=Math.max(0,d.boost-dt);
  const edge=unit((Math.abs(d.offset)-3.85)/1.58);
  // Side velocity follows the steering. With less rear grip the car carries
  // its sideways momentum longer. Countersteering helps settle it.
  const counter=d.lateral*d.steer<0;
  const damping=3.1-d.slide*1.52+(counter?1.6:0);
  const assist=(input===0?1.42:.78)+edge*3.4;
  const drive=d.steer*14.8-k*35*(.38+.62*pace);
  // Bias the released steering gently to the right, with less correction
  // on curves. Active steering can still use the full width of the road.
  const bias=input===0?2.15-.95*bend:0;
  const push=drive*(1-.18*d.slide)-(d.offset-bias)*assist;
  d.lateral+=(push*pace-d.lateral*damping)*dt;
  d.offset+=d.lateral*pace*dt;
  const targetYaw=(.18*k+.09*d.steer+.012*d.lateral+
    d.slide*(d.steer*.38+k*.54))*pace;
  d.slip=follow(d.slip,limit(targetYaw,.72),entry?5.8:8);
  // Project the whole body (including overhang and roll allowance)
  // onto the road's lateral axis before limiting the centre position.
  const halfWidth=1.13*Math.cos(d.slip)+2.25*Math.abs(Math.sin(d.slip));
  let hit=false;
  const railLimit=Math.min(5.48,7.10-halfWidth);
  if(Math.abs(d.offset)>railLimit){
    d.offset=Math.sign(d.offset)*railLimit;
    if(d.lateral*d.offset>0)d.lateral*=-.36;
    if(!d.contact){d.speed*=.91;d.impact=1;d.contact=true;d.time+=.5;hit=true}
  }
  // Charge only for sustained steering into a real corner. The release
  // is a single event, even when both fingers lift in the same frame.
  if(brake||d.impact>0||Math.abs(d.offset)>5.12||d.speed<19){
    if((d.drifting||released||hand)&&!d.spoiled){
      d.miss=brake?'BRAKE PRESSED':d.impact>0?'HIT THE RAIL':
        Math.abs(d.offset)>5.12?'TOO CLOSE TO RAIL':'AT LEAST 69 KM/H';
    }
    d.spoiled=true;
    d.boost=0;
  }
  if(d.hold>1.45&&!d.spoiled){d.spoiled=true;d.miss='HELD TOO LONG';}
  if(entry&&!d.spoiled){
    const carving=bend>.24&&alignment>.32&&Math.abs(d.slip)>.24;
    if(carving)d.carved=true;
    // Faster and sharper corners charge sooner.
    const rate=2.45*Math.min(1.6,Math.max(.6,d.speed/40*Math.abs(k)/.22));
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
    const opening=Math.sign(k)!==Math.sign(d.peak)?1:1-Math.abs(k)/Math.max(.01,Math.abs(d.peak));
    d.boostLength=1.2+.8*unit(opening/.5);
    d.boost=d.boostLength;
    d.boosts++;
  }
  if(!entry||d.spoiled){d.charge=0;d.ready=false}
  const power=unit(d.boost/.4);
  // On the throttle the car holds its top speed through bends: only the
  // player (brake, lifting, drifting), nitro, rail hits and running wide
  // (over 3.5 m to the outside of a bend), so steering into bends pays.
  const wide=unit(-Math.sign(k)*d.offset-3.5);
  const target=55+power*18-d.slide*(2+excess*12)-wide*12;
  // No throttle means rolling resistance, even when steering assist
  // straightens the car. Only active nitro can drive it on its own.
  const coast=-(2.4+.00165*d.speed*d.speed+1.6*d.slide);
  // Above the target (after nitro or while drifting), lifting the throttle
  // must never be faster than staying on it. Only braking exceeds coasting.
  const engine=limit((target-d.speed)*1.75,15+power*7);
  const a=brake?limit(-d.speed*3.5,23):
    (gas||power>0?Math.max(coast,engine):coast);
  d.accel=follow(d.accel,a,5);
  d.speed=Math.max(0,d.speed+a*dt);
  if(brake&&d.speed<.18)d.speed=0;
  d.bank=follow(d.bank,limit((d.steer*.028+k*.09)*pace,.054),6);
  d.follow=follow(d.follow,d.offset*.73-d.slip*1.55,5);
  d.surge=follow(d.surge,d.speed/56,3.8);
  if(d.s>0||d.speed>0)d.time+=dt;
  // k is the heading change over about 31 m of road (positive turns right,
  // positive offset is right), so the inside line covers the bend sooner.
  d.s=Math.min(total,d.s+d.speed*dt*Math.min(1.1,Math.max(.9,1+d.offset*k/31)));
}
