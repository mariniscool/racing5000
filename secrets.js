'use strict';
// Secret places: a side road that leaves the route through a gap in the rail or in a tunnel's
// wall, runs through a hall of its own and comes back further on. A place is an entry of its
// world's `secrets` (secrets-sunset.js, secrets-sunrise.js):
//  id, name, hint   the hint stands in the list of secrets until it is found
//  from, to         where its road leaves and joins the route again. `to` is where a section
//                   begins (32 more than a multiple of 64), or the world would show too early
//  side             1: it leaves on the right, -1: on the left
//  bends            as in a world, but counted from `from` and on top of the route's own; the
//                   first leads off, and together they have to end straight
//  home             [a, b]: metres from `from` where two bends lead back to the route
//  level            [a, b, c, d, y]: from b to c metres from `from` it lies at height y, on
//                   the way there from a and back to the height of the route until d
//  hall             [a, b]: metres from `from` where the hall begins and ends
//  half             half the width of its road in the hall
//  sky              the light in the hall, as one of `skies`
//  sound            [name, level]: the recording to hear there (sounds.js)
//  open             whether it leaves in the open air: then `beside` draws the land there
//  short            whether the way in of such a place crosses the route or its land, so that
//                   from outside no more than its first 23 m may show
//  roofless         whether the sky shows in the hall
//  lamps            [s, l, h, colour, power, reach] in the hall
//  signal           the same, in metres of the route: what shines out to be found
//  site, beside     (s, d, place): 2 m of ground in the gap, and of the land beside the road there
//  mouth, make      what builds the way in and the hall: [name, from, to, builder], in metres of
//                   the side road; with a fifth value `true` in those of the route
//  move             every frame in the hall, with the seconds of the ride
// Only the time trial has them open. The ride counts as ever: s runs on as on the route, no
// one gains or loses more than a few tenths, and nobody runs into a car that comes back.
const secrets=(()=>{
 const {smoothstep:step}=T.MathUtils,smooth=(a,b,x)=>step(x,a,b),STEP=.25,LANE=5.8;
 const open=()=>!practice&&!contest().level&&!world.round;
 // The sky of the world at s as one of its own, for what fades from it.
 function snap(s){
  const {at,t}=momentAt(s),a=moments[max(at-1,0)].sky,b=moments[at].sky,o={};
  for(const k in skyNow)o[k]=a[k].map((v,i)=>mix(v,b[k][i],t));
  const p=a.beam,q=b.beam,same=p.sunny===q.sunny,x=same?t:+(t>=.5),power=same?1:x?smooth(.5,1,t):1-smooth(.1,.5,t);
  o.beam={way:p.way.map((v,i)=>mix(v,q.way[i],x)),tint:p.tint.map((v,i)=>mix(v,q.tint[i],x)*power),sunny:(x?q:p).sunny,bank:(t<.5?p:q).bank,banks:[p.bank,q.bank,t]};
  return o
 }
 // Lays the road of a place: its line in steps of STEP, then the arrays road.js swaps in.
 function survey(o,k){
  const long=o.to-o.from,{side}=o,n=long/STEP,[h1,h2]=o.home;
  const ramp=(t,[a,len,turn])=>turn*(.5-.5*cos(PI*clamp((t-a)/len)));
  const away=(t,bends)=>bends.reduce((sum,b)=>sum+ramp(t,b),0),shift=(bends,end)=>{let x=0;for(let t=0;t<end;t+=STEP)x+=sin(away(t+STEP/2,bends))*STEP;return x};
  // How far it has to turn to be back where it left.
  const back=q=>[...o.bends,[h1,(h2-h1)/2,-q],[(h1+h2)/2,(h2-h1)/2,q]];
  let lo=-1.2,hi=1.2;for(let i=0;i<40;i++){const q=(lo+hi)/2;if(shift(back(q),long)>0)lo=q;else hi=q}
  const bends=back((lo+hi)/2),line=[],aside=[];
  for(let i=0,x=0;i<=n;i++){
   const t=i*STEP,s=o.from+t,a=between(angles,s),j=floor(s),c=centers[j].clone().lerp(centers[min(j+1,o.to)],s-j);
   aside.push(x);c.x+=side*x*cos(a);c.z+=side*x*sin(a);if(o.level){const [t0,t1,t2,t3,y]=o.level;c.y=mix(c.y,y,smooth(t0,t1,t)*(1-smooth(t2,t3,t)))}line.push(c);x+=sin(away(t+STEP/2,bends))*STEP
  }
  aside[n]=0;
  const run=[0];for(let i=1;i<=n;i++)run.push(run[i-1]+line[i].distanceTo(line[i-1]));
  const stretch=run[n]/long,own=[[],[],[],[],[],[]],[mid,turned,wide,left,right,bank]=own;
  for(let i=0,j=0;i<=long;i++){
   while(j<n-1&&run[j+1]<i*stretch)j++;
   const f=clamp((i*stretch-run[j])/(run[j+1]-run[j])),t=(j+f)*STEP,s=o.from+i;
   mid.push(line[j].clone().lerp(line[j+1],f));
   const p=line[max(0,j-4)],q=line[min(n,j+5)];turned.push(i===0||i===long?angles[s]:Math.atan2(q.x-p.x,p.z-q.z));
   const end=smooth(long-140,long-70,t);wide.push(mix(mix(LANE,o.half||LANE,smooth(o.hall[0]-30,o.hall[0]+20,t)*(1-smooth(o.hall[1]-30,o.hall[1]+20,t))),halves[s],end));
   left.push(shoulders[0][s]*end);right.push(shoulders[1][s]*end)
  }
  for(let i=0;i<=long;i++){
   const own=turned[min(long,i+12)]-turned[max(0,i-12)],lean=clamp(own*.32,-.12,.12)*smooth(170,210,i)*(1-smooth(long-110,long-60,i));
   bank.push(Math.tan(lean)+tilts[o.from+i]*(1-smooth(130,180,i)+smooth(long-110,long-60,i)))
  }
  // Where the gap opens, where a car out there has left the route, and the end of the gap.
  const x=t=>mix(aside[floor(t/STEP)],aside[min(n,floor(t/STEP)+1)],t/STEP%1),even=t=>2*Math.ceil(t/2),find=v=>{let t=0;while(x(t)<v)t++;return t};
  const gap=[o.from+even(find(.35)),o.from+even(find(LANE+9.6+out(o.from+140,side)))],leave=o.from+find(6.2);
  // The side road has metres of its own: `sill` is the door in those.
  const door=gap[1]+(o.open?12:0),t=(door-o.from)/STEP,sill=o.from+mix(run[floor(t)],run[floor(t)+1],t%1)/stretch,deep=Math.ceil(sill)+10;
  return {...o,air:o.sky.sky[0],k,own,stretch,x:s=>x(clamp(s-o.from,0,long)),gap,leave,door,sill,deep,light:o.to-(o.view||150),start:o.from+o.hall[0],end:o.from+o.hall[1],groups:[],points:[]}
 }
 // The world of a step of the career (story.js) was copied before it had its places.
 if(['ride','secret'].includes(world.episode?.kind))world.secrets=worlds[world.id].secrets;
 const places=world.secrets.map(survey),flat=places.map(p=>flatSky(p.sky));
 // What the rest of the game asks while the car is on its road.
 for(const p of places){
  const {deep,start,end,to,light,k}=p,before=snap(deep),after=snap(to),fadeIn=s=>smooth(deep+6,start-8,s),fadeOut=s=>smooth(end+8,light-6,s);
  const lead=s=>{const {at,t}=momentAt(s);return t>.5?at:max(at-1,0)},first=lead(deep),last=lead(to),mine=moments.length+k;
  Object.assign(p,{
   sky(s){
    if(s<deep){const {at,t}=momentAt(s);return [moments[max(at-1,0)].sky,moments[at].sky,t]}
    return s<(start+end)/2?[before,flat[k],fadeIn(s)]:[flat[k],after,fadeOut(s)]
   },
   view(s){if(s<deep){const {at,t}=momentAt(s);return [max(at-1,0),at,t]}return s<(start+end)/2?[first,mine,fadeIn(s)]:[mine,last,fadeOut(s)]},
   inside:s=>(p.open?clamp((s-p.sill-1)/9):1)*(1-smooth(start-26,start,s)+smooth(end,end+26,s))*clamp((to-s)/14),
   dark:s=>(1-smooth(start-26,start,s)+smooth(end,end+26,s))*mix(.35,1,clamp((to-s)/18))
  });
  const {side,gap,leave}=p,normal=out(leave,side);
  p.fork={side,place:p,from:p.open?gap[0]-24:gap[0],to:p.open?gap[1]+(p.verge||60):gap[1],leave,get open(){return open()},
   gap:s=>s>=gap[0]&&s<gap[1],site:(s,d)=>p.site(s,d,p),beside:p.beside?(s,d)=>p.beside(s,d,p):null,
   // How much further out the car may go than along the rail that stood here.
   room:s=>max(0,p.x(s)+LANE-7-out(s,side)),
   clears:(s,l)=>l*side>0&&s>gap[0]-30&&s<gap[1]+(p.open?p.verge||60:0)+40&&abs(l)<p.x(min(s,gap[1]))+22,limit:5.15+normal};
  forks.push(p.fork)
 }
 // Trees and stones that the world put where a cleft has been cut.
 let weeded=false;
 const weed=()=>along(null,()=>{weeded=true;for(const p of places)if(p.open){
  const {side,fork,door}=p,mid=floor((fork.from+door)/2),q=V();
  for(const g of landmarks)for(const {instanceMatrix:m,count} of g.children)if(m)for(let i=0;i<count;i++){
   q.fromArray(m.array,16*i+12);if(q.distanceToSquared(centers[mid])>3e4)continue;
   let s=0,far=1e9;for(let j=fork.from;j<door+20;j++){const c=centers[j],e=(c.x-q.x)**2+(c.z-q.z)**2;if(e<far){far=e;s=j}}
   const a=angles[s],l=side*((q.x-centers[s].x)*cos(a)+(q.z-centers[s].z)*sin(a));
   if(l>7&&l<p.x(min(s,door))+19&&s>fork.from+4&&s<door+12){for(let k=0;k<11;k++)m.array[16*i+k]=0;m.needsUpdate=true}
  }
 }
 // The crag over a tunnel makes room for the lane in it.
 else for(const {geometry:g,userData:{from,to,row}} of terrain.crags)if(from<p.door&&to>p.gap[0])for(let s=from,k=0,a=g.attributes.position;s<to;s+=8,k++)if(s>p.gap[0]-8&&s<p.door+16){
  if(s<p.door+8)for(const i of [0,1]){const c=at(s,p.side*(p.x(min(s,p.door))+LANE+2.6+i));a.setX(k*row+i,c.x);a.setZ(k*row+i,c.z)}
  // Where it comes back it would stand across the mouth, so there it has no wall.
  if(s>p.door-8)a.setY(k*row,a.getY(k*row+1));a.needsUpdate=true
 }
 });
 // Lamps are kept as graphics.js wants them.
 const lamp=([s,l,h,color,power=8,reach=150])=>{const {r,g,b}=new T.Color(color);return {s,p:at(s,l,h),r,g,b,power,reach,indoor:true}};
 for(const p of places){p.shine=(p.signal?.(p)||[]).map(lamp);along(p,()=>{p.bright=p.lamps(p).map(lamp)})}
 // Three forgiving lines to aim for. Only the player's lateral position at the
 // crossing counts, independent of how often the scene happens to be drawn.
 let hits=0,passed=0,sets=0;
 for(const p of places)p.badges=p.tokens[2].map((l,i)=>({s:mix(p.start,p.end,.215+.33*i),l}));
 function badges(p){
  for(const b of p.badges){
   b.object=den.loose(q=>den.badge(q,p.tokens));
   b.base=azure.stand(b.s,0,0,-PI/2).setPosition(at(b.s,b.l,1.5));
   b.object.to(b.base)
  }
 }
 function collect(p,d,s0){
  if(passed===3||d.s<p.start||!open())return;
  for(const {s,l} of p.badges){
   if(s0>=s||d.s<s)continue;
   passed++;
   if(abs(d.offset-l)<=2.15){
    hits++;
    if(audio&&!muted)note(72+hits*3,.32,.045,audio.currentTime,fxBus)
   }
   if(hits===3){
    const first=!replay.on&&log.add('set-'+p.id),n=first?pay.set:pay.repeat,sweep=++sets===places.length;
    purse.bonus('SECRET SET',n);
    if(sweep)purse.bonus('ALL NINE',pay.sweep);
    const [a,b,c]=$('secretNote').children;
    a.textContent=sweep?'ALL NINE':first?'NEW COLLECTION':'COLLECTION';
    b.textContent=p.tokens[0]+' 3 / 3';
    c.textContent='+'+dollars(n)+(sweep?' +'+dollars(pay.sweep):'');seen=p;seenAt=d.time
   }
  }
 }
 // ---- Building. A place is made in pieces, in idle time once the world stands, or at once
 // when the car gets near. Each piece is a group with a mesh per material.
 const queue=places.flatMap(p=>{
  // The rock round the end of a tunnel is the first thing to stand in the way.
  const [,end=p.short?0:1e9]=tunnelRanges.find(([a,b])=>p.door>a&&p.door<b)||[];p.plug=min(p.start,max(p.deep+13,end-12+p.sill-p.door));
  return [[p,true,'fence',...p.gap,fence,true],[p,true,'plug',p.plug,p.plug,plug],...p.mouth(p).map(m=>[p,true,...m]),...p.make(p).map(m=>[p,false,...m]),[p,false,'collection',p.start,p.end,badges]]
 });
 // What closes it in a contest.
 function fence({gap:[a,b],side:d}){
  for(let s=a;s<b;s+=4){const l=d*(7.5+out(s,d));box(s+2,l,.16,.7,.32,4.1,0xb8b2a8,surface.plaster);box(s+2,l,.62,.34,.62,4.06,(s-a)%8?0xf2ede2:0xe0402c);if((s-a)%8===0)box(s+.2,l,1.05,.2,.2,.2,0xffb040,lit)}
 }
 // What shines at the end of the way in as long as the world outside shows, as that runs
 // through the hall. It clears up once the car is in the passage.
 function plug({plug:s,air}){const c=new T.Color(air),r=den.passage()(s,0).map(([l,y])=>[1.2*l,1.15*y]);for(let i=0;i<r.length-1;i++)quad(lit,at(s,0,0),at(s,...r[i]),at(s,...r[i+1]),at(s,...r[i+1]),c)}
 function raise([p,entry,name,from,to,make,route]){
  const kept=[group,buffers,indoor,seed];
  group=new T.Group();group.name=p.id+' '+name;group.userData={from,to,entry,fence:name==='fence',plug:name==='plug'};buffers=new Map();indoor=0;seed=71*(p.k+1);
  along(route?null:p,()=>make(p));den.bake(group);
  if(name==='plug')for(const o of group.children)o.material=p.veil=new T.MeshBasicMaterial({color:p.air,transparent:true,fog:false,side:T.DoubleSide});
  group.visible=false;scene.add(group);p.groups.push(group);cold.push(group);[group,buffers,indoor,seed]=kept
 }
 // Leave inaccessible rooms unbuilt behind their fences. Switching back
 // to time trial lets the idle builder resume the same queue.
 const needed=([,entry])=>entry||open();
 function build(s){
  for(let i=0;i<queue.length;){
   const item=queue[i],[p]=item;
   if(s>p.from-700&&s<p.to&&needed(item))raise(queue.splice(i,1)[0]);else i++
  }
 }
 // Each is drawn once in idle time as well, and again at another level, which has shaders of
 // its own.
 let idle=false,cold=[],level=-1;
 function spare(){
  if(graphics.level!==level){level=graphics.level;cold=places.flatMap(p=>p.groups)}
  const visible=g=>g.userData.entry||open();
  if(idle||!queue.some(needed)&&!cold.some(visible))return;idle=true;
  const next=()=>{
   idle=false;
   const i=queue.findIndex(needed),j=cold.findIndex(visible);
   if(i>=0)raise(queue.splice(i,1)[0]);else if(j>=0)graphics.warm(cold.splice(j,1)[0]);
   spare()
  };
  if(typeof requestIdleCallback==='function')requestIdleCallback(next,{timeout:4000});else setTimeout(next,60)
 }
 // ---- The ride.
 const jolt={eye:V(),look:V()},spot=V();let taken=[],was=false,seenAt=-9,seen=null;
 const deep=s=>detour!==null&&s>=detour.deep;
 const view=s=>[at(s-7.4,run.follow,2.2),at(s+12,run.offset*.76)];
 // The camera glides from what it saw to what it would see on the road it is on now.
 const ease=([eye,look],s)=>{const [eye2,look2]=view(s);jolt.eye.copy(eye).sub(eye2);jolt.look.copy(look).sub(look2)};
 function enter(p,d){
  const h=heading(d.s),seen=view(d.s),here=at(d.s,d.offset);
  hits=passed=0;take(p);taken.push(p.k);toRoad(here,d.s,spot);
  const {s,offset}=d,turned=heading(spot.x)-h,most=half(spot.x)-1.9;
  d.s=spot.x;d.offset=clamp(spot.y,-most,most);d.follow=d.offset*.73;d.contact=false;
  // The car looks and drives on as it did; the new road turns away under it.
  d.lateral-=.7*d.speed*turned;d.slip-=turned;pose.yaw-=turned;pose.slip-=turned;
  ease(seen,d.s)
 }
 // After each step of the drive, s0 being where the car came from.
 function tick(d,s0,dt){
  const fade=exp(-3.4*dt);jolt.eye.multiplyScalar(fade);jolt.look.multiplyScalar(fade);
  if(!detour){
   // In: past the edge of the road, or on the way there with the wheel held over.
   for(const {side,place,leave,limit} of forks)if(s0<leave&&d.s>=leave&&!d.wreck&&(d.offset*side>limit||!d.drifting&&d.steer*side>.6&&d.offset*side>limit-2.9)&&open())return enter(place,d);
   return
  }
  // Its metres are as many as those of the route it leaves out, and a little longer, so that
  // none of them wins time on a drive with nitro.
  d.s=s0+(d.s-s0)/(1.04*max(1,detour.stretch));
  if(s0<detour.start&&d.s>=detour.start)found(detour);
  collect(detour,d,s0);
  if(d.s>=detour.to){const seen=view(d.s);take(null);ease(seen,d.s);d.safe=max(d.safe,1.6)}
 }
 function reset(){take(null);hits=passed=sets=0;taken=[];jolt.eye.set(0,0,0);jolt.look.set(0,0,0);seen=null}
 // The landmarks that stand where the way out of a place runs, which has to be dark.
 function stands(p){
  if(p.inWay)return p.inWay;
  const list=[],q=V();for(let s=p.light;s<p.to-8;s+=6)list.push(centers[s]);
  const hit=(q,r)=>list.some(c=>abs(q.y-c.y-3)<6+r&&(q.x-c.x)**2+(q.z-c.z)**2<(10+r)**2);
  return p.inWay=new Set(landmarks.filter(g=>g.children.some(({geometry:o,instanceMatrix:m,count})=>{
   if(m){for(let i=0;i<count;i++)if(hit(q.fromArray(m.array,16*i+12),8))return true;return false}
   const a=o.attributes.position,{center,radius}=o.boundingSphere||(o.computeBoundingSphere(),o.boundingSphere);if(!hit(center,radius))return false;
   for(let i=0;i<a.count;i+=3)if(hit(q.fromBufferAttribute(a,i),0))return true;return false
  })))
 }
 // Every frame, once the world has said what shows: which of it can be seen from here.
 function draw(s){
  if(!weeded&&landmarks.length)weed();build(s);spare();
  const inner=deep(s),outside=!inner||s>=detour.light;
  for(const p of places){
   const on=detour===p;
   for(const g of p.groups){const {from,to,entry}=g.userData;g.visible=entry?s>p.gap[0]-330&&s<p.deep+110&&(on||s<p.door+30)&&!(g.userData.fence&&open())&&!(g.userData.plug&&on&&s>p.deep+12):on&&to>s-(roaming()?160:24)&&from<s+330}
   if(p.veil)p.veil.opacity=on?clamp(1-(s-p.deep)/12,0,1):1;
   if(on){
    p.move?.(skyTime.value,s,p);
    for(const b of p.badges)if(b.object){
     b.object.visible=s<b.s+1;
     b.object.matrix.copy(b.base);b.object.matrix.elements[13]+=.17*sin(skyTime.value*3+b.s);b.object.matrixWorldNeedsUpdate=true
    }
   }
  }
  if(inner){
   for(const p of parts)p.visible=outside&&p.visible&&p.userData.s>=detour.to-1;
   for(const g of landmarks)g.visible=outside&&shows(g,floor((s+32)/64)*64)&&!stands(detour).has(g)
  }else if(was)for(const g of landmarks)g.visible=shows(g,floor((s+32)/64)*64);
  if(inner||was){for(const o of [terrain.root,water,leaves,turf,sweep.mesh])if(o)o.visible=outside;sky.visible=outside||!!detour.roofless}
  was=inner;motes.draw(inner&&!outside?detour.dust:null,s);
  // The name of what was found, for four seconds.
  const age=seen?run.time-seenAt:9,on=mode==='drive'&&age<4.2;
  hud('secretNote','opacity',on?min(1,age/.25,(4.2-age)/.5).toFixed(2):0)
 }
 function found(p){
  const fresh=!practice&&!replay.on&&log.add(p.id),won=fresh?prizes():[];seen=p;seenAt=run.time;
  const [a,b,c]=$('secretNote').children;a.textContent=fresh?'SECRET FOUND':'SECRET PLACE';b.textContent=p.name;c.textContent=fresh?log.found(world.id)+' / '+places.length+' · +'+dollars(pay.secret)+won.map(x=>' · NEW PAINT '+x.name).join(''):'';
  if(fresh)purse.bonus('SECRET PLACE',pay.secret);
  if(audio&&!muted){const t=audio.currentTime;(fresh?[62,69,74,78,81,86]:[69,74]).forEach((key,i)=>note(key,1.5,.05,t+.09*i,fxBus))}
 }
 // Dust, drips or sparks in the air of a hall: points in a box that follows the camera.
 const motes=(()=>{
  let o;
  const make=()=>{
  o=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(Array.from({length:1500},(_,i)=>(i*[.61803399,.75487766,.56984029][i%3]+.1379*i)%1*(i%3===1?18:44)),3)),new T.ShaderMaterial({
   ...added,uniforms:{seconds:skyTime,pixels:heightPixels,hue:{value:V()},fall:{value:0},size:{value:.05}},
   vertexShader:`uniform float seconds,pixels,fall,size;varying float a;
   void main(){
    vec3 q=position+vec3(.8*sin(position.y*.7+seconds*.5),-fall*seconds,.8*cos(position.x*.6+seconds*.4));
    vec3 p=cameraPosition+mod(q-cameraPosition+vec3(22.,5.,22.),vec3(44.,18.,44.))-vec3(22.,5.,22.);
    vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(pixels*projectionMatrix[1][1]*size/max(.2,-v.z),1.,14.);
    a=(.45+.55*sin(seconds*1.7+position.x*9.))*smoothstep(2.,6.,-v.z)*(1.-smoothstep(14.,22.,-v.z));
   }`,
   fragmentShader:`uniform vec3 hue;varying float a;void main(){vec2 p=gl_PointCoord*2.-1.;gl_FragColor=vec4(hue,a*max(0.,1.-dot(p,p)));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`}));
  o.geometry.setDrawRange(0,500);o.frustumCulled=false;o.renderOrder=3;scene.add(o)
  };
  return {draw(dust){if(!o&&dust)make();if(o)o.visible=!!dust&&graphics.level>0;if(!dust)return;const {r,g,b}=new T.Color(dust[0]),u=o.material.uniforms;u.hue.value.set(r,g,b).multiplyScalar(dust[3]||1);u.fall.value=dust[1];u.size.value=dust[2]}}
 })();
 // What was found, in this browser only. Never throw it away.
 const log=(()=>{
  const KEY='sora-secrets',here=new Set();
  const read=()=>{try{const a=JSON.parse(localStorage.getItem(KEY));return Array.isArray(a)?a.filter(x=>typeof x==='string'):[]}catch{return []}};
  const all=()=>new Set([...read(),...here]);
  let dirty=false;
  function retry(){
   if(!dirty)return;
   try{localStorage.setItem(KEY,JSON.stringify([...all()]));dirty=false}catch{}
  }
  return {retry,has:id=>all().has(id),forget(){here.clear();dirty=false},
   add(id){if(all().has(id))return false;here.add(id);dirty=true;retry();return true},
   found:w=>worlds[w].secrets.filter(({id})=>all().has(id)).length}
 })();
 // The paints for finding them all, those of one road and that of the first three. Returns what is new.
 const roads=Object.keys(worlds).filter(id=>worlds[id].secrets.length&&!locked(worlds[id])),first=roads.filter(id=>!worlds[id].after),left=id=>worlds[id].secrets.length-log.found(id);
 const prizes=()=>shop.paint.filter(x=>x.secret&&!(x.secret==='all'?first:[x.secret]).some(left)&&wallet.award('paint',x.id));
 // One that was won but couldn't be stored then.
 prizes();
 // The list in the menu: what was found, and a hint for what wasn't.
 const el=(tag,cls,...inside)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.append(...inside);return e};
 function prize(x,road){
  const own=wallet.has('paint',x.id),chip=el('i');chip.style.setProperty('--c','#'+new T.Color(x.color).getHexString());
  return el('p','prize'+(own?' own':''),chip,own?'The paint '+x.name+' is yours':(road?'All three':'All nine places'+(roads.length>first.length?' below the clouds':''))+' win the paint '+x.name)
 }
 function list(){
  $('secretPays').textContent=dollars(pay.secret);$('secretSweep').textContent=dollars(pay.sweep);
  $('secretList').replaceChildren(...roads.map(id=>{
   const w=worlds[id],head=el('h3','',w.name);
   if(w.id===world.id||world.round||world.episode)head.append(el('small','',log.found(id)+' / '+w.secrets.length));else{const a=el('a','','Go there ↗');a.href=w.query;head.append(a)}
   return el('section','',head,prize(shop.paint.find(x=>x.secret===id),true),el('div','places',...w.secrets.map(p=>{
    if(!log.has(p.id))return el('figure','',el('div','','?'),el('figcaption','hint',p.hint));
    const img=el('img');img.src=secretPictures[p.id];img.alt='';return el('figure','',el('div','',img),el('figcaption','',p.name,el('small','',p.tokens[0]+(log.has('set-'+p.id)?' · 3 / 3':' · COLLECT 3'))))
   })))
  }),el('section','',prize(shop.paint.find(x=>x.secret==='all'),false)))
 }
 return {places,skies:flat,list,get hits(){return hits},get tally(){return roads.reduce((n,id)=>n+log.found(id),0)+' / '+roads.reduce((n,id)=>n+worlds[id].secrets.length,0)},step:tick,draw,reset,jolt,log,LANE,
  lamps:from=>places.flatMap(p=>[...p.shine,...detour===p?p.bright:[]]).filter(l=>l.s>=from&&l.s<from+32+l.reach),
  // Before this s nothing of the world is in sight, and which list of lamps is on.
  get beyond(){return deep(run.s)?detour.to:-1e9},get sees(){return detour?2*detour.k+1+deep(run.s):0},
  get taken(){return taken},build(){while(queue.length)raise(queue.shift())}}
})();
