// The replay (replay.js) and photo mode (photo.js). rideAs() is all that a ride is at one moment, to
// the last digit; watched() drives one with the keys of `each`, looks at it again and compares. The
// tests of the career and the cups do so with their own rides (relived).
const rideAs=()=>JSON.stringify([run,pose,detour?.id,traffic.flow().map(c=>[c.s,c.offset,c.speed]),race.level?rivals.field.map(r=>[r.d,r.pose]):0,chase.level?[police.caught,police.units.map(u=>[u.state,u.d])]:0,driftRun.level?judge.score:0]);
const kept=()=>JSON.stringify([Object.entries(localStorage).sort(),wallet.money,purse.total,$('notice').innerHTML,$('start').textContent,mode,document.body.dataset.state,secrets.log.has?.(secrets.places[0]?.id)]);
function watched(check,label,each,{steps=30000,ends=['finish'],pause=0}={}){
 change('ready');clearInput();toggle();soraDrift=0;const marks=[];
 for(let i=0;i<steps&&mode==='drive';i++){
  each(i);step(.01);if(replay.tape.steps===500*(marks.length+1))marks.push(rideAs());
  // A pause lets go of a drift, in the ride and in its replay.
  if(pause&&run.time>pause&&run.hold>.3){pause=0;toggle();toggle()}
 }
 check(ends.includes(mode),label+' ended in '+mode+' at '+run.s.toFixed(0));if(!ends.includes(mode))return false;
 relived(check,label,marks);return true
}
// The ride that just ended, driven again: all of it, back and on again, and out of it half way.
function relived(check,label,marks=[]){
 while(after(.05));draw();
 const end=rideAs(),before=kept();check($('watch').offsetWidth>0&&$('menu').contains($('watch')),label+': no way to its replay');
 $('watch').click();check(replay.on&&replay.at===0&&run.s===replay.log[0].s&&mode==='drive'&&!$('replay').hidden,label+': it does not begin');
 let wrong=[];marks.forEach((m,i)=>{replay.skip(500*(i+1));if(rideAs()!==m)wrong.push(5*(i+1))});
 check(!wrong.length,label+' is another ride from '+wrong[0]+' s on');
 if(marks.length>2){replay.skip(700);replay.skip(1000);check(rideAs()===marks[1],label+' differs after going back')}
 replay.close();check(!replay.on&&$('replay').hidden&&rideAs()===end,label+' does not end as the ride did');
 const now=kept(),i=[...now].findIndex((c,i)=>c!==before[i]);check(now===before,label+' changed what is kept: '+now.slice(max(0,i-80),i+200)+' was '+before.slice(max(0,i-80),i+200))
}
const inPlay=fn=>keepStorage(['sora-garage','sora-secrets','sora-drift','sora-cups'],()=>{try{fn()}finally{for(const m of [race,chase,driftRun])m.choose(0);secrets.log.forget?.();reset();change('ready');clearInput()}});
soraTest('a replay is the ride itself, to the last digit, and leaves everything as it stood',({check})=>inPlay(()=>{
 const bot=()=>soraKeys({nitro:true});
 if(practice){reset();watched(check,'practice',bot,{ends:['finish','crash']});return}
 if(world.round)return;
 reset();watched(check,'the time trial',bot,{pause:20});
 if(world.hidden)return;
 race.choose(2);race.heat=3;reset();watched(check,'a race',()=>soraKeys({nitro:true,dodge:null}));race.choose(0);
 chase.choose(1);chase.heat=2;reset();watched(check,'a chase',()=>chaseKeys({nitro:true}),{ends:['finish','crash']});
 chase.choose(3);reset();watched(check,'an arrest',()=>{chaseKeys();if(run.s>900)Object.assign(keys,{KeyW:false,KeyS:true})},{ends:['crash']});chase.choose(0);
 // Who lets go of the gas rolls on, and who brakes brakes: that is on the tape too.
 driftRun.choose(1);reset();watched(check,'a drift run',i=>{soraKeys({nitro:true,dodge:null});if(i%1500>1380)Object.assign(keys,{KeyW:false,KeyS:i%3000>1500})});driftRun.choose(0)
}));
soraTest('the replay of a crash, and of a ride through a secret place and on the bus',({check})=>inPlay(()=>{
 if(practice||world.round||world.hidden)return;
 // Straight on against whoever comes.
 const [first]=world.traffic.oncoming[0]||[];
 if(first){reset();watched(check,'a crash',()=>{soraKeys();if(run.s>first-60){const c=car.userData;Object.assign(keys,{KeyA:run.offset>-3.4,KeyD:run.offset<-3.8,Space:false})}},{ends:['crash','finish']})}
 // A place on the right, if there is one: nobody comes the other way there.
 const bus=busJump>practiceStart&&busJump+250<practiceEnd,p=[...secrets.places].sort((a,b)=>b.side-a.side).find(p=>!bus||p.leave<busJump-420||p.gap[0]>busJump+550);if(!p&&!bus)return;
 reset();let inside=0,rode=0;
 watched(check,'a ride through '+p?.id+(bus?' and on the bus':''),()=>{
  const wants=p&&!detour&&run.s>p.gap[0]-200&&run.s<p.leave+4,up=bus&&run.s>busJump-420&&run.s<busJump+250,aim=up?1.65:wants?p.side*(run.s<p.gap[0]?3.4:6.6):0,soon=run.offset+.3*run.lateral;
  if(p&&detour===p)inside++;if(traffic.bus()?.ride>=0)rode++;
  soraKeys(wants||up?{nitro:true,dodge:{KeyD:soon<aim-.25,KeyA:soon>aim+.25}}:{nitro:true})
 },{ends:['finish','crash']});check(!p||inside>200,'never got into '+p?.id);check(!bus||rode>150,'never got onto the bus')
}));
soraTest('every camera of a replay sees the car, from where a camera can stand',({check})=>inPlay(()=>{
 if(world.round)return;
 const was=graphics.chosen,p=V(),out_=[];graphics.choose(0);
 // In a race with the others near, and with the police all round.
 const look=(views,each)=>{
  reset();change('ready');clearInput();toggle();soraDrift=0;for(let i=0;i<30000&&mode==='drive';i++){each();step(.01)}while(after(.05));draw();
  replay.open();
  for(const view of views){
   replay.choose(view);const list=replay.shots,end=replay.log.length;
   check(list[0].from===0&&list.at(-1).to>=end&&list.every((k,i)=>!i||k.from===list[i-1].to),view+' leaves a gap');
   check(list.slice(0,-1).every(k=>k.to-k.from>=8&&k.to-k.from<=75),view+' has shots of '+list.map(k=>k.to-k.from));
   // A cut shows another side of the car.
   if(view==='auto')check(!list.some((k,i)=>k.kind==='fall'&&[list[i-1],list[i+1]].some(o=>(k.up?['chase','tail']:['nose']).includes(o?.kind))),'a takedown is seen twice from the same side: '+list.map(k=>k.kind));
   // A police car that goes out beside the car is in the picture, and seen slowly.
   if(view==='auto')for(const k of list.filter(k=>k.kind==='fall')){
    const i=replay.log.findIndex((q,i)=>i>=k.from&&q.fell);replay.skip(i*10+20);replay.show();const w=police.wrecks.at(-1),n=replay.at;p.copy(at(w.s,w.offset,w.y+.7)).project(camera);
    check(abs(p.x)<1&&abs(p.y)<1&&p.z<1,'the takedown at '+i+' is out of the picture');for(let j=0;j<10;j++)replay.frame(.02);check(replay.at-n<9,'the takedown at '+i+' goes by too fast')
   }
   // What it shows stays within the budget, also the road behind the car that a driver never sees.
   if(view==='auto'&&!world.hidden){
    graphics.choose(1);
    for(let i=1;i<list.length;i+=4){replay.skip(list[i].from*10+60);replay.show();const {calls,triangles}=frameCost();check(calls<=350&&triangles<=8e5,list[i].kind+' at '+run.s.toFixed(0)+' m: '+calls+' draw calls and '+triangles+' triangles')}
    graphics.choose(0)
   }
   const step_=view==='auto'?310:1370;
   for(let n=40;n<replay.tape.steps+400;n+=step_){
    replay.skip(n);replay.show();p.copy(car.position);p.y+=.6;p.project(camera);const c=camera.position,name=view+(view==='auto'?' '+replay.shot.kind:'')+' at '+n;
    check([c.x,c.y,c.z,camera.fov].every(Number.isFinite)&&camera.fov>8&&camera.fov<95,name+' is nowhere');
    const s=run.s,road=at(clamp(s,0,total)).y;
    if(replay.shot.kind!=='wheel'&&!(abs(p.x)<.98&&abs(p.y)<.98&&p.z<1))out_.push(name);
    const spot=toRoad(c,clamp(s,0,total),V());toRoad(c,clamp(spot.x,0,total),spot);if(spot.z<.2&&abs(spot.y)<9)out_.push(name+' under the road');
    for(const o of [...rivals.field.map(r=>r.d),...police.units.filter(u=>u.state!=='away').map(u=>u.d),...traffic.flow()]){
     const [L,W,H]=vehicleSizes[o.mesh?.userData.type||'sedan'];if(view!=='chase'&&abs(o.s-spot.x)<L/2&&abs(o.offset-spot.y)<W/2&&spot.z<H+(o.y||0))out_.push(name+' in another car')
    }
   }
  }
  check(out_.length===0,out_.length+' without the car: '+out_.slice(0,6));replay.close()
 };
 try{
  if(!practice&&!world.hidden){race.choose(2);race.heat=1}
  look(['auto','chase','tail','side','orbit','nose','wheel','above'],()=>soraKeys({nitro:true,dodge:race.level?null:undefined}));
  if(!practice&&!world.hidden){race.choose(0);chase.choose(2);chase.heat=1;look(['auto','tail','nose','wheel','orbit'],()=>chaseKeys({nitro:true,hunt:true}))}
 }finally{graphics.choose(was)}
}));
soraTest('a replay answers to its keys, and they never drive the ride',({check})=>{
 if(world.round)return;
 const tap=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true})),frames=(n,dt=.05)=>{for(let i=0;i<n;i++)replay.frame(dt)};
 toggle();for(let i=0;i<900&&mode==='drive';i++){keys.KeyW=true;soraKeys();step(.01)}if(mode==='drive')change('crash');draw();
 $('watch').click();frames(20);const at1=replay.at;check(at1>70&&at1<130,'after a second it is at '+at1);
 tap('Space');frames(20);check(replay.still&&replay.at===at1,'it goes on in the pause');
 tap('KeyS');check(replay.rate===.5,'no slow motion');tap('Space');frames(20);check(abs(replay.at-at1-50)<12,'half speed took it '+(replay.at-at1)+' steps');tap('KeyS');tap('KeyS');check(replay.rate===1,'it stays slow');
 tap('ArrowRight');frames(1,0);check(abs(replay.at-at1-550)<30,'five seconds on is '+(replay.at-at1));tap('ArrowLeft');frames(1,0);tap('KeyR');check(replay.at<8,'from the start is '+replay.at);
 for(const [k,view] of [['3','tail'],['1','auto']]){tap('Digit'+k);check(replay.view===view,k+' shows '+replay.view)}
 tap('KeyC');check(replay.view==='chase','C goes to '+replay.view);tap('KeyW');tap('KeyA');check(!held.KeyW&&!held.KeyA,'a key of the replay is held for the ride');
 tap('Escape');check(!replay.on&&mode==='crash','Escape does not close it');
});
soraTest('photo mode moves the camera and nothing else',({check})=>{
 const tap=(code,up)=>window.dispatchEvent(new KeyboardEvent(up?'keyup':'keydown',{code,bubbles:true,cancelable:true})),press=(code,seconds)=>{tap(code);for(let i=0;i<seconds*20;i++)photo.steer(.05);photo.frame(0);tap(code,true)};
 toggle();for(let i=0;i<700&&mode==='drive';i++){keys.KeyW=true;soraKeys();step(.01)}change('pause');draw();
 check($('shoot').offsetWidth>0&&!$('watch').offsetWidth,'the pause has no photo mode');
 const before=rideAs(),eye=camera.position.clone();$('shoot').click();check(photo.on&&!$('photo').hidden&&camera.position.distanceTo(eye)<1e-6,'it moves by itself');
 press('KeyE',1);const up=photo.eye.y-eye.y;check(up>1&&up<9,'up is '+up.toFixed(2));press('KeyW',.6);check(photo.eye.distanceTo(eye)>up,'forward');
 for(const code of ['KeyS','KeyD','KeyQ','KeyA','KeyW','KeyE']){
  press(code,5);const s=toRoad(photo.eye,run.s,V());check(photo.eye.distanceTo(car.position)<=70.5&&(abs(s.y)>9||s.z>.2),code+' leaves for '+photo.eye.toArray().map(x=>x.toFixed(1))+', '+s.z.toFixed(2)+' m over the road')
 }
 photo.look(1e5,1e5);photo.zoom(9);check(abs(photo.view.pitch)<=1.5&&photo.view.fov<=95,'it turns over');photo.zoom(.001);check(photo.view.fov>=8,'too close');
 tap('Escape');check(!photo.on&&mode==='pause'&&document.body.dataset.state==='pause'&&rideAs()===before,'the ride is another one');toggle();check(mode==='drive','no way on')
});
soraTest('photo mode goes back past the start of the road, and Enter saves',({check})=>{
 const key=(type,more)=>new KeyboardEvent(type,{bubbles:true,cancelable:true,...more});
 toggle();change('pause');draw();photo.open();
 check(document.activeElement===$('photoSave'),'Enter presses '+document.activeElement.id);
 check(!$('photoSave').dispatchEvent(key('keydown',{code:'Enter',key:'Enter',repeat:true})),'a held Enter saves one photo after the other');
 photo.look(PI*innerHeight/(photo.view.fov*PI/180),0);
 for(const code of ['KeyW','KeyA','KeyD']){dispatchEvent(key('keydown',{code}));for(let i=0;i<120;i++)photo.steer(.05);photo.frame(0);dispatchEvent(key('keyup',{code}));
  const e=photo.eye,s=toRoad(e,run.s,V()).x-run.s;check(e.toArray().every(Number.isFinite)&&e.distanceTo(car.position)<=70.5&&(code!=='KeyW'||s<-46),code+' leaves for '+e.toArray()+', '+s.toFixed(0)+' m on')}
 photo.close();check(!photo.on&&mode==='pause','no way back')
});
// What a driver has behind them only the mirror sees: a free camera sees it all.
soraTest('who follows far behind is there in a photo and in a replay',({check})=>inPlay(()=>{
 if(practice||world.round||world.hidden)return;
 const m=new T.Matrix4(),p=V(),cars=d=>{const list=[],spot=at(d.s,d.offset,d.y);scene.traverseVisible(o=>{const own=o.isInstancedMesh&&o.geometry.attributes;if(own?.braking)for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);if(m.determinant()&&p.setFromMatrixPosition(m).distanceTo(spot)<2)list.push(own.siren?.getZ(i)||0)}});return list};
 const look=(name,find)=>{
  let d;toggle();for(let i=0;i<4000&&mode==='drive'&&!(run.s>300&&(d=find()));i++){soraKeys({dodge:null});step(.01)}
  check(d,name+': nobody came');change('pause');
  for(const back of [9,30,80]){d.s=run.s-back;draw();photo.open();const seen=cars(d);photo.close();check(seen.length===1&&!seen[0],name+' '+back+' m behind is drawn '+seen.length+' times, dissolved '+seen)}
  d.s=run.s-80;draw();check(!cars(d).length,name+' is drawn for a driver who never sees it')
 };
 race.choose(1);reset();look('a rival',()=>rivals.field[0].d);race.choose(0);
 chase.choose(2);reset();look('the police',()=>police.units.find(u=>u.state==='hunt'&&u.pose)?.d)
}));
soraTest('a photo is the picture alone, larger than the screen',async({check})=>{
 if(practice||world.hidden&&!sunset)return;
 const {createObjectURL}=URL,{click}=HTMLAnchorElement.prototype,ratio=renderer.getPixelRatio();let blob=null,name='';
 const {toBlob}=HTMLCanvasElement.prototype;let wide=0;
 HTMLCanvasElement.prototype.toBlob=function(done,type){wide=this.width;done(new Blob(['x'],{type}))};
 URL.createObjectURL=b=>{blob=b;return 'blob:test'};HTMLAnchorElement.prototype.click=function(){name=this.download};
 try{
  toggle();keys.KeyW=true;for(let i=0;i<300;i++)step(.01);change('pause');photo.open();await photo.save();
  check(blob?.type==='image/png'&&/^SORA .*\.png$/.test(name)&&wide>=min(3840,innerWidth*ratio*1.3)-2,'saved '+name+' '+wide+' wide');check(abs(renderer.getPixelRatio()-ratio)<1e-6,'the screen stays large')
 }finally{HTMLCanvasElement.prototype.toBlob=toBlob;URL.createObjectURL=createObjectURL;HTMLAnchorElement.prototype.click=click;photo.close()}
});
