'use strict';
// What things are made of. Everything the builder in scenery.js makes is one of
// three materials, so a stretch of road stays a handful of draws:
//  solid     lit, in the vertex colours, with the texture of its surface
//  lit       light sources: unlit, and brighter as the lamps go on
//  pavement  the asphalt, wet where it rains
// Pass `solid` and the shape picks its own surface (stone is rock, a wide strip
// is grass ...), or name one: box(s,l,y,w,h,d,colour,surface.wood).
const surface={};
['plain','rock','grass','leaf','wood','stain','roof','snow','sand','asphalt','veins','bark','needle','moss','sandstone','brick','ashlar','litter','heath','plaster','steel','sward','concrete','gravel','sprig','bough','ledge','clump'].forEach((name,kind)=>surface[name]={kind});
// The textures of surfaces.js, a layer for each surface; they all repeat seamlessly. `surfaces`
// holds the slope of the bumps in red and green, light and dark in blue (half is the plain
// colour) and roughness in alpha, `hues` how the colour differs beside that. The page's
// load event waits for the pictures; unpacking them is the first thing it does.
{
 const layers=Object.keys(surface),array=(n,fill)=>{
  const data=new Uint8Array(n*n*4*layers.length);for(let i=0;i<data.length;i+=4)data.set(fill,i);
  const t=new T.DataArrayTexture(data,n,n,layers.length);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;
  t.anisotropy=min(8,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t
 };
 const N=512,H=128,skins=air.surfaces.value=array(N,[128,128,128,200]),hues=air.hues.value=array(H,[128,128,128,255]);
 // One field for the clouds on the dome and in its reflection. Mipmaps soften the fine edges
 // as the layers recede toward the horizon.
 {
  const M=256,hash=(x,y,k)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(k,69069)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296};
  const noise=(x,y,a,k)=>{x*=a;y*=a;const i=floor(x),j=floor(y),u=x-i,v=y-j,f=u*u*(3-2*u),g=v*v*(3-2*v),i1=(i+1)%a,j1=(j+1)%a;return mix(mix(hash(i,j,k),hash(i1,j,k),f),mix(hash(i,j1,k),hash(i1,j1,k),f),g)};
  const field=new Uint8Array(M*M);
  for(let y=0;y<M;y++)for(let x=0;x<M;x++){let sum=0,amp=.5;for(let o=0;o<5;o++){sum+=amp*noise(x/M,y/M,8<<o,123+o);amp*=.5}field[y*M+x]=255*sum/(1-.5**5)}
  const clouds=cloudField.value=new T.DataTexture(field,M,M,T.RedFormat);
  clouds.wrapS=clouds.wrapT=T.RepeatWrapping;clouds.generateMipmaps=true;
  clouds.minFilter=T.LinearMipmapLinearFilter;clouds.magFilter=T.LinearFilter;clouds.needsUpdate=true
 }
 const pictures=layers.map(name=>surfacePictures[name].map(src=>Object.assign(new Image(),{src})));
 addEventListener('load',()=>{
  const c=Object.assign(document.createElement('canvas'),{width:2*N,height:2*N}).getContext('2d',{willReadFrequently:true}),pixels=(image,n)=>{c.drawImage(image,0,0);return c.getImageData(0,0,n,n).data};
  pictures.forEach(([grey,colour],k)=>{
   hues.image.data.set(pixels(colour,H),k*H*H*4);
   // Four squares side by side become the four channels.
   const from=pixels(grey,2*N),to=skins.image.data,at=k*N*N*4;
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=4*(y*N+x),q=4*(2*y*N+x);to[at+i]=from[q];to[at+i+1]=from[q+4*N];to[at+i+2]=from[q+8*N*N];to[at+i+3]=from[q+8*N*N+4*N]}
  });
  skins.needsUpdate=hues.needsUpdate=true
 })
}
// Foliage is made of cards with a painted spray on them, four to a layer: oval leaves, lobed
// ones, blossom and small round leaves, then spruce, pine, cypress and spruce under snow. Every
// triangle of such a surface becomes one (fuller()), and foliage() makes whole crowns of them.
[['tuft','sprig'],['maple','sprig'],['petals','sprig'],['aspen','sprig'],['spruce','bough'],['pine','bough'],['cypress','bough'],['frost','bough']].forEach(([name,of],i)=>surface[name]={kind:surface[of].kind,cell:i%4});
// Drawn leaves, for trees of a few flat clumps: every triangle is made larger and gets ragged edges.
surface.crown={kind:surface.clump.kind+.25,full:true};
// Paint and carved stone on shapes that are round (soften() in scenery.js).
// Shutters with louvres.
surface.slats={kind:surface.wood.kind+.05};
surface.smooth={kind:surface.plain.kind+.05};surface.carved={kind:surface.plaster.kind+.05};
// Round cloth that light falls through, from the sun behind it and by night from a flame inside.
surface.sheer={kind:surface.plain.kind+.08};
// Steam and spray: ragged at the edges, but no leaves.
surface.puff={kind:surface.snow.kind+.28};
// Half a palm frond: `rib` for the triangle along its rib and `edge` for the one along its
// edge. The shader cuts the leaflets, so a frond takes no more triangles than ten leaves.
surface.rib={kind:surface.leaf.kind+.15};surface.edge={kind:surface.leaf.kind+.2};
// The side of a guard rail, in two triangles: the shader rolls the steel into its waves.
surface.beam={kind:surface.steel.kind+.15};surface.beamEnd={kind:surface.steel.kind+.2};
// The three corners of a card are all in its middle: the shader turns it to the eye. Its uv says
// which spray it is and how wide (up to 12 m, behind the point), and from CARD on which way the
// crown faces there: that is what lights it, not its own tilt.
const CARD=4096,cardA=V(),cardB=V(),cardN=V();
const sprayOf=(made,wide)=>made.kind+(made.cell+clamp(wide/12,.01,.98))/4;
// That way, on an octahedron, in two times eleven bits.
function cardWay({x:a,y:b,z:c}){
 const l=abs(a)+abs(b)+abs(c)||1,flat=(v,o)=>(b<0?(1-abs(o/l))*(v<0?-1:1):v/l)*.5+.5;
 return CARD+Math.round(flat(a,c)*2047)*2048+Math.round(flat(c,a)*2047)
}
// The last triangle of p grows by a third.
function enlarge(p,i=p.length-9){for(let c=0;c<3;c++){const m=(p[i+c]+p[i+3+c]+p[i+6+c])/3;for(const k of [0,3,6])p[i+c+k]=m+1.3*(p[i+c+k]-m)}}
// The last triangle of p becomes a card.
function fuller(p,uv,made,i=p.length-9,j=uv.length-6){
 cardA.set(p[i+3]-p[i],p[i+4]-p[i+1],p[i+5]-p[i+2]);cardB.set(p[i+6]-p[i],p[i+7]-p[i+1],p[i+8]-p[i+2]);
 const kind=sprayOf(made,(cardA.length()+cardB.length()+cardA.distanceTo(cardB))*.42),way=cardWay(cardN.crossVectors(cardA,cardB).normalize());
 for(let c=0;c<3;c++){const m=(p[i+c]+p[i+3+c]+p[i+6+c])/3;p[i+c]=p[i+3+c]=p[i+6+c]=m}
 for(let k=0;k<6;k+=2){uv[j+k]=kind;uv[j+k+1]=way}
}
// Metres of one repeat, and how strongly the texture shows in the colour.
const surfaceSizes=[2.5,4,2.6,2.6,2.2,4.5,3.2,5,3.5,1.5,7,3,2.4,5.5,5,1.6,2.8,2.4,9,4,1.6,1,3.4,2.4,1,1,9,2.6],surfaceTones=surfaceSizes.map((_,k)=>({0:.6,5:.8,7:.8,8:.8,20:.7})[k]??1);
// The way cardWay() put in a number, and where a corner of a card stands from its middle at p:
// it turns to the eye, but each its own way a little. Leaves point anywhere, boughs away from
// their trunk, a little down, and those of a cypress up.
const WIND=clamp(.55+.45*world.wind,.4,1.3).toFixed(2);
// The wind: gusts that roll over the land, from nothing to 1 at p. What grows leans before them
// and swings back, every tree in its own time: tree() is how far it stands aside at a share
// `up` of its `tall` metres, in metres of the world.
const windCode=`uniform vec4 airState,airWake;
const vec2 windWay=vec2(.88,.475);
float gustAt(vec2 p){
 float t=airState.z;return smoothstep(-1.1,1.7,sin(dot(p,vec2(.071,.037))-1.5*t)+.7*sin(dot(p,vec2(.029,-.053))-.8*t+2.)+.4*sin(dot(p,vec2(.19,.11))-3.1*t));
}
vec2 tree(vec2 root,float tall,float up){
 float t=airState.z,g=gustAt(root),own=dot(root,vec2(.37,.23)),beat=7./sqrt(tall+3.);
 return ${WIND}*.034*tall*up*up*(windWay*(.15+.95*g+(.12+.3*g)*sin(beat*t+own))+vec2(-windWay.y,windWay.x)*(.1+.3*g)*sin(beat*.83*t+own*1.7));
}
// A push aside in the world, in the coordinates of a model that stands turned and scaled.
vec2 turnedBy(vec2 push,mat4 own){return (vec3(push.x,0.,push.y)*mat3(own)).xz/dot(own[0].xyz,own[0].xyz);}`;
const wayCode=`${windCode}
vec3 crownWay(float packed){
 vec2 q=vec2(floor((packed-4096.)/2048.),mod(packed,2048.))/2047.*2.-1.;vec3 n=vec3(q.x,1.-abs(q.x)-abs(q.y),q.y);
 float t=max(-n.y,0.);n.x+=n.x<0.?t:-t;n.z+=n.z<0.?t:-t;return normalize(n);
}
vec3 corner(vec3 p,vec2 kind,mat4 own){
 vec3 way=crownWay(kind.y),luck=fract(sin(vec3(dot(p,vec3(12.71,31.17,7.47)),dot(p,vec3(26.95,18.33,24.61)),dot(p,vec3(11.35,27.19,12.46)))+way*9.)*437.585)*2.-1.;
 float f=fract(kind.x)*4.,wide=fract(f)*12.;int spray=int(f);
 vec3 eye=normalize((projectionMatrix[2][3]==0.?vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]):cameraPosition-(own*vec4(p,1.)).xyz)*mat3(own));
 vec3 up=int(kind.x)==24?luck:spray==1?way+.7*luck:spray==2?vec3(way.x*.3,1.,way.z*.3)+.25*luck:vec3(way.x,1.6*way.y-1.3,way.z)+.3*luck;
 up+=.13*luck.yzx-eye*dot(up,eye);eye=normalize(eye+.55*luck.zxy);
 vec3 side=normalize(cross(up,eye));int k=gl_VertexID%3;up=cross(eye,side);
 // Every spray nods in the wind, most in a gust.
 vec3 w=(own*vec4(p,1.)).xyz;float g=${WIND}*gustAt(w.xz),beat=airState.z*(3.4+1.7*luck.x)+luck.y*6.3,nod=(.05+.17*g)*sin(beat);
 vec3 blown=vec3(windWay.x,.12*sin(beat*.7),windWay.y)*mat3(own)*(.03+.13*g)*(.7+.5*sin(beat*.61+1.));
 up=normalize(up+side*nod);side=cross(up,eye);
 // From the side a bough is thin.
 if(int(kind.x)==25&&spray%3==0)side*=.66;
 return blown+(up*(k==0?2.:-1.)+side*(k==0?0.:k==1?-1.732:1.732))*wide*.5;
}`;
const cardCode=`
if(uv.y>4000.)transformed+=corner(position,uv,
#ifdef USE_INSTANCING
 instanceMatrix
#else
 mat4(1.)
#endif
);`;
const surfaceCode=`
uniform highp sampler2DArray surfaces;uniform sampler2DArray hues;
const float surfaceSize[${surfaceSizes.length}]=float[${surfaceSizes.length}](${surfaceSizes.map(v=>v.toFixed(1)).join()});
const float surfaceTone[${surfaceSizes.length}]=float[${surfaceSizes.length}](${surfaceTones.map(v=>v.toFixed(1)).join()});
vec3 hueAt(int kind,vec2 uv){return mix(vec3(1.),2.*texture(hues,vec3(uv,float(kind))).rgb,surfaceTone[kind]);}
// Grassland from the air: heath with bare patches at two sizes, over the blades up close. Bends
// the normal n; the last factor is grassland in patches, from lush to dry, with low scrub.
vec3 meadow(vec2 p){
 float m=9.*(texture(surfaces,vec3(p/113.,5.)).b-.5)+7.*(texture(surfaces,vec3(p.yx/31.+.4,5.)).b-.5);
 float scrub=smoothstep(.5,.6,texture(surfaces,vec3(p/21.,5.)).b);
 return mix(vec3(.74,.9,.7),vec3(1.36,1.2,.84),smoothstep(-.35,.45,m))*(1.-scrub*vec3(.42,.3,.4));
}
vec3 heath(vec2 p,inout vec3 n){
 vec4 a=texture(surfaces,vec3(p/17.,18.)),b=texture(surfaces,vec3(p.yx/83.+.3,18.));
 n=normalize(n+vec3(a.r+b.r-1.,0.,a.g+b.g-1.)*.9);
 return 2.*a.b*mix(1.,2.*b.b,.6)*mix(vec3(1.),hueAt(18,p/17.)*hueAt(18,p.yx/83.+.3),.8)*meadow(p);
}
// Snow as the wind leaves it at p, far metres away: blue hollows between the drifts and
// ripples on the normal n.
vec3 drifts(vec2 p,float far,inout vec3 n){
 vec2 ripple=(texture(surfaces,vec3(p/vec2(9.,6.),8.)).rg*2.-1.)/(1.+.03*far);n=normalize(n+vec3(ripple.x,0.,ripple.y)*.6);
 return mix(vec3(.7,.8,1.),vec3(1.06,1.04,1.),smoothstep(-.6,.6,10.*(texture(surfaces,vec3(p/vec2(53.,29.),5.)).b-.5)));
}
// The spray on a card of leaves: the place q on its disc, and in the texture. Beyond the disc
// nothing grows.
vec4 leafAt(vec2 kind,vec3 corner,out vec2 q,out vec2 uv){
 float spray=floor(fract(kind.x)*4.);q=vec2(1.732*(corner.z-corner.y),2.*corner.x-corner.y-corner.z);
 uv=.25+.5*vec2(mod(spray,2.),floor(spray*.5))+clamp(q,-.99,.99)*vec2(.25,-.25);
 vec4 leaf=texture(surfaces,vec3(uv,floor(kind.x)));if(max(abs(q.x),abs(q.y))>.99)leaf.a=2.;return leaf;
}
// Below nothing it has gone; between that and one the samples of a pixel share the edge. Leaves
// finer than a pixel are as thick as there are leaves, times body.
float grown(float empty,vec2 uv,float body){
 float fine=max(fwidth(uv.x),fwidth(uv.y))*512.;
 return mix((.5-empty)/max(fwidth(empty),.04)+.5,body*(1.-empty),smoothstep(1.5,5.,fine));
}
// Beds of rock on top of each other, one a unit of y (w a pixel): how far this one stands out,
// how much that changes upward, and its luck. Finer than a pixel they blend.
vec3 beds(float y,float w){
 float i=floor(y),f=y-i,a=fract(sin(i*12.9898)*437.585),b=fract(sin((i+1.)*12.9898)*437.585),e=max(w,.14),t=smoothstep(1.-e,1.,f),far=smoothstep(.35,1.2,w);
 return vec3(mix(mix(a,b,t),.5,far),(b-a)*step(1.-e,f)*.14/e*(1.-far)*4.*t*(1.-t),mix(fract(a*7.31),.4,far));
}
float grain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
// The normal of the flat face at p. One seen exactly from its edge has no slope
// to measure: it counts as level instead of as not a number, which bloom would
// spread into black squares.
vec3 flatNormal(vec3 p){return normalize(cross(dFdx(p),dFdy(p))+vec3(0.,1e-12,0.));}
// The texture of a flat facet at a world place, seen along its main axis.
vec4 surfaceAt(int kind,vec3 p,vec3 n,out vec2 uv){
 vec3 a=abs(n);uv=(a.y>max(a.x,a.z)?p.xz:a.x>a.z?p.zy:p.xy)/surfaceSize[kind];
 vec4 t=texture(surfaces,vec3(uv,float(kind)));
 // The same texture at another scale hides the repeats from afar.
 t.b=mix(1.,2.*t.b*mix(1.,2.*texture(surfaces,vec3(uv.yx*.137+.31,float(kind))).b,.35),surfaceTone[kind]);
 return t;
}
// The facet's normal with the bumps of t on it, strength k.
vec3 bumped(vec3 n,vec4 t,float k){
 vec3 a=abs(n);vec2 b=(t.rg*2.-1.)*k;
 return normalize(n+(a.y>max(a.x,a.z)?vec3(b.x,0.,b.y):a.x>a.z?vec3(0.,b.y,b.x):vec3(b,0.)));
}`;
T.ShaderChunk.surface=surfaceCode;
const grainCode='float grain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
// Sections end where the road is built to; they dissolve there instead of
// popping up.
const dissolve='{float far=length(airRay0);if(far>.84*airState.y&&grain(gl_FragCoord.xy)<(far/airState.y-.84)*6.25)discard;}';
// solid and its kin: `uv` carries the surface and whether it is in a tunnel.
function surfaceMaterial(o){
 const m=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,alphaToCoverage:true,...o});
 m.onBeforeCompile=surfaceShader;m.customProgramCacheKey=()=>'surface';return m
}
function surfaceShader(shader){
 shader.vertexShader=`attribute vec3 soft;varying vec3 vSoft;flat varying vec2 vKind;flat varying vec3 vWay;varying vec3 vCorner;
${wayCode}
`+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>'+cardCode).replace('#include <uv_vertex>',`#include <uv_vertex>
vKind=uv;vSoft=soft;vWay=uv.y>4000.?crownWay(uv.y):vec3(0.);int own=gl_VertexID%3;vCorner=vec3(own==0,own==1,own==2);
#ifdef USE_INSTANCING
 vSoft=mat3(instanceMatrix)*soft;vWay=mat3(instanceMatrix)*vWay;
#endif`);
 shader.fragmentShader=shader.fragmentShader
 .replace('#include <common>','#define SURFACE\nflat varying vec2 vKind;flat varying vec3 vWay;varying vec3 vCorner,vSoft;\n#include <common>')
 .replace('#include <lights_pars_begin>','#include <lights_pars_begin>\n#include <surface>')
 .replace('#include <color_fragment>',`#include <color_fragment>
vec3 airRay0=(vec4(-vViewPosition,0.)*viewMatrix).xyz,place=airRay0+cameraPosition,facet=flatNormal(airRay0);
${dissolve}
bool card=vKind.y>4000.;float cover=1.;
int kind=card?int(vKind.x):int(vKind.x+.5);bool sward=kind==21,drawn=kind==26,leafy=kind==3||kind==27;vec2 spot;
if(drawn&&abs(facet.y)>.8)kind=10; // blocks only show on the sides of stone
// Stone and ground are round where their faces meet (soften() in scenery.js).
vec3 flatFacet=facet;if(!sward&&dot(vSoft,vSoft)>1e-4)facet=normalize(vSoft)*sign(dot(vSoft,facet)+1e-6);
vec4 skin=surfaceAt(kind,place,flatFacet,spot);
// Bare stone has shapes of its own at every size: the scan up close, and the same stone
// three times and ten times as large for the ledges and hollows of a cliff.
bool stony=kind==1||kind==13||kind==14;
if(!card)diffuseColor.rgb*=hueAt(kind,spot);
if(stony){
 vec4 wide=texture(surfaces,vec3(spot*.31+.2,13.)),vast=texture(surfaces,vec3(spot.yx*.087+.6,float(kind)));
 skin.b*=mix(1.,2.*wide.b,.55)*mix(1.,2.*vast.b,.35);skin.rg+=(wide.rg-.5)*.8+(vast.gr-.5)*.5;
}
if(kind==14){
 // Sandstone lies in beds that sag a little, each of its own colour. The hard ones stand out,
 // the soft ones have washed back into the shade, and joints split them from top to bottom.
 float sag=60.*(texture(surfaces,vec3(place.xz/310.,5.)).b-.5)+9.*(texture(surfaces,vec3(place.xz/41.,5.)).b-.5),y=place.y+sag,px=fwidth(y),steep=1.-smoothstep(.45,.85,abs(facet.y));
 vec3 wide=beds(y/5.3,px/5.3),mid=beds(y/1.45+7.,px/1.45),thin=beds(y/.37+3.,px/.37);
 vec4 joint=texture(surfaces,vec3(spot.x*.42,place.y/52.,10.));
 skin.b*=mix(1.,mix(.74,1.12,wide.x)*mix(.66,1.14,mid.x)*mix(.84,1.08,thin.x)*mix(1.,min(1.,2.*joint.b),.75),steep);
 diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.94,.84,.8),vec3(1.08,1.14,1.16),wide.z)*mix(vec3(1.),vec3(1.2,1.36,1.46),step(.8,mid.z)),steep);
 skin.rg+=steep*(joint.rg-.5)*.9;facet=normalize(facet-vec3(0.,steep*(.9*wide.y+.8*mid.y+.35*thin.y),0.));
}
if(card){
 vec2 q;vec4 leaf=leafAt(vKind,vCorner,q,spot);cover=grown(leaf.a,spot,1.3);if(cover<=0.)discard;
 // Lit as part of the crown, each leaf a little its own way.
 vec3 px=dFdx(airRay0),py=dFdy(airRay0);vec2 qx=dFdx(q),qy=dFdy(q);float turn=sign(qx.x*qy.y-qx.y*qy.x);
 vec3 side=normalize((px*qy.y-py*qx.y)*turn+1e-9),upward=normalize((py*qx.x-px*qy.x)*turn+1e-9);
 facet=normalize(normalize(vWay)+vec3(0.,.25,0.)+.75*(side*(2.*leaf.r-1.)-upward*(2.*leaf.g-1.)));
 skin=vec4(.5,.5,2.*leaf.b,.62);diffuseColor.rgb*=2.*texture(hues,vec3(spot,floor(vKind.x))).rgb;
 // Snow lies on the last of them; the green under it says how deep in the tree it is.
 if(kind==25&&fract(vKind.x)>=.75){float lies=smoothstep(.6,.68,leaf.b);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.91,1.)*clamp(diffuseColor.g/.13,0.,1.15),lies);skin.b=mix(skin.b,1.,lies);}
}
else if(sward){
 // A card of grass, ferns or flowers (scenery.js): lit like the ground it stands on.
 vec4 blade=texture(surfaces,vec3(vSoft.xy,21.));float luck=fract(vKind.x)*40.;cover=grown(blade.a,vSoft.xy,1.6);if(cover<=0.)discard;
 facet=vec3(0.,1.,0.);skin=vec4(.5,.5,2.*blade.b,.8);
 vec3 flower=luck<1.2?vec3(.95,.72,.06):luck<2.4?vec3(.92,.9,.84):luck<3.4?vec3(.5,.2,.72):vec3(.86,.1,.08);
 diffuseColor.rgb=mix(diffuseColor.rgb*meadow(place.xz),flower,smoothstep(.6,.9,blade.r));
}
else if(kind==20&&fract(vKind.x)>.1&&fract(vKind.x)<.22){
 // A guard rail, two waves high: how far along its two metres, and how far up. Where one
 // plate laps over the next they are bolted together.
 vec2 b=fract(vKind.x)<.17?vec2(vCorner.z,vCorner.y+vCorner.z):vec2(vCorner.x+vCorner.y,vCorner.x);
 float wave=12.566*b.y,near=1.-smoothstep(12.,40.,length(airRay0));vec2 aside=normalize(facet.xz+1e-6);
 facet=normalize(vec3(aside.x,-1.1*sin(wave)+.25*facet.y,aside.y));skin.b*=.66+.36*(.5-.5*cos(wave));
 if(vKind.y>0.){
  vec2 q=vec2(min(abs(b.x-.03),abs(b.x-.11))*2.,(abs(b.y-.5)-.25)*.44);float bolt=1.-smoothstep(.014,.02,length(q));
  skin.b*=1.-.4*near*(1.-smoothstep(.0,.012,abs(b.x-.15)))+.5*near*bolt*(q.y>0.?1.:-.6);
 }
}
else if(fract(vKind.x)>.1&&fract(vKind.x)<.22){
 // How far along this piece of the rib, and how far out from it.
 vec2 leaf=fract(vKind.x)<.17?vec2(vCorner.y+vCorner.z,vCorner.z):vec2(vCorner.y,vCorner.y+vCorner.z);
 float row=leaf.x*4.-leaf.y*.9,blur=clamp(2.*fwidth(row)-.3,0.,1.),side=fract(row)-.5;
 if(mix(abs(side)*2.,.8*leaf.y+.1,blur)>1.-.8*leaf.y*leaf.y-.12*step(.06,leaf.y))discard;
 skin.b*=mix(1.12+.5*side,1.,blur)*(1.+.35*(1.-smoothstep(.02,.08,leaf.y)));
}
else if(fract(vKind.x)>.1){
 // Foliage ends in leaves, and bulges: its normals lean out from the middle of each triangle.
 float inner=3.*min(vCorner.x,min(vCorner.y,vCorner.z));
 vec2 a=dFdx(vCorner.xy),b=dFdy(vCorner.xy),c=1./3.-vCorner.xy;float turn=a.x*b.y-a.y*b.x;
 vec3 away=(dFdx(airRay0)*(c.x*b.y-c.y*b.x)+dFdy(airRay0)*(a.x*c.y-a.y*c.x))*-sign(turn);
 float full=leafy?1.:.4;
 if(inner<.12+1.1*full*(1.-2.*texture(surfaces,vec3(spot*.42+.17,leafy?float(kind):3.)).b))discard;
 facet=normalize(facet+.75*full*(1.-inner)*away/max(length(away),1e-9));
}
if(kind==4&&fract(vKind.x)>.03&&fract(vKind.x)<.1){
 float row=place.y*14.,fine=1.-smoothstep(.3,.9,fwidth(row));skin.b*=mix(.8,.45+.7*smoothstep(0.,.4,fract(row)),fine);facet=normalize(facet+vec3(0.,.7*fine,0.));
}
diffuseColor.rgb*=skin.b;
if(vKind.x>.07&&vKind.x<.09)totalEmissiveRadiance+=diffuseColor.rgb*(sunTint*(.05+.16*pow(max(dot(normalize(airRay0),sunWay),0.),3.))+vec3(1.,.5,.2)*1.3*airDark.z*smoothstep(.7,-.7,facet.y));
if(stony||kind==26){
 // Rain has washed a steep face for ages: long pale and dark runs down it, broken by wide beds.
 float steep=1.-smoothstep(.35,.8,abs(facet.y)),run=texture(surfaces,vec3(spot.x*.7+.13,place.y/90.,5.)).b+texture(surfaces,vec3(spot.x*2.3,place.y/46.,3.)).b*.5,
  band=texture(surfaces,vec3(spot.x*.021,place.y/38.,5.)).b;
 diffuseColor.rgb*=mix(1.,drawn?clamp(.45+.62*run,.6,1.35)*(.55+.95*band):clamp(.62+.44*run,.7,1.25)*(.68+.62*band),steep);
}
if(kind==2){diffuseColor.rgb*=heath(place.xz,facet);facet=normalize(facet+vec3(0.,.45*sign(facet.y),0.));}openSky=card?1.:1.-.93*vKind.y;
if(kind==7&&!card&&facet.y>.6&&fract(vKind.x)<.1){
 float far=length(airRay0);vec2 flake=floor(place.xz*16.);diffuseColor.rgb*=drifts(place.xz,far,facet);
 diffuseColor.rgb*=1.+7.*step(.988,fract(sin(dot(flake,vec2(23.53,54.38)))*43758.54))*(1.-smoothstep(8.,34.,far));
}
// What stands in the sea is wet and dark at the waterline.
float soaked=1.-smoothstep(-7.6,-6.6,place.y+.4*skin.b);diffuseColor.rgb*=1.-.5*soaked;`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(skin.a,.25,soaked);')
 .replace('#include <metalnessmap_fragment>','float metalnessFactor=kind==20?.4:metalness;')
 .replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a=min(cover,1.);')
 .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(bumped(facet,skin,1./(1.+.012*length(airRay0))),0.)).xyz);')
 .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
// Leaves let light through: trees glow where they stand before the sun.
if(card||sward||leafy)reflectedLight.directDiffuse+=material.diffuseColor*vec3(1.15,1.,.55)*sunTint*openSky*sunShade(airRay,facet)*.31831
 *(.35*max(-dot(airNormal,sunWay),0.)+(sward?.45:.9)*pow(max(dot(normalize(airRay),sunWay),0.),6.));
// They are dull: without this whole sprays turned white against a low sun.
if(card||sward||leafy)reflectedLight.directSpecular*=.2;`)
}
const solid=surfaceMaterial();
// How much brighter lights are than their colour: by day a lamp is just a
// bright thing, at night and in tunnels it shines. Dark colours stay dark.
const glowShader=shader=>{
 shader.vertexShader='flat varying vec2 vKind;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvKind=uv;');
 shader.fragmentShader='flat varying vec2 vKind;\n'+shader.fragmentShader.replace('#include <fog_pars_fragment>','#include <fog_pars_fragment>\n'+grainCode).replace('#include <color_fragment>',`#include <color_fragment>
vec3 airRay0=(vec4(vAir,0.)*viewMatrix).xyz;${dissolve}
float shine=max(airDark.z,vKind.y),peak=max(vColor.r,max(vColor.g,vColor.b));
diffuseColor.rgb*=mix(1.,mix(.75,2.6,shine),smoothstep(.12,.7,peak));
if(vKind.x>1.)diffuseColor.rgb*=.57+1.6*pow(.5+.5*cos(vKind.x-airState.z*3.),4.);`)
};
function glowMaterial(o){
 const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,...o});
 m.onBeforeCompile=glowShader;m.customProgramCacheKey=()=>'glow';return m
}
const lit=glowMaterial();
// Lit pictures, such as signs and tower fronts: `power` is how bright they are by
// night, .8 of their colours by day. Those of a section dissolve with it. both: a sign with a
// picture of its own, which reads right from behind too.
function signMaterial(map,power=1.6,section=false,both=false){
 const m=new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:true});
 m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <fog_pars_fragment>','#include <fog_pars_fragment>\n'+grainCode).replace('#include <map_fragment>',`#include <map_fragment>
${section?'vec3 airRay0=(vec4(vAir,0.)*viewMatrix).xyz;'+dissolve:''}
diffuseColor.rgb*=mix(.8,${power.toFixed(2)},airDark.z);`);if(both)shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','diffuseColor*=texture2D(map,gl_FrontFacing?vMapUv:vec2(1.-vMapUv.x,vMapUv.y));')};
 m.customProgramCacheKey=()=>'sign'+power+section+both;return m
}
// Fronts of buildings in one draw: uv is metres along the wall and up it, a window to every
// 2.6 by 3.8 of them with a room behind it, and colour the wall. glazed(k, colour) builds it
// another way: 1 to 8 of FRONTS, or from 10 on what `opening` of the pen draws: one of the 12 shops
// of props-city.js, 22, a hall in the rock, or a window in a thick wall with a frame of white, blue
// or dark wood (23, 24 and 25), or 26, screens of paper before a lit room. Its uv counts 8 along
// the opening and 4 up it. Windows reflect the sky by day and light up at night. A negative uv.x
// marks a light in its own colour, below -2.5 a red one that flashes with the clock. They show
// from afar, like a landmark.
const glazed=(k,col)=>{const c=new T.Color(col);c.r+=2*k;return c};
// The opening in its cell, then bars up and across it, how deep the glass lies and how many windows a room has.
const FRONTS=[
 [.14,.22,.86,.84,1,1,.24,1],  // openings in a wall
 [.17,.24,.83,.8,1,0,.34,1],   // small ones
 [.12,0,.88,1,0,1,.5,2],       // between tall fins
 [.05,.03,.95,.76,1,0,.5,1],   // sliding doors
 [.012,.2,.988,.99,0,0,.07,2], // all glass, with a dark band at every floor
 [0,.3,1,.82,1,0,.16,3],       // ribbons
 [.04,.06,.96,.94,1,2,.3,2],   // a steel grid
 [.08,.2,.92,.84,2,0,.24,2],   // pairs
 [.04,.1,.96,.92,3,3,.2,1]];   // lofts
const facade=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,fog:false,uniforms:{goods:{value:null}},
 vertexShader:`varying vec3 tint,ray;varying vec2 face;
void main(){vec4 p=modelMatrix*vec4(position,1.);
 tint=color;face=uv;ray=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`#define LASTING
#include <air>
#include <surface>
varying vec3 tint,ray;varying vec2 face;uniform sampler2D goods;
const vec4 OPEN[9]=vec4[9](${FRONTS.map(f=>`vec4(${f.slice(0,4).map(x=>x.toFixed(3))})`)}),MADE[9]=vec4[9](${FRONTS.map(f=>`vec4(${f.slice(4).map(x=>x.toFixed(3))})`)});
float hash(vec2 p){return fract(sin(dot(p,vec2(23.53,54.38)))*43758.54);}
// How much of a pixel, w cells wide at p, lies between a and b of its cells: counted
// exactly, so the edges of far windows don't crawl.
vec2 filled(vec2 p,vec2 a,vec2 b){return floor(p)*(b-a)+clamp(fract(p)-a,vec2(0.),b-a);}
vec2 between(vec2 p,vec2 w,vec2 a,vec2 b){return (filled(p+.5*w,a,b)-filled(p-.5*w,a,b))/w;}
// Bars t metres thick on the edges and between n panes of an opening that is so many metres wide.
float bars(float x,float n,float wide,float t,float px){float d=abs(fract(x*n+.5)-.5)/n*wide;return (1.-smoothstep(t-.5*px,t+.5*px,d))*min(1.,2.*t/px);}
// Somebody 1.7 m tall who stands at 0.
float person(vec2 q,float px){
 q.x=abs(q.x);float d=min(length((q-vec2(0.,1.57))*vec2(1.25,1.))-.125,max(q.x-mix(.15,.23,smoothstep(.75,1.35,q.y)),abs(q.y-1.09)-.34));
 return 1.-smoothstep(-.5*px,.5*px,min(d,max(abs(q.x-.085)-.075,q.y-.8)));
}
// Where a look from a spot on the front of a room ends: xyz the place, w how far.
vec4 reach(vec2 at,vec3 way,vec3 size,out vec3 to){to=(step(0.,way)*size-vec3(at,0.))/way;float t=min(to.x,min(to.y,to.z));return vec4(vec3(at,0.)+way*t,t);}
// Rooms get darker toward their corners.
float nook(vec3 p,vec3 size,vec3 to,float t){vec3 e=vec3(min(p.xy,size.xy-p.xy),size.z-p.z)+step(abs(to-t),vec3(1e-5));e=min(vec3(1.),.4+1.3*e);return e.x*e.y*e.z;}
// An office or a home: k tells them apart, by its lamp and by the daylight from the window.
vec3 room(vec2 at,vec3 way,vec3 size,vec3 lamp,vec3 day,vec2 k,float px){
 vec3 to;vec4 p=reach(at,way,size,to);float a=hash(k+1.3),b=hash(k+3.7),office=step(.5,a);
 vec3 l=p.xyz-size*vec3(.5,.96,.45),c=mix(vec3(.5,.42,.33),vec3(.3,.38,.44),step(.6,b)),own=vec3(0.);float shine=.16+2.1/(1.+.9*dot(l,l));
 if(p.w==to.y){
  if(way.y>0.){c=vec3(.55);own=lamp*4.*mix(smoothstep(.2,.16,length(p.xz-size.xz*vec2(.5,.45))),step(abs(fract(p.z/1.7)-.5),.05)*step(abs(p.x/size.x-.5),.36),office);}
  else c*=.35;
 }else{
  // Files and books, or a picture.
  vec2 on=vec2(p.w==to.z?p.x:p.z,p.y),g=on/vec2(.17,.42);
  if(office>.5){if(b<.65&&on.y<2.1)c=mix(vec3(.1),mix(vec3(.55,.5,.42),vec3(.2,.3,.42),hash(floor(g)+k)),step(.12,fract(g.y))*step(fract(g.y),.5+.45*hash(floor(g)-k)));}
  else{vec2 f=abs(on-vec2(size.x*(.3+.4*b),1.7))-vec2(.5,.34);c=mix(c,mix(vec3(.75,.5,.3),vec3(.2,.4,.5),hash(k+9.))*(.6+.6*hash(floor(on*5.))),step(max(f.x,f.y),0.));}
 }
 c*=(lamp*shine+day*exp(-.8*p.z))*nook(p.xyz,size,to,p.w);c+=own;
 // Desks with screens, a sofa under a lamp, and who is at home.
 float z=1.2+1.5*b,s=z/way.z;
 if(s<p.w){
  vec2 q=at+way.xy*s;vec3 e=lamp*.9+day*exp(-.8*z);
  if(office>.5){vec2 m=vec2((fract(q.x/1.45)-.5)*1.45,q.y-1.);if(q.y<.75)c=vec3(.13,.12,.12)*e*(q.y>.7?2.5:1.);if(abs(m.x)<.29&&abs(m.y)<.18)c=mix(vec3(.02),vec3(.35,.6,.9)*(.4+hash(floor(q*vec2(9.,14.)))),step(.35,hash(vec2(floor(q.x/1.45),k.x)))*step(.05,lamp.r));}
  else{vec2 f=abs(q-vec2(size.x*b,.4))-vec2(.95,.4);if(max(f.x,f.y)<0.)c=mix(vec3(.3,.13,.1),vec3(.12,.2,.24),a*2.)*e;f=q-vec2(size.x*b+1.25,1.5);if(abs(f.x)<.015&&f.y<0.)c=vec3(.02);if(abs(f.x)<.19-.25*f.y&&abs(f.y)<.15)c=lamp*2.2+.2*e;}
  c=mix(c,mix(vec3(.05,.05,.07),vec3(.3,.2,.16),hash(k+5.))*e*(.7+.5*step(1.44,q.y)),person(q-vec2(size.x*fract(b*7.),0.),px)*step(.45,fract(a*9.)));
 }
 return c;
}
// A shop: its goods along the walls, lamps in the ceiling, tiles that shine and who is inside.
vec3 stock(float i,vec2 q,float blur){return textureLod(goods,vec2((mod(i,4.)+clamp(q.x,.004,.996))/4.,1.-(floor(i/4.)+1.-clamp(q.y,.004,.996))/6.),blur).rgb;}
vec3 shop(vec2 at,vec3 way,vec2 front,float i,float k,float px){
 vec3 size=vec3(front,4.6),to;vec4 p=reach(at,way,size,to);float blur=max(0.,log2(px*90.)),t=p.w;
 vec3 air=stock(i,vec2(.5),7.),c;
 if(t==to.z)c=stock(i,p.xy/front,blur);
 else if(t==to.x)c=stock(i,vec2(p.z/front.x+.37,p.y/front.y),blur)*.75;
 else if(way.y>0.){vec2 g=(fract(p.xz/vec2(1.5,1.5))-.5)*1.5;c=.45*air+vec3(1.6,1.45,1.2)*(1.-smoothstep(.13,.13+px,length(g)));}
 else{
  float s=(size.z-p.z)/way.z;vec2 tile=floor(p.xz/.6);
  c=air*(.32+.1*mod(tile.x+tile.y,2.))+.4*stock(i,vec2(p.x+way.x*s,-way.y*s)/front,blur+2.5);
 }
 c*=nook(p.xyz,size,to,t);
 for(int j=3;j>0;j--){
  float r=hash(vec2(k,float(j))),z=.7+1.15*float(j)-.5*r,s=z/way.z;if(s>t||r<.22)continue;
  vec2 q=at+way.xy*s-vec2(size.x*fract(r*13.7+.02*sin(airState.z*.7+r*40.)),0.);
  vec3 wear=mix(vec3(.07,.07,.1),mix(vec3(.4,.12,.1),vec3(.1,.24,.38),fract(r*31.)),step(.5,fract(r*17.)));
  c=mix(c,(q.y>1.44?vec3(.3,.19,.14):q.y>.8?wear:wear*.4)*(.35+air)*(q.y>1.6?.35:1.),person(q,px));
 }
 return c;
}
// A hall hewn from the rock, with a fire toward its far end.
vec3 hall(vec2 at,vec3 way,vec2 front,vec3 stone,float k){
 vec3 size=vec3(front,max(front.x,2.)*2.2),to;vec4 p=reach(at,way,size,to);float far=size.z*.7,s=far/way.z,flick=.86+.1*sin(airState.z*9.+k*7.)+.06*sin(airState.z*23.+k);
 vec3 f=p.xyz-vec3(size.x*.5,.6,far),warm=vec3(1.,.44,.14)*flick,c=stone*(p.w==to.x?mix(.35,1.,smoothstep(.16,.24,abs(fract(p.z/1.6)-.5))):.8);
 c*=nook(p.xyz,size,to,p.w)*(warm*(.25+7./(1.+dot(f,f)))+skyLight*.13*exp(-p.z*.8));
 if(s<p.w){vec2 q=(at+way.xy*s-vec2(size.x*.5,.55))/vec2(.3,.75);q.x+=.35*q.y*sin(airState.z*7.+q.y*3.+k);c+=warm*5.*smoothstep(1.,.25,length(vec2(q.x*(1.+.6*q.y),q.y)));}
 return c;
}
// A window in a thick wall: its sides in the colour of that, a frame with bars, and a room behind curtains.
vec3 casement(vec2 at,vec3 way,vec2 size,vec3 wall,vec3 wood,vec3 light,vec3 shine,float k,float dusk,float px){
 vec2 q=at+way.xy*.26/way.z,over=max(-q,q-size);if(max(over.x,over.y)>0.)return wall*light*(over.x>over.y?.62:way.y>0.?.36:.95);
 float r=hash(vec2(k,.37*k+2.)),on=step(mix(.95,.4,dusk),r),u=min(q.x,size.x-q.x);
 vec3 lamp=vec3(1.,.72,.42)*(.3+1.5*dusk)*on,day=skyLight*(1.-dusk)*.2,c=room(q+vec2(.9),way,vec3(size.x+1.8,2.7,3.6),lamp,day,vec2(k,r),px);
 c=mix(c,(lamp*.5+day*1.7)*(.75+.25*sin(q.x*60.)),.9*step(u/size.x,.12+.24*fract(r*7.)))+shine;
 float frame=max(max(bars(q.x/size.x,2.,size.x,.035,px),bars(q.y/size.y,3.,size.y,.018,px)),1.-smoothstep(.07,.07+px,min(u,min(q.y,size.y-q.y))));
 return mix(c,wood*light,frame);
}
// Sliding screens of paper on a grid of thin wood, with the light and the shadows of the room on them.
// Now and then one stands open. The colour is that of the lamp.
vec3 screens(vec2 at,vec3 way,vec2 size,vec3 lamp,vec3 light,float k,float dusk,float px){
 float many=max(1.,floor(size.x/.92+.5)),w=size.x/many,i=clamp(floor(at.x/w),0.,many-1.),r=hash(vec2(i+3.,k)),s=hash(vec2(k,3.));
 vec2 q=vec2(at.x-i*w,at.y)+way.xy*(.05+.05*mod(i,2.))/way.z;vec3 glow=lamp*(.3+1.75*dusk)*mix(.3,1.,step(.2,s)),wood=vec3(.05,.022,.012)*light+glow*.012,c;
 if(r<.17)c=room(at+vec2(.6,0.),way,vec3(size.x+1.2,2.8,4.4),glow,skyLight*(1.-dusk)*.2,vec2(k,s),px);
 else{
  vec2 f=at-vec2(size.x*(.2+.6*s),1.5);float x=at.x-size.x*fract(s*7.3)-.04*sin(airState.z*.6+k);
  c=glow*(.34+.95/(1.+.5*dot(f,f)))*(1.-.62*person(vec2(x,at.y+.12),.3)*step(.45,fract(s*13.)))*(.86+.28*texture(cloudField,at*.21+s).r);
  c=mix(c,wood*2.2,1.-smoothstep(.38,.38+px,q.y));
  float sticks=max(bars(q.x/w,3.,w,.011,px),bars((q.y-.38)/(size.y-.38),max(2.,floor(size.y*2.2)),size.y-.38,.011,px));c=mix(c,wood+glow*.05,sticks*.92*step(.38,q.y));
 }
 return mix(c,wood*1.6,1.-smoothstep(.045,.045+px,min(min(q.x,w-q.x),min(q.y,size.y-q.y))));
}
void main(){
 // Whatever looks at its neighbours comes before the branch: lights and windows
 // meet inside one wall.
 vec3 c,n=flatNormal(ray),v=normalize(ray);float dusk=airDark.z,kind=floor(tint.r*.5+.001);vec2 spot;vec3 paint=tint-vec3(2.*kind,0.,0.);
 // The wall's own directions along and up it, in its units a metre, and the look into it.
 vec3 dx=dFdx(ray),dy=dFdy(ray),a=cross(dy,n),b=cross(n,dx);vec2 ux=dFdx(face),uy=dFdy(face);float area=dot(dx,a);area=abs(area)<1e-12?1e-12:area;
 vec3 along=(a*ux.x+b*uy.x)/area,up=(a*ux.y+b*uy.y)/area;vec2 metres=1./max(vec2(length(along),length(up)),1e-5),fine=(abs(ux)+abs(uy))*metres;
 vec3 way=vec3(dot(v,along)*metres.x,dot(v,up)*metres.y,max(-dot(v,n),.03));way.xy+=1e-5;
 // Window cells 2.6 m wide, 3.8 m a floor; past a pixel they blend to their average.
 int k=int(min(kind,8.));vec4 open=OPEN[k],made=MADE[k],skin=surfaceAt(19,ray+cameraPosition,n,spot);
 vec2 cell=face/vec2(2.6,3.8),w=max((abs(ux)+abs(uy))/vec2(2.6,3.8),1e-4),part=between(cell,w,open.xy,open.zw);
 if(face.x<0.)c=tint*mix(.8,3.,dusk)*(face.x<-2.5?smoothstep(.15,.83,cos(airState.z*3.77+tint.g*64.)):1.);
 else if(kind>9.){
  vec2 size=vec2(8.,4.)*metres,at=vec2(fract(face.x/8.)*8.,face.y)*metres,q=at+way.xy*.14/way.z;float px=max(fine.x,fine.y);
  if(kind>25.5)c=screens(at,way,size,paint,lightOn(ray,n)*1.7+dusk*airLow*.5,floor(face.x/8.),dusk,px);
  else if(kind>22.5){
   vec3 d=reflect(v,n);c=casement(at,way,size,paint,kind<23.5?vec3(.82,.8,.74):kind<24.5?vec3(.04,.17,.42):vec3(.16,.08,.04),lightOn(ray,n)*1.7+dusk*airLow*.5,
    airColor(vec3(d.x,abs(d.y),d.z))*(.06+.94*pow(1.-min(way.z,1.),5.)),floor(face.x/8.),dusk,px);
  }else if(kind>21.)c=hall(at,way,size,paint,floor(face.x/8.));
  else{
  c=shop(clamp(q,vec2(.01),size-.01),way,size,kind-10.,floor(face.x/8.),px)*mix(.55,1.35,dusk);
  vec3 d=reflect(v,n);c+=airColor(vec3(d.x,abs(d.y),d.z))*(.05+.95*pow(1.-min(way.z,1.),5.));
  // The frame: a foot, posts, a bar over the doors, and what of it stands out toward you.
  float n1=max(1.,floor(size.x/1.7+.5)),bar=max(bars(q.x/size.x,n1,size.x,.035,px),max(bars(q.y/size.y-.74,1.,size.y,.03,px),1.-smoothstep(.26,.26+px,q.y)));
  bar=max(bar,step(q.x,0.)+step(size.x,q.x)+step(size.y,q.y));
  c=mix(c,paint*(lightOn(ray,n)+.15*dusk),min(bar,1.));
  }
 }else{
  float big=max(w.x,w.y),aa=clamp(1.5-2.5*big,0.,1.),near=1.-smoothstep(.035,.12,big),id=hash(floor(paint.rb*900.)),r=hash(floor(cell)+floor(paint.rb*900.));
  // Lights go on and off by room, by suite and by floor.
  vec2 suite=vec2(floor(cell.x/made.w),floor(cell.y))+id*90.;float s=hash(suite),luck=.24*hash(suite.yy)+.46*s+.3*r,lot=mix(.72,.59,dusk);
  float roof=step(.7,abs(n.y)),pane=part.x*part.y*(1.-roof),on=mix(.1+.2*dusk,smoothstep(lot-.02,lot+.02,luck),aa);
  vec3 wall=paint*skin.b*(lightOn(ray,bumped(n,skin,aa))*1.7+dusk*airLow*.8*exp(-max(face.y,0.)*.07));
  // Glass: each pane hangs a hair out of true, so the reflection breaks up.
  vec3 bent=normalize(n+aa*.015*vec3(r-.5,hash(floor(cell)+7.)-.5,.5-r)),d=reflect(v,bent);float fresnel=.1+.9*pow(1.-min(way.z,1.),4.);
  vec3 sky=airColor(vec3(d.x,abs(d.y),d.z));
  // In a town other houses stand in it.
  if(kind>0.){float turn=atan(d.x,d.z)*7.,high=.06+.3*hash(vec2(floor(turn),3.))+.12*hash(vec2(floor(turn*2.7),5.));
   sky=mix(sky,mix(airLow*.16,vec3(.9,.7,.45),dusk*.5*step(.72,hash(floor(vec2(turn*11.,d.y*70.))))*aa),1.-smoothstep(high-.01,high+.01,d.y));}
  float t=fract(s*13.),cool=.12+.8*hash(vec2(id*97.,5.)),shade2=hash(vec2(id*31.,9.));
  // Each house has a light of its own, cold blue, violet or warm, with a few rooms in another.
  vec3 lamp=(t<cool?shade2>.62?vec3(.72,.42,1.):vec3(.26,.7,1.):t<.5+.5*cool?vec3(1.,.72,.42):vec3(1.,.5,.24))*(.25+1.7*dusk)*(.3+pow(fract(s*37.),2.)),shine=sky*fresnel+sunTint*sunShade(ray,n)*pow(max(dot(d,sunWay),0.),60.)*1.4;
  vec3 pit=paint*.05+on*lamp*.8;
  if(near>0.&&pane>0.){
   vec2 size=vec2(2.6,3.8)*metres,lo=open.xy*size,hi=open.zw*size,q=fract(cell)*size+way.xy*made.z/way.z,over=max(lo-q,q-hi);float px=max(fine.x,fine.y);
   if(open.x<=0.)over.x=-1.;if(open.y<=0.)over.y=-1.;
   vec2 u=clamp((q-lo)/(hi-lo),0.,1.);vec3 day=skyLight*(1.-dusk)*.16;
   vec3 in1=room(vec2(mod(floor(cell.x),made.w)*size.x+clamp(q.x,.01,size.x-.01),clamp(q.y,.01,size.y*.95)),way,vec3(made.w*size.x,size.y*.96,4.4),lamp*on,day,suite,px);
   // Curtains at the sides of some and blinds in others, with the lamp behind them.
   float drawn=.5*fract(r*7.),veil=step(.45,fract(r*23.))*max(1.-smoothstep(drawn-.01,drawn+.01,min(u.x,1.-u.x)),0.),slat=step(.72,fract(r*19.))*step(1.-.7*fract(r*41.),u.y);
   in1=mix(in1,(lamp*on*.42+day)*(.75+.25*sin(u.x*70.)),veil*(1.-slat));in1=mix(in1,(lamp*on*.36+day)*mix(1.,.62+.38*step(.35,fract(q.y*14.)),1.-smoothstep(.015,.05,px)),slat);
   vec3 frame=mix(paint*.5,vec3(.05,.055,.07),step(.5,kind))*(lightOn(ray,n)*1.5+dusk*airLow*.2);
   in1=mix(in1+shine,frame,max(bars(u.x,made.x+1.,(hi-lo).x,.032,px),bars(u.y,made.y+1.,(hi-lo).y,.032,px)));
   // The sides of the opening: dark under its lintel, light on the sill.
   if(max(over.x,over.y)>0.)in1=wall*(over.x>over.y?.55:way.y>0.?.32:.85);
   pit=mix(pit+shine,in1,near);
  }else pit+=shine;
  // A dark band covers the floors of an all-glass front.
  if(kind==4.)wall=mix(wall,paint*.08+shine*.8,1.-roof);
  c=mix(wall,pit,pane);
 }
 gl_FragColor=vec4(haze(c,ray),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
// The same for what stands in a section and dissolves with it.
const streetFront=facade.clone();streetFront.uniforms=facade.uniforms;streetFront.fragmentShader=facade.fragmentShader.replace('void main(){',`void main(){\nvec3 airRay0=ray;${dissolve}`);
// GLSL: 1 along the given stretches of road, or as much as their third number says, fading over their ends.
const stretches=(list,fade=22)=>list.map(([a,b,much=1,rise])=>(much===1?'':much.toFixed(2)+'*')+`(smoothstep(${(rise?a:a-fade).toFixed(1)},${(a+(rise||fade)).toFixed(1)},along)-smoothstep(${(b-fade).toFixed(1)},${(b+fade).toFixed(1)},along))`).join('+')||'0.';
// Where the road is wet, in the rain and without.
const wetRoad=[...world.rain,...world.wet];
// The road. uv is in metres over 14: across from the left kerb of a 14 m road,
// and along. The magnitude of `halfWidth` follows the kerb and its sign
// distinguishes a painted stripe from the asphalt below.
const pavement=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
const roadUniforms={mirror:water.material.uniforms.mirror,mirrorFade:water.material.uniforms.mirrorFade,mirrored:water.material.uniforms.mirrored,mirrorMatrix:water.material.uniforms.mirrorMatrix,
 rear:{value:null},brakes:{value:new T.Vector4()},rush:{value:0}};
// Rings where drops fall in the pools: one in every cell of two grids, each time at another spot.
const ripples=!world.rain.length?'vec2 rings=vec2(0.);':`vec2 rings=vec2(0.);
if(pool>.05&&length(airRay0)<34.)for(int i=0;i<2;i++){
 vec2 q=(vRoad.xy+float(i)*vec2(3.7,1.3))/(.42+.2*float(i)),c=floor(q);
 float h=fract(sin(dot(c,vec2(127.1,311.7)))*43758.5),t=airState.z*1.7+h*9.,n=floor(t),age=t-n;
 vec2 d=q-c-.5-.24*sin(vec2(h*40.+n*2.4,h*70.+n*3.7));float r=length(d),e=(r-.44*age)/.05;
 rings+=d/max(r,.02)*sin(e*2.2)*exp(-e*e)*(1.-age)*pool*(.5-length(airRay0)/68.);
}
`;
// Fallen leaves on the asphalt, in the colours of those that fall (tints.leaf): most along the
// kerb and between the wheels, few where tyres pass, in drifts. From afar only their colour.
const fallen=(world.tints.leaf||[]).map(c=>{const {r,g,b}=new T.Color(c);return `vec3(${[r,g,b].map(v=>v.toFixed(3)).join()})`});
const litter=!world.litter.length?'':`{
 float much=clamp(${stretches(world.litter,30)},0.,1.)*(1.-indoor),far=length(airRay0);
 if(much>.01){
  float drift=texture(surfaces,vec3(vRoad.xy/vec2(9.,23.)+.17,5.)).b,thick=much*clamp(.008+.05*smoothstep(3.,6.,inner)+.5*smoothstep(5.8,7.2,inner)+(.45+1.8*smoothstep(4.,7.,inner))*(drift-.55),.006,.8)*(1.-.8*track);
  vec3 tone=(${fallen.join('+')})/${fallen.length}.;
  if(far<60.)for(int i=0;i<2;i++){
   vec2 q=vRoad.xy*(3.9+1.3*float(i))+float(i)*7.3,c=floor(q);vec3 h=fract(sin(vec3(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3)),dot(c,vec2(419.2,371.9))))*4375.85);
   if(h.x>thick)continue;
   // Half of them maple with its lobes, the others oval; both crumpled a little.
   vec2 d=q-c-.5-.3*(h.yz-.5);float turned=h.y*6.283;d=mat2(cos(turned),sin(turned),-sin(turned),cos(turned))*d/vec2(.72+.5*fract(h.z*7.),1.);
   float a=atan(d.x,d.y),r=length(d),edge=.33*(.7+.3*cos(6.9*a))*(.66+.34*cos(a));if(h.z<.6){r=abs(d.x);edge=.13*(1.-pow(abs(d.y-.04)/.33,1.7));}
   float cover=(1.-smoothstep(edge-.02,edge+.02+.6*fwidth(q.x)+.3*fwidth(q.y),r))*(1.-smoothstep(38.,60.,far)),pick=fract(h.x*91.7+h.z*3.1)*${fallen.length}.;
   vec3 leaf=${fallen.map((c,i)=>i<fallen.length-1?`pick<${i+1}.?${c}:`:c).join('')};
   diffuseColor.rgb=mix(diffuseColor.rgb,leaf*(.45+.55*h.y)*(.72+.38*smoothstep(0.,.05,abs(d.x))),cover);
  }
  diffuseColor.rgb=mix(diffuseColor.rgb,tone*.7,.2*thick*smoothstep(30.,60.,far));
 }
}
`;
// What lies loose, sand or powder snow, runs over the road before the wind in long
// snakes, thick and thin by gusts, and stays along the kerb.
const loose=[[world.sand,'vec3(.85,.5,.24)'],[world.snow,'vec3(.8,.88,1.)']].filter(([list])=>list.length);
const blowing=loose.map(([list,colour])=>`{
 float much=clamp(${stretches(list,40)},0.,1.)*(1.-indoor);
 if(much>.01){
  vec2 wind=vec2(lateral*.86-along*.5,lateral*.5+along*.86);
  wind.y+=1.6*texture(surfaces,vec3(wind.x/37.-airState.z*.06,wind.y/29.,5.)).b;
  float snake=texture(surfaces,vec3(wind.x/41.-airState.z*.3,wind.y/3.7,10.)).b*.55+texture(surfaces,vec3(wind.x/23.-airState.z*.47,wind.y/1.9,5.)).b*.45;
  float gust=texture(surfaces,vec3(wind.x/140.-airState.z*.1,wind.y/90.,5.)).b,lies=(1.-smoothstep(.2,2.6,max(7.-inner,0.)))*texture(surfaces,vec3(vRoad.xy/5.,10.)).b;
  float cover=max(smoothstep(.47,.6,snake+1.2*(gust-.5)+.09*(much-1.)),smoothstep(.12,.5,lies))*sqrt(much);
  diffuseColor.rgb=mix(diffuseColor.rgb,${colour}*(.6+.8*snake),.85*cover);
 }
}
`).join('');
pavement.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,roadUniforms);
 shader.vertexShader='attribute float halfWidth;varying vec3 vRoad;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvRoad=vec3(uv*14.-vec2(7.,0.),halfWidth);');
 shader.fragmentShader=shader.fragmentShader
 .replace('#include <common>','#define SURFACE\nvarying vec3 vRoad;uniform sampler2D mirror;uniform float mirrored,mirrorFade,rush;uniform mat4 mirrorMatrix,rear;uniform vec4 brakes;\n#include <common>')
 .replace('#include <lights_pars_begin>','#include <lights_pars_begin>\n#include <surface>')
 .replace('#include <color_fragment>',`#include <color_fragment>
vec3 airRay0=(vec4(-vViewPosition,0.)*viewMatrix).xyz,place=airRay0+cameraPosition;
${dissolve}
float lateral=vRoad.x,along=vRoad.y,width=abs(vRoad.z),wide=width/7.,inner=abs(lateral)+7.-width;
float paint=step(vRoad.z,0.);
vec4 skin=texture(surfaces,vec3(vRoad.xy/surfaceSize[9],9.));
float worn=texture(surfaces,vec3(vRoad.yx*vec2(.031,.083),10.)).b,cloudy=texture(surfaces,vec3(vRoad.xy/31.+.3,5.)).b;
// Tyres polish two tracks in every lane, of which a narrow road has one each
// way; the kerb gathers dirt.
float path=abs(lateral+.085*sin(along*.13)+.18*(cloudy-.5));
float track=width<5.49?abs(abs(path-3.5*wide)-.78):min(abs(abs(path-1.62*wide)-.78),abs(abs(path-4.72*wide)-.78));track=exp(-track*track*8.);
// Repairs: one lane wide, up to 11 m long, newer and darker, sealed with tar.
float lane=3.15*wide;vec2 cell=vec2(floor(lateral/lane),floor(along/13.)),in_=vec2(fract(lateral/lane)*lane,fract(along/13.)*13.);
float pick=fract(sin(dot(cell,vec2(12.99,78.23)))*4375.5),longer=4.+7.*fract(pick*17.);
vec2 edge=min(in_-vec2(.18,.5),vec2(lane-.2,longer)-in_);float inside=min(edge.x,edge.y),aa=fwidth(along)+.02;
float patched=step(.86,pick)*smoothstep(-aa,aa,inside),tar=step(.86,pick)*(1.-smoothstep(.035,.035+aa,abs(inside)));
// Cracks along the edges of a coarse rock texture, sealed here and there.
float crack=(1.-smoothstep(.22,.36,texture(surfaces,vec3(vRoad.xy/vec2(11.,17.),10.)).b))*(1.-patched)*(1.-smoothstep(20.,70.,length(airRay0)));
// At speed the grain runs together into streaks along the road, long enough to follow
// with the eye, and now and then a sealed joint across it rushes by.
float near=1.-smoothstep(14.,75.,length(airRay0)),race=rush*near;
float streak=texture(surfaces,vec3(vRoad.x/1.9,vRoad.y/46.,10.)).b-texture(surfaces,vec3(vRoad.x/6.1+.4,vRoad.y/71.,5.)).b;
float row=floor(along/7.),joint=abs(fract(along/7.)*7.-3.5+.35*sin(lateral*.8+row*2.4));
float seam=step(.52,fract(sin(row*91.7)*4375.5))*(1.-smoothstep(.05,.05+aa,joint));
// Polished aggregate and flecks of missing paint. The same tracks pass
// through the paint, which catches more light even under a thin film of rain.
float polish=track*clamp(.8+1.6*streak+.7*(worn-.5),0.,1.);
float chip=smoothstep(.28,.43,skin.b+.35*(worn-.5));
skin.b=mix(skin.b,.44,.55*race);
vec3 enamel=diffuseColor.rgb*(.54+.62*chip)*(1.-.23*polish);
// Where wheels and weather took the paint off, the road shows through in flakes; from afar
// that is a mean grey.
float bare=smoothstep(.55,.64,.62*skin.b+.5*texture(surfaces,vec3(vRoad.yx/1.7+.37,10.)).b+.3*(cloudy+worn-1.)+.06*track);
enamel=mix(enamel,vec3(.05,.05,.057)*2.*skin.b,.85*mix(.2+.16*track,bare,1.-smoothstep(14.,50.,length(airRay0))));
diffuseColor.rgb*=(1.+(.3*near+race)*streak)*(1.-(.16+.16*rush)*seam*near)*2.*skin.b*(.38+.62*cloudy)*(.62+.34*worn)*(1.-.24*polish)*(1.-.32*patched)*(1.-.5*tar)*(1.-.55*crack)*(1.-.22*smoothstep(5.6,7.,inner));
// Dust and earth creep in from the verge, in tongues.
float verge=smoothstep(5.7,7.3,inner+2.2*(texture(surfaces,vec3(vRoad.xy/vec2(5.,13.),5.)).b-.5)+.9*(worn-.5))*(1.-step(.86,pick)*.5);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.175,.12)*2.*skin.b,.5*verge);
float indoor=${tunnelStretch()};openSky=1.-.93*indoor;
// Rain soaks the road and stands in its hollows.
float wet=clamp(${stretches(wetRoad,55)},0.,1.)*(1.-indoor),pool=wet*smoothstep(.46,.59,cloudy+.38*(worn-.5)-.08*polish+.08*smoothstep(5.2,6.8,inner));
 // A film of water remains on raised patches, with deeper pools by the drains.
diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.45*wet),enamel*(1.-.21*wet),paint);
totalEmissiveRadiance+=paint*enamel*(.16*airDark.z+.12*indoor);
${litter}${ripples}${blowing}`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(skin.a,.42,max(.65*polish+.35*tar,.68*paint)),.3-.24*pool,wet);')
 .replace('#include <normal_fragment_maps>',`vec3 up=normalize((vec4(normal,0.)*viewMatrix).xyz);if(up.y<0.)up=-up;
vec2 rough=(skin.rg*2.-1.)*(.76-.34*polish)*(1.-.6*race)*(1.-.72*wet)*(1.-pool)/(1.+.02*length(airRay0))+rings;
normal=normalize((viewMatrix*vec4(up+vec3(rough.x,0.,rough.y)*.8,0.)).xyz);`)
 .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
// Wet asphalt draws every lamp out into a streak toward the camera. Little of the moon's sheen
// is left between them, or the shadow of the car cuts its red light off.
reflectedLight.directSpecular*=1.-.75*wet*airDark.z;
// Dry asphalt mirrors the sky low over the road, most where tyres have polished it: the
// lanes shine toward the horizon and under the sun, less in a shadow or it would fade.
{
 vec3 eye=normalize(airRay),face=normalize(up+vec3(rough.x,0.,rough.y)*.3),bounce=reflect(eye,face);float graze=pow(1.-clamp(dot(-eye,up),0.,1.),6.),slick=.25+.75*max(polish,.8*tar);
 reflectedLight.indirectSpecular+=airColor(vec3(bounce.x,abs(bounce.y),bounce.z))*graze*slick*.55*openSky*(1.-wet)*(1.-.6*airDark.z)*mix(.35,1.,clamp(directLight.color.r/max(sunTint.r,.01),0.,1.));
 reflectedLight.directSpecular+=directLight.color*pow(max(dot(normalize(bounce*vec3(1.,.55,1.)),normalize(sunWay*vec3(1.,.55,1.))),0.),26.)*slick*.16*(1.-wet);
}
if(wet>0.){
 vec3 eye=normalize(airRay),bounce=reflect(eye,normalize(up+vec3(rough.x,0.,rough.y)*.05));float gloss=.04+.96*pow(1.-clamp(dot(-eye,up),0.,1.),5.);
 // In smooth pools a lamp holds its shape. On wet grit the reflection
 // stretches, broken into short glints across the direction of travel.
 float broken=texture(surfaces,vec3(vRoad.xy*vec2(.31,1.8),9.)).b-.4;
 float film=clamp(pool+.24*polish+.32*paint,0.,1.);
 vec2 spread=mix(vec2(.027,.21),vec2(.014,.075),film);
 vec3 streaks=vec3(0.);
 for(int i=0;i<${LAMPS};i++){
  if(lampAt[i].w<=0.)break;
  vec3 l=normalize(lampAt[i].xyz-airRay);
  float x=(l.x*bounce.z-l.z*bounce.x)/spread.x,y=(l.y-bounce.y)/spread.y;
  streaks+=lampHue[i]*lampAt[i].w*exp(-x*x-y*y)*step(0.,dot(l.xz,bounce.xz));
 }
 float glints=mix(clamp(.76+3.6*broken+.9*(skin.b-.4),.18,1.6),1.65,film);
 reflectedLight.directSpecular+=streaks*wet*(.12+gloss)*glints*.6;
 // The rear lamps reflected just behind the car. A smooth pool keeps the
 // red bars short, the wet grain draws them out toward the viewer.
 if(brakes.w>0.&&length(airRay)<12.){
  float light=0.;
  for(int side=-1;side<=1;side+=2){
   vec3 lamp=(rear*vec4(float(side)*brakes.x,brakes.yz,1.)).xyz-place;
   vec3 miss=lamp-bounce*dot(lamp,bounce);
   float x=dot(miss,rear[0].xyz)/.24,y=dot(miss,up)/(.46-.28*pool);
   light+=exp(-x*x-y*y)*smoothstep(0.,.5,dot(lamp,bounce));
  }
  reflectedLight.directSpecular+=vec3(1.,.012,.075)*light*brakes.w*wet*(.55+pool)*skin.b*2.;
 }
 if(mirrored==2.){
  vec4 q=mirrorMatrix*vec4(place,1.);vec2 at=q.xy/max(.001,q.w)+rough*(.008+.014*(1.-pool));
  // Fade back into the sky reflection where a bank or crest takes the ray off screen.
  vec2 rim=min(at,1.-at);float valid=mirrorFade*smoothstep(.0,.06,min(rim.x,rim.y));
  float blur=.002+.021*(1.-pool)*(.65+.7*skin.b);
  // Drawn out toward the camera by nine soft looks that overlap, or they show as copies.
  float soft=log2(max(blur*.6*float(textureSize(mirror,0).y),1.));
  vec3 m=vec3(0.);for(int i=-4;i<=4;i++)m+=textureLod(mirror,at+vec2(0.,float(i)*.5*blur),soft).rgb*(.2-.04*abs(float(i)));
  radiance=mix(radiance,m,.92*valid*wet);
  reflectedLight.directSpecular+=m*wet*valid*(.05+.27*pool+.08*gloss)*mix(.4+1.3*skin.b,1.,pool);
 }
}`)
};
pavement.customProgramCacheKey=()=>'road';
function tunnelStretch(){return world.tunnels.map(([a,b,,,open])=>(open?'.45*':'')+`(smoothstep(${a}.,${a+5}.,along)-smoothstep(${b-5}.,${b}.,along))`).join('+')||'0.'}
