// The player's car (car.js, car-coupe.js): sizes, clearances, clean surfaces, and lights, wheels and paint that work in a ride.
const carMeshes=(root,seen=[])=>{root.traverse(o=>{if(o.isMesh&&!o.material.map&&o.geometry.attributes.color)seen.push(o)});return seen};

soraTest('the coupé keeps its budget, its sizes and the hull the driving uses',({check})=>{
 const parts=carMeshes(car),box=new T.Box3(),wheel=new T.Box3();
 const tris=parts.reduce((n,o)=>n+o.geometry.index.count/3,0);
 check(tris>10000&&tris<=60000,tris+' triangles');
 for(const o of carMeshes(body)){o.geometry.computeBoundingBox();box.union(o.geometry.boundingBox)}
 const {min:a,max:b}=box,say=[...a.toArray(),...b.toArray()].map(v=>v.toFixed(2)).join(' ');
 check(a.z>=-2.25&&a.z<=-2.15&&b.z>=2.12&&b.z<=2.21,'length '+say);
 check(b.x>=1.02&&b.x<=1.15&&abs(a.x+b.x)<.01,'width '+say);
 check(b.y>=1.23&&b.y<=1.33&&a.y>=.1&&a.y<=.17,'height '+say);
 check(wheels.length===4&&wheels.every(w=>abs(w.position.y-.36)<.2),'four wheels');
 for(const o of carMeshes(wheels[3])){o.geometry.computeBoundingBox();wheel.union(o.geometry.boundingBox)}
 car.updateMatrixWorld(true);
 check(wheels.every(w=>{const x=car.worldToLocal(new T.Box3().setFromObject(w.userData.spokes).getCenter(V())).x;return x*w.userData.x>0&&abs(x)>.93}),'the spokes face outward on both sides');
 check(abs(wheel.max.y-.36)<.006&&abs(wheel.min.y+.36)<.006&&wheel.max.x<=.15&&wheel.min.x>=-.15,'wheel '+[...wheel.min.toArray(),...wheel.max.toArray()].map(v=>v.toFixed(3)));
});

soraTest('the coupé has clean surfaces: unit normals that agree with their triangles',({check})=>{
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
  check(!loose&&!flat&&bad<=i.count/3*.002,position.count+' vertices: '+loose+' bad normals, '+flat+' empty triangles, '+bad+' inside out');
 }
});

soraTest('nothing of the body stands in the way of a wheel, also when it steers',({check})=>{
 const p=V();
 for(const z of [-1.4,1.37])for(const steer of z<0?[-.55,-.3,0,.3,.55]:[0]){
  let hits=0,where='';
  for(const o of carMeshes(body)){
   const a=o.geometry.attributes.position;
   for(let k=0;k<a.count;k++){
    p.fromBufferAttribute(a,k);if(p.x<.4)continue;
    p.sub(V(.9,.36,z)).applyAxisAngle(V(0,1,0),-steer);
    if(abs(p.x)<.14&&Math.hypot(p.y,p.z)<.375){hits++;where=[p.x,p.y,p.z].map(v=>v.toFixed(2)).join(' ')}
   }
  }
  check(!hits,hits+' vertices in the wheel at z '+z+', steer '+steer+', such as '+where);
 }
});

soraTest('wheels turn and steer, the brake stands still and the tail lights answer the pedal',({check})=>{
 toggle();keys.KeyW=true;keys.KeyD=true;for(let i=0;i<40;i++)step(.01);draw();car.updateMatrixWorld(true);
 const wheel=wheels[2],brake=[];wheel.traverse(o=>{if(o.isMesh&&o.geometry===carMeshes(wheel).at(-1).geometry)brake.push(o)});
 const up=new T.Vector3(0,1,0),turned=o=>up.clone().transformDirection(o.matrixWorld);
 check(wheel.rotation.x!==0&&abs(wheel.rotation.y-wheels[3].rotation.y)>.01,'front wheel turns and steers');
 check(turned(wheel).dot(turned(body))<.999&&turned(brake[0]).dot(turned(car))>.99,'the brake spins along');
 const lamps=carMeshes(body).filter(o=>o.material===red),shine=lamps[0]?.geometry.attributes.color.array||[];
 check(lamps.length===1&&shine.some((v,i)=>i%3===0&&v>1),'the brake lights are dark');
 const calm=red.color.getHex();keys.KeyW=keys.KeyD=false;keys.KeyS=true;step(.01);draw();
 check(red.color.getHex()!==calm&&tail.every(f=>f.material.opacity===1),'brake lights');
 keys.KeyS=false;draw();check(red.color.getHex()===calm,'brake lights stay on');
});

soraTest('new paint covers the whole car at every level, and survives a crash',({check})=>{
 const was=graphics.chosen,color=teal.color.getHex();
 const painted=()=>carMeshes(body).filter(o=>o.material.color.getHex()===0xd8452e).length;
 try{
  for(const q of [0,1,2]){graphics.choose(q);paintCar(color);draw();check(!painted(),'already painted');paintCar(0xd8452e);draw();check(painted()===1,'paint at level '+q)}
  crashFX.begin('car',40);crashFX.advance(.3);crashFX.animate(run);check(!painted(),'no scorch');crashFX.stop();check(painted()===1&&car.visible,'the paint is gone after a crash')
 }finally{crashFX.stop();paintCar(color);graphics.choose(was)}
});
