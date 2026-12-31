// Racing a friend by link (challenge.js). challenge.enter(link) opens a link on this page, as if it had
// come with the address. The page that really comes with one is ?friend in integration.test.py: it runs
// the tests whose name starts with "friend".
const plainRide=()=>!practice&&!world.round&&!world.episode&&!world.hidden;
const wholeStore=()=>JSON.stringify([Object.entries(localStorage).sort(),wallet.money,purse.total]);
// All that is stored comes back, and the page forgets the link.
async function befriend(fn){
 const all=Object.entries(localStorage),{go}=challenge,way=[...$('switch').childNodes],own=Object.getOwnPropertyDescriptor(navigator,'clipboard'),{prompt}=window;
 try{await fn()}finally{
  challenge.go=go;window.prompt=prompt;if(own)Object.defineProperty(navigator,'clipboard',own);else delete navigator.clipboard;
  if(replay.on)replay.close();if($('friends').open)$('friends').close();
  localStorage.clear();for(const [k,v] of all)localStorage.setItem(k,v);
  challenge.enter('');$('switch').replaceChildren(...way);ghost.meet();secrets.log.forget?.();soraBoard.reset();reset();change('ready');clearInput()
 }
}
const opens=link=>{challenge.enter(link);ghost.meet();reset();change('ready');clearInput()};
// One ride with the bot. each: what else happens, or keys of its own.
function lap(each){
 reset();change('ready');clearInput();toggle();soraDrift=0;
 for(let i=0;i<30000&&mode==='drive';i++){if(!each?.(i))soraKeys({nitro:true});step(.01)}
 return {tape:replay.tape,time:run.time}
}
// Lets go of the gas for so many steps from 3 s on, so the ride takes longer.
const lazy=n=>i=>{if(i>300&&i<300+n){keys={};return true}};

soraTest('a ride goes into a link whole, and what is no whole link is no ride',({check})=>{
 const {write,read,find,mark}=challenge;let seed=7;const dice=n=>(seed=seed*48271%2147483647)%n;
 const names=['Marin','Zoë','李雷','🏎️ 🏁','WWWWWWWWWWWWWW','a\'"<&>'],cars=garage.map(c=>c.id);
 for(let i=0;i<60;i++){
  const keys=[],parts={engine:dice(4),nitro:dice(4),tyres:dice(4),drift:dice(4)};let steps=0;
  for(let n=i<2?i:dice(400);n--;){const long=1+dice(2**dice(i%7?10:15));steps+=long;keys.push(dice(64),long)}
  const ride={car:cars[i%5],parts:i%3&&Object.values(parts).some(Boolean)?parts:null,look:[dice(65536),dice(65536),dice(65536)],time:dice(65536),name:names[i%6],keys},back=read(write(ride));
  if(steps>65535){check(!back,'a ride of '+steps+' steps');continue}
  check(back&&Object.keys(ride).every(k=>JSON.stringify(back[k])===JSON.stringify(ride[k]))&&back.steps===steps&&back.luck===1,'ride '+i+' came out as '+JSON.stringify(back).slice(0,300))
 }
 const some=write({car:'rally',parts:null,look:[0,0,0],time:9999,name:'Noor',keys:Array.from({length:300},(_,i)=>i%2?20+dice(90):dice(32))});
 for(const broken of ['','a','0000000000','zzzzzzzzzzzzzzzzzzzzzzzzzzzz',some.slice(9),'A'.repeat(20000)])check(!read(broken),'took '+broken.slice(0,30));
 for(const k of ['paint','rims','neon'])check(new Set(shop[k].map(x=>mark(x.id))).size===shop[k].length,'two '+k+' have the same number');
 // Most damage shows at once. Driving the ride finds the rest (enter).
 let through=0;for(let i=0;i<some.length;i++){if(read(some.slice(0,i)+some.slice(i+1)))through++;if(read(some.slice(0,i)))through++}
 check(through<some.length*.05,'a piece missing, and still a ride: '+through+' of '+2*some.length);
 const called=name=>read(write({car:'coupe',look:[0,0,0],time:1,name}))?.name;
 check(called('  a\u0000\u202e  b\n')==='a b'&&called(' ')==='Your friend','names: '+called('  a\u0000\u202e  b\n'));
 // A link stands in a message, and may lead to another copy of the game.
 const inside='Race me!! https://example.com/game/?world=tokyo#ride='+some+' (or not)',got=find(inside);
 check(got?.road===worlds.tokyo&&got.ride?.name==='Noor'&&got.query==='?world=tokyo#ride='+some,'the link in a message');
 for(const none of ['','https://example.com/?world=tokyo','?world=nowhere#ride='+some,'?world=test#ride='+some,'?world=constructor#ride='+some])check(!find(none),'found a ride in '+none.slice(0,40));
 check(find('?world=tokyo#ride=abc')?.ride===null,'a broken link is not told from none')
});
soraTest('a link brings the very ride of a friend, driven out of sight, and nothing of it is kept',({check})=>befriend(()=>{
 if(!plainRide())return;
 for(const k of Object.keys(localStorage))if(k.includes(world.board)||k==='sora-secrets')localStorage.removeItem(k);
 secrets.log.forget?.();
 // With a pause, and by way of a secret place where nobody comes the other way.
 let ride=null;
 for(const p of [...secrets.places].sort((a,b)=>b.side-a.side).concat(null)){
  ride=lap(i=>{
   if(i===1500){toggle();toggle()}
   if(!p||detour||run.s<p.gap[0]-200||run.s>p.leave+4)return;
   const aim=p.side*(run.s<p.gap[0]?3.4:6.6),soon=run.offset+.3*run.lateral;soraKeys({nitro:true,dodge:{KeyD:soon<aim-.25,KeyA:soon>aim+.25}});return true
  });
  if(mode==='finish')break
 }
 const {tape,time}=ride,taken=secrets.taken.length;check(mode==='finish'&&taken===1,'ended in '+mode+' by way of '+taken+' secret places');while(after(.05));
 const best=bestLine.best(),{splits}=soraBoard.load(soraBoard.board())[0],text=challenge.link({tape,time},'Noor');
 check(text.startsWith((/^http/.test(location.protocol)?location.origin+location.pathname:'https://mariniscool.github.io/racing5000/')+'?world='+world.id+'#ride=')&&text.length<900,'the link is '+text.slice(0,80)+', '+text.length+' long');
 // Somebody who never drove here opens it.
 for(const k of Object.keys(localStorage))if(k.includes(world.board)||k==='sora-secrets')localStorage.removeItem(k);
 secrets.log.forget?.();reset();const before=wholeStore();
 opens(text);const {line}=challenge;
 check(line&&line.time===Math.round(time*100)/100&&line.name==='Noor','the ride does not come: '+JSON.stringify(line)?.slice(0,80));
 check(wholeStore()===before&&!secrets.log.has?.(secrets.places[0]?.id)&&mode==='ready'&&!run.time&&!run.s&&!replay.on&&!replay.tape.steps,'driving it left something behind');
 for(const k of ['samples','moves','exits','ways'])check(JSON.stringify(line[k])===JSON.stringify(best[k]),'another line: '+k);
 check(line.ways.length===taken,taken+' secret places, and '+line.ways.length+' in the line');
 check(line.splits.every((v,i)=>abs(v-splits[i])<.0051),'splits '+line.splits+' instead of '+splits);
 // The same link with another time, half its keys or another road in it.
 const sent=challenge.read(text.split('#ride=')[1]),forged=o=>'?world='+world.id+'#ride='+challenge.write({...sent,...o});
 opens(forged({time:sent.time-3}));check(challenge.on&&!challenge.line,'a time that nobody drove');
 opens(forged({keys:sent.keys.slice(0,-8)}));check(challenge.on&&!challenge.line,'half a ride');
 const other=Object.values(worlds).find(w=>!w.hidden&&w!==world&&!locked(w));
 opens(text.replace('world='+world.id,'world='+other.id));check(challenge.on&&!challenge.line,'a ride on another road')
}));
soraTest('against a friend: their ghost, the gap, and who wins',({check})=>befriend(()=>{
 if(!plainRide())return;
 for(const k of Object.keys(localStorage))if(k.includes(world.board))localStorage.removeItem(k);
 const evil='<b>x</b>',paint=shop.paint.find(p=>p.id==='sun'),says=()=>$('notice').textContent,fast=lap(),slow=lap(lazy(250));
 check(slow.time>fast.time+.2,'the slow ride took '+slow.time);
 const dare=({tape,time},name)=>'?world='+world.id+'#ride='+challenge.write({...tape,time:Math.round(time*100),name,look:[challenge.mark('sun'),0,0]});
 const box=ghost.option,was=box.checked;box.checked=false;
 try{
  opens(dare(fast,evil));
  check(says().startsWith(evil+' challenges you')&&!$('notice').querySelector('b')&&says().includes(clock(challenge.line.time)),'the invitation: '+says());
  check($('switch').textContent.startsWith('Leave')&&$('switch').getAttribute('href')==='?world='+world.id&&!$('peek').hidden&&$('friendsBtn').getAttribute('aria-current')==='true'&&!['raceBtn','garageBtn','practiceBtn','careerBtn'].some(id=>$(id).checkVisibility()),'the menu');
  // Their colour, and their name over it. The setting for the ghost is about one's own.
  const hue=ghost.root.children[0].children[1].material.uniforms.hue.value,hsl=c=>c.getHSL({});
  check(abs(hsl(hue).h-hsl(new T.Color(paint.color)).h)<.02&&hsl(hue).s>.8,'the ghost is '+hue.getHexString());
  // The very same keys: it drives where the car is, and nobody wins.
  // It thins out where the car is, and is as clear as ever right beside it.
  let off=0,seen=0,thin=1,clear=0;
  const same=lap(i=>{
   if(i%40===0&&run.time>1){ghost.draw();seen++;if(ghost.root.position.distanceTo(at(run.s,run.offset,.03+run.y))>2)off++}
   if(i===700){const own=run.offset,sign=()=>{draw();draw();return ghost.sign.material.opacity};thin=sign();run.offset+=own>0?-2.6:2.6;clear=sign();run.offset=own}
  });
  check(seen>10&&off<seen*.05,'the ghost of the same ride is elsewhere '+off+' of '+seen+' times');
  check(thin<.2&&clear>.9,'the ghost shows for '+thin+' in the car and '+clear+' beside it');
  check(mode==='finish'&&same.time===fast.time&&says().startsWith('DEAD HEAT')&&says().includes('As fast as '+evil),'the same ride: '+says());
  // Slower: it is ahead, with its sign.
  let gap='',sign=0,goal='';
  lap(i=>{if(i===900){draw();draw();gap=$('lineDelta').textContent;sign=ghost.sign.visible;goal=$('record').textContent}return lazy(250)(i)});
  check(gap.startsWith(evil+' +')&&!$('lineDelta').hidden&&sign&&goal.startsWith('Beat '),'behind: '+gap+', sign '+sign+', '+goal);
  check(says().startsWith('NOT YET')&&/ s behind <b>/.test(says())&&says().includes(clock(challenge.line.time))&&!$('notice').style.color&&$('shareTime').textContent==='SEND BACK','lost: '+says());
  check([...$('notice').querySelectorAll('.sectors em')].some(e=>e.classList.contains('lost')),'no sector was lost');
  opens(dare(slow,'Vega'));lap();
  check(says().startsWith('YOU WIN')&&says().includes('faster than Vega')&&$('notice').style.color,'won: '+says());
  // It was a time trial like any other.
  check(soraBoard.best()===Math.round(fast.time*100)/100&&soraBoard.load(soraBoard.board()).length===5,'the board: '+soraBoard.load(soraBoard.board()).map(s=>s.time));
  // Nobody else has a ghost with a name.
  opens('');box.checked=true;lap(i=>{if(i===900){draw();draw();gap=$('lineDelta').textContent;sign=ghost.sign.visible}return lazy(250)(i)});
  check(gap.startsWith('PB ')&&!sign&&$('shareTime').textContent==='CHALLENGE'&&$('lineDelta').className==='','the own ghost: '+gap)
 }finally{box.checked=was}
}));
soraTest('the ride of a friend can be watched before the race',({check})=>befriend(()=>{
 check(!$('peek').checkVisibility(),'a ride to watch without a friend');
 if(!plainRide())return;
 const ride=lap(lazy(120));
 opens('?world='+world.id+'#ride='+challenge.write({...ride.tape,time:Math.round(ride.time*100),name:'Dash',look:[challenge.mark('crimson'),0,0]}));
 const before=wholeStore();
 $('peek').click();check(replay.on&&replay.at===0&&mode==='drive'&&!$('replay').hidden,'it does not begin');
 replay.skip(2000);replay.show();check(!ghost.root.visible&&!ghost.sign.visible,'the ghost drives beside itself');
 replay.skip(1e6);check(abs(run.time-ride.time)<1e-9,'it ends at '+run.time);
 $('replayClose').click();
 check(!replay.on&&mode==='ready'&&!run.time&&!run.s&&document.body.dataset.state==='ready'&&$('replay').hidden&&$('peek').checkVisibility()&&wholeStore()===before,'it leaves the page in '+mode);
 const own=lap();check(mode==='finish'&&own.tape!==ride.tape&&own.time<ride.time,'no ride after it')
}));
soraTest('the window makes a link of this ride or of the best, and opens one',({check})=>befriend(async()=>{
 const seen=()=>$('friendsBtn').checkVisibility();
 check(seen()===plainRide()||world.round||world.episode,'the button stands '+seen());
 if(!plainRide())return;
 for(const k of Object.keys(localStorage))if(k.includes(world.board)||k==='sora-rider')localStorage.removeItem(k);
 $('friendsBtn').click();check($('friends').open&&$('send').hidden&&!$('sendNone').hidden,'without a ride');$('friends').close();
 const best=lap();while(after(.05));lap(lazy(200));while(after(.05));draw();const now=run.time;
 check($('shareTime').checkVisibility()&&$('shareTime').textContent==='CHALLENGE','no way to send it');$('shareTime').click();
 const choice=[...$('sendRides').children],time=()=>$('sendTime').textContent;
 check($('friends').open&&choice.map(b=>b.textContent).join()==='THIS RIDE,BEST RIDE'&&time()===clock(now)&&$('sendWhat').textContent.includes(model.name),'the rides: '+choice.map(b=>b.textContent)+' '+time());
 let sent='',went='',asked='';
 Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{sent=t}}});challenge.go=q=>{went=q};
 const press=async()=>{$('sendGo').click();for(let i=0;i<9;i++)await null;return challenge.find(sent)};
 $('sendName').value='  Marin ';let got=await press();
 check(got?.road===world&&got.ride.time===Math.round(now*100)&&got.ride.name==='Marin'&&got.ride.car===model.id&&JSON.stringify(got.ride.keys)===JSON.stringify(replay.tape.keys)&&$('sendGo').textContent.startsWith('COPIED'),'sent '+sent.slice(0,90));
 check(soraBoard.player==='Marin','the name is not kept');
 $('sendRides').lastElementChild.click();check(time()===clock(best.time)&&$('sendGo').textContent.startsWith('COPY'),'the best ride');
 got=await press();check(got.ride.time===Math.round(best.time*100)&&JSON.stringify(got.ride.keys)===JSON.stringify(best.tape.keys),'the best ride is another');
 // Without a clipboard the browser shows the link.
 Object.defineProperty(navigator,'clipboard',{configurable:true,value:undefined});window.prompt=(_,t)=>{asked=t};await press();check(asked===sent,'no link without a clipboard');
 // One that came in. A half one says so.
 const put=t=>{$('openLink').value=t;$('openLink').dispatchEvent(new Event('input'))};
 put('hello');check(!went&&$('openHint').textContent&&$('friends').open,'took hello for a link');put('');check(!$('openHint').textContent,'complains about nothing');
 put('look: '+sent.slice(0,-30));check(!went&&$('openHint').textContent,'took half a link');
 put('look: '+sent+' !');check(went===got.query&&!$('friends').open,'went to '+went)
}));
soraTest('a link that does not work says why, and leads on',({check})=>befriend(()=>{
 if(!plainRide())return;
 let went='';challenge.go=q=>{went=q};
 opens('?world='+world.id+'#ride=abcdefghijkl');
 check(challenge.on&&!challenge.line&&$('notice').textContent.includes('BROKEN')&&!$('peek').checkVisibility(),'a broken link: '+$('notice').textContent);
 $('start').click();check(went==='?world='+world.id&&mode==='ready','it leads to '+went);
 // A road that the career has yet to open: the page stands on another.
 const closed=Object.values(worlds).find(w=>w.after&&w!==world);if(!closed)return;
 opens('?world='+closed.id+'#ride='+challenge.write({car:'coupe',time:12000,name:'Riko',look:[0,0,0],keys:[1,100]}));
 check(!challenge.line&&$('notice').textContent.includes(closed.name+' IS STILL CLOSED')&&$('notice').textContent.startsWith('Riko'),'a closed road: '+$('notice').textContent);
 went='';$('start').click();check(went==='?career','it leads to '+went)
}));
soraTest('friend: a link sent long ago still works, in a car and with parts the player never had',({check})=>{
 if(!challenge.ride)return;
 const {ride,line}=challenge;
 check(line&&line.name==='Noor <b>&'&&['noor','gold','ice'].join()===Object.values(line.look).map(x=>x.id).join(),'the link of integration.test.py is broken, and with it every link out there: see AGENTS.md');
 check(model.id===ride.car&&!wallet.owns(ride.car),'drives the '+model.id);
 check(ride.parts&&JSON.stringify(wallet.parts(ride.car))===JSON.stringify(ride.parts)&&soraBoard.tuned&&soraBoard.board().endsWith('-tuned'),'without the parts');
 check(localStorage.getItem('sora-car')!==ride.car,'the car stays');
 lap();check(mode==='finish'&&/^(YOU WIN|NOT YET|DEAD HEAT)/.test($('notice').textContent),'the race ended in '+mode);
 check(JSON.stringify(replay.tape.parts)===JSON.stringify(ride.parts)&&soraBoard.best()>0,'its own tape has other parts')
});
