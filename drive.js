// Distances in metres, steering in [-1, 1], angles in radians.
function createDrive() {
  return {s:0,speed:0,time:0,offset:0,lateral:0,slip:0,steer:0,
    hold:0,slide:0,impact:0,charge:0,boost:0,boosts:0,ready:false,spoiled:false,drifting:false,bank:0,follow:0,surge:0,accel:0};
}
function driveStep(d,dt,input,brake,hand,k,total,gas=false) {
  const follow=(v,target,rate)=>v+(target-v)*(1-Math.exp(-rate*dt));
  const unit=x=>Math.min(1,Math.max(0,x));
  const limit=(v,m)=>Math.max(-m,Math.min(m,v));
  const pace=unit(d.speed/30),bend=unit(Math.abs(k)/.24);
  d.steer=follow(d.steer,input,9);
  const alignment=d.steer*Math.sign(k);
  const grip=unit((d.speed-9)/15);
  const entry=hand&&!brake&&grip>.2;
  const released=d.drifting&&!hand;
  if(entry&&!d.drifting){
    d.charge=0;
    d.spoiled=d.boost>0||d.impact>0;
  }
  d.drifting=entry;
  d.hold=entry?d.hold+dt:0;
  d.slide=follow(d.slide,entry?grip:0,entry?7:4);
  const excess=unit((d.hold-1.05)/.85);
  d.impact=Math.max(0,d.impact-dt*2.7);
  if(Math.abs(d.offset)<4.8)d.contact=false;
  d.boost=Math.max(0,d.boost-dt);
  const edge=unit((Math.abs(d.offset)-3.85)/1.58);
  // Side velocity follows the steering. With less rear grip the car carries
  // its sideways momentum longer. Countersteering helps settle it.
  const counter=d.lateral*d.steer<0;
  const damping=3.1-d.slide*1.52+(counter?1.6:0);
  const assist=(input===0?1.42:.78)+edge*3.4;
  const drive=d.steer*14.8-k*35*(.38+.62*pace);
  const push=drive*(1-.18*d.slide)-d.offset*assist;
  d.lateral+=(push*pace-d.lateral*damping)*dt;
  d.offset+=d.lateral*pace*dt;
  if(Math.abs(d.offset)>5.48){
    d.offset=Math.sign(d.offset)*5.48;
    d.lateral*=-.36;
    if(!d.contact){d.speed*=.91;d.impact=1;d.contact=true;}
  }
  const corner=unit(alignment*1.5)*bend;
  const targetYaw=(.18*k+.09*d.steer+.012*d.lateral+
    d.slide*(d.steer*.38+k*.54))*pace;
  d.slip=follow(d.slip,limit(targetYaw,.72),entry?5.8:8);
  const exit=corner*d.slide*unit(1.3-d.hold)*grip;
  // Charge only for sustained steering into a real corner. The release
  // is a single event, even when both fingers lift in the same frame.
  if(brake||d.impact>0||Math.abs(d.offset)>5.12||d.speed<19){
    d.spoiled=true;
    d.boost=0;
  }
  if(d.hold>1.45)d.spoiled=true;
  if(entry&&!d.spoiled){
    const carving=bend>.24&&alignment>.32&&Math.abs(d.slip)>.24;
    d.charge=unit(d.charge+dt*(carving?2.45:d.charge===1?0:-.6));
    if(alignment<-.35&&bend>.35)d.spoiled=true;
  }
  d.ready=!d.spoiled&&d.charge>=1;
  if(released&&d.ready){
    d.boost=1.65;
    d.boosts++;
  }
  if(!entry||d.spoiled){d.charge=0;d.ready=false}
  const power=unit(d.boost/.4);
  const target=brake?0:55+power*18-bend*(16-6*power)+corner*(10.8-6*power)+exit*7
      -unit(-alignment)*bend*12-edge*15-d.slide*(2+excess*12);
  // No throttle means rolling resistance, even when steering assist
  // straightens the car. Only active nitro can drive it on its own.
  const coast=-(2.4+.00165*d.speed*d.speed+1.6*d.slide);
  const a=brake||gas||power>0
    ?limit((target-d.speed)*(brake?3.5:1.75),brake?23:15+power*7)
    :coast;
  d.accel=follow(d.accel,a,5);
  d.speed=Math.max(0,d.speed+a*dt);
  if(brake&&d.speed<.18)d.speed=0;
  d.bank=follow(d.bank,limit((d.steer*.028+k*.09)*pace,.054),6);
  d.follow=follow(d.follow,d.offset*.73-d.slip*1.55,5);
  d.surge=follow(d.surge,d.speed/56,3.8);
  if(d.s>0||d.speed>0)d.time+=dt;
  d.s=Math.min(total,d.s+d.speed*dt);
}

