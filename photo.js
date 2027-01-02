'use strict';
// Photo mode, from a pause and from a replay: the picture stands still and the camera goes where you
// like, within sight of the car and not through what is solid. What it saves is the picture alone.
const photo=(()=>{
 const root=$('photo'),shot=$('photoSave'),REACH=70,eye=V(),dir=V(),side=V(),go=V(),spot=V(),down={};
 let on=false,from='',held=false,yaw=0,pitch=0,tilt=0,fov=55,haste=0;
 function open(){
  if(on||mode!=='pause'&&!replay.on)return;
  held=replay.still;if(replay.on)replay.hold(true);
  from=document.body.dataset.state;document.body.dataset.state='photo';on=true;root.hidden=false;
  // The picture as it is, from where the lens is now.
  camera.getWorldDirection(dir);eye.copy(camera.position);yaw=Math.atan2(-dir.x,-dir.z);pitch=Math.asin(clamp(dir.y,-1,1));tilt=0;fov=camera.fov;
  for(const k in down)delete down[k];shot.focus();draw()
 }
 function close(){
  if(!on)return;
  on=false;root.hidden=true;document.body.dataset.state=from;
  if(replay.on){replay.hold(held);$('replayPhoto').focus();replay.show()}else{draw();$('shoot').focus()}
 }
 function aim(){camera.position.copy(eye);camera.rotation.set(pitch,yaw,tilt,'YXZ');camera.fov=fov}
 function look(x,y){const k=fov*PI/180/innerHeight;yaw+=(world.mirrored?-x:x)*k;pitch=clamp(pitch+y*k,-1.5,1.5)}
 const zoom=x=>{fov=clamp(fov*x,8,95)};
 // The keys that are held, for dt seconds.
 function steer(dt){
  const key=(a,b)=>!!down[a]-!!down[b],turnBy=600*dt;
  look(turnBy*key('ArrowLeft','ArrowRight'),turnBy*key('ArrowUp','ArrowDown'));tilt=clamp(tilt+.7*dt*key('KeyZ','KeyX'),-.8,.8);
  // A tap moves it a little, holding on goes faster.
  dir.set(-sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch));side.set(cos(yaw),0,-sin(yaw));
  go.copy(dir).multiplyScalar(key('KeyW','KeyS')).addScaledVector(side,key('KeyD','KeyA')*(world.mirrored?-1:1));go.y+=key('KeyE','KeyQ');
  if(go.lengthSq()>.01){haste=min(1,haste+dt/1.6);move(go.normalize().multiplyScalar(mix(2.5,20,haste*haste)*dt))}else haste=0
 }
 function frame(dt){steer(dt);draw()}
 // Along what is solid it slides on. Over the land and the sea it stays above them.
 function move(v){
  for(let i=0;i<3&&v.lengthSq()>1e-8;i++){
   const d=v.length(),wall=replay.hit(eye,dir.copy(v).divideScalar(d),d+.4);
   if(!wall){eye.add(v);break}
   const n=spot.copy(wall.face.normal).transformDirection(wall.object.matrixWorld);if(n.dot(v)>0)n.negate();
   v.addScaledVector(n,-v.dot(n)*1.001)
  }
  const c=car.position,d=eye.distanceTo(c);if(d>REACH)eye.sub(c).multiplyScalar(REACH/d).add(c);
  toRoad(eye,run.s,spot);toRoad(eye,spot.x,spot);
  const {x:s,y:l}=spot,over=s>=-45&&abs(l)<out(s,l)+8;
  if(over)eye.y=max(eye.y,at(s,l,.25).y);
  if(!detour&&!tunnel(s))eye.y=max(eye.y,-7.5,over?-99:terrain.facet(eye.x,eye.z)+.4)
 }
 // The shutter opens and closes.
 function click(){
  if(!audio||muted)return;
  for(const [at,hz] of [[0,3400],[.075,2100]]){
   const t=audio.currentTime+at,n=audio.createBufferSource(),band=audio.createBiquadFilter(),gain=audio.createGain();
   n.buffer=fxNoise;band.type='bandpass';band.frequency.value=hz;gain.gain.setValueAtTime(.9,t);gain.gain.exponentialRampToValueAtTime(.001,t+.045);
   n.connect(band).connect(gain).connect(speaker);n.start(t,Math.random());n.stop(t+.05)
  }
 }
 // One picture as large as the screen twice over, but no wider than 4K.
 async function save(){
  if(!on||shot.disabled)return;
  click();
  const was=renderer.getPixelRatio(),size=k=>{renderer.setPixelRatio(k);graphics.shade.resize();draw()};
  shot.disabled=true;let blob;
  try{
   size(max(was,min(3840/innerWidth,2*devicePixelRatio,renderer.capabilities.maxTextureSize/max(innerWidth,innerHeight))));
   let picture=renderer.domElement;
   if(world.mirrored){const c=document.createElement('canvas'),x=c.getContext('2d');c.width=picture.width;c.height=picture.height;x.scale(-1,1);x.drawImage(picture,-c.width,0);picture=c}
   const ready=new Promise(done=>picture.toBlob(done,'image/png'));size(was);blob=await ready
  }catch{size(was)}
  if(blob){
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='SORA '+(detour?.name||world.district(clamp(run.s,0,total)))+' '+clock(run.time).replace(/[:.]/g,'-')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2e4);
   if(!reduceMotion)renderer.domElement.animate([{filter:'brightness(2.4)'},{filter:'none'}],{duration:320})
  }
  shot.lastChild.textContent=blob?'SAVED':'TRY AGAIN';
  setTimeout(()=>{shot.disabled=false;shot.lastChild.textContent='SAVE PHOTO'},1200)
 }
 $('shoot').onclick=open;$('photoClose').onclick=close;shot.onclick=save;
 addEventListener('pointermove',e=>{if(on&&e.buttons&1&&!e.target.closest?.('.reel'))look(e.movementX,e.movementY)});
 addEventListener('wheel',e=>{if(on)zoom(1.0012**e.deltaY)},{passive:true});
 addEventListener('blur',()=>{for(const k in down)delete down[k]});
 addEventListener('keyup',e=>{delete down[e.code]});
 addEventListener('keydown',e=>{
  if(!on||e.altKey||e.ctrlKey||e.metaKey||['KeyM','KeyN','Tab'].includes(e.code))return;
  e.stopImmediatePropagation();down[e.code]=true;
  // A held Enter, also the one that opened this, would save photo after photo.
  if(e.repeat&&e.key==='Enter'){e.preventDefault();return}
  if(['Enter','Space'].includes(e.code)&&e.target.closest?.('button'))return;
  e.preventDefault();if(e.key==='+'||e.key==='=')zoom(.93);else if(e.key==='-')zoom(1/.93);
  if(e.repeat)return;
  if(['Escape','KeyF','KeyP'].includes(e.code))close();else if(e.code==='Enter')save()
 },true);
 return {open,close,aim,frame,steer,save,look,zoom,get on(){return on},get eye(){return eye},get view(){return {yaw,pitch,tilt,fov}}}
})();
