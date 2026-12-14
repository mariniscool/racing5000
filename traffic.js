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
 let passes,walks,carAt=null,road=null,side=1,across=0,waiting=false,guiding=false;
 const choose=a=>a[floor(Math.random()*a.length)];
 function reset(){
  passes=(shortRide?[choose([130,1160])]:[300,3500,5010]).map(n=>n+Math.random()*90);
  walks=shortRide?[choose(crossings)]:[choose(crossings.slice(0,2)),choose(crossings.slice(2))];
  carAt=road=null;waiting=guiding=other.visible=walker.visible=false;warning.hidden=true;
 }
 function tick(d,dt,previous){
  if(carAt===null&&d.s>=passes[0]){passes.shift();carAt=d.s+215}
  if(carAt!==null){
   carAt-=16*dt;
   const gap=carAt-d.s;
   // Ease the player out of the opposing lane if they don't move over.
   if(gap<95&&gap>-6){
    const limit=-5.48+5.68*clamp((95-gap)/84);
    if(d.offset<limit){
     d.offset=limit;d.lateral=max(0,d.lateral);
     if(!guiding){d.speed*=.74;d.boost=0;d.spoiled=guiding=true}
    }
   }
   if(gap< -16){carAt=null;guiding=false}
  }
  if(road===null&&walks.length&&walks[0]-d.s<clamp(d.speed*4.65,150,260)){
   road=walks.shift();side=Math.random()<.5?1:-1;across=-7.55;
  }
  if(road===null)return;
  across+=dt*1.65;
  const gap=road-d.s;
  const eta=clamp(gap/max(d.speed,14),0,2.4);
  const ahead=side*(across+eta*1.65);
  const width=1.8+1.4*abs(sin(d.slip));
  const danger=abs(ahead-d.offset)<width||abs(side*across-d.offset)<width;
  if(gap>0&&gap<95&&danger){
   // Cap approach speed progressively; keep the car before the zebra crossing.
   const cap=sqrt(2*21*max(0,gap-8));
   if(d.speed>cap){
    d.speed=cap;d.s=previous+cap*dt;d.boost=0;d.spoiled=true;
    waiting=true;
   }
  }else waiting=false;
  // Protect the crossing if the driver changes direction at the last instant.
  if(abs(gap)<3.6){
   const x=side*across,clearance=1.65+1.25*abs(sin(d.slip));
   if(abs(d.offset-x)<clearance){
    const safeSide=Math.sign(d.offset-x)||-side;
    d.offset=x+safeSide*clearance;
    d.lateral=0
   }
  }
  if(gap< -14||across>7.7){road=null;waiting=false}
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
   walker.rotation.y=-heading(road)+(side<0?PI:0);
   walker.userData.walk(across*5.2);
   const size=clamp((road-d.s)*.033,.68,3.8);
   marker.scale.setScalar(size);
   marker.position.y=2.04+size*.5;
   distance=road-d.s;
   if(distance>0)label=waiting?'Remhulp · even wachten':'Zebrapad · wijk uit of rem';
  }
  warning.hidden=!label||mode!=='drive';
  if(!warning.hidden){
   warning.textContent=label+'　'+Math.ceil(distance)+' m';
   warning.classList.toggle('urgent',walker.visible)
  }
 }
 reset();
 return {tick,draw,reset}
})();
