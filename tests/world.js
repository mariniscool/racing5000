// Instanced roadside detail (game.js, graphics item 7).
// graphics.js calls worldDetail on a level change; calling it again is harmless.
function worldLevel(q){graphics.choose(q);worldDetail(q)}
function worldMeshes(){const out=[];scene.traverse(o=>{if(o.isInstancedMesh)out.push(o)});return out}
function worldFrames(n){for(let i=0;i<n;i++)draw()}

soraTest('LAAG builds no instanced detail',({check})=>{
 const was=graphics.chosen;
 try{
  worldLevel(2);worldFrames(2);
  check(worldMeshes().length>0,'no detail at HOOG');
  worldLevel(0);worldFrames(2);
  check(worldMeshes().length===0,'instanced meshes left at LAAG');
  check(parts.every(p=>!p.userData.detail),'detail list kept at LAAG');
  // Sections streamed in at LAAG stay plain too.
  run.s=practiceStart+700;worldFrames(2);
  check(worldMeshes().length===0,'new sections got detail at LAAG');
 }finally{graphics.choose(was);worldDetail(graphics.level);reset()}
});

soraTest('detail placement is deterministic',({check})=>{
 const was=graphics.chosen;
 try{
  worldLevel(2);worldFrames(1);
  const part=parts.find(p=>p.userData.detail&&p.userData.detail.length);
  check(!!part,'a section with detail');
  const snap=p=>p.userData.detail.map(o=>Object.keys(detailGeo).find(k=>detailGeo[k]===o.geometry)+':'+o.userData.counts+':'+Array.from(o.instanceMatrix.array).join(',')+':'+Array.from(o.instanceColor.array).join(',')).join('|');
  const first=snap(part);
  const build=start=>{const g=new T.Group();g.userData.s=start;addDetail(g,2);const out=snap(g);for(const o of g.userData.detail)o.dispose();return out};
  const before=seed;
  check(build(part.userData.s)===first,'second build differs');
  check(seed===before,'detail moved the world seed');
  worldDetail(0);worldDetail(2);
  check(snap(part)===first,'rebuild after LAAG differs');
  // A fixed section of this route must match the previous page load.
  const fixed=build(1248);let h=0;
  check(fixed.length>0,'no detail at s 1248');
  for(const ch of fixed)h=(h*31+ch.charCodeAt(0))>>>0;
  const key='sora-world-probe-'+total,saved=localStorage.getItem(key);
  if(saved!==null)check(+saved===h,'differs from the previous load');
  localStorage.setItem(key,String(h));
 }finally{graphics.choose(was);worldDetail(graphics.level);reset()}
});

soraTest('detail is not reallocated per frame',({check})=>{
 const was=graphics.chosen;
 try{
  for(const q of [1,2]){
   worldLevel(q);run.s=practiceStart+300;worldFrames(3);
   const meshes=worldMeshes(),buffers=meshes.map(o=>o.instanceMatrix.array);
   worldFrames(20);
   const now=worldMeshes();
   check(now.length===meshes.length&&now.every((o,i)=>o===meshes[i]&&o.instanceMatrix.array===buffers[i]),'instances reallocated at level '+q);
   check(now.every(o=>o.material===solid&&Object.values(detailGeo).includes(o.geometry)),'shared geometry and material at level '+q);
  }
 }finally{graphics.choose(was);worldDetail(graphics.level);reset()}
});

soraTest('MIDDEL is a prefix of HOOG',({check})=>{
 const was=graphics.chosen;
 try{
  worldLevel(2);worldFrames(2);
  const meshes=worldMeshes(),full=meshes.map(o=>o.count);
  check(full.some(n=>n>0),'no instances at HOOG');
  worldLevel(1);
  const now=worldMeshes();
  check(now.length===meshes.length&&now.every((o,i)=>o===meshes[i]),'level drop rebuilt the detail');
  check(now.every((o,i)=>o.count===o.userData.counts[1]&&o.count<=full[i]),'counts at MIDDEL');
  check(now.reduce((a,o)=>a+o.count,0)<full.reduce((a,n)=>a+n,0),'MIDDEL not lighter');
  worldLevel(2);
  check(worldMeshes().every((o,i)=>o===meshes[i]&&o.count===full[i]),'back to HOOG');
 }finally{graphics.choose(was);worldDetail(graphics.level);reset()}
});

soraTest('detail keeps clear of road, bridge and crossings',({check})=>{
 const bad=[];
 for(let j=floor((practiceStart+32)/64);j*64-32<practiceEnd;j++){
  const items=detailItems(j*64-32);
  for(const k in items)for(const [,s,l] of items[k])
   if(abs(l)<7.2||tunnel(s)||(s>=4544&&s<4736)||(abs(l)<20&&crossings.some(x=>abs(x-s)<26)))bad.push(k+' at '+s.toFixed(1)+'/'+l.toFixed(1));
 }
 check(!bad.length,bad.slice(0,5).join(', '));
});

soraTest('no WebGL errors with detail at any level',({check})=>{
 const was=graphics.chosen,gl=renderer.getContext();
 try{
  gl.getError();
  for(const q of [0,1,2,1,0,2]){
   worldLevel(q);run.s=practiceStart+200;worldFrames(3);
   check(gl.getError()===gl.NO_ERROR,'WebGL error at level '+q);
  }
 }finally{graphics.choose(was);worldDetail(graphics.level);reset()}
});
