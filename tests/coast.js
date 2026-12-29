// Look straight down so the colour of the bottom dominates the reflection.
soraTest('shallow water catches light and the shore moves with the clock',({check})=>{
 if(world.id!=='test')return;
 const room=new T.Scene(),eye=new T.OrthographicCamera(-12,12,12,-12,.1,50);
 const plane=new T.Mesh(water.geometry,water.material);
 plane.rotation.copy(water.rotation);room.add(plane);
 eye.position.y=20;eye.up.set(0,0,-1);eye.lookAt(0,0,0);
 const target=new T.WebGLRenderTarget(64,64),pixels=new Uint8Array(64*64*4);
 const u=water.material.uniforms,state=air.airState.value,time=state.z,mirror=u.mirrored.value;
 const floorMap=new T.DataTexture(new Uint8Array(1),1,1,T.RedFormat);
 function sample(height,t){
  floorMap.image.data[0]=height;floorMap.needsUpdate=true;state.z=t;
  renderer.render(room,eye);renderer.readRenderTargetPixels(target,0,0,64,64,pixels);
  return pixels.filter((_,i)=>i%4===1)
 }
 try{
  u.mirrored.value=0;u.seaFloor.value=floorMap;renderer.setRenderTarget(target);
  const deep=sample(0,0),shore=sample(248,0),later=sample(248,2);
  check(shore.filter((v,i)=>v>deep[i]+15).length>shore.length*.7,'no shallows');
  check(shore.filter((v,i)=>abs(v-later[i])>10).length>shore.length*.1,'still shoreline');
  check(sample(248,0).every((v,i)=>v===shore[i]),'different wave at the same time')
 }finally{
  renderer.setRenderTarget(null);u.mirrored.value=mirror;u.seaFloor.value=seaFloor;state.z=time;
  target.dispose();floorMap.dispose()
 }
});

soraTest('Sunrise waterfalls reach the water with spray at their feet',({check})=>{
 if(!sunrise)return;
 stream(0);
 for(const [name,count] of [['waterfall',1],['falls',3],['oasis fall',1]]){
  const group=landmarks.find(g=>g.name===name),meshes=kind=>group.children.filter(o=>o.material.name===kind);
  const falls=meshes('waterfall'),spray=meshes('vapour');
  check(falls.length===count&&spray.length===count,name+' streams and spray');
  for(const mesh of falls){
   const box=new T.Box3().setFromObject(mesh);
   check(box.min.y<=water.position.y&&box.max.y>80,name+' does not span the cliff')
  }
 }
});
soraTest('the yachts of Sunrise Pass float, and its flags stand beside the road',({check})=>{
 if(world.id!=='sunrise')return;
 const m=new T.Matrix4(),v=V(),of=name=>landmarks.find(g=>g.name===name).children.filter(o=>o.isInstancedMesh);
 const boats=of('regatta');check(boats.reduce((n,o)=>n+o.count,0)>=8,'too few yachts');
 for(const o of boats)for(let i=0;i<o.count;i++){
  o.getMatrixAt(i,m);v.setFromMatrixPosition(m);
  check(terrain.ground(v.x,v.z,{}).y<-9,'a yacht on the land')
 }
 for(const o of of('cape'))for(let i=0;i<o.count;i++){
  o.getMatrixAt(i,m);v.setFromMatrixPosition(m);let near=1e9,s0=0;
  for(let s=8840;s<=9080;s+=2){const d=at(s).distanceTo(v);if(d<near){near=d;s0=s}}
  check(near>half(s0)+1,'a flag on the road at '+s0)
 }
});
