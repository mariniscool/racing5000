'use strict';
// The police of a chase (chase.js). The first part is what they do and has no DOM or
// WebGL: up to five cars that hunt the player, roadblocks, a helicopter that throws
// strips of spikes, and how near the player is to being caught. As in a race the cars
// are driven by driveStep on tyres that hold any bend, and all dice come from the seed,
// so the same chase with the same driving ends the same. policeCars() below draws them.
const police=(()=>{
 // pace: what a car holds in the long run (m/s, in the coupé that tops out at 70; in
 // another car the same share of its own): who drifts for nitro gets away from it.
 // It drives harder until it has caught up, and for some `stay` s after.
 // units: how many hunt at once, for each heat. every: seconds between attacks, back:
 // until a car that is out gets relieved. patience: how long the player can be slow with
 // police beside them before it is over (s), boxed: the same at speed with one car beside
 // them, two are faster. apart: metres between roadblocks, gap: the least that stays open
 // in one. drops: seconds between two strips of spikes. brave: how near a roadblock they
 // still attack (m). crew: how many attack at once. blows: how often one swings into the
 // player before it falls back, windup: seconds beside them before each, bite: the share
 // of the speed one costs. ram: what a hit with nitro takes of a car, which is out when
 // nothing is left of it.
 const levels=[null,
  {name:'EASY',about:'Two cars, later three',pace:64,stay:9,units:[1,2,2,3,3],every:4.2,back:8,patience:5.5,boxed:16,apart:1150,gap:5,drops:0,brave:190,crew:1,blows:1,windup:.7,bite:.045,ram:.6},
  {name:'MEDIUM',about:'They ram and box you in',pace:70,stay:13,units:[2,2,3,3,4],every:2.6,back:5.5,patience:5,boxed:12,apart:820,gap:4.4,drops:11,brave:110,crew:2,blows:2,windup:.4,bite:.065,ram:.4},
  {name:'HARD',about:'They all come for you',pace:75,stay:18,units:[2,3,4,5,5],every:1.4,back:4,patience:4.2,boxed:8.5,apart:640,gap:4,drops:7.5,brave:75,crew:2,blows:3,windup:.28,bite:.09,ram:.34}];
 // Heat goes up along the way, wherever the player is by then.
 const steps=[0,.14,.34,.56,.78],heatAt=s=>steps.findLastIndex(x=>s>=x*total)+1;
 // Below this speed (m/s) the police can box somebody in, and from this far (m).
 const SLOW=34,CLOSE=17,LENGTH=4.3,SPIKED=4.5;
 let level=levels[1],scale=1,dice=1,units=[],blocks=[],spikes=[],wrecks=[],heli=null,caught=0,wait=0,flat=0,own=null,tapped=null,events=[],now=0,held=false,sent=0;
 const rand=()=>(dice=dice*16807%2147483647)/2147483647,pick=list=>list[floor(rand()*list.length)];
 const {meet,touching,steerTo,room}=rivals;
 const clear=(s,before,after)=>!crossings.some(x=>x>s-before&&x<s+after)&&![...ramps.map(([lip])=>lip),busJump].some(lip=>lip>s-before&&lip-22<s+after)&&!pads.some(([p])=>abs(p-s)<12);
 const dark=(a,b)=>tunnelRanges.some(([from,to])=>from<b&&to>a);
 // Where a roadblock can stand: on open road that shows it long enough to steer round.
 const spots=[];
 for(let s=200;s<total-60;s+=5){
  let ok=half(s)>=5.4&&clear(s,75,25)&&!dark(s-70,s+20);
  for(let q=max(0,s-190);ok&&q<=s+20;q+=5)ok=abs(turn(q))<.13;
  if(ok)spots.push(s)
 }
 // Where bends give nitro. Between two that lie far apart hardly anybody can break
 // out, so there the bar of an arrest fills slower.
 const chances=[0,...pads.map(([s])=>s),total];
 for(let s=0;s<total;s+=5)if(abs(turn(s))>.24)chances.push(s);
 chances.sort((a,b)=>a-b);
 const ease=s=>{const i=max(1,chances.findIndex(x=>x>s));return clamp(300/(chances[i]-chances[i-1]),.5,1)};
 // What stands across the road at s, from the left: cars, fences and one open gap. A
 // fence breaks, a car doesn't.
 function makeBlock(s,i,heavy){
  const wide=2*half(s)-.6,x0=-wide/2,gap=max(level.gap,min(5.4,wide*.33)),b={s,i,kind:'cars',cars:[],fences:[],flares:[],done:false,hit:false};
  const at=[-1,0,1][floor(rand()*3)]*(wide-gap)/2,left=at-gap/2-x0,right=-x0-at-gap/2;b.gap=at;
  const fill=(from,room,out)=>{
   // Cars from the gap to the rail, as many as fit; fences in what is left.
   let n=min(floor((room+.5)/4.7),level===levels[1]?1:2),x=from;
   while(n-->0){const c={s:s+(rand()-.5)*1.4,offset:x+out*2.35,slip:PI/2*out+(rand()-.5)*.35,kind:heavy&&rand()<.45?1:0,y:0,speed:0,lateral:0,gone:false};b.cars.push(c);x+=out*4.7;room-=4.7}
   for(;room>1.1;room-=2.3){const w=min(2.1,room);b.fences.push({s:s-.4,offset:x+out*w/2,wide:w,broken:0});x+=out*2.3}
  };
  if(left>1)fill(at-gap/2,left,-1);if(right>1)fill(at+gap/2,right,1);
  // Flares lead past the cars to the gap.
  for(let k=1;k<5;k++)for(const d of [-1,1]){const l=at+d*(gap/2+.35*k*k*.5);if(abs(l)<half(s)-.8)b.flares.push({s:s-5-9*k,offset:l})}
  return b
 }
 // Behind a ramp: whoever takes the jump flies over the cars.
 function jumpBlock(lip,lane,i){
  const s=lip+19,b={s,i,kind:'jump',cars:[],fences:[],flares:[],done:false,hit:false,lip,lane,gap:null};
  b.cars.push({s,offset:lane,slip:PI/2,kind:0,y:0,speed:0,lateral:0,gone:false});
  return b
 }
 function reset(n,seed,d){
  level=levels[n];own=d.tune;scale=handling[d.car].top/handling.coupe.top;
  dice=(seed*7919+n*104729)%2147483647;for(let i=0;i<9;i++)rand();
  units=[0,1,2,3,4].map(i=>({i,state:'away',kind:0,d:null,pose:null,to:0,tick:2*i,act:'tail',t:0,since:0,side:1,wait:0,touch:0,struck:0,braking:false,armour:1,daze:0,twist:0,twisting:0,scraped:false}));
  spikes=[];wrecks=[];events=[];heli={on:false,s:0,l:0,h:60,vs:0,vl:0,since:0,wait:0,drop:level.drops,dive:0};caught=wait=flat=now=sent=0;held=false;tapped=null;
  blocks=[];
  const jumps=[...rampLanes,...busJump>0?[[busJump,1.3]]:[]].filter(([lip])=>lip>total*.12&&lip<total-150);
  for(const [lip,lane] of jumps)blocks.push(jumpBlock(lip,lane,blocks.length));
  for(let want=max(560,total*.09);want<total-120;){
   const s=spots.find(x=>x>=want&&blocks.every(b=>abs(b.s-x)>230));if(!s)break;
   blocks.push(makeBlock(s,blocks.length,heatAt(s)>3));want=s+level.apart*(.8+.45*rand())
  }
  blocks.sort((a,b)=>a.s-b.s);
  // The first car stands beside the road and waits for somebody too fast.
  let s=min(140,total*.4);while(s<total*.5&&(!clear(s,25,25)||dark(s-20,s+60)))s+=5;
  park(units[0],s)
 }
 function make(u,s,offset,speed,kind){
  const d=Object.assign(createDrive('coupe'),{s,offset,speed,follow:offset,glued:true});
  d.tune={...handling.coupe,top:102*scale,pull:handling.coupe.pull*1.7};
  Object.assign(u,{state:'hunt',kind,d,pose:null,to:offset,act:'tail',t:0,since:0,side:rand()<.5?-1:1,wait:1.5+level.every*rand(),touch:0,struck:0,hit:0,swung:false,blows:0,met:0,reverse:0,braking:false,armour:1,daze:0,twist:0,twisting:0,scraped:false});
 }
 const park=(u,s)=>{const side=rand()<.65?1:-1;make(u,s,side*(half(s)-1.45),0,0);u.state='parked'};
 const say=(type,s,offset,more)=>events.push({type,s,offset,...more});
 const hunters=()=>units.filter(u=>u.state==='hunt'),boosted=d=>d.boost>0||d.pad>0;
 // A police car that is out: it tumbles on by itself and lies there smoking.
 function flip(c,kind,speed,side,rise){
  wrecks.push({s:c.s,offset:c.offset,y:max(.02,c.y),yaw:c.slip,roll:0,vs:speed,vl:side*(2.5+3*rand()),vy:rise,spin:side*(5+3*rand()),turn:(rand()-.5)*5,kind,bent:side>0?-1:1,age:0});
  if(wrecks.length>7)wrecks.shift()
 }
 function takedown(u,p,why){
  const d=u.d,side=Math.sign(d.offset-p.offset)||1;
  flip(d,u.kind,d.speed*.75+p.speed*.2,side,3.6+2.2*rand());u.state='away';u.d=null;wait=max(wait,level.back);if(!held)caught=clamp(caught-.2);
  say('takedown',d.s,d.offset,{why,side})
 }
 // A hard hit takes part of a car and throws it to `side`, turning round. Nobody steers it for
 // a moment, then it comes back, slower and smoking, until nothing is left. Returns whether
 // it is out.
 function strike(u,p,much,why,side,force=1){
  const d=u.d;u.armour-=much*(u.kind?.6:1);
  if(u.armour<.03){takedown(u,p,why);return true}
  letGo(u,level.every*(.8+.6*rand()));u.daze=1.3+.6*rand();u.scraped=false;u.met=0;u.since=min(u.since,3);u.bent=-side;u.twisting-=side*force*(u.kind?6:9+9*(rand()<.35));
  d.lateral=side*force*(u.kind?8:12);d.boost=d.pad=0;if(!held)caught=clamp(caught-.08);
  say('ram',(d.s+p.s)/2,(d.offset+p.offset)/2,{side,force,why,u});return false
 }
 function crashed(p){wreck(p);p.y=p.vy=0;p.air=false;say('crash',p.s,p.offset)}
 // Lets go and falls in behind.
 const letGo=(u,wait)=>{u.act='tail';u.t=u.hit=u.blows=0;u.swung=false;if(wait)u.wait=wait};
 // Where a hunter wants to be and how fast, by what it is up to.
 function plan(u,p,dt){
  const d=u.d,gap=p.s-d.s,over=p.s>=total,fresh=u.met?9*clamp(1.4-(u.since-u.met)/level.stay):20*clamp((gap-6)/40)*clamp(2-u.since/14),pace=(level.pace+u.i*.35+fresh-5*(1-u.armour))*scale;
  if(gap<17)u.met||=u.since;
  if((over||held||p.speed<14)&&u.act!=='tail')letGo(u);
  const beside=(side,by)=>clamp(p.offset+side*by,-room(p.s,-1),room(p.s,1));
  if(over||held&&gap>-6){
   // Round a car that is caught, where the camera looks past them, or before the line
   // once it is over.
   const [ds,dl]=[[7.2,.8],[1,-3],[-12,-1.5],[6.4,-3.6],[-13,2]][u.i],rest=(over?total-10-7*u.i:p.s+ds)-d.s;
   return {to:over?d.offset:beside(Math.sign(dl),abs(dl)),v:rest>0?min(pace+12,sqrt(18*rest)):0}
  }
  if(p.speed<14){
   // Close in on a car that hardly moves, but leave room to drive off.
   // Who shot past comes back in reverse and stands in front of it.
   const past=gap<-5,k=past?hunters().filter(o=>o!==u&&o.d.s>p.s+5&&(o.d.s<d.s||o.d.s===d.s&&o.i<u.i)).length:0;
   const [ds,dl]=past?[7.5+5.6*floor(k/2),k%2?2.6:-1]:[[-11,.6],[2,3.2],[0,-3.2],[-12,-2.6],[-17,1]][u.i],rest=p.s+ds-d.s;
   if(past&&d.speed<1&&rest<-.3)return {to:beside(Math.sign(dl),abs(dl)),v:0,back:min(13,-1.5*rest)};
   return {to:beside(Math.sign(dl),abs(dl)),v:rest>0?min(pace+10,sqrt(16*rest)):0}
  }
  const calm=p.safe>0||p.wreck>0||p.air,busy=blocks.some(b=>!b.done&&b.s>p.s-5&&b.s-p.s<level.brave)||!hunting;
  u.t+=dt;
  // Whoever is attacking lets go before a roadblock, or it would stand in the only gap.
  if((calm||busy)&&u.act!=='tail')letGo(u);
  if(u.act==='tail'){
   u.wait-=dt;
   const at=hunters().filter(o=>o.act!=='tail').length;
   if(u.wait<=0&&!calm&&!busy&&gap>-4&&gap<34&&at<level.crew){
    u.act=pick(u.kind?['ram','ram','side']:['ram','side','side','block']);u.t=u.hit=u.blows=0;u.swung=false;
    // Along the side with the most room.
    u.side=abs(p.offset)>1.2?-Math.sign(p.offset):rand()<.5?-1:1
   }
   // In line behind, each a little further back and to its own side.
   const want=11+7.5*hunters().filter(o=>o!==u&&o.d.s>d.s&&o.d.s<p.s).length;
   return {to:gap<60?beside(u.i%2?-1:1,.9+.3*u.i):null,v:gap<55?min(pace+7*scale,p.speed+.55*(gap-want)):pace}
  }
  const done=()=>letGo(u,level.every*(.7+.7*rand()));
  if(u.act==='ram'){if(u.t>4||gap<-2)done();return {to:p.offset,v:min(pace+13*scale,p.speed+9),into:true}}
  if(u.act==='side'){
   if(u.t>5+2*level.blows){done();return {to:beside(u.side,3.1),v:p.speed-4}}
   // Beside means on the side it chose, or it would throw the player toward itself.
   const next=abs(gap)<2.2&&(d.offset-p.offset)*u.side>.8;if(next&&!u.hit)u.hit=u.t;
   if(u.hit&&u.t-u.hit>level.windup){
    // A swing: right through where the player is, and again until it has had its turns.
    if(!u.swung){u.swung=true;d.lateral=-u.side*8}
    if(u.t-u.hit>level.windup+.7){u.hit=0;u.swung=false;if(++u.blows>=level.blows)done()}
    return {to:beside(-u.side,1.6),v:p.speed+1.2*gap,into:true}
   }
   return {to:beside(u.side,3.1),v:min(pace+13*scale,p.speed+clamp(1.6*(gap+.4),-9,10)),into:abs(gap)<8}
  }
  // Past the player, and then in the way.
  if(gap>-15&&!u.hit){if(u.t>7)done();return {to:beside(u.side,3.2),v:min(pace+15*scale,p.speed+10)}}
  u.hit||=u.t;
  if(u.t-u.hit>3.4||gap>4)done();
  return {to:p.offset,v:max(30,p.speed-7),into:true}
 }
 let hunting=true;
 // Of all places across the road the one nearest to where it wants to be with nothing in
 // the way: another police car, a roadblock, spikes, a wreck, a ramp.
 function choose(u,want,p,into){
  const d=u.d,{s,offset,speed}=d,k=turn(min(s+.45*speed,total+400));
  want??=mix((u.i-2)*.9,Math.sign(k)*.5*room(s,Math.sign(k)),clamp(abs(k)/.16));
  const things=[];
  for(const o of units)if(o!==u&&o.d&&abs(o.d.s-s)<60)things.push([o.d.s-s,o.d.offset,2.3,speed-o.d.speed]);
  if(!into&&abs(p.s-s)<70)things.push([p.s-s,p.offset,2.4,speed-p.speed]);
  for(const b of blocks)if(b.s>s-4&&b.s-s<95){
   for(const c of b.cars)if(!c.gone)things.push([c.s-s,c.offset,3.6,speed]);
   for(const f of b.fences)if(!f.broken)things.push([f.s-s,f.offset,f.wide/2+1,speed*.7])
  }
  for(const x of spikes)things.push([x.s-s,x.offset,3.2,speed*.7]);
  for(const w of wrecks)things.push([w.s-s,w.offset,2.6,speed-w.vs]);
  let best=1e9;
  for(let x=-room(s,-1);x<=room(s,1);x+=.45){
   let cost=.35*(x-want)**2+.05*(x-offset)**2+.12*(x-u.to)**2;
   for(const [gap,l,wide,closing] of things){
    const far=abs(x-l)/wide;if(far>=1||gap<-6||gap>95)continue;
    cost+=(1-far)*(abs(gap)<5.6?60:gap>0?34*clamp(1.15-(gap-5.6)/(8+2.4*max(0,closing))):0);
    if(abs(gap)<5.6&&(x-l)*(offset-l)<0)cost+=80
   }
   for(const [lip,lane] of rampLanes)if(lip>s&&lip-s<80&&abs(x-lane)<2.7)cost+=30;
   if(busJump>s&&busJump-s<90&&abs(x-1.3)<3.4)cost+=30;
   if(cost<best){best=cost;u.to=x}
  }
 }
 function hunt(u,dt,p){
  const d=u.d,s=d.s,k=turn(s),road=roadAt(s);u.since+=dt;
  // Round it goes, and back onto its wheels: to the nearest whole turn.
  u.twisting+=(30*(2*PI*Math.round(u.twist/2/PI)-u.twist)-4.2*u.twisting)*dt;u.twist+=u.twisting*dt;
  if(u.daze>0){
   u.daze-=dt;u.braking=u.daze>.45;u.to=d.offset;driveStep(d,dt,0,u.braking,false,k,total+400,!u.braking,stunt,road);
   // The rail it is thrown against does the rest.
   if(d.contact&&!u.scraped){u.scraped=true;u.armour-=.2;if(u.armour<.03)takedown(u,p,'rail');else say('scrape',d.s,d.offset,{side:Math.sign(d.offset)})}
   return
  }
  let {to,v,into,back}=plan(u,p,dt);
  if(u.tick++%8===0)choose(u,to,p,into);
  // Never into a colleague ahead.
  for(const o of units){
   if(o===u||!o.d||o.state==='parked')continue;const gap=o.d.s-s;
   if(gap>0&&gap<70&&abs(o.d.offset-d.offset)<2.3)v=min(v,o.d.speed+min(1.1*max(0,gap-5.6),sqrt(32*max(0,gap-5.6))))
  }
  v=max(0,v);const brake=d.speed>v+3||v<.5&&d.speed>0;u.braking=brake;
  driveStep(d,dt,steerTo(d,u.to,k,road),brake,false,k,total+400,d.speed<v&&!brake,stunt,road);
  u.reverse=(u.reverse||0)+((back||0)-(u.reverse||0))*min(1,3*dt);
  if(back){d.s-=u.reverse*dt;d.offset+=clamp(to-d.offset,-1,1)*.16*u.reverse*dt}
 }
 // The player against everything the police put in the way. Returns whether it crashed.
 function obstacles(p,s0,dt){
  let crash=false;
  for(const b of blocks){
   if(b.done||b.s-p.s>40)continue;
   if(!p.safe&&p.y<1.2)for(const c of b.cars)if(!c.gone&&(touching(c,p)||s0<c.s-3&&p.s>c.s&&abs(c.offset-p.offset)<3)){
    c.gone=true;const side=Math.sign(c.offset-p.offset)||1;flip(c,c.kind,p.speed*.55,side,4.5);b.hit=true;
    if(boosted(p)){p.speed*=.93;say('takedown',c.s,c.offset,{why:'block',side});say('smash',c.s,c.offset)}
    else crash=true
   }
   if(!p.wreck&&p.y<.9)for(const f of b.fences)if(!f.broken&&p.s>f.s-2.3&&p.s<f.s+4&&abs(f.offset-p.offset)<f.wide/2+.95){
    f.broken=.01;f.v=p.speed*.8+4;f.side=Math.sign(f.offset-p.offset)||1;if(!boosted(p))p.speed*=.95;say('fence',f.s,f.offset)
   }
   if(p.s>b.s+6){
    b.done=true;
    if(!b.hit&&!crash&&!p.wreck){if(b.kind!=='jump')say('block',b.s,p.offset);else if(p.y>.3)say('jump',b.s,p.offset)}
   }
  }
  for(const b of blocks)for(const f of b.fences)if(f.broken)f.broken+=dt;
  for(const x of spikes){
   x.age+=dt;
   if(!x.used&&!p.safe&&p.y<.25&&s0<=x.s+.3&&p.s>=x.s-2&&abs(x.offset-p.offset)<x.half+.85){
    x.used=true;flat=SPIKED;p.tune={...own,top:own.top*.8,pull:own.pull*.8};say('spikes',p.s,p.offset)
   }
  }
  spikes=spikes.filter(x=>x.s>p.s-60);
  return crash
 }
 function fly(dt,p){
  const h=heli,on=heatAt(p.s)>2&&p.s<total&&!dark(p.s-10,p.s+130);
  h.since+=dt;
  if(!on){h.wait=2.5;if(h.on&&h.h>95)h.on=false}
  else{h.wait=max(0,h.wait-dt);if(!h.on&&!h.wait){Object.assign(h,{on:true,s:p.s+230,l:-26,h:80,vs:p.speed,vl:0});say('heli',h.s,h.l)}}
  if(!h.on)return;
  // Ahead of the player, now on one side of the road, now on the other, and below the
  // mirror in the picture. It goes on ahead to throw its spikes.
  const t=h.since,leave=!on,ds=leave?190:mix(60+7*sin(t*.43),125,h.dive),dl=(1-.6*h.dive)*(town(h.s)?8.5:12.5)*clamp(1.9*sin(t*.33+1),-1,1),dh=leave?130:mix(12.6+sin(t*.7),10.8,h.dive);
  const pull=(x,v,to,w)=>v+(w*w*(to-x)-2*w*v)*dt;
  h.vs+=clamp((p.s+ds-h.s)*2.2+(p.speed-h.vs)*2.4,-34,34)*dt;h.s=max(h.s+h.vs*dt,p.s+20);
  h.vl=pull(h.l,h.vl,dl,1.5);h.l+=h.vl*dt;h.rise=pull(h.h,h.rise||0,dh,1.3);h.h+=h.rise*dt;
  if(!level.drops||leave)return;
  h.drop-=dt;h.dive+=((h.drop<1.6?1:0)-h.dive)*min(1,2.4*dt);
  const s=p.s+max(150,p.speed*2.5);
  if(h.drop<=0&&s<total-60&&p.speed>30&&half(s)>=5.4&&!dark(s-90,s+20)&&clear(s,60,40)&&!blocks.some(b=>abs(b.s-s)<130)&&!spikes.some(x=>abs(x.s-s)<150)&&[-120,-80,-40,0].every(q=>abs(turn(max(0,s+q)))<.3)){
   // Over the half of the road the player is on, and shorter where that is narrow.
   const wide=min(2.3,half(s)-4),to=clamp(p.offset,-room(s,-1)+wide-1,room(s,1)-wide+1);
   spikes.push({s,offset:to,half:wide,age:0,used:false,from:{s:h.s,l:h.l,h:h.h}});h.drop=level.drops*(.8+.5*rand());say('drop',s,to)
  }
 }
 function send(p,dt){
  const heat=heatAt(p.s),most=level.units[heat-1],active=units.filter(u=>u.state!=='away').length;
  wait=max(0,wait-dt);
  if(!hunting||active>=most||wait>0||p.s>total*.97)return;
  const u=units.find(u=>u.state==='away'),heavy=heat>3&&rand()<.4?1:0;wait=1.6;
  // Every other one waits beside the road ahead, if there is a place for it.
  const s=floor(p.s+430);
  if(sent++%2===0&&s<total-250&&clear(s,40,40)&&!dark(s-60,s+60)&&!blocks.some(b=>abs(b.s-s)<120)&&abs(turn(s))<.2)return park(u,s);
  const from=p.s-(p.speed<30?70:105);if(from<-25)return;
  make(u,from,(u.i-2)*1.1,min(p.speed+12,85*scale),heavy)
 }
 // One step after the player's own from s0. Returns the hardest tap the player got.
 function step(dt,p,s0){
  now+=dt;tapped=null;hunting=!held&&p.s<total;
  const crash=p.wreck||held?(obstacles({...p,safe:1,wreck:1,tune:own},s0,dt),false):obstacles(p,s0,dt);
  if(crash){crashed(p)}
  if(flat>0){flat=max(0,flat-dt);if(!flat)p.tune=own}
  for(const u of units){
   if(u.state==='away')continue;
   const d=u.d;
   if(u.state==='parked'){
    d.time=now;
    if(p.s>d.s-34&&p.speed>8){u.state='hunt';u.since=0;say('start',d.s,d.offset)}
   }else hunt(u,dt,p);
   if(!u.d)continue;
   // Off the back: they lost the player.
   if(d.s<p.s-(u.state==='parked'?80:270)||d.s>p.s+470){
    const was=u.since>3;u.state='away';u.d=null;wait=max(wait,level.back*.6);
    if(was&&hunting&&!hunters().length)say('lost',p.s,p.offset);continue
   }
   // Into their own roadblock.
   for(const b of blocks)if(!b.done||b.s>d.s-10)for(const c of b.cars)if(!c.gone&&d.speed>15&&u.d&&touching(c,d)){c.gone=true;flip(c,c.kind,d.speed*.4,Math.sign(c.offset)||1,3);takedown(u,p,'block')}
   for(const b of blocks)if(u.d)for(const f of b.fences)if(!f.broken&&abs(d.s-f.s)<2.4&&abs(f.offset-d.offset)<f.wide/2+.95){f.broken=.01;f.v=d.speed*.8+3;f.side=1}
  }
  for(let i=0;i<5;i++)for(let j=i+1;j<5;j++){
   const [a,b]=[units[i],units[j]];if(!a.d||!b.d)continue;const x=b.d.offset-a.d.offset,hit=meet(a.d,b.d,dt);
   // One that is thrown takes a colleague along.
   if(hit>3&&(a.daze>0)!==(b.daze>0)){const u=a.daze>0?b:a;strike(u,p,.25,'police',(Math.sign(x)||1)*(u===b?1:-1),.7)}
  }
  let tap=null;
  for(const u of units){
   if(!u.d||p.safe||p.wreck)continue;
   const d=u.d,depth=touching(d,p);
   if(!depth){u.touch=max(0,u.touch-dt);u.struck=max(0,u.struck-dt);continue}
   const x=d.offset-p.offset,ahead=d.s-p.s,behind=ahead<-2&&abs(x)<1.3;
   // On nitro nothing holds the player: whoever is in the way is hit hard, and out of it.
   if(boosted(p)&&!behind){
    let side=Math.sign(x)||1;if(abs(x)<1.3&&room(d.s,side)-side*d.offset<1.4)side*=-1;
    if(!u.struck){
     const force=clamp(.75+(p.speed-d.speed)/50,.75,1.25),on=max(d.speed,p.speed+2);
     p.speed*=u.kind?.94:.965;p.lateral-=side*(u.kind?3.4:2.2);if(strike(u,p,level.ram,'nitro',side,force))continue;d.speed=on
    }
    u.struck=.5;d.offset=clamp(d.offset+side*min(depth,8*dt),-5.4-out(d.s,-1),5.4+out(d.s,1));continue
   }
   if(ahead>2&&abs(x)<1.3&&p.speed-d.speed>30){takedown(u,p,'crash');crashed(p);break}
   const hit=meet(d,p,dt);
   if(hit>1&&!u.touch){
    if(!tap||hit>tap.hit)tap={hit,u};
    // A push from behind throws the car a little sideways, a heavy one more.
    if(behind){p.lateral+=(Math.sign(p.offset-d.offset)||1)*(u.kind?5.6:4);p.speed*=1-.6*level.bite;letGo(u,level.every*(.7+.6*rand()))}
    // A swing throws it across the road and takes speed.
    else if(u.swung&&!held){p.lateral-=(Math.sign(x)||u.side)*(u.kind?8:6);p.speed*=1-level.bite*(u.kind?1.4:1)}
    else if(!u.kind){d.lateral*=1.1}
    u.armour-=.022*hit*(u.kind?.6:1)
   }
   u.touch=.3;
   // Pressed into the rail it grinds itself to pieces.
   if(d.contact&&p.lateral*Math.sign(d.offset)>.6&&x*d.offset>0){u.armour-=.5*dt*(u.kind?.6:1);u.ground=(u.ground||0)+dt;if(u.ground>.07){u.ground=0;say('grind',d.s,d.offset,{side:Math.sign(d.offset)})}}
   if(u.armour<.03)takedown(u,p,'rail')
  }
  if(tap)tapped={hit:tap.hit,s:(tap.u.d?.s+p.s)/2||p.s,offset:(tap.u.d?.offset+p.offset)/2||p.offset,side:Math.sign((tap.u.d?.offset??0)-p.offset)||1};
  for(const w of wrecks){
   w.age+=dt;w.s+=w.vs*dt;w.offset+=w.vl*dt;w.y+=w.vy*dt;w.vy-=GRAVITY*dt;
   const edge=5.3+out(w.s,w.offset);if(abs(w.offset)>edge){w.offset=Math.sign(w.offset)*edge;w.vl*=-.35}
   if(w.y<=0){w.y=0;w.vy=w.vy<-2.5?-.34*w.vy:0}
   if(w.y>.02){w.roll+=w.spin*dt;w.yaw+=w.turn*dt}
   else{
    // On the ground it slides to a stop, on its wheels or its roof.
    const rest=Math.round(w.roll/PI)*PI;w.roll+=(rest-w.roll)*min(1,9*dt);w.vs=max(0,w.vs-15*dt);w.vl-=w.vl*min(1,2.6*dt);w.turn-=w.turn*min(1,2*dt);w.yaw+=w.turn*dt
   }
  }
  wrecks=wrecks.filter(w=>w.s>p.s-120);
  if(!held&&p.s<total){send(p,dt);fly(dt,p)}else fly(dt,p);
  // Slow with the police beside it: it is over soon. At speed they have to box it in, and
  // nitro breaks out. Not while it stands there crashed. An arrest waits where the car
  // would brake across the line, or through a roadblock.
  if(!held){
   const slow=p.speed<SLOW,beside=p.wreck?0:units.filter(u=>u.state==='hunt'&&!(u.daze>0)&&abs(u.d.s-p.s)<(slow?CLOSE:6.5)).length;
   const ends=p.s>total-40-3*p.speed,wait=p.air||ends||p.speed>1&&blocks.some(b=>!b.done&&b.s>p.s-6&&b.s-p.s<p.speed**2/40+14);
   caught=clamp(caught+dt*(boosted(p)?-.15:ends?-.12:slow?beside?(p.speed<14?1:.65)/level.patience:p.wreck?0:-.04:beside&&!p.safe?ease(p.s)*(.5+.5*min(2,beside))/level.boxed:-.12));
   if(wait)caught=min(caught,.99)
  }
  if(caught>=1&&!held){held=true;p.glued=true;say('busted',p.s,p.offset)}
  return tapped
 }
 return {levels,reset,step,heatAt,spots,SLOW,
  near:d=>units.some(u=>u.d&&touching(u.d,d,.5))||blocks.some(b=>b.cars.some(c=>!c.gone&&touching(c,d,.5))),
  take(){const e=events;events=[];return e},
  get units(){return units},get blocks(){return blocks},get spikes(){return spikes},get wrecks(){return wrecks},get heli(){return heli},
  get caught(){return caught},get held(){return held},get flat(){return flat},get tapped(){return tapped},get level(){return level},get clock(){return now}}
})();
// How the police look: cars and helicopter from car-police.js, and all that lies on the
// road. Every kind is one draw however many there are, so a chase costs as much as a race.
function policeCars(){
 const N=14,root=new T.Group(),many=manyIn(root),looks={red:[.15,0,1,1],blue:[.15,0,1,1]},is=p=>'own=='+policeCar.parts.indexOf(p);
 // A siren of 0 is dark; above it the two sides of the bar take turns.
 const skin=carSkin(policeCar.parts,looks,'attribute vec3 siren;attribute vec2 hurt;flat varying float veil;\n',`
veil=siren.z;
if(${is('paint')})vColor.rgb=color*vec3(.0105,.0118,.021);
if(${is('red')}){vColor.rgb=vec3(1.,.012,.03);look.w=.12+9.*siren.x;}
if(${is('blue')}){vColor.rgb=vec3(.02,.1,1.);look.w=.12+12.*siren.y;}
// hurt: how much is gone of it (0 to 1), most on one side (-1 left, 1 right). There the metal
// is in folds, the paint is off and the lamps are out.
vec3 fold=vec3(sin(position.z*6.3+position.y*8.1),sin(position.x*7.7-position.z*4.9),sin(position.y*9.7+position.z*3.7));
float bent=hurt.x*mix(.35,1.,smoothstep(-.5,.5,position.x*hurt.y));
if(${is('paint')})vColor.rgb=mix(vColor.rgb,vec3(.13,.135,.15),bent*smoothstep(.1,.8,fold.y));
if(look.w>0.&&hurt.x>.3&&position.x*hurt.y>.1)vColor.rgb*=.03;
look.x+=.3*bent;look.z*=1.-bent;`);
 // A car between the camera and the player dissolves, so that the road always shows. `veil`
 // is how far it is gone: not in the mirror, nor at an arrest.
 const compile=skin.onBeforeCompile;
 skin.onBeforeCompile=s=>{
  compile(s);
  s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=normalize(objectNormal+.8*bent*fold);').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed-=normal*bent*.16*max(0.,fold.x*fold.z+.25);');
  s.fragmentShader='flat varying float veil;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
if(veil>fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584)))))discard;`)
 };
 const veiled=(s,l)=>{const ds=s-run.s;return mode!=='drive'&&mode!=='pause'||police.held||roaming()?0:smoothstep(-3,-4.6,ds)*smoothstep(-15,-12.5,ds)*(1-smoothstep(1.8,2.7,abs(l-mix(run.offset,run.follow,clamp(-ds/9)))))};
 const kinds=['cruiser','heavy'].map(id=>{
  const data=policeCar[id],body=carShape(data.body),wheel=carShape(data.wheel);
  // Drawn from two lists: what the camera sees, and what the mirror sees.
  return {...data,lists:[0,1].map(()=>{
   const own=new T.BufferGeometry().copy(body),braking=new T.InstancedBufferAttribute(new Float32Array(N),1),siren=new T.InstancedBufferAttribute(new Float32Array(3*N),3),hurt=new T.InstancedBufferAttribute(new Float32Array(2*N),2);
   own.setAttribute('braking',braking);own.setAttribute('siren',siren);own.setAttribute('hurt',hurt);
   return {braking,siren,hurt,bodies:many(own,skin,N),rims:many(wheel,skin,4*N),n:0,wheeled:0}
  })}
 });
 const flat=(w,d)=>new T.PlaneGeometry(w,d).rotateX(-PI/2),fit=kinds[0].fit;
 const shades=many(flat(3.7*fit.shade[0],6.8*fit.shade[1]/2.3),underShade,2*N);
 // Head lamps by night, and the red and blue of the bar on the asphalt.
 const pools=many(flat(1,1),new T.MeshBasicMaterial({map:spriteTex,...added}),6*N);
 const glow=glowPoints(170,2.6);root.add(glow);
 const lamps=glow.geometry,spots=[lamps.attributes.position,lamps.attributes.hue,lamps.attributes.size],whole=spots[2].clone();
 // Fences and spikes, from boxes [x, y, z, width, height, depth, colour].
 const boxes=list=>{
  const p=[],n=[],c=[],i=[],col=new T.Color();
  for(const [x,y,z,w,h,d,hex,turn=0] of list){
   const g=new T.BoxGeometry(w,h,d).rotateY(turn).translate(x,y,z),from=p.length/3;col.set(hex);
   p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);for(let k=0;k<24;k++)c.push(col.r,col.g,col.b);i.push(...g.index.array.map(k=>k+from))
  }
  const g=new T.BufferGeometry();for(const [name,a] of [['position',p],['normal',n],['color',c]])g.setAttribute(name,new T.Float32BufferAttribute(a,3));
  return g.setIndex(i)
 };
 const painted=new T.MeshStandardMaterial({vertexColors:true,roughness:.55});
 const stripes=[...Array(8)].flatMap((_,i)=>[.92,.55].map(y=>[-.875+.25*i,y,0,.25,.2,.05,i%2?0xe8352c:0xf4f1ea]));
 const fences=many(boxes([...stripes,...[-.8,.8].flatMap(x=>[[x,.5,.03,.07,1,.07,0x2c2d35],[x,.04,0,.1,.08,.7,0x2c2d35],[x,1.1,0,.13,.14,.1,0xffa52a]])]),painted,24,1e9);
 // What throws their shadow: the outline of a car in a few boxes, unseen itself.
 const blocks=many(boxes([[0,.58,0,1.78,.72,4.5,0],[0,1.16,.28,1.4,.5,2.3,0],[0,1.47,.22,1.1,.12,.28,0]]),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}),N,1e9);
 const strips=many(boxes([...[...Array(12)].map((_,i)=>[-2.11+.384*i,.03,i%2?.1:-.1,.43,.045,.09,i%2?0xf0b526:0x24252d,i%2?.5:-.5]),...[...Array(36)].map((_,i)=>[-2.25+.129*i,.085,(i%3-1)*.09,.028,.1,.028,0xd4dae4,.6])]),painted,4,1e9);
 // What comes off when they are hit: pieces of bumper, glass and lamps that bounce along.
 const M=40,bits=many(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.5}),M),loose=[],scrap=[0xff2a3c,0x2f6bff,0x171a26,0x171a26,0x171a26,0xe9ecf2,0xe9ecf2,0x5b6170,0xa9cbe4];
 // The helicopter, the light it searches with and the disc of its rotor.
 const bodyOf=carShape(policeCar.heli.body),hSiren=new T.InstancedBufferAttribute(new Float32Array(2),2);bodyOf.setAttribute('siren',hSiren);
 const copter=many(bodyOf,skin,1),rotor=many(carShape(policeCar.heli.rotor),skin,1);
 const discs=many(new T.CircleGeometry(1,40).rotateX(-PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{seconds:skyTime},
  vertexShader:'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float seconds;varying vec2 p;void main(){float r=length(p),a=atan(p.y,p.x);
   gl_FragColor=vec4(vec3(.05,.05,.07),(.16+.14*pow(.5+.5*cos(a*4.+seconds*9.),6.))*smoothstep(.04,.12,r)*(1.-smoothstep(.94,1.,r)));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}),2);
 discs.renderOrder=2;
 // The beam: a cone from the lamp to the road, brightest at the lamp.
 const beamGeo=new T.CylinderGeometry(1,.05,1,28,1,true).translate(0,.5,0);
 const beam=many(beamGeo,new T.ShaderMaterial({...added,side:T.DoubleSide,uniforms:{power:{value:0}},
  vertexShader:`varying float along,side;void main(){mat4 m=modelViewMatrix*instanceMatrix;vec4 v=m*vec4(position,1.);along=position.y;
   // Soft at its edges, also for who looks along it.
   vec3 way=normalize(m[1].xyz),n=normalize(mat3(m)*vec3(position.x,0.,position.z)),ray=v.xyz-way*dot(v.xyz,way);side=abs(dot(n,normalize(ray)));gl_Position=projectionMatrix*v;}`,
  fragmentShader:`uniform float power;varying float along,side;void main(){
   // MSAA can interpolate past the rim. Keep pow finite in the wet road's reflection.
   gl_FragColor=vec4(vec3(.78,.88,1.),power*pow(max(0.,1.-along),1.2)*side*side);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}),1);
 beam.renderOrder=3;
 const spot=new T.Object3D(),frame=new T.Object3D(),tail=new T.Object3D(),wheel=new T.Object3D(),p=V(),q=V(),tint=new T.Color(),flatly=new T.Matrix4(),up=V(0,1,0),turnTo=new T.Quaternion();
 spot.rotation.order=frame.rotation.order=wheel.rotation.order='YXZ';spot.add(frame,tail,wheel);
 // Where the nearest red and blue lights are, for the lamps of the world (graphics.js).
 const lights=[0,1].map(()=>({p:V(),r:0,g:0,b:0,power:0}));
 let nGlow=0,nPool=0,nShade=0,nBlock=0,spin=0,smoky=0;
 const shine=(v,r,g,b,size,shown=1)=>{if(nGlow>=170)return;spots[0].setXYZ(nGlow,v.x,v.y,v.z);spots[1].setXYZ(nGlow,r,g,b);whole.setX(nGlow,size);spots[2].setX(nGlow++,size*shown)};
 const pool=(x,z,w,d,r,g,b)=>{
  if(nPool>=6*N)return;
  tail.position.set(x,.055,z);tail.rotation.set(0,0,0);tail.scale.set(w,1,d);tail.updateMatrixWorld();pools.setMatrixAt(nPool,tail.matrixWorld);pools.setColorAt(nPool++,tint.setRGB(r,g,b));tail.scale.setScalar(1)
 };
 // A light lying on the road: small itself, as the asphalt would cut a large glow in two,
 // with its shine round it.
 const ember=(s,l,r,g,b,wide)=>{
  shine(at(s,l,.24),r,g,b,.46);if(abs(s-run.s)>90)return;
  spot.position.copy(at(s,l,.02));spot.rotation.set(Math.atan((at(s+2,l).y-at(s-2,l).y)/4),-heading(s),-lean(s));spot.updateMatrixWorld();pool(0,0,wide,wide,.7*r,.7*g,.7*b)
 };
 // How bright the red and the blue side are now. Slow enough for every eye, and steady
 // for who asked the system for less motion.
 const flash=phase=>{if(reduceMotion)return [.45,.45];const t=(police.clock*1.45+phase)%1,on=x=>smoothstep(0,.07,x)*(1-smoothstep(.36,.46,x))*.88;return [on(t),on((t+.5)%1)]};
 // In `lists` 0 is the camera's, 1 the mirror's.
 function put(kind,lists,{s,offset,y=0,yaw=0,roll=0,pitch=0,heave=0,steer=0,spin=0,stop=false,siren=null,phase=0,droop=0,air=0,hurt=0,bent=1}){
  const k=kinds[kind],into=k.lists.filter((o,i)=>lists.includes(i)&&o.n<N);if(!into.length)return null;
  const {track,radius,axles}=k.fit,dark=night.value;
  spot.position.copy(at(s,offset,.027+y));
  spot.rotation.set(Math.atan((at(s+2,offset).y-at(s-2,offset).y)/4),-heading(s),-lean(s));
  // Rolled over, a car turns about its middle, not about the road.
  frame.rotation.set(pitch+air,-yaw,roll);frame.position.set(0,heave,0);if(abs(roll)>.3){p.set(0,.72,0).applyEuler(frame.rotation);frame.position.set(-p.x,.72-p.y,-p.z)}
  spot.updateMatrixWorld(true);
  if(nBlock<N){flatly.copy(frame.matrixWorld);if(kind)flatly.scale(up.set(1.05,1.27,1));blocks.setMatrixAt(nBlock++,flatly);up.set(0,1,0)}
  // The lamps on the side that was hit are out, those of the other falter.
  const lame=hurt>.3,flaw=lame&&!reduceMotion&&sin(police.clock*37+phase*9)>.55?.25:1,[red,blue]=siren?flash(phase):[0,0],r=lame&&bent<0?0:red*flaw,b=lame&&bent>0?0:blue*flaw,gone=lists.includes(0)?veiled(s,offset):0;
  for(const o of into){o.bodies.setMatrixAt(o.n,frame.matrixWorld);o.braking.setX(o.n,+stop);o.siren.setXYZ(o.n,r,b,o===k.lists[0]?gone:0);o.hurt.setXY(o.n,hurt,bent)}
  [-1,1].forEach((side,j)=>axles.forEach((z,i)=>{
   wheel.position.set(side*track,radius-droop,z).applyEuler(frame.rotation).add(frame.position);
   wheel.quaternion.setFromEuler(frame.rotation).multiply(turnTo.setFromEuler(new T.Euler(-side*spin,-(i?0:steer)+(side<0?PI:0),0,'YXZ')));
   wheel.updateMatrixWorld();for(const o of into)o.rims.setMatrixAt(4*o.wheeled+2*j+i,wheel.matrixWorld)
  }));
  // Wheels too small to see are left out: far ahead, and in the mirror from 16 m on. So
  // are those of a car that has dissolved.
  for(const o of into){o.n++;if(o===k.lists[1]?s>run.s-16:s<run.s+120&&gone<.5)o.wheeled++}
  if(nShade<2*N){tail.position.set(0,.05,0);tail.rotation.set(0,-yaw,0);tail.scale.setScalar(1/(1+.3*y));tail.updateMatrixWorld();shades.setMatrixAt(nShade++,tail.matrixWorld);tail.scale.setScalar(1)}
  const on=(x,y,z,r,g,b,size)=>{p.set(x,y,z).applyMatrix4(frame.matrixWorld);shine(p,r,g,b,size,1-gone)},[lx,ly,lz]=k.tail,[bx,by,bz]=k.bar;
  if(abs(roll)<.3){
   for(const d of [-1,1]){if(lame&&d===bent)continue;tint.set(0xff1146).multiplyScalar(stop?1:.3+.4*dark);on(d*lx,ly,lz+.03,tint.r,tint.g,tint.b,stop?1.3:.85);on(d*lx,.68+.2*kind,-2.3,.8*(.2+dark),.7*(.2+dark),.5*(.2+dark),.7)}
   if(siren){
    on(-bx,by,bz,1.1*r,.03*r,.09*r,2.6*r);on(bx,by,bz,.05*b,.2*b,1.35*b,2.8*b);
    const glare=.07+.32*dark;pool(-2,0,7,8,1.1*r*glare,.02*r*glare,.06*r*glare);pool(2,0,7,8,.03*b*glare,.14*b*glare,1.4*b*glare)
   }
   if(dark>.02&&siren)pool(lame?-bent*.8:0,-8,lame?3:5,15,.55*dark,.38*dark,.2*dark);
   // One more hit and it is over: it burns under the hood.
   if(hurt>.6)for(let i=0;i<3;i++){const f=.6+.4*sin(police.clock*(23+7*i)+phase+i*2);on(bent*.28+.3*(i-1),1.02+.1*f+.05*i,-1.5+.22*i,1.7*f,.55*f*f,.06*f,.75+.5*f)}
  }
  return [r,b]
 }
 function reset(){spin=smoky=0;loose.length=0;for(const u of police.units)u.pose=null}
 // Pieces fly off to `side`, with the speed of the car they were part of.
 function shed(s,l,n,side,speed){
  const f=Math.random;
  while(n-->0){const i=floor(f()*scrap.length),k=i<2?.45:1;loose.push({s,l:l+(f()-.5)*1.2,y:.3+.7*f(),vs:speed*(.74+.3*f()),vl:side*(1+5*f())+(f()-.5)*5,vy:2.5+5.5*f(),turn:[f()*6,f()*6],spin:[(f()-.5)*26,(f()-.5)*20],size:[k*(.12+.6*f()*f()),.03+.07*f(),k*(.1+.3*f())],hue:scrap[i],age:0})}
  if(loose.length>M)loose.splice(0,loose.length-M)
 }
 // Smoke from sliding tyres and from what is wrecked, near enough to see.
 function puff(s,l,y,vs,rise,size,thick){
  const f=Math.random,v=at(s,l,y),a=heading(s),n=puffIndex++%smokeCount,u=smoke.attributes,side=(f()-.5)*1.6;
  u.from.setXYZW(n,v.x,v.y,v.z,skyTime.value);u.move.setXYZW(n,sin(a)*vs+cos(a)*side,rise,-cos(a)*vs+sin(a)*side,f());u.look.setXYZ(n,size,thick,(at(s+2).y-at(s-2).y)/4)
 }
 function tick(dt){
  spin=(spin+dt)%1e4;smoky+=dt*(graphics.level?16:7);
  for(const u of police.units)if(u.d){u.pose??=stance();settle(dt,u.d,turn(u.d.s),u.pose);u.spin=((u.spin||0)+min((u.d.speed-u.reverse)/.36,26)*dt)%(2*PI);if(u.d.impact===1&&abs(u.d.s-run.s)<120)burst(false,u.d)}
  for(const b of loose){
   b.age+=dt;b.s+=b.vs*dt;b.l+=b.vl*dt;b.y+=b.vy*dt;b.vy-=GRAVITY*dt;b.turn=b.turn.map((a,i)=>a+b.spin[i]*dt);
   const edge=6.9+out(b.s,b.l);if(abs(b.l)>edge){b.l=Math.sign(b.l)*edge;b.vl*=-.4}
   if(b.y<.05){b.y=.05;b.vy=b.vy<-2?-.42*b.vy:0;b.vs*=.8;b.vl*=.7;b.spin=b.spin.map(a=>a*.6)}
  }
  while(loose[0]?.age>5)loose.shift();
  if(smoky<1)return;smoky--;
  for(const w of police.wrecks)if(abs(w.s-run.s)<170&&w.age<9){puff(w.s,w.offset,.7+w.y,w.vs*.6,1.6,1.5+min(1.3,w.age*.3),.5);if(w.y<.05&&w.vs>6)puff(w.s,w.offset,.2,w.vs*.4,.5,1.8,.4)}
  // The more is broken, the thicker it smokes, and black in the end.
  for(const u of police.units)if(u.d&&u.armour<.85&&abs(u.d.s-run.s)<130){
   const k=1-u.armour,c=cos(u.pose.yaw+u.twist),dirty=k>.5;puff(u.d.s+1.5*c,u.d.offset+1.5*sin(u.pose.yaw+u.twist),.95+u.d.y,u.d.speed*.82,1.2,.75+.9*k,(dirty?-1:1)*(.16+.34*k));
   if(u.daze>0&&u.d.speed>12)for(const w of [-1,1])puff(u.d.s-1.4*c+.8*w*sin(u.twist),u.d.offset+.8*w*c,.18,u.d.speed*.55,.5,1.25,.36)
  }
  if(police.flat>0)puff(run.s-1.4,run.offset+.7*(Math.random()<.5?-1:1),.2,run.speed*.7,.4,1.1,.34)
 }
 // The mirror has cars of its own, and nothing that is only ahead or above.
 function mirrored(on){lamps.setAttribute('size',on?whole:spots[2]);for(const k of kinds)k.lists.forEach((o,i)=>{o.bodies.count=o.n;o.rims.count=4*o.wheeled;o.bodies.visible=o.rims.visible=o.n>0&&i===+on});for(const o of [copter,rotor,discs,beam,blocks,strips])o.visible=o.count>0&&!on}
 function draw(){
  const far=air.airState.value.y*.9,inSight=(s,back=150)=>s>run.s-back&&s<run.s+far;
  nGlow=nPool=nShade=nBlock=0;for(const k of kinds)for(const o of k.lists)o.n=o.wheeled=0;for(const l of lights)l.power=0;
  skin.envMap=teal.envMap;
  const close=[];
  // The camera sees the cars from beside the player on, and a free one them all. The mirror has the
  // nearest behind: up to three, fewer when there is a lot ahead.
  const all=[];
  for(const u of police.units)if(u.d&&u.pose&&inSight(u.d.s)){
   const {d,pose}=u;
   all.push([u.kind,{s:d.s,offset:d.offset,y:d.y,yaw:pose.yaw+u.twist,hurt:1-u.armour,bent:u.bent,roll:pose.roll,pitch:pose.pitch,air:pose.air,heave:pose.heave,steer:pose.wheel,spin:u.spin,stop:u.braking,siren:u.state==='hunt'||mode==='finish',phase:u.i*.37,droop:pose.droop}])
  }
  for(const w of police.wrecks)if(inSight(w.s))all.push([w.kind,{s:w.s,offset:w.offset,y:w.y,yaw:w.yaw,roll:w.roll,hurt:1,bent:w.bent}]);
  for(const b of police.blocks)b.cars.forEach((c,i)=>{if(!c.gone&&inSight(c.s))all.push([c.kind,{s:c.s,offset:c.offset,yaw:c.slip,siren:true,phase:b.i*.3+i*.5}])});
  all.sort((a,b)=>b[1].s-a[1].s);
  const most=clamp(6-all.filter(([,c])=>c.s>run.s-13).length,1,3);let behind=0;
  for(const [kind,c] of all){
   const lists=[];if(roaming()||c.s>run.s-13)lists.push(0);if(c.s<run.s+1&&behind++<most)lists.push(1);
   const rb=lists.length&&put(kind,lists,c);if(rb&&c.siren)close.push([abs(c.s-run.s-3),c.s,c.offset,2,...rb])
  }
  let f=0,k=0;
  for(const b of police.blocks){
   if(b.s>run.s+far+20||b.s<run.s-150)continue;
   for(const x of b.fences){
    if(f>=24||x.broken>2.2||!inSight(x.s))continue;
    // A fence that is hit flies off, turning over.
    const t=x.broken,s=x.s+(t?x.v*t*(1-.2*t):0),y=t?max(0,5.2*t-6.5*t*t):0;
    spot.position.copy(at(s,x.offset+(t?x.side*3.4*t:0),y+.02));spot.rotation.set(t*-7,-heading(s)+t*2.4*(x.side||1),t*3);spot.scale.set(x.wide/2,1,1);spot.updateMatrixWorld();spot.scale.setScalar(1);
    fences.setMatrixAt(f++,spot.matrixWorld);
    if(!t)for(const d of [-1,1]){const g=.55+.45*cos(police.clock*5+x.offset+d);shine(at(x.s-.1,x.offset+d*.8*x.wide/2,1.13),.95*g,.4*g,.06*g,.75)}
   }
   for(const x of b.flares)if(inSight(x.s,10)){const g=.8+.2*sin(police.clock*23+x.s*3+x.offset);ember(x.s,x.offset,1.15*g,.2*g,.12*g,1.9)}
  }
  for(const x of police.spikes){
   if(k>=4||!inSight(x.s,40))continue;
   // Thrown from the helicopter, the strip falls onto the road and unrolls.
   const t=clamp(x.age/.85),land=t*t,s=mix(x.from.s,x.s,min(1,t*1.15));
   spot.position.copy(at(s,mix(x.from.l,x.offset,min(1,t*1.15)),mix(x.from.h,0,land)));spot.rotation.set(0,-heading(s),-lean(s)*land);spot.scale.set(x.half/2.3*(.12+.88*clamp((x.age-.75)/.35)),1,1);spot.updateMatrixWorld();spot.scale.setScalar(1);strips.setMatrixAt(k++,spot.matrixWorld);
   if(t===1)for(let i=-2;i<3;i++){const g=(floor(police.clock*6)+i+20)%5?.35:1;ember(x.s-.12,x.offset+i*.47*x.half,1.2*g,.1*g,.16*g,1.5)}
  }
  let m=0;
  for(const b of loose)if(inSight(b.s,20)){
   spot.position.copy(at(b.s,b.l,b.y));spot.rotation.set(b.turn[0],b.turn[1]-heading(b.s),0);spot.scale.set(...b.size);spot.updateMatrixWorld();spot.scale.setScalar(1);
   bits.setColorAt(m,tint.set(b.hue));bits.setMatrixAt(m++,spot.matrixWorld)
  }
  bits.count=m;if(bits.instanceColor)bits.instanceColor.needsUpdate=true;
  // Half as large again as a real one, to be seen well beyond the car.
  const big=1.5,h=police.heli,air0=h.on&&h.s<run.s+far+90;
  let nDisc=0;
  copter.count=rotor.count=beam.count=air0?1:0;
  if(air0){
   const a=heading(h.s),lean0=clamp(-h.vl*.045,-.35,.35),turned=clamp(-h.l*.06,-.55,.55);
   spot.position.copy(at(h.s,0)).add(V(cos(a)*h.l,h.h,sin(a)*h.l));spot.rotation.set(0,0,0);
   frame.position.set(0,0,0);frame.scale.setScalar(big);frame.rotation.set(-.16-.004*clamp(h.vs-run.speed,-20,20),-a+turned,lean0);spot.updateMatrixWorld(true);frame.scale.setScalar(1);
   const [r,b]=flash(.2);hSiren.setXY(0,r,b);hSiren.needsUpdate=true;copter.setMatrixAt(0,frame.matrixWorld);
   shine(p.set(-.36,.48,.35).applyMatrix4(frame.matrixWorld),1.1*r,.03*r,.08*r,3*r);shine(p.set(.36,.48,.35).applyMatrix4(frame.matrixWorld),.05*b,.2*b,1.35*b,3.2*b);
   wheel.position.set(0,2.5*big,.25*big).applyEuler(frame.rotation);wheel.rotation.copy(frame.rotation);wheel.rotateY(spin*31%(2*PI));wheel.scale.setScalar(big);wheel.updateMatrixWorld();rotor.setMatrixAt(0,wheel.matrixWorld);
   wheel.position.set(0,2.52*big,.25*big).applyEuler(frame.rotation);wheel.rotation.copy(frame.rotation);wheel.scale.set(4.6*big,1,4.6*big);wheel.updateMatrixWorld();discs.setMatrixAt(nDisc++,wheel.matrixWorld);
   wheel.position.set(.12*big,1.86*big,4.72*big).applyEuler(frame.rotation);wheel.rotation.copy(frame.rotation);wheel.rotateZ(PI/2);wheel.scale.set(.72*big,1,.72*big);wheel.updateMatrixWorld();discs.setMatrixAt(nDisc++,wheel.matrixWorld);wheel.scale.setScalar(1);
   // The search light holds the player, a little behind their moves.
   p.set(0,.34,-1.42).applyMatrix4(frame.matrixWorld);q.copy(at(run.s+1.5+2.2*sin(police.clock*1.3),run.offset+1.1*sin(police.clock*.9),.1));
   const reach=p.distanceTo(q),dim=clamp(1.4-reach/170)*(1-gloom(run.s))*clamp((60-h.h)/25);
   beam.material.uniforms.power.value=(.07+.34*night.value)*dim;
   turnTo.setFromUnitVectors(up,q.clone().sub(p).normalize());flatly.compose(p,turnTo,V(3.1,reach,3.1));beam.setMatrixAt(0,flatly);
   shine(p,1.3*dim,1.4*dim,1.6*dim,2.6*dim);
   spot.position.copy(at(run.s+1.5+2.2*sin(police.clock*1.3),run.offset+1.1*sin(police.clock*.9)));spot.rotation.set(0,-heading(run.s),-lean(run.s));spot.updateMatrixWorld();const g=(.1+.75*night.value)*dim;pool(0,0,8.5,9.5,.85*g,.95*g,1.1*g)
  }
  close.sort((a,b)=>a[0]-b[0]).slice(0,2).forEach(([,s,l,y,r,b],i)=>{const o=lights[i],v=r>b?r:b;if(v<.03||abs(s-run.s)>90)return;o.p.copy(at(s,l,y));o.power=v*(2+9*night.value);if(r>b)[o.r,o.g,o.b]=[1,.05,.1];else [o.r,o.g,o.b]=[.1,.25,1]});
  for(const k of kinds)for(const o of k.lists)o.braking.needsUpdate=o.siren.needsUpdate=o.hurt.needsUpdate=true;
  shades.count=nShade;blocks.count=nBlock;pools.count=nPool;fences.count=f;strips.count=k;discs.count=nDisc;
  for(const o of root.children)if(o.isInstancedMesh)o.instanceMatrix.needsUpdate=true;
  for(const o of [blocks,shades,pools,fences,strips,discs,beam,bits])o.visible=o.count>0;
  mirrored(false);
  if(pools.instanceColor)pools.instanceColor.needsUpdate=true;
  lamps.setDrawRange(0,nGlow);for(const a of [...spots,whole])a.needsUpdate=true
 }
 root.userData.mirrored=mirrored;return {root,reset,tick,draw,shed,lights}
}
