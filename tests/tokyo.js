// Look along the river from the middle of the bridge. Neither a terrain tile
// nor a block of the skyline may fill the channel beside the player.
soraTest('Tokyo has open water between two banks',({check})=>{
 if(world.id!=='tokyo')return;
 const s=5848,origin=centers[s],axis=V(sin(angles[s]),0,-cos(angles[s])),v=V();
 for(const x of [-800,-300,-64,64,300,800]){
  const ground=z=>{const p=at(s,x).addScaledVector(axis,z);return terrain.ground(p.x,p.z,{}).y};
  for(let z=-420;z<=560;z+=70)check(ground(z)<water.position.y-5,'land in the river at '+[x,z]);
  check(ground(-640)>water.position.y&&ground(810)>water.position.y,'missing bank at '+x)
 }
 let farBank=false;
 for(const g of landmarks)if(g.name.startsWith('Skyline ')||g.name==='Riverside'){
  for(const o of g.children){
   const a=o.geometry.attributes.position;
   for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i);if(v.y<30)continue;
    const z=v.sub(origin).dot(axis);
    if(z>700)farBank=true;
    if(z>-510&&z<690)throw Error('building over open water in '+g.name+' at '+Math.round(z))
   }
  }
 }
 check(farBank,'empty far bank')
});

soraTest('Tokyo builds from drizzle to a storm without a dry gap',({check})=>{
 if(world.id!=='tokyo')return;
 const rain=s=>showerFX.amid(world.rain,s),storm=s=>showerFX.amid(world.thunder,s);
 check(rain(0)>0&&rain(0)<.25&&!storm(0),'no drizzle');
 for(let s=50;s<=total;s+=50){
  const change=rain(s)-rain(s-50);
  check(change>=0&&change<.02,'rain jumps at '+s)
 }
 check(storm(5800)<storm(7200)&&storm(7200)<storm(8700)&&rain(8700)>=.99,'storm does not build');
 check(world.waterMirror(5848)&&!world.waterMirror(8700),'wrong reflection plane')
});
soraTest('Tokyo has three discoverable places and a train that overtakes the driver',({check})=>{
 if(world.id!=='tokyo')return;
 check(secrets.places.length===3&&secrets.places.every(p=>secretPictures[p.id]),'missing place or photo');
 const train=landmarks.find(g=>g.name==='Skyway train').children.find(o=>o.material.name==='train');
 const tail=train.material.uniforms.tail,offset=run.s;
 try{
  for(const s of [3750,3900,4040]){
   run.s=s;const back=3480+tail.value;
   check(back<s&&back+54>s,'train not alongside at '+s)
  }
  run.s=4250;check(3480+tail.value>4296,'train still on the track')
 }finally{run.s=offset}
});

soraTest('Tokyo frames the station crossing and keeps the crowds out of the racing lanes',({check})=>{
 if(world.id!=='tokyo')return;
 const [a,b]=junctions[0],s=(a+b)/2;
 const crowd=landmarks.find(g=>g.name==='Station crowd'),m=new T.Matrix4(),v=V();
 const right=V(cos(angles[s]),0,sin(angles[s]));
 let leftBank=0,rightBank=0;
 for(const o of crowd.children)if(o.isInstancedMesh)for(let i=0;i<o.count;i++){
  o.getMatrixAt(i,m);
  const x=v.setFromMatrixPosition(m).sub(centers[s]).dot(right);
  check(abs(x)>half(s)+1,'crowd on the course at '+x);
  if(x<0)leftBank++;else rightBank++
 }
 check(leftBank>100&&rightBank>100,'empty station corner');
 const start=run.s;
 try{
  run.s=a-8;draw();
  const near=at(a+5,0).project(camera),far=at(b-5,0).project(camera);
  check(near.y>-.6&&far.y<1&&far.y-near.y>(reduceMotion?.12:.22),'crosswalks hidden behind the car or too foreshortened')
 }finally{run.s=start}
});

soraTest('the arcade gates and their lights leave the garage turn clear',({check})=>{
 if(world.id!=='tokyo'||practice)return;
 const p=secrets.places.find(p=>p.id==='parking'),[a,b]=p.gap;
 const ray=new T.Raycaster(),walls=[];
 run.s=a;stream(a);
 for(const part of parts)part.traverse(o=>{
  if(o.isMesh&&!o.isInstancedMesh&&(o.material===solid||o.material===lit))walls.push(o)
 });
 check(walls.length,'no arcade sections');
 graphics.lights(a,0);
 for(let s=a;s<b;s+=2){
  // At driver height, across the pavement where the two roads meet.
  const from=at(s,p.side*7.2,1.6),to=at(s,p.side*11,1.6);
  ray.far=from.distanceTo(to);ray.set(from,to.sub(from).normalize());
  check(!ray.intersectObjects(walls,false).length,'support across the fork at '+s);
  const lamp=at(s,p.side*(5.8+out(s,p.side)),7.4);
  check(!graphics.places.some(o=>o.p.distanceTo(lamp)<.3),'light without a lamp at '+s)
 }
});

// The light on the bay took a root of less than nothing at its edge. That pixel of the
// mirror, far below zero, spread through its mipmaps into black patches on the wet road.
soraTest('no black patches in the wet road of the Skyway',({check})=>{
 if(world.id!=='tokyo'||practice)return;
 const was=graphics.chosen,gl=renderer.getContext(),frame=gl.createFramebuffer();
 try{
  graphics.choose(2);
  for(let s=4750;s<=5225;s+=25){
   run.s=s;draw();
   const u=water.material.uniforms,{width:w,height:h}=u.mirror.value.image,a=new Float32Array(4*w*h);
   check(u.mirrored.value===2,'no mirror in the road at '+s);
   gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,renderer.properties.get(u.mirror.value).__webglTexture,0);
   gl.readPixels(0,0,w,h,gl.RGBA,gl.FLOAT,a);const error=gl.getError();
   renderer.state.reset();renderer.setRenderTarget(null);
   check(!error&&a.some(x=>x>0),'the mirror cannot be read: '+error);
   // Blending at the edge of a rain streak may dip a little below zero.
   check(a.every(x=>x>-2),'light of '+a.reduce((m,x)=>x<m?x:m,0)+' in the mirror at '+s+' m')
  }
 }finally{gl.deleteFramebuffer(frame);renderer.state.reset();renderer.setRenderTarget(null);graphics.choose(was);reset()}
});
