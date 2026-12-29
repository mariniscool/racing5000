// Same-direction traffic models (models.js): size, orientation, lights and the bus roof.
const vehicleSpec={hatch:[3.9,1.78,1.5],sedan:[4.7,1.84,1.45],taxi:[4.7,1.84,1.45],van:[5,2,2.25],
 pickup:[5.3,1.95,1.8],truck:[7.4,2.45,3.3],sports:[4.4,1.9,1.15],bus:[12,2.55,3.2]};
const vehicleSolid=v=>v.children.filter(o=>o.isMesh&&!o.material.transparent);
// What a flare adds to the frame: nothing while hidden.
const vehicleGlow=f=>f.visible?f.material.opacity:0;

soraTest('every vehicle type builds at its size without joining the scene',({check})=>{
 const count=()=>{let n=0;scene.traverse(()=>n++);return n},before=count();
 for(const [type,[L,W,H]] of Object.entries(vehicleSpec))for(const variant of [0,1,2,3,4,5,-1,99]){
  const v=makeVehicle(type,variant),{size}=v.userData,name=type+' '+variant;
  check(v.isGroup&&v.userData.type===type,name+' type');
  check(Math.abs(size.length-L)<=.1*L&&Math.abs(size.width-W)<=.1*W&&Math.abs(size.height-H)<=.1*H,name+' size '+JSON.stringify(size));
  const solid=vehicleSolid(v),box=new T.Box3();
  // One mesh with a plain shape for its shadow; a taxi's sign and band are two more.
  check(solid.length===(type==='taxi'?3:1),name+' in '+solid.length+' meshes');
  const {index,drawRange:{start}}=solid[0].geometry;check(index.count-start<3*11000&&start>300&&start<3*700,name+' has '+(index.count-start)/3+' triangles, '+start/3+' in its shadow');
  for(const {geometry:{index,drawRange,attributes}} of solid)for(let i=index?drawRange.start:0,n=(index||attributes.position).count,v=V();i<n;i++)box.expandByPoint(v.fromBufferAttribute(attributes.position,index?index.getX(i):i));
  // Wheels on the ground; only a taxi sign or the bus's roof units stand higher; mirrors stick out.
  check(abs(box.min.y)<.01&&box.max.y>=size.height-.02&&box.max.y<=size.height+.3,name+' height '+box.min.y.toFixed(2)+'..'+box.max.y.toFixed(2));
  check(Math.abs(box.max.z-box.min.z-size.length)<.15&&Math.abs(box.max.z+box.min.z)<.15,name+' length '+box.min.z.toFixed(2)+'..'+box.max.z.toFixed(2));
  check(box.max.x-box.min.x>=size.width-.01&&box.max.x-box.min.x<=size.width+.7,name+' width '+(box.max.x-box.min.x).toFixed(2));
 }
 check(count()===before,'a vehicle joined the scene');
});

soraTest('vehicles face -z and their lights follow lights()',({check})=>{
 for(const type of Object.keys(vehicleSpec)){
  const v=makeVehicle(type),{lights}=v.userData,flares=v.children.filter(o=>o.isSprite);
  const shown=()=>flares.filter(f=>f.visible),extra=()=>shown().filter(f=>!tails.includes(f));
  lights(false,false,false,0);
  const tails=shown(),day=tails.map(vehicleGlow);
  check(tails.length===2&&tails.every(f=>f.position.z>0&&vehicleGlow(f)>0),type+' tail lights');
  lights(false,true,false,0);
  const [left]=extra();
  lights(false,false,true,0);
  const [right]=extra();
  check(left&&right&&extra().length===1&&left!==right,type+' one blinker each side');
  check(left.position.x<0&&right.position.x>0&&left.position.z>0&&right.position.z>0,type+' blinkers at the rear, left at -x');
  check(vehicleGlow(right)>.5&&vehicleGlow(left)===0,type+' blinker opacity');
  lights(true,false,false,0);
  const stop=extra();
  check(stop.length===1&&stop[0].position.z>0&&vehicleGlow(right)===0,type+' brake light');
  check(tails.every((f,i)=>vehicleGlow(f)>day[i]),type+' brake brightens the tail lights');
  lights(false,false,false,1);
  const heads=extra(),pools=v.children.filter(o=>o.isMesh&&o.material.blending===T.AdditiveBlending);
  check(tails.every((f,i)=>vehicleGlow(f)>day[i]),type+' tail lights brighter at night');
  check(heads.length===2&&heads.every(f=>f.position.z<0),type+' headlights ahead');
  check(pools.length>0&&pools.every(p=>p.visible&&p.material.opacity>0&&p.position.z<-v.userData.size.length/2),type+' light pool ahead at night');
  lights(false,false,false,0);
  check(pools.every(p=>!p.visible)&&heads.every(f=>!f.visible),type+' no pool by day');
 }
});

soraTest('the bus roof is flat and clear down the middle',({check})=>{
 const bus=makeVehicle('bus'),{roof}=bus.userData,solid=vehicleSolid(bus);
 check(roof>=3&&roof<=3.4,'roof at '+roof);
 // Nothing stands above the roof over a 2 m by 8 m strip where the car lands.
 for(const m of solid){
  const {index,drawRange:{start},attributes:{position:p}}=m.geometry;
  for(let i=start;i<index.count;i+=3){
   const at=[0,1,2].map(j=>index.getX(i+j)),xs=at.map(j=>p.getX(j)),ys=at.map(j=>p.getY(j)),zs=at.map(j=>p.getZ(j));
   if(Math.max(...ys)>roof+.005)check(Math.max(...xs)<-1||Math.min(...xs)>1||Math.max(...zs)<-4||Math.min(...zs)>4,
    'roof clutter at x '+Math.min(...xs).toFixed(2)+' z '+Math.min(...zs).toFixed(2));
  }
 }
 // And the roof itself is there to land on.
 bus.updateMatrixWorld(true);
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 for(const x of [-1,0,1])for(const z of [-4,-2,0,2,4]){
  ray.ray.origin.set(x,9,z);
  const hit=ray.intersectObjects(solid)[0];
  check(hit&&Math.abs(hit.point.y-roof)<.01,'roof missing at '+x+','+z);
 }
});

soraTest('a vehicle shows its own shape again after it threw its shadow',({check})=>{
 for(const type of Object.keys(vehicleSpec)){
  const [m]=vehicleSolid(makeVehicle(type)),range=m.geometry.drawRange,{start}=range;
  m.onBeforeShadow();check(range.start===0&&range.count===start,type+' throws the shadow of '+range.start+'+'+range.count);
  m.onAfterShadow();check(range.start===start,type+' lost its shape')
 }
});
