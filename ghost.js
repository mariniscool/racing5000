'use strict';
// The ghost: the best ride on this road in this car, driving along as a car of light. It
// only looks at the trace of that ride (trail.js) and the clock, touches nothing and never
// feeds back into a ride. That of a friend (challenge.js) has the colour of their paint and
// their name over it. Not in a race, chase, drift run, cup or practice. In the last ride
// of the story the same car of light is who you race (`light` in rivals.js), and it leaves
// its line behind on the road.
const ghost=(()=>{
 const option=$('ghostSetting'),{stride}=bestLine;
 try{option.checked=localStorage.getItem('sora-ghost')!=='0'}catch{option.checked=true}
 option.disabled=practice;
 option.onchange=()=>{try{localStorage.setItem('sora-ghost',option.checked?'1':'0')}catch{}};
 // When it passed each sample (s). A tap on the rail costs half a second at once on the
 // clock: the ghost loses that bit by bit over the next 80 m instead of standing still.
 // The rest of the noise is rounding, and would show as a tremble beside the player.
 let known=null,times=[];
 function clockOf(a){
  const n=a.length/3,raw=Array.from({length:n},(_,i)=>a[3*i]/100),lag=new Float32Array(n);
  for(let i=2;i<n-1;i++){
   const step=raw[i]-raw[i-1],usual=min(raw[i-1]-raw[i-2],raw[i+1]-raw[i]);
   if(step-usual>.45&&step-usual<.55)for(let k=0;k<20&&i+k<n-1;k++)lag[i+k]+=.5*(1-(k+1)/21)
  }
  // Where it turned onto another road the metres don't match, and nor does the step in time.
  const even=raw.map((t,i)=>t-lag[i]);
  return even.map((t,i)=>i<2||i>n-3||even[i+1]-even[i-1]>.4||bestLine.wayAt(i-1)!==bestLine.wayAt(i+1)?t:(even[i-1]+2*t+even[i+1])/4)
 }
 // Where it is at a time: distance, place on the road, height, how far it slides and its nitro.
 // from and to: the roads of the samples before and after it, a secret place or null.
 const now={s:0,speed:0,offset:0,y:0,yaw:0,power:0,gone:false,from:null,to:null,f:0};
 function find(t){
  const {ride}=bestLine;if(!ride)return null;
  const a=ride.samples,m=ride.moves,last=a.length/3-1;
  if(known!==a){known=a;times=clockOf(a)}
  let lo=0,hi=last;while(hi-lo>1){const i=(lo+hi)>>1;if(times[i]<=t)lo=i;else hi=i}
  const f=clamp((t-times[lo])/max(1e-4,times[hi]-times[lo])),here=bestLine.wayAt(lo),hold=lo,pick=(from,k,at,scale)=>{
   // A curve through four samples, so it glides from one to the next. Offsets only go
   // together on one road.
   const v=i=>{i=clamp(i,0,last);return from[k*(at===1&&k===3&&bestLine.wayAt(i)!==here?hold:i)+at]/scale},p=v(lo-1),q=v(lo),r=v(hi),w=v(hi+1);
   return q+.5*f*(r-p+f*(2*p-5*q+4*r-w+f*(3*(q-r)+w-p)))
  };
  const own=pick(a,3,1,100);now.from=here;now.to=bestLine.wayAt(hi);now.f=f;now.offset=own;now.next=a[3*hi+1]/100;
  now.speed=stride/max(1e-3,times[hi]-times[lo]);
  now.s=stride*(lo+f);now.y=max(0,pick(a,3,2,100));
  now.yaw=m?pick(m,2,0,100):0;now.power=m?clamp(pick(m,2,1,9)):0;
  // Past the finish it rolls on and fades.
  now.gone=t>times[last];if(now.gone)now.s=min(total+90,total+30*(1-exp(-1.6*(t-times[last]))));
  return now
 }
 // A car of light: bright where its sides turn away from the eye, clear where you look straight
 // at it. First its depth alone, so only the nearest side shows.
 const tint=new T.Color(0x7dffe6),uniforms={hue:{value:tint},shown:{value:1},seconds:skyTime,day:{value:1}};
 const code={uniforms,transparent:true,vertexShader:`#include <air>
  attribute float part;varying vec3 n,ray;varying float y;flat varying float own;
  void main(){
   mat4 place=modelMatrix;
   #ifdef USE_INSTANCING
   place=place*instanceMatrix;
   #endif
   vec4 p=place*vec4(position,1.);ray=p.xyz-cameraPosition;n=mat3(place)*normal;y=position.y;own=part;
   gl_Position=projectionMatrix*viewMatrix*p;
  }`,fragmentShader:`#include <air>
  uniform vec3 hue;uniform float shown,seconds,day;varying vec3 n,ray;varying float y;flat varying float own;
  void main(){
   float rim=pow(1.-abs(dot(normalize(n),normalize(ray))),2.2),bar=.5+.5*sin(y*46.-seconds*5.);
   vec3 c=hue*(.55+2.1*rim+.16*bar)*mix(.75,1.35,day);float a=.2+.75*rim+.07*bar;
   // The lamps at the back burn red, as on any car ahead.
   if(own==STOP){c=vec3(1.7,.03,.12);a=1.;}
   gl_FragColor=vec4(haze(c,ray),a*shown);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`.replace('STOP',rivalCar.parts.indexOf('stop')+'.')};
 const depth=new T.ShaderMaterial({...code,colorWrite:false}),light=new T.ShaderMaterial({...code,depthWrite:false});
 const root=new T.Group(),frame=new T.Group();root.rotation.order=frame.rotation.order='YXZ';root.visible=false;root.name='ghost';root.add(frame);scene.add(root);
 const bodies=[depth,light].map((m,i)=>{const o=new T.Mesh(cube,m);o.renderOrder=2+i;o.frustumCulled=false;frame.add(o);return o});
 const wheels=[depth,light].map((m,i)=>{const o=new T.InstancedMesh(cube,m,4);o.renderOrder=2+i;o.frustumCulled=false;root.add(o);return o});
 const fire=flame.clone();fire.uniforms={power:{value:0},burst:{value:.3},seconds:skyTime,heat:blaze.heat};
 const jets=[-1,1].map(()=>{const o=new T.Mesh(flameGeo,fire);o.renderOrder=4;o.frustumCulled=false;frame.add(o);return o});
 const embers=[-1,1].map(()=>flare(frame,V(),1.1,0xff1146));
 // Its light on the road, which also shows where it is behind a crest.
 const pool=new T.Mesh(new T.PlaneGeometry(5.4,8).rotateX(-PI/2),new T.MeshBasicMaterial({map:spriteTex,color:tint,...added}));root.add(pool);
 let fit;
 onCar(()=>{
  const own=rivalCar[model.id];fit=model.shape.fit;
  if(bodies[0].geometry!==cube){bodies[0].geometry.dispose();wheels[0].geometry.dispose()}
  const body=carShape(own.body),wheel=carShape(own.wheel);
  for(const o of bodies)o.geometry=body;for(const o of wheels)o.geometry=wheel;
  embers.forEach((o,i)=>o.position.set((2*i-1)*model.shape.tail[0],model.shape.tail[1],model.shape.tail[2]+.05));
  jets.forEach((o,i)=>o.position.set((2*i-1)*fit.pipes[0],fit.pipes[1],fit.pipes[2]+.08))
 });
 const spin=new T.Object3D(),place=V();spin.rotation.order='YXZ';
 // The line it leaves: the last places it was, a step apart, as a ribbon that fades.
 const N=64,STEP=1.7,line=[],geo=new T.BufferGeometry(),spots=new T.BufferAttribute(new Float32Array(6*N),3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',spots);geo.setAttribute('where',new T.BufferAttribute(new Float32Array(Array.from({length:2*N},(_,i)=>[i%2?1:-1,(i>>1)/(N-1)]).flat()),2));geo.setIndex(Array.from({length:N-1},(_,i)=>[0,1,2,2,1,3].map(k=>2*i+k)).flat());
 const ribbon=new T.Mesh(geo,new T.ShaderMaterial({...added,side:T.DoubleSide,uniforms,vertexShader:`#include <air>
  attribute vec2 where;varying vec2 at;varying vec3 ray;void main(){at=where;ray=position-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);gl_Position.z-=.0006*gl_Position.w;}`,fragmentShader:`#include <air>
  uniform vec3 hue;uniform float shown,seconds;varying vec2 at;varying vec3 ray;
  void main(){float side=abs(at.x),edge=smoothstep(1.,.86,side)*smoothstep(.62,.86,side),a=(.2*(1.-side)+.75*edge)*pow(1.-at.y,1.4)*smoothstep(0.,.05,at.y)*(.8+.2*sin(at.y*90.+seconds*14.));
   gl_FragColor=vec4(hue*1.5,a*shown*(1.-hazeAmount(ray)));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));
 ribbon.frustumCulled=false;ribbon.renderOrder=1;ribbon.visible=false;scene.add(ribbon);
 function leave({s,offset,y}){
  if(line.length&&s<line[0][0]-1)line.length=0;
  if(!line.length||s-line[0][0]>=STEP)line.unshift([s,offset,y]);
  line.length=min(line.length,N-1);
  const p=[[s,offset,y],...line];ribbon.visible=root.visible&&line.length>2;if(!ribbon.visible)return;
  for(let i=0;i<N;i++){const [s,l,h]=p[min(i,p.length-1)];for(const d of [0,1]){const q=at(s,l+(d-.5)*1.9,h+.06);spots.setXYZ(2*i+d,q.x,q.y,q.z)}}
  spots.needsUpdate=true
 }
 // A friend's ghost: the light of their paint, strong whatever it is, and their name on a sign that
 // stays as large to read further off.
 const sign=new T.Sprite(new T.SpriteMaterial({depthWrite:false,toneMapped:false}));sign.visible=false;sign.renderOrder=5;sign.center.set(.5,0);scene.add(sign);
 let wide=1;
 function meet(){
  const {line}=challenge;tint.set(0x7dffe6);sign.material.map?.dispose();sign.material.map=null;
  if(line){
   const c=tint.set(line.look.paint.color??model.shape.fit.paint).getHSL({});tint.setHSL(c.h,c.s<.12?c.s:max(.9,c.s),.55);
   const font='italic 900 84px Pass,Arial',text=line.name.toUpperCase(),pen=document.createElement('canvas').getContext('2d');pen.font=font;const w=Math.ceil(pen.measureText(text).width)+92;wide=w/150;
   sign.material.map=turned(texture(w,150,c=>{
    c.transform(1,0,-.194,1,29,0);c.fillStyle='#170c26';c.fillRect(0,0,w-29,122);c.fillStyle='#'+tint.getHexString();c.fillRect(0,128,w-29,18);
    c.fillStyle='#fff6e8';c.setTransform(1,0,0,1,0,0);c.font=font;c.fillText(text,46,91)
   }))
  }
  sign.material.needsUpdate=true;pool.material.color.copy(tint);if(line)graphics.compile(sign)
 }
 // Who you race, if it is only light, in the words of find().
 const rider={root:new T.Group(),reset(){line.length=0},tick(){},draw(){},sound(){}};
 const raced=()=>{if(!race.level||!rivals.duel?.light)return null;const {d,pose}=rivals.field[0];return {s:d.s,offset:d.offset,y:d.y,yaw:pose.yaw,power:clamp(max(d.boost,d.pad)/.35),from:null,to:null,gone:false,open:world.gate?.open??1}};
 function draw(){
  ribbon.visible=sign.visible=false;
  // Whoever watches the ride of a friend sees the car itself.
  const other=raced(),friend=challenge.line,g=other?other:(option.checked||friend)&&!(replay.on&&replay.tape===challenge.ride)&&!practice&&!contest().level&&(mode==='drive'||mode==='pause'||mode==='finish'&&outro<1)&&run.time>0?find(run.time+2.19*outro):null;
  root.visible=!!g;if(!g)return;
  const {s,offset,y,yaw,from,to}=g,far=air.airState.value.y;
  // On another road than the player it is behind rock, but for the mouth of the way in.
  if(from!==detour&&[from,detour].some(p=>p&&s>p.sill-6&&s<p.to)){root.visible=false;return}
  let aim,tip,bank,floorAt,bend;
  const stand=(way,s,l)=>along(way,()=>{aim=heading(s);bank=lean(s);tip=Math.atan((at(s+2,l).y-at(s-2,l).y)/4);floorAt=stunt(s,l);bend=turn(clamp(s,0,total));return at(s,l,.03+y)});
  if(from===to)place.copy(stand(from,s,offset));
  else{
   // From one road onto the other in a straight line.
   const {stride}=bestLine,s0=stride*floor(s/stride);place.copy(stand(from,s0,offset)).lerp(stand(to,s0+stride,g.next),g.f)
  }
  // It thins out near the player's car, more so near the lens: whoever drives through it
  // must see the road. A friend stays as clear right beside you. Far off it goes where the road does.
  const near=place.distanceTo(car.position),beside=friend&&!other?smoothstep(1.2,2.4,abs(offset-run.offset)):0,shown=mix(other?.45:.16,1,max(smoothstep(2.4,9,near),beside))*smoothstep(3.5,9,place.distanceTo(camera.position))*(1-smoothstep(.75*far,.97*far,s-run.s))*(g.gone?exp(-2.2*(run.time+2.19*outro-times.at(-1))):1)*(other?other.open:smoothstep(0,1.2,run.time));
  root.visible=shown>.01&&s>run.s-(scenes.on||roaming()?99:14);if(!root.visible)return;
  uniforms.shown.value=shown;uniforms.day.value=1-night.value;
  root.position.copy(place);root.rotation.set(tip,-aim,-bank);
  if(friend&&!other){
   const far=place.distanceTo(camera.position),h=clamp(.034*far,.3,5);
   sign.visible=true;sign.position.copy(place).y+=1.55+.012*far;sign.scale.set(h*wide,h,1);sign.material.opacity=smoothstep(.1,.5,shown)
  }
  frame.rotation.y=-yaw;fire.uniforms.power.value=g.power*shown;for(const o of jets)o.visible=g.power>.05;for(const o of embers)o.material.opacity=.6*shown;
  const lift=max(0,y-floorAt);pool.position.y=.05-lift;pool.material.opacity=.34*shown/(1+.4*lift);
  let i=0;
  for(const side of [-1,1])fit.axles.forEach((z,n)=>{
   const x=side*fit.track;
   spin.position.set(x*cos(yaw)-z*sin(yaw),fit.radius,z*cos(yaw)+x*sin(yaw));
   spin.rotation.set(-side*(s/fit.radius%(2*PI)),-yaw-(n?0:clamp(.3*bend-.9*yaw,-.5,.5))+(side<0?PI:0),0);spin.updateMatrix();
   for(const o of wheels)o.setMatrixAt(i,spin.matrix);i++
  });
  for(const o of wheels)o.instanceMatrix.needsUpdate=true;
  if(other)leave(g)
 }
 return {draw,find,meet,root,rider,sign,option,get on(){return (option.checked||!!challenge.line)&&!practice}}
})();
