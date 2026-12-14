// Low-poly traffic. Bake solid parts into a single draw per moving joint.
function trafficParts(){
  const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,14,10);
  const shaded=new T.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:14,specular:0x49364a});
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
      parent.add(new T.Mesh(g,i?bright:shaded))
    })
  }
  function shadow(root,w,d){
    const spot=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({
      map:spriteTex,color:0x10051b,transparent:true,opacity:.88,depthWrite:false
    }));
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
  root.userData.walk=phase=>{
    const swing=Math.sin(phase);
    torso.position.y=.024*Math.abs(swing);
    torso.rotation.y=.095*swing;
    for(let i=0;i<2;i++){
      const leg=legs[i],stride=swing*(i?-1:1);
      leg.rotation.z=.51*stride;
      leg.position.y=.066+.544*Math.cos(leg.rotation.z)-.047*Math.sin(leg.rotation.z)+.079*Math.max(0,Math.cos(phase)*(i?-1:1));
      arms[i].rotation.z=-.42*stride+.06
    }
  };
  root.userData.walk(0);return root
}
