'use strict';
const T=THREE,$=s=>document.getElementById(s),{PI,sin,cos,abs,min,max,sqrt,exp,floor}=Math;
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
const shortRide=new URLSearchParams(location.search).has('kort');
const total=shortRide?2600:11000,centers=[],angles=[];
const bends=[[48,146,.49],[205,112,-.63],[427,150,.71],[658,165,-.99],[880,144,.89],[1080,171,-1.04],[1300,130,.96],[1480,128,-.94],[1640,202,1.07],[1900,173,-.88],[2080,143,.55],[2380,145,-.31]];
if(!shortRide)bends.push(
 [2660,210,-.72],[2920,180,.94],[3160,230,-.55],[3420,144,.74],
 [3620,205,-.94],[3880,228,.89],[4170,185,-.81],[4410,210,.56],
 [4720,270,.47],[5030,220,-1.03],[5310,155,.78],[5490,152,-.89],
 [5690,226,.96],[5950,252,-.85],[6260,210,.76],[6500,205,-.68],
 [6880,280,.84],[7190,160,-.68],[7410,210,.43],
 // The Aurora Freeway's long sweeps over the bay, then the hairpins of Snow Peak.
 [7850,300,-.55],[8250,320,.85],[8650,260,-.6],
 [8960,160,.85],[9180,200,-1.2],[9440,160,.9],[9650,150,-.45],
 [9850,180,-.6],[10080,215,1.3],[10350,190,-1.1],[10590,200,.75]);
function heading(s){
let a=0;
for(const [start,len,turn] of bends)
a+=turn*(.5-.5*cos(PI*clamp((s-start)/len)));
return a}
let x=0,z=45;
for(let i=-45;i<=total+660;i++){
// Snow Peak climbs 100 m to the finish.
const climb=clamp((i-8950)/2000);
let a=heading(i);centers[i]=V(x,(i>2500?8*(1-cos((i-2500)/232)):0)+2.7*sin(i/117)-2.4*sin(i/201)+1.4*cos(i/71)+100*climb*climb*(3-2*climb),z);angles[i]=a;x+=sin(a);z-=cos(a)}
function at(s,l=0,h=0){let i=floor(s),a=mix(angles[i],angles[i+1],s-i);return centers[i].clone().lerp(centers[i+1],s-i).add(V(cos(a)*l,h,sin(a)*l))}
const turn=s=>angles[floor(s+24)]-angles[floor(s-7)];

function texture(w,h,draw){let el=document.createElement('canvas');el.width=w;el.height=h;draw(el.getContext('2d'));let t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const asphalt=texture(512,512,c=>{
c.fillStyle='#99889a';c.fillRect(0,0,512,512);
for(let i=0;i<85000;i++){c.fillStyle=rnd()>.5?'#ffffff21':'#0d071e29';c.fillRect(rnd()*512,rnd()*512,1+rnd(),rnd()*2)}
for(let i=0;i<180;i++){c.fillStyle='#220e2511';c.fillRect(rnd()*512,0,rnd()*4,512)}
});asphalt.wrapT=T.RepeatWrapping;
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
float city=smoothstep(${cityIn-24}.,${cityIn+20}.,distAlong)
 - smoothstep(${cityOut-20}.,${cityOut+24}.,distAlong)
 + smoothstep(${finalCity-24}.,${finalCity+20}.,distAlong)
 - smoothstep(${cityEnd-20}.,${cityEnd+24}.,distAlong);
float underpass=${tunnelRanges.map(([a,b])=>nightQuality?`smoothstep(${a}.,${a+8}.,distAlong)-smoothstep(${b-8}.,${b}.,distAlong)`:`step(${a}.,distAlong)-step(${b}.,distAlong)`).join('+')};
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
// Build one set of draw buffers for each section of the pass.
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
function strip(s,e,l,r,y,col,h=y,m=lit){quad(m,at(s,l,y),at(s,r,h),at(e,r,h),at(e,l,y),col)}
function signTex(label,bg,fg){
let map=texture(512,128,c=>{c.fillStyle=bg;c.fillRect(0,0,512,128);c.fillStyle=fg;c.font='italic 1000 80px Arial';c.textAlign='center';c.fillText(label,256,92,478)});
return new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:true})}
const shop=[
 signTex('PIER 07','#123143','#88f7e9'),signTex('TIDE','#164752','#ffdea0'),
 signTex('THE QUAY','#753345','#fff2c3'),signTex('MARINA','#194460','#a5ffe9'),
 signTex('SORA','#b23868','#fff5bd'),signTex('MOTEL','#242047','#8dffea'),
 signTex('PULSE','#45105b','#ff91eb'),signTex('KAZE 86','#1a1734','#ff8298'),
 signTex('GALAXY','#192361','#85efff'),signTex('NIGHT','#242047','#ff75a1')
],finish=signTex('FINISH','#191834','#adffe4');

function tree(s,l,y,r,root=0){
const tall=(s>3000&&s<4500)||s>=snowIn||rnd()<.17;
if(tall){
 shape(trunk,s,l,y+2*r-root/2,.24*r,5.3*r+root,.24*r,0x382037);
 let w=1.5+rnd()*.9;
 for(let j=0;j<4;j++){
  const radius=(w-j*.3)*r;
  shape(pine,s,l,y+(3.6+j*1.51)*r,radius,4.7*r,radius,(s>=snowIn?[0x231b36,0x2f2747,0x5a5380,0xbcb5d6]:[0x23182e,0x32203f,0x4c2854,0x72365b])[j],solid,rnd()*2);
 }
 return;
}
r*=.83+.33*rnd();
shape(trunk,s,l,y+2.6*r-root/2,.22*r,5.6*r+root,.22*r,0x422039,solid,0,rnd()*.23-.11);
let colors=[[0x562040,0xa43e53,0xe47569],[0x3c1b42,0x742956,0xbe4a67],[0x914454,0xd97565,0xffac76],[0x292242,0x4c2850,0x7d385d]][floor(rnd()*4)];
for(let j=0;j<6;j++){
let k=2.1*r*(.72+rnd()*.36);shape(leaf,s+r*cos(j*2.4),l+r*sin(j*2.4),y+(4.2+j*.45)*r,k,k*.93,k,colors[floor(j/2)],solid,rnd()*4,rnd()*2)}}
function building(s,d){
const quay=s<finalCity,quiet=crossings.some(x=>abs(x-s)<26);
const h=quay?7+floor(2*rnd())*3:10+floor(4*rnd())*3;
const wall=quay?[0x874855,0xb36a60,0x36616b][floor(rnd()*3)]:[0x392c59,0x432249,0x422f54][floor(rnd()*3)];
const accent=quay?0xffcb77:(rnd()>.5?0x76ecff:0xf0469b);
if(quiet){
 // A shaded pedestrian plaza behind the zebra keeps its silhouette readable.
 box(s,d*16,2.9,8,7.3,16,0x362b4a);
 box(s,d*12,6.6,.37,.11,15,0x976378);
 if(!quay){
  box(s,d*11.74,6.3,.14,.12,15,accent,lit);
  for(let j of [-4,0,4]){
   box(s+j,d*11.91,4.4,.15,1.9,3.2,0x51436c);
   box(s+j,d*11.8,5.48,.21,.08,3.2,0xffcb98,lit)
  }
 }
 for(let j of [-6,-2,2,6])box(s+j,d*11.8,3,.6,6,.45,0x39314b);
 return
}
if(quay){
 // Terracotta pitched roof, striped shade and warm lamps.
 const peak=at(s,d*15,h+3.4);
 for(let k of [-1,1]){
  const a=at(s+7.7*k,d*15,h);
  const e=V(5.2*cos(angles[s]),0,5.2*sin(angles[s]));
  quad(solid,a.clone().sub(e),a.clone().add(e),peak.clone().add(e),peak.clone().sub(e),k<0?0xab4555:0x833649)
 }
 for(let j=-6;j<=6;j++)box(s+j,d*9.15,3.54,1.66,.25,1.02,j%2?0xe89470:0xffe6c6,solid,0,d*.28);
}else{
 box(s,d*9.75,h-.3,.2,.11,15,accent,lit);
 if(rnd()>.58){
  for(let j of [-6,6])box(s+j,d*9.5,h*.5+2,.26,h-4,.24,accent,lit)
 }else{
  box(s,d*15,h+1.36,8,2.6,11,wall);
  box(s,d*15,h+2.7,8,.12,11,accent,lit)
 }
}
box(s,d*15,h+.18,10.6,.38,15.4,0x21182e);
box(s,d*13,h+.94,2,1.58,4,0x4a304c);
for(let f of [-6,-4,-2,0,2,4,6]){
 box(s+f,d*9.76,1.46,.11,2.77,.079,0x36213c);
 box(s+f,d*9.77,2.13,.14,.083,1.88,0x281735);
 box(s+f,d*9.78,.44,.17,.22,1.86,0x562b40);
}
for(let j of [-7,0,7])box(s+j,d*9.58,1.91,.54,3.8,.46,0x41213a);
box(s,d*8.92,3.33,.16,.09,14.4,accent,lit);
box(s,d*9.29,3.55,.95,.45,14.8,0x723454);
for(let j=-5;j<7;j+=4){
 if(crossings.some(x=>abs(x-s-j)<4))continue;
 box(s+j,d*9.42,.51,.5,.5,2.7,0x332139);
 shape(leaf,s+j,d*9.42,.98,.46,.54,1.42,0x7d4352);
}
box(s,d*15,h/2-1,10,h+2,15,wall);
for(let y=4;y<h;y+=3){
box(s,d*10,y,1,.21,15.2,0x271c36);
for(let j=-6;j<=6;j+=2)box(s+j,d*9.95,y+1.4,.15,1.6,1.23,rnd()>.46?0xffab79:0x261835,lit)}
for(let j=-6;j<7;j+=2)box(s+j,d*9.93,1.45,.2,2.5,1.8,rnd()>.4?0xfa886b:0x68304e,lit);
box(s,d*9.4,3.8,1.6,.21,14.7,0xa4395b);
quad(shop[quay?floor(rnd()*4):4+floor(rnd()*6)],at(s+3*d,9*d,3.4),at(s-3*d,9*d,3.4),at(s-3*d,9*d,4.9),at(s+3*d,9*d,4.9),0xffffff);
if(quay||rnd()>.6)return;
box(s+5,d*9,5.7,1.4,4,.32,accent,lit);
for(let j=0;j<4;j++)box(s+4.8,d*9,4.5+j*.8,.92,.16,.08,0xffd890,lit)}


// The long ride leaves Light City on a causeway over the bay, the Aurora
// Freeway, and climbs Snow Peak to the finish.
const [cityIn,cityOut,finalCity,cityEnd,snowIn]=shortRide?[560,1232,1824,1e5,1e5]:[1344,3296,5488,7800,8950];
const town=s=>(s>=cityIn&&s<cityOut)||(s>=finalCity&&s<cityEnd);
const causeway=s=>s>=cityEnd&&s<snowIn,snowy=s=>s>=snowIn;
const inWoods=s=>s>=cityOut&&s<(shortRide?1570:4250);
const crossings=shortRide?[900,2220]:[1570,2640,6200,7100];
const tunnelRanges=shortRide?[[288,400]]:[[288,400],[3328,3568],[9632,9792]];
const tunnel=s=>tunnelRanges.some(([a,b])=>s>=a&&s<b);
// Stunts on straight road clear of crossings, tunnels, gantries and the
// oncoming passes: boost pads and jump ramps as [s, lane offset] (a ramp's s
// is its lip; 1.65 is the inner lane, 4.7 the outer), and the lip of the bus
// jump in the inner lane, 450 m or more after a crossing with no ramp in the
// outer lane for the bus to come by (traffic.js).
const pads=shortRide?[[1265,1.65],[1445,4.7],[1860,1.65]]:
 [[1035,1.65],[1865,4.7],[3850,1.65],[4370,4.7],[5265,1.65],[7365,4.7],[8920,1.65],[9815,4.7]];
const ramps=shortRide?[[625,1.65],[1045,4.7]]:[[2240,1.65],[4640,4.7],[6720,1.65],[8160,4.7],[10810,1.65]];
const busJump=shortRide?1650:7700;
// A ramp deck rises over x from its foot to a lip of height top at len: a
// curve into a 3 m straight lip, so a launch is the same at any frame rate.
const deck=(x,len,top)=>{const c=len-3,m=top/(c/2+3);return x<=0||x>len?0:x<c?m*x*x/(2*c):m*(x-c/2)};
// The drivable surface's height above the road: lane ramps 2.8 m wide, 15 m
// to a 1.25 m lip, and the bus jump 3.5 m wide from just over the centre
// line, 22 m to a 2 m lip, leaving the outer lane to the bus. The car rides
// a deck with its centre up to half a metre past the edge.
function stunt(s,o){
 let h=0;
 for(const [lip,lane] of ramps)if(abs(o-lane)<1.9)h=max(h,deck(s-lip+15,15,1.25));
 return abs(o-1.3)<2.25?max(h,deck(s-busJump+22,22,2)):h
}
// A pad is 5.6 m long round its s and 2.6 m wide.
const onPad=(s,o)=>pads.some(([p,lane])=>abs(s-p)<2.8&&abs(o-lane)<1.4);
const district=s=>town(s)?(s<finalCity?'Harbor City':'Light City'):tunnel(s)?'Mountain Tunnel':
 s<cityIn?'Sun Pass':s<4500?'Pine Valley':s<4750?'Star Bridge':s<cityEnd?'Lighthouse Bay':s<snowIn?'Aurora Freeway':'Snow Peak';
const pedestrianSign=new T.MeshBasicMaterial({side:T.DoubleSide,map:texture(192,192,c=>{
 c.fillStyle='#ffcb48';c.fillRect(0,0,192,192);
 c.fillStyle='#13234b';c.fillRect(9,9,174,174);
 c.fillStyle='#fff9e9';c.beginPath();c.moveTo(96,18);c.lineTo(174,157);c.lineTo(18,157);c.fill();
 c.fillStyle=c.strokeStyle='#18192d';c.lineCap='round';c.lineJoin='round';c.lineWidth=10;
 c.beginPath();c.arc(100,65,10,0,Math.PI*2);c.fill();
 for(const path of [[98,82,92,109,74,134],[92,109,108,116,114,134],[74,103,98,82,119,102]]){
 c.beginPath();for(let i=0;i<path.length;i+=2)c.lineTo(path[i],path[i+1]);c.stroke()}
 for(let i=0;i<6;i++)c.fillRect(49+i*16,144,10,6)
})});
function zebra(s){
 for(let d of [-1,1]){
  const l=7.65*d;
  box(s-5,l,2.1,.12,4,.12,0x231832);
  box(s-5,l,3.54,1.81,1.81,.15,0x272139);
  const a=(x,y)=>at(s-5.1,l+x,y);
  quad(pedestrianSign,a(-.87,2.67),a(.87,2.67),a(.87,4.41),a(-.87,4.41),0xffffff);
  box(s-5,l,4.56,1.42,.16,.17,0xffcb43,lit);
  flare(group,at(s-5.15,l,4.57),4,0xffac20,.65);
  for(let n=0;n<6;n++)box(s-11-3*n,d*6.53,.042,.15,.035,.43,0xffb33e,lit)
 }
 strip(s-4,s-3.68,-6.25,6.25,.025,0xfff3cf);
}
const facades=Array.from({length:3},(_,n)=>{
 let map=texture(128,256,c=>{
 c.fillStyle=['#291c40','#342245','#211b37'][n];c.fillRect(0,0,128,256);
 for(let y=4;y<256;y+=10)for(let x=3;x<128;x+=10){
  c.fillStyle=rnd()>.52?['#ffb485','#a194d5','#ff8d97'][n]:'#422957';
  c.globalAlpha=.35+rnd()*.65;c.fillRect(x,y,6,4)
 }});
 return new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:true});
});
// Night lights (graphics item 6) and the sun's sheen on the road by day,
// compiled in above LOW only: at LOW the shaders stay the original ones.
// Road coordinates: x along, y lateral, z up.
let nightQuality=0;
const nightLights={nightBeam:{value:0},nightWet:{value:0},nightGlow:{value:0},nightCam:{value:V()},nightCar:{value:new T.Vector4()},
 windowA:{value:new T.Color(0xffab79)},windowB:{value:new T.Color(0xfa886b)},roadSun:{value:new T.Vector4()},roadSunColor:{value:sun.color}};
// Headlights on the pavement and, in Light City, a wet road: a light's mirror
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
  sum+=c*exp(-e*e)*smoothstep(.7*r0,r0,r)*(1.-smoothstep(r1,1.15*r1,r))*${crossings.map(x=>`step(12.5,abs(s-${x}.))`).join('*')};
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
// Light City's wet street only: its neon posts end with the city.
float wet=nightWet*(smoothstep(${finalCity-24}.,${finalCity+20}.,distAlong)-smoothstep(${cityEnd-20}.,${cityEnd+24}.,distAlong));
if(wet>0.){
 vec2 q=vec2(distAlong,lateral)-nightCam.xy;
 float side=q.y<0.?-1.:1.,az=side*max(abs(q.y),1e-3)/max(q.x,.5);
 vec3 glow=${nightQuality>1?'mirror(q,az,side*5.81,6.9,8.3,.02,false)+':''}mirror(q,az,side*8.15,.5,7.1,.012,true);
 // Fades in 10-22 m ahead of the car (keeps the car and HUD clear) and out into the distance.
 diffuseColor.rgb*=1.-.3*wet;
 // Scattered neon and two broken tail-light reflections on wet aggregate.
 float film=wet*clamp(.65+2.*(sampledDiffuseColor.g-.2),.2,1.);
 float gap=abs(hw)-.74;
 light+=film*(.24*reflected*neon+vec3(.55,.018,.052)*exp(-gap*gap*9.)*smoothstep(1.7,2.6,-f)*(1.-smoothstep(2.6,6.,-f)));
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
// Lit windows glow up with night: the two window colours of building() and
// the bright texels of the tower facades.
lit.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,nightLights);
 if(!nightQuality)return;
 shader.fragmentShader='uniform float nightGlow;uniform vec3 windowA,windowB;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 diffuseColor.rgb*=1.+nightGlow*vec3(.9,.4,.15)*step(min(distance(vColor,windowA),distance(vColor,windowB)),.002);`)
};
for(const m of facades)m.onBeforeCompile=shader=>{
 shader.uniforms.nightGlow=nightLights.nightGlow;
 if(!nightQuality)return;
 shader.fragmentShader='uniform float nightGlow;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 diffuseColor.rgb*=1.+nightGlow*vec3(.9,.4,.15)*smoothstep(.08,.35,max(sampledDiffuseColor.r,sampledDiffuseColor.b));`)
};
const nightMaterials=[[pavement,'road'],[lit,'lit'],...facades.map(m=>[m,'tower'])];
for(const [m,name] of nightMaterials)m.customProgramCacheKey=()=>name+nightQuality;
// Called by graphics.js on load and on every level change; recompiles once.
function nightLevel(level){
 if(level===nightQuality)return;
 nightQuality=level;
 for(const [m] of nightMaterials)m.needsUpdate=true;
 if(!level)nightLights.nightBeam.value=nightLights.nightWet.value=nightLights.nightGlow.value=0
}
// Road coordinates of a world point near distance s, without allocating.
function toRoad(p,s,out){
 for(let k=0;k<2;k++){const i=floor(s),c=centers[i],a=angles[i],dx=p.x-c.x,dz=p.z-c.z;s=i+dx*sin(a)-dz*cos(a);out.set(s,dx*cos(a)+dz*sin(a),p.y-c.y)}
 return out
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
function tower(s,d){
 const size=12+rnd()*7,h=19+38*rnd(),l=d*(28+rnd()*21),m=facades[floor(rnd()*3)];
 const corners=[[s-size/2,l-size/2],[s-size/2,l+size/2],[s+size/2,l+size/2],[s+size/2,l-size/2]];
 for(let j=0;j<4;j++){
   let a=corners[j],b=corners[(j+1)%4];
   quad(m,at(...a,-7),at(...b,-7),at(...b,h),at(...a,h),0xffecf4);
 }
 box(s,l,h,size,.33,size,0xeb6392,lit);
 box(s,l,h+1.6,.33,3.2,.33,0x342040);
 flare(group,at(s,l,h+3.3),2.6,0xff264f,.93)
}
// Freeways on piers over the bay, from lateral offset m at s to n at e, deck
// height y, on either side (the sign of m): their near side, lamps and lanes
// face the road. Harbor City's runs just below the road so its traffic shows
// over the low barrier; the Aurora Freeway's two decks stand above it. Both
// swing out across the water at their ends. Light ribbons (`trails`) stand for
// the traffic: white head lights come toward the player on the near lanes,
// red tail lights run ahead on the far ones.
const swing=(s,a,b,w)=>w+170*((1-clamp((s-a)/220))**2+(1-clamp((b-s)/220))**2);
const bayway=s=>swing(s,cityIn,cityOut,63),highway=s=>swing(s,cityEnd,snowIn,70);
function freeway(s,e,m,n,y){
 const g=Math.sign(m),pier=-8-at(s).y,side=(k,y0,y1,col,mat=solid)=>quad(mat,at(s,m+g*k,y0),at(s,m+g*k,y1),at(e,n+g*k,y1),at(e,n+g*k,y0),col,s,e);
 quad(solid,at(s,m-7,y),at(s,m+7,y),at(e,n+7,y),at(e,n-7,y),0x3b2c46);
 side(-7,y-1.5,y+.45,0x6a5566);side(-7.05,y-.95,y-.7,0xffb36b,lit);side(6.8,y,y+.9,0x4a3b55);side(0,y,y+.7,0x56445f);
 for(const [k,col] of [[-5.2,0xfff2d8],[-2.4,0xffe2c4],[2.4,0xff3040],[5.2,0xff2a26]])side(k,y+.3,y+.95,col,trails);
 if(s%32===16)for(const k of [-4.5,4.5])box(s,m+k,(pier+y-1.5)/2,1.6,y-1.5-pier,1.6,0x3a2e46);
 if(s%32===0){box(s,m+g*6.9,y+4.5,.22,9,.22,0x2a1b37);box(s,m+g*5.9,y+8.9,2,.12,.12,0x281935);flare(group,at(s,m+g*4.9,y+8.7),5,0xff975e,.85)}
}
// Light City's overpasses: freeways cross 12 m above the street and run out
// 200 m to either side with lamps along their median; the buildings under them
// step aside.
const overpasses=shortRide?[1936,2432]:[6304,6944,7472],underpass=(s,w)=>overpasses.some(x=>abs(x-s)<w);
function overpass(s){
 const y=12,u=V(sin(angles[s]),0,-cos(angles[s])),w=-8-at(s).y;
 box(s,0,y,400,2.4,16,0x2c2340);box(s,0,y-.45,400,.5,16.16,[0x47d5fd,0xfe4379,0xa58bff][overpasses.indexOf(s)],lit);
 for(const k of [-7.85,7.85])box(s+k,0,y+1.45,400,.5,.3,0x3a2e46);
 for(const [k,col] of [[-6.4,0xfff2d8],[-3.6,0xffe2c4],[3.6,0xff3040],[6.4,0xff2a26]])
  quad(trails,at(s+k,-200,y+1.35),at(s+k,-200,y+1.95),at(s+k,200,y+1.95),at(s+k,200,y+1.35),col,-200,200);
 for(let l=-180;l<=180;l+=40){
  if(l>0)for(const d of [-1,1]){box(s,d*(l-8),y-1.6,2.8,.8,14,0x3a2e46);for(const k of [-4.5,4.5])box(s+k,d*(l-8),(w+y-2)/2,1.8,y-2-w,1.8,0x3a2e46)}
  box(s,l,y+5,.3,7.6,.3,0x2a1b37);box(s,l,y+8.7,.14,.14,6.2,0x281935);
  for(const k of [-3,3])flare(group,at(s,l,y+8.5).addScaledVector(u,k),6,0xff975e,.9)
 }
}
// Gantries over the open road sign the next district and Light City (from
// there the finish) with the distance to go.
function roadSign(name,km){
 const map=texture(512,256,c=>{c.fillStyle='#191834';c.fillRect(0,0,512,256);c.strokeStyle='#adffe4';c.lineWidth=8;c.strokeRect(14,14,484,228);
  c.textAlign='center';c.font='italic 1000 72px Arial';c.fillStyle='#fff2d8';c.fillText(name,256,114,450);c.fillStyle='#adffe4';c.fillText(km,256,206,450)});
 return new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:true})
}
const gantries=new Map((shortRide?[56,1592]:[56,696,3672,4216,5080,7864,8504]).map(s=>{
 const next=[[cityIn,'HARBOR CITY'],[cityOut,'PINE VALLEY'],[4500,'STAR BRIDGE'],[4750,'LIGHTHOUSE BAY'],[finalCity,'LIGHT CITY'],[snowIn,'SNOW PEAK']]
  .filter(([x])=>x<=total).sort((a,b)=>a[0]-b[0]).find(([x])=>x>s);
 return [s,[next,next[0]<finalCity?[finalCity,'LIGHT CITY']:[total,'FINISH']].map(([x,name])=>roadSign(name,((x-s)/1000).toFixed(1)+' KM'))]
}));
function gantry(s){
 for(const d of [-1,1]){box(s,d*8.7,4.75,.5,9.5,.5,0x2a1b37);box(s,d*8.7,.3,1,.6,1,0x3a2e46)}
 for(const y of [6.15,9.35])box(s+.45,0,y,17.9,.3,.3,0x2c2340);
 gantries.get(s).forEach((sign,i)=>{
  const l=7.2*i-3.6;
  box(s+.2,l,7.75,6.9,3.6,.14,0x191834);
  quad(sign,at(s,l-3.3,6.05),at(s,l+3.3,6.05),at(s,l+3.3,9.45),at(s,l-3.3,9.45),0xffffff);
  box(s-.5,l,9.8,5.6,.12,.3,0xfff0c4,lit);flare(group,at(s-.6,l,9.7),4,0xfff0c4,.45)
 })
}
function beacon(s){
 let p=at(s,32,14);
 shape(stone,s,32,-8,11,14,12,0x54384f);
 for(let j=0;j<6;j++)shape(trunk,s,32,3+j*2,2.2-j*.19,2.15,2.2-j*.19,j%2?0xa73148:0xffe6c1);
 shape(trunk,s,32,14,1.66,1.77,1.66,0xffeaa3,lit);
 shape(pine,s,32,15.88,2,2.5,2,0xa83156);flare(group,p,14,0xffab68,1)
}
// The harbour opens onto the bay. The boats sit directly on the water plane.
function yacht(s){
 const l=25+rnd()*24,deck=-8-at(s).y;
 const pt=(x,y)=>at(s,l+x,deck+y);
 quad(lit,pt(-4,-.17),pt(4,-.17),pt(5.3,1.4),pt(-5.3,1.4),0xc48178);
 box(s,l,deck+8,.12,16,.12,0x271e36);
 for(const d of [-1,1]){
  const tip=pt(.25*d,d>0?15.7:12.4);
  quad(lit,pt(.25*d,2),pt(4.7*d,2.2),tip,tip,d>0?0xffdac2:0xb4758e);
 }
 flare(group,pt(0,16),2.6,0xffdab0,.85)
}
function ferrisWheel(s){
 const a=angles[s]-.27,origin=at(s,32,18);
 const pt=(x,y)=>origin.clone().add(V(x*cos(a),y,x*sin(a)));
 function beam(x0,y0,x1,y1,w,col){
   const ratio=w/Math.hypot(x1-x0,y1-y0);
   const dx=(y0-y1)*ratio,dy=(x1-x0)*ratio;
   quad(lit,pt(x0-dx,y0-dy),pt(x0+dx,y0+dy),pt(x1+dx,y1+dy),pt(x1-dx,y1-dy),col)
 }
 box(s,32,-11,28,21,12,0x38283f);
 for(let k of [-1,1])beam(0,0,k*7,-19,.72,0x613451);
 for(let j=0;j<48;j++){
  const t=PI*j/24,next=PI*(j+1)/24;
  for(let r of [14,15])beam(r*cos(t),r*sin(t),r*cos(next),r*sin(next),.12,r===15?0xffca7b:0xff8274);
  if(j%2)continue;
  const x=15*cos(t),y=15*sin(t),c=j%4?0x6cfff5:0xff6689;
  beam(0,0,x,y,.07,0xffb491);
  quad(lit,pt(x-1,y-1.6),pt(x+1,y-1.6),pt(x+1,y),pt(x-1,y),0x381c45);
  quad(lit,pt(x-.84,y-1),pt(x+.84,y-1),pt(x+.84,y-.23),pt(x-.84,y-.23),c);
  flare(group,pt(x,y),4,c,.64)
 }
 flare(group,origin,12,0xffbeb0,.94)
}
function spire(s){
 const l=-21;
 box(s,l,24,7,48,7,0x211831);
 for(const d of [-1,1])box(s,l+d*3.53,26,.22,46,7,0x6baaff,lit);
 for(let i=0;i<5;i++){
  const w=14-abs(2-i)*2;
  box(s,l,48+i*1.6,w,1.7,w,0x3c214e);
  box(s,l,48.7+i*1.6,w+.2,.25,w+.2,i%2?0x8edfff:0xff4c98,lit)
 }
 shape(pine,s,l,66,2.8,24,2.8,0x703651);
 box(s,l,73,.36,20,.36,0xff8cc7,lit);flare(group,at(s,l,83),11,0xf953bc,.98)
}
// The observatory on the slope just past the finish, left of the road and
// clear of trees: a plinth, a drum with a band of warm windows, a snowy dome
// with its slit turned to the sky, a smaller dome and a red beacon on a mast.
const observatoryAt=shortRide?-1e5:total+110,nearObservatory=s=>abs(s-observatoryAt)<32;
function observatory(s){
 const l=-32,y=13;
 box(s,l,y-5,19,11,19,0x4b4366);
 shape(drum,s,l,y+3.5,7.2,7,7.2,0xc9c2e0);shape(drum,s,l,y+4.4,7.3,.7,7.3,0xffc98a,lit);
 shape(dome,s,l,y+7,7.6,7.6,7.6,0xf2eef9);shape(dome,s,l,y+7,1.5,7.75,7.75,0x2a2142,solid,-.5);
 shape(drum,s+9,l+6,y+1.5,3,3,3,0xb8b0d4);shape(dome,s+9,l+6,y+3,3.2,3.2,3.2,0xe8e3f4);
 box(s-8,l-5,y+8,.3,16,.3,0x2a1b37);flare(group,at(s-8,l-5,y+16.2),5,0xff2448,.95);
 flare(group,at(s,l+7.5,y+4.4),16,0xffb070,.5)
}
// Three boards per bend, away from the pedestrian approaches.
const arrows=new Set();
for(const [start,len] of bends){
 const mid=2*Math.round((start+.42*len)/2);
 for(let j of [-16,0,16])if(!crossings.some(x=>abs(x-mid-j)<37))arrows.add(mid+j)
}
const tint=s=>new T.Color(tunnel(s)?0xff9f78:0xab789c).multiplyScalar((tunnel(s)?1.45:.73)+.35*cos(s*PI/16)**6+.12*sin(s*.083));

// Roadside detail above LOW (graphics item 7): the Blender props in props.js
// become one InstancedMesh per kind and section, lit like `solid`. Geometry is
// shared and built once; LOW builds none of this and the world is unchanged.
// Its own copy of `solid`: sharing one material with plain meshes would
// switch shader programs back and forth every frame.
const detailGeo={},detailTint={},detailMat=solid.clone(),detailMats={};
for(const k in props){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(props[k].position,3));
 g.setAttribute('color',new T.Float32BufferAttribute(props[k].color,3));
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
nightMaterials.push([detailMats.mastlight],[detailMats.burner]);
// Culling bounds that hold each moving kind's whole path.
detailGeo.rotor.boundingSphere.set(V(...hub),12);
for(const [k,y,r] of [['gull',0,15],['glider',4,28],['boat',4,24],['mastlight',4,24],['balloon',10,24],['burner',10,24],['beam',0,42]])
 detailGeo[k].boundingSphere.set(V(0,y,0),r);
// Lamp globes and village windows are unlit, like the town's windows: drawn
// with `lit` in its window colours, they shine and glow up at night.
for(const k of ['globe','windows'])detailMats[k]=lit;
// Instance colours multiply the baked colours: ratios that shift a prop's
// base colour toward the other palette entries of the existing world.
for(const [k,base,...to] of [['round',0xa43e53,0x742956,0xd97565,0x4c2850,0xbe4a67],['pine',0x4c2854,0x32203f,0x72365b],
 ['cypress',0x742956,0x4c2854,0x9b495d],['rock',0x6a4056,0x563044,0x54384f,0x744359],
 ['balloon',0xe47569,0x4fc9c4,0xffab68,0xb45cb0],['glider',0xff5d9e,0x4fc9c4,0xffab68],['leaf',0xe47569,0xd97565,0xa43e53,0xffab68,0xffd28a],
 ['lamp',0xffffff],['bollard',0xffffff]]){
 const b=new T.Color(base);
 detailTint[k]=[base,...to].map(h=>{const c=new T.Color(h);return c.setRGB(c.r/b.r,c.g/b.g,c.b/b.b)})
}
for(const k in detailGeo)detailTint[k]??=[new T.Color(1,1,1)];
// Ground heights of the cliff (left) and the woods' right slope, from the strips in makeSection.
const cliffGround=a=>max(.18+(a-8)*.4806,a<14?-9:a<18?.12+(a-14)*1.72:a<26?7+(a-18)*.5:11+(a-26)*.15);
const woodsGround=a=>.18+(a-8)*.1377;
// A private LCG so the world's own rnd() sequence never moves.
let detailSeed=0;
const dr=()=>(detailSeed=(1664525*detailSeed+1013904223)>>>0)/4294967296;
function detailItems(start){
 detailSeed=(start+977)*40503>>>0;
 const items={};
 // lv 1 items are the MEDIUM set, lv 2 only show at HIGH.
 // An item may end in its own matrix (the wires); put returns the item.
 const put=(k,lv,s,l,y,w,h=w,d=w,rot=0,tilt=0)=>{
  const item=[lv,s,l,y,w,h,d,rot,tilt,floor(dr()*detailTint[k].length),.86+.24*dr()];
  (items[k]??=[]).push(item);return item
 };
 for(let s=start;s<start+64;s+=2){
  if(tunnel(s)||tunnel(s-8)||tunnel(s+8)||(s>=4530&&s<4750)||causeway(s))continue;
  const city=town(s),quay=city&&s<finalCity,quiet=crossings.some(x=>abs(s-x)<26);
  const woods=inWoods(s),pines=s>3000&&s<4500||snowy(s);
  const sign=[-4,-2,0,2,4].some(j=>arrows.has(s+j));
  if(city){
   if(quiet)continue;
   for(const d of [-1,1]){
    // Kerb bollards between the existing posts (the quay railing has its own),
    // promenade lamps between the street lights.
    if(s%8===2&&!sign&&!(quay&&d>0))put('bollard',s%16===10?1:2,s,d*7.5,.2,1,1,1,dr()*PI);
    if(s%32===16&&!sign)put('lamp',1,s,d*7.95,.2,1)
   }
   continue
  }
  // The cliff side: a second tree line on the ridge, boulders at its foot.
  if(s%6===0&&!nearObservatory(s))for(let row=0;row<2;row++){
   const a=30+row*7+dr()*5,y=cliffGround(a),pick=dr(),k=1+dr()*.6;
   const kind=pines||(woods&&pick<.3)?'pine':pick<.25?'cypress':'round';
   put(kind,row?2:1,s+dr()*4-2,-a,y-.3*k,k,k*(.9+dr()*.25),k,dr()*6,dr()*.08-.04)
  }
  if(s%8===4&&dr()<.6){const k=.5+dr()*.7,a=8.8+dr()*1.6;put('rock',dr()<.5?1:2,s,-a,cliffGround(a)-.25*k,k,k,k,dr()*6,dr()*.3)}
  if(!woods)continue;
  // Deeper woods on the right slope, rocks behind the guard rail.
  if(s%4===0)for(let row=0;row<3;row++){
   if(row===2&&s%8)continue;
   const a=24+row*7+dr()*(row===2?3:5),pick=dr(),k=1+dr()*.6;
   put(pines||pick<.35?'pine':pick<.5?'cypress':'round',row?2:1,s+dr()*3-1.5,a,woodsGround(a)-.3*k,k,k*(.9+dr()*.25),k,dr()*6,dr()*.08-.04)
  }
  if(s%8===0&&dr()<.4){const k=.4+dr()*.5,a=8.7+dr()*1.2;put('rock',2,s,a,woodsGround(a)-.25*k,k,k,k,dr()*6,dr()*.3)}
 }
 // Landmarks come after the loop so the trees keep their places. All sit on
 // ground the sections build: the ridge step (to 46 m left) and the sea drop.
 const j=(start+32)/64,mid=start+32,away=s=>!town(s)&&!tunnel(s-40)&&!tunnel(s+40)&&!(s>=4500&&s<4760)&&s>60;
 // No sea life by the causeway's decks or up in the snow.
 const sea=s=>away(s)&&!inWoods(s)&&!causeway(s)&&!snowy(s),stops=shortRide?[1661]:[4983];
 // Wind farms on the ridge of Sun Pass and Lighthouse Bay, turned to face the
 // oncoming car; the rotor shares the mast's transform.
 if(j%6===2||j%6===3)for(const s of [mid-16,mid+16])
  if(away(s)&&away(s+40)&&/Sun|Lighthouse/.test(district(s))){
   const k=.9+.2*dr();(items.rotor??=[]).push(put('mill',1,s,-45,13.6,k,k,k,.3))
  }
 // One diner per route on a deck over the sea, on a straight between two trees
 // of the drop and clear of the bend arrows.
 for(const s of stops)if(s>=start&&s<start+64)put('diner',1,s,9.5,.2,1);
 // Pine Valley's power line on the ridge: a pylon every 128 m, sagging wires to the next.
 const pylon=s=>s%128===0&&district(s)==='Pine Valley'&&!tunnel(s-144);
 if(pylon(mid)){
  put('pylon',1,mid,-44,13.4,1);
  const frame=s=>new T.Matrix4().compose(at(s,-44,13.4),new T.Quaternion().setFromEuler(new T.Euler(0,-angles[s],0,'YXZ')),V(1,1,1));
  const a=frame(mid),b=frame(mid+128),tips=props.pylon.tips,along=V(1,0,0);
  for(let i=0;pylon(mid+128)&&i<tips.length;i+=3){
   const A=V(...tips.slice(i,i+3)).applyMatrix4(a),B=V(...tips.slice(i,i+3)).applyMatrix4(b);
   const P=t=>A.clone().lerp(B,t).add(V(0,-14*t*(1-t),0));
   for(let n=0;n<8;n++){
    const p=P(n/8),v=P(n/8+1/8).sub(p),len=v.length();
    (items.wire??=[]).push([1,mid+16*n+8,-44,0,0,0,0,0,0,0,1,new T.Matrix4().compose(p.addScaledVector(v,.5),new T.Quaternion().setFromUnitVectors(along,v.normalize()),V(len,1,1))])
   }
  }
 }
 // The sea side. `light` puts an unlit light on another item's transform,
 // untinted at full brightness, so `lit` still finds its window colour.
 const light=(k,item)=>(items[k]??=[]).push(item.with(9,0).with(10,1));
 const drop=a=>.2-(a-9)*4.4,water=s=>-8-at(s).y;
 for(let s=start;s<start+64;s+=2){
  if(!sea(s)||stops.some(x=>abs(x-s)<11))continue;
  // Low lamps behind the rail, halfway between the ridge side's lamps (every
  // 32 m), clear of the trees on the drop and of the bend arrows.
  if(s%32===16&&s%22>3&&s%22<19&&![-4,-2,0,2,4].some(j=>arrows.has(s+j)))light('globe',put('lantern',1,s,8.1,.23,1));
  // Cypresses and crowns rising from the edge of the drop between its trees
  // (every 22 m), their tops 1.5-4 m above the road. Cypresses stay slim; gaps
  // keep the sea in view.
  if(s%6!==2||s%22<4||s%22>18||dr()>.5)continue;
  const a=9.6+dr()*.6,y=drop(a)-.3,k=(1.5+dr()*2.5-y)/6.9,slim=dr()<.3;
  put(slim?'cypress':'round',dr()<.5?1:2,s+dr()*2-1,a,y,slim?.6*k:k,k*(.95+dr()*.2),slim?.6*k:k,dr()*6,dr()*.08-.04)
 }
 // Out on the water an item keeps r metres from every road point, so no other
 // bend runs through it: sea stacks (a low one carries a cypress), boats with
 // a masthead light and, now and then, a village on an island.
 const offshore=(s,l,r)=>{
  const p=at(s,l);
  for(let k=max(-44,floor(s)-700);k<min(total+650,s+700);k+=3){const c=centers[k];if((c.x-p.x)**2+(c.z-p.z)**2<r*r)return false}
  return true
 };
 // Close enough to show through the fog; a village section keeps its island clear.
 if(sea(mid)&&![174,4760].some(x=>abs(x-mid)<60)){
  if(j%10===1){const l=95+dr()*30;if(offshore(mid,l,60))light('windows',put('village',1,mid,l,water(mid),1,1,1,dr()*.6-.3))}
  else{
   if(dr()<.5){
    const s=mid+dr()*40-20,l=34+dr()*26,w=3+dr()*6,h=(5+dr()*14)/1.1;
    if(offshore(s,l,30)){put('rock',1,s,l,water(s),w,h,w*(.8+dr()*.4),dr()*6,dr()*.2-.1);if(h<9)put('cypress',1,s,l,water(s)+h*.95,1.1,1.1,1.1,dr()*6)}
   }
   // Boats sail a 16 m circle round their place, beyond the stacks and clear
   // of the next sections' islands.
   if(j%10!==0&&j%10!==2&&dr()<.6){const s=mid+dr()*40-20,l=90+dr()*60;if(offshore(s,l,61))light('mastlight',put('boat',1,s,l,water(s),1,1,1,dr()*6))}
  }
 }
 // Life in the air, circling or drifting round these points (see `moving`):
 // gull flocks over the drop and the harbour, the lighthouse beams, and over
 // the bay a balloon every third section with paragliders between, above the
 // gulls. Both stay over their section's middle, so their paths never meet.
 const harbor=town(mid)&&mid<finalCity&&!crossings.some(x=>abs(x-mid)<40);
 if((sea(mid)||harbor)&&!tunnel(mid-40)&&!tunnel(mid+40)&&dr()<.6){
  const s=mid+dr()*40-20,l=26+dr()*24,y=10+dr()*10,n=3+floor(dr()*4);
  for(let i=0;i<n;i++){const k=1.2+dr()*.5;put('gull',i<3?1:2,s+dr()*12-6,l+dr()*12-6,y+dr()*5,k,k,k,dr()*6)}
 }
 if(sea(mid)&&j%3===1&&dr()<.8)light('burner',put('balloon',1,mid,70+dr()*90,16+dr()*30,1,1,1,dr()*6));
 if(sea(mid)&&j%3!==1&&dr()<.35)put('glider',1,mid,40+dr()*30,33+dr()*12,1,1,1,dr()*6);
 for(const s of [174,4760])if(s>=start&&s<start+64)put('beam',1,s,32,14,1);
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
// lens and toward towns, tunnels, the bridge, the causeway and the snow, and
// only fall once the clock runs and camera motion is on.
const leaves=new T.InstancedMesh(detailGeo.leaf,detailMats.leaf=moving(detailMat,'leaf',`
 vec3 q=instanceMatrix[3].xyz,box=vec3(40,14,40),lo=vec3(20,4,20),p=cameraPosition+mod(q+vec3(1.3,-1.1,.7)*clock*motion-cameraPosition+lo,box)-lo;
 transformed.xy=rot(t*3.1)*transformed.xy;transformed.yz=rot(t*2.3)*transformed.yz;
 transformed=transformed*leafy*smoothstep(3.,7.,distance(p,cameraPosition))+p-q+.6*vec3(sin(t*1.7),0,cos(t*1.3));`),120);
detailSeed=7;
for(let i=0;i<120;i++){leaves.setMatrixAt(i,detailM.makeTranslation(dr()*40,dr()*14,dr()*40));leaves.setColorAt(i,detailTint.leaf[floor(dr()*5)])}
leaves.frustumCulled=false;leaves.userData.counts=[0,60,120];
leaves.onBeforeRender=()=>{
 let n=0;for(let d=-30;d<=30;d+=10){const s=run.s+d;n+=!town(s)&&!tunnel(s)&&!(s>=4500&&s<4760)&&!causeway(s)&&!snowy(s)}
 leafy.value=n/7*clamp(skyTime.value)*(motionLevel>0)
};

// The skylines: towers up to 330 m tall behind the streets of both cities, one
// mesh per city built once at load, clear of the road, the street towers and
// the overpasses. Their haze thins with height, so the tops rise out of the fog, and
// far away they sink below the horizon instead of popping in at the far plane.
// uv holds window coordinates in metres; uv.x<0 marks plain colour (roofs,
// crown lights), below -2.5 a red aviation light: all flash together with the
// clock at the camera-motion speed, and stay lit with camera motion off.
const skylineMat=new T.ShaderMaterial({vertexColors:true,extensions:{derivatives:true},
 uniforms:{fogColor:{value:scene.fog.color},fogDensity:{get value(){return scene.fog.density}},dusk:night,seconds:skyTime,motion:animate.motion},
 vertexShader:`varying vec3 tint;varying vec2 face;varying float depth,height;
void main(){vec4 p=modelMatrix*vec4(position,1.);height=p.y;p.y-=pow(max(0.,distance(p.xz,cameraPosition.xz)-850.),2.)*.0011;
vec4 v=viewMatrix*p;tint=color;face=uv;depth=-v.z;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`uniform vec3 fogColor;uniform float fogDensity,dusk,seconds,motion;varying vec3 tint;varying vec2 face;varying float depth,height;
float hash(vec2 p){return fract(sin(dot(p,vec2(23.53,54.38)))*43758.54);}
void main(){
 vec3 c=tint;
 if(face.x>=0.){
  // Window cells 2.6 m wide, 3.8 m a floor; past a pixel they blend to their average.
  vec2 cell=face/vec2(2.6,3.8),f=fract(cell),w=fwidth(cell);float aa=clamp(1.5-2.5*max(w.x,w.y),0.,1.),r=hash(floor(cell)+floor(tint.rb*900.));
  float pane=mix(.45,step(.14,f.x)*step(f.x,.86)*step(.22,f.y)*step(f.y,.84),aa),on=mix(.22+.38*dusk,step(.78-.38*dusk,r),aa);
  c=c*(1.-.35*pane)+pane*on*mix(vec3(1.,.58,.3),vec3(.45,.75,1.),step(.72,fract(r*13.)))*(.5+1.2*dusk);
 }else if(face.x<-2.5)c*=step(fract(seconds*motion*.6),.5);
 float d=fogDensity*depth;
 gl_FragColor=vec4(mix(c,fogColor,1.-exp(-d*d*exp(-max(height-12.,0.)/80.))),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
// Freeway traffic as light ribbons: uv.y is metres along the road, uv.x runs up
// the ribbon. Green-free tints (tail lights) drive with the player, the others
// against; cars move with the clock at the camera-motion speed.
const trails=new T.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
 uniforms:{seconds:skyTime,motion:animate.motion,fogDensity:skylineMat.uniforms.fogDensity},
 vertexShader:`varying vec3 tint;varying vec2 lane;varying float depth;
void main(){vec4 v=modelViewMatrix*vec4(position,1.);tint=color;lane=uv;depth=-v.z;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`uniform float seconds,motion,fogDensity;varying vec3 tint;varying vec2 lane;varying float depth;
void main(){
 float x=(lane.y-(tint.g>.5?-1.:1.)*seconds*motion*27.)/19.,f=fract(x),d=fogDensity*depth;
 float car=step(.4,fract(sin(floor(x)*12.9898+tint.b*78.2)*43758.54));
 gl_FragColor=vec4(tint*car*smoothstep(0.,.06,f)*smoothstep(.48,.3,f)*(1.-abs(2.*lane.x-1.))*exp(-d*d),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
// Glowing chevrons on pads and ramp decks: uv.y numbers the chevrons, and a
// light runs along them toward the front with the clock (still with camera
// motion off).
const chevronMat=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,
 uniforms:{seconds:skyTime,motion:animate.motion,fogColor:{value:scene.fog.color},fogDensity:skylineMat.uniforms.fogDensity},
 vertexShader:`varying vec3 tint;varying float k,depth;
void main(){vec4 v=modelViewMatrix*vec4(position,1.);tint=color;k=uv.y;depth=-v.z;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`uniform float seconds,motion,fogDensity;uniform vec3 fogColor;varying vec3 tint;varying float k,depth;
void main(){
 float run=motion>0.?smoothstep(.55,1.,fract(k*.25-seconds*1.8)):0.,d=fogDensity*depth;
 gl_FragColor=vec4(mix(tint*(.8+.7*run),fogColor,1.-exp(-d*d)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
// V-shaped bands b long along x from 0 to len, swept back v at the edges
// (half-width w), cycling through [material, colour] pairs; p(x, u) places a
// point x along and u across.
function chevrons(p,len,w,b,v,looks){
 for(let k=0;k*b<len+v;k++){
  const [m,c]=looks[k%looks.length],q=(x,u)=>p(clamp(x-v*abs(u)/w,0,len),u),x=k*b;
  quad(m,q(x,-w),q(x,0),q(x+b,0),q(x+b,-w),c,k,k);quad(m,q(x,0),q(x,w),q(x+b,w),q(x+b,0),c,k,k)
 }
}
// Boost pads: cyan chevrons on a dark glassy plate with lit edges.
function boostPad(s,lane){
 const p=(x,u)=>at(s-2.8+x,lane+u,.03);
 chevrons(p,5.6,1.15,.7,.8,[[lit,0x17132e],[chevronMat,0x3fe9ff]]);
 for(const d of [-1,1])quad(lit,p(0,d*1.15),p(0,d*1.3),p(5.6,d*1.3),p(5.6,d*1.15),0x9cfbff);
 flare(group,at(s,lane,.4),4.5,0x37dcff,.32)
}
// Jump ramps: a chevron deck rising to the lip on solid sides, lit strips
// along the top edges and lamps at the lip. The bus jump spans both own
// lanes with two-tone chevrons, striped sides, a row of lamps along its lip,
// arrow boards on the approach and flags.
function jumpRamp(lip,lane,w,len,top,bus){
 const foot=lip-len,p=(x,u,y=0)=>at(foot+x,lane+u,deck(x,len,top)+y),n=Math.ceil(len);
 chevrons(p,len,w,bus?1.3:1,bus?2:.9,bus?[[solid,0x2b2040],[chevronMat,0xffa23a],[solid,0x2b2040],[chevronMat,0xff4f9b]]:[[solid,0x2b2040],[chevronMat,0xffa23a]]);
 for(const d of [-1,1]){
  for(let i=0;i<n;i++){
   const x0=i*len/n,x1=(i+1)*len/n,u=d*w,r=(x,y)=>at(foot+x,lane+u,y);
   quad(solid,r(x0,0),r(x1,0),p(x1,u),p(x0,u),bus&&i%2?0xffa23a:0x3a2a50);
   quad(lit,p(x0,u+d*.015,-.28),p(x1,u+d*.015,-.28),p(x1,u+d*.015,-.04),p(x0,u+d*.015,-.04),bus?0xff6aa8:0x6ff3ff)
  }
  box(lip-.1,lane+d*(w-.12),top+.1,.2,.2,.2,0xfff0c4,lit);flare(group,at(lip-.1,lane+d*(w-.12),top+.12),4,0xffb054,1)
 }
 quad(solid,at(lip,lane-w,0),at(lip,lane+w,0),at(lip,lane+w,top),at(lip,lane-w,top),0x2a2038);
 quad(lit,at(lip+.015,lane-w,top-.2),at(lip+.015,lane+w,top-.2),at(lip+.015,lane+w,top-.06),at(lip+.015,lane-w,top-.06),0xffd28a);
 if(!bus)return;
 for(let u=-w+.75;u<w;u+=1.5){box(lip-.1,lane+u,top+.08,.16,.16,.16,0xfff6d8,lit);flare(group,at(lip-.1,lane+u,top+.1),1.8,0xffc070,.7)}
 for(const d of [-1,1]){
  // Flags on poles at the lip, arrow boards facing the approach.
  const l=d*7.7,a=(x,u,y)=>at(foot-24,l+u,y);
  box(lip,l,3.1,.12,6.2,.12,0x2a1b37);quad(lit,at(lip,l,6.1),at(lip,l,4.8),at(lip,l+d*1.7,5.45),at(lip,l+d*1.7,5.45),d<0?0x5ff3ff:0xff4f9b);
  box(foot-24,l,1.1,.12,2.2,.12,0x2a1b37);quad(lit,a(-1,1.6),a(1,1.6),a(1,3.4),a(-1,3.4),0x241634);
  for(const y of [2.05,2.75])quad(lit,a(-.75,y-.2),a(0,y+.25),a(.75,y-.2),a(0,y+.08),0xffa23a);
  flare(group,a(0,2.5),5,0xff8a3a,.45)
 }
}
function skyline(from,to,sides){
 const pos=[],col=[],uv=[],sunWay=V(.39,0,-1).normalize(),towers=[],tint=new T.Color();
 detailSeed=from*7919>>>0;
 // A box of half sizes hw, hd from y0 to y1 at (x,z), turned by a. Walls are
 // shaded by how far they face the sun; u runs round the box in metres.
 function block(x,z,a,hw,hd,y0,y1,color,kind=0){
  const c=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(([u,v])=>V(x+u*cos(a)-v*sin(a),0,z+u*sin(a)+v*cos(a)));
  const put=(p,y,u)=>{pos.push(p.x,y,p.z);col.push(tint.r,tint.g,tint.b);uv.push(kind?-kind:u,kind?-kind:y)};
  let u=floor(dr()*20)*2.6;
  for(let j=0;j<4;j++){
   const A=c[j],B=c[(j+1)%4],len=A.distanceTo(B);
   tint.set(color).multiplyScalar(kind?1:.62+.55*max(0,V(B.z-A.z,0,A.x-B.x).normalize().dot(sunWay)));
   for(const [p,y,k] of [[A,y0,0],[B,y1,1],[B,y0,1],[B,y1,1],[A,y0,0],[A,y1,0]])put(p,y,u+k*len);
   u+=len
  }
  tint.set(color).multiplyScalar(kind?1:.45);
  for(const j of [0,2,1,0,3,2])put(c[j],y1,0)
 }
 const glass=[0x2b2350,0x1e2b46,0x3b2548,0x23324c,0x4a3a5c],crown=from<finalCity?[0xffb36b,0x84fbe7]:[0x47d5fd,0xfe4379,0xa58bff];
 for(let s=from;s<to;s+=5+dr()*8)for(const [d,near,spread] of sides){
  if(d>0&&s<from+80)continue;
  const w=13+dr()*16,dd=w*(.7+.6*dr()),r=Math.hypot(w,dd)/2,p=at(s,d*(near+r+dr()**1.6*spread));
  if(towers.some(t=>t.p.distanceTo(p)<t.r+r+4))continue;
  let clear=true;
  for(let k=max(-44,floor(s)-900);clear&&k<min(total+650,s+900);k+=3)clear=(centers[k].x-p.x)**2+(centers[k].z-p.z)**2>(r+min(near,60))**2;
  // Overpasses keep a corridor free of towers.
  if(!clear||overpasses.some(x=>{const q=p.clone().sub(at(x)),a=angles[x];return abs(q.x*cos(a)+q.z*sin(a))<230&&abs(q.x*sin(a)-q.z*cos(a))<r+14}))continue;
  towers.push({p,r});
  // Taller toward the middle of the city, a few giants; setbacks narrow the top.
  const core=sin(PI*clamp((s-from)/(to-from))),h=p.y+26+dr()**2*(60+210*core)+(dr()<.07*core?120:0),tiers=1+floor(dr()*3);
  const a=-angles[floor(s)]+(dr()<.2?PI/4:0),g=glass[floor(dr()*5)];
  let y=-8,k=1;
  for(let t=0;t<tiers;t++){const top=t===tiers-1?h:y+(h-y)*(.5+.2*dr());block(p.x,p.z,a,w*k/2,dd*k/2,y,top,g);y=top;k*=.74}
  k/=.74;
  block(p.x,p.z,a,w*k/2+.3,dd*k/2+.3,h-2.6,h-1.2,crown[floor(dr()*crown.length)],1);
  const mast=h+.14*(h-p.y);
  if(h-p.y>150){block(p.x,p.z,a,.45,.45,h,mast,0x231a33,1);block(p.x,p.z,a,1.3,1.3,mast,mast+2.6,0xff2238,3)}
 }
 const g=new T.BufferGeometry();
 for(const [name,v,n] of [['position',pos,3],['color',col,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(v,n));
 g.computeBoundingSphere();scene.add(new T.Mesh(g,skylineMat))
}
// Left of the road behind the street; right of it across the harbour and, in
// Light City, behind the street towers.
skyline(cityIn,cityOut,[[-1,30,200],[1,250,320]]);skyline(finalCity,shortRide?total+300:cityEnd-40,[[-1,30,200],[1,60,200]]);

function makeSection(start){
seed=(start+71)*21317;
group=new T.Group();group.userData.s=start;buffers=new Map();
for(let s=start;s<start+64;s+=2){
let e=s+2,t=tunnel(s),bridge=s>=4544&&s<4736;
if(snowy(s))summit.build(s);
const city=town(s),quay=city&&s<finalCity,nearZebra=crossings.some(x=>abs(s-x)<=12);
const onZebra=crossings.some(x=>abs(s+1-x)<2);
if(crossings.includes(s))zebra(s);
if(onZebra)for(let i=-6;i<=6;i++)strip(s,e,i-.325,i+.325,.028,0xffefda);
if(city&&!quay&&s%24===0&&!underpass(s,24))tower(s,1);
if(quay)freeway(s,e,bayway(s),bayway(e),-1.2);
if(causeway(s))for(const d of [-1,1])freeway(s,e,d*highway(s),d*highway(e),3.5);
if(overpasses.includes(s))overpass(s);
if(gantries.has(s))gantry(s);
if(quay&&s%36===0)yacht(s);
if(s===cityIn+192||(!shortRide&&s===cityOut-248))ferrisWheel(s);
if(s===finalCity+208||s===min(cityEnd,total)-80)spire(s);
if(s===observatoryAt)observatory(s);
if(s===4760||s===174)beacon(s);
if(bridge&&s%8===0){
 for(let d of [-1,1]){
  box(s,7.44*d,1.82,.13,1.7,.13,0x201c39);
  box(s,7.44*d,2.48,.29,.47,.29,0xff6589,lit);
  flare(group,at(s,7.44*d,2.53),3.7,0xff4468,.78)
 }
}
quad(pavement,at(s,-7),at(s,7),at(e,7),at(e,-7),tint(s),s/14,e/14,tint(e));
for(let d of [-1,1]){
if(!onZebra){
strip(s,e,d*.06,d*.15,.012,0xe29b6d);
strip(s,e,d*6.28,d*6.4,.013,0xffcbad);
if(s%10===0&&!nearZebra)strip(s,s+3,d*3.1,d*3.18,.014,0xd18c91);
}
if(onZebra)strip(s,e,7*d,9.5*d,.01,0x8c6877,.23);
else{strip(s,e,7*d,7.15*d,0,0x775069,.23);strip(s,e,7.15*d,9.5*d,.23,0x59354f)}
if(t){
strip(s,e,7.8*d,7.8*d,.2,0xa35e59,7);strip(s,e,7.72*d,7.72*d,1,0x652f49,1.3);
strip(s,e,7.74*d,7.74*d,4.9,0xc77260,5.1);
if(s%8===0){box(s,7.67*d,3.35,.2,6.7,.16,0x4c2639);box(s,d*3,6.49,.38,.07,5,0xffe6ac,lit);flare(group,at(s,d*3,6.3),4,0xff8a43,.55)}
continue}
if(quay&&d>0){
 strip(s,e,9.5,9.6,.19,0x39293e,-30);
 if(!nearZebra){
  strip(s,e,8.5,8.5,1.09,0x905870,1.23);
  if(s%4===0){
   box(s,8.5,.75,.22,1.35,.22,0x452a48);
   box(s,8.5,1.47,.24,.14,.24,0xffbc83,lit)
  }
 }else strip(s,e,9.5,9.5,.2,0x39304e,2.9)
}else if(city){
if(s%16===0&&!underpass(s,16))building(s,d);
if(!quay&&!nearZebra&&s%32===8){
 box(s,d*7.9,1.75,.11,3.5,.11,0x2a1325);
 box(s,d*7.9,2.86,.8,1.79,.16,0x291937);
 for(let j=0;j<3;j++)box(s-.1,d*7.9,2.37+.4*j,.49,.11,.08,0xffb564,lit);
}
}else{
for(let y of [.53,.95]){
strip(s,e,d*7.28,d*7.28,y,0x422a49,y+.18);
strip(s,e,d*7.17,d*7.35,y+.18,0xcf8691)}
if(s%4===0){box(s,d*7.37,.67,.2,1.34,.2,0x392340);box(s,d*7.23,1.14,.16,.13,.22,0xffbd66,lit)}
}
if(city&&!(quay&&d>0)&&!nearZebra&&s%32===0){
 const c=s<finalCity?(d>0?0xffac53:0x84fbe7):(sin(.19*s+d*1.7)>0?0x47d5fd:0xfe4379);
 box(s,d*8.15,3.8,.08,6.6,.15,c,lit);
 flare(group,at(s,d*8.03,4.2),5,c,.41)
}
if(!nearZebra&&s%32===0&&(d<0||bridge||city||causeway(s))){
box(s,d*7.45,3.9,.13,7.8,.13,0x2a1b37);
box(s,d*6.58,7.78,1.9,.12,.12,0x281935);
box(s,d*5.81,7.68,.7,.14,.53,0xfff0c4,lit);
flare(group,at(s,d*5.81,7.52),5.5,0xff975e,.9);
if(city&&!quay)for(let y of [6.8,7.24,7.68])for(let n=0;n<8;n++){
let A=at(s+n*4,d*7.46,y-.7*sin(n*PI/8)),B=at(s+n*4+4,d*7.46,y-.7*sin((n+1)*PI/8));
quad(lit,A,B,B.clone().add(V(0,.045,0)),A.clone().add(V(0,.045,0)),0x271e36)}
}
if(!bridge&&!city){
// The causeway has the sea on both sides; Snow Peak's ridge and drop wear
// snow, lit by the moon (it is always night there).
let cliff=d<0&&!causeway(s),woods=inWoods(s),ice=snowy(s);
if(cliff||woods){
strip(s,e,d*8,d*43,.18,ice?0x948bb8:0x40243d,cliff?17:5);
if(!cliff&&s%4===0){
 shape(leaf,s,13*d,1.08,3.5,1.25,4,0x6a364d,solid,.41,.13);
 shape(leaf,s,18*d,2,5,1.7,5,0x9b495d,solid,.22,.11)
}
if(cliff){
 strip(s,e,-14,-18,.12,ice?0xaaa1cc:0x563044,7);
 strip(s,e,-18,-26,7,ice?0x9f96c3:0x522741,11);
 strip(s,e,-26,-46,11,ice?0xb5addb:0x542a49,14)
}
if(cliff&&s%8===0){
let h=5+rnd()*5;
shape(stone,s,21*d,h*.38,10,h,12,ice?0x5a5276:0x6a4056,solid,rnd()*.3,.1);
shape(leaf,s,d*15.3,1,5,4+rnd()*4,6,ice?0xc2bbe0:0x744359,solid,rnd(),.19)}
if(s%6===0&&(s>115||s%18===0)&&!(cliff&&nearObservatory(s))){
let r=.65+rnd()*.51;
tree(s,d*((cliff?18:11)+rnd()*4),cliff?5.7:-.2,r);
if(woods||s>140)tree(s,d*((cliff?25:18)+rnd()*4),cliff?9:1,r*1.3)}
}else{strip(s,e,9*d,12*d,.2,ice?0x8a81ad:0x38243e,-13);
if(s%22===0&&!causeway(s))tree(s,d*10,-1,.7,3.8)}
if((woods||cliff)&&!ice&&s%12===0){
 for(let f=0;f<3;f++){
  let h=.2+rnd()*.55;
  shape(pine,s+f*.42,8.48*d,h*.5,.135,h,.12,f===0?0xe68863:0xae5362,solid,.43,d*(.15+rnd()*.25))
 }
}
if(s%4===0&&!causeway(s))shape(leaf,s,9.3*d,.3,.85,.4+rnd(),1.7,ice?(rnd()>.5?0xb8b0d8:0x857da6):rnd()>.5?0x9b495d:0x643052,solid,rnd(),.15)}
let k=turn(s+5);
if(!nearZebra&&k*d<-.06&&arrows.has(s)){
let p=(n,h)=>at(s+n,d*7.38,h);
quad(lit,p(-2,1.27),p(2,1.27),p(2,3.55),p(-2,3.55),0x381c38);
for(let f of [-1,1]){let q=(n,h)=>at(s+n,d*7.31,h);
quad(lit,q(-1.6,2.4+f*.95),q(-.32,2.4+f*.95),q(1.7,2.4),q(.5,2.4),0xffbd5a)}
flare(group,at(s,d*7.2,2.4),5,0xff5d19,.48)}
}
if(t){strip(s,e,-8,8,6.6,0x623343);
for(let d of [-1,1]){
 strip(s,e,7.61*d,7.61*d,1.44,0xffaa62,1.51);
 strip(s,e,7.6*d,6.35*d,5.51,0x804244,6.58);
 strip(s,e,7.36*d,7.36*d,.32,0xfb975a,.43);
 if(s%8===0)box(s,d*7.57,3.03,.22,2.31,.15,0xffd791,lit)
}
if(s%8===0)box(s,0,6.49,15.7,.2,.16,0x40203a)}
if(bridge&&s%64===0){
 for(let d of [-1,1]){
 box(s,d*7.89,6,.71,12,.87,0x512d4b);
 box(s,d*7.89,12.19,.76,.32,.82,0xff8167,lit);
 for(let n=0;n<16;n++){
 let A=at(s+n*4,d*7.9,11.8-8.5*sin(n*PI/16)),B=at(s+n*4+4,d*7.9,11.8-8.5*sin((n+1)*PI/16));
 quad(lit,A,B,B.clone().add(V(0,.15,0)),A.clone().add(V(0,.15,0)),0x4e2445);
 let y=11.8-8.5*sin(n*PI/16);box(s+n*4,d*7.9,y/2,.095,y,.095,0x6e3552);
 }
 }}
if(s===4736)for(let d of [-1,1])box(s,d*7.89,6,.71,12,.87,0x512d4b);
// Portals: a headwall wide and tall enough to hide where the mountain over
// the tunnel (terrain.js) meets the road's cutting.
if(tunnel(s)!==tunnel(s-1)){
 // Rock face set back round a pale concrete frame; snow lies on Snow Peak's.
 const ice=snowy(s);
 box(s+.6,0,12.4,64,11.8,2.4,ice?0x544c70:0x4a2942);for(let d of [-1,1])box(s+.6,20*d,-4.5,24,22,2.4,ice?0x5f577e:0x55304a);
 box(s-.4,0,7.35,19.4,1.5,1.4,0x9a7186);for(let d of [-1,1])box(s-.4,9*d,3.3,1.4,6.6,1.4,0x8a6478);
 box(s-1.15,0,6.74,16,.22,.11,0xffc28a,lit);
 for(const [l,w,h] of [[-27,10,8],[-14,9,6],[-1,11,7],[12,8,6],[25,11,9]])shape(stone,s+1.5,l,17.6,w,h,6,ice?0xcdc6e2:0x4a2942,solid,l*.3,.2)}
if(s===6||s===total){
for(let j=0;j<3;j++)for(let m=-14;m<14;m++)strip(s+j*.5,s+j*.5+.5,m*.5,m*.5+.5,.024,(j+m)%2?0x241a32:0xffe1c9);
if(s===total){for(let d of [-1,1])box(s,6.9*d,4,.45,8,.45,0x241933);quad(finish,at(s,-7,5),at(s,7,5),at(s,7,8.5),at(s,-7,8.5),0xffffff)}}
}
for(const [lip,lane] of ramps)if(lip>=start&&lip<start+64)jumpRamp(lip,lane,1.4,15,1.25);
if(busJump>=start&&busJump<start+64)jumpRamp(busJump,1.3,1.75,22,2,true);
for(const [p,lane] of pads)if(p>=start&&p<start+64)boostPad(p,lane);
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



// The coupé is lofted from transverse sections. Local +Z points toward the rear.
const car=new T.Group(),body=new T.Group(),wheels=[],tail=[];
scene.add(car);car.add(body);
function mesh(geo,mat,parent=body,x=0,y=0,z=0){
let o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o}
const basic=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide}),paint=color=>new T.MeshPhongMaterial({color,side:T.DoubleSide,shininess:45,specular:0x976786,flatShading:true});
// A lightweight panoramic reflection for the bodywork, with a bright horizon.
const panorama=texture(512,256,c=>{
 const tint=c.createLinearGradient(0,0,0,256);
 for(const [t,col] of [[0,'#4e4369'],[.36,'#ff848c'],[.46,'#ffdfb4'],[.53,'#262442'],[1,'#694455']])tint.addColorStop(t,col);
 c.fillStyle=tint;c.fillRect(0,0,512,256);
 for(let i=0;i<512;i+=12){c.fillStyle='#271930';c.fillRect(i,104+sin(i*.1)*15,14,38)}
 c.fillStyle='#ffdcbd';for(let i=0;i<512;i+=64)c.fillRect(i,69,4,50);
});
panorama.mapping=T.EquirectangularReflectionMapping;
const teal=paint(0x189b9a),light=paint(0x44cfc0),dark=paint(0x105468),rubber=paint(0x100e20),metal=paint(0x563e60),rim=paint(0xff7546),glass=paint(0x181b39),red=basic(0xff114c),pink=basic(0xff9892),white=basic(0xffefc6);
for(let m of [teal,light,dark,glass,metal,rim]){
 m.envMap=panorama;m.combine=T.MixOperation;m.reflectivity=m===glass?.46:.16;
}
function block(x,y,z,w,h,d,m,parent=body){return mesh(new T.BoxGeometry(w,h,d),m,parent,x,y,z)}
function panel(m,...p){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p.flat(),3));g.setIndex([0,1,2,2,3,0]);g.computeVertexNormals();return mesh(g,m)}
const rings=[[-2.24,.81,.62],[-2.06,.99,.73],[-1.42,1.04,.84],[-.92,.98,.85],[.16,.975,.86],[1.24,1.075,.94],[1.92,1.04,.94],[2.13,.955,.835]];
function section([z,w,h],d){return [[0,.16,z],[d*w*.91,.16,z],[d*w,.36,z],[d*w,.65,z],[d*w*.94,h-.05,z],[d*w*.73,h,z],[0,h+.026,z]]}
for(let d of [-1,1]){
for(let j=1;j<rings.length;j++){
let a=section(rings[j-1],d),b=section(rings[j],d);
for(let k=0;k<6;k++)panel([rubber,dark,teal,teal,light,teal][k],a[k],a[k+1],b[k+1],b[k])}
let r=section(rings.at(-1),d);
for(let k=1;k<6;k++)panel([rubber,dark,teal,glass,teal,teal][k],r[k-1],r[k],[0,r[k][1],2.13],[0,r[k-1][1],2.13]);
panel(glass,[d*.88,.843,-1.02],[d*.678,1.346,-.35],[d*.665,1.34,.62],[d*.891,.932,1.48]);
panel(teal,[d*.89,.92,1.49],[d*.665,1.35,.61],[d*.63,1.35,.41],[d*.695,.949,1.51]);
block(d*.79,1.1,.29,.04,.47,.074,rubber).rotation.z=d*.43;
block(d*1.03,.96,-.66,.25,.12,.19,teal);
block(d*.99,.235,0,.13,.14,2.13,rubber);
block(d*1.05,.306,0,.025,.025,1.98,light);
block(d*.64,.963,1.8,.068,.25,.19,rubber);
block(d*.997,1.108,1.84,.052,.129,.4,dark);
block(d*.656,.684,2.143,.585,.16,.028,rubber);
for(let i=0;i<3;i++){
let a=d*(.458+i*.184);
block(a,.693,2.163,.165,.086,.026,red).rotation.z=d*.08;
block(a,.721,2.18,.163,.019,.01,pink)}
block(d*.917,.698,2.06,.11,.08,.23,red).rotation.y=-d*.41;
tail.push(flare(body,V(d*.68,.69,2.224),.95,0xff1146,.76));
block(d*.783,.35,2.143,.21,.03,.024,red);
block(d*.65,.604,-2.208,.48,.12,.075,white);
for(let j=0;j<2;j++){
let xx=d*(.599+j*.185);
for(let [rr,m,z] of [[.094,metal,2.18],[.075,rubber,2.19]]){
let pipe=mesh(new T.CylinderGeometry(rr,rr,.15,18),m,body,xx,.23,z);pipe.rotation.x=PI/2}}
for(let z of [-1.4,1.37]){
let wheel=new T.Group();wheel.position.set(d*.948,.36,z);car.add(wheel);wheel.userData={x:d*.948,z};wheels.push(wheel);
for(let [r,w,m] of [[.363,.294,rubber],[.274,.303,rim],[.235,.31,rubber],[.083,.34,metal]]){
let part=mesh(new T.CylinderGeometry(r,r,w,26),m,wheel);part.rotation.z=PI/2}
// The spokes have their own group: above LOW, play.js blurs them into a
// translucent disc at speed, where seven spokes would strobe.
const spokes=new T.Group(),blur=mesh(new T.CylinderGeometry(.25,.25,.01,26),new T.MeshLambertMaterial({color:rim.color,transparent:true,depthWrite:false}),wheel,d*.162);
blur.rotation.z=PI/2;blur.visible=false;wheel.add(spokes);Object.assign(wheel.userData,{spokes,blur});
for(let j=0;j<7;j++){
let a=j*PI*2/7;
block(d*.164,.147*sin(a),.147*cos(a),.034,.046,.2,rim,spokes).rotation.x=-a+.18}
let arch=mesh(new T.TorusGeometry(.396,.037,5,24,PI),dark,body,d*1.045,.355,z);arch.rotation.y=PI/2}
}
panel(glass,[-.89,.83,-1.03],[.89,.83,-1.03],[.68,1.346,-.35],[-.68,1.346,-.35]);
panel(glass,[-.67,1.344,.59],[.67,1.344,.59],[.76,.94,1.51],[-.76,.94,1.51]);
panel(metal,[-.66,1.335,.63],[.66,1.335,.63],[.68,1.265,.79],[-.68,1.265,.79]);
for(let i=1;i<6;i++)block(0,1.335-i*.059,.63+i*.135,1.32,.006,.009,metal);
block(0,1.35,.125,1.37,.048,1.004,teal);
block(0,1.089,1.845,2.035,.069,.327,teal);
block(0,1.075,2.01,2.03,.033,.02,rubber);
block(0,.581,2.143,1.79,.038,.018,dark);
block(0,.337,2.154,1.7,.035,.021,dark);
block(0,.812,2.125,.34,.018,.036,red);
for(let d of [-1,1]){
 block(.31*d,.447,2.142,.038,.114,.032,dark);
 block(.935*d,.47,2.143,.053,.204,.024,dark);
 block(.495*d,.226,2.174,.05,.106,.036,teal);
}
block(0,.69,2.15,.84,.127,.03,rubber);
block(0,.705,2.17,.72,.016,.018,red);
block(0,.188,2.134,1.81,.133,.071,rubber);
for(let j=-3;j<=3;j++)block(j*.145,.178,2.19,.029,.135,.188,metal);
for(let d of [-1,1]){
 block(.985*d,.675,.47,.046,.039,.22,dark);
 block(.994*d,.696,.47,.026,.008,.18,light);
 block(.997*d,.50,.699,.026,.43,.018,dark).rotation.x=.17;
 block(1.015*d,.419,-.71,.045,.155,.195,rubber);
 for(let j=0;j<3;j++)block(1.039*d,.375+j*.047,-.704,.012,.013,.13,teal);
}
const plate=signTex('SORA','#ffe7b5','#26182d');plate.vertexColors=false;
mesh(new T.PlaneGeometry(.436,.135),plate,body,0,.443,2.148);
// Soft grounded shadow under the rocker panels and rear bumper.
const shadow=mesh(new T.PlaneGeometry(3.8,7.2),new T.MeshBasicMaterial({map:spriteTex,color:0x130a25,transparent:true,opacity:.99,depthWrite:false}),car,0,.045,0);
shadow.rotation.x=-PI/2;
const tailGlow=[-1,1].map(()=>{let glow=mesh(new T.PlaneGeometry(1.38,2.77),new T.MeshBasicMaterial({map:spriteTex,transparent:true,color:0xff1349,depthWrite:false,blending:T.AdditiveBlending}),car);glow.rotation.x=-PI/2;return glow});
const footprint=texture(128,256,c=>{
 c.filter='blur(8px)';c.fillStyle='#fff';c.fillRect(17,19,94,218)
});
const low=mesh(new T.PlaneGeometry(2.74,5.08),new T.MeshBasicMaterial({map:footprint,color:0x13091b,transparent:true,opacity:.81,depthWrite:false}),car,0,.055,0);low.rotation.x=-PI/2;
const lightMap=mesh(new T.PlaneGeometry(12,21),new T.MeshBasicMaterial({map:spriteTex,color:0xffceac,blending:T.AdditiveBlending,transparent:true,opacity:.52,depthWrite:false}),car,0,.092,-7.8);lightMap.rotation.x=-PI/2;
// Merge rigid surfaces per material, keeping wheel pivots and moving lights separate.
function batchRigid(parent){
 const sets=new Map();
 for(let part of parent.children.slice()){
   if(!part.isMesh||part.material.map||part.material.transparent)continue;
   let m=part.material;
   if(!sets.has(m))sets.set(m,{position:[],normal:[]});
   let pool=sets.get(m);
   part.updateMatrix();
   let g=part.geometry.index?part.geometry.toNonIndexed():part.geometry;
   g.applyMatrix4(part.matrix);
   for(let attr of ['position','normal'])pool[attr].push(...g.attributes[attr].array);
   parent.remove(part);g.dispose();
   if(g!==part.geometry)part.geometry.dispose()
 }
 for(let [m,pool] of sets){
   let g=new T.BufferGeometry();
   for(let name in pool)g.setAttribute(name,new T.Float32BufferAttribute(pool[name],3));
   parent.add(new T.Mesh(g,m))
 }
}
batchRigid(body);wheels.forEach(w=>{batchRigid(w);batchRigid(w.userData.spokes)});

