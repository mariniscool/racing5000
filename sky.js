'use strict';
// The light of the world: its sky, sun or moon, haze and sea, all from the
// world's `light` (worlds.js). Every material shares the uniforms in `air` and
// the GLSL below: three's own lit materials through its shader chunks, the
// game's own shaders with #include <air>. So whatever is built, in any file,
// stands in the same sun, shadow, lamp light and haze.
// `night` is how far lamps, headlights and windows are on.
const skyTime={value:0},night={value:0},aurora={value:0};
// One sky as plain numbers, so two can be mixed. Colours as linear light.
const flatSky=o=>{
 const rgb=(c,k=1)=>{const {r,g,b}=new T.Color(c);return [r*k,g*k,b*k]},[az,el]=o.light;
 // The clearer the day the harder its sun: more light from it, and less but more colour from the
 // sky in the shade. Mist, a sandstorm and the moon stay as soft as they say.
 const hard=clamp((o.light[3]-2)/1.4),shade=(c,k)=>{const l=rgb(c,k),m=(l[0]+l[1]+l[2])/3;return l.map(v=>max(0,m+(v-m)*(1+.22*hard))*(1-.34*hard))};
 return {low:rgb(o.sky[0]),mid:rgb(o.sky[1]),top:rgb(o.sky[2]),ground:rgb(o.sky[3]),glow:rgb(o.glow[0],o.glow[1]),
  // How tight the glow is, haze density, one over its height, cloud cover.
  shape:[o.glow[2],o.haze[0]*(1+.35*hard),1/o.haze[1],o.clouds[2]],
  // Stars, size of the painted mountains, lamps, brightness of the moon.
  dark:[o.stars,o.peaks[0],o.lamps,o.moon[2]],aurora:[o.aurora],
  disc:rgb(o.sun[2],o.sun[3]),cloudLit:rgb(o.clouds[0]),cloudShade:rgb(o.clouds[1]),
  peakFoot:rgb(o.peaks[1]),peakLit:rgb(o.peaks[2]),peakSnow:rgb(o.peaks[3]),
  skyLight:shade(o.ambient[0],o.ambient[2]),groundLight:shade(o.ambient[1],o.ambient[2]),
  sunAt:o.sun.slice(0,2),moonAt:o.moon.slice(0,2),
  lift:o.lift,gamma:o.gamma,gain:o.gain,look:[o.exposure,o.saturation],
  stripes:o.stripes.flatMap(c=>rgb(c)),
  beam:{way:[az,el],tint:rgb(o.light[2],o.light[3]*(1+.38*hard)),sunny:o.sun[3]>0,bank:bank(o)}}
};
// The clouds that go with a sky, for the shader: the picture for a high sun behind you (1) or the
// one for a low sun ahead (0), which side it is turned to and how far, so that the sun it was
// made for stands where this one does. At night that sun is the moon.
const bank=o=>{
 const [az,el]=o.sun[3]>0?o.sun:o.moon,high=+(el>.5),side=o.sun[3]>0&&(!high||az>0)?1:-1;
 return [high,side,(high?2.2:.37)-side*az]
};
const toward=(az,el,out=V())=>out.set(sin(az)*cos(el),sin(el),-cos(az)*cos(el));
// The moments of a ride: the world's own, or one all along in the sky a link asks for.
const pickLight=(params,own)=>Object.hasOwn(skies,params.get('light'))?[[0,0,skies[params.get('light')]]]:own;
const moments=pickLight(routeParams,world.light).map(([from,over,sky])=>({from,over,sky:flatSky(sky)}));
// The moment that has begun at s, and how far it has taken over from the one before.
const since={at:0,t:1};
function momentAt(s){
 let i=moments.length-1;while(i&&s<=moments[i].from)i--;
 since.at=i;since.t=i?T.MathUtils.smoothstep(s,moments[i].from,moments[i].from+moments[i].over):1;
 return since
}
// The sky where the car is now.
const skyNow={};
for(const k in moments[0].sky)if(k!=='beam')skyNow[k]=new Float32Array(moments[0].sky[k]);
const LAMPS=19;
// The clouds and mountains (tools/backdrop.py), four channels each, and the clouds of the two
// skies that are being mixed. `ready` once they are unpacked, before anything reflects them.
const horizon={ready:false,pictures:{},from:{value:V()},to:{value:V()},mix:{value:1}};
for(const name in backdrop)if(name!=='heights'&&(name!=='billows'||world.clouds)){
 const image=Object.assign(new Image(),{src:backdrop[name]}),t=new T.DataTexture(new Uint8Array(4),1,1);
 t.wrapS=T.RepeatWrapping;if(name==='crags'||name==='billows')t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
 horizon.pictures[name]={value:t};
 addEventListener('load',()=>{
  const {width:w,height:tall}=image,h=tall/4,c=Object.assign(document.createElement('canvas'),{width:w,height:tall}).getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0);
  const from=c.getImageData(0,0,w,tall).data,to=new Uint8Array(w*h*4);
  for(let k=0;k<4;k++)for(let i=0,at=4*w*h*k;i<w*h;i++)to[4*i+k]=from[at+4*i];
  t.dispose();t.image={data:to,width:w,height:h};t.anisotropy=4;t.needsUpdate=true;horizon.ready=true
 })
}
const cloudField={value:null}; // Repeating noise made with the surfaces in materials.js.
const air={
 cloudField,
 airLow:{value:skyNow.low},airMid:{value:skyNow.mid},airTop:{value:skyNow.top},airGlow:{value:skyNow.glow},airShape:{value:skyNow.shape},airDark:{value:skyNow.dark},
 airSun:{value:V()},                                     // toward the disc
 sunWay:{value:V()},sunTint:{value:V()},                 // toward the light, and its strength
 skyLight:{value:skyNow.skyLight},groundLight:{value:skyNow.groundLight},
 // 1 while the camera is in a tunnel, how far the road shows, and the clock for
 // clouds, stars and waves. The last component is rain on the car.
 airState:{value:new T.Vector4(0,400,0)},
 // The air the car drags along: its place, a little behind the car, and how fast, up to 1.
 airWake:{value:new T.Vector4()},
 // Lamps near the camera, nearest first: place from the camera and strength.
 lampAt:{value:new Float32Array(4*LAMPS)},lampHue:{value:new Float32Array(3*LAMPS)},
 beamAt:{value:new T.Vector4()},beamWay:{value:V(0,0,-1)},// headlights: place from the camera, strength
 // Sun shadows (graphics.js): maps side by side, from near to far.
 shadeMap:{value:null},shadeMatrix:{value:new Float32Array(48)},shadeInfo:{value:new T.Vector4()},shadeFar:{value:V()},
 surfaces:{value:null},hues:{value:null}                                   // textures (materials.js)
};
if(world.clouds)Object.assign(air,{billows:horizon.pictures.billows,northern:aurora});
// Above the clouds (`clouds` in worlds.js) a sea of them lies where the water is elsewhere. Heads from
// the picture of backdrop.js stand on it, small ones on large ones, and drift with the wind. Whatever
// goes into it, a mountain or the pier of a bridge, fades into its mist.
const cloudCode=!world.clouds?'':`
uniform sampler2D billows;uniform float northern;
vec2 adrift(vec2 p,float size){return (p+airState.z*vec2(1.1,.5))/size;}
float cloudTop(vec2 p,float lod){
 return -8.+${world.clouds.toFixed(1)}*(.7*textureLod(billows,adrift(p,640.),lod).a+.5*textureLod(billows,adrift(p.yx,1830.)+.37,max(0.,lod-1.5)).a-.2);
}
// Light goes into a cloud and comes out all round: its dark side is never black, and its rims burn
// when you look toward the sun. open: how much sky it sees, shade: how much sun.
vec3 cloudLight(vec3 v,vec3 n,float open,float shade){
 float on=dot(n,sunWay),through=pow(max(dot(v,sunWay),0.),5.);
 vec3 c=sunTint*shade*(.85*smoothstep(-.55,1.,on)+.55*through*open);
 c+=mix(groundLight,skyLight,.45+.55*n.y)*(.25+.75*open)+northern*vec3(.03,.42,.2)*open*(.6+.4*n.y);
 return c*.31831*vec3(.94,.95,.97);
}
// What stands in the clouds, or just above them.
vec3 clouded(vec3 c,vec3 ray){
 vec3 p=cameraPosition+ray;if(p.y>44.||airState.x>.5||airState.y>5e3)return c;
 float over=p.y-cloudTop(p.xz,2.)+14.*(textureLod(cloudField,p.xz/120.+p.y*.004+airState.z*vec2(.012,.005),2.5).r-.5);
 return mix(cloudLight(normalize(ray),vec3(0.,1.,0.),.7,.7),c,smoothstep(-1.,17.,over));
}`;
const airCode=`
#ifndef AIR
#define AIR
uniform vec3 airLow,airMid,airTop,airGlow,airSun,sunWay,sunTint,skyLight,groundLight,lampHue[${LAMPS}],beamWay;
uniform vec4 airShape,airDark,airState,lampAt[${LAMPS}],beamAt,shadeInfo;
uniform mat4 shadeMatrix[3];uniform vec3 shadeFar;uniform highp sampler2DShadow shadeMap;
uniform sampler2D cloudField;
vec2 cloudDrift(){return airState.z*vec2(.0006,.0002);}
// How much sun and sky reaches a surface: 0 deep inside a tunnel.
float openSky=1.;
// The sky without clouds, sun or mountains, for a direction. Haze takes this
// colour too, so land and road fade into the sky behind them.
vec3 airColor(vec3 d){
 float h=max(d.y,0.);
 return mix(mix(airLow,airMid,smoothstep(0.,.21,h)),airTop,smoothstep(.12,.62,h))+airGlow*exp(-airShape.x*distance(d,airSun));
}
// ray: from the camera to the surface, here and below.
// What you drive toward (LASTING, see landmark() in scenery.js) stands out of the haze
// from 200 m on, all but its foot by the sea, and fades into the sky before the picture ends.
float hazeAmount(vec3 ray){
 float far=length(ray),end=0.;
#ifdef LASTING
 end=smoothstep(1650.,2000.,far);far=min(far,mix(far,155.+.15*far,smoothstep(-8.,30.,cameraPosition.y+ray.y)));
#endif
 float q=far*airShape.y;
 return max(end,1.-exp(-q*q*exp(-max(cameraPosition.y+ray.y-12.,0.)*airShape.z)-.25*q*exp(-max(cameraPosition.y+ray.y,0.)*airShape.z)));
}
${cloudCode}
vec3 haze(vec3 c,vec3 ray){
 vec3 d=normalize(ray);${world.clouds?'c=clouded(c,ray);':''}
 return mix(c,airColor(normalize(vec3(d.x,max(d.y,.012),d.z)))*(1.-.6*airState.x),hazeAmount(ray));
}
// 1 in the sun, 0 in shadow: nine soft taps in the first map that holds the
// place. Each map fades slowly into the next as you look further, the last one into
// sun, so no line runs ahead of the car where shadows change.
float sunShade(vec3 ray,vec3 n){
 float shade=1.,left=1.;
 for(int i=0;i<3;i++){
  if(float(i)>=shadeInfo.x)break;
  // Off the surface by two and a half texels of this map, more at a slant.
  float texel=2.5/(length(vec3(shadeMatrix[i][0][1],shadeMatrix[i][1][1],shadeMatrix[i][2][1]))*shadeInfo.y);
  vec3 q=(shadeMatrix[i]*vec4(ray+n*texel*(1.4-dot(n,sunWay)),1.)).xyz;
  vec2 e=abs(q.xy-.5);float w=(1.-smoothstep(.445,.49,max(e.x,e.y)))*(1.-smoothstep(.5,1.,length(ray)/shadeFar[i]));
  if(w<=0.||q.z<0.||q.z>1.)continue;
  float sum=0.,step=1.4/shadeInfo.y;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)
   sum+=texture(shadeMap,vec3((q.x+float(x)*step+float(i))/shadeInfo.x,q.y+float(y)*step,q.z));
  shade+=left*w*(sum/9.-1.);left*=1.-w;
  if(left<.01)break;
 }
 // Project broad cloud shadows onto the land and sea. The field stays
 // anchored in the world even in the mirror, and drifts with the sky.
 if(shadeInfo.x>0.&&airSun.y>0.&&airShape.w>0.){
  vec3 p=cameraPosition+ray;
  vec2 at=(p.xz-sunWay.xz*p.y/max(.2,sunWay.y))/1050.+cloudDrift();
  float cover=textureLod(cloudField,at,2.).r+airShape.w;
  shade*=1.-.48*smoothstep(.84,1.13,cover)*smoothstep(0.,.09,airSun.y);
 }
 return shade;
}
// Street and tunnel lamps and the car's headlights, as light on a surface.
vec3 glowLight(vec3 ray,vec3 n){
 vec3 sum=vec3(0.);
 for(int i=0;i<${LAMPS};i++){
  if(lampAt[i].w<=0.)break;
  vec3 l=lampAt[i].xyz-ray;float q=dot(l,l),far=1.-q/900.;
  if(far>0.)sum+=lampHue[i]*(lampAt[i].w*far*far/(1.+.05*q)*max(.25+.75*dot(n,l)*inversesqrt(q),0.));
 }
 vec3 b=ray-beamAt.xyz;float f=dot(b,beamWay);
 if(beamAt.w>0.&&f>0.&&f<120.){
  vec3 off=b-beamWay*f;float w=1.+.3*f,x=length(off.xz)/w,y=max(off.y,0.)/(.7+.1*f);
  sum+=vec3(1.,.93,.8)*beamAt.w*exp(-x*x-y*y)*smoothstep(0.,7.,f)*(1.-smoothstep(50.,120.,f))/(1.+.0012*f*f)*(.4+.6*max(-dot(n,b)/length(b),0.));
 }
 return sum;
}
// Light from the whole sky: more and warmer from the side where the sun stands, so that
// what is in the shade has a light and a dark side too.
vec3 fromSun(vec3 n){return 1.+vec3(.4,.34,.24)*dot(n.xz,sunWay.xz)/max(length(sunWay.xz),.01);}
vec3 skyOn(vec3 n){return mix(groundLight,skyLight,.5+.5*n.y)*fromSun(n);}
// Everything that lights a matt surface.
vec3 lightOn(vec3 ray,vec3 n){
 return (skyOn(n)+sunTint*max(dot(n,sunWay),0.)*sunShade(ray,n)+glowLight(ray,n))*.31831;
}
#endif
`;
// Bright colours keep their hue and roll off softly toward white (after the
// Khronos neutral tone mapper), so a red roof stays red in full sun.
const toneCode=`vec3 filmic(vec3 c){
 float low=min(c.r,min(c.g,c.b)),peak;c-=low<.08?low-6.25*low*low:.04;
 peak=max(c.r,max(c.g,c.b));if(peak<.72)return c;
 float top=1.-.0784/(peak-.44);c*=top/peak;
 return mix(c,vec3(top),1.-1./(.12*(peak-top)+1.));
}`;
{
 const C=T.ShaderChunk,swap=(name,from,to)=>{if(!C[name].includes(from))throw Error('three.js changed: '+name);C[name]=C[name].replace(from,to)};
 C.air=airCode;
 // Haze in linear light, before the tone mapping, with the ray it needs.
 C.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 vAir;\n#endif';
 C.fog_vertex='#ifdef USE_FOG\nvAir=mvPosition.xyz;\n#endif';
 C.fog_pars_fragment=`#ifdef USE_FOG\nvarying vec3 vAir;\n${airCode}\n#endif`;
 C.fog_fragment='';
 C.tonemapping_fragment='#ifdef USE_FOG\ngl_FragColor.rgb=haze(gl_FragColor.rgb,(vec4(vAir,0.)*viewMatrix).xyz);\n#endif\n'+C.tonemapping_fragment;
 swap('tonemapping_pars_fragment','vec3 CustomToneMapping( vec3 color ) { return color; }',toneCode+'\nvec3 CustomToneMapping(vec3 color){return filmic(color*toneMappingExposure);}');
 swap('normal_fragment_begin','cross( fdx, fdy )','cross( fdx, fdy ) + vec3( 0., 0., 1e-12 )'); // see flatNormal in materials.js
 // Sun shadows, lamps and headlights on every lit material. In a tunnel sun and
 // sky are shut out: by place where a surface knows it, else with the camera.
 C.lights_pars_begin+=airCode;
 swap('lights_fragment_begin','vec3 geometryNormal = normal;',`vec3 geometryNormal = normal;
vec3 airRay=(vec4(-vViewPosition,0.)*viewMatrix).xyz,airNormal=(vec4(normal,0.)*viewMatrix).xyz;
#ifndef SURFACE
openSky=1.-.88*airState.x;
#endif`);
 swap('lights_fragment_begin','getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );\n\t\tdirectLight.color*=openSky*sunShade(airRay,airNormal);');
 swap('lights_fragment_begin','#if defined( RE_IndirectSpecular )','#if defined( RE_IndirectDiffuse )\n\tirradiance=irradiance*openSky*fromSun(airNormal)+glowLight(airRay,airNormal);\n#endif\n#if defined( RE_IndirectSpecular )');
 // The sky lights surfaces through the hemisphere light on every level; the
 // reflected sky adds only its shine.
 swap('lights_fragment_maps','iblIrradiance += getIBLIrradiance( geometryNormal );','');
 swap('lights_fragment_maps','#ifdef USE_CLEARCOAT','radiance*=openSky;\n\t#ifdef USE_CLEARCOAT');
 swap('lights_fragment_maps','clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );','clearcoatRadiance+=openSky*getIBLRadiance(geometryViewDir,geometryClearcoatNormal,material.clearcoatRoughness);');
 // Runs for every material before its own onBeforeCompile.
 T.Material.prototype.onBuild=(o,shader)=>{Object.assign(shader.uniforms,air)}
}
scene.fog=new T.FogExp2(0,.002);
const ambient=new T.HemisphereLight(),sun=new T.DirectionalLight();
scene.add(ambient,sun);
// A share t on the way from sky a to sky b. Between two skies in the sun it moves
// and shadows turn with it. Between sun and moon one light goes out before the other
// comes on, or shadows would swing right round.
const nextTint=V();
function mixSky(a,b,t,inside=0){
 for(const k in skyNow){const p=a[k],q=b[k],c=skyNow[k];for(let i=0;i<c.length;i++)c[i]=p[i]+(q[i]-p[i])*t}
 const {smoothstep}=T.MathUtils,p=a.beam,q=b.beam,same=p.sunny===q.sunny,x=same?t:+(t>=.5),power=same?1:x?smoothstep(t,.5,1):1-smoothstep(t,.1,.5);
 toward(mix(p.way[0],q.way[0],x),mix(p.way[1],q.way[1],x),air.sunWay.value);
 air.sunTint.value.fromArray(p.tint).lerp(nextTint.fromArray(q.tint),x).multiplyScalar(power);
 toward(skyNow.sunAt[0],skyNow.sunAt[1],air.airSun.value);
 // The clouds of both. A sky that was itself a mix (`snap` in secrets.js) shows both of its own.
 const [from,to,share]=t>=1&&q.banks||t<=0&&p.banks||[p.bank,q.bank,t];
 horizon.from.value.fromArray(from);horizon.to.value.fromArray(to);horizon.mix.value=from.every((x,i)=>x===to[i])?1:share;
 night.value=skyNow.dark[2];aurora.value=skyNow.aurora[0];
 air.airState.value.x=inside;air.airState.value.z=skyTime.value;
 sun.position.copy(air.sunWay.value).multiplyScalar(10);sun.color.setRGB(...air.sunTint.value);
 ambient.color.fromArray(skyNow.skyLight);ambient.groundColor.fromArray(skyNow.groundLight);
 scene.fog.color.fromArray(skyNow.low);scene.fog.density=skyNow.shape[1]
}
// The sky at s on the ride.
function setSky(s,inside){
 if(typeof detour==='object'&&detour)return mixSky(...detour.sky(s),inside);
 const {at,t}=momentAt(s);mixSky(moments[max(at-1,0)].sky,moments[at].sky,t,inside)
}
setSky(0);
// The dome: clouds, the sun, stars, the moon, an aurora and mountains beyond
// the land, over airColor.
const skyMaterial=()=>new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
uniforms:{aurora,ground:{value:skyNow.ground},solid:{value:0},disc:{value:skyNow.disc},cloudLit:{value:skyNow.cloudLit},cloudShade:{value:skyNow.cloudShade},
 peakFoot:{value:skyNow.peakFoot},peakLit:{value:skyNow.peakLit},peakSnow:{value:skyNow.peakSnow},moonWay:{value:V()},
 ...horizon.pictures,bankFrom:horizon.from,bankTo:horizon.to,bankMix:horizon.mix},
vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}`,
fragmentShader:`#include <air>
varying vec3 ray;uniform float aurora,solid;uniform vec3 ground,disc,cloudLit,cloudShade,peakFoot,peakLit,peakSnow,moonWay;
float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(23.53,54.38)))*43758.54);}
float puffs(vec2 p){return texture2D(cloudField,p).r;}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
uniform sampler2D day,dusk,peaks;uniform vec3 bankFrom,bankTo;uniform float bankMix;
// The clouds of one sky at azimuth a (ax, ay is how it changes over the screen): light from
// the sun, light from the sky, how much they cover, and ice high above them.
vec4 clouds(vec3 b,float a,float h,vec2 turn){
 float side=b.y/6.28319,v=1.-pow(asin(clamp(h,.0001,.97))/1.32645,.740741);
 vec2 at=vec2(side*a+(b.z+airState.z*.0004)/6.28319+.5,v),x=vec2(side*turn.x,dFdx(v)),y=vec2(side*turn.y,dFdy(v));
 return b.x>.5?textureGrad(day,at,x,y):textureGrad(dusk,at,x,y);
}
// An aurora curtain: a wavy sheet hanging ahead (-z) whose foot runs across
// the world about far units away and one unit up. Fixed-point steps find
// where the ray's ground track meets it. Rays run up the sheet, green at the
// foot and pink at the top; finer than a pixel they blur to a glow.
vec3 curtain(vec3 d,float far,float t){
float l=max(length(d.xz),1e-4),D=far,x;vec2 u=d.xz/l;
for(int i=0;i<3;i++){x=D*u.x;D=(far+.8*sin(x*.5+t)+.35*sin(x*1.3-t*1.4))/max(-u.y,.2);}
x=D*u.x;float y=D*d.y/l-1.3-.12*sin(x*2.1+t*3.),rays=pow(.5+.5*sin(x*8.+2.*sin(x*2.3+t*2.)),3.);
rays=mix(rays,.3,clamp(fwidth(x)*8.-.5,0.,1.));
return mix(vec3(.02,1.,.32),vec3(.6,.06,.85),smoothstep(0.,1.2,y))*smoothstep(-.04,.03,y)*exp(-1.6*max(y,0.))
*(.3+.7*rays)*(.35+.65*smoothstep(-.7,.7,sin(x*.4-t)))*smoothstep(.35,.7,-u.y);}
void main(){
 vec3 d=normalize(ray),col=airColor(d);float h=d.y,a=atan(d.x,-d.z),seconds=airState.z,dark=airDark.x;
 float mq=distance(d,moonWay),moon=airDark.w;
 // The Milky Way, a mottled band with a dark lane. Stars sit one to a cell
 // of a grid at a random spot: mostly faint, a few bright, warm or blue,
 // twinkling and denser in the band.
 if(dark>0.){vec2 p=vec2(a,h);
 float mw=dot(d,normalize(vec3(.3,1.,.31))),band=exp(-mw*mw*40.)*(.4+.6*noise(p*vec2(8.,16.))+.3*noise(p*vec2(23.,41.)));
 float lane=(mw+.025*noise(p*11.))*24.;band*=1.-.7*exp(-lane*lane);
 float shown=smoothstep(.12,.36,h)*dark*(1.-min(moon,1.)*(1.-smoothstep(.06,.17,mq)));col+=shown*band*vec3(.035,.03,.07);
 vec2 g=p*150.,c=floor(g),f=g-c-.25-.5*vec2(hash(c+5.),hash(c+7.));float b=pow(hash(c+3.),7.),px=fwidth(g.y);
 col+=shown*step(hash(c),.03+.12*band)*(.3+4.*b)*(.7+.3*sin(seconds*(1.+3.*hash(c+9.))+6.3*hash(c)))
 *exp(-dot(f,f)/(px*px*(.5+.5*b)))*(1.-smoothstep(.2,.6,px))*mix(vec3(.6,.75,1.),vec3(1.,.75,.5),hash(c+11.));}
 // The moon: lit from the sun's side, a few dark seas and a halo.
 if(mq<.07&&moon>0.){vec3 mx=normalize(cross(moonWay,vec3(0,1,0))),my=cross(mx,moonWay);vec2 m=vec2(dot(d,mx),dot(d,my))/.06;float r=dot(m,m);
 vec3 n=m.x*mx+m.y*my-sqrt(max(1.-r,0.))*moonWay;float lit=smoothstep(-.02,.25,dot(n,normalize(airSun-.6*moonWay)));
 col+=moon*(1.-.3*smoothstep(.45,.7,noise(m*2.6+4.)))*(lit*vec3(2.4,2.2,1.8)+.03*vec3(.4,.5,1.))*(1.-smoothstep(.9,1.,r));}
 col+=moon*vec3(.05,.07,.16)*(exp(-mq*9.)+1.5*exp(-mq*40.));
 // The sun's disc. High up it is white with heat; the lower it stands, the more it is a ball
 // of gold in an orange glow, dim enough to keep that colour in the picture, and redder at its foot.
 float q=distance(d,airSun),low=(1.-smoothstep(.2,.42,airSun.y))*step(.01,disc.r),set=1.-smoothstep(.12,.26,airSun.y);
 vec3 gold=min(disc.r,mix(7.,3.2,set))*mix(vec3(1.,.7,.2),vec3(.62,.21,.03),smoothstep(-.03,.045,airSun.y-h)*mix(.2,1.,set));
 col=mix(col,vec3(1.15,.52,.13),low*.7*set*exp(-q*11.));
 col=mix(col,mix(col+disc*mix(vec3(1.),vec3(1.,.7,.4),q*q/.0022),gold,low),1.-smoothstep(.042,.047,q));
 if(aurora>0.)col+=aurora*.55*smoothstep(0.,.08,h)*(curtain(d,6.,seconds*.06)+.6*curtain(d,9.,seconds*.05+2.));
 // The azimuth jumps from -pi to pi behind you: its change must not.
 vec2 turn=vec2(dFdx(a),dFdy(a));turn-=6.28319*floor(turn/6.28319+.5);
 // The fewer clouds a sky has, the closer they keep to the horizon.
 float few=mix(.07,1.4,smoothstep(.15,.42,airShape.w))*step(.01,airShape.w);
 if(h>0.&&h<few){
  vec4 c=bankMix>=1.?clouds(bankTo,a,h,turn):mix(clouds(bankFrom,a,h,turn),clouds(bankTo,a,h,turn),bankMix);
  float shown=(1.-smoothstep(.6*few,few,h))*(1.-smoothstep(.94,.97,h));c.r*=c.r*4.;
  // The moon is no sun: the edges of a cloud before it glow, they don't burn.
  c.r/=1.+1.1*c.r*smoothstep(.6,1.,airDark.z);
  col=mix(col,cloudLit*(.75+.6*exp(-3.*q)),.5*c.a*shown);
  col=col*(1.-c.b*shown)+(cloudLit*c.r*.62+cloudShade*c.g*.85)*shown;
 }
 // By night broken clouds drift over the whole sky, their edges in the light of the city and the
 // moon. Look into each toward the moon: a neighbour can shade all but its fine rim.
 if(h>.015&&moon>0.&&airShape.w>0.){
  vec2 p=d.xz/(h+.13)*.14+cloudDrift(),to=moonWay.xz;p+=.045*(puffs(p*2.3)-.5);
  float detail=puffs(p.yx*6.3)-.5,n=puffs(p)+.22*detail+.09*(puffs(p*14.)-.5),depth=n+airShape.w-.96;
  float side=n-.68*puffs(p+.016*to)-.32*puffs(p+.048*to),rim=(1.-smoothstep(0.,.105,depth))*smoothstep(-.12,.06,side);
  vec3 c=mix(cloudShade,cloudLit,smoothstep(-.08,.88,.48+3.6*side-2.1*depth+.45*detail))+moon*vec3(.21,.36,.78)*exp(-5.*mq)*(.19+2.25*rim);
  col=mix(col,c,min(1.,moon*6.)*smoothstep(-.04,.05,depth)*smoothstep(.02,.16,h)*(.95-.36*moon*exp(-15.*mq)));
 }
 // The mountains, in the light that everything stands in. Haze lies thickest at their foot.
 float size=.21*airDark.y,up=h/max(length(d.xz),.01);
 if(size>0.&&up<size&&up>-.01){
  float v=1.-up/size;vec4 m=textureGrad(peaks,vec2(a/6.28319+.5,min(v,.998)),vec2(turn.x/6.28319,dFdx(v)),vec2(turn.y/6.28319,dFdy(v)));
  vec3 n=vec3(m.x*2.-1.,0.,m.y*2.-1.);n.y=sqrt(max(0.,1.-dot(n,n)));
  float lit=max(dot(n,sunWay),0.),snow=smoothstep(.42,.62,m.b);
  vec3 c=mix(mix(peakFoot*(.3+1.6*m.b),mix(peakFoot,peakSnow,.35)*m.b,snow),mix(peakLit*(.35+1.7*m.b),peakSnow*1.25*m.b,snow),smoothstep(0.,1.,lit*1.15));
  float clear=pow(max(m.a,.001),airShape.y*220.)*smoothstep(-.1,.45,up/size);
  col=mix(col,mix(airColor(normalize(vec3(d.x,.012,d.z))),c,clear),smoothstep(.03,.4,m.a));
 }
 // The reflections on the car and the road see the ground too.
 col=mix(col,ground*(skyLight+sunTint*.5)*.32,solid*(1.-smoothstep(-.06,.02,h)));
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
const sky=new T.Mesh(new T.SphereGeometry(1100,48,32),skyMaterial());
sky.onBeforeRender=()=>toward(skyNow.moonAt[0],skyNow.moonAt[1],sky.material.uniforms.moonWay.value);
// Drawn last of the solid objects, at the far plane, so only pixels that show
// sky run its shader.
sky.renderOrder=2;scene.add(sky);

// The depth of the sea round the camera, one texel per terrain facet: terrain.js
// writes the heights of each tile it builds, the sea wraps them round the world.
const seaFloor=new T.DataTexture(new Uint8Array(256*256).fill(0),256,256,T.RedFormat);
seaFloor.wrapS=seaFloor.wrapT=T.RepeatWrapping;seaFloor.minFilter=seaFloor.magFilter=T.LinearFilter;seaFloor.needsUpdate=true;
// Shared by the beach and the sea. Increasing phase sends the crest toward
// shallower water, then up the sand as the wash reaches its highest point.
const surfCode=`float surfPhase(vec2 p){
 return airState.z*1.35+1.6*sin(dot(p,vec2(.21,.17)))+.65*sin(dot(p,vec2(-.37,.28)));
}`;
// The sea: waves of every length tilt the surface, which reflects the sky (more toward the
// horizon) over a body that turns lighter where the floor is near. Their crests break into
// foam, and foam rolls in where the water ends. On HIGH it also mirrors the world above it (graphics.js).
// Rocks that stand in the sea, [x, z, radius]: round the nearest ones the water is shallow.
const shoals=[];
const seaMaterial=()=>new T.ShaderMaterial({fog:false,
uniforms:{mirror:{value:null},mirrored:{value:0},mirrorFade:{value:1},mirrorMatrix:{value:new T.Matrix4()},seaFloor:{value:seaFloor},shoals:{value:new Float32Array(24)},wind:{value:world.wind},
 deep:{value:new T.Color(world.colors.sea[0])},shallow:{value:new T.Color(world.colors.sea[1])}},
vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
fragmentShader:`#include <air>
varying vec3 p;uniform sampler2D mirror,seaFloor;uniform mat4 mirrorMatrix;uniform float mirrored,mirrorFade,wind;uniform vec3 deep,shallow,shoals[8];
${surfCode}
float cloud(vec2 q){return texture2D(cloudField,q).r;}
// The web that foam leaves on the water, 0 to 1.
float web(vec2 q){
 vec2 w=vec2(cloud(q*.4),cloud(q.yx*.4+.3))-.5;float a=1.-abs(2.*cloud(q+w*.5)-1.),b=1.-abs(2.*cloud(q*2.1-w*.4+.6)-1.);
 return max(pow(a,9.),.8*pow(b,7.));
}
void main(){
 vec3 ray=p-cameraPosition,v=normalize(ray);
 // Each wave is shorter than the last and runs its own way, and the long ones push the short ones
 // toward their crests, which makes them sharp. A wave finer than the longest side of a pixel is
 // no slope any more but roughness, which spreads the reflection of the sun: all ways alike, or
 // the few that run across the view would stay on as rays from the horizon.
 vec2 at=p.xz,g=vec2(0.),swell=vec2(0.);float k=.14,slope=.125*wind,high=0.,sum=0.,rough=.0009,far=0.,pixel=max(length(dFdx(p.xz)),length(dFdy(p.xz)));
 for(int i=0;i<12;i++){
  if(i>6&&shadeInfo.x<.5)break;
  float turn=.75+1.25*sin(float(i)*2.4),ph=dot(at,vec2(cos(turn),sin(turn)))*k+airState.z*sqrt(9.8*k)*.86,crest=exp(sin(ph)-1.),step=crest*cos(ph);
  vec2 way=vec2(cos(turn),sin(turn));float seen=1.-smoothstep(.5,1.7,pixel*k);
  g+=way*step*slope*seen;at-=way*step*.36/k;rough+=.11*slope*slope*(1.-seen);
  if(i<4){high+=crest;sum+=1.;swell=g;far=max(far,1.-seen);}
  k*=1.42;slope*=.93;
 }
 high/=sum;
 // Two drifting scales of chop break up the waves. Mipmaps settle them where they are too small to see.
 vec2 chop=vec2(cloud(p.xz/23.+airState.z*vec2(.014,.028)),cloud(p.zx/14.-airState.z*vec2(.022,.012)))-.5;
 g+=chop*.1*wind;
 vec3 n=normalize(vec3(-g.x,1.,-g.y)),r=reflect(v,n);float spread=sqrt(rough);r.y=abs(r.y)+.55*spread;r=normalize(r);
 // Metres of water, up to 24; the bottom shows through the first few, sand with dark meadows of weed.
 float depth=24.*(1.-texture2D(seaFloor,(p.xz/16.+.5)/256.).r);
 for(int i=0;i<8;i++)if(shoals[i].z>0.)depth=min(depth,max(0.,distance(p.xz,shoals[i].xy)-shoals[i].z+14.*(cloud(p.xz/60.)-.5))*.3+.25);
 float clear=exp(-depth*.2),weed=smoothstep(.47,.6,cloud(p.xz/150.+.37)+.3*(cloud(p.xz/37.)-.5));
 float shade=sunShade(ray,vec3(0.,1.,0.)),lit=max(sunWay.y,0.);
 vec3 light=(skyLight+sunTint*lit*shade)*.31831;
 // Intersecting ripples concentrate sunlight on the shallow bottom.
 float focus=1.-smoothstep(.015,.095,abs(chop.x+.6*chop.y));
 vec3 body=mix(deep,shallow,clear*(1.-.62*weed*smoothstep(1.5,4.,depth)))*(light+sunTint*lit*shade*.19*clear*focus);
 // Crests, and waves that stand against the light, let some of it through.
 body+=mix(deep,shallow,.6)*light*(.9*max(0.,dot(v.xz,g))+.42*smoothstep(.42,.8,high)*(1.-far)*wind);
 vec3 col=airColor(r);
 if(mirrored==1.){vec4 q=mirrorMatrix*vec4(p,1.);vec4 m=texture2D(mirror,q.xy/q.w+(swell+.5*(g-swell))*vec2(.07,.2));m.a=min(m.a,1.);col=mix(col,col*(1.-m.a)+m.rgb,mirrorFade);}
 float face=clamp(dot(-v,n),0.,1.);col=mix(body,col,.02+.98*pow(1.-face,5.*exp(-2.69*spread))/(1.+22.7*pow(spread,1.5)));
 // The sun or moon breaks up into glitter: how much of the sea is tilted just so that it shows it here.
 vec3 mid=normalize(sunWay-v);vec2 off=mid.xz/max(mid.y,.05)+g;
 col+=sunTint*shade*min(24.,exp(-dot(off,off)/(2.*rough))/(6.2832*rough)*(.02+.98*pow(1.-max(dot(mid,-v),0.),5.))/(4.*max(-v.y,.08)*pow(max(mid.y,.3),4.)));
 // White horses where the wind is strong, and foam that rolls in where the water ends.
 float gust=cloud(p.xz/460.-airState.z*.0016),rag=web(vec2(dot(p.xz,vec2(.73,.68))/26.,dot(p.xz,vec2(-.68,.73))/7.)+swell),horse=mix(smoothstep(.02,.3,high+.22*rag-mix(1.2,.72,gust*wind))*(.35+.65*rag),.05*gust*wind,far)*step(.6,wind);
 float phase=surfPhase(p.xz)+depth*2.6+chop.y*2.4,roll=fract(phase/6.2832),near=(1.-smoothstep(1.,5.,depth))*(.45+.55*smoothstep(.2,1.1,depth));
 float wash=near*mix(smoothstep(0.,.05,roll)*pow(1.-roll,2.2),.3,smoothstep(1.5,5.,fwidth(phase)))+.4*(1.-smoothstep(.02,.22,depth));
 float foam=max(horse,wash);foam=clamp(foam*1.25-.25+foam*web(p.xz/9.+swell*2.)*1.1,0.,1.);
 col=mix(col,vec3(.92)*light,.9*foam);
 gl_FragColor=vec4(haze(col,ray),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
// The sea of clouds: rings round the camera, ever wider, that rise with the heads. What is too small for
// a ring stays out of it, or it would flicker as you drive.
const cloudSea=()=>{
 const pos=[],index=[],N=160;
 for(let r=5,k=0;r<2080;r*=1.058,k++)for(let i=0;i<N;i++){
  const a=(i+.5*(k&1))*2*PI/N;pos.push(r*cos(a),r*sin(a),0);
  if(k){const [p,q,u,v]=[(k-1)*N+i,(k-1)*N+(i+1)%N,k*N+i,k*N+(i+1)%N];index.push(...k&1?[p,q,u,q,v,u]:[p,v,u,p,q,v])}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);
 const m=seaMaterial();m.vertexShader=`#include <air>
varying vec3 p;varying float size;
void main(){size=.058*length(position.xy);p=vec3(position.x+8.*floor(cameraPosition.x/8.),0.,position.y+8.*floor(cameraPosition.z/8.));p.y=cloudTop(p.xz,log2(max(1.,size/.83)));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
 m.fragmentShader=`#include <air>
varying vec3 p;varying float size;
void main(){
 vec3 ray=p-cameraPosition,v=normalize(ray);
 vec4 a=texture2D(billows,adrift(p.xz,640.)),b=texture2D(billows,adrift(p.zx,1830.)+.37),e=texture2D(billows,adrift(p.xz,171.)+.61);
 float tall=${(world.clouds/80).toFixed(3)};
 vec2 lean=(a.rg-.5)*2.6+(b.gr-.5)*1.7+(e.rg-.5)*.7;
 vec3 n=normalize(vec3(lean.x,1.,lean.y));
 float open=clamp(.62*a.b+.3*b.b+.18*e.b+.35*(a.a-.4),0.,1.);
 float shade=1.;
 if(shadeInfo.x>.5||airDark.z>.5){float here=p.y;vec2 way=normalize(sunWay.xz)*1.;float rise=sunWay.y/max(length(sunWay.xz),.05);
  for(int i=1;i<4;i++){float l=float(i*i)*13.;shade=min(shade,1.-smoothstep(-2.,14.,cloudTop(p.xz+way*l,1.)-here-l*rise));}}
 vec3 col=cloudLight(v,n,open,.25+.75*shade);
 gl_FragColor=vec4(mix(col,airColor(normalize(vec3(v.x,max(v.y,.012),v.z))),max(hazeAmount(ray),smoothstep(1500.,2040.,length(ray)))),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
 return new T.Mesh(g,m)
};
const plainSea=()=>{const o=new T.Mesh(new T.PlaneGeometry(9000,20000),seaMaterial());o.rotation.x=-PI/2;return o};
// The garage and the prize-giving stand by the open sea, also where clouds lie below the road.
const water=world.clouds?cloudSea():plainSea(),openSea=world.clouds?plainSea():water;
if(world.clouds){water.frustumCulled=false;openSea.material.uniforms=water.material.uniforms}
for(const o of new Set([water,openSea])){
 o.position.set(0,-8,-6300);o.renderOrder=1;
 o.onBeforeRender=(_,__,{position:{x,z}})=>{const far=([a,b])=>(a-x)**2+(b-z)**2;shoals.sort((a,b)=>far(a)-far(b)).slice(0,8).forEach((q,i)=>water.material.uniforms.shoals.value.set(q,i*3))}
}
scene.add(water);
