// Run immediately after drive.js in the same JavaScript scope.
// Throws with a scenario name on failure. No DOM, WebGL or dependencies.
function testDrift() {
  let passed = 0;
  const {top,nitro}=handling.coupe;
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
      const gas={...createDrive(),speed:top+11},coast={...gas};
      for(let i=0;i<Math.round(.6*hz);i++){
        driveStep(gas,dt,0,false,false,curve,2600,true);
        driveStep(coast,dt,0,false,false,curve,2600,false);
      }
      check(gas.speed>=coast.speed-1e-8,'gas never loses to coasting above target');
    }
    // At the pace of a bend the car holds it on the throttle while it steers in, even
    // from a wide start, and speeds up no further than the tyres can take.
    for(const [curve,steer,offset] of [[.3,1,0],[-.3,-1,0],[.24,1,-3],[-.5,-1,3],[.3,1,-3],[-.3,-1,4.4]]){
      const pace=bendPace(curve),d={...createDrive(),speed:.94*pace,offset};
      let slowed=false;
      for(let i=0;i<Math.round(6*hz);i++){
        const before=d.speed;
        driveStep(d,dt,steer,false,false,curve,1e9,true);
        if(d.speed<before-1e-9&&!d.impact)slowed=true;
      }
      check(!slowed&&!d.wrecks&&d.speed>.94*pace-1e-9&&d.speed<pace,'gas holds the pace of bend '+curve+' '+steer+': '+(d.speed/pace).toFixed(3));
    }
    // Running wide (no steering, steering against the bend) costs a mild 12 m/s at
    // most, never faster than lifting, and at that pace it is no crash.
    for(const [curve,steer,offset] of [[.3,-1,0],[.24,0,-4.4],[-.5,1,3],[1,0,0],[-.3,0,0]]){
      const pace=bendPace(curve),d={...createDrive(),speed:.8*pace,offset},held={...d};
      let harsh=false;
      for(let i=0;i<Math.round(6*hz);i++){
        const before=d.speed;
        driveStep(d,dt,steer,false,false,curve,1e9,true);
        driveStep(held,dt,Math.sign(curve),false,false,curve,1e9,true);
        if(!d.impact&&before-d.speed>(2.4+.00165*before*before)*dt+1e-9)harsh=true;
      }
      check(!harsh&&!d.wrecks&&d.speed<=held.speed&&d.speed>.8*pace-12,'running wide costs mild speed '+curve+' '+steer+': '+d.speed.toFixed(1)+' of '+pace.toFixed(1));
    }
    // Too fast for a bend without a drift is a crash against the outer wall, whatever the wheel does.
    // The clock runs on, and the car is back in its lane at that place, at a standstill.
    for(const [curve,steer] of [[.3,1],[-.3,-1],[.48,1],[-.25,-1],[.25,0]]){
      const d={...createDrive(),speed:1.45*bendPace(curve),drifting:true};
      let steps=0;while(!d.wreck&&steps<3*hz){driveStep(d,dt,steer,false,false,curve,1e9,true);steps++}
      check(d.wrecks===1&&d.offset*curve<0&&!d.speed&&!d.boost&&d.feedback==='DRIFT THROUGH BENDS','too fast for bend '+curve+' '+steer);
      check(Math.abs(d.time-steps*dt)<1e-9,'a crash takes no penalty time besides');
      const s=d.s;let still=0;while(d.wreck&&still<3*hz){driveStep(d,dt,steer,false,true,curve,1e9,true);still++}
      check(Math.abs(still*dt-WRECK)<=dt+1e-9&&d.s===s&&!d.speed&&Math.abs(d.offset-2.15)<1e-9,'back on the road after '+(still*dt).toFixed(2)+' s');
      for(let i=0;i<2*hz;i++)driveStep(d,dt,steer,false,false,curve*.2,1e9,true);
      check(d.speed>25&&d.wrecks===1,'drives on after a crash: '+d.speed.toFixed(1));
    }
    // Whoever drifts never has to brake: held or let go for nitro, any car takes any bend
    // at any speed.
    {
      for(const [car,h] of Object.entries(handling))for(const curve of [.25,-.36,.5]){
        const d={...createDrive(car),speed:h.top+h.nitro},side=Math.sign(curve);
        for(let i=0;i<4*hz;i++)driveStep(d,dt,d.offset*side<1.5?side:0,false,true,curve,1e9,true);
        check(!d.wrecks&&d.speed>h.top-8,car+' drifts through bend '+curve+': '+d.wrecks+' crashes, '+d.speed.toFixed(1)+' m/s');
      }
      // Nitro lost to the rail or used up in the next bend: half a second is enough to
      // start another drift.
      for(const [car,h] of Object.entries(handling)){
        const ride=late=>{
          const d={...createDrive(car),speed:h.top,peak:.3,through:THROUGH};
          for(let i=0;i<3*hz;i++)driveStep(d,dt,d.offset>-1.5?-1:0,false,i*dt>late,-.32,1e9,true);
          return d.wrecks;
        };
        check(!ride(.45)&&ride(9),car+' drifts on after its nitro');
      }
      const bend=s=>s>150&&s<330?.33*Math.sin(Math.PI*(s-150)/180):0;
      const ride=(drifts,late=0)=>{
        const d={...createDrive(),speed:top};let hold=0,done=false;
        while(d.s<500&&d.time<20){
          const k=bend(d.s),into=k>.1?1:0;
          if(d.ready&&(k<.6*d.peak||d.hold>1.25))done=true;
          hold=into&&drifts&&!done?hold+dt:0;
          driveStep(d,dt,into&&d.offset<1.5?1:0,false,hold>late,k,1e9,true);
        }
        return d;
      };
      const good=ride(true),slow=ride(true,.45),none=ride(false);
      check(!good.wrecks&&good.boosts===1&&!slow.wrecks,'a drift at full gas, also a late one: '+good.wrecks+' and '+slow.wrecks+' crashes, '+good.boosts+' nitro');
      check(none.wrecks===1&&good.time<none.time-3,'without a drift it is the wall: '+good.time.toFixed(2)+' and '+none.time.toFixed(2)+' s');
      check(bendPace(.3,'coupe',.15)>bendPace(.3)&&bendPace(.3,'coupe',-.15)<bendPace(.3)&&bendPace(-.3,'coupe',-.15)>bendPace(.3),'a road that leans in takes more');
    }
    {
      const d={...createDrive(),speed:top,boost:1.65,boostLength:1.65};
      for(let i=0;i<Math.round(1.65*hz);i++)driveStep(d,dt,0,false,false,.05,1e9,true);
      const peak=d.speed;
      for(let i=0;i<Math.round(6*hz);i++)driveStep(d,dt,0,false,false,.05,1e9,true);
      check(peak>top+8&&d.speed<peak&&d.speed>=top-1e-9&&d.speed<top+.5,'after nitro the car settles back to top speed');
    }
    // Quick to 100 km/h, then every 50 km/h more takes longer, the last by far: a straight
    // keeps pulling. What a boost gave stays a while.
    {
      const d=createDrive(),after=s=>{for(let i=0;i<Math.round(s*hz);i++)driveStep(d,dt,0,false,false,0,1e9,true);return d.speed};
      const took=[100,150,200,250].map(v=>{const from=d.time;while(d.speed<v/3.6&&d.time<30)after(dt);return d.time-from});
      check(took[0]<1.75&&took[1]>1&&took[1]<1.3&&took[2]>1.8&&took[2]<2.4&&took[3]>4.5&&took[3]<6.5,'100, 150, 200 and 250 km/h after '+took.map(t=>t.toFixed(2)));
      check(after(6)>top-.1,'reaches its top speed');
      d.pad=1.4;const boosted=after(1.4),later=after(1.5);
      check(boosted>top+12&&later>top+6&&after(4)<top+.5,'a boost ebbs away: '+boosted.toFixed(1)+' then '+later.toFixed(1));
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
    check(manual.speed>30,'throttle');
    const before=manual.speed;
    for(let i=0;i<hz;i++)pedal(false);
    check(manual.speed<before&&manual.speed>20,'coasting');
    const roll=manual.speed;
    manual.boost=1.65;
    for(let i=0;i<hz;i++)pedal(false);
    check(manual.speed>roll+10,'nitro without throttle');
    const boosted=manual.speed;
    pedal(true,true);
    check(!manual.boost&&manual.speed<boosted,'brake wins');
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
    // Drives from s 60 until it lands (gas, top speed; pad keeps nitro speed).
    function jump(speed,rate=hz,keys=()=>[0,false,false,0]){
      const d={...createDrive(),speed,s:60,pad:speed>top?9:0},step=1/rate;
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
    for(const [speed,time,height,length] of [[top,[1.25,1.5],[3.6,4.8],[85,105]],[top+nitro,[1.4,1.65],[4.2,5.4],[125,145]]]){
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
      const j=jump(top,hz,d=>{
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
      const pad={...createDrive(),speed:top,pad:1.4},control={...createDrive(),speed:top};
      for(let i=0;i<hz;i++){driveStep(pad,dt,0,false,false,0,1e9,true);driveStep(control,dt,0,false,false,0,1e9,true)}
      check(pad.speed>control.speed+8&&!pad.boost&&!pad.boosts,'pad boost raises speed, not a drift boost');
      const during=advance({...fresh(),pad:1.4},.8);
      advance(during,dt,0,false,0);
      check(during.boosts===1&&during.boost>0,'pad does not spoil a drift');
      const mid=advance(fresh(),.4);mid.pad=1.4;advance(mid,.4);advance(mid,dt,0,false,0);
      check(mid.boosts===1,'pad mid-drift does not spoil it');
      const stop={...createDrive(),speed:top,pad:1.4};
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
    // Roads of other shapes. go() drives on gas for some seconds along a road
    // that is the same all the way, or road(s) and curve(s).
    const lies=(road,extra)=>({...plainRoad,...road,...extra});
    function go(d,seconds,road,curve=0,steer=0,rate=hz,gas=true){
      let slowest=Infinity,fair=true;const begun=d.time;
      for(let i=0;i<Math.round(seconds*rate);i++){
        const r=typeof road==='function'?road(d.s):road;
        driveStep(d,1/rate,steer,false,false,typeof curve==='function'?curve(d.s):curve,1e9,gas,undefined,r);
        slowest=Math.min(slowest,d.speed);
        const reach=1.13*Math.cos(d.slip)+2.25*Math.abs(Math.sin(d.slip));
        fair=fair&&Math.abs(d.offset)+reach<=.1+r.half+(d.offset<0?r.left:r.right)+1e-6;
      }
      return {d,slowest,fair,hits:Math.round((d.time-begun-Math.round(seconds*rate)/rate)*2)};
    }
    const at=extra=>({...createDrive(),speed:top,...extra});
    // The coupé drives as it did when bends first asked for a drift. These places,
    // speeds and times come from that version: a minute of bends with drifts and their
    // boosts, coasting, braking, the rail, a crash without a drift and ramps, at the game's own 100 Hz.
    if(hz===100){
      const d=createDrive(),went=[];let held=0;
      for(let i=1;i<=6000;i++){
        const t=i/100,k=.3*Math.sin(t*.9),steer=t%13>11?1:Math.abs(k)>.1?Math.sign(k):0;
        held=Math.abs(k)>.1?held+.01:0;
        driveStep(d,.01,steer,t%17>16.5,held>0&&held<1.1&&t<42,k,1e9,t%11<9.5,s=>s%600>585?(s%600-585)/12:0);
        if(i%1000===0)went.push(d.s,d.speed,d.time,d.offset,d.lateral);
      }
      const before=[548.649682,78.54988,10,3.003382,2.089093,943.794756,73.740459,20.5,-1.491063,-1.723651,
        1436.595187,33.423451,31,3.194521,0.840404,2001.718942,70.33011,41,1.70125,-4.243391,
        2290.016865,54.805409,51,-1.292718,-0.476987,2792.758658,58.778589,61,-0.693358,-0.265987];
      check(d.boosts===6&&d.wrecks===3&&d.airTime>.7&&went.every((v,i)=>Math.abs(v-before[i])<2e-6),'the coupé drives as before: '+went.map(v=>v.toFixed(6)));
    }
    // And that is what a plain road is, given or not.
    {
      const old=at(),now=at();
      for(let i=0;i<3*hz;i++){const a=[dt,i<hz?1:-1,false,i>hz/2&&i<hz,i<hz?.2:-.2,1e9,true];driveStep(old,...a);driveStep(now,...a,undefined,lies())}
      check(JSON.stringify(old)===JSON.stringify(now),'a plain road changes nothing');
    }
    // On gas alone, from 9 to 18 m wide: from a standstill, through bends both
    // ways, and out of the rail, the car never gets stuck nor off its road.
    for(let width=9;width<=18;width+=1.5){
      const r=lies({half:width/2}),bends=s=>.1*Math.sin(s/60);
      const start=go(createDrive(),6,r),ride=go({...start.d},20,r,bends),sharp=go({...start.d},60,r,s=>2.5*bends(s));
      check(sharp.fair&&sharp.d.wrecks>2&&sharp.d.s>1200,'gets on after every crash on '+width+' m: '+sharp.d.s.toFixed(0)+' m, '+sharp.d.wrecks+' crashes');
      check(start.d.speed>50&&ride.slowest>42&&!ride.hits&&ride.fair,'gas only on '+width+' m: '+ride.slowest.toFixed(1)+' m/s, '+ride.hits+' hits');
      const lane=go(at({offset:0}),15,r).d.offset;
      check(Math.abs(lane-2.15*width/14)<.05,'keeps its lane on '+width+' m: '+lane.toFixed(2));
      for(const side of [-1,1]){
        const hit=go(at({offset:side*(width/2-1),lateral:side*12}),.5,r,0,side);
        const after=go(hit.d,3,r);
        check(hit.hits===1&&hit.fair&&after.d.speed>50&&!after.hits,'out of the rail on '+width+' m');
      }
    }
    // A road that narrows moves a car in the outer lane over in time.
    {
      const taper=s=>lies({half:7-2.5*Math.min(1,Math.max(0,(s-60)/50))});
      const j=go(at({offset:4.7}),3,taper);
      check(!j.hits&&j.fair&&j.d.speed>top-1,'narrows from 14 to 9 m over 50 m');
    }
    // Banked bends: a hairpin too sharp for a level road holds, hands off or
    // not, at the same speed. The bank never pulls the car in, nor on a straight.
    for(const side of [-1,1]){
      const bank=lies({tilt:side*.2}),level=lies();
      const fast=bendPace(.8,'coupe',.2)*.95,slow=()=>at({speed:45});
      const flat=go(at({speed:fast}),4,level,side*.8,side),held=go(at({speed:fast}),4,bank,side*.8,side);
      check(!held.hits&&!held.d.wrecks&&held.slowest>fast-.5&&flat.d.wrecks>0,'banked hairpin holds: '+held.slowest.toFixed(1)+' m/s, level '+flat.d.wrecks+' crashes');
      const loose=go(at({speed:.95*bendPace(.5,'coupe',.2)}),4,bank,side*.5);
      check(!loose.hits&&!loose.d.wrecks,'banked hairpin without steering: '+loose.hits+' hits');
      const wrong=go(slow(),12,lies({tilt:-side*.2}),side*.14),mild=go(slow(),12,level,side*.14),kind=go(slow(),12,bank,side*.14);
      check(side*(mild.d.offset-wrong.d.offset)>.5&&side*(kind.d.offset-mild.d.offset)>.5,'leaning in helps, leaning out does not');
      check(Math.abs(kind.d.offset-(2.15-.95*.14/.24))<.05,'a bank never pulls the car in: '+kind.d.offset.toFixed(2));
      check(JSON.stringify(go(at(),2,bank).d)===JSON.stringify(go(at(),2,level).d),'no pull on a straight');
    }
    // Hills: slower up, faster down, off the line on both, and a parked or
    // braking car stays put. Lifting never beats the throttle.
    {
      const [down,flat,up]=[-.2,0,.2].map(slope=>go(at(),6,lies({slope})).d.speed);
      check(up>top-10&&up<top-6&&flat===top&&down>top+6&&down<top+10,'top speed up '+up.toFixed(1)+', down '+down.toFixed(1));
      check(go(createDrive(),5,lies({slope:.2})).d.speed>40,'pulls away uphill');
      for(const slope of [-.2,.2]){
        const r=lies({slope});
        check(go(createDrive(),2,r,0,0,hz,false).d.speed===0,'parked on '+slope);
        const stop=at();for(let i=0;i<5*hz;i++)driveStep(stop,dt,0,true,false,0,1e9,false,undefined,r);
        check(stop.speed===0,'brakes to a halt on '+slope);
        check(go(at({speed:top+15}),2,r).d.speed>=go(at({speed:top+15}),2,r,0,0,hz,false).d.speed,'gas beats coasting on '+slope);
      }
    }
    // A soft shoulder: room to run wide that costs speed, not time. The rail
    // is at its far edge.
    {
      const r=lies({right:3}),on=go(at({offset:7.6}),1,r,0,1);
      check(!on.hits&&on.d.speed<top-6&&on.d.speed>top-20,'gravel slows: '+on.d.speed.toFixed(1)+' m/s');
      check(go(at({offset:7.6}),1,lies({half:10}),0,1).d.speed===top,'asphalt there does not');
      check(go(at({offset:7.6}),1,lies({right:3,paved:true}),0,1).d.speed===top,'nor does a shoulder that is paved, as where a side road leaves');
      check(go(at({offset:7.6}),4,r).d.speed>top-2,'back on the road by itself');
      const far=go(at({offset:8,lateral:14}),.5,r,0,1),near=go(at({offset:-5,lateral:-14}),.5,r,0,-1);
      check(far.hits===1&&far.fair&&near.hits===1&&near.fair,'a rail behind the gravel, and on the other side at the road');
    }
    // The same ride at any frame rate, over every shape in turn.
    {
      const wave=(s,a,b)=>a<s&&s<b?Math.sin(Math.PI*(s-a)/(b-a))**2:0;
      const curve=s=>.16*wave(s,100,350)-.16*wave(s,400,650)+.1*wave(s,800,1000);
      const road=s=>lies({half:7-2.5*wave(s,50,450)+2*wave(s,450,900),tilt:.2*wave(s,100,350)-.2*wave(s,400,650),
        slope:.18*wave(s,300,700)-.18*wave(s,700,1100),left:2*wave(s,700,1100)});
      const ride=rate=>go(at(),22,road,curve,0,rate),j=ride(hz),ref=ride(240);
      check(!j.hits&&!ref.hits&&j.fair&&Math.abs(j.d.s-ref.d.s)<4&&Math.abs(j.d.speed-ref.d.speed)<.1&&Math.abs(j.d.offset-ref.d.offset)<.1,
        'every shape at any frame rate: '+(j.d.s-ref.d.s).toFixed(2)+' m apart');
    }
    for(const [k,grade] of [[.18,'GOOD'],[.12,'GREAT'],[.08,'PERFECT']]){
      const d=fresh();advance(d,.7);
      const forecast=exitBoost(d.peak,k);
      advance(d,dt,1,false,k);
      check(d.boostLength===forecast&&d.grade===grade,'exit forecast '+grade);
      check(d.perfect===Number(grade==='PERFECT')&&d.longest===Number(grade!=='GOOD'),'chain '+grade);
    }
  }
  // The other cars: the same rules with another character each. All of them reach
  // their own top speed, take a bend with steering alone, and drift for nitro.
  {
    const check=(ok,name)=>{if(!ok)throw Error(name);passed++},cars=Object.keys(handling),ride=(car,seconds,script,hz=100,from={})=>{
      const d=Object.assign(createDrive(car),from);let hits=0;
      for(let i=0;i<Math.round(seconds*hz);i++){const p=d.time,at=script(d,i/hz);driveStep(d,1/hz,at.steer||0,!!at.brake,!!at.hand,at.k||0,1e9,at.gas!==false,undefined,at.road);if(d.time-p>.3)hits++}
      return {d,hits}
    };
    const same=JSON.stringify(ride('coupe',20,(d,t)=>({steer:t%4<1?1:0,k:t%4<1?.3:0,hand:t%4<.7})).d);
    const plain=createDrive();for(let i=0;i<2000;i++){const t=i/100;driveStep(plain,.01,t%4<1?1:0,false,t%4<.7,t%4<1?.3:0,1e9,true)}
    check(same===JSON.stringify(plain),'the coupé is the car without a name');
    const tops={},launch={},charged={},gravel={},wide={};
    for(const car of cars){
      const h=handling[car];
      tops[car]=ride(car,20,()=>({})).d.speed;
      check(Math.abs(tops[car]-h.top)<.1,car+' tops out at '+tops[car].toFixed(1));
      check(ride(car,2.5,()=>({}),100,{speed:h.top,boost:3}).d.speed>h.top+h.nitro-1,car+': nitro');
      launch[car]=ride(car,2,()=>({})).d.speed;
      check(launch[car]>=26,car+' pulls away: '+launch[car].toFixed(1)+' m/s after 2 s');
      for(const side of [-1,1])for(const k of [.12,.2,.3]){
        const pace=Math.min(h.top,bendPace(k,car)),bend=ride(car,4,d=>({steer:Math.sign(k*side)*(d.offset*side<2),k:k*side}),100,{speed:.95*pace});
        check(!bend.hits&&!bend.d.wrecks&&bend.d.speed>.9*pace,car+' takes a bend of '+k*side+' by steering: '+bend.hits+' hits, '+bend.d.speed.toFixed(1)+' m/s')
      }
      const loose=ride(car,12,()=>({}),100,{speed:h.top,offset:-3});
      check(!loose.hits&&Math.abs(loose.d.offset-2.15)<.2,car+' finds its lane by itself');
      let ready=0;const drift=hz=>{ready=0;return ride(car,1.6,(d,t)=>{if(d.ready&&!ready)ready=t;return {steer:t<1?1:0,k:t<1?.26:.02,hand:t<1}},hz,{speed:46,offset:-1}).d};
      const {boosts,s,speed}=drift(100);charged[car]=ready;
      check(boosts===1&&ready>.1&&ready<.8,car+' drifts for nitro: ready after '+ready.toFixed(2)+' s');
      for(const hz of [30,60,240]){const d=drift(hz);check(d.boosts===1&&Math.abs(d.s-s)<2&&Math.abs(d.speed-speed)<1.5,car+' drifts the same at '+hz+' Hz: '+(d.s-s).toFixed(2)+' m, '+(d.speed-speed).toFixed(2)+' m/s')}
      gravel[car]=h.top-ride(car,1,()=>({steer:1,road:{half:7,left:0,right:3,tilt:0,slope:0}}),100,{speed:h.top,offset:7.6}).d.speed;
wide[car]=Math.max(...[.3,.5,.7].map(t=>Math.abs(ride(car,t,()=>({steer:-1,k:-.05,hand:true}),100,{speed:46,offset:4}).d.lateral)));
    }
    const best=(of,low)=>cars.reduce((a,b)=>(low?of[b]<of[a]:of[b]>of[a])?b:a);
    check(best(tops)==='hyper'&&best(launch)==='hyper','the hypercar is the fastest');
    check(best(charged,true)==='hatch','the hatchback has its nitro first: '+JSON.stringify(charged));
    check(best(gravel,true)==='rally'&&gravel.rally<gravel.coupe/2,'the rally car minds gravel least: '+JSON.stringify(gravel));
    check(best(wide)==='cabrio','the roadster slides widest: '+JSON.stringify(wide));
    check(new Set(cars.map(c=>JSON.stringify(handling[c]))).size===cars.length,'every car drives differently');
    // Parts from the garage. Without any the car is the stock one itself; each part helps
    // in what it is for, more at every level, and never makes a car lose a bend.
    const none={engine:0,nitro:0,tyres:0,drift:0};
    for(const car of cars){
      check(tuned(car)===handling[car]&&tuned(car,null)===handling[car]&&tuned(car,none)===handling[car]&&createDrive(car).tune===handling[car],car+' without parts is the stock car');
      const gains={engine:p=>tuned(car,p).top,nitro:p=>tuned(car,p).nitro,tyres:p=>bendPace(.3,tuned(car,p)),drift:p=>tuned(car,p).charge};
      for(const [part,of] of Object.entries(gains))for(let n=1;n<=3;n++)check(of({...none,[part]:n})>of({...none,[part]:n-1}),car+': '+part+' '+n);
      const full={engine:3,nitro:3,tyres:3,drift:3},h=tuned(car,full),run=(parts,hz=100)=>{
        const d=createDrive(car,parts);
        for(let i=0;i<20*hz;i++){const t=i/hz%5,bend=t>2&&t<3.2;driveStep(d,1/hz,bend&&d.offset<2?1:0,false,bend&&t<2.9,bend?.26:.02,1e9,true)}
        return d
      };
      const stock=run(),fast=run(full);
      check(!stock.wrecks&&!fast.wrecks&&fast.s>stock.s*1.01&&fast.s<stock.s*1.15,car+' with every part gets '+(100*fast.s/stock.s-100).toFixed(1)+'% further');
      for(const hz of [30,60,240])check(Math.abs(run(full,hz).s/fast.s-1)<.03,car+' with every part at '+hz+' Hz');
      check(h.top<=handling[car].top*1.05&&h.steer>=handling[car].steer&&h.push<=handling[car].push,car+' stays the same kind of car')
    }
  }
  return passed;
}
console.log(testDrift()+' checks');
