// Low-poly traffic. Bake solid parts into a single draw per moving joint.
// The soft dark under all traffic (graphics.js sets how dark).
const underShade=new T.MeshBasicMaterial({map:spriteTex,color:0x05030a,transparent:true,depthWrite:false});
function trafficParts(){
  const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,14,10);
  const shaded=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.42,metalness:.05});
  const bright=new T.MeshBasicMaterial({vertexColors:true});
  const groups=new Map();
  function add(parent,geo,col,x,y,z,w,h,d,rx=0,ry=0,rz=0,lit=false){
    if(!groups.has(parent))groups.set(parent,[[],[]]);
    const pool=groups.get(parent)[Number(lit)];
    const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(w,h,d));
    const a=geo.attributes.position,p=new T.Vector3(),c=new T.Color(col);
    for(let i=0;i<(geo.index?geo.index.count:a.count);i++){
      p.fromBufferAttribute(a,geo.index?geo.index.getX(i):i).applyMatrix4(m);
      pool.push(p.x,p.y,p.z,c.r,c.g,c.b)
    }
  }
  function finish(){
    for(const [parent,layers] of groups)layers.forEach((v,i)=>{
      if(!v.length)return;
      const data=new T.InterleavedBuffer(new Float32Array(v),6),g=new T.BufferGeometry();
      g.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0));
      g.setAttribute('color',new T.InterleavedBufferAttribute(data,3,3));
      g.computeVertexNormals();
      const m=new T.Mesh(g,i?bright:shaded);m.castShadow=!i;parent.add(m)
    })
  }
  function shadow(root,w,d){
    const spot=new T.Mesh(new T.PlaneGeometry(w,d),underShade);
    spot.rotation.x=-Math.PI/2;spot.position.y=.045;root.add(spot)
  }
  return {add,finish,shadow,box:(...a)=>add(a.shift(),cube,...a),oval:(...a)=>add(a.shift(),sphere,...a)}
}

function makeOncoming(){
  const root=new T.Group(),{add,box,oval,finish,shadow}=trafficParts();
  const ochre=0xff9525,lemon=0xffcb53,ink=0x17142a,steel=0xa393ac,glass=0x292142;
  shadow(root,3.8,6.7);
  box(root,ink,0,.32,0,1.82,.35,4.14);
  box(root,ochre,0,.63,0,1.90,.54,4.12);
  box(root,lemon,0,.915,1.38,1.86,.13,1.32,.058);
  box(root,glass,0,1.13,-.41,1.69,.55,1.82);
  box(root,glass,0,1.13,.584,1.62,.65,.26,.67);
  box(root,glass,0,1.15,-1.45,1.61,.62,.34,-.53);
  box(root,lemon,0,1.445,-.47,1.73,.107,1.88);
  box(root,ink,0,1.428,-1.484,1.75,.06,.23);
  box(root,ink,0,.68,2.073,1.83,.248,.055);
  box(root,ink,0,.25,2.083,1.91,.083,.132);
  box(root,ink,0,.421,2.067,1.03,.168,.099);
  box(root,0xffdb9c,0,.421,2.122,.41,.122,.01);
  box(root,steel,0,.68,2.113,.14,.072,.02);
  const wheel=new T.CylinderGeometry(1,1,1,18);
  for(const side of [-1,1]){
    box(root,ochre,side*.838,1.15,.585,.082,.756,.072,.675);
    box(root,lemon,side*.829,1.15,-1.443,.089,.69,.169,-.52);
    box(root,ink,side*.847,1.13,-.33,.038,.52,.094);
    box(root,ochre,side*.971,1.046,.493,.215,.11,.195);
    box(root,ink,side*.95,.407,0,.023,.052,3.96);
    box(root,0xff333c,side*.647,.674,-2.083,.478,.132,.068,0,0,0,true);
    for(const z of [-1.34,1.37]){
      for(const [r,len,c] of [[.346,.222,0x141020],[.24,.23,steel],[.167,.24,ink],[.093,.245,lemon]])
        add(root,wheel,c,side*.864,.346,z,r,len,r,0,0,Math.PI/2)
    }
    box(root,0xfff8cd,side*.634,.71,2.115,.435,.115,.039,0,0,0,true);
    box(root,0xffae35,side*.795,.399,2.084,.173,.055,.022,0,0,0,true);
    flare(root,new T.Vector3(side*.634,.713,2.16),2.29,0xffde9d,.97);
    const pool=new T.Mesh(new T.PlaneGeometry(3.75,9),new T.MeshBasicMaterial({
      map:spriteTex,color:0xffcb83,transparent:true,opacity:.45,blending:T.AdditiveBlending,depthWrite:false
    }));
    pool.rotation.x=-Math.PI/2;pool.position.set(side*.68,.066,4.5);root.add(pool)
  }
  finish();return root
}

function makeWalker(){
  const root=new T.Group(),torso=new T.Group(),{add,box,oval,finish,shadow}=trafficParts();
  shadow(root,1.3,1.15);root.add(torso);
  const coat=0xd84373,skirt=0x472249,scarf=0xffc749,skin=0xffc095,hair=0xf8ebef,shoe=0x291937;
  const legs=[],arms=[];
  add(torso,new T.CylinderGeometry(.201,.285,.405,16),skirt,0,.605,0,.86,1,1);
  oval(torso,coat,0,1.005,0,.238,.401,.292,0,0,-.093);
  oval(torso,scarf,.035,1.288,0,.231,.104,.279);
  box(torso,scarf,.233,1.18,.094,.069,.29,.097,0,0,.1);
  oval(torso,skin,.105,1.518,0,.235,.234,.245);
  oval(torso,hair,.036,1.615,0,.242,.216,.259);
  oval(torso,hair,-.157,1.763,0,.132,.133,.132);
  oval(torso,0xff9e80,.337,1.482,0,.06,.046,.054);
  const glasses=new T.TorusGeometry(.079,.012,6,20);
  box(torso,shoe,.34,1.56,0,.019,.016,.081);
  for(const s of [-1,1]){
    oval(torso,hair,.114,1.62,s*.196,.15,.117,.086);
    oval(torso,skin,.09,1.497,s*.241,.038,.06,.035);
    oval(torso,shoe,.312,1.55,s*.101,.023,.031,.023);
    add(torso,glasses,shoe,.343,1.551,s*.102,1,1,1,0,Math.PI/2);
    const leg=new T.Group(),arm=new T.Group();
    root.add(leg);torso.add(arm);legs.push(leg);arms.push(arm);
    leg.position.set(0,.61,s*.109);
    oval(leg,0xb19894,0,-.307,0,.072,.272,.072);
    oval(leg,shoe,.047,-.544,0,.132,.066,.094);
    arm.position.set(.03,1.19,s*.284);
    oval(arm,coat,0,-.172,0,.084,.257,.09);
    oval(arm,skin,.012,-.401,0,.061,.083,.061);
    if(s===1){
      add(arm,new T.TorusGeometry(.086,.015,5,16),shoe,0,-.50,.033,1,1,1);
      box(arm,0x228683,0,-.672,.033,.274,.25,.136);
      box(arm,scarf,0,-.605,.107,.253,.03,.021)
    }
  }
  finish();
  // The stride at a phase, or standing with both feet on the ground.
  root.userData.walk=(phase,still=false)=>{
    const swing=still?0:Math.sin(phase),lift=still?0:.079*Math.cos(phase);
    torso.position.y=.024*Math.abs(swing);
    torso.rotation.y=.095*swing;
    for(let i=0;i<2;i++){
      const leg=legs[i],stride=swing*(i?-1:1);
      leg.rotation.z=.51*stride;
      leg.position.y=.066+.544*Math.cos(leg.rotation.z)-.047*Math.sin(leg.rotation.z)+Math.max(0,lift*(i?-1:1));
      arms[i].rotation.z=-.42*stride+.06
    }
  };
  root.userData.walk(0);return root
}

// Same-direction traffic in the player's lanes. Like the player's car the front
// points to -z: the rear and its tail lights face +z. Origin on the ground at
// the centre; length, width (without mirrors) and height in metres.
const vehicleSizes={hatch:[3.9,1.78,1.5],sedan:[4.7,1.84,1.45],taxi:[4.7,1.84,1.45],van:[5,2,2.25],
  pickup:[5.3,1.95,1.8],truck:[7.4,2.45,3.3],sports:[4.4,1.9,1.15],bus:[12,2.55,3.2]};
// Per variant: the body, then a second colour (roof, upper body, box or livery).
const vehiclePaints={
  hatch:[[0xff6f61,0xffb199],[0x23a3a0,0x8ce6d6],[0xf2e0c0,0xff9f5a],[0xa983da,0xe3cbff],[0x3d66c9,0x9db4ff]],
  sedan:[[0x2e3f9e,0x8296f5],[0xe0304a,0xff9384],[0xf4eef0,0xff8fa3],[0xa983da,0xe3cbff],[0x1f8f8c,0x7fdccb]],
  taxi:[[0xffc61f,0xffd95e]],
  van:[[0x3fb3c0,0xf4eef0],[0xff7a5c,0xf2e0c0],[0x2e3f9e,0xf4eef0],[0xa983da,0xf2e0c0],[0xf4eef0,0xff6f61]],
  pickup:[[0xe0304a,0xffb199],[0x2e3f9e,0x9db4ff],[0x23a3a0,0x9ff0de],[0xff9525,0xffcb53],[0xf2e0c0,0xff7a5c]],
  truck:[[0xff6f61,0xf4eef0],[0x23a3a0,0xf2e0c0],[0x2e3f9e,0xf4eef0],[0xa983da,0xf2e0c0]],
  sports:[[0xe0304a,0xffcb53],[0xa983da,0x7fe8ff],[0xf4eef0,0xff4f7e],[0x2e3f9e,0xff9a5c],[0xff4f9a,0xffd36b]],
  bus:[[0xff6f61,0xf2e0c0],[0x23a3a0,0xf4eef0],[0x2e3f9e,0xf2e0c0],[0xa983da,0xf4eef0]]
};
// A right-angled wedge in the unit cube, its slope rising from the bottom front
// (-z) to the top rear: windscreens, hoods, fairings.
const trafficWedge=new T.BufferGeometry();
trafficWedge.setAttribute('position',new T.Float32BufferAttribute([-1,-1,-1,-1,-1,1,-1,1,1,1,-1,-1,1,-1,1,1,1,1].map(v=>v/2),3));
trafficWedge.setIndex([0,1,2,3,5,4,0,3,4,0,4,1,1,4,5,1,5,2,0,5,3,0,2,5]);

function makeVehicle(type,variant=0){
  const root=new T.Group(),{add,box,finish,shadow}=trafficParts(),[L,W,H]=vehicleSizes[type],paints=vehiclePaints[type];
  const [paint,trim]=paints[((variant|0)%paints.length+paints.length)%paints.length];
  const ink=0x17142a,steel=0xa393ac,glass=0x292142,red=0xff2d4b,amber=0xffa31f,lens=0xe08a2c,lamp=0xfff3cf,plate=0xffdb9c,front=-L/2,rear=L/2;
  const wheel=new T.CylinderGeometry(1,1,1,18);
  const b=(c,x,y,z,w,h,d,rx=0)=>box(root,c,x,y,z,w,h,d,rx);
  const pair=(c,x,...r)=>{b(c,-x,...r);b(c,x,...r)};
  const lit=(c,x,y,z,w,h,d)=>{for(const s of x?[-1,1]:[1])box(root,c,s*x,y,z,w,h,d,0,0,0,true)};
  // A wedge under the line from (ya,za) to (yb,zb), za<zb, and a pair of bars along it.
  const slope=(c,w,ya,za,yb,zb)=>add(root,trafficWedge,c,0,(ya+yb)/2,(za+zb)/2,w,Math.abs(yb-ya),zb-za,0,yb<ya?Math.PI:0);
  const strut=(c,x,w,t,ya,za,yb,zb)=>pair(c,x,(ya+yb)/2,(za+zb)/2,w,Math.hypot(yb-ya,zb-za),t,Math.atan2(zb-za,yb-ya));
  // The traffic wheel stack at radius r; wide doubles up rear tyres.
  const wheels=(r,x,zs,wide=1)=>{
    const k=r/.346;
    for(const s of [-1,1])for(const z of zs)for(const [q,len,c] of [[.346,.222,0x141020],[.24,.23,steel],[.167,.24,ink],[.093,.245,trim]])
      add(root,wheel,c,s*x,r,z,q*k,len*k*wide,q*k,0,0,Math.PI/2)
  };
  // Light positions: tail and blinker (x,y), brake (y,z), head (x,y).
  let tail,blink,stop,head;
  // Cars: lower body up to the nose, hood, glasshouse, roof, pillars, bumpers.
  function car(nose,belt,hood,roofF,roofR,deckZ,deckY,r,axles,roof=trim){
    const g=W-.14,top=H-.07;
    b(ink,0,.27,0,W-.06,.3,L-.14);
    b(paint,0,(.32+nose)/2,0,W,nose-.32,L);
    slope(paint,W,nose,front,belt,hood);
    b(paint,0,(nose+belt)/2,(hood+rear)/2,W,belt-nose,rear-hood);
    b(paint,0,(belt+deckY)/2,(roofR+rear)/2,W,deckY-belt,rear-roofR);
    slope(glass,g,belt,hood,top,roofF);
    b(glass,0,(belt+top)/2,(roofF+roofR)/2,g,top-belt,roofR-roofF);
    slope(glass,g,top,roofR,deckY,deckZ);
    b(roof,0,top+.035,(roofF+roofR)/2,W-.1,.07,roofR-roofF+.16);
    strut(paint,g/2-.03,.09,.08,belt,hood,top,roofF);
    strut(paint,g/2-.05,.14,.08,top,roofR,deckY,deckZ);
    pair(ink,g/2+.004,(belt+top)/2,(roofF+roofR)/2,.012,top-belt,.07);
    pair(ink,W/2+.006,.42,0,.012,.05,L-.7);
    pair(paint,W/2+.08,belt+.1,hood+.2,.16,.1,.15);
    b(ink,0,.3,front+.06,W+.02,.22,.16);b(ink,0,.3,rear-.06,W+.02,.22,.16);
    b(plate,0,.52,rear+.006,.42,.12,.012);b(ink,0,nose-.2,front-.006,W*.42,.13,.012);
    lit(lamp,W/2-.3,nose-.09,front-.008,.4,.11,.016);head=[W/2-.3,nose-.09];
    wheels(r,W/2-.09,axles)
  }
  if(type==='hatch'){
    car(.8,.92,-.92,-.28,1.58,1.86,1.04,.32,[-1.24,1.26]);
    lit(red,.73,.82,rear+.01,.22,.28,.02);pair(lens,.73,.62,rear+.01,.22,.08,.02);
    tail=[.73,.82];blink=[.73,.62];stop=[1.41,1.62]
  }else if(type==='sedan'||type==='taxi'){
    car(.78,.9,-1.05,-.3,.76,1.5,.96,.33,[-1.5,1.43]);
    lit(red,.58,.8,rear+.01,.4,.12,.02);pair(lens,.85,.8,rear+.01,.12,.12,.02);
    tail=[.58,.8];blink=[.85,.8];stop=[1.36,.84];
    if(type==='taxi'){
      // Lit roof sign and a checker band along the doors.
      b(ink,0,H+.02,-.02,.72,.05,.34);lit(0xfff0b4,0,H+.115,-.02,.64,.16,.28);
      for(let i=0;i<12;i++)pair(ink,W/2+.006,i%2?.6:.74,-.85+i*.155,.012,.14,.155)
    }
  }else if(type==='sports'){
    car(.56,.74,-.62,.02,.6,1.78,.86,.34,[-1.4,1.38],0x2a2140);
    lit(red,0,.66,rear+.01,W-.3,.05,.02);lit(red,.68,.66,rear+.012,.34,.1,.024);pair(lens,.68,.55,rear+.01,.34,.04,.02);
    pair(ink,.52,.97,1.98,.05,.24,.1);b(trim,0,1.1,1.98,W-.12,.05,.36);
    pair(steel,.38,.25,rear+.03,.16,.08,.04);pair(ink,W/2+.006,.55,.72,.012,.14,.5);
    tail=[.68,.66];blink=[.68,.55];stop=[1.13,1.98]
  }else if(type==='van'){
    b(ink,0,.3,0,W-.08,.28,L-.16);
    b(paint,0,.68,0,W,.72,L);
    slope(paint,W,1.04,front,1.14,-1.72);
    slope(glass,W-.12,1.04,-1.72,2.08,-1.02);
    b(trim,0,1.645,.74,W,1.21,3.52);
    strut(trim,(W-.12)/2-.03,.1,.08,1.04,-1.72,2.08,-1.02);
    pair(glass,W/2+.006,1.62,.62,.012,.56,3.16);
    for(const z of [-.22,.98])pair(trim,W/2+.012,1.62,z,.012,.6,.12);
    pair(ink,W/2+.006,1.04,0,.012,.05,L-.1);pair(ink,W/2+.006,.46,0,.012,.05,L-.8);
    pair(ink,W/2+.12,1.5,-1.5,.1,.26,.12);
    pair(glass,.47,1.62,rear+.006,.74,.56,.012);b(ink,0,1.4,rear+.008,.03,1.3,.016);
    lit(red,W/2-.07,1.12,rear+.01,.12,.48,.02);pair(lens,W/2-.07,.78,rear+.01,.12,.14,.02);
    b(ink,0,.36,rear-.06,W+.02,.24,.16);b(plate,0,.6,rear+.006,.42,.12,.012);
    b(ink,0,.36,front+.06,W+.02,.24,.16);b(ink,0,.8,front-.006,W*.5,.2,.012);
    lit(lamp,W/2-.28,.92,front-.008,.36,.14,.016);
    wheels(.36,W/2-.09,[-1.72,1.68]);
    tail=[W/2-.07,1.12];blink=[W/2-.07,.78];stop=[2.17,rear];head=[W/2-.28,.92]
  }else if(type==='pickup'){
    b(ink,0,.42,0,W-.24,.3,L-.3);
    b(paint,0,.86,-1.07,W,.66,3.16);
    slope(paint,W-.06,1.19,front,1.25,-1.28);
    slope(glass,W-.14,1.19,-1.28,1.72,-.72);
    b(glass,0,1.455,-.13,W-.14,.53,1.18);
    b(paint,0,1.76,-.14,W-.1,.08,1.34);
    strut(paint,(W-.14)/2-.03,.09,.08,1.19,-1.28,1.72,-.72);
    b(paint,0,1.455,.47,W-.1,.53,.08);b(glass,0,1.5,.516,1.1,.3,.012);
    pair(ink,(W-.14)/2+.004,1.455,-.15,.012,.53,.07);
    // Open bed: sides, floor, tailgate, rail caps and a toolbox behind the cab.
    pair(paint,W/2-.05,.86,1.58,.1,.66,2.14);
    b(ink,0,.74,1.58,W-.2,.05,2.12);
    b(paint,0,.85,rear-.04,W-.2,.6,.08);
    pair(trim,W/2-.05,1.205,1.58,.13,.03,2.14);
    b(steel,0,1.3,.68,W-.1,.18,.3);
    lit(red,W/2-.05,.98,rear+.01,.1,.3,.02);pair(lens,W/2-.05,.74,rear+.01,.1,.12,.02);
    b(ink,0,.46,rear-.06,W,.2,.18);b(plate,0,.75,rear+.006,.42,.12,.012);
    for(const z of [-1.72,1.62])pair(ink,W/2+.02,.86,z,.06,.12,1.04);
    b(ink,0,.92,front-.006,W-.4,.42,.012);
    for(const y of [.8,.92,1.04])b(steel,0,y,front-.014,W-.48,.035,.012);
    lit(lamp,W/2-.12,1.04,front-.008,.2,.14,.016);
    b(ink,0,.46,front+.06,W+.04,.22,.18);
    pair(ink,W/2+.1,1.36,-1.1,.1,.2,.12);
    wheels(.42,W/2-.08,[-1.72,1.62]);
    tail=[W/2-.05,.98];blink=[W/2-.05,.74];stop=[1.78,.53];head=[W/2-.12,1.04]
  }else if(type==='truck'){
    const c=2.3,sun=new T.CylinderGeometry(1,1,1,18,1,false,0,Math.PI);
    b(ink,0,.72,.4,1.1,.36,6.4);
    // Cab with a raked windscreen and a roof fairing up to the box.
    b(paint,0,1.2,-2.725,c,1.4,1.95);
    slope(glass,c-.1,1.9,front,2.64,-3.42);
    b(paint,0,2.29,-2.585,c,.78,1.67);
    strut(paint,c/2-.1,.14,.1,1.9,front,2.64,-3.42);
    pair(glass,c/2+.006,2.28,-2.95,.012,.5,.8);
    slope(paint,c-.1,2.68,-3.3,3.26,-1.8);
    b(trim,0,2.2,.95,W,2.2,5.5);
    b(ink,0,1.04,.95,W+.02,.12,5.52);
    // A striped sunset on each side of the box.
    for(const s of [-1,1]){
      add(root,wheel,0xff5f7e,s*(W/2+.008),2.2,.8,.82,.016,.82,0,0,Math.PI/2);
      add(root,sun,0xffc15e,s*(W/2+.012),2.2,.8,.82,.016,.82,0,0,Math.PI/2);
      for(const [y,h] of [[1.5,.12],[1.7,.09],[1.88,.06],[2.04,.04]])b(trim,s*(W/2+.022),y,.8,.012,h,1.8)
    }
    b(paint,0,2.16,rear+.006,W-.18,1.96,.012);
    for(const y of [1.55,1.95,2.35,2.75])b(ink,0,y,rear+.014,W-.24,.025,.012);
    b(ink,0,1.34,rear+.016,.36,.05,.016);
    lit(red,0,3.22,rear+.01,.08,.05,.02);lit(red,.18,3.22,rear+.01,.08,.05,.02);lit(amber,W/2-.06,3.22,rear+.01,.08,.05,.02);
    b(ink,0,.62,rear-.1,W-.2,.16,.14);
    lit(red,.82,.62,rear-.02,.36,.12,.02);pair(lens,1.06,.62,rear-.02,.12,.12,.02);
    pair(ink,W/2-.28,.42,2.62,.44,.5,.025);
    b(ink,0,1.1,front-.006,1.3,.5,.012);
    lit(lamp,.82,.82,front-.008,.3,.16,.016);
    b(ink,0,.56,front+.06,c+.04,.3,.18);
    pair(ink,c/2+.16,2.2,-3.3,.07,.5,.14);pair(ink,c/2+.07,2.4,-3.3,.16,.035,.035);
    add(root,wheel,steel,-.85,.72,-.6,.26,1,.26,Math.PI/2);
    wheels(.48,c/2-.13,[-2.75]);wheels(.48,W/2-.28,[2.05],1.7);
    tail=[.82,.62];blink=[1.06,.62];stop=[3.08,rear];head=[.82,.82]
  }else if(type==='bus'){
    b(ink,0,.36,0,W-.12,.3,L-.3);
    b(paint,0,.78,0,W,.66,L);
    b(glass,0,1.86,0,W-.04,1.5,L-.02);
    b(trim,0,2.8975,0,W,.575,L);
    for(const z of [-5.93,-4.6,-3.1,-1.59,-.09,1.42,2.92,4.42,5.93])pair(trim,W/2-.012,1.86,z,.03,1.5,.14);
    // Doors on the kerb side, a sunset stripe under the roof.
    for(const z of [-5.27,.66]){b(glass,W/2+.006,1.54,z,.012,2.08,1.3);b(ink,W/2+.01,1.54,z,.012,2.08,.04)}
    for(const [y,c] of [[2.98,0xffb347],[2.87,0xff5f7e],[2.76,0x9b5de5]]){pair(c,W/2+.006,y,0,.012,.07,L-.4);pair(c,.82,y,rear+.006,.76,.07,.012)}
    // Front: windscreen split, lit destination strip, mirrors.
    b(ink,0,1.86,front+.004,.05,1.5,.012);
    b(ink,0,2.93,front-.006,W-.24,.38,.012);lit(0xffb54a,0,2.93,front-.012,W-.44,.22,.012);
    lit(lamp,W/2-.3,.78,front-.008,.36,.14,.016);
    b(ink,0,.42,front+.06,W+.02,.24,.16);
    pair(ink,W/2+.08,2.9,front+.12,.16,.04,.04);pair(ink,W/2+.17,2.665,front+.12,.06,.43,.16);
    // Rear: engine panel under the window, route number, grille slats.
    b(trim,0,1.5,rear+.006,W-.02,.78,.012);
    b(ink,0,2.93,rear+.006,.84,.3,.012);lit(0xffb54a,0,2.93,rear+.012,.64,.16,.012);
    for(const y of [.66,.78,.9])b(ink,0,y,rear+.006,1.3,.05,.012);
    lit(red,W/2-.13,1.2,rear+.016,.18,.5,.02);pair(lens,W/2-.13,1.55,rear+.016,.18,.14,.02);
    b(ink,0,.42,rear-.06,W+.02,.24,.16);b(plate,0,.42,rear+.026,.5,.13,.012);
    // The roof is a road for a while: arrows in the colours of a sunset between ribs and
    // marker lights, the highest of them as high as the wheels ride.
    b(paint,0,3.1845,0,W-.24,.012,L-.24);
    for(let z=-4.2;z<4.3;z+=1.2){b(trim,0,3.1895,z,W-.24,.012,.06);lit(amber,W/2-.13,3.23,z+.6,.09,.05,.24)}
    for(const [z,c] of [[-2.4,0x9b5de5],[-.6,0xff5f7e],[1.2,0xffb347],[3,0xffe08a]])for(const s of [-1,1])box(root,c,s*.4,3.1945,z,1.02,.012,.3,0,-s*.7);
    // Low roof units at the ends leave the middle clear to land on.
    b(steel,0,3.27,-5.05,1.5,.14,1.3);b(steel,0,3.25,5,1.1,.1,1.1);
    wheels(.5,W/2-.14,[-3.4,2.6]);
    tail=[W/2-.13,1.2];blink=[W/2-.13,1.55];stop=[2.7,rear];head=[W/2-.3,.78]
  }
  // Tail, blinker and brake flares behind, headlights and their pool ahead.
  const spot=(x,y,z,r,c,o=0)=>flare(root,new T.Vector3(x,y,z),r,c,o),big=L>6,tr=big?1.2:.95;
  const tails=[-1,1].map(s=>spot(s*tail[0],tail[1],rear+.05,tr,0xff2346));
  const blinks=[-1,1].map(s=>spot(s*blink[0],blink[1],rear+.05,big?1.6:1.25,0xffa424,1));
  const brake=spot(0,stop[0],stop[1]+.05,big?1.1:.8,0xff2346,1);
  const heads=[-1,1].map(s=>spot(s*head[0],head[1],front-.08,big?2.4:2,0xffdca0));
  const pool=new T.Mesh(new T.PlaneGeometry(W+1.9,10),new T.MeshBasicMaterial({
    map:spriteTex,color:0xffcb83,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false
  }));
  pool.rotation.x=-Math.PI/2;pool.position.set(0,.066,front-2.8);root.add(pool);
  shadow(root,W+1.9,L*1.25+1.5);
  // lights(brake, blinkLeft, blinkRight, night 0..1): left is -x, the
  // vehicle's own left; the caller passes the blink phase.
  root.userData={type,size:{length:L,width:W,height:H},roof:H,lights(braking,left,right,night=0){
    const glow=braking?1:.3+.45*night,r=braking?tr*1.8:tr;
    for(let i=0;i<2;i++){
      tails[i].material.opacity=glow;tails[i].scale.setScalar(r);
      heads[i].visible=night>.01;heads[i].material.opacity=.95*night
    }
    brake.visible=!!braking;blinks[0].visible=!!left;blinks[1].visible=!!right;
    pool.visible=night>.01;pool.material.opacity=.85*night
  }};
  root.userData.lights(false,false,false,0);
  finish();return root
}
