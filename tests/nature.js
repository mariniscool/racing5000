// Surfaces, trees, sculptures and rocks: what is made by a script or drawn as a picture.
soraTest('every surface has its picture',({check})=>{
 const names=Object.keys(surfacePictures),{width,depth,data}=air.surfaces.value.image,layer=width*width*4;
 check(depth===names.length&&new Set(names.map(name=>surface[name]?.kind)).size===depth,'other surfaces than pictures');
 for(const name of names){const k=surface[name].kind;let low=255,high=0;for(let i=k*layer+2;i<(k+1)*layer;i+=4*97){low=min(low,data[i]);high=max(high,data[i])}check(high-low>20,name+' has no picture')}
});
soraTest('sculptures are closed, but for what stands in the ground, and look outward',({check})=>{
 for(const name in sculptures){
  const {points,faces,parts}=azure.sculpture(name),edges=new Set(),y=points.filter((_,i)=>i%3===1),low=y.reduce((a,b)=>min(a,b)),high=y.reduce((a,b)=>max(a,b));let size=0;
  check(faces.length===3*parts.length&&faces.every(i=>3*i<points.length),name+': points are missing');
  for(let i=0;i<faces.length;i+=3){
   const [a,b,c]=[0,1,2].map(k=>V().fromArray(points,3*faces[i+k]));size+=a.dot(b.cross(c))/6;
   for(const k of [0,1,2])edges.add(faces[i+k]+','+faces[i+(k+1)%3])
  }
  for(const e of edges){const [a,b]=e.split(',');check(edges.has(b+','+a)||max(y[a],y[b])<mix(low,high,.12),name+': a hole at a height of '+y[a].toFixed(2))}
  check(size>0,name+' is inside out')
 }
});
soraTest('the height of the land is that of its facets as drawn',({check})=>{
 const p=at(total/2),ray=new T.Raycaster(),down=V(0,-1,0);let seen=0;
 terrain.frame(p,true);terrain.root.updateMatrixWorld(true);const land=[...terrain.tiles.values()].map(t=>t.children[0]).filter(o=>o?.material===terrain.landMat);
 for(let i=0;i<50;i++){
  const x=p.x+900*(azure.dice(i,1)-.5),z=p.z+900*(azure.dice(i,2)-.5);ray.set(V(x,900,z),down);const hit=ray.intersectObjects(land)[0];
  if(hit){seen++;check(abs(hit.point.y-terrain.facet(x,z))<.05,'the land lies at '+hit.point.y.toFixed(2)+', not '+terrain.facet(x,z).toFixed(2))}
 }
 check(seen>25||practice,'the land was seen '+seen+' times');draw()
});
soraTest('trees stand on the land and never in the road',({check})=>{
 let far=0;
 for(const g of landmarks)for(const o of g.children){
  const {spot,look}=o.geometry.attributes;if(!spot)continue;const sizes=o.material.uniforms.sizes.value;
  for(let i=0;i<spot.count;i++){
   const [x,y,z,k]=[spot.getX(i),spot.getY(i),spot.getZ(i),spot.getW(i)],{s,d}=terrain.nearest(x,z),road=centers[floor(s)].y,top=y+k*sizes[look.getX(i)].z;
   check(d>half(floor(s))+.4||top<road-.5||y>road+7,g.name+': a tree in the road at '+floor(s));
   if(d>60&&g.name!=='terraces'&&!secrets.places.some(p=>s>p.fork.from-60&&s<p.door+60)){far++;const land=terrain.facet(x,z);check(y<land+.6,g.name+': a tree '+(y-land).toFixed(1)+' m over the land at '+floor(s)+', '+d.toFixed(0)+' m from the road')}
  }
 }
 check(far>50||!['sunset','sunrise'].includes(world.id),'only '+far+' trees far from the road')
});
// The owner's wish: one long stretch with the city and the sun over the bay in full view.
soraTest('no tree stands before the sun on the way to Light City',({check})=>{
 if(!sunset||world.light.length<5)return;
 const trees=landmarks.flatMap(g=>g.children.flatMap(o=>{const {spot,look}=o.geometry.attributes;if(!spot)return [];const sizes=o.material.uniforms.sizes.value;
  return Array.from({length:spot.count},(_,i)=>{const {x,z}=sizes[look.getX(i)],k=spot.getW(i);return [spot.getX(i),spot.getY(i)+k*z,spot.getZ(i),k*x,g.name]})}));
 for(let s=4450;s<=5040;s+=10){
  setSky(s);const {x,y,z}=air.airSun.value,eye=at(s-7,2,2);
  for(const [a,top,c,wide,name] of trees){const l=Math.hypot(a-eye.x,c-eye.z),ahead=((a-eye.x)*x+(c-eye.z)*z)/(l*Math.hypot(x,z));
   check(ahead<cos(min(1.5,.8*wide/l))||(top-eye.y)/l<y-.02,name+': a tree before the sun, seen from '+s)}
 }
 reset();draw()
});
soraTest('rocks in the sea stand in shallow water',({check})=>{
 if(!shoals.length)return;
 const [x,z,r]=shoals[floor(shoals.length/2)],{value}=water.material.uniforms.shoals;water.onBeforeRender(0,0,{position:V(x,0,z)});
 check([x,z,r].every((v,i)=>abs(value[i]-v)<.1),'the sea does not know of its nearest rock')
});
soraTest('no landmark draws more than 40,000 triangles at once',({check})=>{
 for(const g of landmarks)for(const o of g.children)if(o.geometry.userData.small&&!o.isInstancedMesh)check(o.geometry.attributes.position.count<12e4,g.name+': '+o.geometry.attributes.position.count/3)
});
