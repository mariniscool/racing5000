// Run immediately after drive.js in the same JavaScript scope.
// Throws with a scenario name on failure. No DOM, WebGL or dependencies.
function testDrift() {
  let passed = 0;
  for (const hz of [30, 60, 100, 120, 144, 240]) {
    const dt = 1 / hz;
    const fresh = () => ({ ...createDrive(), speed: 46 });
    function advance(d, seconds, steer = 1, drift = true, curve = .18, brake = false) {
      for (let i = 0; i < Math.round(seconds * hz); i++)
        driveStep(d, dt, steer, brake, drift, curve, 2600, true);
      return d;
    }
    function check(ok, name) {
      if (!ok) throw Error(name + ' at ' + hz + ' Hz');
      passed++;
    }

    for (const side of [-1, 1]) {
      const d = advance(fresh(), .8, side, true, side * .18);
      check(d.ready && !d.boosts, 'clean drift charges before release');
      advance(d, dt, 0, false, 0);
      check(d.boosts === 1 && d.boost > 0 && !d.ready, 'simultaneous release');
      const control = { ...d, boost: 0 };
      advance(d, .65, 0, false, 0);
      advance(control, .65, 0, false, 0);
      check(d.speed > control.speed + 3, 'real speed gain');
      const stop = advance({ ...d }, dt, 0, false, 0, true);
      check(stop.boost === 0, 'brake cancels boost');
      advance(d, 1.4, 0, false, 0);
      check(d.boosts === 1 && d.boost === 0, 'single boost expires');
    }

    for (const [label, d] of [
      ['straight', advance(fresh(), .8, 1, true, 0)],
      ['wrong way', advance(fresh(), .8, -1)],
      ['no steering', advance(fresh(), .8, 0)],
      ['too short', advance(fresh(), .23)],
      ['held too long', advance(fresh(), 1.6)],
      ['brake', advance(advance(fresh(), .8), dt, 1, true, .18, true)],
      ['impact', { ...advance(fresh(), .8), impact: 1 }],
      ['too slow', advance(createDrive(), .8)],
      ['still boosted', advance({ ...fresh(), boost: 1.6 }, .8)]
    ]) {
      advance(d, .1, 0, false, 0);
      check(!d.boosts && !d.ready, label);
    }

    // Charge rate grows with speed and bend sharpness.
    const readyAfter=(speed,curve)=>{
      const d={...createDrive(),speed};
      for(let i=1;i<=1.4*hz;i++){driveStep(d,dt,1,false,true,curve,2600,true);if(d.ready)return i;}
      return Infinity;
    };
    check(readyAfter(46,.3)<readyAfter(46,.12),'sharper bend charges sooner');
    check(readyAfter(46,.18)<readyAfter(30,.18),'faster drift charges sooner');
    check(readyAfter(30,.1)<1.4*hz,'gentle slow bend still charges');
    // Boost length follows how well the release lines up with the bend exit.
    const inBend=advance(fresh(),.8);
    advance(inBend,dt,0,false,.18);
    check(inBend.boosts===1&&Math.abs(inBend.boostLength-1.2)<1e-9&&inBend.boost<=1.2,'release mid-bend gives short boost');
    const opening=advance(fresh(),.8);
    advance(opening,dt,0,false,.06);
    check(Math.abs(opening.boostLength-2)<1e-9,'release as bend opens gives long boost');
    const halfway=advance(fresh(),.8);
    advance(halfway,dt,0,false,.135);
    check(halfway.boostLength>1.2&&halfway.boostLength<2,'boost length scales in between');
    for(const [label,d] of [['mid-bend',inBend],['opening',opening]]){
      const control={...d,boost:0};
      advance(d,.65,0,false,0);advance(control,.65,0,false,0);
      check(d.speed>control.speed+2,'beginner boost still pays '+label);
    }
    // Progress along the road: the inside line pays, clamped.
    const line=(offset,curve)=>{
      const d={...createDrive(),speed:40,offset,lateral:0};
      driveStep(d,dt,0,false,false,curve,2600,true);
      return d.s;
    };
    check(line(3,.2)>line(0,.2)&&line(0,.2)>line(-3,.2),'inside of a right bend pays');
    check(line(-3,-.2)>line(3,-.2),'inside of a left bend pays');
    check(Math.abs(line(3,0)-line(-3,0))<1e-9,'line does not matter on a straight');
    const wild={...createDrive(),speed:40,offset:-5.4};
    driveStep(wild,dt,0,false,false,-3,2600,true);
    check(wild.s>0&&wild.s<=wild.speed*dt*1.1+1e-9,'progress clamped');
    const end={...createDrive(),speed:60,offset:5,s:2599.9};
    driveStep(end,dt,1,false,false,.3,2600,true);
    check(end.s===2600,'finish line holds');
    const manual=createDrive();
    check(manual.offset>1.2 && manual.offset<3.8,'start in right lane');
    for(const dir of [-1,1]){
      const grazing={...createDrive(),speed:42,offset:dir*5.45};
      let maxEdge=0;
      for(let i=0;i<2*hz;i++){
        driveStep(grazing,dt,dir,false,true,dir*.14,2600,true);
        const width=1.13*Math.cos(grazing.slip)+2.25*Math.abs(Math.sin(grazing.slip));
        maxEdge=Math.max(maxEdge,Math.abs(grazing.offset)+width);
      }
      check(maxEdge<=7.100001,'rail respects angled car body');
    }
    for(const drift of [false,true]){
      const rail={...createDrive(),speed:40,offset:5.3,lateral:12};
      let steps=0;
      while(!rail.contact&&steps<hz){driveStep(rail,dt,1,false,drift,0,2600,true);steps++}
      check(rail.contact&&Math.abs(rail.time-(steps*dt+.5))<1e-9,'rail contact costs half a second');
      check(rail.feedbackTime>0&&rail.feedback==='RAIL +0.5','rail penalty cue');
      let hits=1;
      for(let i=0;i<Math.round(.3*hz);i++){
        const was=rail.contact;
        driveStep(rail,dt,1,false,drift,0,2600,true);steps++;
        if(rail.contact&&!was)hits++;
      }
      check(hits===1&&Math.abs(rail.time-(steps*dt+.5))<1e-9,'one contact is one penalty');
      if(drift)check(rail.feedbackTime>0&&rail.feedback==='RAIL +0.5','rail cue stays while held');
    }
    const clean=advance(fresh(),2,0,false,0);
    check(Math.abs(clean.time-Math.round(2*hz)*dt)<1e-9,'clean driving has no penalty');
    for(const curve of [0,.16,-.16]){
      const gas={...createDrive(),speed:66},coast={...gas};
      for(let i=0;i<Math.round(.6*hz);i++){
        driveStep(gas,dt,0,false,false,curve,2600,true);
        driveStep(coast,dt,0,false,false,curve,2600,false);
      }
      check(gas.speed>=coast.speed-1e-8,'gas never loses to coasting above target');
    }
    // On the throttle bends never slow the car while it steers into them,
    // even from a wide start. Only brake, lifting, drift, nitro and
    // running wide do.
    for(const [curve,steer,offset] of [[.3,1,0],[-.3,-1,0],[.24,1,-4.4],[-.5,-1,3],[.3,1,-3],[-.3,-1,4.4]]){
      const d={...createDrive(),speed:30,offset};
      let lowest=Infinity,slowed=false;
      for(let i=0;i<Math.round(4*hz);i++){
        const before=d.speed;
        driveStep(d,dt,steer,false,false,curve,1e9,true);
        if(d.speed<before-1e-9&&!d.impact)slowed=true;
        lowest=Math.min(lowest,d.speed);
      }
      check(!slowed&&d.speed>54.5&&d.speed<=55+1e-9,'gas holds top speed through bend '+curve+' '+steer);
    }
    // Running wide (no steering, steering against the bend, a bend too
    // sharp to hold) costs a mild 12 m/s at most, never faster than lifting.
    for(const [curve,steer,offset] of [[.3,-1,0],[.24,0,-4.4],[-.5,1,3],[1,0,0],[-.3,0,0]]){
      const d={...createDrive(),speed:30,offset};
      let harsh=false;
      for(let i=0;i<Math.round(4*hz);i++){
        const before=d.speed;
        driveStep(d,dt,steer,false,false,curve,1e9,true);
        if(!d.impact&&before-d.speed>(2.4+.00165*before*before)*dt+1e-9)harsh=true;
      }
      check(!harsh&&d.speed<54&&d.speed>55-12-.1,'running wide costs mild speed '+curve+' '+steer);
    }
    {
      const d={...createDrive(),speed:55,boost:1.65,boostLength:1.65};
      for(let i=0;i<Math.round(1.65*hz);i++)driveStep(d,dt,0,false,false,.2,1e9,true);
      const peak=d.speed;
      for(let i=0;i<Math.round(6*hz);i++)driveStep(d,dt,0,false,false,.2,1e9,true);
      check(peak>58&&d.speed<peak&&d.speed>=55-1e-9&&d.speed<55.5,'after nitro the car settles back to top speed');
    }
    const short=advance(fresh(),.34);
    advance(short,dt,0,false);
    check(short.feedbackTime>0 && short.feedback==='RELEASED TOO EARLY','early release cue');
    advance(short,1.3,0,false);
    check(short.feedbackTime===0,'miss cue clears');
    const long=advance(fresh(),1.53);
    check(long.feedback==='HELD TOO LONG','long drift cue');
    const slow=advance(createDrive(),.08);
    check(slow.feedback==='AT LEAST 69 KM/H','slow drift cue');
    // Holding Space and gas from a standstill: the speed cue must not go stale.
    const launch=advance(createDrive(),.5,0,true,0);
    check(launch.feedbackTime>0&&launch.feedback==='AT LEAST 69 KM/H','slow launch cue');
    for(const t of [2,7]){
      const held=advance(createDrive(),t,0,true,0);
      check(held.speed>=19&&held.feedbackTime>0&&held.feedback==='RELEASE · TRY AGAIN','held spoiled drift says release '+t+' s');
    }
    const relaunch=advance(createDrive(),2,0,true,0);
    advance(relaunch,dt,0,false,0);
    check(relaunch.feedbackTime===0&&!relaunch.boosts,'release clears release cue');
    advance(relaunch,.8,1,true,.18);
    check(relaunch.ready&&relaunch.feedbackTime===0,'re-press charges normally');
    advance(relaunch,dt,0,false,0);
    check(relaunch.boosts===1,'re-press boosts');
    const contrary=advance(fresh(),.3,-1,true,.18);
    check(contrary.feedback==='STEER INTO THE BEND','steering cue');
    const pedal=(gas,brake=false)=>driveStep(manual,dt,0,brake,false,0,2600,gas);
    for(let i=0;i<hz;i++)pedal(false);
    check(!manual.speed&&!manual.s&&!manual.time,'standing start');
    for(let i=0;i<hz*2;i++)pedal(true);
    check(manual.speed>25,'throttle');
    const before=manual.speed;
    for(let i=0;i<hz;i++)pedal(false);
    check(manual.speed<before&&manual.speed>20,'coasting');
    const roll=manual.speed;
    manual.boost=1.65;
    for(let i=0;i<hz;i++)pedal(false);
    check(manual.speed>roll+10,'nitro without throttle');
    pedal(true,true);
    check(!manual.boost&&manual.speed<roll+22,'brake wins');
    for(let i=0;i<hz*24;i++)pedal(false);
    check(!manual.speed,'coast to rest');
    const spam = fresh();
    for (let i = 0; i < 12; i++) {
      advance(spam, .1);
      advance(spam, .04, 1, false);
    }
    check(!spam.boosts, 'button spam');

    // Jumps over a test ramp like the game's lane ramps: 15 m long, a 1.25 m
    // lip at s 100 after a 3 m straight, full width, on flat road.
    const lip=(x,len,top)=>{const c=len-3,m=top/(c/2+3);return x<=0||x>len?0:x<c?m*x*x/(2*c):m*(x-c/2)};
    const ramp=s=>lip(s-85,15,1.25);
    // Drives from s 60 until it lands (gas, 55 m/s; pad keeps nitro speed).
    function jump(speed,rate=hz,keys=()=>[0,false,false,0]){
      const d={...createDrive(),speed,s:60,pad:speed>60?9:0},step=1/rate;
      let from=null,apex=0;
      for(let i=0;i<8*rate;i++){
        const was=d.air,[steer,brake,hand,k]=keys(d);
        driveStep(d,step,steer,brake,hand,k,1e9,!brake,ramp);
        if(d.air&&!was)from=d.s;
        apex=Math.max(apex,d.y);
        if(was&&!d.air)return {d,from,apex,time:d.airTime,length:d.s-100};
      }
      return {d,from,apex,time:Infinity,length:Infinity};
    }
    for(const [speed,time,height,length] of [[55,[1.25,1.5],[3,4.2],[65,85]],[73,[1.5,1.8],[4.2,5.2],[100,130]]]){
      const j=jump(speed),ref=jump(speed,240);
      check(j.from>100&&j.from<=100+speed/hz+1e-9,'ramp launches at the lip '+speed);
      check(j.time>time[0]&&j.time<time[1]&&j.apex>height[0]&&j.apex<height[1]&&j.length>length[0]&&j.length<length[1],
        'flight at '+speed+': '+j.time.toFixed(2)+' s, '+j.apex.toFixed(2)+' m up, '+j.length.toFixed(1)+' m');
      check(Math.abs(j.time-ref.time)<=2.2/hz&&Math.abs(j.length-ref.length)<=speed*2.2/hz&&Math.abs(j.apex-ref.apex)<.1,'flight independent of frame rate '+speed);
      check(!j.d.air&&j.d.y===0&&j.d.vy===0&&j.d.landing>.6&&j.d.speed===speed,'landing resets the air state '+speed);
      for(let i=0;i<hz;i++)driveStep(j.d,dt,0,false,false,0,1e9,true,ramp);
      check(j.d.landing===0&&j.d.y===0&&!j.d.air&&Math.abs(j.d.airTime-j.time)<1e-9,'landing impulse fades, air time kept '+speed);
    }
    // A drift held over the lip ends quietly; none starts or charges in the air.
    {
      let flying=0,quiet=true,charging=false;
      const j=jump(55,hz,d=>{
        if(d.air){flying++;quiet=quiet&&!d.drifting&&!d.charge&&!d.ready&&!d.miss&&!d.feedbackTime}
        else charging=d.drifting&&d.charge>0;
        // Hold the drift into a bend up to and over the lip, release mid-air.
        return [.4,false,!d.air||flying<.4*hz,.18]
      });
      check(charging&&quiet&&flying>hz&&!j.d.boosts&&!j.d.boost,'no drift, charge, cue or boost in the air');
    }
    // In the air only the steering trims (no assist, no bend push, no
    // throttle or brake); the rails hold without contact.
    {
      const lateral=(air,steer,k=0)=>{
        const d={...createDrive(),speed:50,offset:0,air,y:air?50:0,vy:0};
        for(let i=0;i<Math.round(.5*hz);i++)driveStep(d,dt,steer,false,false,k,1e9,true,air?ramp:undefined);
        return d
      };
      const up=lateral(true,1),down=lateral(false,1);
      check(up.offset>.1&&up.offset<.45*down.offset,'reduced steering in the air '+up.offset.toFixed(2)+' / '+down.offset.toFixed(2));
      check(lateral(true,0,.3).offset===0,'no bend push or assist in the air');
      const coast={...createDrive(),speed:50,air:true,y:50,pad:1};
      for(let i=0;i<Math.round(.5*hz);i++)driveStep(coast,dt,0,i%2===0,false,0,1e9,false,ramp);
      check(coast.speed===50&&Math.abs(coast.pad-(1-Math.round(.5*hz)*dt))<1e-9,'air keeps speed, pad counts down');
      const rail={...createDrive(),speed:40,offset:5.3,lateral:12,air:true,y:50};
      driveStep(rail,dt,1,false,false,0,1e9,true,ramp);
      check(rail.offset<=5.48&&!rail.contact&&!rail.impact&&rail.time===dt,'rails hold in the air without contact');
    }
    // Pads: nitro-like speed, apart from drift nitro.
    {
      const pad={...createDrive(),speed:55,pad:1.4},control={...createDrive(),speed:55};
      for(let i=0;i<hz;i++){driveStep(pad,dt,0,false,false,0,1e9,true);driveStep(control,dt,0,false,false,0,1e9,true)}
      check(pad.speed>control.speed+8&&!pad.boost&&!pad.boosts,'pad boost raises speed, not a drift boost');
      const during=advance({...fresh(),pad:1.4},.8);
      advance(during,dt,0,false,0);
      check(during.boosts===1&&during.boost>0,'pad does not spoil a drift');
      const mid=advance(fresh(),.4);mid.pad=1.4;advance(mid,.4);advance(mid,dt,0,false,0);
      check(mid.boosts===1,'pad mid-drift does not spoil it');
      const stop={...createDrive(),speed:55,pad:1.4};
      driveStep(stop,dt,0,true,false,0,1e9,false);
      check(stop.pad===0,'brake cancels a pad boost');
    }
    // Walls: a 3.2 m box (a bus roof) is landed on only from above.
    {
      const roof=(s,o)=>s>=100&&s<112&&Math.abs(o-2.15)<1.3?3.2:0;
      const ride=d=>{let max=0,landed=false;for(let i=0;i<2*hz;i++){const was=d.air;driveStep(d,dt,0,false,false,0,1e9,true,roof);if(was&&!d.air&&d.y===3.2)landed=true;max=Math.max(max,d.y)}return {max,landed}};
      check(ride({...createDrive(),speed:40,s:80}).max===0,'no snapping up a wall');
      check(ride({...createDrive(),speed:20,s:96,air:true,y:5}).landed,'lands on a roof from above');
      const low=ride({...createDrive(),speed:30,s:95,air:true,y:2.5,vy:2});
      check(!low.landed&&low.max<3.2,'no landing on a roof from below');
      const side={...createDrive(),speed:20,s:100,offset:3.7};let inside=false;
      for(let i=0;i<.5*hz;i++){driveStep(side,dt,-1,false,false,0,1e9,true,roof);if(side.s<112&&side.offset<3.45)inside=true}
      check(!inside&&side.y===0,'side wall keeps the car out');
    }
    // Without a ground the car never leaves the road, and a flat ground
    // changes nothing.
    {
      const script=(d,ground)=>{
        for(let i=0;i<Math.round(6*hz);i++){
          const t=i/hz;
          driveStep(d,dt,t<2?1:t<3?-1:0,t>4.5&&t<4.7,t>.5&&t<1.3||t>3&&t<3.2,t<2?.2:-.1,1e9,t<5,ground);
          if(i===Math.round(2.5*hz))d.offset=5.6;
        }
        return d
      };
      const plain=script({...createDrive(),speed:30}),flat=script({...createDrive(),speed:30},()=>0);
      check(JSON.stringify(plain)===JSON.stringify(flat)&&plain.boosts===1,'flat ground changes nothing');
      check(plain.y===0&&plain.vy===0&&!plain.air&&!plain.airTime&&!plain.landing,'no ground, no flight');
    }
    for(const [k,grade] of [[.18,'GOOD'],[.12,'GREAT'],[.08,'PERFECT']]){
      const d=fresh();advance(d,.7);
      const forecast=exitBoost(d.peak,k);
      advance(d,dt,1,false,k);
      check(d.boostLength===forecast&&d.grade===grade,'exit forecast '+grade);
      check(d.perfect===Number(grade==='PERFECT')&&d.longest===Number(grade!=='GOOD'),'chain '+grade);
    }
  }
  return passed;
}
console.log(testDrift()+' checks');
