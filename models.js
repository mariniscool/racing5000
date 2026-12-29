// The other traffic: cars, vans, trucks and the bus from car-traffic.js, and the walker.
// The soft dark under all traffic (graphics.js sets how dark).
const underShade=new T.MeshBasicMaterial({map:spriteTex,color:0x05030a,transparent:true,depthWrite:false});
const shadeUnder=(root,w,d)=>{const spot=new T.Mesh(new T.PlaneGeometry(w,d),underShade);spot.rotation.x=-PI/2;spot.position.y=.045;root.add(spot)};
// What all cars but the player's share: traffic, opponents (rivals.js) and police
// (police.js). First their shape, from the arrays of car-traffic.js, car-rival.js or
// car-police.js.
function carShape({position,normal,color,part,index,from=0}){
 const read=(data,type)=>new type(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer);
  const g=new T.BufferGeometry(),linear=v=>v<11?v/3294.6:((v/255+.055)/1.055)**2.4;
  for(const [name,data,n,convert] of [['position',read(position,Int16Array),3,v=>v/1e4],['normal',read(normal,Int8Array),3,v=>v/127],['color',read(color,Uint8Array),3,linear],['part',read(part,Uint8Array),1,v=>v]])
   g.setAttribute(name,new T.BufferAttribute(Float32Array.from(data,convert),n));
  g.setDrawRange(from,Infinity);return g.setIndex(new T.BufferAttribute(read(index,Uint16Array),1))
 }
// One material for all parts. Roughness, metalness, clear coat and own light of each, as
// in car.js. Only paint takes the driver's colour; brake lights shine brighter. `more`
// gives other parts, `code` what the vertex shader does with them.
function carSkin(parts,more={},pars='',code=''){
 const looks={paint:[.4,.25,1,0],gloss:[.3,0,1,0],matte:[.85,0,0,0],metal:[.3,.85,0,0],lamp:[.3,0,0,2],stop:[.3,0,0,1.3],glass:[.05,0,1,0],tyre:[.85,0,0,0],rim:[.32,.8,0,0],spokes:[.32,.8,0,0],...more};
 const at4=parts.map(p=>'vec4('+looks[p].map(v=>v.toFixed(2)).join()+')').join(),is=p=>'own=='+parts.indexOf(p);
 const skin=new T.MeshPhysicalMaterial({vertexColors:true,clearcoat:1,clearcoatRoughness:.05});
 skin.onBeforeCompile=s=>{
  s.vertexShader='attribute float part,braking;flat varying vec4 look;\n'+pars+s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
int own=int(part+.5);look=vec4[](${at4})[own];
if(!(${is('paint')}))vColor.rgb=color;
if(${is('glass')})vColor.rgb=vec3(.0052,.0065,.0137);
if(${is('lamp')})vColor.rgb*=vec3(1.,.863,.565);
if(${is('stop')})vColor.rgb*=mix(vec3(1.,.0056,.0723),vec3(1.7,.15,.17),braking);`+code);
  s.fragmentShader='flat varying vec4 look;\n'+s.fragmentShader
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=look.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=look.y;')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*look.w;if(look.w>0.)diffuseColor.rgb=vec3(0.);')
   .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=look.z;')
 };
 skin.customProgramCacheKey=()=>'car'+at4+code;return skin
}
// Small things from plain shapes: solid parts baked into a single draw per moving joint.
function trafficParts(){
  const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,14,10);
  const shaded=new T.MeshStandardMaterial({vertexColors:true,roughness:.7});
  const bright=new T.MeshBasicMaterial({vertexColors:true});
  const groups=new Map();
  function add(parent,geo,col,x,y,z,w,h,d,rx=0,ry=0,rz=0,lit=false){
    if(!groups.has(parent))groups.set(parent,[[],[]]);
    const pool=groups.get(parent)[Number(lit)];
    const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(w,h,d));
    const {position,normal}=geo.attributes,p=new T.Vector3(),n=new T.Vector3(),turned=new T.Matrix3().getNormalMatrix(m),c=new T.Color(col);
    for(let i=0;i<(geo.index?geo.index.count:position.count);i++){
      const j=geo.index?geo.index.getX(i):i;p.fromBufferAttribute(position,j).applyMatrix4(m);n.fromBufferAttribute(normal,j).applyNormalMatrix(turned);
      pool.push(p.x,p.y,p.z,n.x,n.y,n.z,c.r,c.g,c.b)
    }
  }
  function finish(){
    for(const [parent,layers] of groups)layers.forEach((v,i)=>{
      if(!v.length)return;
      const data=new T.InterleavedBuffer(new Float32Array(v),9),g=new T.BufferGeometry();
      ['position','normal','color'].forEach((k,j)=>g.setAttribute(k,new T.InterleavedBufferAttribute(data,3,3*j)));
      const m=new T.Mesh(g,i?bright:shaded);m.castShadow=!i;parent.add(m)
    })
  }
  return {add,finish,box:(...a)=>add(a.shift(),cube,...a),oval:(...a)=>add(a.shift(),sphere,...a)}
}

function makeWalker(){
  const root=new T.Group(),torso=new T.Group(),{add,box,oval,finish}=trafficParts();
  shadeUnder(root,1.3,1.15);root.add(torso);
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
// Where the lights of each are: tail and blinker (x, y), brake (y, z), head (x, y).
const vehicleLights={hatch:[[.71,.83],[.71,.64],[1.40,1.72],[.60,.70]],sedan:[[.60,.80],[.85,.80],[1.33,1.42],[.65,.67]],
  van:[[.885,1.22],[.885,.92],[2.12,2.46],[.74,.92]],pickup:[[.895,.95],[.895,.72],[1.76,.70],[.77,.96]],
  truck:[[.80,.62],[1.05,.62],[3.17,3.66],[.90,.90]],sports:[[.64,.64],[.64,.56],[1.02,2.1],[.63,.54]],bus:[[1.06,1.2],[1.06,1.57],[2.7,6],[.90,.76]]};
const trafficSkin=carSkin(trafficCar.parts,{trim:[.4,.15,1,0]}),trafficForms=new Map();
// The body and its four wheels as one shape. What throws the shadow comes first in it.
function trafficForm(type){
  if(!trafficForms.has(type)){
    const {body,wheel,wheels,scale}=trafficCar[type],m=new T.Matrix4(),list=[[body,carShape(body),m.clone()]];
    // The wheel is made for the right side; on the left it stands turned round.
    for(const c of wheels)for(const d of [1,-1])list.push([wheel,carShape(wheel),new T.Matrix4().makeRotationY(d<0?PI:0).setPosition(d*c[0]/scale,c[1]/scale,c[2]/scale)]);
    const g=new T.BufferGeometry(),index=[[],[]],data={position:[],normal:[],color:[],part:[]};let first=0;
    for(const [{casts},form,at] of list){
      form.applyMatrix4(at);
      for(const k in data)for(const v of form.attributes[k].array)data[k].push(v);
      form.index.array.forEach((v,i)=>index[+(i>=casts)].push(v+first));first+=form.attributes.position.count
    }
    for(const k in data)g.setAttribute(k,new T.Float32BufferAttribute(data[k],k==='part'?1:3));
    g.scale(scale,scale,scale);
    // Each triangle of the shape itself starts after those of its shadow.
    trafficForms.set(type,{g:g.setIndex(index.flat()),casts:index[0].length})
  }
  return trafficForms.get(type)
}
function makeVehicle(type,variant=0){
  const root=new T.Group(),[L,W,H]=vehicleSizes[type],paints=vehiclePaints[type],[tail,blink,stop,head]=vehicleLights[type==='taxi'?'sedan':type],front=-L/2,rear=L/2;
  const {g:form,casts}=trafficForm(type==='taxi'?'sedan':type),coats=paints[((variant|0)%paints.length+paints.length)%paints.length].map(c=>new T.Color(c));
  // Its own colours on the shape that all of its kind share.
  const g=new T.BufferGeometry().setIndex(form.index),color=form.attributes.color.clone(),own=form.attributes.part,named=['paint','trim'].map(p=>trafficCar.parts.indexOf(p));
  for(let i=0;i<own.count;i++){const c=coats[named.indexOf(own.getX(i))];if(c)color.setXYZ(i,color.getX(i)*c.r,color.getY(i)*c.g,color.getZ(i)*c.b)}
  for(const k of ['position','normal','part'])g.setAttribute(k,form.attributes[k]);
  g.setAttribute('color',color).setDrawRange(casts,Infinity);
  const shell=new T.Mesh(g,trafficSkin);shell.castShadow=true;root.add(shell);
  shell.onBeforeShadow=()=>g.setDrawRange(0,casts);shell.onAfterShadow=()=>g.setDrawRange(casts,Infinity);
  if(type==='taxi'){
    // A lit sign on the roof and a checker band along the doors.
    const {box,finish}=trafficParts();
    box(root,0x17142a,0,H+.02,.1,.72,.05,.34);box(root,0xfff0b4,0,H+.115,.1,.64,.16,.28,0,0,0,true);
    for(let i=0;i<12;i++)for(const s of [-1,1])box(root,0x17142a,s*(W/2-.012),i%2?.66:.75,-.75+i*.14,.02,.09,.14);
    finish()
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
  shadeUnder(root,W+1.9,L*1.25+1.5);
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
  return root
}
// The car that comes toward the player: its lamps are always on.
function makeOncoming(){
  const root=makeVehicle('hatch',5),{lights}=root.userData;
  lights(false,false,false,.8);
  // It drives nose first toward the player, who looks along -z.
  for(const o of root.children){o.position.z*=-1;if(o.isMesh&&!o.material.transparent)o.rotation.y=PI}
  return root
}
