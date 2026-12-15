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
  }
  return passed;
}
console.log(testDrift()+' checks');
