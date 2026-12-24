// What a world promises to show from afar (`sights` in worlds.js).
// Builds the sections and the land round s and returns what can stand in the way. The halls
// of the secret places overlap the road, but only show from inside.
function sightsFrom(s){
 run.s=s;run.offset=1.65;run.speed=0;draw();scene.updateMatrixWorld(true);
 const marks=scene.children.filter(o=>o.name&&(o.visible||landmarks.includes(o))),things=[...terrain.tiles.values()].map(t=>t.children[0]).filter(o=>o?.material===terrain.landMat);
 for(const g of parts)g.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.material===solid)things.push(o)});
 return {marks,things}
}
// The plan's yardstick: 50 pixels tall on a 1080p screen, inside the picture and at
// least half of it free of hills and walls. After a tunnel at once, otherwise some
// 800 m ahead, less where the way there is shorter.
soraTest('every highlight shows in time',({check})=>{
 const ray=new T.Raycaster(),eye=new T.PerspectiveCamera(57,16/9,.1,3e3);
 try{
  for(const [name,s,place] of world.sights){
   const {marks,things}=sightsFrom(s),mark=marks.find(m=>m.name===name);check(mark,'no landmark '+name);
   const box=new T.Box3().setFromObject(mark),size=box.getSize(V()),middle=box.getCenter(V());
   eye.position.copy(at(s-7.5,1.65,2.9));eye.lookAt(at(s+13,1.65,.1));eye.updateMatrixWorld();
   const near=max(1,eye.position.distanceTo(middle)-Math.hypot(size.x,size.z)/2),tall=1080*size.y/(2*near*Math.tan(57/2*PI/180));
   check(tall>=50,name+' is '+tall.toFixed(0)+' pixels tall from '+s);
   // Points all over what rises above the road there; outside the picture is hidden.
   let free=0,points=0;const p=V(),view=V(),low=min(centers[place].y,box.max.y-size.y*.6);
   for(const mesh of mark.children){
    // Some 40 points; of what stands in many places, spread over the copies: a
    // broken step doesn't hit the same corner of each.
    const a=mesh.geometry.attributes.position,all=a.count*(mesh.count||1),turned=new T.Matrix4();
    for(let i=0;i<all;i+=max(1,floor(all/40.7))){
     p.fromBufferAttribute(a,i%a.count);if(mesh.isInstancedMesh){mesh.getMatrixAt(floor(i/a.count),turned);p.applyMatrix4(turned)}
     if(p.y<low)continue;
     points++;view.copy(p).project(eye);
     if(abs(view.x)>1||abs(view.y)>1)continue;
     ray.set(eye.position,p.clone().sub(eye.position).normalize());ray.far=eye.position.distanceTo(p)-8;
     free+=!ray.intersectObjects(things,false).length
    }
   }
   check(free>=points*.5,name+' shows only '+free+' of '+points+' points from '+s)
  }
 }finally{reset();draw()}
});
// The lowest points of a landmark on either side of the road lie in the drawn land
// or in the sea. Parts that end higher up need a look: only the waterfall's foot is
// checked by itself.
soraTest('every landmark stands on the ground',({check})=>{
 if(!sunset)return;
 const ray=new T.Raycaster(),down=V(0,-1,0),v=V();
 try{
  for(const [name,,place] of world.sights){
   if(name==='Laser'||name==='Lanterns')continue;   // light, and what floats
   const {marks,things}=sightsFrom(place),mark=marks.find(m=>m.name===name),lands=things.filter(o=>o.material===terrain.landMat),sides={};
   if(name==='Waterfall')check(new T.Box3().setFromObject(mark).min.y<=-8,'the waterfall stops above the sea');
   // Copies in a list are what moves: spray, sails, lifts.
   for(const mesh of mark.children)if(!mesh.isInstancedMesh&&mesh.matrixAutoUpdate){
    const a=mesh.geometry.attributes.position;
    for(let i=0;i<a.count;i++){const p=V().fromBufferAttribute(a,i);(sides[Math.sign(toRoad(p,place,v).y)]??=[]).push(p)}
   }
   for(const side in sides){
    const low=min(...sides[side].map(p=>p.y));
    for(const p of sides[side])if(p.y<low+.5&&p.y>-8){
     ray.set(p.clone().setY(p.y+300),down);const land=ray.intersectObjects(lands,false)[0]?.point.y;
     check(land>p.y-.1,name+' floats '+(p.y-(land??-8)).toFixed(1)+' m above the ground at '+p.toArray().map(floor))
    }
   }
  }
 }finally{reset();draw()}
});
// The ships of the bay swing and sail in deep water. A material of `plant()` carries the
// name of its movement; boats under sail go 26 m to either side.
soraTest('every boat floats in the sea',({check})=>{
 if(!sunset)return;
 const m=new T.Matrix4(),p=V(),q=V(),ray=new T.Raycaster(),solid=landmarks.flatMap(g=>g.children).filter(o=>o.isMesh&&!o.isInstancedMesh);let boats=0;
 scene.updateMatrixWorld(true);
 for(const g of landmarks)for(const o of g.children){
  const moves=o.isInstancedMesh&&o.material.customProgramCacheKey().match(/swell|race/)?.[0];if(!moves)continue;
  o.geometry.computeBoundingBox();const {min:a,max:b}=o.geometry.boundingBox,far=moves==='race'?26:0;
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,m);boats++;check(abs(p.setFromMatrixPosition(m).y+8)<.6,g.name+' has a boat at '+p.y.toFixed(1)+' m');
   // Nothing stands in the way of those that sail to and fro.
   if(far){ray.set(p.set(0,1.2,-far-5).applyMatrix4(m),q.set(0,1.2,far+5).applyMatrix4(m).sub(p).normalize());ray.far=2*(far+5)*o.userData.grown;const hit=ray.intersectObjects(solid,false)[0];check(!hit,g.name+' has a boat that sails into '+hit?.object.parent.name+' at '+hit?.point.toArray().map(floor))}
   for(const x of [a.x,0,b.x])for(const z of [a.z-far,0,b.z+far]){
    p.set(.9*x,0,.9*z).applyMatrix4(m);const land=terrain.ground(p.x,p.z,{}).y;
    check(land<-8.3,g.name+' has a boat on land of '+land.toFixed(1)+' m at '+p.toArray().map(floor))
   }
  }
 }
 check(boats>99,'only '+boats+' boats')
});
