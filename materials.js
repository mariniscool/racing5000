'use strict';
// What things are made of. Everything the builder in scenery.js makes is one of
// three materials, so a stretch of road stays a handful of draws:
//  solid     lit, in the vertex colours, with the texture of its surface
//  lit       light sources: unlit, and brighter as the lamps go on
//  pavement  the asphalt, wet where it rains
// Pass `solid` and the shape picks its own surface (stone is rock, a wide strip
// is grass ...), or name one: box(s,l,y,w,h,d,colour,surface.wood).
const surface={};
['plain','rock','grass','leaf','wood','plaster','roof','snow','sand','asphalt','veins','bark'].forEach((name,kind)=>surface[name]={kind});
// One texture of a layer per surface, made here: the slope of its bumps in red
// and green, light and dark in blue, roughness in alpha. All repeat seamlessly.
air.surfaces.value=(()=>{
 const N=256,layers=Object.keys(surface),data=new Uint8Array(N*N*4*layers.length),lift=new Float32Array(N*N);
 const hash=(x,y,k)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(k,69069)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296};
 // Value noise with a by b cells to the tile.
 function noise(x,y,a,b,k){
  x*=a;y*=b;const i=floor(x),j=floor(y),u=x-i,v=y-j,f=u*u*(3-2*u),g=v*v*(3-2*v),i1=(i+1)%a,j1=(j+1)%b;
  return mix(mix(hash(i,j,k),hash(i1,j,k),f),mix(hash(i,j1,k),hash(i1,j1,k),f),g)
 }
 const {smoothstep:step}=T.MathUtils,smoothstep=(a,b,x)=>step(x,a,b);
 const fbm=(x,y,a,b,k,n=4)=>{let sum=0,amp=.5;for(let o=0;o<n;o++){sum+=amp*noise(x,y,a<<o,b<<o,k+o);amp*=.5}return sum/(1-.5**n)};
 // The dome and its reflection share one field. Mipmaps soften the fine
 // edges as the layers recede toward the horizon.
 const field=new Uint8Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++)field[y*N+x]=255*fbm(x/N,y/N,8,8,123,5);
 const clouds=cloudField.value=new T.DataTexture(field,N,N,T.RedFormat);
 clouds.wrapS=clouds.wrapT=T.RepeatWrapping;clouds.generateMipmaps=true;
 clouds.minFilter=T.LinearMipmapLinearFilter;clouds.magFilter=T.LinearFilter;clouds.needsUpdate=true;
 // Distance to the nearest of a by a scattered points, and to the second.
 function cells(x,y,a,k){
  x*=a;y*=a;const i=floor(x),j=floor(y);let p=9,q=9;
  for(let m=-1;m<=1;m++)for(let n=-1;n<=1;n++){
   const c=(i+m+a)%a,e=(j+n+a)%a,d=(i+m+hash(c,e,k)-x)**2+(j+n+hash(c,e,k+1)-y)**2;
   if(d<p){q=p;p=d}else if(d<q)q=d
  }
  return [sqrt(p),sqrt(q)]
 }
 const beds=[0,.07,.2,.27,.44,.52,.6,.78,.86,1.001];
 // Per surface: bump height 0..1, tone (1 is the plain colour) and roughness.
 const make={
  plain(x,y){const n=fbm(x,y,32,32,1,3);return [n*.12,.94+.12*n,.62+.2*n]},
  // Cracks and stains, for the road, the caves and what the wind carries.
  veins(x,y){
   const warp=fbm(x,y,3,3,3),twist=fbm(x,y,5,5,13),n=fbm(x,y,8,8,9,5),bed=abs(2*((y*4+warp*2.6)%1)-1),[p,q]=cells(x+.22*warp,y+.2*twist,5,21),crack=clamp((q-p)*9+1.2*n-.35);
   return [(.55*n+.3*bed+.25*p)*(.6+.4*crack),(.44+.78*n+.22*bed)*(.69+.31*crack),.78+.2*n]
  },
  // Beds of stone, each broken into blocks that stand out more or less, with the joints
  // between them worn wide here and closed there.
  rock(x,y){
   const n=fbm(x,y,7,7,9,5),v=(y+.2*(fbm(x,y,2,3,3)-.5)+.03*(n-.5)+1)%1,i=beds.findIndex(b=>v<b)-1,low=beds[i],high=beds[i+1],many=2+floor(3*hash(i,1,15)),
    u=((x+.22*(fbm(x,y,3,4,13)-.5)+.06*(n-.5)+hash(i,2,15)+1)%1)*many,j=floor(u),own=hash(i,j,17),wide=1/many;
   const joint=min((u-j)*wide,(j+1-u)*wide),bed=min(v-low,high-v),worn=.004+.022*smoothstep(.35,.75,fbm(x,y,6,6,19,3)),
    gap=smoothstep(0,worn,min(bed,joint*1.3+.03*(hash(i,j,23)>.55)*smoothstep(.45,.6,fbm(x,y,5,5,27,2)))),brow=(v-low)/(high-low);
   return [(.42*own+.3*n+.2*brow)*(.35+.65*gap),(.5+.3*own+.5*n+.1*brow)*(.5+.5*gap),.78+.2*n]
  },
  grass(x,y){
   const clump=fbm(x,y,6,6,31,3),blade=noise(x,y,128,40,35)*.6+noise(y,x,96,56,37)*.4;
   return [.5*clump+.5*blade,.5+.55*blade+.45*clump,.9]
  },
  leaf(x,y){
   const n=fbm(x,y,6,6,43,4),clump=smoothstep(.3,.75,.6*noise(x,y,44,52,47)+.4*noise(y,x,80,72,49));
   return [clump*.6+n*.6,.32+.65*clump+.69*n,.78]
  },
  wood(x,y){const plank=floor(y*8),g=noise(x,y,6,128,51+plank)*.6+noise(x,y,14,64,57)*.4,gap=clamp(abs(2*((y*8)%1)-1)*-14+14);return [(.4*g+.6)*gap,(.72+.42*g+.12*hash(plank,3,59))*(.45+.55*gap),.72+.2*g]},
  // Long plates of bark with deep furrows between them.
  bark(x,y){
   const n=fbm(x,y,10,4,121,4),u=((x+.1*(fbm(x,y,3,3,125,3)-.5)+.03*(n-.5)+1)%1)*11,i=floor(u),ridge=1-abs(2*(u-i)-1),crossed=smoothstep(.03,.12,abs((y*3+hash(i,2,127)+.12*(n-.5)*4)%1-.5)),furrow=smoothstep(.1,.5,ridge)*(.45+.55*crossed);
   return [furrow*(.7+.3*n),(.34+.62*furrow)*(.7+.6*n)*(.85+.3*hash(i,1,129)),.9]
  },
  plaster(x,y){const n=fbm(x,y,24,24,61,4),stain=fbm(x,y,5,3,65,3);return [n*.4,.76+.18*n+.3*stain,.84+.1*n]},
  roof(x,y){
   const row=y*10,tile=x*14+(floor(row)%2)*.5,u=tile%1,v=row%1,n=hash(floor(tile)%14,floor(row),71),round=sin(PI*u);
   return [round*.7*(1-.35*v)+.2*v,(.62+.38*round)*(.82+.36*n)*(v<.1?.6:1),.74+.1*n]
  },
  snow(x,y){const n=fbm(x,y,5,7,81,4),g=hash(floor(x*256),floor(y*256),85);return [n*.8,.88+.16*n+.03*g,g>.985?.18:.62]},
  sand(x,y){const n=fbm(x,y,6,6,91,4),wave=.5+.5*sin(2*PI*(y*18+fbm(x,y,4,4,95,2)*3)),g=hash(floor(x*256),floor(y*256),97);return [.5*n+.35*wave,.8+.2*n+.08*wave+.12*g,.9]},
  asphalt(x,y){
   const n=fbm(x,y,9,9,105,4),grit=hash(floor(x*256),floor(y*256),109),fine=noise(x,y,96,96,111),stone=smoothstep(.52,.8,.6*fine+.4*grit);
   return [.5*fine+.3*grit,.62+.32*n+.3*(grit-.5)+.44*stone*hash(floor(x*96),floor(y*96),113),.7+.2*n-.2*stone]
  }
 },bump={plain:.4,rock:3.4,grass:2,leaf:2.6,wood:1.5,plaster:.8,roof:3,snow:1.6,sand:1.5,asphalt:.7,veins:3.4,bark:3};
 layers.forEach((name,layer)=>{
  const at=layer*N*N*4;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const [h,tone,rough]=make[name](x/N,y/N),i=y*N+x;
   lift[i]=h;data[at+i*4+2]=clamp(tone/2)*255;data[at+i*4+3]=clamp(rough)*255
  }
  const k=bump[name]*2.2;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const h=(i,j)=>lift[((y+j+N)%N)*N+(x+i+N)%N],dx=(h(-1,0)-h(1,0))*k,dy=(h(0,-1)-h(0,1))*k,l=2*sqrt(1+dx*dx+dy*dy),i=at+(y*N+x)*4;
   data[i]=(.5+dx/l)*255;data[i+1]=(.5+dy/l)*255
  }
 });
 const t=new T.DataArrayTexture(data,N,N,layers.length);
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;
 t.anisotropy=min(4,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;
 return t
})();
// Foliage: leaves, and leaves under snow, a quarter over their kind. Its triangles are made
// larger (fuller() below) and get ragged edges, so that a few of them look like a crown.
surface.tuft={kind:surface.leaf.kind+.25};surface.frost={kind:surface.snow.kind+.25};
// Half a palm frond: `rib` for the triangle along its rib and `edge` for the one along its
// edge. The shader cuts the leaflets, so a frond takes no more triangles than ten leaves.
surface.rib={kind:surface.leaf.kind+.15};surface.edge={kind:surface.leaf.kind+.2};
// Blades of grass: lit and coloured like the ground they stand on.
surface.blade={kind:surface.grass.kind+.4};
function fuller(p,i=p.length-9){
 for(let j=0;j<3;j++){const c=(p[i+j]+p[i+j+3]+p[i+j+6])/3;for(const k of [0,3,6])p[i+j+k]=c+1.3*(p[i+j+k]-c)}
}
// Metres of one repeat, and how strongly the texture shows in the colour.
const surfaceCode=`
uniform highp sampler2DArray surfaces;
const float surfaceSize[12]=float[12](2.5,9.,3.2,2.6,2.4,4.5,3.2,6.,4.,2.4,7.,3.4);
const float surfaceTone[12]=float[12](.6,1.,.9,1.,1.,.8,1.,.8,.8,1.,1.,1.);
// Grassland in patches, from lush to dry, with clumps of low scrub.
vec3 meadow(vec2 p){
 float m=9.*(texture(surfaces,vec3(p/113.,5.)).b-.5)+7.*(texture(surfaces,vec3(p.yx/31.+.4,5.)).b-.5);
 float scrub=smoothstep(.5,.66,texture(surfaces,vec3(p/21.,3.)).b);
 return mix(vec3(.74,.9,.7),vec3(1.36,1.2,.84),smoothstep(-.35,.45,m))*(1.-scrub*vec3(.42,.3,.4));
}
// Snow as the wind leaves it at p, far metres away: blue hollows between the drifts and
// ripples on the normal n.
vec3 drifts(vec2 p,float far,inout vec3 n){
 vec2 ripple=(texture(surfaces,vec3(p/vec2(9.,6.),8.)).rg*2.-1.)/(1.+.03*far);n=normalize(n+vec3(ripple.x,0.,ripple.y)*.6);
 return mix(vec3(.7,.8,1.),vec3(1.06,1.04,1.),smoothstep(-.6,.6,10.*(texture(surfaces,vec3(p/vec2(53.,29.),5.)).b-.5)));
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
 t.b=mix(1.,2.*t.b*mix(1.,2.*texture(surfaces,vec3(uv.yx*.137+.31,float(kind))).b,.55),surfaceTone[kind]);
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
 const m=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,...o});
 m.onBeforeCompile=surfaceShader;m.customProgramCacheKey=()=>'surface';return m
}
function surfaceShader(shader){
 shader.vertexShader='flat varying vec2 vKind;varying vec3 vCorner;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvKind=uv;int own=gl_VertexID%3;vCorner=vec3(own==0,own==1,own==2);');
 shader.fragmentShader=shader.fragmentShader
 .replace('#include <common>','#define SURFACE\nflat varying vec2 vKind;varying vec3 vCorner;\n#include <common>')
 .replace('#include <lights_pars_begin>','#include <lights_pars_begin>\n#include <surface>')
 .replace('#include <color_fragment>',`#include <color_fragment>
vec3 airRay0=(vec4(-vViewPosition,0.)*viewMatrix).xyz,place=airRay0+cameraPosition,facet=flatNormal(airRay0);
${dissolve}
int kind=int(vKind.x+.5);if(kind==1&&abs(facet.y)>.8)kind=10;vec2 spot; // blocks only show on the sides of stone
vec4 skin=surfaceAt(kind,place,facet,spot);
if(fract(vKind.x)>.3)facet=vec3(0.,1.,0.);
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
 float full=kind==3?1.:.4;
 if(inner<.12+1.1*full*(1.-2.*texture(surfaces,vec3(spot*.42+.17,3.)).b))discard;
 facet=normalize(facet+.75*full*(1.-inner)*away/max(length(away),1e-9));
}
diffuseColor.rgb*=skin.b;
if(kind==1){
 // Rain has washed a steep face for ages: long pale and dark runs down it, broken by wide beds.
 float steep=1.-smoothstep(.35,.8,abs(facet.y)),run=texture(surfaces,vec3(spot.x*.7+.13,place.y/90.,5.)).b+texture(surfaces,vec3(spot.x*2.3,place.y/46.,3.)).b*.5,
  band=texture(surfaces,vec3(spot.x*.021,place.y/38.,5.)).b;
 diffuseColor.rgb*=mix(1.,clamp(.45+.62*run,.6,1.35)*(.55+.95*band),steep);
}
if(kind==2){diffuseColor.rgb*=meadow(place.xz);facet=normalize(facet+vec3(0.,.45*sign(facet.y),0.));}openSky=1.-.93*vKind.y;
if(kind==7&&facet.y>.6&&fract(vKind.x)<.1){
 float far=length(airRay0);vec2 flake=floor(place.xz*16.);diffuseColor.rgb*=drifts(place.xz,far,facet);
 diffuseColor.rgb*=1.+7.*step(.988,fract(sin(dot(flake,vec2(23.53,54.38)))*43758.54))*(1.-smoothstep(8.,34.,far));
}
// What stands in the sea is wet and dark at the waterline.
float soaked=1.-smoothstep(-7.6,-6.6,place.y+.4*skin.b);diffuseColor.rgb*=1.-.5*soaked;`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(skin.a,.25,soaked);')
 .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(bumped(facet,skin,1./(1.+.012*length(airRay0))),0.)).xyz);')
 .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
// Leaves let light through: trees glow where they stand before the sun.
if(kind==3)reflectedLight.directDiffuse+=material.diffuseColor*vec3(1.15,1.,.55)*sunTint*openSky*sunShade(airRay,facet)*.31831
 *(.35*max(-dot(airNormal,sunWay),0.)+.9*pow(max(dot(normalize(airRay),sunWay),0.),6.));`)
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
// night, .8 of their colours by day. Those of a section dissolve with it.
function signMaterial(map,power=1.6,section=false){
 const m=new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:true});
 m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <fog_pars_fragment>','#include <fog_pars_fragment>\n'+grainCode).replace('#include <map_fragment>',`#include <map_fragment>
${section?'vec3 airRay0=(vec4(vAir,0.)*viewMatrix).xyz;'+dissolve:''}
diffuseColor.rgb*=mix(.8,${power.toFixed(2)},airDark.z);`)};
 m.customProgramCacheKey=()=>'sign'+power+section;return m
}
// Fronts of tall buildings in one draw: uv is metres along the wall and up it,
// colour the wall. Windows reflect the sky by day and light up at night. A
// negative uv.x marks a light in its own colour, below -2.5 a red one that
// flashes with the clock. They show from afar, like a landmark.
const facade=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,fog:false,
 vertexShader:`varying vec3 tint,ray;varying vec2 face;
void main(){vec4 p=modelMatrix*vec4(position,1.);
 tint=color;face=uv;ray=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`#define LASTING
#include <air>
#include <surface>
varying vec3 tint,ray;varying vec2 face;
float hash(vec2 p){return fract(sin(dot(p,vec2(23.53,54.38)))*43758.54);}
// How much of a pixel, w cells wide at p, lies between a and b of its cells: counted
// exactly, so the edges of far windows don't crawl.
vec2 filled(vec2 p,vec2 a,vec2 b){return floor(p)*(b-a)+clamp(fract(p)-a,vec2(0.),b-a);}
vec2 between(vec2 p,vec2 w,vec2 a,vec2 b){return (filled(p+.5*w,a,b)-filled(p-.5*w,a,b))/w;}
void main(){
 // Whatever looks at its neighbours comes before the branch: lights and windows
 // meet inside one wall.
 vec3 c,n=flatNormal(ray),v=normalize(ray);float dusk=airDark.z;vec2 spot;
 // Window cells 2.6 m wide, 3.8 m a floor; past a pixel they blend to their average.
 vec2 cell=face/vec2(2.6,3.8),w=max(fwidth(cell),1e-4),part=between(cell,w,vec2(.14,.22),vec2(.86,.84));vec4 skin=surfaceAt(5,ray+cameraPosition,n,spot);
 if(face.x<0.)c=tint*mix(.8,3.,dusk)*(face.x<-2.5?smoothstep(.15,.83,cos(airState.z*3.77+tint.g*64.)):1.);
 else{
  float aa=clamp(1.5-2.5*max(w.x,w.y),0.,1.),r=hash(floor(cell)+floor(tint.rb*900.));
  float roof=step(.7,abs(n.y)),pane=part.x*part.y*(1.-roof),on=mix(.1+.5*dusk,smoothstep(.86-.5*dusk,.94-.5*dusk,r),aa);
  vec3 wall=tint*skin.b*lightOn(ray,bumped(n,skin,aa))*1.7;
  // Glass: each pane hangs a hair out of true, so the reflection breaks up.
  vec3 bent=normalize(n+aa*.015*vec3(r-.5,hash(floor(cell)+7.)-.5,.5-r)),d=reflect(v,bent);float fresnel=.12+.88*pow(1.-min(abs(dot(v,n)),1.),4.);
  vec3 glass=tint*.05+airColor(vec3(d.x,abs(d.y),d.z))*fresnel+sunTint*sunShade(ray,n)*pow(max(dot(d,sunWay),0.),60.)*1.4;
  // Recessed frames, a centre mullion and partly lowered shades. Integrate
  // the bars across a pixel and fade small details before the windows shrink.
  float detail=1.-smoothstep(.045,.18,max(w.x,w.y));
  vec2 bars=between(cell,w,vec2(.48,.69),vec2(.52,.72));
  float top=.84-.4*fract(r*19.),blind=smoothstep(.54,.83,r)*smoothstep(top-w.y,top+w.y,fract(cell.y));
  glass+=on*(1.-.68*detail*blind)*mix(vec3(1.,.58,.3),vec3(.45,.75,1.),step(.72,fract(r*13.)))*(.25+1.5*dusk)*(.6+.4*fract(r*37.));
  vec2 inset=between(cell,w,vec2(.17,.24),vec2(.83,.8));
  glass=mix(glass,wall*.34,.86*detail*max(max(bars.x,bars.y),1.-inset.x*inset.y));
  c=mix(wall,glass,pane);
 }
 gl_FragColor=vec4(haze(c,ray),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
// The same for what stands in a section and dissolves with it.
const streetFront=facade.clone();streetFront.fragmentShader=facade.fragmentShader.replace('void main(){',`void main(){\nvec3 airRay0=ray;${dissolve}`);
// GLSL: 1 along the given stretches of road, or as much as their third number says, fading over their ends.
const stretches=(list,fade=22)=>list.map(([a,b,much=1,rise])=>(much===1?'':much.toFixed(2)+'*')+`(smoothstep(${(rise?a:a-fade).toFixed(1)},${(a+(rise||fade)).toFixed(1)},along)-smoothstep(${(b-fade).toFixed(1)},${(b+fade).toFixed(1)},along))`).join('+')||'0.';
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
diffuseColor.rgb*=(1.+(.52*near+race)*streak)*(1.-(.16+.16*rush)*seam*near)*2.*skin.b*(.56+.8*cloudy)*(.73+.52*worn)*(1.-.23*polish)*(1.-.21*patched)*(1.-.38*tar)*(1.-.45*crack)*(1.-.36*smoothstep(5.6,7.,inner));
float indoor=${tunnelStretch()};openSky=1.-.93*indoor;
// Rain soaks the road and stands in its hollows.
float wet=clamp(${stretches(world.rain,55)},0.,1.)*(1.-indoor),pool=wet*smoothstep(.46,.59,cloudy+.38*(worn-.5)-.08*polish+.08*smoothstep(5.2,6.8,inner));
 // A film of water remains on raised patches, with deeper pools by the drains.
diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.45*wet),enamel*(1.-.21*wet),paint);
totalEmissiveRadiance+=paint*enamel*(.25*airDark.z+.12*indoor);
${ripples}${blowing}`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(skin.a,.42,max(.65*polish+.35*tar,.68*paint)),.3-.24*pool,wet);')
 .replace('#include <normal_fragment_maps>',`vec3 up=normalize((vec4(normal,0.)*viewMatrix).xyz);if(up.y<0.)up=-up;
vec2 rough=(skin.rg*2.-1.)*(.76-.34*polish)*(1.-.6*race)*(1.-.72*wet)*(1.-pool)/(1.+.02*length(airRay0))+rings;
normal=normalize((viewMatrix*vec4(up+vec3(rough.x,0.,rough.y)*.8,0.)).xyz);`)
 .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
// Wet asphalt draws every lamp out into a streak toward the camera.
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
