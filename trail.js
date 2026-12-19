'use strict';
// Sample by distance, after traffic penalties. No physics objects or times
// from the trace are ever fed back into a ride.
const bestLine=(()=>{
 const key=soraBoard.key(total)+'-line',option=$('lineSetting'),delta=$('lineDelta');
 const stride=4,count=total/stride+1;
 let trace=[],reference=null,pending=null;
 const geo=new T.BufferGeometry(),vertices=new Float32Array(18*20);
 const pos=new T.BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',pos);
 const road=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x68ffea,side:T.DoubleSide,
  transparent:true,opacity:.68,depthWrite:false,toneMapped:false}));
 road.material.forceSinglePass=true;road.frustumCulled=false;road.visible=false;scene.add(road);
 try{option.checked=localStorage.getItem('sora-line')==='1'}catch{}
 option.disabled=practice;
 option.onchange=()=>{try{localStorage.setItem('sora-line',option.checked?'1':'0')}catch{}};
 function reset(){
  reference=null;trace=[0,215,0];road.visible=false;delta.hidden=true;
  if(practice)return;
  const score=soraBoard.load(total)[0];
  if(!score)return;
  let data=pending;
  if(!data||data.id!==score.id)try{data=JSON.parse(localStorage.getItem(key))}catch{return}
  const a=data?.samples;
  if(!data||data.id!==score.id||data.time!==score.time||!Array.isArray(a)||a.length!==3*count)return;
  for(let i=0;i<a.length;i+=3){
   if(!Number.isSafeInteger(a[i])||a[i]<0||a[i]>Math.round(score.time*100)||i&&a[i]<a[i-3]||
      !Number.isInteger(a[i+1])||abs(a[i+1])>700||!Number.isInteger(a[i+2])||abs(a[i+2])>2000)return
  }
  reference=a
 }
 function sample(d){
  if(practice)return;
  if(d.s>=trace.length/3*stride)trace.push(Math.round(d.time*100),Math.round(d.offset*100),Math.round(d.y*100))
 }
 function finish(d){
  if(practice||trace.length!==count*3)return;
  const score=soraBoard.load(total)[0];
  if(!score||score.time!==d.time||score.id!==soraBoard.latestId())return;
  pending={id:score.id,time:d.time,samples:trace};
  try{localStorage.setItem(key,JSON.stringify(pending));pending=null}catch{}
 }
 // Only rebuild the visible 80 m when passing a sample. Taper each dash
 // toward the next point and follow the recorded height over jumps.
 let last=-1,source=null;
 function frame(d,driving){
  road.visible=!!(driving&&reference&&option.checked);
  const a=reference;
  const hide=!road.visible||d.s<stride||!$('record').hidden&&$('record').textContent.startsWith('S');
  if(delta.hidden!==hide)delta.hidden=hide;
  if(!road.visible)return;
  const j=min(count-2,floor(d.s/stride)),i=j*3;
  if(!hide){
   const diff=Math.round(d.time*100-mix(a[i],a[i+3],d.s/stride-j));
   hud('lineDelta','text','PB '+(diff<0?'−':'+')+(abs(diff)/100).toFixed(2)+' S');
   hud('lineDelta','color',diff>0?'#ffb797':'#84ffec')
  }
  if(j===last&&a===source)return;
  last=j;source=a;
  let n=0;
  for(let k=j+1;k<min(count-1,j+21);k++){
   const m=3*k;
   for(const [t,w] of corners){
    const p=at((k+t)*stride,mix(a[m+1],a[m+4],t)/100+w,.095+mix(a[m+2],a[m+5],t)/100);
    pos.setXYZ(n++,p.x,p.y,p.z)
   }
  }
  geo.setDrawRange(0,n);pos.clearUpdateRanges();if(n)pos.addUpdateRange(0,3*n);
  pos.needsUpdate=true
 }
 const corners=[[0,-.13],[0,.13],[.78,.05],[0,-.13],[.78,.05],[.78,-.05]];
 return {reset,sample,finish,frame,road}
})();
