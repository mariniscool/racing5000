// The player's cars (car.js, car-*.js): sizes, clearances, clean surfaces, lights, wheels and paint that work in a ride, and each with its own shape, driving and times.
// Runs fn in every car of the garage, or in some, and puts the coupé back.
const inCars=(fn,ids=garage.map(c=>c.id))=>{try{for(const id of ids){takeCar(id);reset();change('ready');clearInput();fn(id,model.shape.fit)}}finally{takeCar('coupe');localStorage.removeItem('sora-car');reset();change('ready');clearInput()}};
// Nose, tail, half the width, height and ground clearance, each from and to (m).
const hulls={coupe:[-2.25,-2.15,2.12,2.21,1.02,1.15,1.23,1.33,.1,.17],hatch:[-1.95,-1.8,1.8,1.98,.92,1.1,1.45,1.75,.1,.2],cabrio:[-2.26,-2.12,2.08,2.22,.84,1,1.12,1.22,.1,.2],
 rally:[-2.16,-2.04,1.95,2.08,.98,1.12,1.44,1.64,.09,.2],hyper:[-2.3,-2.18,2.18,2.3,1,1.12,1.08,1.18,.08,.2]};
const carMeshes=(root,seen=[])=>{root.traverse(o=>{if(o.isMesh&&!o.material.map&&o.geometry.attributes.color)seen.push(o)});return seen};

soraTest('every car keeps its budget, its sizes and the hull the driving uses',({check})=>inCars((id,fit)=>{
 const parts=carMeshes(car),box=new T.Box3(),wheel=new T.Box3();
 const tris=parts.reduce((n,o)=>n+o.geometry.index.count/3,0);
 check(tris>10000&&tris<=60000,id+': '+tris+' triangles');
 for(const o of carMeshes(body)){o.geometry.computeBoundingBox();box.union(o.geometry.boundingBox)}
 const {min:a,max:b}=box,say=[...a.toArray(),...b.toArray()].map(v=>v.toFixed(2)).join(' ');
 const h=hulls[id];[a.z,b.z,b.x,b.y,a.y].forEach((v,i)=>check(v>=h[2*i]&&v<=h[2*i+1],id+': size '+i+' of '+say));
 check(abs(a.x+b.x)<.02,id+': width '+say);
 check(wheels.length===4&&wheels.every(w=>abs(w.position.y-fit.radius)<.2),'four wheels');
 for(const o of carMeshes(wheels[3])){o.geometry.computeBoundingBox();wheel.union(o.geometry.boundingBox)}
 car.updateMatrixWorld(true);
 check(wheels.every(w=>{const x=car.worldToLocal(new T.Box3().setFromObject(w.userData.spokes).getCenter(V())).x;return x*w.userData.x>0&&abs(x)>fit.track+.03}),'the spokes face outward on both sides');
 check(abs(wheel.max.y-fit.radius)<.006&&abs(wheel.min.y+fit.radius)<.006&&wheel.max.x<=.15&&wheel.min.x>=-.15,id+': wheel '+[...wheel.min.toArray(),...wheel.max.toArray()].map(v=>v.toFixed(3)));
}));

soraTest('every car has clean surfaces: unit normals that agree with their triangles',({check})=>inCars(id=>{
 const p=[V(),V(),V()],n=V(),m=V(),face=V();
 for(const o of new Set(carMeshes(car).map(o=>o.geometry))){
  const {position,normal,color}=o.attributes,i=o.index;let bad=0,flat=0,loose=0;
  for(let k=0;k<normal.count;k++)if(!(abs(m.fromBufferAttribute(normal,k).length()-1)<.01)||!(color.getX(k)>=0))loose++;
  for(let k=0;k<i.count;k+=3){
   n.set(0,0,0);
   for(let j=0;j<3;j++){p[j].fromBufferAttribute(position,i.getX(k+j));n.add(m.fromBufferAttribute(normal,i.getX(k+j)))}
   face.crossVectors(p[1].sub(p[0]),p[2].sub(p[0]));
   if(face.length()<1e-9)flat++;else if(face.dot(n)<0)bad++
  }
  check(!loose&&!flat&&bad<=i.count/3*.002,id+': '+position.count+' vertices: '+loose+' bad normals, '+flat+' empty triangles, '+bad+' inside out');
 }
}));

soraTest('nothing of the body stands in the way of a wheel, also when it steers',({check})=>inCars((id,fit)=>{
 const p=V();
 for(const z of fit.axles)for(const steer of z<0?[-.55,-.3,0,.3,.55]:[0]){
  let hits=0,where='';
  for(const o of carMeshes(body)){
   const a=o.geometry.attributes.position;
   for(let k=0;k<a.count;k++){
    p.fromBufferAttribute(a,k);if(p.x<.4)continue;
    p.sub(V(fit.track,fit.radius,z)).applyAxisAngle(V(0,1,0),-steer);
    if(abs(p.x)<.13&&Math.hypot(p.y,p.z)<fit.radius+.015){hits++;where=[p.x,p.y,p.z].map(v=>v.toFixed(2)).join(' ')}
   }
  }
  check(!hits,id+': '+hits+' vertices in the wheel at z '+z+', steer '+steer+', such as '+where);
 }
}));

soraTest('wheels turn and steer, the brake stands still and the tail lights answer the pedal',({check})=>inCars(()=>{
 // From zero and for less than a full turn, which would look like standing still.
 for(const w of wheels)w.rotation.x=0;
 toggle();keys.KeyW=true;keys.KeyD=true;for(let i=0;i<20;i++)step(.01);draw();car.updateMatrixWorld(true);
 const wheel=wheels[2],brake=[];wheel.traverse(o=>{if(o.isMesh&&o.geometry===carMeshes(wheel).at(-1).geometry)brake.push(o)});
 const up=new T.Vector3(0,1,0),turned=o=>up.clone().transformDirection(o.matrixWorld);
 check(wheel.rotation.x!==0&&abs(wheel.rotation.y-wheels[3].rotation.y)>.01,'front wheel turns and steers');
 check(turned(wheel).dot(turned(body))<.999&&turned(brake[0]).dot(turned(car))>.99,'the brake spins along');
 const lamps=carMeshes(body).filter(o=>o.material===red),shine=lamps[0]?.geometry.attributes.color.array||[];
 check(lamps.length===1&&shine.some((v,i)=>i%3===0&&v>1),'the brake lights are dark');
 const calm=red.color.getHex();keys.KeyW=keys.KeyD=false;keys.KeyS=true;step(.01);draw();
 check(red.color.getHex()!==calm&&tail.every(f=>f.material.opacity===1),'brake lights');
 keys.KeyS=false;draw();check(red.color.getHex()===calm,'brake lights stay on');
}));

// A black panel isolates the reflection from the lamp's diffuse light.
soraTest('only polished panels catch a passing lamp',({check})=>{
 if(!sunset||practice)return;
 const panel=new T.PlaneGeometry(2,2),room=new T.Scene(),eye=new T.PerspectiveCamera(45,1,.1,10);
 panel.setAttribute('color',new T.BufferAttribute(new Float32Array(12),3));
 room.add(new T.Mesh(panel,teal));eye.position.z=2;
 const to=new T.WebGLRenderTarget(1,1),pixel=new Uint8Array(4),a=air.lampAt.value,c=air.lampHue.value;
 const lamps=a.slice(),hues=c.slice(),beam=air.beamAt.value.w;
 function sample(x,finish){
  paintCar(0,finish);a.set([x,0,3,6,0,0,0,0]);c.set([1,0,0]);
  renderer.render(room,eye);renderer.readRenderTargetPixels(to,0,0,1,1,pixel);return pixel[0]
 }
 try{
  air.beamAt.value.w=0;renderer.setRenderTarget(to);
  const lit=sample(0,'gloss');
  check(lit>80&&sample(6,'gloss')<lit*.1&&sample(0,'matte')<lit*.1,'lamp reflection on paint');
 }finally{
  renderer.setRenderTarget(null);to.dispose();panel.dispose();a.set(lamps);c.set(hues);air.beamAt.value.w=beam;dress()
 }
});

soraTest('new paint covers the whole car at every level, and survives a crash',({check})=>inCars(()=>{
 const was=graphics.chosen,color=teal.color.getHex();
 const painted=()=>carMeshes(body).filter(o=>o.material.color.getHex()===0xd8452e).length;
 try{
  for(const q of [0,1,2]){graphics.choose(q);paintCar(color);draw();check(!painted(),'already painted');paintCar(0xd8452e);draw();check(painted()===1,'paint at level '+q)}
  crashFX.begin('car',40);crashFX.advance(.3);crashFX.animate(run);check(!painted(),'no scorch');crashFX.stop();check(painted()===1&&car.visible,'the paint is gone after a crash')
 }finally{crashFX.stop();paintCar(color);graphics.choose(was)}
},['coupe','rally']));
soraTest('the cars can be told apart by their outline alone',({check})=>{
 if(world.id!=='test')return;
 // From the side and from behind, 2 cm to a pixel.
 const outlines={},c=Object.assign(document.createElement('canvas'),{width:512,height:100}).getContext('2d',{willReadFrequently:true});
 inCars((id,fit)=>{
  car.position.set(0,0,0);car.rotation.set(0,0,0);body.rotation.set(0,0,0);body.position.set(0,0,0);
  for(const w of wheels){w.rotation.set(0,0,0);w.position.set(w.userData.x,fit.radius,w.userData.z)}
  car.updateMatrixWorld(true);c.fillStyle='#000';c.fillRect(0,0,512,100);c.fillStyle='#fff';c.beginPath();
  const p=V();
  for(const o of carMeshes(car)){
   const {position}=o.geometry.attributes,i=o.geometry.index;
   for(const [x0,look] of [[128,p=>p.z],[384,p=>p.x]])for(let k=0;k<i.count;k++){
    p.fromBufferAttribute(position,i.getX(k)).applyMatrix4(o.matrixWorld);
    c[k%3?'lineTo':'moveTo'](x0+50*look(p),95-50*p.y)
   }
  }
  c.fill();c.strokeStyle='#fff';c.stroke();
  outlines[id]=c.getImageData(0,0,512,100).data.filter((_,i)=>i%4===0).map(v=>+(v>99))
 });
 const ids=Object.keys(outlines);
 for(const a of ids)for(const b of ids.slice(ids.indexOf(a)+1)){
  let both=0,either=0;outlines[a].forEach((v,i)=>{both+=v&outlines[b][i];either+=v|outlines[b][i]});
  check(both/either<.9,a+' and '+b+' look '+(100*both/either).toFixed(1)+'% alike')
 }
});
soraTest('another car takes the road at once and is remembered',({check})=>keepStorage(['sora-garage'],()=>{
 const button=id=>$('garageShelf').querySelector('[data-id='+id+']');
 try{
  localStorage.setItem('sora-garage','{"money":0,"cars":["hatch"]}');
  $('garageBtn').click();check($('garage').open,'the garage stays shut');
  button('hatch').click();check(button('hatch').getAttribute('aria-pressed')==='true'&&button('coupe').getAttribute('aria-pressed')==='false','the garage shows another car');
  $('garageGo').click();$('garage').dispatchEvent(new Event('close'));
  check(!$('garage').open&&mode==='ready'&&document.activeElement===$('start'),'after choosing: '+mode);
  check(model.id==='hatch'&&run.car==='hatch'&&localStorage.getItem('sora-car')==='hatch','the hatchback was not taken');
  check(teal.color.getHex()===hatch.fit.paint&&wheels.every(w=>abs(abs(w.position.x)-hatch.fit.track)<.01),'the old car is still there');
  // A crash scorches it and lets it go like the coupé.
  crashFX.begin('car',40);crashFX.advance(.3);crashFX.animate(run);crashFX.stop();draw();check(car.visible&&teal.color.getHex()===hatch.fit.paint,'after a crash');
  // A link opened it with another car; the one chosen since then stays.
  const link=location.search;
  try{
   routeParams.set('car','rally');history.replaceState(null,'','?'+routeParams);takeCar('hatch');
   check(!new URLSearchParams(location.search).has('car')&&new URLSearchParams(location.search).size===new URLSearchParams(link).size,'the link still asks for the rally car: '+location.search)
  }finally{routeParams.delete('car');history.replaceState(null,'',link||location.pathname)}
  takeCar('nonsense');check(model.id==='hatch','took a car that is not there')
 }finally{inCars(()=>{},['coupe'])}
 check(run.car==='coupe'&&wheels.every(w=>abs(abs(w.position.x)-.9)<.01),'the coupé is not back')
}));
soraTest('every car has its own times',({check})=>{
 if(practice)return;
 const all=garage.map(c=>c.id),keyOf=id=>soraBoard.key(world.board)+(id==='coupe'?'':'-'+id);
 const keys=all.flatMap(id=>['','-sectors','-daily','-line'].map(s=>keyOf(id)+s));
 keepStorage(keys,()=>{
  for(const k of keys)localStorage.removeItem(k);
  inCars(id=>{
   check(!soraBoard.best(),id+' starts with a time of another car');
   soraBoard.record({time:100+all.indexOf(id),boosts:1});soraBoard.progress({s:sectorStarts[1]??total,time:9});
   check(!!localStorage.getItem(keyOf(id))&&!!localStorage.getItem(keyOf(id)+'-sectors'),id+' is stored under another name')
  });
  inCars(id=>check(soraBoard.best()===100+all.indexOf(id),id+' shows '+soraBoard.best()));
  $('podium').click();
  for(const b of $('carTabs').children){b.click();check($('rankRows').rows.length===1&&$('rankRows').textContent.includes(clock(100+all.indexOf(b.car)))&&b.getAttribute('aria-pressed')==='true','the board of the '+b.car)}
  $('raceBoard').close()
 })
});
// Drifting through the bends earns silver, with the nitro as well SORA, in every car,
// and nobody who drifts ever crashes at full gas.
soraTest('every car finishes on every road, and its medals are as far away as the coupé\'s',({check})=>{
 if(practice)return;
 inCars(id=>{
  for(const nitro of [false,true]){
   reset();change('ready');clearInput();toggle();
   for(let i=0;i<30000&&mode==='drive'&&run.s<total-60;i++){soraKeys({nitro});step(.01)}
   check(!run.wrecks,id+' crashed '+run.wrecks+' times, drifting through every bend');
   check(mode==='drive',id+' ended in '+mode+' at '+run.s);
   const time=run.time+60/run.speed,medal=soraBoard.medal(time);
   if(world.medals)check(nitro?medal==='SORA':/^(SILVER|GOLD)/.test(medal),id+(nitro?' with nitro ':' without ')+time.toFixed(2)+' earns '+medal)
  }
 })
});
