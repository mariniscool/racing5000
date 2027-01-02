// The career (story.js, career.js, scenes.js). In every world: the story is whole, and what is done
// stays done. On the page of a step (?career=<step>), with only the steps before it done: its scenes,
// and the whole ride by the plainest driver that wins it, in the car everybody starts with. ?career
// opens on what the version before the career had stored (tests/saved.json).
const inStory=fn=>{const was=localStorage.getItem('sora-career');try{localStorage.removeItem('sora-career');return fn(x=>localStorage.setItem('sora-career',typeof x==='string'?x:JSON.stringify(x)))}finally{if(was===null)localStorage.removeItem('sora-career');else localStorage.setItem('sora-career',was)}};
// Who can win a step by holding drifts through the bends, without ever earning nitro.
const plainly=['wake','party','milo','sirens','rule','rude','eyes','house','there','lower'];
function careerRide(nitro){
 const {kind,goal,find}=career.step,place=secrets.places.find(p=>p.id===find);soraDrift=0;
 for(let i=0;i<40000&&mode==='drive';i++){
  if(kind==='chase')chaseKeys({nitro,hunt:goal>chase.downs});
  else if(kind==='drift')soraKeys({nitro,dodge:null});
  else{
   const field=race.level?rivals.field.map(r=>r.d):[],c=field.filter(c=>c.s>run.s&&c.s-run.s<28&&abs(c.offset-run.offset)<2.4&&c.speed<run.speed+1).sort((a,b)=>a.s-b.s)[0];
   const wants=place&&!detour&&run.s>place.gap[0]-90&&run.s<place.leave+4,aim=wants&&place.side*(run.s<place.gap[0]?3.4:6.6),soon=run.offset+.3*run.lateral;
   soraKeys({nitro,dodge:wants?{KeyD:soon<aim-.25,KeyA:soon>aim+.25}:race.level?c?{KeyD:c.offset<=0,KeyA:c.offset>0}:null:soraDodge()})
  }
  if(world.mirrored)[keys.KeyA,keys.KeyD]=[keys.KeyD,keys.KeyA];
  step(.01);if(i%200===0)career.draw()
 }
}
soraTest('career opens on everything the version before had stored',({check})=>{
 if(!soraKept)return;
 // The page has been loading and closing panels, but nothing was driven yet.
 for(const [k,v] of Object.entries(soraKept))if(!['sora-sound','sora-quality'].includes(k))check(localStorage.getItem(k)===v,k+' changed');
 const garage_=JSON.parse(soraKept['sora-garage']),{coupe}=garage_.looks;
 check(wallet.money===garage_.money&&garage_.cars.every(c=>wallet.owns(c))&&!wallet.owns('hyper')&&model.id==='hatch','money or cars');
 for(const k of ['paint','rims','neon'])check(garage_[k].length&&garage_[k].every(id=>wallet.has(k,id))&&wallet.look('coupe')[k].id===coupe[k],k);
 check(wallet.level('coupe','engine')===2&&wallet.level('coupe','tyres')===1,'parts');
 check(cups.best('coast')===1&&cups.on('summit').results.length===2&&secrets.log.found('sunset')===3&&secrets.log.found('tokyo')===3&&!secrets.log.found('sunrise'),'cups or secret places');
 // Times are kept under the road and the car: the hatchback has one in Tokyo, the coupé on Sunset Pass.
 const kept=(board)=>JSON.parse(localStorage.getItem('sora-ranked-v'+RANKED_VERSION+'-'+board));
 check(kept(worlds.sunset.board)[0].time===120.37&&kept(worlds.tokyo.board+'-hatch')[0].time===124.64,'times');
 check(!!JSON.parse(localStorage.getItem('sora-drift')).sunrise3?.length||!!Object.values(JSON.parse(localStorage.getItem('sora-drift')))[0].length,'drift scores');
 check(localStorage.getItem('sora-ghost')==='0'&&graphics.chosen===1&&JSON.parse(localStorage.getItem('sora-sound')).muted===false,'settings');
 // That the music was off was never anybody's choice.
 check(JSON.parse(soraKept['sora-sound']).music===false&&music&&$('music').getAttribute('aria-pressed')==='true','the music is off');
 // The story starts at its beginning, whatever is in the garage.
 check($('career').open&&story.next()===story.steps[0],'the career')
});
soraTest('career: whatever is said can be shown, and every step can be started',({check})=>{
 if(!sunset||practice||world.round||world.episode)return;
 const ids=new Set(),signs=new Set(),words=(s,line)=>s.id+': '+line;
 let hands_=0,lines_=0;
 // The last chapter has no piece of the map: it is where the map leads, against somebody who is in no race.
 for(const c of [...story.chapters,story.last]){
  const p=story.people[c.id],rival=rivals.drivers.find(d=>d.id===c.id),last=c.steps.at(-1),end=c===story.last;
  check(rivals.duels[c.id]&&(end?!rival&&!c.piece:rival.name===p.name&&rival.color===p.color&&c.piece)&&garage.some(g=>g.id===rivals.duels[c.id].car)&&shop.paint.some(x=>x.id===c.id&&x.rival===c.id),c.id+' lacks something');
  if(!end){check(hands[c.id][p.sign]&&!signs.has(p.sign),c.id+' has no sign of their own');signs.add(p.sign)}
  check(!last||last.kind==='duel'&&c.steps.filter(s=>s.kind==='duel').length===1,c.id+': the chapter does not end in its duel');
  for(const s of c.steps){
   check(!ids.has(s.id)&&['ride','race','chase','drift','secret','duel'].includes(s.kind)&&!worlds[s.road].hidden&&(!s.look||cups.looks[s.road][s.look])&&(cupPictures[s.road+(s.look?'-'+s.look:'')]||!s.look&&mapPictures[s.road])&&s.pays>0&&s.title&&s.about,s.id+' lacks something');ids.add(s.id);
   check(career.asks(s)&&(s.kind!=='race'||s.goal>=1&&s.goal<=3&&s.level)&&(!s.crew||s.crew.length===5&&s.crew.every(id=>story.people[id]))&&(!['race','chase','duel'].includes(s.kind)||s.heat>0),s.id+' asks nothing');
   const said=[...s.before||[],...s.after||[]];let shot='';
   check(s.before&&s.after&&said.length<(end?36:30),s.id+' tells nothing');
   for(const [who,gesture,text,to,thing] of said){
    if(who){lines_++;hands_+=!!gesture}shot=to||shot;check(text.length<=100&&!/[^\x20-\x7e…—é]/.test(text),words(s,text)+' does not fit');
    check(!who||!gesture||story.people[who]&&(gesture==='hail'||gesture==='sink'?sculptures['arm'+who[0].toUpperCase()+who.slice(1)]:gesture==='call'||gesture==='message'||hands[who][gesture]),words(s,text)+' has no hand '+who+' '+gesture);
    check(s.id==='wake'&&said.indexOf(said.find(l=>l[2]===text))<s.before.length||scenes.views[shot],words(s,text)+' has no picture '+shot);
    check(!thing||scenes.things.includes(thing)||gesture==='message'&&secretPictures[thing],words(s,text)+' holds '+thing)
   }
   // On the way they speak over the radio, with a hand at the wheel.
   for(const [who,text] of [...(s.radio||[]).flatMap(([at,ahead,behind,who=c.id])=>{check(at>=0&&at<1,s.id+': '+at);return [[who,ahead],...behind?[[who,behind]]:[]]}),...(s.lost||[]).map(([who,,text])=>[who,text]),...s.found?[[c.id,s.found]]:[]])check(text&&text.length<=60&&hands[who]?.wheel&&!/[^\x20-\x7e…—é]/.test(text),words(s,text)+' does not fit the radio');
   check(s.kind!=='secret'||s.found&&(worlds[s.road].secrets||[]).some(p=>p.id===s.find),s.id+' asks for a place that is not there')
  }
 }
 check(steps_()&&story.note.length===3,'the steps are not in order');
 // A hand is there often, but not where it adds nothing.
 check(hands_>.6*lines_&&hands_<.85*lines_,hands_+' hands with '+lines_+' lines');
 function steps_(){return story.steps.every((s,i)=>s.chapter.steps[s.number-1]===s&&(!i||s.chapter.number>=story.steps[i-1].chapter.number))}
});
soraTest('career: everybody talks with a voice of their own, one short sound for every other letter',({check})=>{
 if(!sunset||practice||world.round||world.episode)return;
 const own=[audio,speaker],off=muted,sounds=[];
 try{
  muted=false;audio=new OfflineAudioContext(1,44100,44100);speaker=audio.destination;const make=audio.createBufferSource.bind(audio);
  audio.createBufferSource=()=>{const n=make(),start=n.start.bind(n);n.start=t=>{sounds.push([t,n.buffer]);start(t)};return n};
  const pitch=d=>{let best=0,at=0;for(let lag=100;lag<700;lag++){let sum=0;for(let i=0;i+lag<d.length;i++)sum+=d[i]*d[i+lag];sum/=d.length-lag;if(sum>best*1.02){best=sum;at=lag}}return 44100/at};
  for(const id of ['milo','dash','vega','noor','riko','yuna']){
   const text='So. One night she WENT?',{voice:[hz,long]}=story.people[id];sounds.length=0;scenes.speak(id,text);
   const d=sounds[0][1].getChannelData(0),power=sqrt(d.reduce((sum,x)=>sum+x*x,0)/d.length),heard=pitch(d);
   check(abs(power-.2)<.03&&d.every(x=>abs(x)<=.95)&&abs(d.at(-1))<.02,id+' is '+power.toFixed(3)+' loud');check(abs(heard/hz-1)<.13,id+' talks at '+heard.toFixed(0)+' Hz instead of '+hz);
   check(sounds.length===10&&sounds.every(([t],i)=>!i||t>sounds[i-1][0]+.04&&t<sounds[i-1][0]+.6),id+': '+sounds.length+' sounds');check(d.length/44100<.12&&abs(d.length/44100-long)<.01,'too long')
  }
  sounds.length=0;scenes.speak(null,'Two years.');scenes.speak('you','Six hands.');check(!sounds.length,'what nobody says has a voice')
 }finally{[audio,speaker]=own;muted=off}
});
soraTest('career: what is done stays done, whatever is stored',({check})=>{
 if(!sunset||practice||world.round||world.episode)return;
 inStory(put=>{
  const ids=story.steps.map(s=>s.id),pick=q=>story.pick(new URLSearchParams(q));
  check(story.next().id===ids[0]&&story.open(story.steps[0])&&!story.open(story.steps[1])&&!pick('career='+ids[1])&&!pick('career=none')&&!pick('career')&&!pick('career='+ids[0]+'&practice=1'),'a story that has not begun');
  const page=pick('career='+ids[0]);check(page.id===story.steps[0].road&&page.board===worlds[page.id].board&&page.episode===story.steps[0],'the page of the first step');
  check(story.win(ids[0])&&!story.win(ids[0])&&story.done(ids[0])&&story.next().id===ids[1]&&story.see(ids[1])&&story.seen(ids[1])&&!story.seen(ids[0]),'a step that was won');
  check(!!pick('career='+ids[0])&&!!pick('career='+ids[1]),'a step again, and the next');
  for(const junk of ['','null','7','[]','{"done":5}','{"done":{"wake":1},"seen":"x"}','{"done":[1,null]}']){put(junk);check(story.next().id===ids[0]&&!story.seen(ids[0]),'stored '+junk)}
  put({done:[ids[0],'later'],seen:[],more:'kept'});story.win(ids[1]);const s=JSON.parse(localStorage.getItem('sora-career'));
  check(s.more==='kept'&&s.done.join()===[ids[0],'later',ids[1]].join(),'something of a later version got lost');
  // A full store: this page goes on by itself, and loses nothing another tab did.
  const full=Storage.prototype.setItem;put({done:[]});
  try{Storage.prototype.setItem=()=>{throw Error('full')};story.win(ids[0]);check(!story.saved&&story.done(ids[0]),'a step that could not be stored')}finally{Storage.prototype.setItem=full}
  put({done:[ids[1]]});story.retry();check(story.saved&&JSON.parse(localStorage.getItem('sora-career')).done.length===2,'stored again')
 })
});
soraTest('career: its button, the chapters and the way to a step',({check})=>{
 if(world.round||world.episode||practice)return;
 const go=career.go;let to='';career.go=url=>to=url;
 try{inStory(put=>{
  change('ready');const b=$('careerBtn');
  check(!b.hidden&&$('modes').querySelector('button')===b&&b.textContent.includes(story.steps[0].title),'CAREER does not come first with the next step: '+b.textContent);
  b.click();const cards=[...document.querySelectorAll('#careerRows section')];
  check($('career').open&&cards.length===5&&cards[0].className==='now'&&cards.slice(1).every(c=>c.className==='shut'),'the chapters');
  check(!/<image|face|portrait/i.test($('careerRows').innerHTML),'somebody shows their face');
  put({done:story.chapters[0].steps.map(s=>s.id)});career.show();
  check(document.querySelectorAll('#careerRows .own').length===1&&document.querySelectorAll('#careerMap .piece').length===1&&$('careerMap').textContent.startsWith(story.chapters[0].piece),'the first piece of the map');
  // A step on another road is another page.
  const other=story.steps.find(s=>s.road!==world.id||s.look);put({done:story.steps.slice(0,story.steps.indexOf(other)).map(s=>s.id)});career.begin(other);check(to==='?career='+other.id,'went to '+to);
  $('careerClose').click();check(!$('career').open&&mode==='ready','closed')
 })}finally{career.go=go}
});
soraTest('career: the whole map leads to the last ride, and that opens its road',({check})=>{
 if(world.round||world.episode||practice)return;
 const go=career.go,{road,id}=story.last.steps[0],w=worlds[road];let to='';career.go=url=>to=url;
 try{inStory(put=>{
  const all=story.steps.map(s=>s.id),opens=()=>asked(w)===w;change('ready');
  put({done:all.slice(0,3)});career.show();check(!opens()&&!$('careerMap').querySelector('button'),'it is open too early');$('careerClose').click();
  put({done:all.filter(x=>x!==id)});career.show();const b=$('careerMap').querySelector('button');
  check(!opens()&&story.next().id===id&&document.querySelectorAll('#careerMap .piece').length===5&&b,'no way to the last ride');b.click();check(to==='?career='+id,'went to '+to);
  put({done:all});career.show();check(opens()&&!story.next()&&$('careerTitle').textContent==='TEAM SORA','the road stays shut');$('careerGo').click();check(to===w.query,'then went to '+to);
  $('careerClose').click()
 })}finally{career.go=go}
});
soraTest('career step: told, driven and won with what everybody starts with',({check})=>{
 const s=world.episode;if(!s)return;
 const go=career.go,was=graphics.chosen,told=[];let to='';career.go=url=>to=url;
 const listen=list=>{for(const [who,gesture,text] of list){
  check(scenes.playing&&$('sceneText').textContent===text&&$('sceneName').textContent===(story.people[who]?.name||''),'said '+$('sceneText').textContent+' instead of '+text);
  check(!who||!gesture||['hail','sink'].includes(gesture)||$('sceneFace').querySelector('svg path'),'no hand with '+text);
  // Whoever comes stands on the road: not in a rail, and not in the car of the player.
  for(const {who:name,d} of scenes.guests)if(d.s>run.s-60){const free=7.4+out(d.s,d.offset)-abs(d.offset);check(free>1.05&&!rivals.touching(d,run),name+' stands '+free.toFixed(2)+' m from the rail')}
  // Somebody comes driving: that goes on by itself.
  if(!who&&!text){scenes.advance(1);check(scenes.playing,'nobody comes');scenes.advance(9);continue}
  told.push(text);scenes.advance(9);scenes.next()}};
 try{
  graphics.choose(1);
  check(model.id==='coupe'&&!wallet.parts('coupe')&&wallet.money===10000&&story.next()===s,'starts with more than everybody has');
  // The page has shown it once already, when it opened.
  localStorage.setItem('sora-career',JSON.stringify({...JSON.parse(localStorage.getItem('sora-career')),seen:[]}));career.intro();listen(s.before);
  check(!scenes.playing&&mode==='ready'&&car.parent===scene&&story.seen(s.id)&&$('notice').textContent.includes(s.title),'the scene does not end');
  // The same ride at every try.
  const same=()=>JSON.stringify([race.level?rivals.field.map(r=>[r.name,r.d.s,r.bends]):0,world.id,contest().level]);const first=same();reset();change('ready');check(same()===first,'another try is another ride');
  // Who has a car of their own in the story comes in it, and drives like the rest.
  if(s.kind==='race'){const own=rivals.field.map(r=>r.car||model.id);check(own.some(id=>id!==model.id)&&rivals.field.every(r=>r.d.car===model.id)&&scene.children.some(o=>o.isGroup&&o.children.length===new Set(own).size&&o.children.every(g=>g.isGroup)),'everybody drives '+own)}
  check(!s.crowd||landmarks.filter(g=>g.name.startsWith('Crowd')).length===judge.zones.length+3,'nobody came to watch');
  check(s.empty!==true||!azure.cast(azure.passer).length&&!world.sounds.some(o=>o.play==='crowd'),'somebody is watching');
  if(s.kind==='duel'){
   check(rivals.field.length===1&&rivals.field[0].name===story.people[s.chapter.id].name&&rivals.field[0].d.car===rivals.duels[s.chapter.id].car,'who is this');
   // Who loses has lost nothing, and can go again at once.
   toggle();for(let i=0;i<300;i++)step(.01);const {money}=wallet;Object.assign(rivals.field[0].d,{s:total-1,speed:60});for(let i=0;i<60;i++)step(.01);run.s=total-1;run.speed=40;keys.KeyW=true;for(let i=0;i<20&&mode==='drive';i++)step(.01);
   check(mode==='finish'&&!career.won&&!story.done(s.id)&&wallet.money>=money&&$('start').textContent.includes('AGAIN'),'a duel that is lost: '+mode+' '+$('start').textContent);
   toggle();check(mode==='drive'&&run.s<1&&same()===first,'again it is another ride');reset();change('ready')
  }
  const before=wallet.money;toggle();careerRide(!plainly.includes(s.id));
  // Only the police ever push anybody into a wall.
  check(mode==='finish'&&career.won&&run.wrecks<=(s.kind==='chase'?2:0),s.id+' ended in '+mode+', '+(race.level?'place '+(race.order().indexOf(null)+1)+' in '+run.time.toFixed(2)+' against '+race.times?.map(t=>t.toFixed(2)):'')+' '+run.wrecks+' crashes');
  console.log('SORA_STEP',s.id,run.time.toFixed(2),race.level?'place '+(race.order().indexOf(null)+1)+', '+race.times.map(t=>t.toFixed(2)):'',(wallet.money-before)+' dollars');
  check(story.done(s.id)&&wallet.money===before+purse.total&&purse.lines.some(([what,n])=>what==='CAREER'&&n===s.pays),'not kept or paid: '+JSON.stringify(purse.lines));
  if(s.kind==='duel')check(wallet.has('paint',s.chapter.id),'no paint');
  check(s.kind==='ride'||s.kind==='secret'||!Object.keys(localStorage).some(k=>k.startsWith('sora-ranked-v'+RANKED_VERSION)&&!k.endsWith('daily')&&JSON.parse(localStorage[k]).length),'a contest was ranked');
  relived(check,s.id);
  toggle();listen(s.after);const next=story.next();
  check(!scenes.playing&&(s.kind==='duel'?$('career').open:to==='?career='+next.id),'after it comes '+to);
  if(s.kind==='duel')check(document.querySelectorAll('#careerMap .piece').length===min(5,s.chapter.number),'the map has not grown');
  check(new Set(told).size>=told.length-2,'says the same twice');
  // Again, for the fun of it: it pays as any ride does, and the story stays where it is.
  if($('career').open)$('careerClose').click()
 }finally{career.go=go;graphics.choose(was)}
});
soraTest('career step: is itself, whatever was chosen before it',({check})=>{
 const s=world.episode;if(!s||s.look||s.mirrored||s.crowd||s.empty)return;
 const is=kind=>s.kind===kind,on=()=>[race.level,race.duel,chase.level,driftRun.level].join(),own=[is('race')?s.level:+is('duel'),is('duel')?s.chapter.id:null,is('chase')?s.level:0,+is('drift')].join();
 for(const game of [race,chase,driftRun]){world.episode=null;game.choose(1);career.begin(s);if(scenes.playing)scenes.skip();check(career.step===s&&on()===own,s.id+' is '+on()+' instead of '+own)}
});
// The people along the road and the cars of the story come on top of what a world shows.
soraTest('career step: the road stays within what MEDIUM can draw',({check})=>{
 const s=world.episode;if(!s||!s.crowd&&s.kind!=='race')return;
 const was=graphics.chosen,most=[0,0];
 try{
  graphics.choose(1);reset();change('ready');toggle();for(let i=0;i<300;i++)step(.01);
  for(let at=20;at<total;at+=220){
   run.s=at;if(s.kind==='race')rivals.field.forEach((r,i)=>Object.assign(r.d,{s:at+8+i*14,offset:i%2?3:-3,y:0,air:false}));
   draw();renderer.info.autoReset=false;renderer.info.reset();draw();const {calls,triangles}=renderer.info.render;renderer.info.autoReset=true;
   most[0]=max(most[0],calls);most[1]=max(most[1],triangles);check(calls<=350&&triangles<=800000,s.id+' at '+at+': '+calls+' calls, '+triangles+' triangles')
  }
  console.log('SORA_COST',s.id,most.join(' '))
 }finally{renderer.info.autoReset=true;graphics.choose(was);reset();change('ready')}
});
