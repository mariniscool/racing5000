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
