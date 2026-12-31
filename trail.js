'use strict';
// The best ride, or that of a friend (challenge.js), sampled by distance after traffic penalties: the
// line it drove, and what the ghost needs to drive it again (ghost.js). No physics objects or times from
// the trace are ever fed back into a ride.
const bestLine=(()=>{
 const key=()=>soraBoard.key(soraBoard.board())+'-line',option=$('lineSetting'),delta=$('lineDelta');
 const stride=4,count=total/stride+1;
 // Per sample three numbers in `trace` (time in 1/100 s, offset and height in cm) and two in
 // `moves`: how far the car stood across the road (1/100 rad) and its nitro (0 to 9). Lines
 // from before the ghost have no moves: it drives those without sliding. `ways` says which
 // samples were in a secret place (secrets.js), and so in the metres of its own road: its id,
 // the first sample there and the first one back. `tape` has the keys of that ride (replay.js).
 let trace=[],moves=[],exits=[],ways=[],reference=null,ride=null,markers=null,pending=null;
 const geo=new T.BufferGeometry();
 let pos,colors;
 const road=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,
  transparent:true,opacity:.68,depthWrite:false,toneMapped:false}));
 road.material.forceSinglePass=true;road.frustumCulled=false;road.visible=false;scene.add(road);
 try{option.checked=localStorage.getItem('sora-line')==='1'}catch{}
 option.disabled=practice;
 option.onchange=()=>{try{localStorage.setItem('sora-line',option.checked?'1':'0')}catch{}};
 function reset(){
  reference=markers=ride=null;trace=[0,215,0];moves=[0,0];exits=[];ways=[];road.visible=false;delta.hidden=true;
  // Who was challenged follows the line of that ride (challenge.js).
  const data=challenge.line||best();if(!data)return;
  const own=data.moves;reference=data.samples;
  ride={samples:reference,time:data.time,moves:Array.isArray(own)&&own.length===2*count&&own.every(v=>Number.isInteger(v)&&abs(v)<=80)?own:null,ways:roads(data.ways)};
  markers=new Set(Array.isArray(data.exits)?data.exits.filter(i=>Number.isInteger(i)&&i>=0&&i<count):[])
 }
 // The best ride on this road in this car as it is kept, or null.
 function best(){
  if(practice)return null;
  const score=soraBoard.load(soraBoard.board())[0];
  if(!score)return null;
  let data=pending;
  if(!data||data.id!==score.id)try{data=JSON.parse(localStorage.getItem(key()))}catch{return null}
  const a=data?.samples;
  if(data?.id!==score.id||!Array.isArray(a)||a.length!==3*count)return null;
  for(let i=0;i<a.length;i+=3){
   if(!Number.isFinite(a[i])||a[i]<0||a[i]>Math.round(score.time*100)||i&&a[i]<a[i-3]||
      !Number.isInteger(a[i+1])||abs(a[i+1])>2000||!Number.isInteger(a[i+2])||abs(a[i+2])>2000)return null
  }
  return {...data,time:score.time}
 }
 // The places of a stored line, as [place, from, to]. One this game doesn't know is left out.
 const roads=list=>(Array.isArray(list)?list:[]).flatMap(w=>{
  const p=Array.isArray(w)&&secrets.places.find(p=>p.id===w[0]),[,a,b]=p?w:[];
  return Number.isInteger(a)&&Number.isInteger(b)&&a>0&&b>a&&b<count&&a*stride>=p.from&&(b-1)*stride<p.to?[[p,a,b]]:[]
 });
 // The place whose road sample i is on, or null.
 const wayAt=i=>{for(const [p,a,b] of ride?.ways||[])if(i>=a&&i<b)return p;return null};
 function sample(d,s0,o0,y0,dt,boosts){
  if(practice)return;
  if(d.boosts>boosts)exits.push(floor(d.s/stride));
  // On another road than a moment ago, whose metres don't go on where these left off: a sample
  // passed over lies behind the car.
  const id=detour?.id,on=ways.at(-1),fresh=id!==(on&&on.length<3?on[0]:undefined);
  if(fresh){if(on?.length===2)on.push(trace.length/3);if(id)ways.push([id,trace.length/3])}
  // Interpolate at the distance crossing. Charge any penalty in full,
  // and preserve the official finish time at the last sample.
  for(let s=trace.length/3*stride;s<=d.s&&s<=total;s+=stride){
   const f=!fresh&&d.s>s0?clamp((s-s0)/(d.s-s0)):1;
   trace.push(fresh?max(trace.at(-3),Math.round((d.time-(d.s-s)/max(1,d.speed))*1e4)/100):Math.round((d.time-dt*(1-f))*1e4)/100,
    Math.round(mix(o0,d.offset,f)*100),Math.round(mix(y0,d.y,f)*100));
   moves.push(Math.round(pose.yaw*100),Math.round(9*clamp(max(d.boost,d.pad)/.35)))
  }
 }
 // The line of the ride that just ended, as it is kept.
 const drawn=d=>({time:d.time,samples:trace,moves,exits,ways:ways.filter(w=>w.length>2&&w[2]>w[1])});
 function finish(d){
  if(practice||trace.length!==count*3)return;
  const score=soraBoard.load(soraBoard.board())[0];
  if(!score||score.id!==soraBoard.latestId())return;
  pending={id:score.id,...drawn(d),tape:replay.tape};
  try{localStorage.setItem(key(),JSON.stringify(pending));pending=null}catch{}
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
  const was=detour;let n=0;
  for(let k=0;k<count-1;k++){
   const m=3*k,exit=markers.has(k),tint=exit?gold:mint,way=wayAt(k);
   if(way!==wayAt(k+1)){for(let i=0;i<6;i++)pos.setXYZ(n++,0,0,0);continue}
   if(way!==detour)take(way);
   for(const [t,w] of exit?arrow:corners){
    const s=(k+t)*stride,i=floor(s),f=s-i,h=mix(angles[i],angles[i+1],f);
    const x=mix(a[m+1],a[m+4],t)/100+w,y=.095+mix(a[m+2],a[m+5],t)/100;
    const c=centers[i],d=centers[i+1];
    pos.setXYZ(n,mix(c.x,d.x,f)+x*cos(h),mix(c.y,d.y,f)+y-drop(s,x),mix(c.z,d.z,f)+x*sin(h));
    colors.setXYZ(n++,tint.r,tint.g,tint.b)
   }
  }
  take(was);colors.needsUpdate=pos.needsUpdate=true;source=a
 }
 function frame(d,driving){
  road.visible=!!(driving&&reference&&option.checked);
  const a=reference;
  // Who races the ghost sees the gap to it, too.
  const hide=!(road.visible||driving&&reference&&ghost.on)||d.s<stride||soraBoard.showingSplit();
  if(delta.hidden!==hide)delta.hidden=hide;
  if(hide&&!road.visible)return;
  const j=min(count-2,floor(d.s/stride)),i=j*3;
  if(!hide){
   const diff=Math.round(d.time*100-mix(a[i],a[i+3],d.s/stride-j));
   hud('lineDelta','text',(challenge.line?.name||'PB')+' '+(diff<0?'−':'+')+(abs(diff)/100).toFixed(2)+' S');
   hud('lineDelta','color',diff>0?'#ffb797':'#84ffec')
  }
  if(!road.visible)return;
  // It doesn't run on where the player went another way.
  if(wayAt(floor(d.s/stride))!==detour){road.visible=false;return}
  if(source!==a)build(a);
  geo.setDrawRange((j+1)*6,6*min(count-2-j,20))
 }
 const arrow=[[0,-.58],[.24,0],[.88,0],[0,.58],[.24,0],[.88,0]];
 const corners=[[0,-.13],[0,.13],[.78,.05],[0,-.13],[.78,.05],[.78,-.05]];
 return {reset,best,sample,drawn,finish,frame,road,stride,wayAt,get ride(){return ride}}
})();
