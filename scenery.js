'use strict';
// Builds the world in sections of 64 m: the shapes that road.js and the world
// files put down, merged per material, and the instanced props beside the road.
// Build one set of draw buffers for each section of the route.
const cube=new T.BoxGeometry().toNonIndexed(),stone=new T.DodecahedronGeometry(1),leaf=new T.IcosahedronGeometry(1,0),trunk=new T.CylinderGeometry(.6,1,1,6).toNonIndexed();
const parts=[];
const pine=new T.ConeGeometry(1,1,7).toNonIndexed(),drum=new T.CylinderGeometry(1,1,1,14).toNonIndexed(),pole=new T.CylinderGeometry(.55,1,1,6,1,true).toNonIndexed(),dome=new T.SphereGeometry(1,14,6,0,PI*2,0,PI/2).toNonIndexed();
// What each shape is made of when it is just `solid` (materials.js).
stone.made=surface.rock;leaf.made=pine.made=surface.tuft;trunk.made=surface.bark;pine.made=surface.spruce;drum.made=dome.made=surface.plaster;pole.made=surface.steel;
// bulk: how big the thing that is being drawn looks from afar, in metres.
let group,buffers,indoor=0,bulk=1/0;
// Surfaces share the buffer of `solid`: their uv says which it is and how
// deep it stands in a tunnel. half: half the width of the road, for the pavement.
// A travelling light, batched with the other bulbs in the section.
const pulse=phase=>({phase:2+phase});
function emit(mat,p,color,u=0,v=0,half=7){
const made=mat;
if(mat.phase!==undefined){u=mat.phase;v=indoor;mat=lit}
else if(mat.kind!==undefined||mat===solid||mat===lit){u=mat.kind??0;v=mat.way??indoor;if(mat!==lit)mat=solid}
let b=buffers.get(mat);if(!b){b={p:[],c:[],uv:[],half:[],bulk:[]};buffers.set(mat,b)}
if(b.p.length%9===0)b.bulk.push(bulk);b.p.push(p.x,p.y,p.z);b.c.push(color.r,color.g,color.b);b.uv.push(u,v);if(mat===pavement)b.half.push(half);
if(b.p.length%9===0)if(made.cell!==undefined)fuller(b.p,b.uv,made);else if(made.full)enlarge(b.p)}
// One spray at the point p, `wide` metres across, in a crown that faces `way` there.
const spray=(p,way,wide,color,made)=>{const card={kind:sprayOf(made,wide),way:cardWay(way)};bulk=wide;for(let j=0;j<3;j++)emit(card,p,color);bulk=1/0};
// A clump of leaves or needles: sprays all over a ball of rx by ry by rz in the frame m, darker
// inside and below. `coarse` makes them larger and fewer.
const leafSpot=V(),leafOut=V(),leafWay=new T.Matrix3(),leafTint=new T.Color();
function foliage(m,rx,ry,rz,col,made=surface.tuft,k=0,coarse=1){
 const wide=clamp(.72*Math.cbrt(rx*ry*rz)+.42,.45,3.4)*coarse,area=12.57*((rx*ry)**1.6/3+(rx*rz)**1.6/3+(ry*rz)**1.6/3)**.625,n=max(5,Math.round(2.6*area/(wide*wide))),scale=m.getMaxScaleOnAxis(),inner=r=>max(.45*r,r-.34*wide);
 const c=new T.Color(col),dice=(i,j)=>{const x=sin(i*12.99+j*78.23+k*37.7)*4375.5;return x-floor(x)};leafWay.setFromMatrix4(m);
 for(let i=0;i<n;i++){
  const y=1-2*(i+.5)/n,a=i*2.39996+k,q=sqrt(1-y*y),deep=dice(i,1),far=.72+.32*deep;
  leafOut.set(q*cos(a),y,q*sin(a));leafSpot.set(leafOut.x*inner(rx)*far,leafOut.y*inner(ry)*far,leafOut.z*inner(rz)*far).applyMatrix4(m);
  leafOut.set(leafOut.x/rx,leafOut.y/ry,leafOut.z/rz).normalize().applyMatrix3(leafWay).normalize();
  leafTint.copy(c).multiplyScalar((.84+.2*y+.2*(dice(i,5)-.5))*(.72+.34*deep));leafTint.r*=.93+.14*dice(i,2);leafTint.b*=.85+.3*dice(i,3);
  spray(leafSpot,leafOut,wide*scale*(.85+.3*dice(i,4)),leafTint,made)
 }
}
// In the snow, pale ground and rock are snow.
const snowed=(made,s,color)=>snowy(s)&&color.g>.2&&made!==surface.plain?surface.snow:made;
// Group static lights by section. The camera-facing vertices are expanded in view
// space. They fade from `near` to `far` metres away.
const lampMaterial=(near,far)=>new T.ShaderMaterial({
 ...added,
 vertexShader:`attribute vec3 tint;attribute float radius;
 varying vec2 corner;varying vec3 glow,ray;
 void main(){
  ray=position-cameraPosition;vec4 seen=modelViewMatrix*vec4(position,1.);
  corner=uv*2.-1.; glow=tint*(1.-smoothstep(${near}.,${far}.,-seen.z));
  seen.xy+=radius*(uv-.5);
  gl_Position=projectionMatrix*seen;
 }`,
 fragmentShader:`#define LASTING
#include <air>
varying vec2 corner;varying vec3 glow,ray;
 void main(){
 float r=length(corner);float falloff=pow(max(0.,1.-r),2.65);
 gl_FragColor=vec4(glow*mix(.08,1.,airDark.z)*(1.-hazeAmount(ray)),falloff);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`
}),lamps=lampMaterial(80,290),farLamps=lampMaterial(900,1900);
function batchLights(section,material=lamps){
 const pos=[],tint=[],uv=[],radius=[];
 for(let lamp of section.children.slice())if(lamp.isSprite){
  const c=lamp.material.color.clone().multiplyScalar(lamp.material.opacity);
  for(let corner of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   uv.push(...corner);pos.push(...lamp.position.toArray());tint.push(c.r,c.g,c.b);radius.push(lamp.scale.x)
  }
  section.remove(lamp);lamp.material.dispose()
 }
 if(!pos.length)return;
 const g=new T.BufferGeometry();
 for(let [name,v,n] of [['position',pos,3],['uv',uv,2],['radius',radius,1],['tint',tint,3]])
  g.setAttribute(name,new T.Float32BufferAttribute(v,n));
 section.add(new T.Mesh(g,material))
}
// The normal of round ground: at every corner the mean of the faces that meet there, unless
// they meet at a sharp edge. Only for stone, grass, snow and sand, and for what is `fine`,
// whose faces all know their outside; all else is flat.
const round=new Set(['rock','moss','sandstone','grass','litter','heath','snow','sand','smooth','carved'].map(k=>surface[k].kind)),fine=new Set([surface.smooth.kind,surface.carved.kind,surface.sheer.kind]);round.add(surface.sheer.kind);
function soften(b){
 const {p,uv}=b,n=p.length/9,soft=new Float32Array(p.length),sum=new Map(),face=[],key=(i,k)=>Math.round(p[i]*k)*73856093^Math.round(p[i+1]*k)*19349663^Math.round(p[i+2]*k)*83492791;
 for(let t=0;t<n;t++){
  if(!round.has(uv[t*6]))continue;const i=t*9,exact=fine.has(uv[t*6]),ux=p[i+3]-p[i],uy=p[i+4]-p[i+1],uz=p[i+5]-p[i+2],vx=p[i+6]-p[i],vy=p[i+7]-p[i+1],vz=p[i+8]-p[i+2];
  let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;if(y<0&&!exact){x=-x;y=-y;z=-z}
  face.push(t,x,y,z);for(const k of [i,i+3,i+6]){const id=key(k,exact?800:20),s=sum.get(id);if(s){s[0]+=x;s[1]+=y;s[2]+=z}else sum.set(id,[x,y,z])}
 }
 for(let f=0;f<face.length;f+=4){
  const [t,x,y,z]=[face[f],face[f+1],face[f+2],face[f+3]],l=Math.hypot(x,y,z)||1,exact=fine.has(uv[t*6]);
  for(let c=0;c<3;c++){const i=t*9+c*3,[a,b,d]=sum.get(key(i,exact?800:20)),m=Math.hypot(a,b,d)||1,near=(a*x+b*y+d*z)/(l*m)>(exact?.68:.55);soft[i]=near?a/m:x/l;soft[i+1]=near?b/m:y/l;soft[i+2]=near?d/m:z/l}
 }
 b.soft=soft;return b
}
function flush(){
batchLights(group);
for(let [m,b] of buffers){let g=new T.BufferGeometry();if(m===solid)g.setAttribute('soft',new T.BufferAttribute(soften(b).soft,3));for(let [key,arr,n] of [['position',b.p,3],['color',b.c,3],['uv',b.uv,2],['halfWidth',b.half,1]])if(arr.length)g.setAttribute(key,new T.Float32BufferAttribute(arr,n));
 if(m===pavement)g.computeVertexNormals();
 const o=new T.Mesh(g,m===facade?streetFront:m);o.castShadow=m===solid||m===facade;group.add(o)}
const lv=typeof graphics==='object'?graphics.level:graphicsLevel;if(lv)addDetail(group,lv);
group.userData.turf=turfOf(group.userData.s,buffers.get(solid));
scene.add(group);parts.push(group);buffers=null}
function shape(geo,s,l,y,w,h,d,col,mat=solid,rot=0,tilt=0){
let point=at(s,l,y),a=angles[floor(s)],color=new T.Color(col);
let m=new T.Matrix4().compose(point,new T.Quaternion().setFromEuler(new T.Euler(0,-a+rot,tilt,'YXZ')),V(w,h,d)),p=geo.attributes.position;
const v=V(),was=indoor;
if(mat===solid)mat=snowed(geo.made||(min(w,h,d)>1.9?surface.plaster:surface.plain),s,color);
// A portal's headwall stands outside, whatever is above or beside the tube.
if(abs(l)>8.1+out(s,l)||y>7)indoor=0;
bulk=bulkOf(geo,w,h,d);
for(let j=0;j<p.count;j++)emit(mat,v.fromBufferAttribute(p,j).applyMatrix4(m),color);
indoor=was;bulk=1/0}
// The side of a square as big as the front of a thing: a cable is thin, but long
// enough to show. A lucky number of its own makes it count for up to twice that, so
// a hundred equal things don't come up together.
let luck=0;
const bulkOf=(geo,w,h,d)=>{if(!geo.boundingBox)geo.computeBoundingBox();luck=(luck+.618)%1;
 const {min:a,max:b}=geo.boundingBox,x=abs(w*(b.x-a.x)),y=abs(h*(b.y-a.y)),z=abs(d*(b.z-a.z));return sqrt(max(x*y,y*z,z*x))*(1+luck)};
const box=(...args)=>shape(cube,...args);
function quad(m,a,b,c,d,col,from=0,to=1,endCol=col){
let t=new T.Color(col),e=new T.Color(endCol);
if(m===solid&&a.distanceToSquared(c)>16)m=surface.plaster;
// Where two corners meet, one triangle does.
if(!a.equals(b)&&!b.equals(c)){emit(m,a,t,0,from);emit(m,b,t,1,from);emit(m,c,e,1,to)}
if(!c.equals(d)&&!d.equals(a)){emit(m,c,e,1,to);emit(m,d,e,0,to);emit(m,a,t,0,from)}}
// A band along the road from l to r metres to the side and y to h high (l2 and r2
// at its far end). By itself it is grass, rock where steep, or concrete and
// paint when it is narrow; pass `lit` for one that glows.
function strip(s,e,l,r,y,col,h=y,m=bandOf(s,abs(r-l),abs(h-y),col),l2=l,r2=r){quad(m,at(s,l,y),at(s,r,h),at(e,r2,h),at(e,l2,y),col)}
const bandOf=(s,w,h,col)=>w<.5&&h>2||w<3&&w>1&&h<3?surface.plaster:w<3?surface.plain:indoor>.01?surface.concrete:snowed(h>.75*w?surface.rock:surface.grass,s,new T.Color(col));
function signTex(label,bg,fg){
return signMaterial(turned(texture(512,128,c=>{c.fillStyle=bg;c.fillRect(0,0,512,128);c.fillStyle=fg;c.font='italic 1000 80px Arial';c.textAlign='center';c.fillText(label,256,92,478)})),1.6,true,true)}

// Roadside detail above LOW: the Blender props in props.js
// become one InstancedMesh per kind and section, lit like `solid`. Geometry is
// shared and built once; LOW builds none of this and the world is unchanged.
// Its own copy of `solid`: sharing one material with plain meshes would
// switch shader programs back and forth every frame.
const detailGeo={},detailTint={},detailMat=surfaceMaterial(),detailMats={};
const madeOf={round:'tuft',pine:'spruce',cypress:'cypress',leaf:'leaf',rock:'rock',village:'plaster'};
for(const [k,{position,color,surface:made}] of Object.entries({...props,...world.props})){
 const g=new T.BufferGeometry(),p=[...position],uv=[],own=surface[made||madeOf[k]||'plain'];
 for(let i=0;i<p.length;i+=9){
  // The trunk of a tree is what stays near its middle.
  const wood=own.cell!==undefined&&[0,3,6].every(j=>Math.hypot(p[i+j],p[i+j+2])<.32),{kind}=wood?surface.wood:own;
  uv.push(kind,0,kind,0,kind,0);if(own.cell!==undefined&&!wood)fuller(p,uv,own,i)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('color',new T.Float32BufferAttribute(color,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.computeVertexNormals();g.computeBoundingSphere();detailGeo[k]=g
}
// Moving detail: a copy of a material whose vertex shader moves each instance
// with the ride clock (frozen before the start, like the clouds). `code` works
// on the prop's own coordinates (Y up, nose -Z) with `t`, the clock offset by the instance's
// place. `rot` turns a pair of axes; `orbit` flies a circle of radius r round
// the instance's origin, banked toward its centre.
const leafy={value:0},animate={clock:skyTime,dusk:night,leafy,metres:{get value(){return run.s}}};
function moving(base,key,code){
 const m=base.clone();
 m.onBeforeCompile=shader=>{
  base.onBeforeCompile(shader);Object.assign(shader.uniforms,animate);
  shader.vertexShader=`uniform float clock,dusk,leafy,metres;uniform sampler2D cloudField;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 orbit(vec3 p,float r,float a,float bank){p.xy=rot(bank)*p.xy;p.x+=r;p.xz=rot(-a)*p.xz;return p;}
`+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float t=clock+instanceMatrix[3].x*.37+instanceMatrix[3].z*.23;
 ${code}`)
 };
 m.customProgramCacheKey=()=>key+base.customProgramCacheKey();
 return m
}
// Trees bend in the wind by the square of their height. Turbine rotors turn
// about their hub. Gulls circle, flapping in bursts between glides; paragliders
// circle wider and slower. Boats rock and sail a slow circle, balloons rise,
// sink and drift. The lighthouse beam turns and brightens with dusk.
// Lights that ride along (masthead, burner) share their prop's motion.
const hub=props.rotor.hub,sway=moving(detailMat,'sway',`transformed.xz+=turnedBy(tree(instanceMatrix[3].xz,9.,max(transformed.y,0.)/9.),instanceMatrix);`);
const sail=`transformed.xy=rot(.07*sin(t*.9))*transformed.xy;transformed.zy=rot(.04*sin(t*1.3))*transformed.zy;
 transformed=orbit(transformed+vec3(0,.25*sin(t*1.1),0),16.,t*.08,0.);`;
const drift=`transformed.xz=rot(t*.03)*transformed.xz;transformed+=vec3(6.*sin(t*.04),3.*sin(t*.11),0);`;
for(const k of ['round','pine','cypress'])detailMats[k]=sway;
Object.assign(detailMats,{
 rotor:moving(detailMat,'rotor',`vec2 hub=vec2(${hub[0]},${hub[1]});transformed.xy=rot(1.1*t)*(transformed.xy-hub)+hub;`),
 gull:moving(detailMat,'gull',`transformed.y+=abs(transformed.x)*.55*sin(t*9.)*smoothstep(-.3,.5,sin(t*.7));
 transformed=orbit(transformed,10.,t*.5,.45)+vec3(0,1.5*sin(t*.3),0);`),
 glider:moving(detailMat,'glider',`transformed=orbit(transformed,18.,t*.16,.3)+vec3(0,2.*sin(t*.2),0);`),
 boat:moving(detailMat,'boat',sail),mastlight:moving(lit,'mastlight',sail),
 balloon:moving(detailMat,'balloon',drift),burner:moving(lit,'burner',drift),
 beam:moving(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false,...added}),
  'beam',`transformed.xz=rot(t*.8)*transformed.xz;vColor*=(.1+.9*dusk)*(1.-smoothstep(1700.,2000.,distance(instanceMatrix[3].xz,cameraPosition.xz)));`)
});
// What flies, sails or shines casts no shadow: a shadow would not move along.
const shadeless=new Set(['rotor','gull','glider','boat','mastlight','balloon','burner','beam','leaf','globe','windows','wire']);
// Culling bounds that hold each moving kind's whole path.
detailGeo.rotor.boundingSphere.set(V(...hub),12);
for(const [k,y,r] of [['gull',0,15],['glider',4,28],['boat',4,24],['mastlight',4,24],['balloon',10,24],['burner',10,24],['beam',0,42]])
 detailGeo[k].boundingSphere.set(V(0,y,0),r);
// Lamp globes and village windows are unlit, like the town's windows: drawn
// with `lit` in its window colours, they shine and glow up at night.
for(const k of ['globe','windows'])detailMats[k]=lit;
// Instance colours multiply the baked colour, the first of each palette:
// ratios that shift a prop toward the other colours. A world can bring its own.
const palettes={round:[0xa43e53,0x742956,0xd97565,0x4c2850,0xbe4a67],pine:[0x4c2854,0x32203f,0x72365b],
 cypress:[0x742956,0x4c2854,0x9b495d],rock:[0x6a4056,0x563044,0x54384f,0x744359],
 balloon:[0xe47569,0x4fc9c4,0xffab68,0xb45cb0],glider:[0xff5d9e,0x4fc9c4,0xffab68],leaf:[0xe47569,0xd97565,0xa43e53,0xffab68,0xffd28a]};
for(const [k,colors] of Object.entries({...palettes,...world.tints})){
 const b=new T.Color((palettes[k]||colors)[0]);
 detailTint[k]=colors.map(h=>{const c=new T.Color(h);return c.setRGB(c.r/b.r,c.g/b.g,c.b/b.b)})
}
for(const k in detailGeo)detailTint[k]??=[new T.Color(1,1,1)];
// A private LCG so the world's own rnd() sequence never moves.
let detailSeed=0;
const dr=()=>(detailSeed=(1664525*detailSeed+1013904223)>>>0)/4294967296;
// A section's props, placed by world.detail(start,tools). put(kind,lv,s,l,y,w,h,d,rot,tilt)
// adds one at s, l metres to the side and y above the road, and returns it: lv 1
// from MEDIUM up, lv 2 on HIGH only. light(kind,item) puts an unlit light on
// another item's transform, untinted at full brightness, so `lit` still finds
// its window colour. add(kind,item) takes a finished item; one that ends in a
// matrix of its own (a wire) is drawn with that.
function detailItems(start){
 detailSeed=(start+977)*40503>>>0;
 // Nothing grows where a road to a secret place leaves.
 const items={},add=(k,item)=>{if(!forks.some(f=>f.clears(item[1],item[2])))(items[k]??=[]).push(item);return item};
 const put=(k,lv,s,l,y,w,h=w,d=w,rot=0,tilt=0)=>add(k,[lv,s,l,y,w,h,d,rot,tilt,floor(dr()*detailTint[k].length),.86+.24*dr()]);
 const light=(k,item)=>add(k,item.with(9,0).with(10,1));
 world.detail(start,{put,light,add});
 return items
}
const detailM=new T.Matrix4(),detailQ=new T.Quaternion(),detailE=new T.Euler(),detailS=V(),detailC=new T.Color();
// Adds a section's instances; mesh.count picks the MEDIUM prefix or the full HIGH set.
function addDetail(part,lv){
 const list=part.userData.detail=[],items=detailItems(part.userData.s);
 for(const k in items){
  const set=items[k].sort((a,b)=>a[0]-b[0]),mesh=new T.InstancedMesh(detailGeo[k],detailMats[k]||detailMat,set.length);
  set.forEach(([,s,l,y,w,h,d,rot,tilt,c,shade,m],i)=>{
   detailQ.setFromEuler(detailE.set(0,-angles[floor(s)]+rot,tilt,'YXZ'));
   mesh.setMatrixAt(i,m||detailM.compose(at(s,l,y),detailQ,detailS.set(w,h,d)));
   mesh.setColorAt(i,detailC.copy(detailTint[k][c]).multiplyScalar(shade))
  });
  mesh.computeBoundingSphere();mesh.castShadow=!shadeless.has(k);
  mesh.userData.counts=[0,set.filter(x=>x[0]===1).length,set.length];
  mesh.count=mesh.userData.counts[lv];mesh.visible=mesh.count>0;
  part.add(mesh);list.push(mesh)
 }
}
// Adapts built sections to a new graphics level (called from graphics.js).
// Down or up between MEDIUM and HIGH only changes counts; LOW drops the meshes.
function worldDetail(lv){
 for(const part of parts){
  const list=part.userData.detail;
  if(!lv){if(list)for(const o of list){part.remove(o);o.dispose()}part.userData.detail=null}
  else if(!list)addDetail(part,lv);
  else for(const o of list){o.count=o.userData.counts[lv];o.visible=o.count>0}
 }
 for(const o of [leaves,turf,sweep.mesh])if(o){o.count=o.userData.counts[lv];if(!lv)scene.remove(o);else if(!o.parent)scene.add(o)}
}
// A leaf or a petal, folded along its rib and curled toward the tip, with a stem.
{
 const p=[],c=[],uv=[],n=5,tone=new T.Color(0xe47569),at=(t,d)=>{const w=.13*sin(PI*t**.72)*(1-.25*(t>.5?(t-.5)*2:0));return [d*w,.35*w*abs(d)+.12*t*t,.4*(t-.5)]},put=(list,k)=>{for(const v of list){p.push(...v);c.push(k*tone.r,k*tone.g,k*tone.b);uv.push(surface.leaf.kind,0)}};
 for(let i=0;i<n;i++)for(const d of [-1,1]){const a=at(i/n,0),b=at(i/n,d),e=at((i+1)/n,d),f=at((i+1)/n,0);if(i)put([a,b,e],d<0?1:.86);if(i<n-1)put([a,e,f],d<0?1.04:.9);else if(!i)put([a,e,f],1);else put([a,b,f],d<0?1:.86)}
 put([[-.007,0,-.2],[.007,0,-.2],[0,-.03,-.32]],.5);
 const g=detailGeo.leaf=new T.BufferGeometry();for(const [k,list,m] of [['position',p,3],['color',c,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(list,m));g.computeVertexNormals()
}
// Falling leaves round the camera above LOW: one mesh whose shader wraps each
// leaf into a box that follows the camera (40 m wide, from 4 m below it to
// 10 m above) as it drifts down with the clock. Leaves shrink away near the
// lens and where the world has none, and only fall once the clock runs. The wake of
// the car throws them aside and up.
const leaves=new T.InstancedMesh(detailGeo.leaf,detailMats.leaf=moving(detailMat,'leaf',`
 vec3 q=instanceMatrix[3].xyz,box=vec3(40,14,40),lo=vec3(20,4,20),p=cameraPosition+mod(q+vec3(1.3,-1.1,.7)*clock-cameraPosition+lo,box)-lo;
 transformed.xy=rot(t*3.1)*transformed.xy;transformed.yz=rot(t*2.3)*transformed.yz;
 vec3 aside=p-airWake.xyz;p+=(aside/(1.+length(aside))+vec3(0,.8,0))*airWake.w*2.6*exp(-dot(aside,aside)/20.);
 transformed=transformed*leafy*smoothstep(3.,7.,distance(p,cameraPosition))+p-q+.6*vec3(sin(t*1.7),0,cos(t*1.3));`),120);
detailSeed=7;
for(let i=0;i<120;i++){leaves.setMatrixAt(i,detailM.makeTranslation(dr()*40,dr()*14,dr()*40));leaves.setColorAt(i,detailTint.leaf[floor(dr()*detailTint.leaf.length)])}
leaves.frustumCulled=false;leaves.userData.counts=[0,60,120];
leaves.onBeforeRender=()=>{
 let n=0;for(let d=-30;d<=30;d+=10){const s=run.s+d;n+=!tunnel(s)&&world.leaves(s)}
 leafy.value=n/7*clamp(skyTime.value)
};
// Where leaves lie on the road (world.litter) the car sweeps one up every half metre. It flies
// along behind, tumbles and settles: `took` is when it took off, and its speed over x, z and up.
const sweep=(()=>{
 if(!world.litter.length)return ()=>{};
 const most=90,g=detailGeo.leaf.clone(),took=new T.InstancedBufferAttribute(new Float32Array(most*4).fill(-1e3),4),m=moving(detailMat,'swept',`float age=clock-took.x,life=1.3+fract(took.w*7.3),still=(1.-exp(-1.5*age))/1.5;
 transformed.xy=rot(age*8.+took.w*5.)*transformed.xy;transformed.yz=rot(age*6.+took.y)*transformed.yz;
 vec3 way=vec3(took.y*still,took.w*age*exp(-1.3*age)+.12*sin(age*9.+took.w),took.z*still);
 transformed=transformed*(.36+.24*fract(took.w*3.1))*smoothstep(0.,.07,age)*(1.-smoothstep(.7,1.,age/life))*smoothstep(1.,3.,distance(instanceMatrix[3].xyz+way,cameraPosition))+way;`),build=m.onBeforeCompile;
 m.onBeforeCompile=shader=>{build(shader);shader.vertexShader='attribute vec4 took;\n'+shader.vertexShader};
 g.setAttribute('took',took.setUsage(T.DynamicDrawUsage));
 const o=new T.InstancedMesh(detailGeo.swept=g,detailMats.swept=m,most),{dice}=azure;let last=0,k=0;
 for(let i=0;i<most;i++)o.setColorAt(i,detailTint.leaf[floor(dice(i,3)*detailTint.leaf.length)]);
 o.frustumCulled=false;o.layers.set(SMALL);o.userData.counts=[0,45,most];scene.add(o);
 return Object.assign(()=>{
  const {s,speed,offset,y}=run,n=o.count,a=heading(s);
  if(s<last||s>last+30){if(s<last)took.array.fill(-1e3);last=s}
  for(;last+.5<s;last+=.5){
   if(!n||y>.3||speed<14||dice(++k,1)>showerFX.amid(world.litter,last))continue;
   const i=k%n,p=at(last,offset+2.3*(dice(k,2)-.5),.12),along=speed*(.45+.4*dice(k,4)),aside=9*(dice(k,5)-.5);
   o.setMatrixAt(i,detailM.makeTranslation(p.x,p.y,p.z));o.instanceMatrix.needsUpdate=true;
   took.setXYZW(i,skyTime.value,sin(a)*along+cos(a)*aside,-cos(a)*along+sin(a)*aside,2.5+5*dice(k,6));took.needsUpdate=true
  }
 },{mesh:o})
})();
// Grass, ferns and wild flowers on whatever grass lies within 34 m of the middle of the road
// and 130 m of the car: three cards that cross, each with one of the four pictures of
// surface.sward (materials.js reads the place on it from `soft`). One mesh for all, filled
// again as the sections stream; they sway, grow a little with the distance so that they
// still show, and in the end shrink away. None on LOW, half of them on MEDIUM.
const TURF=7000,turf=(()=>{
 const p=[],c=[],uv=[],soft=[];
 for(let i=0;i<3;i++){
  const a=i*PI/3+.3,x=cos(a),z=sin(a),w=.66,away=.13*(i-1),lean=.12*(i-1);
  for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){p.push(u*w*x-(away+lean*v)*z,.74*v,u*w*z+(away+lean*v)*x);c.push(1,1,1);uv.push(surface.sward.kind,0);soft.push(.5+.5*u,1-v,0)}
 }
 const g=new T.BufferGeometry();for(const [k,list,n] of [['position',p,3],['color',c,3],['uv',uv,2],['soft',soft,3]])g.setAttribute(k,new T.Float32BufferAttribute(list,n));g.computeVertexNormals();
 const m=new T.InstancedMesh(detailGeo.turf=g,detailMats.turf=moving(detailMat,'turf',`float luck=fract(dot(instanceMatrix[3].xz,vec2(.731,.417))),field=texture(cloudField,instanceMatrix[3].xz/170.).r;
 // Mostly short grass, taller in patches, ferns in others and now and then a flower.
 int card=luck<.09+.16*smoothstep(.5,.62,field)?3:luck<.34-.5*(field-.5)?2:luck<.62?1:0;
 vSoft.xy=(clamp(soft.xy,.004,.996)+vec2(card&1,card>>1))*.5;vKind.x=${surface.sward.kind}.+.1*fract(luck*37.);
 vec2 root=instanceMatrix[3].xz,gone=root-airWake.xz;float g=gustAt(root),near=airWake.w*exp(-dot(gone,gone)/70.);
 vec2 blow=windWay*(.1+.5*g)+vec2(sin(t*2.9),cos(t*2.3))*(.05+.1*g)+near*(gone/(1.5+length(gone))*1.1+.4*vec2(sin(t*17.),cos(t*14.)));
 transformed.xz+=transformed.y*turnedBy(blow,instanceMatrix)*instanceMatrix[1].y;transformed.y*=1.-.3*min(1.,dot(blow,blow));
 float off=distance(instanceMatrix[3].xyz,cameraPosition);transformed*=(1.+.008*off)*(1.-smoothstep(95.,140.,off));`),TURF);
 m.setColorAt(0,new T.Color());m.frustumCulled=false;m.count=0;m.userData.counts=[0,0,0];m.layers.set(SMALL);scene.add(m);return m
})();
// Where they stand in a section, x, y, z and the colour of the ground, in an order that is
// as good as random: any first part of the list is spread out evenly. Any wide strip is grass
// unless its builder says otherwise, so no blue or grey one counts, nor one over the road.
function turfOf(s,b){
 const list=[],{dice}=azure,road=[],{drawn}=colorsAt(s+32).land;for(let i=-4;i<=68;i+=4){const q=min(max(0,s+i),centers.length-1);road.push([centers[q],half(q)+1])}if(!b)return list;
 for(let i=0,k=0;i<b.p.length;i+=9)if(b.uv[i/9*6]===surface.grass.kind&&!b.uv[i/9*6+1]&&b.c[i+2]<b.c[i+1]){
  const [ax,ay,az,bx,by,bz,cx,cy,cz]=b.p.slice(i,i+9),ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az,up=abs(uz*vx-ux*vz)/2;
  // As many as the triangle is wide, seen from above; a steep one has none.
  const slope=Math.hypot(uy*vz-uz*vy,ux*vy-uy*vx)/2;if(slope>1.3*up)continue;
  for(let n=up*.9+dice(i,s);n>=1;n--){
   let q=dice(++k,s),r=dice(k,s+.5);if(q+r>1){q=1-q;r=1-r}
   const x=ax+q*ux+r*vx,z=az+q*uz+r*vz;let far=1e9,on=false,low=0;for(const [o,w] of road){const d=(o.x-x)**2+(o.z-z)**2;if(d<far){far=d;low=o.y}on||=d<w*w+4}
   // Thick along the road, thinner toward the edge, and on the ledges of a drawn cliff hardly any.
   if(on||far>34**2||dice(k,s+.3)>1.35-sqrt(far)/34-(drawn&&ay-low>1.6?.75:0))continue;
   list.push([dice(k,s+.7),x,ay+q*uy+r*vy-.03,z,...b.c.slice(i,i+3)])
  }
 }
 return list.sort((a,b)=>a[0]-b[0])
}
function growTurf(){
 const near=parts.filter(g=>g.userData.turf.length&&g.userData.s>lastSection*64-140&&g.userData.s<lastSection*64+130);let n=0;
 const share=TURF/max(TURF,near.reduce((n,g)=>n+g.userData.turf.length,0));
 for(const lot of [0,1])for(const g of near){
  // The first half of the mesh is what MEDIUM draws.
  const list=g.userData.turf,from=floor(list.length*share*lot/2),to=floor(list.length*share*(lot+1)/2);
  for(let i=from;i<to;i++){
   const [luck,x,y,z,r,g,b]=list[i],k=.65+.7*azure.dice(luck,3);
   turf.setMatrixAt(n,detailM.makeRotationY(luck*60).scale(detailS.set(k,k*(.8+.5*azure.dice(luck,4)),k)).setPosition(x,y,z));turf.setColorAt(n++,detailC.setRGB(r,g,b))
  }
 }
 turf.userData.counts=[0,n>>1,n];turf.instanceMatrix.needsUpdate=turf.instanceColor.needsUpdate=true
}
// MEDIUM has no triangles to spare for it with five opponents or the police about.
const showTurf=()=>{const c=at(max(0,run.s-2),run.offset,.9+run.y);air.airWake.value.set(c.x,c.y,c.z,clamp(run.speed/50));turf.count=graphics.level<2&&contest().level?0:turf.userData.counts[graphics.level];turf.visible=turf.count>0};
// Something big that is always there, unlike the sections: it doesn't dissolve, its
// lights show from afar and it stands out of the haze (LASTING in sky.js) up to 2 km
// away. make() builds it with the usual box, shape and quad. One mesh per material,
// in a group with this name. What make() adds to the group itself and marks with
// userData.detail stays away on LOW.
let lasting,standing=false;
const landmarks=[];
// The far version of a landmark is the front of its own list of triangles: whatever
// is small comes last, in order of size, and stays away while it covers less than a
// pixel of a 1080p screen (two on LOW and MEDIUM, but for what stands there many times), or
// even less with luck. So the rest comes bit by bit, unseen. What gives light is always there: however small, it blooms.
function sorted(b,m,which=[...Array(b.p.length/9).keys()]){
 const n=which.length,small=[],order=[];
 for(const i of which)(m!==lit&&b.bulk[i]<2.2?small:order).push(i);
 const big=order.length;small.sort((i,j)=>b.bulk[j]-b.bulk[i]);for(const i of small)order.push(i);
 const g=new T.BufferGeometry();if(m===solid&&!b.soft)soften(b);
 for(const [key,from,k] of [['position',b.p,9],['color',b.c,9],['uv',b.uv,6],...m===solid?[['soft',b.soft,9]]:[]]){
  const to=new Float32Array(n*k);
  for(let at=0;at<n;at++){const src=order[at]*k;for(let j=0;j<k;j++)to[at*k+j]=from[src+j]}
  g.setAttribute(key,new T.BufferAttribute(to,k/3))
 }
 g.userData={big,small:small.map(i=>b.bulk[i])};return g
}
// The triangles of a big one in parts, cut across its longest side: what is behind the
// camera, out of the sun's box or far away then costs nothing, or less.
function parted(b,list=[...Array(b.p.length/9).keys()]){
 if(list.length<4e4)return [list];
 const mid=k=>i=>b.p[i*9+k]+b.p[i*9+k+3]+b.p[i*9+k+6],long=k=>{let low=1e9,high=-1e9;for(const i of list){const v=mid(k)(i);low=min(low,v);high=max(high,v)}return high-low},at=mid(long(0)>long(2)?0:2);
 list.sort((i,j)=>at(i)-at(j));const n=list.length>>1;return [list.slice(0,n),list.slice(n)].flatMap(l=>parted(b,l))
}
// Every frame: how much of each landmark shows from the camera.
function sift(){
 showTurf();sweep();
 for(const g of landmarks)for(const o of g.children){
  if(o.userData.detail&&!graphics.level){o.visible=false;continue}
  const {big,small}=o.geometry.userData;if(!small)continue;
  const {center,radius}=o.isInstancedMesh?o.boundingSphere:o.geometry.boundingSphere,least=(o.isInstancedMesh?.001:[.0025,.0018,.001][graphics.level])*max(0,camera.position.distanceTo(center)-radius)/(o.userData.grown||1);
  let a=0,b=small.length;while(a<b){const m=(a+b)>>1;if(small[m]>=least)a=m+1;else b=m}
  o.geometry.setDrawRange(0,3*(big+a));o.visible=big+a>0
 }
}
function landmark(name,make,seen=[-1e9,1e9]){
 lasting??=new Map([[solid,surfaceMaterial()],[lit,glowMaterial()]].map(([m,own])=>{
  const base=own.onBeforeCompile,key=own.customProgramCacheKey();
  own.onBeforeCompile=shader=>{base(shader);shader.fragmentShader='#define LASTING\n'+shader.fragmentShader.replace(dissolve,'')};
  own.customProgramCacheKey=()=>key+'-landmark';return [m,own]
 }));
 const section=[group,buffers];
 group=new T.Group();group.name=name;group.userData.seen=seen;buffers=new Map();make();batchLights(group,farLamps);
 for(const [m,b] of buffers)for(const list of parted(b)){
  const o=new T.Mesh(sorted(b,m,list),lasting.get(m)||m);o.geometry.computeBoundingSphere();o.castShadow=m!==lit;group.add(o)
 }
 scene.add(group);landmarks.push(group);[group,buffers]=section
}
// One 64 m section: the road (road.js) and what the world puts round it.
function makeSection(start){
seed=(start+71)*21317;
group=new T.Group();group.userData.s=start;buffers=new Map();
for(let s=start;s<start+64;s+=2){indoor=gloom(s);world.build(s);roadStep(s)}
indoor=0;stunts(start);
flush()}
// The section the car is in when sections were last built, and how far ahead.
let lastSection=null;
// HIGH builds and shows sections 256 m further ahead: by the time one appears
// the fog has swallowed its lights. None start more than 500 m past the finish,
// where the route's data ends.
const further=()=>graphics.level>1?256:0;
// Whether a landmark shows from s. What a driver has behind them a replay may look back at.
const shows=(g,s)=>{const [a,b]=g.userData.seen;return s>=a&&s<b+(roaming()?900:0)};
function stream(distance){
 // Keep only nearby geometry and release GPU buffers when a section leaves view.
 const cell=floor((distance+32)/64),more=further()/64,back=roaming()?6:1,built=cell+more/1e3+back/1e5;
 if(lastSection===built)return;
 lastSection=built;
 if(!standing){standing=true;world.landmarks()}
 for(const g of landmarks)g.visible=shows(g,cell*64);
 for(let i=parts.length-1;i>=0;i--){
  const chunk=parts[i],start=chunk.userData.s;
  if(start>=distance-88-64*back&&start<=distance+510+64*more)continue;
  scene.remove(chunk);
  // Instanced detail shares its geometry: free only the instance buffers.
  chunk.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.isMesh)o.geometry.dispose();if(o.isSprite)o.material.dispose()});
  parts.splice(i,1)
 }
 for(let j=max(0,cell-back);j<=cell+6+more;j++){
  const start=j*64-32;
  if(start<=total+500&&!parts.some(g=>g.userData.s===start))along(null,()=>makeSection(start))
 }
 growTurf();
 // Build one more section during spare frame time. A reset invalidates queued work.
 const upcoming=(cell+7+more)*64-32;
 function prepare(){
  if(lastSection!==built||upcoming>total+500||parts.some(g=>g.userData.s===upcoming))return;
  along(null,()=>makeSection(upcoming));
  group.visible=false;graphics.compile(group)
 }
 if(typeof requestIdleCallback==='function')requestIdleCallback(prepare,{timeout:350});
 else setTimeout(prepare,25)
}
