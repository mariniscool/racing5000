// The shapes of a road (worlds.js, road.js): width, bank, climbs and edges.
soraTest('every road keeps to shapes that drive well',({check})=>{
 for(const [id,w] of Object.entries(worlds)){
  const width=s=>typeof w.width==='function'?w.width(s):w.width,name=s=>id+' at '+s+': ';
  check(w.bends.every(([,,,bank=0])=>abs(bank)<=.2),id+': banked too steeply');
  const slow=(a,b)=>abs(a-b)<=.1+1e-9,flat=(a,b)=>!w.bends.some(([from,len,,bank])=>bank&&b>from&&a<from+len);
  for(let s=0;s<w.length;s++){
   check(width(s)>=9&&width(s)<=18&&slow(width(s),width(s+1)),name(s)+width(s).toFixed(2)+' m wide, then '+width(s+1).toFixed(2));
   check(abs(w.height(s+1)-w.height(s))<=.2+1e-9,name(s)+'climbs '+(w.height(s+1)-w.height(s)).toFixed(3));
   for(const d of [-1,1])check(w.shoulder(s,d)>=0&&w.shoulder(s,d)<=3&&slow(w.shoulder(s,d),w.shoulder(s+1,d)),name(s)+'shoulder '+w.shoulder(s,d)+', then '+w.shoulder(s+1,d));
  }
  for(const s of w.crossings.flatMap(c=>c.at))for(let x=s-12;x<=s+12;x++)check(!w.shoulder(x,-1)&&!w.shoulder(x,1),name(s)+'a crossing over a shoulder');
  for(const [s] of [...w.pads,...w.ramps])check(width(s)>=11,name(s)+'a pad or ramp on one lane');
  for(const [s] of w.ramps)for(let x=s-20;x<=s+5;x++)check(width(x)>=12.5&&width(x)===width(s),name(x)+'no room beside the ramp');
  for(const s of w.tunnels.flatMap(t=>t.slice(0,2)))check(flat(s-3,s+3),name(s)+'a tunnel mouth on a banked road');
  for(const s of w.crossings.flatMap(c=>c.at))check(flat(s-10,s+5),name(s)+'a crossing on a banked road');
  for(const [s] of w.signs)check(flat(s-1,s+1),name(s)+'a sign over a banked road');
  if(w.busJump)for(let s=w.busJump-90;s<=w.busJump+260;s++)check(width(s)===14,name(s)+'the bus needs 14 m');
 }
});
// Sunset Pass is 14 m wide and level across: its records count on it.
soraTest('Sunset Pass has the road it always had',({check})=>{
 if(!sunset)return;
 for(let s=0;s<=total;s+=50){
  const r=roadAt(s);
  check(Object.keys(plainRoad).every(k=>r[k]===plainRoad[k]),'another road at '+s+': '+JSON.stringify(r));
  check(out(s,1)===0&&drop(s,5)===0&&spread(s)===1,'edge moved at '+s)
 }
});
const shaped=world.id==='roads';
soraTest('the land stays under the road, its shoulders and its verges',({check})=>{
 if(!shaped)return;
 const ray=new T.Raycaster(),down=V(0,-1,0);let land=0;
 try{
  for(let s=0,from=-1e3;s<total;s+=6){
   if(s-from>600){from=s;terrain.frame(at(s+300),true);terrain.root.updateMatrixWorld(true)}
   if(within(tunnelRanges,s-8)||within(tunnelRanges,s+8))continue;
   for(const d of [-1,1])for(const l of [0,half(s),7+out(s,d),9.5+out(s,d)]){
    const p=at(s,d*l);ray.set(p.clone().setY(p.y+60),down);
    const hit=ray.intersectObjects([...terrain.tiles.values()].map(t=>t.children[0]).filter(o=>o?.material===terrain.landMat))[0];
    land+=!!hit;check(!hit||hit.point.y<p.y-.05,'land '+(hit?.point.y-p.y).toFixed(2)+' m over the road at '+s+'/'+(d*l).toFixed(1))
   }
  }
  check(land>1000,'the land was seen '+land+' times')
 }finally{draw()}
});
soraTest('car, wheels and camera lie with the road',({check})=>{
 if(!shaped)return;
 const v=V(),p=V(),motion=[motionLevel,reduceMotion];let leaned=0,climbed=0;
 try{
  motionLevel=1;reduceMotion=false;toggle();run.speed=50;
  for(let i=0;i<12000&&mode==='drive';i++){
   const k=turn(run.s);keys.KeyD=k>.1;keys.KeyA=k<-.1;keys.KeyS=traffic.crossS()!==null&&!traffic.calm();keys.KeyW=!keys.KeyS;
   step(.01);
   if(i%25||run.air||run.landing||stunt(run.s,run.offset)||mode!=='drive')continue;
   draw();car.updateMatrixWorld(true);
   leaned=max(leaned,abs(car.rotation.z));climbed=max(climbed,abs(car.rotation.x));
   check(abs(car.rotation.z+lean(run.s))<1e-9,'car leans '+car.rotation.z+' at '+run.s);
   for(const w of wheels){
    toRoad(w.getWorldPosition(p),run.s,v);
    check(abs(v.z-.387)<.09,'a wheel '+(v.z-.387).toFixed(3)+' m off the road at '+run.s.toFixed(0))
   }
   toRoad(camera.position,run.s-9,v);
   check(v.z>1.4&&v.z<5,'camera '+v.z.toFixed(2)+' m above the road at '+run.s.toFixed(0));
  }
  check(leaned>.15&&climbed>.15,'leaned '+leaned.toFixed(2)+', climbed '+climbed.toFixed(2));
 }finally{[motionLevel,reduceMotion]=motion}
});
// Where a ramp or a pad lies follows from the world alone, not from road.js.
soraTest('ramps and pads lie in their lanes at any width',({check})=>{
 const middle=(s,lane)=>lane*(typeof world.width==='function'?world.width(s):world.width)/14;
 for(const [s,lane] of ramps)for(const d of [-1,1]){
  const x=middle(s,lane);
  check(stunt(s-1,x+d*1.89)>1&&!stunt(s-1,x+d*1.91),'ramp at '+s+' not round '+x.toFixed(2))
 }
 for(const [s,lane] of pads)for(const d of [-1,1]){
  const x=middle(s,lane);
  check(onPad(s,x+d*1.39)&&!onPad(s,x+d*1.41),'pad at '+s+' not round '+x.toFixed(2))
 }
});
// Hands off the wheel from start to finish. Only the walker is braked for, and a
// slower car in the way holds the ride up without ending it.
soraTest('gas alone reaches the finish over every shape',({check})=>{
 if(!shaped)return;
 let hits=0,contact=false,slowest=99,free=0;
 // Finishing would store a ranked result.
 const save=saveResult;saveResult=()=>{};
 toggle();
 for(let i=0;i<20000&&mode==='drive';i++){
  keys.KeyS=traffic.crossS()!==null&&!traffic.calm();keys.KeyW=!keys.KeyS;step(.01);
  hits+=run.contact&&!contact;contact=run.contact;
  free=keys.KeyS||traffic.flow().some(c=>c.touch)?0:free+1;
  if(run.s>300&&free>600)slowest=min(slowest,run.speed)
 }
 saveResult=save;
 check(mode==='finish','ended at '+run.s.toFixed(0)+' '+crashReason);
 check(hits<=1&&slowest>40&&slowest<99,hits+' rail hits, at least '+slowest.toFixed(1)+' m/s');
 reset();change('ready');clearInput()
});
soraTest('traffic keeps to its side at any width, slower cars off the narrow street',({check})=>{
 if(!shaped)return;
 let met=0,seen=0;
 trafficRide({each(){
  traffic.draw(run);
  if(traffic.other.visible){
   const v=toRoad(traffic.other.position,run.s,V());
   // Far ahead round a bend toRoad has not converged yet.
   if(abs(v.x-run.s)<40){met++;check(v.y+.96<0&&v.y-.96>-half(v.x),'oncoming car at '+v.y.toFixed(2)+' on '+(2*half(v.x)).toFixed(1)+' m')}
  }
  for(const c of traffic.flow()){
   seen++;const W=vehicleSizes[c.mesh.userData.type][1]/2;
   check(half(c.s)>=5.5&&c.offset-W>-.5&&c.offset+W<half(c.s),'a car at '+c.offset.toFixed(2)+' on '+(2*half(c.s)).toFixed(1)+' m at '+c.s.toFixed(0))
  }
 }});
 check(met>10&&seen>100,'met '+met+', seen '+seen);
 // The walker starts at the kerb of a wide road and leaves it at the other.
 traffic.reset(crossings[0]-200);run.s=crossings[0]-150;run.speed=30;run.offset=2;traffic.tick(run,.01);
 check(abs(traffic.crossX())>half(crossings[0])&&abs(traffic.crossX())<half(crossings[0])+1,'walker starts at '+traffic.crossX());
 const from=traffic.crossX();let to=from;run.speed=0;
 for(let i=0;i<4000&&traffic.crossS()!==null;i++){to=traffic.crossX();traffic.tick(run,.01)}
 check(traffic.crossS()===null&&to*from<0&&abs(to)>half(crossings[0])&&abs(to)<half(crossings[0])+1,'walker ends at '+to);
 traffic.reset()
});
soraTest('the best line lies on a banked road',({check})=>{
 if(!shaped)return;
 const box=$('lineSetting'),saved=box.checked;
 try{
  box.checked=true;bestLine.reset();run.s=1300;run.time=20;bestLine.frame(run,true);
  check(bestLine.road.visible,'no line');
  const p=bestLine.road.geometry.attributes.position,v=V(),point=V();
  for(let s=1200;s<1700;s+=20){
   toRoad(point.fromBufferAttribute(p,s/4*6),s,v);check(abs(v.z-.095)<.03,'line '+v.z.toFixed(3)+' m high at '+s)
  }
 }finally{box.checked=saved;bestLine.reset()}
});
