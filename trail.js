'use strict';
// Sample by distance, after traffic penalties. No physics objects or times
// from the trace are ever fed back into a ride.
const bestLine=(()=>{
 const key=soraBoard.key(world.board)+'-line',option=$('lineSetting'),delta=$('lineDelta');
 const stride=4,count=total/stride+1;
 let trace=[],exits=[],reference=null,markers=null,pending=null;
 const geo=new T.BufferGeometry();
 let pos,colors;
 const road=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,
  transparent:true,opacity:.68,depthWrite:false,toneMapped:false}));
 road.material.forceSinglePass=true;road.frustumCulled=false;road.visible=false;scene.add(road);
 try{option.checked=localStorage.getItem('sora-line')==='1'}catch{}
 option.disabled=practice;
 option.onchange=()=>{try{localStorage.setItem('sora-line',option.checked?'1':'0')}catch{}};
 function reset(){
  reference=markers=null;trace=[0,215,0];exits=[];road.visible=false;delta.hidden=true;
  if(practice)return;
  const score=soraBoard.load(world.board)[0];
  if(!score)return;
  let data=pending;
  if(!data||data.id!==score.id)try{data=JSON.parse(localStorage.getItem(key))}catch{return}
  const a=data?.samples;
  if(!data||data.id!==score.id||data.time!==score.time||!Array.isArray(a)||a.length!==3*count)return;
  for(let i=0;i<a.length;i+=3){
   if(!Number.isFinite(a[i])||a[i]<0||a[i]>Math.round(score.time*100)||i&&a[i]<a[i-3]||
      !Number.isInteger(a[i+1])||abs(a[i+1])>1200||!Number.isInteger(a[i+2])||abs(a[i+2])>2000)return
  }
  reference=a;
  markers=new Set(Array.isArray(data.exits)?data.exits.filter(i=>Number.isInteger(i)&&i>=0&&i<count):[])
 }
 function sample(d,s0,o0,y0,dt,boosts){
  if(practice)return;
  if(d.boosts>boosts)exits.push(floor(d.s/stride));
  // Interpolate at the distance crossing. Charge any penalty in full,
  // and preserve the official finish time at the last sample.
  for(let s=trace.length/3*stride;s<=d.s&&s<=total;s+=stride){
   const f=d.s>s0?clamp((s-s0)/(d.s-s0)):1;
   trace.push(Math.round((d.time-dt*(1-f))*1000)/10,
    Math.round(mix(o0,d.offset,f)*100),Math.round(mix(y0,d.y,f)*100))
  }
 }
 function finish(d){
  if(practice||trace.length!==count*3)return;
  const score=soraBoard.load(world.board)[0];
  if(!score||score.time!==d.time||score.id!==soraBoard.latestId())return;
  pending={id:score.id,time:d.time,samples:trace,exits};
  try{localStorage.setItem(key,JSON.stringify(pending));pending=null}catch{}
 }
 // Build once on first use, then move the draw range. Gold arrowheads
 // mark actual drift releases. No per-frame vertex allocations or uploads.
 const mint=new T.Color(0x68ffea),gold=new T.Color(0xffcf54);
 let source=null;
 function build(a){
  if(!pos){
   pos=new T.BufferAttribute(new Float32Array(18*(count-1)),3);
   colors=new T.BufferAttribute(new Float32Array(pos.array.length),3);
   geo.setAttribute('position',pos);geo.setAttribute('color',colors)
  }
  let n=0;
  for(let k=0;k<count-1;k++){
   const m=3*k,exit=markers.has(k),tint=exit?gold:mint;
   for(const [t,w] of exit?arrow:corners){
    const s=(k+t)*stride,i=floor(s),f=s-i,h=mix(angles[i],angles[i+1],f);
    const x=mix(a[m+1],a[m+4],t)/100+w,y=.095+mix(a[m+2],a[m+5],t)/100;
    const c=centers[i],d=centers[i+1];
    pos.setXYZ(n,mix(c.x,d.x,f)+x*cos(h),mix(c.y,d.y,f)+y-drop(s,x),mix(c.z,d.z,f)+x*sin(h));
    colors.setXYZ(n++,tint.r,tint.g,tint.b)
   }
  }
  colors.needsUpdate=pos.needsUpdate=true;source=a
 }
 function frame(d,driving){
  road.visible=!!(driving&&reference&&option.checked);
  const a=reference;
  const hide=!road.visible||d.s<stride||soraBoard.showingSplit();
  if(delta.hidden!==hide)delta.hidden=hide;
  if(!road.visible)return;
  const j=min(count-2,floor(d.s/stride)),i=j*3;
  if(!hide){
   const diff=Math.round(d.time*100-mix(a[i],a[i+3],d.s/stride-j));
   hud('lineDelta','text','PB '+(diff<0?'−':'+')+(abs(diff)/100).toFixed(2)+' S');
   hud('lineDelta','color',diff>0?'#ffb797':'#84ffec')
  }
  if(source!==a)build(a);
  geo.setDrawRange((j+1)*6,6*min(count-2-j,20))
 }
 const arrow=[[0,-.58],[.24,0],[.88,0],[0,.58],[.24,0],[.88,0]];
 const corners=[[0,-.13],[0,.13],[.78,.05],[0,-.13],[.78,.05],[.78,-.05]];
 return {reset,sample,finish,frame,road}
})();
