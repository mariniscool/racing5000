'use strict';
// Trees, near and far. Up close a tree is a model with a crown of a thousand cards of leaves.
// From where it would stand smaller on the screen than on its own picture it is that picture:
// two triangles that turn toward the eye, with the model as it looks from the nearest two of
// twelve sides, lit like the model itself. So a mountain full of trees costs less than one of
// them up close. The picture also throws the shadow and shows in the mirrors, whatever is near.
const forest=(()=>{
 const SIDES=12,W=128,H=192,MOST=40;
 const kinds=[],woods=[],sizes=Array.from({length:MOST},()=>new T.Vector4());
 // skins: colour and how much of a pixel is tree, ways: the way it faces there. `eye` decides
 // what is near, `reach` how many times its own height away that ends; `whole` is 1 for the
 // mirrors, which leave the models out.
 const shared={skins:{value:null},ways:{value:null},sizes:{value:sizes},rows:{value:1},eye:{value:V()},reach:{value:8},whole:{value:0}};
 // A model to stand in a forest: its row in the pictures, its height and its mean colour.
 function kind(make,k=1){
  const known=kinds.find(o=>o.make===make&&o.k===k);if(known)return known;
  const [,g]=azure.cast(make,k).find(([m])=>m===solid),{position:p,color:c,uv}=g.attributes,mean=new T.Color(0),sprays=[];let wide=0,low=0,high=0,n=0;
  for(let i=0;i<p.count;i++){
   const leafy=uv.getY(i)>=CARD,r=leafy?uv.getX(i)%1*4%1*6:0,x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(leafy&&i%3===0)sprays.push(x,y,z,r*r);
   wide=max(wide,Math.hypot(x,z)+.9*r);low=min(low,y-r);high=max(high,y+.8*r)
  }
  // How much of the sky the leaves above and beside it leave to each spray and piece of wood:
  // this is what gives a crown its depth.
  for(let i=0;i<p.count;i+=3){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),out=Math.hypot(x,z)||1,leafy=uv.getY(i)>=CARD;let shade=0;
   for(let j=0;j<sprays.length;j+=4){
    const a=sprays[j]-x,b=sprays[j+1]-y,d=sprays[j+2]-z,l=a*a+b*b+d*d,up=(a*x/out+b*1.3+d*z/out)*.6;
    if(up>0&&l>1e-4)shade+=sprays[j+3]*up/((l+sprays[j+3])*sqrt(l))
   }
   const light=sprays.length?.3+.9/(1+.24*shade):1;for(let q=i;q<i+3;q++)c.setXYZ(q,c.getX(q)*light,c.getY(q)*light,c.getZ(q)*light);
   if(leafy||uv.getX(i)===surface.crown.kind){n++;mean.r+=c.getX(i);mean.g+=c.getY(i);mean.b+=c.getZ(i)}
  }
  mean.multiplyScalar(1/max(1,n));
  const row=kinds.length,room=.02*(high-low);if(row===MOST)throw Error('forest: too many kinds of trees');
  // A giant is more than its picture for a smaller part of the way it shows, a drawn tree of
  // a few clumps for longer.
  const near=min(high,16+.22*high)*(sprays.length?1:2);sizes[row].set(wide*1.03,low-room,high+room,near);const own={make,k,g,row,mean,wide,high,near,painted:false};kinds.push(own);return own
 }

 // The pictures: every kind in a row of its own, turned a twelfth further each time.
 const targets=[null,null],part={value:0},stage=new T.Scene(),lens=new T.OrthographicCamera();
 const portrait=surfaceMaterial({fog:false,toneMapped:false});
 portrait.onBeforeCompile=shader=>{
  surfaceShader(shader);shader.uniforms.part=part;
  shader.fragmentShader='uniform float part;\n'+shader.fragmentShader.replace(dissolve,'').replace('gl_FragColor.a=min(cover,1.);','cover=min(cover,1.);gl_FragColor=vec4((part<.5?sqrt(min(diffuseColor.rgb/1.5,1.)):normal*.5+.5)*cover,cover);')
 };
 portrait.customProgramCacheKey=()=>'portrait';
 // Not before the leaves are there (materials.js).
 let ready=false;addEventListener('load',()=>ready=true);
 function paint(){
  if(!ready||!kinds.length||targets[0]&&kinds.every(o=>o.painted))return;
  if(!targets[0]||targets[0].height!==kinds.length*H)for(const i of [0,1]){
   targets[i]?.dispose();targets[i]=new T.WebGLRenderTarget(SIDES*W,kinds.length*H,{samples:4,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});targets[i].scissorTest=true;
   for(const o of kinds)o.painted=false
  }
  shared.skins.value=targets[0].texture;shared.ways.value=targets[1].texture;shared.rows.value=kinds.length;
  const {z:time}=air.airState.value;air.airState.value.z=0;
  const was=renderer.getRenderTarget(),clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();renderer.setClearColor(0,0);
  const turn=new T.Matrix4();
  for(const o of kinds)if(!o.painted){
   const {x:w,y:low,z:high}=sizes[o.row],many=new T.InstancedMesh(o.g,portrait,SIDES);
   for(let i=0;i<SIDES;i++)many.setMatrixAt(i,turn.makeRotationY(-i*2*PI/SIDES).setPosition((2*i+1-SIDES)*w,0,0));
   many.frustumCulled=false;stage.add(many);
   Object.assign(lens,{left:-SIDES*w,right:SIDES*w,bottom:low,top:high,near:0,far:4*w+20});lens.position.set(0,0,2*w+10);lens.updateProjectionMatrix();
   targets.forEach((t,i)=>{part.value=i;for(const box of [t.viewport,t.scissor])box.set(0,o.row*H,SIDES*W,H);renderer.setRenderTarget(t);renderer.render(stage,lens)});
   stage.remove(many);many.dispose();o.painted=true
  }
  renderer.setRenderTarget(was);renderer.setClearColor(clear,alpha);air.airState.value.z=time
 }

 // Where the picture stands and which two sides of the tree show. `spot` is the place and the
 // size of a tree, `look` its row, how far it is turned and whether it has a model up close.
 const stand=`${windCode}
attribute vec4 spot;attribute vec3 look;uniform vec4 sizes[${MOST}];uniform float rows;
flat varying vec3 turned;varying vec3 on;
vec3 planted(out vec3 toEye){
 vec4 size=sizes[int(look.x)];
 toEye=isOrthographic?vec3(viewMatrix[0][2],0.,viewMatrix[2][2]):cameraPosition-spot.xyz;toEye.y=0.;toEye=normalize(toEye+vec3(0.,0.,1e-5));
 float q=fract((atan(toEye.x,toEye.z)-look.y)/6.283185+1.)*${SIDES}.,side=floor(q);
 turned=vec3(side,mod(side+1.,${SIDES}.),q-side);on=vec3(.5+.5*position.x,(look.x+position.y)/rows,0.);
 vec3 p=spot.xyz+spot.w*(vec3(toEye.z,0.,-toEye.x)*position.x*size.x+vec3(0.,mix(size.y,size.z,position.y),0.));
 p.xz+=tree(spot.xz,spot.w*size.z,position.y);
 p.y-=pow(max(0.,distance(spot.xz,cameraPosition.xz)-1.5e3),2.)*2e-3;return p;
}`,sides=`flat varying vec3 turned;varying vec3 on;
vec4 seen(sampler2D pictures){return mix(texture2D(pictures,vec2((turned.x+on.x)/${SIDES}.,on.y)),texture2D(pictures,vec2((turned.y+on.x)/${SIDES}.,on.y)),turned.z);}`;
 // Two of them: far trees fade into the sky as the land under them does (terrain.js), those
 // along the road stand out of the haze like every landmark.
 const pictures=[false,true].map(lasting=>new T.ShaderMaterial({fog:false,alphaToCoverage:true,uniforms:shared,
  vertexShader:`${stand}
uniform vec3 eye;uniform float reach,whole;attribute vec3 tint;varying vec3 ray,paint;flat varying vec3 facing;flat varying float shown,deep;
void main(){
 vec3 p=planted(facing);vec4 size=sizes[int(look.x)];float away=distance(spot.xyz,eye)/(spot.w*size.w*reach);
 shown=look.z<.5||whole>.5?1.:smoothstep(.93,1.,away);deep=spot.w*size.x;paint=tint;ray=p-cameraPosition;
 gl_Position=shown>0.?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.);
}`,
  fragmentShader:`${lasting?'#define LASTING\n':''}#include <air>
${sides}
uniform sampler2D skins,ways;varying vec3 ray,paint;flat varying vec3 facing;flat varying float shown,deep;
float grain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
 vec4 skin=seen(skins);float cover=(skin.a-.42)/max(fwidth(skin.a),.08)+.5;if(cover<=0.||grain(gl_FragCoord.xy)>=shown)discard;
 vec3 c=skin.rgb/max(skin.a,.02);c*=c*1.5*paint;
 vec4 way=seen(ways);vec3 n=way.rgb/max(way.a,.02)*2.-1.;
 // The side of the crown that shows lies before the picture, which stands in its middle.
 vec3 at=ray+facing*deep*.75*max(n.z,0.);n=normalize(vec3(facing.z,0.,-facing.x)*n.x+vec3(0.,n.y,0.)+facing*n.z);
 float shade=sunShade(at,n),through=.35*max(-dot(n,sunWay),0.)+.9*pow(max(dot(normalize(ray),sunWay),0.),6.);
 vec3 light=skyOn(n)+sunTint*(max(dot(n,sunWay),0.)*shade+vec3(1.15,1.,.55)*through*mix(.35,1.,shade))+glowLight(ray,n);
 c*=light*.31831;
${lasting?' c=haze(c,ray);':` float far=length(ray);
 c=mix(c,airColor(normalize(vec3(ray.x,max(ray.y,.012*far),ray.z))),max(hazeAmount(ray*.75),smoothstep(1420.,1840.,far)));`}
 gl_FragColor=vec4(c,min(cover,1.));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`}));
 const shadow=new T.ShaderMaterial({fog:false,uniforms:shared,vertexShader:`${stand}
void main(){vec3 toEye;gl_Position=projectionMatrix*viewMatrix*vec4(planted(toEye),1.);gl_Position.z=max(gl_Position.z,-gl_Position.w);}`,
  fragmentShader:`${sides}\nuniform sampler2D skins;void main(){if(seen(skins).a<.45)discard;gl_FragColor=vec4(1.);}`});
 const card=[-1,0,0,1,0,0,1,1,0,-1,1,0];
 // Trees as [x, y, z, size, row, turned, colour], in the pictures only.
 function far(trees,lasting=false,near=0){
  const g=new T.InstancedBufferGeometry(),n=trees.length,spot=new Float32Array(n*4),look=new Float32Array(n*3),tint=new Float32Array(n*3);
  trees.forEach(([x,y,z,k,row,turned,c],i)=>{spot.set([x,y,z,k],i*4);look.set([row,turned,near],i*3);c.toArray(tint,i*3)});
  // Its own copy of the card: disposing a tile must not free a shared buffer.
  g.setAttribute('position',new T.Float32BufferAttribute(card,3));g.setIndex([0,1,2,2,3,0]);
  for(const [name,list,k] of [['spot',spot,4],['look',look,3],['tint',tint,3]])g.setAttribute(name,new T.InstancedBufferAttribute(list,k));
  g.instanceCount=n;const o=new T.Mesh(g,pictures[+lasting]);o.castShadow=true;o.customDepthMaterial=shadow;return o
 }

 // Trees along the road, in the landmark that is being built (azure.plant with `tree`):
 // models g of make(k) at `places`, a matrix each, in their own `tints`.
 function plant(make,places,{k,tints,detail}){
  const {g,row,high,wide,near:size}=kind(make,k),n=places.length,at=new Float32Array(n*4),white=new T.Color(1,1,1),colors=tints?.map(c=>new T.Color(c));g.userData={};
  const tall={value:high},close={value:size},m=moving(lasting.get(solid),'wood',`transformed.xz+=turnedBy(tree(instanceMatrix[3].xz,tall*length(instanceMatrix[0].xyz),max(transformed.y,0.)/tall),instanceMatrix);
 gone=smoothstep(.93,1.,distance(instanceMatrix[3].xyz,eye)/(length(instanceMatrix[1].xyz)*close*reach));`),build=m.onBeforeCompile;
  m.onBeforeCompile=shader=>{
   build(shader);Object.assign(shader.uniforms,{tall,close,eye:shared.eye,reach:shared.reach});
   shader.vertexShader='uniform float tall,close,reach;uniform vec3 eye;varying float gone;\n'+shader.vertexShader;
   shader.fragmentShader='varying float gone;\n'+shader.fragmentShader.replace('bool card=vKind.y>4000.;','if(grain(gl_FragCoord.xy)<gone)discard;\nbool card=vKind.y>4000.;')
  };
  const near=new T.InstancedMesh(g,m,n),trees=places.map((p,i)=>{
   const e=p.elements,size=Math.hypot(e[0],e[1],e[2]);at.set([e[12],e[13],e[14],size],i*4);
   return [e[12],e[13],e[14],size,row,Math.atan2(-e[2],e[0]),colors?.[i]||white]
  });
  if(colors)near.setColorAt(0,white);
  near.count=0;near.visible=false;near.frustumCulled=false;near.layers.set(SMALL);
  const pictures=far(trees,true,1),box=new T.Box3();for(const [x,y,z,s] of trees)box.expandByPoint(leafSpot.set(x-wide*s,y,z-wide*s)).expandByPoint(leafSpot.set(x+wide*s,y+high*s,z+wide*s));
  pictures.geometry.boundingSphere=box.getBoundingSphere(new T.Sphere());
  for(const o of [near,pictures]){o.userData.detail=detail;group.add(o)}
  woods.push({near,at,places,colors,size,wide,group})
 }
 // Every frame: the models of what is near. Behind the camera nothing is.
 const last=V(1e9,0,0),ahead=V(),faced=V();let level=-1;
 function frame(p){
  paint();
  shared.eye.value.copy(p);camera.getWorldDirection(ahead);if(level===graphics.level&&last.distanceToSquared(p)<6&&faced.dot(ahead)>.9)return;
  level=graphics.level;last.copy(p);shared.reach.value=[3.5,5,8][level];faced.copy(ahead);
  for(const {near,at,places,colors,size,wide,group} of woods){
   if(!group.visible)continue;let n=0;const far=(size*shared.reach.value)**2;
   for(let i=0;i<places.length;i++){
    const j=i*4,x=at[j]-p.x,y=at[j+1]-p.y,z=at[j+2]-p.z,k=at[j+3];
    if(x*x+y*y+z*z>far*k*k||x*ahead.x+z*ahead.z<-wide*k-9)continue;
    near.setMatrixAt(n,places[i]);if(colors)near.setColorAt(n,colors[i]);n++
   }
   near.count=n;near.visible=n>0&&(level>0||!near.userData.detail);near.instanceMatrix.needsUpdate=true;if(colors)near.instanceColor.needsUpdate=true
  }
 }
 // After the graphics card lost its pictures.
 function lost(){for(const t of targets)t?.dispose();targets.fill(null);for(const o of kinds)o.painted=false}
 return {kind,far,plant,frame,lost,whole(on){shared.whole.value=+on}}
})();
