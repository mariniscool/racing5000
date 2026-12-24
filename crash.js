'use strict';
// Reuse a single pool of meshes for the entire session.
const crashFX=(()=>{
 const root=new T.Group();scene.add(root);root.visible=false;
 const light=new T.PointLight(0xff9a38,0,17);
 // Keep the light count constant so a crash doesn't recompile lit materials.
 scene.add(light);
 const glow=flare(root,V(0,1.3,0),12,0xff8828);
 // Soft lobes share one texture. Each sprite faces the camera throughout the burst.
 const cloud=texture(128,128,c=>{
  for(let i=0;i<8;i++){
   const x=64+22*sin(i*2.4),y=64+22*cos(i*2.4);
   const g=c.createRadialGradient(x,y,0,x,y,39);
   g.addColorStop(0,'rgba(255,255,255,.92)');
   g.addColorStop(.52,'rgba(255,255,255,.53)');
   g.addColorStop(1,'rgba(255,255,255,0)');
   c.fillStyle=g;c.fillRect(0,0,128,128)
  }
 });
 const ash=new T.Color(0x917394),flame=new T.Color(0xff3206);
 const ember=new T.BoxGeometry(.046,.046,1);
 const puffs=[],bits=[];
 const tau=2*PI;
 const ease=x=>1-(1-clamp(x))**3;
 for(let i=0;i<32;i++){
  const smoke=i>=17;
  const o=new T.Sprite(new T.SpriteMaterial({map:cloud,depthWrite:false,
   blending:smoke?T.NormalBlending:T.AdditiveBlending}));
  root.add(o);
  const a=i*2.39996;
  puffs.push({o,smoke,x:sin(a),z:cos(a),delay:smoke?.24+(i%6)*.067:(i%4)*.041,
   size:.85+(i%7)*.14,lift:.82+((i*3)%11)*.19})
 }
 // One draw per colour: 68 embers of their own cost as many draw calls as the road.
 const hot=[0xff6725,0xffb03f,0xffef99].map(basic),embers=hot.map(m=>{const o=new T.InstancedMesh(ember,m,23);o.frustumCulled=false;root.add(o);return o});
 for(let i=0;i<68;i++){
  const a=i*2.39996,v=3+(i*19%29)*.32;
  bits.push({x:v*cos(a),z:v*sin(a),y:2+(i*13%19)*.44})
 }
 const bit=new T.Object3D();
 const shape=new T.Shape();
 for(let i=0;i<10;i++){
   let a=i*PI/5,r=i%2?.105:.26;
   if(i===0)shape.moveTo(0,r);else shape.lineTo(r*sin(a),r*cos(a))
 }
 shape.closePath();
 const starGeo=new T.ShapeGeometry(shape);
 const stars=[1,2].map(i=>{const o=new T.InstancedMesh(starGeo,hot[i],3);o.frustumCulled=false;root.add(o);return o});
 const charred=new T.MeshPhongMaterial({color:0x302336,specular:0x705669,side:T.DoubleSide,flatShading:true});
 // On LOW flames and embers keep their painted colours.
 root.traverse(o=>{if(o.material)o.material.toneMapped=false});
 const surfaces=[],lights=[];
 car.traverse(o=>{
  if(o.isMesh&&!o.material.transparent)surfaces.push([o,o.material]);
  if(o.isSprite||o===underglow||o.isMesh&&o.material.blending===T.AdditiveBlending)lights.push(o)
 });
 const otherBody=traffic.other;
 function scorch(on){
  for(const [o,m] of surfaces)o.material=on?charred:graphics.carMaterial(m);
  for(const o of lights)o.visible=!on
 }
 let type='',elapsed=0,level=0,bus=null,spot=null;
 function stop(){
  if(bus){bus.disconnect();bus=null}
  light.intensity=0;
  scorch(false);body.position.y=0;root.visible=false;car.visible=true;type='';spot=null;elapsed=0
 }
 function soundHit(){
  if(!audio||muted)return;
  const atTime=audio.currentTime;
  bus=audio.createGain();bus.connect(audio.destination);
  function sweep(from,to,delay,len,amp,noise){
   const t=atTime+delay,env=audio.createGain(),src=noise?audio.createBufferSource():audio.createOscillator();
   let tone=src;
   if(noise){src.buffer=fxNoise;tone=audio.createBiquadFilter();tone.type='lowpass';src.connect(tone)}
   tone.frequency.setValueAtTime(from,t);tone.frequency.exponentialRampToValueAtTime(to,t+len);
   env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(amp,t+.014);
   env.gain.exponentialRampToValueAtTime(.0001,t+len);
   tone.connect(env).connect(bus);src.start(t);src.stop(t+len+.02)
  }
  if(type!=='walker'){
   // Recorded metal and glass over the rumble; all of it made up while there is no recording.
   const real=ambience.smash(bus);
   sweep(6000,180,0,1.55,real?.4:1.1,true);sweep(145,32,0,1.13,.32);
   sweep(2300,160,.12,1.42,real?.3:.65,true)
  }else{
   sweep(165,880,0,.49,.075);sweep(880,245,.49,.81,.047);
   sweep(375,175,1.28,.21,.062)
  }
 }
 // Against a car or a walker the ride is over. After a wall (spot: where) it goes on,
 // and the smoke stays behind.
 function begin(kind,speed,at=null){
  stop();type=kind;spot=at&&{s:at.s,offset:at.offset};level=clamp(speed/handling.coupe.top,.52,1);
  root.visible=true;soundHit()
 }
 function animate(d){
  const t=elapsed,blast=type!=='walker',{s,offset}=spot??d;
  const impact=at(s+1,offset,.11);
  const walker=traffic.walker;
  if(!blast){
   const u=clamp(t/1.26);
   const lateral=traffic.crossX();
   const dest=Math.sign(lateral||1)*(half(traffic.crossS())-1.05);
   const bounce=clamp((t-1.26)/.34);
   const p=at(traffic.crossS()+u*(5+4*level),mix(lateral,dest,u),.04);
   const alpha=(lateral<0?-1:1)*tau*u;
   p.y+=4*u*(1-u)*(2.2+1.6*level)+.31*sin(PI*bounce);
   // Rotate about the waist, then settle upright.
   walker.rotation.set(0,-heading(d.s)+(traffic.direction()<0?PI:0),alpha,'YXZ');
   const pivot=V(0,.88,0);
   walker.position.copy(p).add(pivot).sub(pivot.clone().applyQuaternion(walker.quaternion));
   walker.userData.walk(3*PI*u);
   walker.children.forEach(o=>{if(o.isMesh&&o.material.transparent)o.visible=u===0||bounce>=1});
   root.position.copy(p)
  }else{
   root.position.copy(impact);
   if(!spot)scorch(t>.11);
   const roll=!spot?ease(t/.68):d.wreck?ease(t/.4)*clamp(d.wreck/.6):0;
   car.rotation.y+=roll*(spot?.7*Math.sign(offset):.33);
   car.position.y+=(spot?.25:.49)*sin(PI*clamp(t/.64));
   body.rotation.z+=roll*.14;
   body.position.y=-.095*roll;
   if(!spot)otherBody.rotation.y-=roll*.46;
   if(!spot)otherBody.position.add(V(0,0,-1).applyAxisAngle(V(0,1,0),-heading(d.s)).multiplyScalar(roll*2.7))
  }
  root.rotation.y=-heading(s);
  light.position.copy(root.position);light.position.y+=2;
  const flash=blast?clamp(1-t/.87):0;
  // A bright flash is no good for everyone: reduced motion in the system dims it.
  const bright=reduceMotion?0:1;
  light.intensity=flash*(26+119*bright);glow.visible=flash>0;glow.material.opacity=flash*(.16+.47*bright);
  for(let {o,smoke,x,z,delay,size,lift} of puffs){
   let a=(t-delay)/(smoke?3.32:.81);
   o.visible=blast&&a>0&&a<1;
   if(!o.visible)continue;
   const r=ease(a*1.65)*(smoke?1.13:1.72);
   o.position.set(x*r,.57+lift*ease(a)+(smoke?1.7*a:0),z*r);
   o.scale.setScalar(size*clamp(a*6)*(smoke?2.45+1.6*a:3.26-1.75*a));
   o.material.rotation=x*3+z*a;
   o.material.opacity=clamp((1-a)*1.58)*(smoke?.44:.42);
   o.material.color.set(smoke?0x241e30:0xfff7a9).lerp(smoke?ash:flame,clamp(a*(1.15+.62*lift)-.16*size));
   if(!smoke)o.material.color.multiplyScalar(1+(graphics.look.fire-1)*bright*(1-min(1,1.5*a)))
  }
  for(const o of embers){o.count=0;o.visible=blast&&t<1.38;o.instanceMatrix.needsUpdate=true}
  if(blast&&t<1.38)bits.forEach(({x,y,z},i)=>{
   const h=.68+y*t-8.6*t*t,o=embers[i%3];if(h<=0)return;
   bit.position.set(x*t,h,z*t);bit.lookAt(V(x,y-17*t,z).add(bit.position));bit.scale.set(1,1,.66*clamp(1.38-t));bit.updateMatrix();
   o.setMatrixAt(o.count++,bit.matrix)
  });
  for(const o of stars){o.visible=t<1.95;o.instanceMatrix.needsUpdate=true}
  for(let i=0;i<6;i++){
   const a=t*5+i*tau/6,r=3.4*ease(t/.51);
   if(blast)bit.position.set(r*cos(a),2.8+.65*sin(2*a),r*sin(a));
   else bit.position.set(1.04*cos(a),2.18+.23*sin(a),.73*sin(a));
   bit.rotation.set(0,0,t*4+i);bit.scale.setScalar(clamp((1.95-t)*3));bit.updateMatrix();stars[i%2].setMatrixAt(i>>1,bit.matrix)
  }
 }
 function advance(dt){
  elapsed=min(2.62,elapsed+dt);
  if(spot&&elapsed===2.62)stop();
  return elapsed<2.62
 }
 return {root,begin,stop,animate,advance,get age(){return elapsed},get wall(){return !!spot},mute(){if(bus)bus.gain.value=0}}
})();
