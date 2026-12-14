'use strict';
// A single encounter at a time. Spawn locations are spaced away from crossings.
const traffic=(()=>{
 const other=makeOncoming(),walker=makeWalker(),lane=-3.52;
 scene.add(other,walker);
 // Marker stays above the walker, visible against bright shop windows.
 const icon=texture(96,96,c=>{
  c.lineJoin='round';c.lineWidth=7;c.strokeStyle='#35132e';c.fillStyle='#ffdc78';
  c.beginPath();c.moveTo(12,21);c.lineTo(48,40);c.lineTo(84,21);
  c.lineTo(84,52);c.lineTo(48,79);c.lineTo(12,52);c.closePath();c.fill();c.stroke()
 });
 const marker=new T.Sprite(new T.SpriteMaterial({map:icon,transparent:true,depthWrite:false}));
 walker.add(marker);
 const warning=$('hazard');
 let passes,walks,carAt=null,road=null,side=1,across=0;
 const choose=a=>a[floor(Math.random()*a.length)];
 function reset(){
  passes=(shortRide?[choose([130,1160])]:[300,3500,5010]).map(n=>n+Math.random()*90);
  walks=shortRide?[choose(crossings)]:[choose(crossings.slice(0,2)),choose(crossings.slice(2))];
  carAt=road=null;walker.rotation.set(0,0,0);marker.visible=true;other.visible=walker.visible=false;warning.hidden=true;
 }
 // Project both vehicle footprints on the road and car axes.
 function overlap(d,x,z,w,l){
  const c=cos(d.slip),q=sin(d.slip),a=abs(q);
  return abs(x)<w+c+2.15*a && abs(z)<l+a+2.15*c &&
   abs(x*c-z*q)<1+w*c+l*a && abs(x*q+z*c)<2.15+w*a+l*c;
 }
 function tick(d,dt){
  if(carAt===null&&d.s>=passes[0]){passes.shift();carAt=d.s+215}
  if(carAt!==null){
   carAt-=16*dt;
   const gap=carAt-d.s;
   if(overlap(d,lane-d.offset,gap,.96,2.1))return 'car';
   if(gap< -16)carAt=null;
  }
  if(road===null&&walks.length&&walks[0]-d.s<clamp(d.speed*4.65,150,260)){
   road=walks.shift();side=Math.random()<.5?1:-1;across=-7.55;
  }
  if(road===null)return;
  across+=dt*1.65;
  const gap=road-d.s;
  if(overlap(d,side*across-d.offset,gap,.29,.29))return 'walker';
  if(gap< -14||across>7.7)road=null;
 }
 function draw(d){
  let label='',distance=0;
  other.visible=carAt!==null;walker.visible=road!==null;
  if(other.visible){
   other.position.copy(at(carAt,lane,.028));
   other.rotation.set(Math.atan((at(carAt+1).y-at(carAt-1).y)/2),-heading(carAt),0,'YXZ');
   distance=carAt-d.s;
   if(distance>0&&distance<175)label='Tegenligger · houd rechts';
  }
  if(walker.visible){
   walker.position.copy(at(road,side*across,abs(across)>7.13?.24:.034));
   marker.visible=mode!=='crash';
   walker.rotation.set(0,-heading(road)+(side<0?PI:0),0,'YXZ');
   for(const part of walker.children)if(part.isMesh&&part.material.transparent)part.visible=true;
   walker.userData.walk(across*5.2);
   const size=clamp((road-d.s)*.033,.68,3.8);
   marker.scale.setScalar(size);
   marker.position.y=2.04+size*.5;
   distance=road-d.s;
   if(distance>0)label='Zebrapad · wijk uit of rem';
  }
  warning.hidden=!label||mode!=='drive';
  if(!warning.hidden){
   warning.textContent=label+'　'+Math.ceil(distance)+' m';
   warning.classList.toggle('urgent',walker.visible)
  }
 }
 reset();
 return {tick,draw,reset,walker,other,crossX:()=>side*across,crossS:()=>road,direction:()=>side}
})();
