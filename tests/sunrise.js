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
    const a=at(x,l,y),b=at(x+20,l,y);ray.set(a,b.clone().sub(a).normalize());ray.far=a.distanceTo(b)-.01;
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
 check(run.wrecks>2&&hits-run.wrecks<=4,run.wrecks+' crashes and '+(hits-run.wrecks)+' rail hits');
 reset();change('ready');clearInput()
});
soraTest('a full world stays within the budget of a frame',({check})=>{
 if(!sunrise&&!sunset||practice)return;
 const was=graphics.chosen,{info}=renderer,detail=landmarks.flatMap(g=>g.children).filter(o=>o.userData.detail);
 try{
  info.autoReset=false;
  for(const s of sunset?[10,250,810,1130,1420,2700,3720,4000,4320,4480,5700,5990,6190,6310,6590,7310,7710,8310,8760]:[0,60,110,170,260,500,780,1020,1260,1370,1600,1780,1900,2060,2180,2420,2660,3040,3290,3790,4060,4330,4760,5100,5250,5545,5640,6530,6830,6880,7260,7480,7800]){
   run.s=s;draw();info.reset();draw();const {calls,triangles}=info.render;
   check(graphics.level!==1||calls<=350&&triangles<=8e5,calls+' draws and '+triangles+' triangles at '+s)
  }
  // The first moments of a crash, where the most is drawn already.
  if(sunset){
   graphics.choose(1);run.s=6190;draw();crashFX.begin('car',40);crashing=true;mode='crash';crashFX.advance(.5);draw();info.reset();draw();
   check(info.render.calls<=350,'a crash takes '+info.render.calls+' draws');crashFX.stop();crashing=false;mode='ready'
  }
  graphics.choose(0);draw();check(detail.length>9&&detail.every(o=>!o.visible),'small things show on LOW')
 }finally{graphics.choose(was);info.autoReset=true;reset();draw()}
});
// Landmarks that are out of sight are not drawn (`seen` in landmark()): where they
// come and go, the picture must be the same with and without them.
soraTest('what is left out behind the car is out of the picture',({check})=>{
 if(!sunset||practice)return;
 const {aspect}=camera,{render}=graphics,m=new T.Matrix4(),view=new T.Frustum(),ball=new T.Sphere(V(),6);
 const groves=landmarks.flatMap(g=>g.children).filter(o=>o.userData.left);let gone=0;
 try{
  // From both edges of the road on a wide screen; only the camera counts, so nothing is drawn.
  camera.aspect=2.37;graphics.render=()=>{};
  for(let s=100;s<total-5;s+=10)for(const side of [-1,1]){
   run.s=s;run.offset=3.6*side;run.follow=2.4*side;run.surge=1;draw();camera.updateMatrixWorld();view.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   for(const o of groves)if(o.parent.visible)for(let i=o.userData.left();i<o.instanceMatrix.count;i++){o.getMatrixAt(i,m);ball.center.setFromMatrixPosition(m).y+=6;gone++;check(!view.intersectsSphere(ball),o.parent.name+' lacks something in sight at '+s)}
  }
  check(gone>1e4,'only '+gone+' left out')
 }finally{camera.aspect=aspect;graphics.render=render;reset();draw()}
});
soraTest('no landmark comes or goes in sight',({check})=>{
 if(!sunrise&&!sunset||practice)return;
 const flat=document.createElement('canvas'),c=flat.getContext('2d',{willReadFrequently:true}),w=flat.width=480,h=flat.height=270;
 const picture=()=>{draw();c.drawImage(renderer.domElement,0,0,w,h);return c.getImageData(0,0,w,h).data};
 try{
  for(const edge of new Set(landmarks.flatMap(g=>g.userData.seen).filter(s=>abs(s)<total))){
   const s=Math.ceil(edge/64)*64-32;run.s=s;run.offset=1.65;run.speed=0;draw();
   const some=landmarks.filter(g=>g.userData.seen.includes(edge)),show=on=>some.forEach(g=>g.visible=on);
   show(false);const a=picture();show(true);const b=picture();let off=0;
   for(let i=0;i<a.length;i+=4)off+=abs(a[i]-b[i])+abs(a[i+1]-b[i+1])+abs(a[i+2]-b[i+2])>24;
   check(off<4,off+' pixels change at '+s+' where landmarks change at '+edge);lastSection=null
  }
 }finally{reset();draw()}
});
// The mountains of terrain.js rose through the lake when Mist Valley moved to other
// land: lake() then plants nothing and says nothing.
soraTest('the lake of Mist Valley holds water',({check})=>{
 if(!sunrise)return;
 let lilies=0;landmarks.find(g=>g.name==='lake').traverse(o=>lilies+=o.isInstancedMesh?o.count:0);
 check(lilies>60,'only '+lilies+' water lilies: the lake is dry')
});
