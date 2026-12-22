// Sunrise Pass (world-sunrise.js): its land, its road and the sea behind the ridge.
// tests/sights.js looks at the highlights.
const sunrise=world.id==='sunrise';
// Where the land and the roadside of the full worlds are looked at.
const spots={sunrise:[40,520,1000,2100,3000,3220,4500,4900,5300,5790,6300,6930,7600,8760],
 sunset:[40,420,900,1500,1880,2300,2560,3420,3700,3900,4200,4480,4800,5200,5380,5640,5900,6300,6660,7000,7300,7700,8000,8300,8700]}[world.id];
soraTest('the whole sea lies behind the ridge of Sunrise Pass',({check})=>{
 if(!sunrise)return;
 const ray=new T.Raycaster();let sea=0;
 try{
  const {things}=sightsFrom(4950);
  for(let j=0;j<20;j++){
   const a=angles[4950]+(j-10)*.05;ray.set(at(4950,0,3),V(sin(a),-.06,-cos(a)).normalize());ray.far=1900;
   sea+=!ray.intersectObjects(things,false).length
  }
  check(sea>=14,'the sea shows in '+sea+' of 20 directions')
 }finally{reset();draw()}
});
soraTest('the land meets the road and nothing stands on it',({check})=>{
 if(!spots||practice)return;
 const ray=new T.Raycaster(),down=V(0,-1,0),spot={};
 for(let s=0;s<total;s+=10)for(const d of [-1,1]){
  if([s-10,s,s+10].some(tunnel))continue;
  for(const l of [0,half(s),9.5+out(s,d)]){const p=at(s,d*l);terrain.ground(p.x,p.z,spot);check(spot.y<p.y-1,'land '+(spot.y-p.y).toFixed(1)+' m over the road at '+s+'/'+d*l)}
 }
 try{
  for(const s of spots){
   stream(s);scene.updateMatrixWorld(true);
   for(const g of parts)g.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh)check(o.geometry.attributes.position.array.every(Number.isFinite),'a broken shape near '+s)});
   // Nothing hangs in the way: the lane is free up to 4 m high.
   const things=[];for(const o of [...parts,...scene.children.filter(o=>o.name)])o.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh&&m.material!==pavement)things.push(m)});
   for(let x=s-20;x<s+300;x+=20)for(const l of [-spread(x)*3.5,spread(x)*3.2]){
    const a=at(x,l,1.6),b=at(x+20,l,1.6);ray.set(a,b.clone().sub(a).normalize());ray.far=a.distanceTo(b);
    if(stunt(x+10,l)||ramps.some(([r])=>r>x-20&&r<x+20))continue;
    const hit=ray.intersectObjects(things,false)[0];check(!hit,'something stands on the road at '+(x+(hit?.distance||0)).toFixed(0)+'/'+l.toFixed(1))
   }
  }
 }finally{reset();draw()}
});
soraTest('gas alone reaches the finish of a full world',({check})=>{
 if(!spots||practice)return;
 const save=saveResult;saveResult=()=>{};let hits=0,contact=false;
 toggle();
 for(let i=0;i<30000&&mode==='drive';i++){keys.KeyS=traffic.crossS()!==null&&!traffic.calm();keys.KeyW=!keys.KeyS;step(.01);hits+=run.contact&&!contact;contact=run.contact}
 saveResult=save;
 check(mode==='finish','ended at '+run.s.toFixed(0)+' '+crashReason);
 check(hits<=2,hits+' rail hits');
 reset();change('ready');clearInput()
});
