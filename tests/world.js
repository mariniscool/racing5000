// Instanced roadside detail (scenery.js). Worlds without any skip.
const hasDetail=Array.from({length:Math.ceil(total/64)},(_,j)=>detailItems(j*64+32)).some(items=>Object.keys(items).length);
// graphics.js calls worldDetail on a level change; calling it again is harmless.
function worldLevel(q){graphics.choose(q);worldDetail(q)}
// The props along the road; landmarks stand all ride and bring models of their own, and
// so do the secret places, the effects of a crash and the wheels of the ghost.
function worldMeshes(){const own=new Set([...landmarks,...secrets.places.flatMap(p=>p.groups),crashFX.root]),out=[],look=o=>{if(own.has(o)||o.name==='ghost')return;if(o.isInstancedMesh)out.push(o);o.children.forEach(look)};look(scene);return out}
function worldFrames(n){for(let i=0;i<n;i++)draw()}

soraTest('LOW builds no instanced detail',({check})=>{
 if(!hasDetail)return;
 const was=graphics.chosen;
 try{
  worldLevel(2);worldFrames(2);
  check(worldMeshes().length>0,'no detail at HIGH');
  worldLevel(0);worldFrames(2);
  check(worldMeshes().length===0,'instanced meshes left at LOW');
  check(parts.every(p=>!p.userData.detail),'detail list kept at LOW');
  // Sections streamed in at LOW stay plain too.
  run.s=practiceStart+700;worldFrames(2);
  check(worldMeshes().length===0,'new sections got detail at LOW');
 }finally{graphics.choose(was);worldDetail(graphics.level);reset()}
});

soraTest('detail placement is deterministic',({check})=>{
 if(!hasDetail)return;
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
  check(snap(part)===first,'rebuild after LOW differs');
  if(!sunset)return;
  // A fixed section of this route must match other page loads.
  const fixed=build(1312);let h=0;
  check(fixed.length>0,'no detail at s 1312');
  for(const ch of fixed)h=(h*31+ch.charCodeAt(0))>>>0;
  soraDetail=h;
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
   check(now.every(o=>[detailMat,...Object.values(detailMats)].includes(o.material)&&Object.values(detailGeo).includes(o.geometry)),'shared geometry and material at level '+q);
  }
 }finally{graphics.choose(was);worldDetail(graphics.level);reset()}
});

soraTest('MEDIUM is a prefix of HIGH',({check})=>{
 if(!hasDetail)return;
 const was=graphics.chosen;
 try{
  worldLevel(2);worldFrames(2);
  const meshes=worldMeshes(),full=meshes.map(o=>o.count);
  check(full.some(n=>n>0),'no instances at HIGH');
  worldLevel(1);
  const now=worldMeshes();
  check(now.length===meshes.length&&now.every((o,i)=>o===meshes[i]),'level drop rebuilt the detail');
  check(now.every((o,i)=>o.count===o.userData.counts[1]&&o.count<=full[i]),'counts at MEDIUM');
  check(now.reduce((a,o)=>a+o.count,0)<full.reduce((a,n)=>a+n,0),'MEDIUM not lighter');
  worldLevel(2);
  check(worldMeshes().every((o,i)=>o===meshes[i]&&o.count===full[i]),'back to HIGH');
 }finally{graphics.choose(was);worldDetail(graphics.level);reset()}
});

soraTest('detail keeps clear of road, bridge and crossings',({check})=>{
 const bad=[];
 for(let j=floor((practiceStart+32)/64);j*64-32<practiceEnd;j++){
  const items=detailItems(j*64-32);
  for(const k in items)for(const [,s,l] of items[k])
   if(abs(l)<7.2+out(s,l)||tunnel(s)&&!(l*openSide(s)>8.5+out(s,l))||sunset&&s>=3740&&s<4060||(abs(l)<20&&crossings.some(x=>abs(x-s)<26)))bad.push(k+' at '+s.toFixed(1)+'/'+l.toFixed(1));
 }
 check(!bad.length,bad.slice(0,5).join(', '));
});

soraTest('roadside props: turbines with rotors, lanterns that shine, wires from pylon tips',({check})=>{
 if(!sunset)return;
 const count={},pairs=[['mill','rotor'],['lantern','globe']];let wired=null;
 for(let start=-32;start<total;start+=64){
  const items=detailItems(start);
  for(const k in items)count[k]=(count[k]||0)+items[k].length;
  for(const [a,b] of pairs)check((items[a]||[]).length===(items[b]||[]).length,a+' without '+b+' at '+start);
  // Lights keep their window colour: full brightness, white tint.
  check((items.globe||[]).every(x=>x[10]===1&&x[9]===0),'dimmed globe at '+start);
  if(items.wire&&!wired)wired=items
 }
 for(const k of ['mill','pylon','wire','lantern','gull','glider','beam'])check(count[k]>0,'no '+k);
 // Every wire hangs from a tip of the first pylon and ends at the next one.
 const [,s,l,y]=wired.pylon[0],tips=props.pylon.tips,frame=s=>new T.Matrix4().compose(at(s,l,y),new T.Quaternion().setFromEuler(new T.Euler(0,-angles[s],0,'YXZ')),V(1,1,1));
 const ends=x=>wired.wire.map(w=>V(x,0,0).applyMatrix4(w[11]));
 for(let i=0;i<tips.length;i+=3){
  const tip=V(...tips.slice(i,i+3));
  check(ends(-.5).some(p=>p.distanceTo(tip.clone().applyMatrix4(frame(s)))<1e-3),'no wire from tip '+i/3);
  check(ends(.5).some(p=>p.distanceTo(tip.clone().applyMatrix4(frame(s+128)))<1e-3),'no wire to tip '+i/3);
 }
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
