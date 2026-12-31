'use strict';
// The player's car. Every car-*.js holds the shape of one, this file gives it
// materials, wheels and lights. Local +Z points toward the rear.
// The cars to choose from; handling in drive.js says how each drives. medals: its
// time against the coupé's on the same ride, drifting without and with the nitro, which
// turns the medal times of a world into its own.
const garage=[
 {id:'coupe',shape:coupe,name:'COUPÉ',about:'Good at everything',voice:[1,1000,0],medals:[1,1]},
 {id:'hatch',shape:hatch,name:'HATCHBACK',about:'Turns in at once, quick nitro',voice:[1.17,1100,4],medals:[1.035,1.032]},
 {id:'cabrio',shape:cabrio,name:'ROADSTER',about:'Long slides, strong nitro',voice:[.9,170,5],medals:[1.006,1.02]},
 {id:'rally',shape:rally,name:'RALLY CAR',about:'Most grip, also on gravel',voice:[1.07,480,6],medals:[1.012,1.027]},
 {id:'hyper',shape:hyper,name:'HYPERCAR',about:'Fastest of all, runs wide',voice:[1.3,1900,5],medals:[.912,.9]}];
// The car on the road: the one the link asks for, which is then chosen, or else the
// last one chosen. It has to be the player's own (money.js), except in practice: that is
// where any car can be tried. The story can ask for one, and a friend lends theirs (challenge.js).
let model=garage[0];
{const pick=id=>garage.find(c=>c.id===id&&wallet.owns(id)),asked=pick(routeParams.get('car'));
 try{if(asked)localStorage.setItem('sora-car',asked.id);model=pick(localStorage.getItem('sora-car'))||model}catch{}
 model=!practice&&garage.find(c=>c.id===(world.episode?.car||challenge.ride?.car))||asked||practice&&garage.find(c=>c.id===routeParams.get('car'))||model}
const car=new T.Group(),body=new T.Group(),wheels=[],tail=[];
scene.add(car);car.add(body);
function mesh(geo,mat,parent=body,x=0,y=0,z=0){
let o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o}
const basic=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide});
// Every part carries its own colours, already darkened where little light
// comes. The paint is grey there, so one colour repaints the whole car.
const skin=(color,roughness,metalness,more)=>new T.MeshPhysicalMaterial({color,roughness,metalness,vertexColors:true,...more});
const teal=skin(0xffffff,.4,.25,{clearcoat:1,clearcoatRoughness:.04}),dark=skin(0xffffff,.3,0,{clearcoat:1,clearcoatRoughness:.08}),
 rubber=skin(0xffffff,.85,0),metal=skin(0xffffff,.3,.85),rim=skin(0xffffff,.32,.8),caliper=rim.clone(),
 glass=skin(0x10131f,.03,0,{transparent:true,opacity:.74,depthWrite:false,envMapIntensity:3.2}),
 lens=skin(0xffffff,.03,0,{transparent:true,opacity:.12,depthWrite:false,envMapIntensity:2}),
 red=new T.MeshBasicMaterial({color:0xff114c,vertexColors:true}),white=new T.MeshBasicMaterial({color:0xffefc6,vertexColors:true});
// What the car drives past, on HIGH (`around` in graphics.js): a cube of six sides, whether it
// is there, and how far the car has come since each side was drawn.
const passing={cube:{value:null},cubed:{value:0},since:{value:Array.from({length:6},()=>V())}};
teal.defines.PAINT='';
// The sky map misses the lamps along the road. Reflect their bright cores
// and softer surrounds on the windows and polished panels. Work in metres
// from the reflected ray so the highlights grow as a light passes overhead.
for(const m of [teal,dark,glass,lens])m.onBeforeCompile=shader=>{
 // Keep the drops on the body as it turns, even in a reflection.
 shader.vertexShader='varying vec3 panel;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npanel=position;');
 Object.assign(shader.uniforms,passing);
 shader.fragmentShader=`varying vec3 panel;uniform samplerCube cube;uniform float cubed;uniform vec3 since[6];
 // The surroundings in direction r, some 9 m away: their light, and how much of the sky they hide.
 vec4 roundabout(vec3 r,float rough){
  // Below is the road under the car, in its shade: the nearest asphalt that the pictures show.
  if(cubed<.5)return vec4(0.,0.,0.,.75*smoothstep(.15,.75,-r.y));
  r.y=max(r.y,-.95*max(max(abs(r.x),abs(r.z)),.001));vec3 a=abs(r);int i=a.x>a.y&&a.x>a.z?r.x>0.?0:1:a.y>a.z?r.y>0.?2:3:r.z>0.?4:5;
  vec4 c=textureLod(cube,normalize(r)*9.+since[i],1.+5.*rough);return vec4(c.rgb,min(c.a,1.));
 }
 `+shader.fragmentShader.replace('#include <lights_physical_fragment>',`
 #ifdef PAINT
  // Metal flakes lie flat in the paint: bright where you look straight at it, deep where you look along.
  float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
  diffuseColor.rgb*=mix(.36,1.12,facing*sqrt(facing));
 #endif
 #include <lights_physical_fragment>`).replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
 vec3 mirrored=reflect(normalize(airRay),airNormal);
 {vec4 seen=roundabout(mirrored,material.roughness);radiance=radiance*(1.-seen.a)+seen.rgb;}
 #ifdef USE_CLEARCOAT
 {vec4 seen=roundabout(mirrored,material.clearcoatRoughness);clearcoatRadiance=2.2*(clearcoatRadiance*(1.-seen.a)+seen.rgb);}
 #endif`).replace('#include <opaque_fragment>',`
 vec3 eye=normalize(airRay),bounce=reflect(eye,airNormal);
 float edge=1.-clamp(dot(-eye,airNormal),0.,1.);
 float polish=1.-smoothstep(.42,.62,roughness);
 vec3 gleam=vec3(0.),wash=vec3(0.);
 for(int i=0;i<${LAMPS};i++){
  if(lampAt[i].w<=0.)break;
  vec3 l=lampAt[i].xyz-airRay;float along=dot(l,bounce);
  if(along<=0.||along>=32.)continue;
  vec3 off=l-bounce*along;
  float radius=.48+.055*along;
  float d=dot(off,off)/(radius*radius);
  float power=lampAt[i].w*smoothstep(0.,2.,along)*(1.-smoothstep(12.,32.,along));
  vec3 light=lampHue[i]*power;
  gleam+=light*(exp(-d*1.6)+.19*exp(-d*.13));
  // A broad, softer reflection of the lit surroundings of each lamp.
  wash+=light*exp(-dot(off,off)/(.12*along*along+.8));
 }
 // The bright band of sky above the horizon follows the curves of the
 // body. At grazing angles glass picks up more of the sky than the cabin.
 float rim=edge*edge,band=1.-smoothstep(.0,.21,abs(bounce.y-.13));
 vec3 sky=openSky*mix(airColor(bounce),skyLight,.35);
 vec3 sheen=sky*(.15*band+(.17+.16*max(dot(airNormal,sunWay),0.))*rim)*smoothstep(.0,.24,airNormal.y);
 #ifndef OPAQUE
  sheen+=radiance*(.09+.18*rim)+sky*.12*smoothstep(.15,.95,bounce.y);
 #endif
 // Let the paint colour show through the brighter daytime sky.
 outgoingLight+=polish*(sheen*mix(.52,1.,airDark.z)*(1.-.75*cubed)+gleam*(.105+.32*rim)+wash*(.012+.036*rim));
 // A bead has a shaded centre and a bright lip. Fade it before its
 // footprint falls below a pixel, so distant reflections don't sparkle.
 if(airState.w>0.&&polish>0.){
  vec2 uv=vec2(panel.x,panel.z-.65*panel.y)*17.;
  vec3 h=fract(floor(uv).xyx*vec3(.1031,.103,.0973));
  h+=dot(h,h.yzx+33.33);h=fract((h.xxy+h.yzz)*h.zyx);
  vec2 p=fract(uv)-.5-.54*(h.xy-.5);
  float aa=max(.025,.5*length(fwidth(uv))),r=.06+.14*h.z;
  float bead=(1.-smoothstep(r-aa,r+aa,length(p)))*(1.-smoothstep(.12,.38,aa));
  float wet=polish*airState.w*smoothstep(.06,.55,airNormal.y)*bead;
  float lip=smoothstep(-.04,.1,p.y-.35*p.x);
  outgoingLight+=wet*(lip*(.48*skyLight+.042*wash+.1*gleam)-.42*outgoingLight);
 }
 // The sun itself on the paint and glass: a hard glint with a soft one round it, and an edge
 // of light where the car stands before it. In the shade the paint keeps its colour.
 {
  float hit=max(dot(bounce,sunWay),0.),before=smoothstep(.1,.95,dot(eye,sunWay));
  outgoingLight+=directLight.color*polish*(6.*pow(hit,1400.)+.3*pow(hit,110.));
  outgoingLight+=directLight.color*before*pow(edge,9.)*.34*smoothstep(-.25,.45,dot(airNormal,sunWay)+.3*airNormal.y);
  #ifdef PAINT
  outgoingLight+=diffuseColor.rgb*openSky*(.13*skyLight+.03*sunTint)*(1.-airDark.z);
  #endif
 }
 #include <opaque_fragment>`);
};
// A colour, and a finish of money.js: roughness, metalness, clear coat and pearl.
function paintCar(color,finish='gloss'){
 const [rough,metalness,coat,pearl]=finishes[finish];
 teal.color.set(color);teal.roughness=rough;teal.metalness=metalness;teal.clearcoat=coat;teal.envMapIntensity=1+.48*coat*(1-metalness);
 teal.iridescence=pearl;teal.iridescenceIOR=1.9;teal.iridescenceThicknessRange=[180,420]
}
// Rims in another colour keep only the light and dark of their own.
const dye={value:new T.Vector4()};
rim.onBeforeCompile=s=>{
 s.uniforms.dye=dye;
 s.fragmentShader='uniform vec4 dye;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif(dye.w>0.)diffuseColor.rgb=dye.rgb*min(1.,.25+1.5*max(vColor.r,max(vColor.g,vColor.b)));')
};
function paintRims(color){const c=new T.Color(color??0);dye.value.set(c.r,c.g,c.b,+(color!==undefined))}
// The neon under the car: light on the road round it, seen best by night.
const underglow=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({...added,uniforms:{color:{value:new T.Color()},size:{value:new T.Vector2()},power:{value:0}},
 vertexShader:'uniform vec2 size;varying vec2 p;void main(){p=position.xy*(2.*size+2.6);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}',
 fragmentShader:`uniform vec3 color;uniform vec2 size;uniform float power;varying vec2 p;
 void main(){vec2 d=abs(p)-size+.35;float q=length(max(d,0.))+min(max(d.x,d.y),0.)-.35;
  gl_FragColor=vec4(color,power*smoothstep(-.9,-.1,q)*exp(-3.2*max(q,0.))*smoothstep(1.25,.5,q));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));
// Its group says whether the car has neon; a crash puts out the light itself (crash.js).
underglow.rotation.x=-PI/2;underglow.frustumCulled=false;car.add(new T.Group().add(underglow));
// The car in the colours it wears, or in others to try on.
function dress({paint,rims,neon}=wallet.look(model.id)){
 const {fit}=model.shape,{uniforms}=underglow.material;
 paintCar(paint.color??fit.paint,paint.finish);paintRims(rims.color);
 for(const {userData:u} of wheels)u.blur.material.color.set(rims.color??fit.blur);
 underglow.parent.visible=neon.color!==undefined;uniforms.color.value.set(neon.color??0);uniforms.size.value.set(...fit.shade)
}
// Whatever depends on the car's shape or driving registers here: it runs now, and
// again when the player takes another car.
const refits=[];
function onCar(refit){refits.push(refit);refit()}
function takeCar(id){
 model=garage.find(c=>c.id===id)||model;
 // Only a car of the player's own is remembered. A link that asks for another car
 // would bring that one back at the next visit.
 if(wallet.owns(model.id))try{localStorage.setItem('sora-car',model.id);if(routeParams.has('car')){routeParams.delete('car');history.replaceState(null,'','?'+routeParams)}}catch{}
 for(const refit of refits)refit()
}
{
 // Positions in tenths of a millimetre, unit normals, sRGB colours. Lamps get
 // a gain per channel, above 1 where they bloom above LOW.
 function part({position,normal,color,index},gain=[1,1,1]){
  const read=(data,type)=>new type(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer),g=new T.BufferGeometry();
  const linear=(v,i)=>gain[i%3]*(v<11?v/3294.6:((v/255+.055)/1.055)**2.4);
  for(const [name,data,convert] of [['position',read(position,Int16Array),v=>v/1e4],['normal',read(normal,Int16Array),v=>v/32767],['color',read(color,Uint8Array),linear]])
   g.setAttribute(name,new T.BufferAttribute(Float32Array.from(data,convert),3));
  return g.setIndex(new T.BufferAttribute(read(index,Uint16Array),1))
 }
 const empty=new T.BufferGeometry(),shells=new Map();
 // Which part each mesh shows, for the shape of any car.
 const shown=[];
 const show=(o,where,name,gain)=>{shown.push({o,where,name,gain});return o};
 for(const [name,m,gain] of [['paint',teal],['gloss',dark],['matte',rubber],['metal',metal],['stop',red,[1.85,1.3,1.2]],['lamp',white,[2,2,2]],['lens',lens],['glass',glass]])show(mesh(empty,m),'body',name,gain);
 // Spokes that turn too fast to see: a bright lip, the brake dark between them, and the hub.
 const blurGeo=new T.CircleGeometry(.25,48).rotateY(PI/2),spun=(()=>{
  const n=128,c=Object.assign(document.createElement('canvas'),{width:n,height:n}).getContext('2d'),g=c.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);
  for(const [r,light,a] of [[0,.5,1],[.1,.9,1],[.17,.8,1],[.2,.2,.95],[.27,.55,.8],[.5,.62,.6],[.78,.5,.5],[.86,.25,.7],[.9,.95,1],[.96,1,1],[1,.5,1]])g.addColorStop(r,`rgba(${[light,light,light].map(v=>255*v)},${a})`);
  c.fillStyle=g;c.fillRect(0,0,n,n);const t=new T.CanvasTexture(c.canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 })();
 for(const d of [-1,1]){
  // The glow is drawn half a metre toward an eye behind the car, or the curved
  // bumper cuts it off. From the front that would put it in the wheel arches.
  const glow=flare(body,V(),.8,0xff1146,.76);glow.scale.y=.35;tail.push(glow);
  glow.material.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;','gl_Position = projectionMatrix * vec4(mvPosition.xyz*(1.+.5*clamp(2.*modelViewMatrix[2].z,0.,1.)/min(mvPosition.z,-1.)),1.);')};
  for(const axle of [0,1]){
   const wheel=new T.Group(),side=new T.Group(),spokes=new T.Group();car.add(wheel);
   // One wheel, mirrored for the left. The spokes have their own group: above
   // LOW, play.js blurs them into a translucent disc at speed, where they
   // would strobe.
   side.scale.x=d;wheel.add(side);side.add(spokes);
   show(mesh(empty,rubber,side),'wheel','tyre');show(mesh(empty,rim,side),'wheel','rim');show(mesh(empty,rim,spokes),'wheel','spokes');
   const blur=mesh(blurGeo,new T.MeshLambertMaterial({map:spun,transparent:true,depthWrite:false}),side,.1);blur.visible=false;
   // The brake doesn't spin: it turns back as far as the wheel turns.
   show(mesh(empty,caliper,side),'wheel','brake').updateMatrixWorld=function(force){this.rotation.x=-wheel.rotation.x;T.Object3D.prototype.updateMatrixWorld.call(this,force)};
   wheel.userData={d,axle,spokes,blur};wheels.push(wheel)
  }
 }
 const plate=signTex('SORA','#ffe7b5','#26182d');plate.vertexColors=false;
 const sign=mesh(new T.PlaneGeometry(.44,.135),plate);
 // The shape of the chosen car on the meshes above, which stay: crash.js and
 // graphics.js know them. A shape is unpacked once, when it is first asked for.
 function wear(){
  const {id,shape:{fit,tail:[x,y,z],plate:[py,pz,lean],...shape}}=model;
  if(!shells.has(id))shells.set(id,new Map());
  const shell=shells.get(id);
  for(const {o,where,name,gain} of shown){
   if(!shell.has(name))shell.set(name,part(shape[where][name],gain));
   o.geometry=shell.get(name)
  }
  tail.forEach((glow,i)=>glow.position.set((2*i-1)*x,y,z+.03));
  roadUniforms.rear.value=body.matrixWorld;roadUniforms.brakes.value.set(x,y,z,0);
  for(const {position,userData:u} of wheels){
   u.x=u.d*fit.track;u.z=fit.axles[u.axle];position.set(u.x,fit.radius,u.z);
   u.blur.scale.setScalar(fit.rim/.25)
  }
  sign.position.set(0,py,pz+.004);sign.rotation.x=-lean;
  dress()
 }
 onCar(wear)
}
// Two tail lamps in one footprint. Light fans out behind the bumper and
// catches the grit of the road. play.js lays the plane on the road or ramp.
const tailGlow=mesh(new T.PlaneGeometry(5,4),new T.ShaderMaterial({
 transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,
 uniforms:{brakes:roadUniforms.brakes,night,surfaces:air.surfaces},
 vertexShader:`varying vec2 p,place;
 void main(){
  p=vec2(position.x,.85-position.y);
  vec4 world=modelMatrix*vec4(position,1.);place=world.xz;
  gl_Position=projectionMatrix*viewMatrix*world;
 }`,
 fragmentShader:`uniform vec4 brakes;uniform float night;uniform highp sampler2DArray surfaces;
 varying vec2 p,place;
 void main(){
  float grit=texture(surfaces,vec3(place/2.4,9.)).b;
  float x=(abs(p.x)-brakes.x)/(.38+.24*max(p.y,0.));
  float beam=exp(-x*x-1.42*max(p.y,0.))*smoothstep(-.4,.15,p.y)*(1.-smoothstep(1.9,2.8,p.y));
  float power=brakes.w*mix(.07,.55,night)*beam*clamp(.25+1.7*grit,.4,1.4);
  gl_FragColor=vec4(1.,.009,.065,power);
  #include <colorspace_fragment>
 }`}),car);
