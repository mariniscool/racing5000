// The full worlds: their land and their road, and the sea behind the ridge of
// Sunrise Pass (world-sunrise.js).
// tests/sights.js looks at the highlights.
const sunrise=world.id==='sunrise';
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
soraTest('the road of a full world is free, over its land',({check})=>{
 if(!sunrise&&!sunset||practice)return;
 const ray=new T.Raycaster(),down=V(0,-1,0);
 try{
  for(let s=0;s<total;s+=300){
   const {marks,things:near}=sightsFrom(s),lands=near.filter(o=>o.material===terrain.landMat),things=lands.slice();
   for(const g of [...parts,...marks])g.traverse(o=>{if(o.isMesh&&(marks.includes(g)||!o.isInstancedMesh)){
    check(o.geometry.attributes.position.array.every(Number.isFinite),'a broken shape near '+s);if(o.material!==pavement)things.push(o)
   }});
   // The land as it is drawn, from above: below the road from verge to verge.
   for(let x=s;x<s+300;x+=6)if(![x-8,x,x+8].some(tunnel))for(const l of [-9.5-out(x,-1),-half(x),0,half(x),9.5+out(x,1)]){
    const p=at(x,l,300);ray.set(p,down);ray.far=300;
    const hit=ray.intersectObjects(lands,false)[0];check(!hit,'land '+(300-(hit?.distance||0)).toFixed(1)+' m over the road at '+x+'/'+l.toFixed(1))
   }
   // Nothing hangs in the way between the lanes, up to 5 m high.
   for(let x=s;x<s+300;x+=20)if(!ramps.some(([r])=>r>x-20&&r<x+40))for(const l of [-spread(x)*3.5,spread(x)*3.2])for(const y of [.6,1.6,4,5]){
    const a=at(x,l,y),b=at(x+20,l,y);ray.set(a,b.clone().sub(a).normalize());ray.far=a.distanceTo(b);
    const hit=ray.intersectObjects(things,false)[0];check(!hit,'something stands on the road at '+(x+(hit?.distance||0)).toFixed(0)+'/'+l.toFixed(1)+', '+y+' m high')
   }
  }
 }finally{reset();draw()}
});
soraTest('gas alone, but for going round walkers, reaches the finish of a full world',({check})=>{
 if(!sunrise&&!sunset||practice)return;
 const save=saveResult;saveResult=()=>{};let hits=0,contact=false;
 toggle();
 for(let i=0;i<30000&&mode==='drive';i++){Object.assign(keys,{KeyW:true,KeyA:false,KeyD:false},soraPassWalker());step(.01);hits+=run.contact&&!contact;contact=run.contact}
 saveResult=save;
 check(mode==='finish','ended at '+run.s.toFixed(0)+' '+crashReason);
 check(hits<=2,hits+' rail hits');
 reset();change('ready');clearInput()
});
soraTest('Azure Coast stays within the budget of a frame',({check})=>{
 if(!sunrise)return;
 const {info}=renderer,detail=landmarks.flatMap(g=>g.children).filter(o=>o.userData.detail);
 try{
  info.autoReset=false;
  for(const s of [5100,5250,5545,5640,6530,6830,6880,7260,7480,7800]){
   run.s=s;draw();info.reset();draw();const {calls,triangles}=info.render;
   check(graphics.level!==1||calls<=350&&triangles<=8e5,calls+' draws and '+triangles+' triangles at '+s)
  }
  worldDetail(0);check(detail.length>9&&detail.every(o=>!o.visible),'small things of the coast show on LOW')
 }finally{worldDetail(graphics.level);info.autoReset=true;reset();draw()}
});
