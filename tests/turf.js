// The tufts of grass beside the road (scenery.js).
soraTest('grass grows beside the road, half of it on MEDIUM and none on LOW',({check})=>{
 const was=graphics.chosen,seen=[0,0,0];
 try{
  for(const q of [2,1,0]){graphics.choose(q);draw();seen[q]=turf.visible?turf.count:0}
  check(seen[0]===0&&seen[1]<=seen[2]/2+1&&seen[2]<=TURF,'tufts per level: '+seen);
  graphics.choose(2);
  for(let s=0;s<total;s+=Math.max(500,total/9)){
   run.s=s;draw();const m=new T.Matrix4(),v=V();
   for(let i=0;i<turf.count;i+=37){
    turf.getMatrixAt(i,m);v.setFromMatrixPosition(m);let near=1e9,at0=0;
    for(let q=max(0,floor(s)-260);q<=min(total,s+330);q+=4){const d=at(q).distanceTo(v);if(d<near){near=d;at0=q}}
    const away=V().subVectors(v,at(at0)),flat=Math.hypot(away.x,away.z);
    check(flat<48,'a tuft '+flat.toFixed(1)+' m from the road at '+at0);
    // Never on the road, but it may stand on the land over a tunnel or beside a bridge.
    check(flat>half(at0)-.5||abs(away.y)>4,'a tuft on the road at '+at0)
   }
  }
 }finally{graphics.choose(was);reset()}
});
