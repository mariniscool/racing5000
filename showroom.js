'use strict';
// The garage: a hall open to the sea, where the player's car stands on a turntable to be
// looked at, painted, fitted with parts, or bought (money.js). It is a scene of its own
// that borrows the car, the sky, the sea and the sun from the road while it is open, and
// goes through the same passes (graphics.js), so a car looks here as it does out there.
const showroom=(()=>{
 const hall=new T.Scene(),W=9.5,BACK=-7.4,H=5;
 // Its own evening, whatever the world outside: the sun low over the sea, while the
 // light that shapes the car comes from the front, over the viewer's left shoulder.
 const evening=flatSky({...skies.sunset,exposure:1.02,sun:[.17,.1,0xffc070,9],light:[-2.6,.7,0xffe9d6,2.5],ambient:[0xa79be0,0x7a5560,.5],
  haze:[.0011,160],clouds:[0xffa878,0x7a3f74,.4],peaks:[.5,0x8a4a7c,0xc46a80,0xe0a0a0],lamps:1});
 const neonStripes=[0xffa564,0xf0609a,0x9a70ec];
 // Lamps that light the hall: place, colour, strength.
 const lights=[[0,4.3,1.5,0xfff0dc,6],[-4.8,4.2,3,0xffe2c4,3],[4.8,4.2,3,0xffe2c4,3],[-8.2,3,-1.5,0xffb26a,5],[8.2,2.7,-1.8,0xf0609a,5],[-3.4,2.6,-6.8,0xff8a4a,4],[3.8,2.6,-6.8,0xff8a4a,4]].map(([x,y,z,c,power])=>({p:V(x,y,z),c:new T.Color(c),power}));
 let built=false,env=null,floor=null,props=null;

 // Everything that stands still, drawn with the pen of props-azure.js.
 function draw3d(make,cast,into=hall){
  const was=buffers;buffers=new Map();make();
  for(const [m,b] of buffers){
   const g=new T.BufferGeometry();for(const [key,list,n] of [['position',b.p,3],['color',b.c,3],['uv',b.uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(list,n));
   const o=new T.Mesh(g,m);o.castShadow=cast&&m===solid;into.add(o)
  }
  buffers=was
 }
 const frameAt=(x,y,z,turned=0,k=1)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,turned,0)),V(k,k,k));
 function build(){
  built=true;indoor=0;
  const plum=0x46365e,dusk=0x5c4674,wood=0xa8744a,steel=0x3a3644,trim=0x26202f,cream=0xf2e2c8;
  const p=azure.pen(frameAt(0,0,0)),{box,put,face}=p,{plaster}=surface;
  // The shell casts no shadow: the light that shapes the car comes through the roof.
  draw3d(()=>{
   for(const d of [-1,1]){
    face([d*W,0,BACK],[d*W,0,11],[d*W,H,11],[d*W,H,BACK],plum,plaster);
    box(d*(W-.06),.55,1.8,.12,1.1,18.4,trim,surface.plain);box(d*(W-.1),1.14,1.8,.2,.08,18.4,wood,surface.wood);
    // Posts of the open front.
    box(d*(W-.35),H/2,BACK,.7,H,.6,dusk,plaster);box(d*3.35,H/2,BACK,.34,H,.4,steel);
   }
   face([-W,H,BACK],[W,H,BACK],[W,H,11],[-W,H,11],0x33284a,plaster);face([-W,0,11],[W,0,11],[W,H,11],[-W,H,11],plum,plaster);
   box(0,H-.35,BACK,2*W,.7,.62,dusk,plaster);
   // The roller doors, rolled up, with their rails.
   for(const x of [-6.1,0,6.1]){put('drum',x,H-.62,BACK+.4,.34,5.6,.34,steel,surface.plain,0,0,PI/2);for(let i=0;i<3;i++)box(x,H-.86-.17*i,BACK+.05,5.6,.15,.06,i%2?0x575064:0x4b4458)}
   // Beams, and the long lights between them.
   for(let z=-5.6;z<10;z+=2.8)box(0,H-.17,z,2*W,.34,.26,wood,surface.wood);
   for(const x of [-4.8,0,4.8]){box(x,H-.42,1.4,.62,.12,9.4,trim);box(x,H-.49,1.4,.42,.04,9.2,0xffeed6,lit)}
   // Behind the viewer: light walls that only the paint sees.
   box(-5.4,2.6,10.9,3.6,3.2,.1,0xffe9d2,lit);box(5.4,2.6,10.9,3.6,3.2,.1,0xd9c6ff,lit);
   // The terrace over the sea.
   for(let i=0;i<13;i++)box(-W-3+2*i,-.06,BACK-2.1,1.94,.12,4.2,i%2?0x9a6c48:0xa87a54,surface.wood);
   for(let x=-W-3;x<=W+3;x+=2.15){box(x,.52,BACK-4,.07,1.05,.07,steel)}
   for(const y of [.34,.66])box(0,y,BACK-4,25,.03,.03,steel);
   box(0,1.06,BACK-4,25,.07,.13,wood,surface.wood);box(0,.05,BACK-4.02,25,.05,.05,0xffb060,lit);
   // Three stripes in the colours of the evening run along the right wall, as on the dial.
   neonStripes.forEach((c,i)=>{const y=3.35-.3*i,h=[.2,.13,.08][i];box(W-.04,y,2.6,.06,h,17,c,lit)});
  },false);
  draw3d(()=>{
   // Left: a workbench with a red tool chest, a board of tools and tins of paint.
   const x=-W+.75;
   box(x,.94,-2,1.2,.09,5.2,wood,surface.wood);for(const z of [-4.4,.4])for(const d of [-.45,.45])box(x+d,.46,z,.09,.92,.09,steel);
   box(x,.3,-2,1.05,.05,4.9,steel);
   box(x+.02,.62,-3.35,1,.56,1.5,0xc63a34);for(let i=0;i<3;i++){box(x+.53,.42+.19*i,-3.35,.02,.16,1.4,0xdb4a40);box(x+.56,.46+.19*i,-3.35,.03,.03,1,0xd8d4cc)}
   box(-W+.1,2.2,-2,.06,1.6,5,0x6d567f);
   for(let i=0;i<15;i++){const z=-4.1+.3*i,l=.34+.4*azure.dice(i,3),y=2.72;box(-W+.17,y-l/2,z,.03,l,.05,i%3?0xb9bcc4:0xe0a040);box(-W+.17,y,z,.04,.1,.13,i%3?0x9a9ea8:0x3a3644)}
   for(const y of [3.15])box(-W+.3,y,-2,.5,.06,5,wood,surface.wood);
   [0xf0563c,0xf58220,0xf5c022,0x5fd6ac,0x3f9df0,0x8a3fc0,0xf272a8,0xf0e4c8,0xa80f28].forEach((c,i)=>{put('drum',-W+.32,3.36,-4.1+.52*i,.17,.34,.17,0xc9ccd2);put('drum',-W+.32,3.36,-4.1+.52*i,.176,.2,.176,c)});
   put('drum',x,1.1,-.6,.13,.24,.13,0x3f9df0);box(x+.1,1.08,-1.6,.5,.2,.7,0x3a3644);box(x,1.03,.15,.34,.08,.5,cream);
   // A lamp on the bench.
   box(x-.2,1.02,.5,.26,.05,.26,trim);box(x-.2,1.35,.5,.04,.7,.04,trim);put('cone',x+.02,1.72,.5,.2,.26,.2,0xe0a040,surface.plain,0,0,.5);put('dot',x+.06,1.6,.5,.07,.05,.07,0xffe2a8,lit);
   // Right: tyres on a rack, a stack of them and an oil drum.
   const tyre=(tx,ty,tz,flat)=>{for(let k=0;k<2;k++)put('tube',tx,ty,tz,.36-.17*k,.24,.36-.17*k,k?0xb9bcc4:0x1d1a22,surface.plain,0,0,flat?0:PI/2);if(!flat)put('drum',tx,ty,tz,.19,.08,.19,0x8e929c,surface.plain,0,0,PI/2);
    const ring=(y,s)=>{for(let j=0;j<16;j++){const a=2*PI*j/16,b=2*PI*(j+1)/16,q=(r,t)=>flat?[tx+r*cos(t),ty+y,tz+r*sin(t)]:[tx+y,ty+r*cos(t),tz+r*sin(t)];face(q(.19,a),q(.19,b),q(.36,b),q(.36,a),0x232028,surface.plain)}};ring(.12);ring(-.12)};
   for(const y of [.62,1.62]){box(W-.55,y-.42,-3.4,.7,.06,3.5,steel);for(let i=0;i<4;i++)tyre(W-.55,y,-4.7+.86*i,false)}
   for(const z of [-5.1,-1.7])for(const d of [-.3,.3])box(W-.55+d,1.05,z,.07,2.1,.07,steel);
   for(let i=0;i<4;i++)tyre(W-1+.05*(i%2),.13+.25*i,.6,true);
   put('drum',W-.8,.48,-6.2,.34,.96,.34,0x2f7f96);for(const y of [.2,.76])put('drum',W-.8,y,-6.2,.36,.05,.36,0x256577);
   put('drum',-W+.95,.42,-6.1,.4,.84,.4,cream,plaster);
  },true);
  draw3d(()=>{
   azure.palm(azure.pen(frameAt(-8.3,-1.2,BACK-6.5,.6,.72)),3);azure.palm(azure.pen(frameAt(8.9,-2,BACK-7.5,2.2,.8)),7);azure.palm(azure.pen(frameAt(-13.2,-2,BACK-9,1.7,.8)),5);
   azure.yacht(azure.pen(frameAt(-30,-8,-88,1.2,1)),2);azure.sloop(azure.pen(frameAt(15,-8,-74,2.3,1.1)),4);azure.sloop(azure.pen(frameAt(38,-8,-150,.7,1.2)),5);azure.sloop(azure.pen(frameAt(-62,-8,-190,.4,1.3)),1);
   azure.lighthouse(azure.pen(frameAt(-68,2,-215,0,1)));
   // Its cape, and islands further out.
   const land=azure.pen(frameAt(0,0,0));
   for(const [lx,lz,w,h,d,c] of [[-70,-222,34,12,24,0x5c4a52],[-100,-240,60,22,34,0x544a58]])land.put('ball',lx,-8,lz,w,h,d,c,surface.rock);
   for(let i=0;i<9;i++){const a=azure.dice(i,61),b=azure.dice(i,67);land.put('ball',70+15*i,-8,-330-26*a,17+9*b,(12+20*a)*(1-abs(i-5)/8),16,[0x5a465c,0x64505e,0x503e58][i%3],surface.rock,3*a,0,.3*b)}
  },false);
  // A deep bowl of cactus in the corner, and the sign over the stripes.
  const sign=(text,w,h,colour,x,y,z,ry)=>{
   const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:turned(texture(1024,256,c=>{
    c.font='italic 1000 210px Arial';c.textAlign='center';c.textBaseline='middle';c.shadowColor=colour;c.shadowBlur=26;c.lineJoin='round';
    c.strokeStyle=colour;c.lineWidth=16;c.strokeText(text,512,132,900);c.shadowBlur=0;c.strokeStyle='#fff4e6';c.lineWidth=6;c.strokeText(text,512,132,900)}))}));
   neon=o.material;o.position.set(x,y,z);o.rotation.y=ry;hall.add(o)
  };
  sign('SORA',3.8,.95,'#ff6a9e',W-.12,4.0,-1.9,-PI/2);
  makeFloor();
  hall.fog=scene.fog
 }

 // What the player won stands at the back, each trophy as good as their best place.
 let won='',cabinet=null;
 function trophies(){
  const best=cups.list.map(({id})=>cups.best(id)),now=best.join();if(now===won)return;
  won=now;cabinet?.removeFromParent();cabinet=new T.Group();hall.add(cabinet);
  cups.list.forEach(({id},i)=>{
   if(!best[i]||best[i]>3)return;
   // Always right of the car: on the left stands the text.
   const k=world.mirrored?-1:1,x=k*(3.9+1.45*i)+(world.mirrored?.9:0),z=-5.6+.35*i,o=podium.trophy(id,best[i]);o.position.set(x,1.06,z);o.rotation.y=k*(id==='sora'?-.55:.2);o.scale.setScalar(1.25);cabinet.add(o);
   draw3d(()=>{const {box}=azure.pen(frameAt(x,0,z,-.3*k));box(0,.5,0,.7,1,.7,0x2a2138,surface.plain);box(0,1.03,0,.8,.06,.8,0xa8744a,surface.wood);box(0,.96,.37,.5,.03,.03,neonStripes[i],lit)},true,cabinet)
  });
  for(const m of [...podium.metals,podium.ebony])m.envMap=podium.studioLight()
 }

 // The floor: polished concrete that mirrors the hall, with the three stripes of the
 // dial running in from the sea and round the front of the car. The car stands on a
 // turntable let into it: dark glass with a ring of light.
 const mirror=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true}),eye=new T.PerspectiveCamera(),look=V();
 function makeFloor(){
  floor=new T.Mesh(new T.PlaneGeometry(2*W,18.4),new T.ShaderMaterial({fog:false,
   uniforms:{power:{value:1},mirror:{value:null},mirrored:{value:0},mirrorMatrix:{value:new T.Matrix4()},pulse:{value:0},stripes:{value:neonStripes.map(c=>new T.Color(c))}},
   vertexShader:'varying vec3 at;void main(){at=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}',
   fragmentShader:`#include <air>
   #include <surface>
   varying vec3 at;uniform sampler2D mirror;uniform float mirrored,pulse,power;uniform mat4 mirrorMatrix;uniform vec3 stripes[3];
   float band(float d,float from,float to){float w=fwidth(d);return smoothstep(from-w,from+w,d)*(1.-smoothstep(to-w,to+w,d));}
   void main(){
    vec3 ray=at-cameraPosition,v=normalize(ray),n=vec3(0.,1.,0.);
    vec4 fine=texture(surfaces,vec3(at.xz/3.1,5.)),wide=texture(surfaces,vec3(at.zx/11.+.3,5.));
    float worn=.7*wide.b+.5*fine.b;
    vec3 base=vec3(.118,.098,.135)*(.45+1.1*worn);
    // Joints between the slabs.
    vec2 joint=abs(fract(at.xz/vec2(4.75,4.6)+vec2(0.,.39))-.5);vec2 w=fwidth(at.xz)/4.7+.0018;
    base*=1.-.6*max(smoothstep(.5-w.x,.5,joint.x),smoothstep(.5-w.y,.5,joint.y));
    // The bend: straight to the sea, round toward the viewer.
    float d=at.z<0.?abs(at.x):length(at.xz),paint=0.;vec3 hue=vec3(0.);
    float a=band(d,3.95,4.4),b=band(d,3.6,3.86),c=band(d,3.36,3.52);
    hue=stripes[0]*a+stripes[1]*b+stripes[2]*c;paint=a+b+c;
    base=mix(base,hue*(.4+.3*worn),paint*.95);
    float far=length(at.xz),glass=1.-smoothstep(2.88,2.9,far);
    base=mix(base,vec3(.012,.01,.018)*(1.+.5*step(.5,fract(far*6.))*(1.-smoothstep(.02,.1,fwidth(far*6.)))),glass);
    vec2 bump=(fine.rg*2.-1.)*.012+(wide.rg*2.-1.)*.008;bump*=1.-.9*glass;
    vec3 col=base*lightOn(ray,n);
    float fresnel=.05+.06*glass+.62*pow(1.-max(-v.y,0.),3.6);
    vec3 seen=airColor(reflect(v,n))*.25;
    if(mirrored>0.){
     vec4 q=mirrorMatrix*vec4(at,1.);vec2 uv=q.xy/q.w+bump;float soft=mix(1.+1.5*fine.a,.3,glass);
     seen=vec3(0.);for(int i=-2;i<=2;i++)seen+=textureLod(mirror,uv+vec2(0.,float(i)*.004),soft).rgb*(.3-.1*abs(float(i)));
     seen/=.9;
    }
    col+=seen*fresnel*mix(1.25-.5*worn,1.,glass);
    col+=mix(vec3(1.,.6,.32)*3.,vec3(.5,1.,.85)*9.,pulse)*power*band(far,2.9,2.945)+vec3(.3,.9,.75)*pulse*band(far,2.95+2.2*(1.-pulse),3.05+2.6*(1.-pulse));
    gl_FragColor=vec4(haze(col,ray),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`}));
  floor.rotation.x=-PI/2;floor.position.set(0,0,1.8);hall.add(floor)
 }
 function reflectHall(){
  const u=floor.material.uniforms;u.mirrored.value=+(graphics.level>0);if(!graphics.level)return;
  const w=max(1,renderer.domElement.width>>1),h=max(1,renderer.domElement.height>>1);
  if(mirror.width!==w||mirror.height!==h)mirror.setSize(w,h);
  camera.updateMatrixWorld();
  look.set(0,0,-1).applyQuaternion(camera.quaternion).add(camera.position);look.y*=-1;
  eye.position.copy(camera.position);eye.position.y*=-1;
  eye.up.set(0,1,0).applyQuaternion(camera.quaternion);eye.up.x*=-1;eye.up.z*=-1;
  eye.lookAt(look);eye.updateMatrixWorld();eye.projectionMatrix.copy(camera.projectionMatrix);eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  u.mirrorMatrix.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
  const count=air.shadeInfo.value.x;air.shadeInfo.value.x=0;light(eye.position);
  floor.visible=openSea.visible=false;u.mirror.value=null;
  renderer.setRenderTarget(mirror);renderer.render(hall,eye);renderer.setRenderTarget(null);
  floor.visible=openSea.visible=true;u.mirror.value=mirror.texture;air.shadeInfo.value.x=count
 }
 // The lamps as the shaders want them, from the eye that looks.
 let dim=1,neon=null;
 const glow=k=>{lit.color.setScalar(k);neon.color.setScalar(2.2*k)};
 function light(from){
  const a=air.lampAt.value,c=air.lampHue.value;
  lights.forEach(({p,c:hue,power},i)=>{a[4*i]=p.x-from.x;a[4*i+1]=p.y-from.y;a[4*i+2]=p.z-from.z;a[4*i+3]=power*dim;c[3*i]=hue.r;c[3*i+1]=hue.g;c[3*i+2]=hue.b});
  a[4*lights.length+3]=0;air.beamAt.value.w=0
 }

 // Where to look from on each page: how far the car is turned, the eye (to the side, up
 // and away), the point it looks at and how wide.
 const views={cars:[2.5,-.5,1.35,7.9,0,.42,0,37],paint:[2.2,.3,1.7,7.2,0,.34,0,37],rims:[1.86,-1.1,.9,5.5,-.6,.2,0,37],neon:[.62,.2,1.05,7.4,0,.3,0,37],parts:[.8,-.3,1.8,7.2,0,.32,0,37]};
 const shown={turn:0,view:[...views.cars]};
 let open=false,page='cars',clockNow=0,pulse=0,dirty=false,last=0,drag=null,spun=0,trial=null,home=null;
 const panel=$('garage'),shelf=$('garageShelf'),go=$('garageGo'),trying=$('garageTry'),tuning=$('garageTuning');
 const kinds=['paint','rims','neon'];
 const wearing=()=>{const worn=wallet.look(model.id);return trial?{...worn,[trial.kind]:trial.item}:worn};
 const dearest=()=>garage.filter(c=>!wallet.owns(c.id)).sort((a,b)=>shop.cars[a.id]-shop.cars[b.id]);

 function stage(){
  car.position.set(0,.004,0);car.rotation.set(0,shown.turn,0);
  body.rotation.set(0,0,0);body.position.set(0,0,0);
  for(const w of wheels){
   const {x,z,spokes,blur}=w.userData;
   w.rotation.order='YXZ';w.rotation.y=z<0?-.32:0;w.position.set(x,model.shape.fit.radius,z);spokes.visible=true;blur.visible=false
  }
  const {contact}=graphics.shade;contact.position.y=.012;contact.rotation.set(-PI/2,0,0);contact.scale.setScalar(1);contact.material.uniforms.core.value=.8;
  tailGlow.visible=false;
  for(const f of tail)f.material.opacity=.5;
  underglow.position.y=.02;underglow.rotation.set(-PI/2,0,0);underglow.material.uniforms.power.value=1.5
 }
 // sky, lamps and view: another light in the hall and another eye, for the opening of the
 // career (scenes.js); lamps is a share of what they give, shine that of what gives light
 // itself, the car's lamps too.
 function draw({sky:over=evening,lamps=1,view=shown.view.slice(1),shine=1,clock=clockNow}={}){
  stage();skyTime.value=clock;dim=lamps;
  if(!shine){for(const f of tail)f.material.opacity=0;underglow.material.uniforms.power.value=0}
  graphics.indoors(over);air.airState.value.set(0,1e4,skyTime.value,0);
  const [x,y,z,ax,ay,az,fov]=view;
  camera.position.set(x,y,z);camera.fov=fov;camera.updateProjectionMatrix();
  camera.up.set(0,1,0);camera.lookAt(ax,ay,az);camera.updateMatrixWorld();
  sky.position.copy(camera.position);
  hall.environment=graphics.level?env:null;for(const m of coats)m.envMap=graphics.level?null:env;
  light(camera.position);graphics.shade.frame();
  floor.material.uniforms.pulse.value=pulse;floor.material.uniforms.power.value=shine;glow(shine);reflectHall();light(camera.position);
  graphics.post.begin();renderer.render(hall,camera);graphics.post.end();dim=1;glow(1)
 }
 // What the paint reflects: the hall itself without the car, from where it stands.
 const coats=new Set();car.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial)coats.add(o.material)});
 function capture(){
  const pm=new T.PMREMGenerator(renderer),from=V(0,.9,0),was=camera.position.clone();
  car.visible=false;hall.environment=null;light(from);air.shadeInfo.value.x=0;floor.material.uniforms.mirrored.value=0;sky.position.set(0,0,0);
  hall.position.y=-from.y;hall.updateMatrixWorld(true);light(V());
  env=pm.fromScene(hall,.015,.1,1500).texture;
  hall.position.y=0;hall.updateMatrixWorld(true);car.visible=true;sky.position.copy(was)
 }

 // The bars under the name: how the car compares with the best stock one. What its parts
 // add stands on top in another colour.
 const best=of=>max(...Object.values(handling).map(of));
 const traits=[['SPEED',h=>h.top],['PULL',h=>h.pull],['GRIP',h=>h.steer/h.push],['SLIDE',h=>h.slide/h.scrub**.3],['NITRO',h=>h.nitro*h.charge**.25]].map(([name,of])=>{
  const row=document.createElement('p'),bar=document.createElement('span'),own=document.createElement('i'),more=document.createElement('i'),full=best(of)*1.12;
  row.append(name,bar);bar.append(own,more);$('garageBars').append(row);
  return ()=>{const now=of(handling[model.id]),up=of(tuned(model.id,wallet.parts(model.id))),share=v=>100*clamp((v/full-.4)/.6);own.style.width=share(now)+'%';more.style.width=max(0,share(up)-share(now))+'%'}
 });
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
 const pictures=new Map();
 // One page of the shelf. Whatever stands on it is drawn again after every choice.
 function fill(){
  const at=shelf.contains(document.activeElement)&&document.activeElement.dataset.id,left=shelf.scrollLeft;
  shelf.replaceChildren();shelf.className=page;
  for(const b of $('garageTabs').children)b.setAttribute('aria-pressed',String(b.dataset.page===page));
  if(page==='cars')for(const c of garage){
   const b=el('button'),own=wallet.owns(c.id),name=el('b',c.name),price=el('small',own?'YOURS':dollars(shop.cars[c.id]),own?'own':wallet.money>=shop.cars[c.id]?'can':'');
   b.dataset.id=c.id;b.setAttribute('aria-pressed',String(c===model));
   if(pictures.has(c.id)){const img=el('img');img.src=pictures.get(c.id);img.alt='';b.append(img)}
   b.append(name,price);b.onclick=()=>choose(c.id);shelf.append(b)
  }
  else if(page==='parts')for(const part of shop.parts){
   const card=el('div'),n=wallet.level(model.id,part.id),price=wallet.price(model.id,part.id),b=el('button',price?dollars(price):'FULL'),pips=el('span','','pips'),picture=el('img');picture.src=art[part.id];picture.alt='';
   for(let i=0;i<3;i++)pips.append(el('i',undefined,i<n?'on':''));
   b.dataset.id=part.id;b.setAttribute('aria-disabled',String(!price||!wallet.owns(model.id)||price>wallet.money));b.ariaLabel=price?part.name+' level '+(n+1)+' for '+dollars(price):part.name+' is full';
   card.append(el('b',part.name),pips,el('small',part.about),picture,b);
   b.onclick=()=>{if(wallet.owns(model.id)&&wallet.upgrade(model.id,part.id)){dirty=true;bought()}else refuse()};shelf.append(card)
  }
  else for(const x of shop[page]){
   const b=el('button'),chip=el('i'),own=wallet.has(page,x.id),color=x.color??(page==='paint'?model.shape.fit.paint:page==='rims'?model.shape.fit.blur:null);
   b.dataset.id=x.id;b.title=x.name;b.ariaLabel=x.name+(own?'':prized(x)?', '+wonBy(x):', '+dollars(x.price));b.className=(own?'own ':'')+(x.finish||'');
   if(color!==null)chip.style.setProperty('--c','#'+new T.Color(color).getHexString());else chip.className='none';
   b.setAttribute('aria-pressed',String(wearing()[page]===x));
   b.append(chip,el('small',own?'':x.cup?'CUP':x.secret?'FIND':x.rival?'DUEL':x.price<1000?'$'+x.price:'$'+x.price/1000+'K'));b.onclick=()=>tryOn(page,x);shelf.append(b)
  }
  if(at)shelf.querySelector('[data-id="'+at+'"]')?.focus({preventScroll:true});shelf.scrollLeft=left
 }
 const wonBy=x=>x.cup?'for winning the '+cups.find(x.cup).name:x.rival?'for beating '+x.rival.toUpperCase()+' in the career':'for finding every secret place of '+(x.secret==='all'?'the first three roads':worlds[x.secret].name);
 function paint(){
  const own=wallet.owns(model.id),{money}=wallet,item=trial?.item,price=!own?shop.cars[model.id]:item?item.price:0,short=price-money,prize=own&&prized(item);
  fill();traits.forEach(show=>show());
  $('garageMoney').textContent=dollars(money);
  $('garageName').textContent=model.name;$('garageAbout').textContent=model.about;
  $('garageState').textContent=!own?'Not yours yet':item?item.name+(['metal','matte','pearl'].includes(item.finish)?' · '+item.finish:''):kinds.includes(page)?wearing()[page].name:wallet.parts(model.id)?'Tuned':'Stock';
  go.textContent=prize?item.cup?'WIN THE '+cups.find(prize).name:'NOT FOR SALE':!price?'DRIVE　❯❯':short>0?dollars(short)+' TO GO':'BUY　'+dollars(price);
  go.classList.toggle('buy',price>0);go.disabled=short>0||!!prize;
  // Any car can be tried on the first sector, where nothing is saved or earned.
  trying.hidden=own;trying.href=world.query+'&practice=1&car='+model.id;
  tuning.hidden=page!=='parts'||!own;
  const parts=shop.parts.some(p=>wallet.level(model.id,p.id)),on=wallet.tuning(model.id);
  tuning.disabled=!parts;tuning.setAttribute('aria-pressed',String(parts&&on));tuning.textContent=parts?on?'PARTS ON':'PARTS OFF':'NO PARTS YET';
  $('garageHint').textContent=prize&&!item.cup?'Yours '+wonBy(item):!wallet.saved?'This browser saves nothing: money and cars last until you close the page':!own&&kinds.includes(page)?'Buy the car first to paint it':page==='parts'?'Times with parts on have a leaderboard of their own':page==='neon'?'Shines brightest at night':'';
  refresh()
 }
 // The button on the start screen: what there is to spend, in gold once it buys a car.
 function refresh(){
  const {money}=wallet,next=dearest()[0];
  $('garageBtn').querySelector('span').textContent=dollars(money);$('garageBtn').classList.toggle('can',!!next&&shop.cars[next.id]<=money)
 }
 function turnTo(name){page=name;trial=null;dress();paint();if(reduceMotion){shown.view=[...views[page]];shown.turn=views[page][0]}wake()}
 function choose(id){
  if(id===model.id)return;
  trial=null;takeCar(id);rev();paint();wake()
 }
 function tryOn(kind,item){
  // What is owned goes on at once, the rest to look at first.
  if(wallet.owns(model.id)&&wallet.has(kind,item.id)){wallet.wear(kind,item.id,model.id);pictures.delete(model.id);trial=null}else trial={kind,item};
  dress(wearing());paint();wake()
 }
 function bought(){pulse=1;chime();paint();wake()}
 function refuse(){paint()}
 go.onclick=()=>{
  if(!wallet.owns(model.id)){if(wallet.buyCar(model.id)){takeCar(model.id);trial=null;rev();bought()}else refuse();return}
  if(trial){const {kind,item}=trial;if(wallet.buy(kind,item.id,model.id)){pictures.delete(model.id);trial=null;dress();bought()}else refuse();return}
  panel.close()
 };
 tuning.onclick=()=>{wallet.tune(model.id,!wallet.tuning(model.id));dirty=true;paint()};
 for(const b of $('garageTabs').children)b.onclick=()=>turnTo(b.dataset.page);
 // Sounds of its own, since those of a ride are off here.
 let bus=null;
 function ready(){if(muted)return false;sound();if(!audio)return false;if(!bus){bus=audio.createGain();bus.connect(audio.destination)}return true}
 function chime(){if(ready())[64,71,76,83].forEach((key,i)=>note(key,.5,.07,audio.currentTime+.07*i,bus))}
 function rev(){
  if(!ready())return;
  recording(audio,recordings.engineMid,b=>{
   const t=audio.currentTime,src=audio.createBufferSource(),gain=audio.createGain(),{pull}=handling[model.id],[key,hz,colour]=model.voice,high=(1.25+.02*pull)*key,tone=audio.createBiquadFilter();
   tone.type='peaking';tone.Q.value=.8;tone.frequency.value=hz;tone.gain.value=colour;
   src.buffer=b;src.loop=true;src.playbackRate.setValueAtTime(.55*key,t);src.playbackRate.exponentialRampToValueAtTime(high,t+.28);src.playbackRate.exponentialRampToValueAtTime(.5*key,t+1.15);
   gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.3,t+.08);gain.gain.setValueAtTime(.3,t+.35);gain.gain.exponentialRampToValueAtTime(.0001,t+1.2);
   src.connect(tone).connect(gain).connect(bus);src.start(t);src.stop(t+1.22)
  })
 }
 // The car follows a drag to the side, or the arrow keys.
 panel.addEventListener('pointerdown',e=>{if(e.target===panel){drag={x:e.clientX,from:spun};panel.setPointerCapture(e.pointerId)}});
 panel.addEventListener('pointermove',e=>{if(drag){spun=drag.from+(e.clientX-drag.x)*(world.mirrored?-.0075:.0075);wake()}});
 for(const end of ['pointerup','pointercancel'])panel.addEventListener(end,()=>{drag=null});
 panel.addEventListener('keydown',e=>{
  if(e.code!=='ArrowLeft'&&e.code!=='ArrowRight')return;
  e.preventDefault();spun+=(e.code==='ArrowLeft')===world.mirrored?.2:-.2;wake()
 });
 // Its own frames while it is open: the eye glides to the page's view. With reduced
 // motion it is there at once, and only what changes is drawn.
 let due=false;
 function wake(){if(open&&!due){due=true;requestAnimationFrame(frame)}}
 function frame(now){
  due=false;if(!open)return;
  const dt=min(.05,max(0,(now-last)/1000));last=now;clockNow+=dt;pulse=max(0,pulse-1.6*dt);
  const ease=reduceMotion?1:1-exp(-5.5*dt),to=views[page];
  if(!drag&&!reduceMotion&&page==='cars')spun+=.12*dt;
  to.forEach((v,i)=>shown.view[i]+=(v-shown.view[i])*ease);
  shown.turn=shown.view[0]+spun;
  if(pictures.size<garage.length)photograph();
  draw();if(!reduceMotion||pulse||pictures.size<garage.length)wake()
 }
 // A picture of every car for the shelf, one a frame, from the side in its own colours.
 const studio=new T.Scene(),lens=new T.PerspectiveCamera(9.6,2.3,1,40);
 function photograph(){
  const c=garage.find(c=>!pictures.has(c.id)),was=model,clear=renderer.getClearColor(new T.Color()),size=renderer.getSize(new T.Vector2()),ratio=renderer.getPixelRatio();
  model=c;for(const refit of refits)refit();
  stage();car.rotation.y=2.18;graphics.indoors(evening);air.airState.value.set(0,1e4,0,0);air.shadeInfo.value.x=0;
  studio.add(car,sun,ambient);studio.fog=scene.fog;studio.environment=env;graphics.shade.contact.visible=underglow.parent.visible=false;
  lens.position.set(0,2.1,17);lens.lookAt(0,.8,0);lens.updateMatrixWorld();light(lens.position);
  renderer.setPixelRatio(1);renderer.setSize(368,160,false);renderer.setClearColor(0x2a1d3d,1);renderer.render(studio,lens);
  const {canvas}=texture(368,160,g=>g.drawImage(renderer.domElement,0,0)).source.data.getContext('2d');pictures.set(c.id,canvas.toDataURL('image/jpeg',.9));
  renderer.setClearColor(clear);renderer.setPixelRatio(ratio);renderer.setSize(size.x,size.y);
  hall.add(car,sun,ambient);graphics.shade.contact.visible=true;
  model=was;for(const refit of refits)refit();dress(wearing());
  if(page==='cars')fill()
 }
 // Takes the car, the sky and the sun into the hall, or gives them back.
 function borrow(on){
  if(!on){mirror.setSize(1,1);dress();scene.add(car,sky,water,sun,ambient);Object.assign(graphics.tune,was);tailGlow.visible=true;return}
  // After a crash the car is black and its lights are out.
  crashFX.stop();
  if(!built)build();
  trophies();
  hall.add(car,sky,openSea,sun,ambient);was={...graphics.tune};Object.assign(graphics.tune,{shafts:.1,flare:.35,haze:0});
  if(!env){light(V());graphics.indoors(evening);capture()}
 }
 function enter(){
  borrow(true);
  open=true;dirty=false;home=model.id;page='cars';trial=null;spun=0;shown.view=[...views.cars];shown.turn=views.cars[0];
  document.body.dataset.garage='';panel.showModal();paint();go.focus();last=performance.now();
  volume();draw();wake()
 }
 let was=null;
 function leave(){
  if(!open)return;
  // A car that was only looked at stays here.
  // In practice it may be the one that is tried.
  if(!wallet.owns(model.id)&&(model.id!==home||!practice))takeCar(practice||wallet.owns(home)?home:'coupe');
  open=false;borrow(false);
  delete document.body.dataset.garage;paint();
  if(dirty||mode==='crash'||run.car!==model.id){reset();change('ready')}
  // What is left to save for after the shopping.
  const paid=$('notice').querySelector('.payout');if(paid)paid.outerHTML=payout();
  window.draw();$('start').focus()
 }
 panel.addEventListener('close',leave);
 $('garageClose').onclick=()=>panel.close();
 $('garageBtn').onclick=enter;
 paint();
 return {enter,draw,look:draw,borrow,hall,rev,frame,draw3d,frameAt,park:stage,turnTo,choose,views,shown,pictures,refresh,get next(){return dearest()[0]},get open(){return open},get page(){return page}}
})();
