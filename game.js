'use strict';
const T=THREE,$=s=>document.getElementById(s),{PI,sin,cos,abs,min,max,sqrt,exp,floor}=Math;
document.title='Sora — '+world.name;$('route').textContent=$('worldName').textContent=world.name;
$('loader').textContent=world.name.toUpperCase()+'　 /　LOADING …';
const V=(...a)=>new T.Vector3(...a),clamp=(n,a=0,b=1)=>max(a,min(b,n)),mix=(a,b,t)=>a+(b-a)*t;
let seed=7251;
function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.08,2100);
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}
catch(e){$('loader').remove();$('notice').innerHTML='WebGL unavailable<small>Open this file in a browser with hardware acceleration.</small>';throw e}
document.body.prepend(renderer.domElement);
scene.fog=new T.FogExp2(0x935477,.0042);
// Render size cap per graphics level: LOW keeps the original 1600 px and
// 1.5x density, MEDIUM allows 1920 px, HIGH native up to 2560 px and 2x.
function screenRatio(){
 const [density,width]=[[1.5,1600],[1.5,1920],[2,2560]][typeof graphics==='object'?graphics.level:graphicsLevel];
 return min(devicePixelRatio,density,width/innerWidth)
}
function resize(){camera.aspect=innerWidth/innerHeight;renderer.setPixelRatio(screenRatio());renderer.setSize(innerWidth,innerHeight);camera.updateProjectionMatrix()}
onresize=()=>{resize();draw()};resize();
const skyTime={value:0},night={value:0},aurora={value:0};
// Above LOW the sky and water get a gentle warm curve on screen, matched to
// the tone-mapped fog. Into a render target (the car's environment map) they
// give linear light scaled by grade. grade 0 keeps the original output.
const grade={value:0},graded=`uniform float grade;
vec4 finish(vec3 col){
 if(grade<=0.)return vec4(col,1.);
 #ifdef TONE_MAPPING
 col=clamp(col*vec3(1.05,.99,.92),0.,1.);
 return vec4(mix(col,col*col*(3.-2.*col),.3),1.);
 #else
 return vec4(pow(col,vec3(2.2))*grade,1.);
 #endif
}`;
// The sky's colour for a direction, before finish(): shared by the dome and
// the sea's reflections; stars scales the star field.
const skyColor=`uniform float seconds,dusk,aurora;
float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(23.53,54.38)))*43758.54);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
// Mountain ranges in the world's low-poly look: straight ridges between peaks
// every 1/k radians of azimuth, a V notch where the sun sets (azimuth .37) and
// lower hills toward the open sea in the east. Returns height and slope.
float notch(float a){return mix(.13,1.,smoothstep(.03,.36,abs(a-.37)))*(1.-.6*smoothstep(.55,1.6,a))*(1.+.25*smoothstep(-.1,-.9,a));}
vec2 crest(float a,float k,float seed){float x=a*k,n=floor(x),v=notch(n/k)*hash(vec2(n,seed)),w=notch((n+1.)/k)*hash(vec2(n+1.,seed));
return vec2(mix(v,w,x-n),(w-v)*k);}
// An aurora curtain: a wavy sheet hanging ahead (-z) whose foot runs across
// the world about far units away and one unit up. Fixed-point steps find
// where the ray's ground track meets it. Rays run up the sheet, green at the
// foot and pink at the top; finer than a pixel they blur to a glow.
vec3 curtain(vec3 d,float far,float t){
float l=max(length(d.xz),1e-4),D=far,x;vec2 u=d.xz/l;
for(int i=0;i<3;i++){x=D*u.x;D=(far+.8*sin(x*.5+t)+.35*sin(x*1.3-t*1.4))/max(-u.y,.2);}
x=D*u.x;float y=D*d.y/l-1.3-.12*sin(x*2.1+t*3.),ray=pow(.5+.5*sin(x*8.+2.*sin(x*2.3+t*2.)),3.);
ray=mix(ray,.3,clamp(fwidth(x)*8.-.5,0.,1.));
return mix(vec3(.15,1.,.6),vec3(.85,.25,.95),smoothstep(0.,1.2,y))*smoothstep(-.04,.03,y)*exp(-1.6*max(y,0.))
*(.3+.7*ray)*(.35+.65*smoothstep(-.7,.7,sin(x*.4-t)))*smoothstep(.35,.7,-u.y);}
vec3 skyColor(vec3 d,float stars){
float h=d.y;float a=atan(d.x,-d.z);vec2 p=vec2(a,h);
vec3 col=mix(vec3(1.,.51,.48),vec3(.69,.2,.44),smoothstep(.01,.21,h));
col=mix(col,vec3(.13,.055,.265),smoothstep(.14,.49,h));
// The sun sinks behind the notch as night falls, and a moon rises ahead-left.
vec3 sun=normalize(vec3(.39,.119-dusk*.2,-1.)),mo=normalize(vec3(-.3,.24+.06*dusk,-1.));
float q=distance(d,sun),mq=distance(d,mo);
// Above LOW the disc is a low sun's: pale gold, darker and redder at the limb.
col+=vec3(.32,.33,.13)*exp(-4.*q)+(grade>0.?mix(vec3(1.,.72,0.),vec3(.55,.15,0.),q*q/.003)*(1.-smoothstep(.051,.056,q)):vec3(.19,.42,.3)*(1.-smoothstep(.054,.055,q)));
p.x+=seconds*.0016;float cloud=noise(p*vec2(6.,55.))+.26*noise(p*vec2(22.,135.));
col+=vec3(.26,.11,.08)*smoothstep(.77,1.1,cloud)*smoothstep(.04,.2,h)*(1.-smoothstep(.2,.48,h));
p.x-=seconds*.0016;col=mix(col,col*vec3(.41,.44,.74),dusk);vec3 base=col;
// The Milky Way, a mottled band with a dark lane. Stars sit one to a cell
// of a grid at a random spot: mostly faint, a few bright, warm or blue,
// twinkling and denser in the band. Blurred reflections lose them.
float mw=dot(d,normalize(vec3(.3,1.,.31))),band=exp(-mw*mw*40.)*(.4+.6*noise(p*vec2(8.,16.))+.3*noise(p*vec2(23.,41.)));
band*=1.-.7*exp(-pow((mw+.025*noise(p*11.))*24.,2.));
float sky=stars*smoothstep(.2-.15*dusk,.42-.15*dusk,h);
col+=sky*dusk*band*vec3(.1,.08,.16);
vec2 g=p*150.,c=floor(g),f=g-c-.25-.5*vec2(hash(c+5.),hash(c+7.));float b=pow(hash(c+3.),7.),px=fwidth(g.y);
col+=sky*(.65+.3*dusk)*step(hash(c),.03+.12*band)*(.2+1.3*b)*(.7+.3*sin(seconds*(1.+3.*hash(c+9.))+6.3*hash(c)))
*exp(-dot(f,f)/(px*px*(.5+.5*b)))*smoothstep(.6,.2,px)*mix(vec3(.75,.85,1.),vec3(1.,.85,.65),hash(c+11.));
// The moon: a crescent lit from the sun's side, earthshine on the rest, a
// few dark seas and a halo. By day it is pale.
if(mq<.07){vec3 mx=normalize(cross(mo,vec3(0,1,0))),my=cross(mx,mo);vec2 m=vec2(dot(d,mx),dot(d,my))/.06;float r=dot(m,m);
vec3 n=m.x*mx+m.y*my-sqrt(max(1.-r,0.))*mo;float lit=smoothstep(-.02,.25,dot(n,normalize(sun-.6*mo)));
vec3 face=(1.-.25*smoothstep(.45,.7,noise(m*2.6+4.)))*(lit*vec3(1.,.95,.86)+.06*vec3(.6,.7,1.));
col=mix(col,base+face*(.5+.5*dusk),1.-smoothstep(.9,1.,r));}
col+=(.03+.07*dusk)*vec3(.6,.62,1.)*(exp(-mq*14.)+exp(-mq*45.));
if(aurora>0.)col+=aurora*smoothstep(0.,.08,h)*(curtain(d,6.,seconds*.06)+.6*curtain(d,9.,seconds*.05+2.));
// Three ranges, far to near: snow-capped giants, then darker foothills. Faces
// that turn toward the sun are lighter, the crest nearest the sun gets a rim
// of light, and mist fills each valley.
if(h<.4)for(int j=0;j<3;j++){float i=float(j),amp=.23-.075*i;
vec2 big=crest(a,6.+5.*i,i),small=crest(a,21.+12.*i,i+5.);
float top=.01-.018*i+amp*(big.x+.22*small.x),depth=top-h;
if(depth>0.){
// Facet edges run down from every peak and saddle, away from the sun.
vec2 face=crest(a+depth*sign(.37-a)*1.3,6.+5.*i,i);float lit=step(0.,face.y*(a-.37));
vec3 c=mix(vec3(.5,.23,.41),vec3(.17,.075,.23),.45*i)*(.86+.24*lit);
// Snow drapes the crest, deeper on the high peaks, cut by gullies.
float snow=min(top-.12+.035*i,.07)*(.6+.8*crest(a,40.,i+9.).x);
if(i<2.&&depth<snow)c=mix(vec3(.62,.52,.74),vec3(1.,.84,.77),lit);
c=mix(c,vec3(1.,.55,.52),(.38-.1*i)*smoothstep(top*.7,-.015,h));
c+=vec3(.7,.45,.2)*lit*smoothstep(.005,0.,depth)*exp(-3.*abs(a-.37))*(1.-dusk);
col=mix(c,c*vec3(.38,.42,.72),dusk);}}
return col;}`;
const sky=new T.Mesh(new T.SphereGeometry(1100,48,32),new T.ShaderMaterial({
side:T.BackSide,depthWrite:false,uniforms:{seconds:skyTime,dusk:night,aurora,grade},
vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}`,
fragmentShader:`varying vec3 ray;${graded}${skyColor}
void main(){gl_FragColor=finish(skyColor(normalize(ray),1.));}`
}));
// Drawn last of the solid objects, at the far plane, so only pixels that show
// sky run its shader.
sky.renderOrder=2;scene.add(sky);
// The sea. LOW keeps the original painted water. Above LOW, travelling waves
// tilt the surface, which reflects the sky's own colour (Fresnel: more toward
// the horizon) over a deep body colour; on HIGH it also mirrors the world
// above it (graphics.js renders that pass into mirror).
const water=new T.Mesh(new T.PlaneGeometry(9000,20000),new T.ShaderMaterial({
uniforms:{seconds:skyTime,dusk:night,aurora,grade,mirror:{value:null},mirrored:{value:0},textureMatrix:{value:new T.Matrix4()}},
vertexShader:`uniform mat4 textureMatrix;varying vec3 p;varying vec4 mirrorUv;void main(){p=(modelMatrix*vec4(position,1.)).xyz;mirrorUv=textureMatrix*vec4(p,1.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
fragmentShader:`varying vec3 p;varying vec4 mirrorUv;uniform sampler2D mirror;uniform float mirrored;${graded}${skyColor}
// The slope of one travelling wave, faded out before it gets finer than a pixel.
vec2 wave(vec2 dir,float k,float speed,float slope){float ph=dot(p.xz,dir)*k+seconds*speed;
return dir*slope*cos(ph)*(1.-smoothstep(.5,1.5,fwidth(ph)));}
void main(){vec3 v=normalize(p-cameraPosition);
if(grade<=0.){float ripple=sin(p.x*.62+seconds*1.3)+sin(p.z*2.7+seconds*.85)+sin(p.x*.173+p.z*1.8-seconds*1.5);
float t=.48+.13*ripple;float g=exp(-abs(v.x-.36+.1*(t-.5))*9.);vec3 c=mix(vec3(.24,.12,.32),vec3(.85,.32,.49),.5+t*.18+v.y);c+=vec3(.59,.36,.15)*g*t;gl_FragColor=finish(c*mix(vec3(1.),vec3(.45,.5,.75),dusk));return;}
vec2 g=wave(vec2(.8,.6),.23,.9,.05)+wave(vec2(-.53,.85),.61,1.5,.04)+wave(vec2(.28,-.96),1.37,2.2,.032)
 +wave(vec2(.97,.24),2.9,3.,.026)+wave(vec2(-.45,-.89),6.1,4.3,.02)+wave(vec2(.6,-.8),11.3,5.8,.016);
vec3 n=normalize(vec3(-g.x,1.,-g.y)),r=reflect(v,n);r.y=abs(r.y);
vec3 col=skyColor(r,.35);
if(mirrored>0.){vec4 m=texture2D(mirror,mirrorUv.xy/mirrorUv.w+g*vec2(.35,.5));col=col*(1.-m.a)+m.rgb;}
float f=.02+.98*pow(1.-max(dot(-v,n),0.),5.);
gl_FragColor=finish(mix(mix(vec3(.2,.085,.24),vec3(.05,.045,.13),dusk),col,f));}`
}));water.rotation.x=-PI/2;water.position.set(0,-8,-6300);water.renderOrder=1;scene.add(water);
const ambient=new T.HemisphereLight(0xffe6f4,0xc086b5,1.63),sun=new T.DirectionalLight(0xffc19b,2.15);
sun.position.set(5,6,-3);scene.add(ambient,sun);
const roadLight=new T.PointLight(0xffc68c,19,12);scene.add(roadLight);
function texture(w,h,draw){let el=document.createElement('canvas');el.width=w;el.height=h;draw(el.getContext('2d'));let t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const asphalt=texture(512,512,c=>{
c.fillStyle='#99889a';c.fillRect(0,0,512,512);
for(let i=0;i<85000;i++){c.fillStyle=rnd()>.5?'#ffffff21':'#0d071e29';c.fillRect(rnd()*512,rnd()*512,1+rnd(),rnd()*2)}
for(let i=0;i<180;i++){c.fillStyle='#220e2511';c.fillRect(rnd()*512,0,rnd()*4,512)}
});asphalt.wrapT=T.RepeatWrapping;
// GLSL: 1 along the given stretches of road, fading over their ends.
const stretches=list=>list.map(([a,b])=>`smoothstep(${a-24}.,${a+20}.,distAlong)-smoothstep(${b-20}.,${b+24}.,distAlong)`).join('+')||'0.';
const pavement=new T.MeshBasicMaterial({map:asphalt,vertexColors:true,side:T.DoubleSide});
// Localised pools of light run down the road, locked to the lamp spacing.
// Above LOW the tunnel light fades out over the portals' last 8 m and the
// shop neon blends between its colours (LOW keeps the hard original edges).
pavement.onBeforeCompile=shader=>{
shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', `
#include <map_fragment>
float distAlong=vMapUv.y*14.;
float lateral=(vMapUv.x-.5)*14.;
float along=mod(distAlong+16.,32.)-16.;
float bulb=exp(-along*along*.032);
float sidefade=exp(-(abs(lateral)-4.5)*(abs(lateral)-4.5)*.19);
float lamp=bulb*(.24+.76*sidefade);
float textureLuma=clamp(diffuseColor.r*4.4,0.,1.4);
float city=${stretches(world.streets)};
float underpass=${tunnelRanges.map(([a,b])=>nightQuality?`smoothstep(${a}.,${a+8}.,distAlong)-smoothstep(${b-8}.,${b}.,distAlong)`:`step(${a}.,distAlong)-step(${b}.,distAlong)`).join('+')||'0.'};
float lane=abs(lateral)-3.;
float streak=exp(-lane*lane*1.52)*(.46+.49*cos(distAlong*.7854));
float shop=abs(lateral)-5.25;
float neon=exp(-shop*shop*.72)*(.65+.29*sin(distAlong*.37));
float grain=.83+.17*sin(lateral*71.+sin(distAlong*5.));
vec3 reflected=mix(vec3(.94,.16,.29),vec3(.17,.55,.72),${nightQuality?'smoothstep(-.4,.4,':'step(0.,'}sin(distAlong*.19+lateral*.33)));
diffuseColor.rgb*=1.-city*.49;
diffuseColor.rgb+=vec3(.23,.075,.038)*lamp;
diffuseColor.rgb+=textureLuma*grain*(underpass*vec3(.44,.19,.085)*streak+city*neon*reflected*.54);
diffuseColor.rgb*=1.-smoothstep(5.1,7.,abs(lateral))*.39;
`);
// The night uniforms are attached at every level: three keeps the uniforms of a
// material's latest build when it switches back to a cached program.
Object.assign(shader.uniforms,nightLights);if(nightQuality)nightRoad(shader)
};
const solid=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
const lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
const spriteTex=texture(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.21,'#ffffff6a');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)});
function flare(parent,p,r,col,opacity=1){let f=new T.Sprite(new T.SpriteMaterial({map:spriteTex,color:col,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));f.position.copy(p);f.scale.setScalar(r);parent.add(f);return f}
// Build one set of draw buffers for each section of the route.
const cube=new T.BoxGeometry().toNonIndexed(),stone=new T.DodecahedronGeometry(1),leaf=new T.IcosahedronGeometry(1,0),trunk=new T.CylinderGeometry(.6,1,1,6).toNonIndexed();
const parts=[];
const pine=new T.ConeGeometry(1,1,7).toNonIndexed(),drum=new T.CylinderGeometry(1,1,1,14).toNonIndexed(),dome=new T.SphereGeometry(1,14,6,0,PI*2,0,PI/2).toNonIndexed();
let group,buffers;
function emit(mat,p,color,u=0,v=0){
let b=buffers.get(mat);if(!b){b={p:[],c:[],uv:[]};buffers.set(mat,b)}
b.p.push(p.x,p.y,p.z);b.c.push(color.r,color.g,color.b);b.uv.push(u,v)}
// Group static lights by section. The camera-facing vertices are expanded in view space.
const lamps=new T.ShaderMaterial({
 transparent:true,blending:T.AdditiveBlending,depthWrite:false,
 vertexShader:`attribute vec3 tint;attribute float radius;
 varying vec2 corner;varying vec3 glow;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  corner=uv*2.-1.; glow=tint*(1.-smoothstep(80.,290.,-p.z));
  p.xy+=radius*(uv-.5);
  gl_Position=projectionMatrix*p;
 }`,
 fragmentShader:`varying vec2 corner;varying vec3 glow;
 void main(){
 float r=length(corner);float falloff=pow(max(0.,1.-r),2.65);
 gl_FragColor=vec4(glow,falloff);
 }`
});
function batchLights(section){
 const pos=[],tint=[],uv=[],radius=[];
 for(let lamp of section.children.slice())if(lamp.isSprite){
  const c=lamp.material.color.clone().convertLinearToSRGB().multiplyScalar(lamp.material.opacity);
  for(let corner of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   uv.push(...corner);pos.push(...lamp.position.toArray());tint.push(c.r,c.g,c.b);radius.push(lamp.scale.x)
  }
  section.remove(lamp);lamp.material.dispose()
 }
 if(!pos.length)return;
 const g=new T.BufferGeometry();
 for(let [name,v,n] of [['position',pos,3],['uv',uv,2],['radius',radius,1],['tint',tint,3]])
  g.setAttribute(name,new T.Float32BufferAttribute(v,n));
 section.add(new T.Mesh(g,lamps))
}
function flush(){
batchLights(group);
for(let [m,b] of buffers){let g=new T.BufferGeometry();for(let [key,arr,n] of [['position',b.p,3],['color',b.c,3],['uv',b.uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(arr,n));if(m===solid)g.computeVertexNormals();group.add(new T.Mesh(g,m))}
const lv=typeof graphics==='object'?graphics.level:graphicsLevel;if(lv)addDetail(group,lv);
scene.add(group);parts.push(group);buffers=null}
function shape(geo,s,l,y,w,h,d,col,mat=solid,rot=0,tilt=0){
let point=at(s,l,y),a=angles[floor(s)],color=new T.Color(col);
let m=new T.Matrix4().compose(point,new T.Quaternion().setFromEuler(new T.Euler(0,-a+rot,tilt,'YXZ')),V(w,h,d)),p=geo.attributes.position;
const v=V();
for(let j=0;j<p.count;j++)emit(mat,v.fromBufferAttribute(p,j).applyMatrix4(m),color)}
const box=(...args)=>shape(cube,...args);
function quad(m,a,b,c,d,col,from=0,to=1,endCol=col){
let t=new T.Color(col),e=new T.Color(endCol);
emit(m,a,t,0,from);emit(m,b,t,1,from);emit(m,c,e,1,to);emit(m,c,e,1,to);emit(m,d,e,0,to);emit(m,a,t,0,from)}
function strip(s,e,l,r,y,col,h=y,m=lit,l2=l,r2=r){quad(m,at(s,l,y),at(s,r,h),at(e,r2,h),at(e,l2,y),col)}
function signTex(label,bg,fg){
let map=texture(512,128,c=>{c.fillStyle=bg;c.fillRect(0,0,512,128);c.fillStyle=fg;c.font='italic 1000 80px Arial';c.textAlign='center';c.fillText(label,256,92,478)});
return new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:true})}
// Night lights (graphics item 6) and the sun's sheen on the road by day,
// compiled in above LOW only: at LOW the shaders stay the original ones.
// Road coordinates: x along, y lateral, z up.
let nightQuality=0;
const nightLights={nightBeam:{value:0},nightWet:{value:0},nightGlow:{value:0},nightCam:{value:V()},nightCar:{value:new T.Vector4()},
 windowA:{value:new T.Color(0xffab79)},windowB:{value:new T.Color(0xfa886b)},roadSun:{value:new T.Vector4()},roadSunColor:{value:sun.color}};
// Headlights on the pavement and, where it rains, a wet road: a light's mirror
// image lies on the line from its foot toward the camera (vertical on screen
// on a straight road).
function nightRoad(shader){
 shader.vertexShader='varying vec3 roadWorld;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nroadWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
 shader.fragmentShader=`uniform float nightBeam,nightWet;uniform vec3 nightCam,roadSunColor;uniform vec4 nightCar,roadSun;varying vec3 roadWorld;
// The two lights every 32 m (none at the crossings) nearest to view angle az:
// y metres to the side, h0..h1 up, w wide in view angle. Neon alternates colour.
// In road coordinates, so in bends the streaks follow the road.
vec3 mirror(vec2 q,float az,float y,float h0,float h1,float w,bool neon){
 float ly=y-nightCam.y,k=floor((nightCam.x+ly/az)/32.),r0=nightCam.z/(nightCam.z+h1),r1=nightCam.z/(nightCam.z+h0);
 vec3 sum=vec3(0.);
 for(int j=0;j<2;j++){
  float s=(k+float(j))*32.,fx=max(s-nightCam.x,1.),e=(az-ly/fx)/w,r=q.x/fx;
  vec3 c=!neon?vec3(.5,.22,.07):sin(.19*s+sign(y)*1.7)>0.?vec3(.06,.67,.98):vec3(.99,.06,.19);
  sum+=c*exp(-e*e)*smoothstep(.7*r0,r0,r)*(1.-smoothstep(r1,1.15*r1,r))*${crossings.map(x=>`step(12.5,abs(s-${x}.))`).join('*')||'1.'};
 }
 return sum;
}
`+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
// A straight beam drifts off a curving road by turn*f*f/2.
vec2 hq=vec2(distAlong,lateral)-nightCar.xy;hq.y+=.5*nightCar.w*hq.x*hq.x;
float f=hq.x*cos(nightCar.z)+hq.y*sin(nightCar.z),hw=hq.y*cos(nightCar.z)-hq.x*sin(nightCar.z),cw=.9+.2*max(f,0.);
// It ramps in past the brightest part of the car's own light pool (lightMap).
float beam=smoothstep(3.,16.,f)*(1.-smoothstep(25.,60.,f))*exp(-1.6*hw*hw/(cw*cw))/(1.+.02*max(f,0.));
vec3 light=nightBeam*beam*vec3(1.,.9,.74)*sampledDiffuseColor.rgb*2.;
// Only where it rains.
float wet=nightWet*(${stretches(world.rain)});
if(wet>0.){
 vec2 q=vec2(distAlong,lateral)-nightCam.xy;
 float side=q.y<0.?-1.:1.,az=side*max(abs(q.y),1e-3)/max(q.x,.5);
 vec3 glow=${nightQuality>1?'mirror(q,az,side*5.81,6.9,8.3,.02,false)+':''}${world.neon?'mirror(q,az,side*8.15,.5,7.1,.012,true)':'vec3(0.)'};
 // Fades in 10-22 m ahead of the car (keeps the car and HUD clear) and out into the distance.
 diffuseColor.rgb*=1.-.3*wet;
 // Scattered neon and two broken tail-light reflections on wet aggregate.
 float film=wet*clamp(.65+2.*(sampledDiffuseColor.g-.2),.2,1.);
 float gap=abs(hw)-.74;
 light+=film*(${world.neon?'.24*reflected*neon+':''}vec3(.55,.018,.052)*exp(-gap*gap*9.)*smoothstep(1.7,2.6,-f)*(1.-smoothstep(2.6,6.,-f)));
 light+=wet*smoothstep(10.,22.,hq.x)*(1.-smoothstep(90.,260.,q.x))*glow*(.3+1.5*sampledDiffuseColor.g);
}
// Capped at .5 on the brightest channel: keeps the light's colour and never clips to white.
diffuseColor.rgb+=light*min(1.,.5/max(max(light.r,light.g),max(light.b,1e-4)));
// By day the low sun glares on the asphalt toward it: a broad sheen and a
// tight glint path, stronger at grazing angles, sparkling on the aggregate.
vec3 eye=normalize(roadWorld-cameraPosition);
float g=max(dot(vec3(eye.x,-eye.y,eye.z),roadSun.xyz),0.),graze=1.-abs(eye.y);
diffuseColor.rgb+=roadSun.w*(1.-underpass)*(1.-.4*city)*roadSunColor*(.25*pow(g,8.)+1.1*pow(g,90.))*graze*graze*(.4+1.6*sampledDiffuseColor.g);`)
}
// Lit windows glow up with night: these two window colours in `lit`. A world's
// own window textures join in through nightMaterials (Sunset Pass's towers).
lit.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,nightLights);
 if(!nightQuality)return;
 shader.fragmentShader='uniform float nightGlow;uniform vec3 windowA,windowB;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 diffuseColor.rgb*=1.+nightGlow*vec3(.9,.4,.15)*step(min(distance(vColor,windowA),distance(vColor,windowB)),.002);`)
};
const nightMaterials=[];
function nightMaterial(m,name){m.customProgramCacheKey=()=>name+nightQuality;nightMaterials.push(m)}
nightMaterial(pavement,'road');nightMaterial(lit,'lit');
// Called by graphics.js on load and on every level change; recompiles once.
function nightLevel(level){
 if(level===nightQuality)return;
 nightQuality=level;
 for(const m of nightMaterials)m.needsUpdate=true;
 if(!level)nightLights.nightBeam.value=nightLights.nightWet.value=nightLights.nightGlow.value=0
}
const nightCarAt=V();
// Called by graphics.js every frame: s is the ride distance, inside the tunnel factor, n the night factor.
function nightFrame(s,inside,n){
 if(!nightQuality)return;
 const high=nightQuality>1,u=nightLights,yaw=-body.rotation.y,i=floor(s);
 u.nightBeam.value=n*(1-inside)*(high?1:.85);u.nightWet.value=n*(high?1:.7);u.nightGlow.value=n*(high?1:.8);
 // The sky shader's sun, sinking with night.
 const k=1/Math.hypot(.39,.119-.2*n,1);u.roadSun.value.set(.39*k,(.119-.2*n)*k,-k,(1-n)*(1-inside)*(high?1:.8));
 toRoad(camera.position,s-9,u.nightCam.value);toRoad(car.position,s,nightCarAt);
 u.nightCar.value.set(nightCarAt.x+2.2*cos(yaw),nightCarAt.y+2.2*sin(yaw),yaw,(angles[i+20]-angles[i])/20)
}

// Roadside detail above LOW (graphics item 7): the Blender props in props.js
// become one InstancedMesh per kind and section, lit like `solid`. Geometry is
// shared and built once; LOW builds none of this and the world is unchanged.
// Its own copy of `solid`: sharing one material with plain meshes would
// switch shader programs back and forth every frame.
const detailGeo={},detailTint={},detailMat=solid.clone(),detailMats={};
for(const [k,{position,color}] of Object.entries({...props,...world.props})){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(position,3));
 g.setAttribute('color',new T.Float32BufferAttribute(color,3));
 g.computeVertexNormals();g.computeBoundingSphere();detailGeo[k]=g
}
// Moving detail: a copy of a material whose vertex shader moves each instance
// with the ride clock (frozen before the start, like the clouds) at the speed
// of the camera-motion setting, so nothing moves with reduced motion; the
// getter reads the setting at draw time. `code` works on the prop's own
// coordinates (Y up, nose -Z) with `t`, the clock offset by the instance's
// place. `rot` turns a pair of axes; `orbit` flies a circle of radius r round
// the instance's origin, banked toward its centre.
const leafy={value:0},animate={clock:skyTime,motion:{get value(){return motionLevel}},dusk:night,leafy};
function moving(base,key,code){
 const m=base.clone();
 m.onBeforeCompile=shader=>{
  base.onBeforeCompile(shader);Object.assign(shader.uniforms,animate);
  shader.vertexShader=`uniform float clock,motion,dusk,leafy;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 orbit(vec3 p,float r,float a,float bank){p.xy=rot(bank)*p.xy;p.x+=r;p.xz=rot(-a)*p.xz;return p;}
`+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float t=clock*motion+instanceMatrix[3].x*.37+instanceMatrix[3].z*.23;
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
const hub=props.rotor.hub,sway=moving(detailMat,'sway',`float h=max(transformed.y,0.);
 transformed.xz+=h*h*.005*vec2(sin(t*1.4)+.4*sin(t*3.1),.6*cos(t*1.1));`);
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
 beam:moving(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending}),
  'beam',`transformed.xz=rot(t*.8)*transformed.xz;vColor*=.25+.75*dusk;`)
});
nightMaterials.push(detailMats.mastlight,detailMats.burner);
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
 const items={},add=(k,item)=>{(items[k]??=[]).push(item);return item};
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
  mesh.computeBoundingSphere();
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
 leaves.count=leaves.userData.counts[lv];if(!lv)scene.remove(leaves);else if(!leaves.parent)scene.add(leaves)
}
// Falling leaves round the camera above LOW: one mesh whose shader wraps each
// leaf into a box that follows the camera (40 m wide, from 4 m below it to
// 10 m above) as it drifts down with the clock. Leaves shrink away near the
// lens and where the world has none, and only fall once the clock runs and
// camera motion is on.
const leaves=new T.InstancedMesh(detailGeo.leaf,detailMats.leaf=moving(detailMat,'leaf',`
 vec3 q=instanceMatrix[3].xyz,box=vec3(40,14,40),lo=vec3(20,4,20),p=cameraPosition+mod(q+vec3(1.3,-1.1,.7)*clock*motion-cameraPosition+lo,box)-lo;
 transformed.xy=rot(t*3.1)*transformed.xy;transformed.yz=rot(t*2.3)*transformed.yz;
 transformed=transformed*leafy*smoothstep(3.,7.,distance(p,cameraPosition))+p-q+.6*vec3(sin(t*1.7),0,cos(t*1.3));`),120);
detailSeed=7;
for(let i=0;i<120;i++){leaves.setMatrixAt(i,detailM.makeTranslation(dr()*40,dr()*14,dr()*40));leaves.setColorAt(i,detailTint.leaf[floor(dr()*detailTint.leaf.length)])}
leaves.frustumCulled=false;leaves.userData.counts=[0,60,120];
leaves.onBeforeRender=()=>{
 let n=0;for(let d=-30;d<=30;d+=10){const s=run.s+d;n+=!tunnel(s)&&world.leaves(s)}
 leafy.value=n/7*clamp(skyTime.value)*(motionLevel>0)
};
// One 64 m section: the road (road.js) and what the world puts round it.
function makeSection(start){
seed=(start+71)*21317;
group=new T.Group();group.userData.s=start;buffers=new Map();
for(let s=start;s<start+64;s+=2){world.build(s);roadStep(s)}
stunts(start);
flush()}
let lastSection=null;
// HIGH builds and shows sections 256 m further ahead: by the time one appears
// the fog has swallowed its lights. None start more than 500 m past the finish,
// where the route's data ends.
const further=()=>graphics.level>1?256:0;
function stream(distance){
 // Keep only nearby geometry (behind, as far back as a jump shot looks) and
 // release GPU buffers when a section leaves view.
 const cell=floor((distance+32)/64),more=further()/64;
 if(lastSection===cell)return;
 lastSection=cell;
 for(let i=parts.length-1;i>=0;i--){
  const chunk=parts[i],start=chunk.userData.s;
  if(start>=distance-276&&start<=distance+510+64*more)continue;
  scene.remove(chunk);
  // Instanced detail shares its geometry: free only the instance buffers.
  chunk.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.isMesh)o.geometry.dispose();if(o.isSprite)o.material.dispose()});
  parts.splice(i,1)
 }
 for(let j=max(0,cell-1);j<=cell+6+more;j++){
  const start=j*64-32;
  if(start<=total+500&&!parts.some(g=>g.userData.s===start))makeSection(start)
 }
 // Build one more section during spare frame time. A reset invalidates queued work.
 const upcoming=(cell+7+more)*64-32;
 function prepare(){
  if(lastSection!==cell||upcoming>total+500||parts.some(g=>g.userData.s===upcoming))return;
  makeSection(upcoming);
  group.visible=false
 }
 if(typeof requestIdleCallback==='function')requestIdleCallback(prepare,{timeout:350});
 else setTimeout(prepare,25)
}
