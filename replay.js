'use strict';
// Whether the camera may look anywhere, also at what the driver left behind.
const roaming=()=>replay.on||photo.on;
// The replay. While somebody drives, what they press goes on a tape, step by step. To see the
// ride again it is driven again from that tape, by the same code with the same dice: so it is
// that very ride, with every other car where it was. It pays nothing, saves nothing and leaves
// everything as it stood: when it closes, the game is back where the ride ended. `mode` runs
// through it as in a ride, from 'drive' to 'finish' or 'crash'.
//
// The tape: car and parts, luck (the dice of practice), and keys: [what was pressed, for how
// many steps, ...], in the bits below. It knows nothing of times or places: those follow.
//
// The cameras stand along the road, ride with the car or hang over it. The director cuts
// between them by what happens in the ride: `log` has that for every tenth of a second.
const replay=(()=>{
 const GAS=1,BRAKE=2,LEFT=4,RIGHT=8,DRIFT=16,PAUSED=32,STEP=.01,TENTH=10;
 let tape=null,log=[],n=0,cell=0,spent=0,broke=false,downs=0;
 let on=false,quiet=false,ended=false,still=false,rate=1,tail=0,was='',before=null,fresh=false;
 // A tape for the ride that begins.
 function load(){log=[];n=downs=0;broke=false;return tape={car:model.id,parts:wallet.parts(model.id),luck:traffic.luck,keys:[],steps:0}}
 // Before every step of a ride: what is pressed goes on the tape, or comes off it.
 function feed(){
  if(on){
   const {keys:k}=tape;if(spent===k[cell+1]){cell+=2;spent=0}
   const now=k[cell]||0;if(now&PAUSED&&!spent)ease();spent++;
   keys={KeyW:!!(now&GAS),KeyS:!!(now&BRAKE),KeyA:!!(now&LEFT),KeyD:!!(now&RIGHT),Space:!!(now&DRIFT)}
  }else{
   const gas=pressed('KeyW')||pressed('ArrowUp'),rules=contest(),k=tape.keys;
   // A car that waits for the gas does nothing yet, but the countdown of a race counts.
   if(!gas&&!race.level&&!(rules.level?rules.clock:run.time))return;
   const now=gas*GAS|(pressed('KeyS')||pressed('ArrowDown'))*BRAKE|(pressed('KeyA')||pressed('ArrowLeft'))*LEFT|(pressed('KeyD')||pressed('ArrowRight'))*RIGHT|pressed('Space')*DRIFT|broke*PAUSED;
   if(k.at(-2)===now&&!broke)k[k.length-1]++;else k.push(now,1);
   broke=false;tape.steps++
  }
  if(n++===log.length*TENTH)log.push({s:run.s,offset:run.offset,drift:run.drifting&&run.hold>.15,air:run.y>.3,boost:max(run.boost,run.pad)>0,way:detour,...near(),fell:fell()})
 }
 // How far off the nearest car behind and ahead is, in a race or a chase.
 function near(){
  const off=race.level?rivals.field.map(r=>r.d.s-run.s):chase.level?police.units.filter(u=>u.state==='hunt').map(u=>u.d.s-run.s):[];
  return {behind:min(1e3,...off.filter(x=>x<=0).map(abs)),ahead:min(1e3,...off.filter(x=>x>0))}
 }
 // Whether a police car goes out beside the player in this tenth of a second: to which side, and if it was hit ahead.
 function fell(){
  const w=chase.downs>downs&&police.wrecks.at(-1),ds=w&&w.s-run.s;downs=chase.downs;
  return w&&abs(ds)<8?{d:Math.sign(w.offset-run.offset)||1,up:ds>3}:null
 }
 // ---- Driving it again.
 function start(){n=cell=spent=tail=0;ended=false;before=null;reset(tape);mode='drive'}
 // To step `to` at once, without a sound or a picture.
 function skip(to){
  const loud=muted;muted=quiet=true;if(to<n)start();
  while(n<min(to,tape.steps)&&!ended)step(STEP);
  if(to>tape.steps)while(after(.05));
  quiet=false;muted=loud;before=null;accumulator=0
 }
 // Drives a ride that wasn't driven here (challenge.js) out of sight, for its line (trail.js) and its log.
 // False when it doesn't reach the finish. The car stays there: a reset has to follow.
 function learn(t){tape=t;log=[];downs=0;on=fresh=true;start();skip(Infinity);on=fresh=false;ready(mode);return mode==='finish'}
 // What a ride does at its end, a replay does without the results.
 function change(m){
  if(m==='pause'){hold(true);return}
  if(ended)return;
  ended=true;mode=m;clearInput();
  if(m==='finish'){if(driftRun.level)judge.close();if(!quiet)celebrate(false)}
 }
 // All that moves, to draw it between two steps: else it would jump half a metre in slow motion.
 const moving=()=>[run,pose,...rivals.field.flatMap(r=>[r.d,r.pose]),...police.units.flatMap(u=>u.d?[u.d,u.pose]:[]),police.heli,...traffic.flow()].filter(Boolean);
 function frame(raw){
  const dt=still?0:raw*tempo();if(want>=0){skip(want);shot=null;want=-1}
  if(mode==='drive'){
   adapt(raw);accumulator+=dt;
   while(accumulator>=STEP&&mode==='drive'){
    if(accumulator<2*STEP)before={way:detour,list:moving().map(o=>[o,{...o}])};
    step(STEP);accumulator-=STEP
   }
  }else if(after(dt)||tail<4)tail+=dt;
  else if(!still)hold(true);
  show(raw)
 }
 // How fast it plays. The director shows slowly what goes by too fast: a long jump, and a police car that goes out.
 function tempo(){
  const [a,b]=view==='auto'&&rate===1&&shot?.slow||[1e9,1e9],i=n/TENTH;
  return rate*(1-.7*smoothstep(a-2,a,i)*(1-smoothstep(b,b+3,i)))
 }
 function show(raw=0){
  const part=clamp(accumulator/STEP),held=mode==='drive'&&before?.way===detour?before.list.map(([o,old])=>[o,old,{...o}]):[];
  api.early=held.length?(1-part)*STEP:0;
  for(const [o,old] of held)if(!(abs(o.s-old.s)>4))for(const k in old)if(typeof o[k]==='number'&&o[k]!==old[k])o[k]=mix(old[k],o[k],part);
  draw();
  for(const [o,,now] of held)Object.assign(o,now);
  api.early=0;bar.frame(raw)
 }
 // ---- The cameras. s: where the car is drawn, k: the shot, t: seconds into it. Within the rails nothing stands in the way.
 const place=(s,l,h)=>at(clamp(s,-44,total+650),l,h),edge=(s,d)=>7+out(s,d),inside=(s,l)=>clamp(l,-edge(s,-1),edge(s,1));
 const hero=h=>{const p=car.position.clone();p.y+=h;return p};
 const cams={
  // As it was driven.
  chase:null,
  // Low behind the pipes.
  tail:s=>[place(s-4.7,mix(run.follow,run.offset,.55),.78+run.y*.8),place(s+9,run.offset*.85,.8+run.y*.6),62],
  // Ahead of the car, looking back at it and who follows.
  nose:(s,k,t)=>[place(s+7.2,inside(s+7,run.offset*.75+1.5*sin(k.from+.4*t)),1.05),hero(.62),46],
  // Beside a wheel.
  wheel:(s,k)=>{const x=model.shape.fit.track;body.updateWorldMatrix(true,false);return [body.localToWorld(V(k.d*(x+.8),.52,k.back?-1.3:1.35)),body.localToWorld(V(k.d*(x+.12),.34,k.back?7:-7)),60]},
  // Round the car. Where a wall is near it passes over the car's side.
  orbit(s,k,t){
   const a=k.a+k.v*t,want=run.offset+6*sin(a),l=inside(s,want);
   return [place(s-6*cos(a),l,1.1+.2*sin(a)+.5*abs(want-l)+run.y),hero(.6),50]
  },
  // As a police car goes over: from ahead of both, or from behind when it was hit there.
  fall:(s,k,t)=>k.up?[place(s-6.8-1.2*t,inside(s-7,run.offset+1.1*k.d),2.1+run.y*.6),place(s+6,run.offset+1.2*k.d,.9+run.y*.6),56]
   :[place(s+5.8,inside(s+5.8,run.offset+.5*k.d),.75+run.y*.6),place(s-2,run.offset+1.4*k.d,.9+run.y*.6),60],
  // Over the road, some ten metres up.
  above:(s,k,t)=>[place(s-12,run.follow*.5+2.4*sin(k.from+.25*t),9.4),place(s+10,run.offset*.6,0),50],
  // Along the road: it stands still and follows the car with its lens.
  side(s,k){const q=hero(.55);return [k.p,q,clamp(2*Math.atan(4.1/k.p.distanceTo(q))*180/PI,10,60)]}
 };
 // Nobody drives through the lens: where another car is, it hangs over the roof of it.
 const spot=V();
 function over(p){
  toRoad(p,run.s,spot);let up=0;
  for(const c of [...rivals.field.map(r=>r.d),...police.units.filter(u=>u.state!=='away').map(u=>u.d),...traffic.flow()]){
   const [L,W,H]=vehicleSizes[c.mesh?.userData.type||'sedan'],far=Math.hypot(max(0,abs(c.s-spot.x)-L/2)*.4,max(0,abs(c.offset-spot.y)-W/2));
   up=max(up,(H+.6+(c.y||0)-spot.z)*(1-smoothstep(.2,1.6,far)))
  }
  p.y+=up
 }
 // Where a camera along the road stands: the first of a few spots from which nothing hides the car.
 const ray=new T.Raycaster();ray.camera=camera;ray.near=0;
 // The first solid thing within far metres of p, along the unit vector d.
 function hit(p,d,far){
  ray.far=far;ray.set(p,d);
  return ray.intersectObjects([...parts,...landmarks,...secrets.places.flatMap(p=>p.groups)].filter(g=>g.visible),true).find(({object:{material:m}})=>!m.transparent)
 }
 const clear=(p,list)=>list.every(q=>{const d=p.distanceTo(q);return d<4||!hit(p,q.clone().sub(p).divideScalar(d),d-3)});
 function stand(k){
  const seen=[.08,.35,.65,.96].map(x=>log[min(log.length-1,Math.round(mix(k.from,min(k.to,log.length),x)))]).map(q=>along(q.way,()=>place(q.s,q.offset,.8)));
  for(const [ds,d,h] of [[0,k.d,k.h],[10,k.d,2.7],[0,-k.d,k.h],[-12,-k.d,2.7],[0,k.d,6]]){
   k.p=along(k.way,()=>{const s=clamp(k.s+ds,0,total+600);return place(s,d*edge(s,d),h)});if(clear(k.p,seen))return
  }
  k.kind='orbit';k.a=2.4;k.v=-.4
 }
 // ---- The director: [{kind, from, to in tenths of a second, ...what its camera needs}].
 function direct(only){
  const end=log.length,list=[],cut=(from,to,kind,more)=>{list.push({from,to,kind,d:list.length%2?1:-1,back:list.length%4>1,a:list.length%2?2.5:-2.5,v:list.length%2?-.45:.45,...more});return to};
  if(only&&only!=='side'){cut(0,1e9,only,{v:.35,a:.6});return list}
  const onset=(what,a,b)=>{for(let i=max(1,a);i<min(end,b);i++)if(log[i][what]&&!log[i-1][what])return i;return 0},lasts=(what,i)=>{while(i<end-1&&log[i][what])i++;return i};
  // A shot ends where the car turns onto another road.
  const same=(a,b)=>{for(let i=a+1;i<min(end,b);i++)if(log[i].way!==log[a].way)return i;return b};
  const side=(from,to,i,more)=>{to=same(from,to);const q=log[min(i,to-1,end-1)];return cut(from,to,'side',{s:q.s,way:q.way,d:-Math.sign(along(q.way,()=>turn(clamp(q.s,0,total))))||1,h:[.7,2.7,.7,5.6][list.length%4],...more})};
  const last=max(1,end-(ended_()==='finish'?24:7));let t=0,k=0;
  if(race.level)t=side(0,38,38,{s:run0()+24,h:.8,d:1});else if(!only)t=cut(0,min(last,34),'orbit',{a:2.6,v:-.55});
  // Never the same view twice in a row: a cut has to show another side of the car.
  const like=k=>k?.kind==='fall'?k.up?['chase','tail']:['nose']:[k?.kind];
  while(t<last-7){
   // A police car that goes out in the next seconds: the shots before it end in time.
   const fall=only?0:onset('fell',t+1,t+75),stop=fall?fall-6:last;
   if(fall&&stop-t<10){const f=onset('fell',fall+1,fall+14)||fall;t=cut(t,same(t,min(last,f+11)),'fall',{...log[fall].fell,slow:[fall-2,f+6]});continue}
   const q=log[t],jump=onset('air',t+5,t+30),slide=onset('drift',t+4,t+24);
   if(jump&&jump<stop&&!(slide&&slide<jump)){const e=lasts('air',jump);t=side(t,min(stop,e+8),Math.round(mix(jump,e,.6)),{h:.6,slow:e-jump>7&&[jump+2,e-3]});continue}
   if(slide&&slide<stop){const e=lasts('drift',slide);t=side(t,min(stop,clamp(e+3,t+20,t+54)),Math.round(mix(slide,e,.75)));continue}
   if(only){let e=t+1;while(e<stop&&e<t+60&&log[e].s-q.s<175)e++;let m=t;while(m<e&&log[m].s-q.s<115)m++;t=side(t,min(stop,max(e,t+12)),m);continue}
   // Until just before the next drift or jump, which has a camera of its own.
   const next=onset('drift',t+24,t+62)||onset('air',t+30,t+62),dark=along(q.way,()=>tunnel(clamp(q.s,0,total)));
   const prior=list.at(-1),not=[...like(prior),...like(fall&&{kind:'fall',...log[fall].fell})],may=x=>!not.includes(x);
   const rest=(dark?['orbit','nose','wheel','chase']:['above','orbit','chase','nose','orbit','wheel']).filter(may);
   const kind=q.boost&&prior?.kind!=='tail'&&prior?.kind!=='wheel'?k%2||!may('tail')?'wheel':'tail':q.behind<13&&may('nose')?'nose':q.ahead<16&&may('chase')?'chase':rest[k%rest.length];
   k++;const long=kind==='wheel'||kind==='tail'?24:kind==='orbit'?42:36;
   t=cut(t,same(t,min(stop,next&&next-6-t>=16&&next-6-t<long+18?next-6:t+long)),kind)
  }
  if(ended_()==='finish')side(t,1e9,end-1,{s:practiceEnd+run_()*.73+11,way:null,h:.85,d:1});else cut(t,1e9,'orbit',{a:2.2,v:-.4});
  return list
 }
 // How the ride ended, where it began, and how fast the car went over the line.
 let how='',begin=0,pace=0;const ended_=()=>how,run0=()=>begin,run_=()=>pace;
 let shots=[],view=reduceMotion?'chase':'auto',shot=null;
 function choose(v){view=v;shots=direct(v==='auto'?null:v);shot=null;bar.state()}
 function aim(s){
  const now=min(n,tape.steps)/TENTH,t=n*STEP-api.early+tail,k=shots.findLast(k=>k.from<=now),cut=k!==shot;
  if(cut){shot=k;if(k?.kind==='side'&&!k.p)stand(k)}
  if(k&&cams[k.kind]){
   const [p,q,fov]=cams[k.kind](s,k,t-k.from/TENTH);
   over(p);camera.position.copy(p);camera.lookAt(q);camera.fov=fov+19*clamp((1.3-camera.aspect)*1.6)
  }
  // What is heard there: the car faint from afar, higher as it comes and lower as it goes, and deep in slow motion.
  const d=camera.position.distanceTo(car.position),v=cut||t<=heard?0:(d-apart)/(t-heard);
  ear.gain=min(1,(9/d)**.8);passing=cut?1:mix(passing,340/(340+clamp(v,-90,90)),t>heard?.3:0);ear.pitch=passing*tempo()**.25;apart=d;heard=t
 }
 const ear={gain:1,pitch:1};let apart=0,heard=0,passing=1;
 // ---- The bar under it.
 const bar=(()=>{
  const root=$('replay'),line=$('replayAt'),list=[['auto','AUTO'],['chase','CHASE'],['tail','LOW'],['side','ROADSIDE'],['orbit','ORBIT'],['nose','NOSE'],['wheel','WHEEL'],['above','ABOVE']];let idle=0;
  const buttons=list.map(([id,name],i)=>{const b=document.createElement('button');b.append(name);const kbd=document.createElement('kbd');kbd.textContent=i+1;b.prepend(kbd);b.onclick=()=>choose(id);$('replayCams').append(b);return b});
  function state(){
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(list[i][0]===view)));
   $('replayPlay').textContent=still?'▶':'Ⅱ';$('replayPlay').ariaLabel=still?'Play':'Pause';$('replaySlow').lastChild.textContent='×'+({.5:'½',.25:'¼'}[rate]||1);$('replaySlow').setAttribute('aria-pressed',String(rate<1))
  }
  function frame(raw){
   const now=min(n,tape.steps);if(document.activeElement!==line||!line.matches(':active'))line.value=now;line.style.setProperty('--done',100*now/max(1,tape.steps)+'%');
   hud('replayTime','text',clock(now*STEP));
   idle=still||root.matches(':hover')?0:idle+raw;root.classList.toggle('idle',idle>2.6)
  }
  for(const e of ['pointermove','pointerdown','keydown'])addEventListener(e,()=>{idle=0},true);
  // Under the line it shows where the car slid and where it had nitro.
  function marks(){
   const at=i=>(100*i/log.length).toFixed(2)+'%',tint=q=>q.boost?'var(--stripe0)':q.drift?'var(--cream)':'transparent';let was='transparent',list='';
   log.forEach((q,i)=>{const now=tint(q);if(now!==was){list+=`,${was} ${at(i)},${now} ${at(i)}`;was=now}});
   line.style.setProperty('--marks',`linear-gradient(90deg,transparent${list},${was})`)
  }
  return {root,list,state,frame,open(){line.max=tape.steps;$('replayEnd').textContent=clock(tape.steps*STEP);marks();idle=0;root.hidden=false;state()}}
 })();
 function hold(v){still=v;bar.state()}
 function play(){if(still&&ended&&tail>=1){start()}hold(!still)}
 // To another moment, with the next picture.
 let want=-1;const seek=to=>{want=clamp(floor(to),0,tape.steps-1)};
 // m: how the ride ended.
 function ready(m){how=m;pace=finishSpeed;begin=log[0]?.s||0}
 // other: a ride that was not driven here, which can be seen before a ride starts.
 function open(other){
  if(on||!other&&(!tape.steps||!['finish','crash'].includes(mode)||crashing))return;
  was=mode;if(other)learn(other);on=true;still=false;rate=1;document.body.dataset.state='replay';choose(view);start();bar.open();show();$('replayPlay').focus()
 }
 function close(){
  if(!on)return;
  if(photo.on)photo.close();
  skip(Infinity);on=still=false;mode=was;document.body.dataset.state=mode;bar.root.hidden=true;if(mode==='ready'){dress();reset()}draw();$('start').focus()
 }
 $('watch').onclick=()=>open();$('replayPlay').onclick=play;$('replayClose').onclick=close;$('replayPhoto').onclick=()=>photo.open();
 $('replaySlow').onclick=()=>{rate=rate===1?.5:rate===.5?.25:1;bar.state()};
 $('replayAt').oninput=e=>seek(+e.target.value);
 addEventListener('keydown',e=>{
  if(!on||photo.on||e.altKey||e.ctrlKey||e.metaKey||['KeyM','KeyN','Tab'].includes(e.code))return;
  e.stopImmediatePropagation();if(['Enter','Space'].includes(e.code)&&e.target.closest?.('button'))return;
  const pick=bar.list[/^(?:Digit|Numpad)([1-8])$/.exec(e.code)?.[1]-1];
  if(pick)choose(pick[0]);
  else if(e.code==='Escape')close();
  else if(['Space','KeyP','Enter'].includes(e.code)){if(!e.repeat)play()}
  else if(e.code==='ArrowLeft'||e.code==='ArrowRight')seek((want<0?min(n,tape.steps):want)+(e.code==='ArrowLeft'?-500:500));
  else if(e.code==='KeyR'){start();hold(false)}
  else if(e.code==='KeyS')$('replaySlow').click();
  else if(e.code==='KeyC')choose(bar.list[(bar.list.findIndex(([id])=>id===view)+1)%bar.list.length][0]);
  else if(e.code==='KeyF')photo.open();
  else return;
  e.preventDefault()
 },true);
 const api={step:feed,load,learn,hit,ear,show,paused(){broke=true},ready,change,frame,aim,open,close,skip,choose,seek,direct,hold,early:0,
  get on(){return on},get fresh(){return fresh},get still(){return on&&still},get follows(){return on&&(!shot||!cams[shot.kind]||shot.kind==='tail')},get tape(){return tape},get log(){return log},get shot(){return shot},get shots(){return shots},get view(){return view},get at(){return n},get rate(){return rate},get pace(){return on?tempo():1}};
 return api
})();
