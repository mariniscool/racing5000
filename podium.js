'use strict';
// The end of a cup: a quay in the harbour by night, with the first three on the steps in
// their cars, a crowd, fireworks over the city and the trophy. It is a scene of its own
// that borrows the car, the sky, the sea and the sun, as the garage does (showroom.js).
// The trophies are made here too, for the garage and the cards of cup.js.
const podium=(()=>{
 // A room of light panels that only polished metal sees.
 let glare=null;
 function studioLight(){
  if(glare)return glare;
  const room=new T.Scene(),pm=new T.PMREMGenerator(renderer);
  for(const [x,y,z,w,h,k,c] of [[-6,2,5,4,9,7,0xfff4e4],[7,2,3,2.4,9,6,0xe4ecff],[1.5,.5,9,1.1,8,5,0xffffff],[0,9,0,10,10,3.5,0xffffff],[2,1,-8,10,4,2,0xffb48a],[0,-6,0,20,20,.5,0xa890d0],[-9,0,-3,2,9,2.5,0xffd4a0]]){
   const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide,fog:false,toneMapped:false}));o.position.set(x,y,z);o.lookAt(0,0,0);room.add(o)
  }
  room.background=new T.Color(0x6a5c78);return glare=pm.fromScene(room,.02,.1,60).texture
 }
 const metals=[[0xf5b438,.16],[0xd4dbe4,.14],[0xc9773c,.2]].map(([color,roughness])=>new T.MeshPhysicalMaterial({color,roughness,metalness:1,side:T.DoubleSide,fog:false}));
 const ebony=new T.MeshPhysicalMaterial({color:0x17121f,roughness:.35,clearcoat:1,clearcoatRoughness:.08,fog:false});
 // One of the three trophies, about a metre high, in gold, silver or bronze (place 1 to 3).
 function trophy(id,place){
  const g=new T.Group(),metal=metals[place-1],put=(geo,m=metal,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o};
  const turnedOn=(pts,n=64)=>new T.LatheGeometry(new T.SplineCurve(pts.map(p=>new T.Vector2(...p))).getPoints(48),n);
  put(new T.CylinderGeometry(.2,.23,.16,48),ebony,0,.08);put(new T.CylinderGeometry(.205,.205,.018,48),metal,0,.168);
  if(id==='coast'){
   // A bowl whose rim rolls like a wave, with an ear on each side.
   const bowl=turnedOn([[.15,.17],[.05,.22],[.034,.3],[.05,.38],[.17,.46],[.255,.6],[.275,.78],[.3,.9],[.285,.9],[.25,.76],[.2,.6],[.02,.47]]),p=bowl.attributes.position;
   for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),k=clamp((p.getY(i)-.55)/.35);p.setY(i,p.getY(i)+.075*k*k*sin(3*a+.6))}
   bowl.computeVertexNormals();put(bowl);
   for(const s of [-1,1])put(new T.TubeGeometry(new T.CatmullRomCurve3([V(s*.2,.52,0),V(s*.36,.56,0),V(s*.44,.72,0),V(s*.36,.85,0),V(s*.27,.78,0)]),40,.02,12))
  }else if(id==='summit'){
   // A mountain with a road that winds up to its top.
   put(turnedOn([[.15,.17],[.06,.22],[.045,.28],[.1,.34],[.27,.38],[.275,.4],[.02,.4]]));
   const rock=new T.ConeGeometry(.26,.56,9,6).toNonIndexed(),p=rock.attributes.position,bump=(x,y,z)=>.8+.42*azure.dice(Math.round(40*x)+90*Math.round(40*z),Math.round(30*y));
   for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=y>.27||y<-.27?1:bump(x,y,z);p.setXYZ(i,x*k,y,z*k)}
   rock.computeVertexNormals();put(rock,metal,0,.68);
   const way=[];for(let i=0;i<=90;i++){const t=i/90,a=t*4.6*PI+.6,r=.315*(1-t)+.03;way.push(V(r*cos(a),.42+.5*t,r*sin(a)))}
   put(new T.TubeGeometry(new T.CatmullRomCurve3(way),200,.011,8),ebony);put(new T.OctahedronGeometry(.045),metal,0,1)
  }else{
   // The three stripes of the game, rising side by side as wings.
   put(turnedOn([[.15,.17],[.05,.21],[.035,.27],[.06,.33],[.14,.36],[.02,.37]]));
   for(let i=0;i<3;i++){
    const h=[.72,.56,.4][i],rings=44,round=28,at=[],faces=[];
    for(let j=0;j<=rings;j++)for(let k=0;k<round;k++){
     // Round at the edges, flat before and behind, and closed at both ends.
     const t=j/rings,a=2*PI*k/round,end=sqrt(max(0,1-max(abs(2*t-1)-.93,0)**2/.0049)),bow=v=>Math.sign(v)*abs(v)**.62;
     at.push(-.17+.135*i+(.16+.05*i)*t**1.9+(.052-.014*t)*bow(cos(a))*end,.35+h*t,.09*sin(2.6*t+.3)-.05+.03*bow(sin(a))*end);
     if(j<rings){const p=j*round+k,q=j*round+(k+1)%round;faces.push(p,p+round,q,q,p+round,q+round)}
    }
    const wing=new T.BufferGeometry();wing.setAttribute('position',new T.Float32BufferAttribute(at,3));wing.setIndex(faces);wing.computeVertexNormals();put(wing)
   }
  }
  return g
 }
 // Pictures of trophies for the cards, in a corner of the canvas nobody sees: the next
 // frame of the game goes over it.
 const pictures=new Map(),corner=new T.Scene(),lens=new T.PerspectiveCamera(24,1,.1,20);
 function picture(id,place){
  const key=id+place;if(pictures.has(key))return pictures.get(key);
  const o=trophy(id,place),clear=renderer.getClearColor(new T.Color()),size=renderer.getSize(new T.Vector2()),ratio=renderer.getPixelRatio();
  o.rotation.y=id==='sora'?-.3:.5;corner.add(o);corner.environment=studioLight();corner.fog=null;
  lens.position.set(0,.78,2.95);lens.lookAt(0,.52,0);
  const seen=air.airState.value.clone(),shades=air.shadeInfo.value.x,lamp=air.lampAt.value[3],beam=air.beamAt.value.w;air.airState.value.x=0;air.shadeInfo.value.x=0;air.lampAt.value[3]=0;air.beamAt.value.w=0;
  renderer.setPixelRatio(1);renderer.setSize(480,480,false);renderer.setClearColor(0x170c26,1);const exposure=renderer.toneMappingExposure;renderer.toneMappingExposure=1;renderer.render(corner,lens);renderer.toneMappingExposure=exposure;
  const {canvas}=texture(480,480,g=>g.drawImage(renderer.domElement,0,0)).source.data.getContext('2d');
  renderer.setClearColor(clear);renderer.setPixelRatio(ratio);renderer.setSize(size.x,size.y);
  air.airState.value.copy(seen);air.shadeInfo.value.x=shades;air.lampAt.value[3]=lamp;air.beamAt.value.w=beam;corner.remove(o);o.traverse(m=>m.geometry?.dispose());
  pictures.set(key,canvas.toDataURL('image/jpeg',.9));return pictures.get(key)
 }

 const stage=new T.Scene();
 const night3=flatSky({...skies.night,exposure:1.12,light:[-2.5,.62,0xfff0de,2.7],sun:[.37,-.16,0xff9a58,0],sky:[0x5a4a8c,0x1c2458,0x080c26,0x141226],glow:[0xff7ab0,.1,2],ambient:[0x7a80cc,0x5a3a60,.62],
  haze:[.0009,120],clouds:[0x5a4a88,0x141634,.3],peaks:[.55,0x232a58,0x3c3f7c,0x7c7cba],moon:[-.6,.27,1]});
 const W=5.2,D=5.8,steps=[[0,-.7,1.55],[-W-.12,0,1],[W+.12,.35,.6]],hues=[0xffc23c,0xd8e2ee,0xe08a4a];
 const lights=[[-6,7,5,0xfff0dc,9],[6,7,5,0xffe6d0,9],[0,8,-3,0xffd9a0,7],[-11,3,-4,0xf0609a,9],[11,3,-4,0x46b8ff,9],[-3,1,6,0xffb26a,4],[3,1,6,0x9a70ec,4],[0,2,-8,0xff7ac0,6]].map(([x,y,z,c,power])=>({p:V(x,y,z),c:new T.Color(c),power}));
 let env=null,screen=null,confetti=null,crowd=[],beams=[],cars=null,prize=null,blast=null;

 function build(){
  indoor=0;const {draw3d,frameAt}=showroom,{plaster,wood}=surface;
  const p=azure.pen(frameAt(0,0,0)),{box,put,face}=p,dark=0x2a2142,deck=0x4a3f66,steel=0x2c2838;
  draw3d(()=>{
   // The quay: a round floor over the water with rings of light let into it.
   put('drum',0,-4.2,0,17,8.2,17,0x3a3152,plaster);put('drum',0,-.06,0,17,.12,17,deck,plaster);
   for(const [r,c] of [[16.7,0xffa564],[11.2,0xf0609a],[10.9,0x9a70ec]])for(let i=0;i<72;i++){const a=2*PI*i/72,x=r*cos(a),z=r*sin(a);if(r<12&&z<-3)continue;box(x,.012,z,.09,.02,2*PI*r/72*.86,c,lit,-a)}
   // Bollards with lamps round it.
   for(let i=0;i<30;i++){const a=2*PI*(i+.5)/30;if(sin(a)>.55)continue;const x=16.2*cos(a),z=16.2*sin(a);put('stem',x,.5,z,.07,1,.07,steel);put('dot',x,1.08,z,.13,.13,.13,0xffd9a0,lit)}
   // The gate behind the podium: two masts and a beam that carry the screen.
   for(const s of [-1,1]){
    for(const [dx,dz] of [[-.4,-.4],[.4,-.4],[-.4,.4],[.4,.4]])box(s*9.6+dx,5.2,-6.4+dz,.13,10.4,.13,0x8a86a0);
    for(let y=.6;y<10;y+=1.1)for(const t of [-1,1])metro.rod(p,[s*9.6-.4*t,y,-6+0],[s*9.6+.4*t,y+1.1,-6],.07,0x8a86a0);
    box(s*9.6,.2,-6.4,1.6,.4,1.6,steel);box(s*8.6,5.2,-6.1,.1,8.6,.1,s<0?0xf0609a:0x46b8ff,lit)
   }
   box(0,10.4,-6.4,20.4,.9,.9,steel);box(0,9.9,-5.9,19.6,.08,.08,0xffc070,lit);for(let i=0;i<11;i++){put('drum',-8.5+1.7*i,9.8,-5.9,.2,.34,.2,0x15121c,surface.plain,0,.5);put('drum',-8.5+1.7*i,9.66,-5.82,.15,.05,.15,0xfff0dc,lit,0,.5)}
   box(0,6.35,-6.5,15.4,6.2,.3,0x100c1a)
  },false,stage);
  draw3d(()=>{
   // Three steps, a band of light under the edge of each.
   steps.forEach(([x,z,h],i)=>{
    const c=hues[i];box(x,h/2,z,W,h,D,dark,plaster);box(x,h-.02,z,W-.02,.05,D+.02,0x3c3158,plaster);box(x,h-.12,z+D/2+.02,W-.3,.07,.04,c,lit);box(x,.05,z+D/2+.02,W-.3,.05,.04,c,lit)
   });
   // The column the trophy stands on.
  put('drum',1.62,.31,3.6,.42,.62,.42,dark,plaster);put('drum',1.62,.6,3.6,.45,.05,.45,0xffc23c,lit);put('drum',1.62,.615,3.6,.43,.04,.43,0x17121f);
  // Barriers, where the crowd stands.
   for(let i=0;i<44;i++){const a=PI*(-.34+1.68*(i+.5)/44)+PI/2-PI/2;if(sin(a)>.34)continue;const x=12.6*cos(a),z=12.6*sin(a);if(z<-4.5&&abs(x)<11.5)continue;box(x,.55,z,.07,1.1,1.75,0x8a86a0,surface.plain,-a);box(x,.62,z,.09,.6,1.6,i%2?0xf0609a:0x5a48b0,surface.plain,-a)}
  },true,stage);
  // The crowd in four groups that jump each in their own time.
  for(let g=0;g<4;g++){
   const root=new T.Group();stage.add(root);crowd.push(root);
   draw3d(()=>{
    for(let k=g;k<176;k+=4){
     const side=k%8<4?-1:1,t=azure.dice(k,21),row=floor(3*azure.dice(k,22)),a=side<0?PI-(.34-1.1*t):.34-1.1*t,r=13.25+.95*row+.3*azure.dice(k,23),x=r*cos(a),z=r*sin(a);
     const q=azure.pen(frameAt(x,.0,z,Math.atan2(x,z)));azure.person(q,k+3);
     if(k%3===0){const c=[0xff5a9a,0x5ad0ff,0xffd25a,0x9affb0][k%4];q.box(.34,1.95,-.1,.05,.42,.05,c,lit);q.box(.3,1.5,-.08,.08,.5,.09,0xe8c0a0,surface.plain,0,0,-.2)}
     else if(k%7===0){const c=[0xf0609a,0xffa564,0x9a70ec][k%3];q.put('stem',.34,2.1,0,.02,1.5,.02,0xd8d4e0);q.face([.34,2.85,0],[1.2,2.75,.1],[1.15,2.3,.1],[.34,2.35,0],c,surface.plain)}
    }
   },false,root)
  }
  draw3d(()=>{
   // The city across the water, its towers higher toward the middle.
   for(let i=0;i<64;i++){
    const x=-330+660*(i+.6*azure.dice(i,1))/64,far=azure.dice(i,2),z=-215-70*far,mid=1-min(1,abs(x+20)/300),w=11+9*azure.dice(i,3),h=14+(24+88*azure.dice(i,4)**1.6)*mid,q=azure.pen(frameAt(x,-8,z,.5*azure.dice(i,5)-.25),i*7);
    const line=i%4===1?azure.oval(0,0,w/2,w/2,14):azure.oblong(-w/2,-w/2,w/2,w/2);
    q.walls(line,0,h,[0x4a4468,0x3a3f66,0x5c4a66,0x35506e][i%4],2.6,3.8);q.lid(line,h,0x201c30);if(h>58){q.box(0,h+7,0,.7,14,.7,0x2a2638);q.put('dot',0,h+14.4,0,1,1,1,0xff4a5a,lit);q.ledge(line,h-2,.7,.3,[0xff5fa8,0x46d0ff,0xffc05a][i%3],lit)}
   }
   for(let i=0;i<90;i++)box(-340+7.6*i,-6.2,-204,.5,.5,.5,i%3?0xffd9a0:0xffb070,lit);box(0,-7.4,-212,720,1.6,18,0x2c2838,surface.rock);
   azure.yacht(azure.pen(frameAt(-38,-8,-62,1.9,1)),2);azure.yacht(azure.pen(frameAt(46,-8,-84,-1.1,1.1)),5);
   metro.moored(azure.pen(frameAt(-24,-8,-40,.7,1)),1);metro.moored(azure.pen(frameAt(27,-8,-44,2.4,1)),2);metro.moored(azure.pen(frameAt(66,-8,-120,1.2,1.1)),0);metro.moored(azure.pen(frameAt(-84,-8,-128,.3,1.1)),4)
  },false,stage);
  draw3d(()=>{for(const [x,z,k,n] of [[-14.6,-6.6,.62,3],[14.8,-6.2,.66,7],[-15.6,2.6,.56,5],[15.7,3,.58,9]]){azure.palm(azure.pen(frameAt(x,0,z,n,k)),n);const q=azure.pen(frameAt(x,0,z));q.put('drum',0,.25,0,.8,.5,.8,dark,plaster)}},true,stage);
  // The number of each step.
  steps.forEach(([x,z,h],i)=>{
   const o=new T.Mesh(new T.PlaneGeometry(1.5,.75),new T.MeshBasicMaterial({transparent:true,depthWrite:false,fog:false,map:turned(texture(256,128,c=>{c.font='italic 1000 128px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(i+1,122,68)}))}));
   o.material.color.set(hues[i]).multiplyScalar(1.5);o.scale.setScalar([1.15,.92,.6][i]);o.position.set(x-(i?0:1.75),h*.53,z+D/2+.05);stage.add(o)
  });
  screen=new T.Mesh(new T.PlaneGeometry(14.8,5.55),new T.MeshBasicMaterial({fog:false}));screen.position.set(0,6.4,-6.3);stage.add(screen);
  // Beams of light that sweep the sky.
  const cone=new T.CylinderGeometry(3.4,.16,46,20,1,true).translate(0,23,0),ray=c=>new T.ShaderMaterial({...added,side:T.DoubleSide,fog:false,uniforms:{hue:{value:new T.Color(c)}},
   vertexShader:'varying float h;varying vec3 n,v;void main(){h=position.y/46.;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(p.xyz);gl_Position=projectionMatrix*p;}',
   fragmentShader:'uniform vec3 hue;varying float h;varying vec3 n,v;void main(){float edge=pow(abs(dot(normalize(n),normalize(v))),1.6);gl_FragColor=vec4(hue,.5*edge*pow(1.-h,1.5));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  [[-9.6,0xff7ab8],[9.6,0x6ac8ff],[-14,0xffc27a],[14,0xb48aff]].forEach(([x,c],i)=>{const o=new T.Mesh(cone,ray(c));o.position.set(x,i<2?10.6:.2,i<2?-6.4:-8.6);o.frustumCulled=false;o.renderOrder=3;stage.add(o);beams.push(o)});
  // Confetti, that turns over as it comes down.
  const N=620,flake=new T.InstancedBufferGeometry();flake.setIndex([0,1,2,0,2,3]);flake.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  flake.setAttribute('seed',new T.InstancedBufferAttribute(Float32Array.from({length:4*N},(_,i)=>azure.dice(i,31)),4));flake.instanceCount=N;
  confetti=new T.Mesh(flake,new T.ShaderMaterial({side:T.DoubleSide,fog:false,uniforms:{clock:skyTime},
   vertexShader:`attribute vec4 seed;uniform float clock;varying vec3 tint;varying float lit;
   mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
   void main(){
    float fall=1.1+.8*seed.w,t=clock*fall+seed.y*13.,a=clock*(2.+4.*seed.x)+6.3*seed.z;vec3 p=position*vec3(.055,.085,1.);
    p.yz=rot(a)*p.yz;lit=.55+.75*abs(cos(a));p.xz=rot(a*.6+seed.x*9.)*p.xz;
    // Nothing at first: it comes down from the gate.
    float y=11.-t+seed.y*13.;y=y>0.?y:mod(y,13.);if(y>11.)p*=0.;
    p+=vec3((seed.x-.5)*22.+.5*sin(clock*1.3+seed.z*20.),y,-5.5+15.*seed.z+.4*cos(clock+seed.x*20.));
    float k=seed.w*5.;tint=k<1.?vec3(1.,.38,.12):k<2.?vec3(.95,.1,.32):k<3.?vec3(.32,.16,.9):k<4.?vec3(1.,.66,.1):vec3(.1,.7,.75);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
   fragmentShader:'varying vec3 tint;varying float lit;void main(){gl_FragColor=vec4(tint*lit,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
  confetti.frustumCulled=false;stage.add(confetti);
  // The fireworks go into the section that is being built: here that is the stage.
  const section=group;group=stage;azure.fireworks(frameAt(-34,-52,-230));azure.fireworks(frameAt(70,-60,-240));group=section;
  stage.fog=scene.fog
 }
 // The screen over the winner: the cup, and who won it.
 function show(cup,name){
  screen.material.map?.dispose();
  screen.material.map=turned(texture(1024,384,c=>{
   const g=c.createLinearGradient(0,0,1024,384);g.addColorStop(0,'#2a1458');g.addColorStop(.55,'#8a2a78');g.addColorStop(1,'#ff8a5a');c.fillStyle=g;c.fillRect(0,0,1024,384);
   ['#ffa564','#f0609a','#9a70ec'].forEach((col,i)=>{c.fillStyle=col;c.globalAlpha=.85;c.beginPath();const x=846+58*i;c.moveTo(x+70,0);c.lineTo(x+104,0);c.lineTo(x-24,384);c.lineTo(x-58,384);c.fill()});c.globalAlpha=1;
   c.fillStyle='#ffe2a8';c.font='italic 900 60px Arial';c.textAlign='left';c.fillText(cup.name,56,104);c.fillStyle='#fff';c.font='italic 1000 168px Arial';c.fillText(name,48,268,770);c.font='italic 900 44px Arial';c.fillStyle='#ffd6ec';c.fillText('CHAMPION',58,338)
  }));
  screen.material.color.setScalar(1.15);screen.material.needsUpdate=true
 }
 // The cars of the drivers on the steps, from the shapes of a race.
 function lineUp(order){
  cars?.removeFromParent();cars=new T.Group();stage.add(cars);
  const light=rivalCar[model.id],{track,axles,radius,shade}=model.shape.fit,on=order.slice(0,3).map((i,at)=>({i,at})).filter(({i})=>i!==cups.PLAYER),n=max(1,on.length),many=manyIn(cars);
  const bodyGeo=carShape(light.body),wheelGeo=carShape(light.wheel);bodyGeo.setAttribute('braking',new T.InstancedBufferAttribute(new Float32Array(n),1));
  const skin=carSkin(rivalCar.parts),bodies=many(bodyGeo,skin,n,light.body.casts),wheels=many(wheelGeo,skin,4*n,light.wheel.casts),shades=many(new T.PlaneGeometry(3.7*shade[0],6.8*shade[1]/2.3).rotateX(-PI/2),underShade,n);
  skin.envMap=null;
  const spot=new T.Object3D(),part=new T.Object3D();spot.add(part);part.rotation.order='YXZ';
  on.forEach(({i,at},j)=>{
   const [x,y,z,turn]=placeOf(at);spot.position.set(x,y,z);spot.rotation.y=turn;part.position.set(0,0,0);part.rotation.set(0,0,0);spot.updateMatrixWorld(true);bodies.setMatrixAt(j,part.matrixWorld);bodies.setColorAt(j,new T.Color(rivals.drivers[i].color));
   part.position.y=.02;part.updateMatrixWorld(true);shades.setMatrixAt(j,part.matrixWorld);
   [-1,1].forEach((side,k)=>axles.forEach((az,m)=>{part.position.set(side*track,radius,az);part.rotation.set(0,(m?0:-.3)+(side<0?PI:0),0);part.updateMatrixWorld(true);wheels.setMatrixAt(4*j+2*k+m,part.matrixWorld)}))
  });
  cars.visible=on.length>0;for(const o of [bodies,wheels,shades])o.instanceMatrix.needsUpdate=true
 }
 // Where the car of place `at` (from 0) stands and how far it is turned: on a step, or in
 // front of them. Its nose points to the crowd.
 const placeOf=at=>{const [x,z,h]=steps[at]||[-1.7,5.3,0];return [x,h+.004,z,PI+[-.62,-.5,.55,-.8][min(at,3)]]};
 let open=false,at=0,clockNow=0,last=0,due=false,was=null;
 function light(from){
  const a=air.lampAt.value,c=air.lampHue.value;
  lights.forEach(({p,c:hue,power},i)=>{a[4*i]=p.x-from.x;a[4*i+1]=p.y-from.y;a[4*i+2]=p.z-from.z;a[4*i+3]=power;c[3*i]=hue.r;c[3*i+1]=hue.g;c[3*i+2]=hue.b});
  a[4*lights.length+3]=0;air.beamAt.value.w=0
 }
 // The eye starts low beside the winner, draws back to show all, and stays there. With
 // reduced motion it is there from the start.
 function look(){
  const t=reduceMotion?1:clamp((clockNow-.8)/6.5),k=t*t*(3-2*t),a=mix(-.6,.02,k)+(reduceMotion?0:.09*sin(max(0,clockNow-7.3)*.16)*k),r=mix(8.4,18.8,k)*max(1,1.35/camera.aspect);
  camera.up.set(0,1,0);camera.fov=mix(40,38,k);camera.position.set(r*sin(a),mix(2.5,3.1,k),-.7+r*cos(a));camera.lookAt(0,mix(2.2,2.75,k),-.7);camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 function draw(){
  skyTime.value=clockNow;showroom.park();const [x,y,z,turn]=placeOf(at);car.position.set(x,y,z);car.rotation.y=turn;
  graphics.indoors(night3);air.airState.value.set(0,1e4,clockNow,0);look();
  sky.position.copy(camera.position);
  crowd.forEach((g,i)=>g.position.y=.17*abs(sin(clockNow*(3.6+.35*i)+i*1.3))*(.6+.4*sin(clockNow*.7+i)));
  beams.forEach((b,i)=>{b.rotation.set(-.42+.16*sin(clockNow*.5+i*2),0,(i%2?-1:1)*(.3+.3*sin(clockNow*.42+i*1.4)))});
  if(prize)prize.rotation.y=.35*clockNow;
  stage.environment=graphics.level?env:null;for(const m of coats)m.envMap=graphics.level?null:env;
  light(camera.position);graphics.shade.frame();
  graphics.post.begin();renderer.render(stage,camera);graphics.post.end()
 }
 const coats=new Set();car.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial)coats.add(o.material)});
 function capture(){
  const pm=new T.PMREMGenerator(renderer),y=steps[0][2]+.9,was=camera.position.clone();
  for(const o of [car,cars,confetti,prize])o.visible=false;stage.environment=null;air.shadeInfo.value.x=0;sky.position.set(0,0,0);
  stage.position.y=-y;stage.updateMatrixWorld(true);light(V());env=pm.fromScene(stage,.012,.1,1500).texture;stage.position.y=0;stage.updateMatrixWorld(true);
  for(const o of [car,cars,confetti,prize])o.visible=true;sky.position.copy(was)
 }
 function wake(){if(open&&!due){due=true;requestAnimationFrame(frame)}}
 function frame(now){
  due=false;if(!open)return;
  const dt=min(.05,max(0,(now-last)/1000));last=now;clockNow+=dt;draw();wake()
 }
 // The crowd, a fanfare and the fireworks, on a bus of their own: a ride's is off here.
 let bus=null;
 function cheer(won){
  if(muted)return;sound();if(!audio)return;
  if(!bus){bus=audio.createGain();bus.connect(audio.destination)}
  const t=audio.currentTime+.15;bus.gain.cancelScheduledValues(0);bus.gain.setValueAtTime(1,t-.1);
  const tune=won?[[0,60,64,67],[.2,60,64,67],[.4,60,64,67],[.6,65,69,72],[1.05,64,67,72],[1.5,67,72,76,79]]:[[0,57,60,64],[.35,60,64,67],[.8,62,65,69,74]];
  for(const [at,...keys] of tune)for(const k of keys){note(k,at===tune.at(-1)[0]?2.2:.42,.055,t+at,bus);note(k-12,at===tune.at(-1)[0]?2.2:.42,.03,t+at,bus)}
  // Many voices: noise through the vowels of a shout, swelling twice.
  for(const [hz,q,amp] of [[620,1.2,.5],[1150,1.6,.34],[2500,1.1,.12]]){
   const n=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();n.buffer=fxNoise;n.loop=true;n.playbackRate.value=.8+.2*Math.random();f.type='bandpass';f.frequency.value=hz;f.Q.value=q;
   g.gain.setValueAtTime(0,t);for(const [at,k] of [[.5,1],[2.2,.55],[3.2,.95],[6,.4],[9,.0001]])g.gain.linearRampToValueAtTime(amp*k*(won?.5:.36),t+at);
   n.connect(f).connect(g).connect(bus);n.start(t);n.stop(t+9.1)
  }
  for(let i=0;i<7;i++){
   const b=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain(),s=t+1+1.15*i+.5*Math.random();b.buffer=fxNoise;f.type='lowpass';f.frequency.setValueAtTime(420,s);f.frequency.exponentialRampToValueAtTime(70,s+.8);
   g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(.55,s+.01);g.gain.exponentialRampToValueAtTime(.0001,s+1.1);b.connect(f).connect(g).connect(bus);b.start(s,Math.random());b.stop(s+1.15)
  }
 }
 // order: the numbers of all six (cups.js), from the champion down.
 function enter(cup,order){
  if(!screen)build();
  open=true;at=min(3,order.indexOf(cups.PLAYER));clockNow=0;
  show(cup,order[0]===cups.PLAYER?'YOU':rivals.drivers[order[0]].name);
  if(prize)prize.removeFromParent();
  prize=trophy(cup.id,at<3?at+1:1);for(const m of [...metals,ebony])m.envMap=studioLight();prize.scale.setScalar(1.35);prize.position.set(1.62,.636,3.6);stage.add(prize);
  lineUp(order);
  stage.add(car,sky,water,sun,ambient);was={...graphics.tune};Object.assign(graphics.tune,{shafts:0,flare:0,haze:0,near:.6,far:.5});
  graphics.indoors(night3);capture();
  volume();cheer(at===0);last=performance.now();draw();wake()
 }
 function leave(){
  if(!open)return;
  open=false;scene.add(car,sky,water,sun,ambient);Object.assign(graphics.tune,was);for(const g of tailGlow)g.visible=true;
  if(bus)bus.gain.setTargetAtTime(0,audio.currentTime,.12);
  window.draw()
 }
 return {trophy,picture,studioLight,metals,ebony,enter,leave,draw,get open(){return open},get time(){return clockNow},set time(t){clockNow=t}}
})();
