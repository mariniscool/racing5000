// Money and the garage (money.js, showroom.js): what a ride earns, what it buys, and that a car with parts leaves the times of a stock one alone.
const PURSE='sora-garage',inGarage=(s,fn)=>keepStorage([PURSE,'sora-car'],()=>{
 try{localStorage.setItem(PURSE,typeof s==='string'?s:JSON.stringify({scale:10,...s}));takeCar('coupe');reset();change('ready');fn()}
 finally{if($('garage').open)shutGarage();localStorage.removeItem(PURSE);takeCar('coupe');reset();change('ready');clearInput()}
});
// The close event of a dialog comes later by itself; a test can't wait for it.
const shutGarage=()=>{$('garage').close();$('garage').dispatchEvent(new Event('close'))};
const onShelf=id=>$('garageShelf').querySelector('[data-id='+id+']');

soraTest('the garage survives whatever is stored, and a full or forbidden storage',({check})=>{
 for(const raw of ['','null','7','[]','{"money":"rich"}','{"money":-5,"cars":7,"paint":{},"looks":[1],"parts":{"coupe":{"engine":99,"nitro":-1,"tyres":"x"}},"stock":{}}','{"looks":{"coupe":{"paint":"chrome","neon":4}}}','{nonsense'])
  inGarage(raw,()=>{
   check(Number.isInteger(wallet.money)&&wallet.money>=0,'money '+wallet.money+' from '+raw);
   check(wallet.owns('coupe')&&!wallet.owns('hyper')&&!wallet.owns('nonsense'),'cars from '+raw);
   check(garage.every(c=>['paint','rims','neon'].every(k=>wallet.look(c.id)[k]===shop[k][0])),'wears what was never bought: '+raw);
   check(['engine','nitro','tyres','drift'].every(p=>[0,1,2,3].includes(wallet.level('coupe',p))),'parts from '+raw);
   wallet.earn(9e4);check(wallet.buyCar('hatch')&&wallet.upgrade('hatch','engine')&&wallet.buy('paint','coral','hatch')&&wallet.look('hatch').paint.id==='coral','nothing for sale after '+raw)
  });
 inGarage({money:0},()=>{
  const real=Storage.prototype.setItem;
  try{Storage.prototype.setItem=()=>{throw Error('full')};wallet.earn(30000);check(wallet.money===30000&&!wallet.saved&&wallet.buyCar('hatch')&&wallet.owns('hatch')&&wallet.money===2000,'lost in this session: '+wallet.money)}
  finally{Storage.prototype.setItem=real}
  wallet.earn(1);check(wallet.saved&&JSON.parse(localStorage.getItem(PURSE)).money===2001,'not stored once there is room again')
 });
 // From when every amount was ten times as small: grows along, once.
 inGarage('{"money":2600,"cars":["hatch"]}',()=>{
  check(wallet.money===26000&&wallet.owns('hatch'),'the first garage: '+wallet.money);
  const real=Storage.prototype.setItem;
  try{Storage.prototype.setItem=()=>{throw Error('full')};wallet.earn(1);check(wallet.money===26001,'with a full storage: '+wallet.money)}finally{Storage.prototype.setItem=real}
  wallet.earn(1);wallet.earn(1);check(wallet.money===26003,'grew twice: '+wallet.money)
 })
});
soraTest('money only buys what it can pay, once',({check})=>inGarage({money:28000},()=>{
 check(!wallet.buyCar('rally')&&!wallet.buyCar('coupe')&&!wallet.buyCar('nonsense')&&wallet.money===28000,'sold too much');
 check(wallet.buyCar('hatch')&&wallet.money===0&&!wallet.buyCar('hatch')&&!wallet.buy('paint','coral','hatch')&&!wallet.upgrade('hatch','engine'),'the hatchback');
 wallet.earn(31000+2000);
 check(!wallet.wear('paint','coral','hatch')&&wallet.buy('paint','coral','hatch')&&!wallet.buy('paint','coral','coupe')&&wallet.wear('paint','coral','coupe')&&wallet.money===31000,'paint counts for every car');
 for(let n=0;n<3;n++)check(wallet.price('hatch','tyres')===shop.levels[n]&&wallet.upgrade('hatch','tyres')&&wallet.level('hatch','tyres')===n+1,'level '+(n+1));
 check(!wallet.price('hatch','tyres')&&!wallet.upgrade('hatch','tyres')&&!wallet.upgrade('hatch','nonsense')&&wallet.money===0,'a fourth level');
 check(wallet.parts('hatch').tyres===3&&wallet.parts('coupe')===null,'the parts are in another car');
 wallet.tune('hatch',false);check(wallet.parts('hatch')===null&&wallet.level('hatch','tyres')===3,'parts off');
 // Another tab spent it meanwhile.
 wallet.earn(2700);localStorage.setItem(PURSE,JSON.stringify({...JSON.parse(localStorage.getItem(PURSE)),money:10}));check(!wallet.buy('paint','sun','hatch')&&wallet.money===10,'spent money of another tab');
 check(Object.keys(shop.cars).join()===garage.map(c=>c.id).join()&&shop.parts.length===4,'a car without a price')
}));
soraTest('a drift pays for its length and its end, at once, and practice pays nothing',({check})=>inGarage({money:0},()=>{
 const drift=(metres,end)=>{purse.step({drifting:true,slip:.5},false,0,0);purse.step({drifting:true,slip:.5},true,0,metres);purse.step({boosts:0,chain:0,impact:0,carved:true,...end},true,0,1);return purse.last};
 purse.start(true);
 check(drift(100,{boosts:1,grade:'PERFECT',chain:1})===1100&&wallet.money===1100,'a perfect one: '+purse.last);
 check(drift(100,{boosts:1,grade:'GREAT',chain:9})===1700&&drift(100,{boosts:1,grade:'GOOD'})===700,'a chain counts three times at most');
 check(drift(40)===200&&!drift(100,{impact:1})&&!drift(100,{carved:false}),'without nitro, into the rail and on a straight');
 check(purse.drifts===3700&&wallet.money===3700,'the sum '+purse.drifts);
 purse.finish([['SILVER',900],['NOTHING',0]]);check(wallet.money===4600&&purse.total===4600&&purse.lines.length===2,'the finish: '+purse.lines);
 purse.finish([['AGAIN',900]]);check(!drift(100)||wallet.money===4600,'paid twice');
 // The game itself: a real ride of 20 s and its finish.
 reset();const before=wallet.money;toggle();
 for(let i=0;i<2000&&mode==='drive';i++){soraKeys({nitro:true});step(.01)}
 const pays=!practice&&!world.hidden;
 check(pays?purse.drifts>0&&wallet.money===before+purse.drifts:wallet.money===before,'after 20 s: '+(wallet.money-before));
 if(!pays){if(mode==='drive'){run.s=practiceEnd-.1;run.speed=40;step(.01)}check(mode==='finish'&&wallet.money===before&&!$('notice').querySelector('.payout'),'paid for practice');return}
 draw();check($('earned').textContent==='+'+dollars(purse.drifts),'beside the clock: '+$('earned').textContent)
}));
soraTest('what was earned or bought stays, whatever comes after',({check})=>{
 // The daily goal counts at once, so a crash further on can't take it away.
 if(!practice&&!world.hidden){
  const k=soraBoard.key(soraBoard.board());
  keepStorage([k+'-sectors',k+'-daily'],()=>inGarage({money:0},()=>{
   localStorage.setItem(k+'-sectors',JSON.stringify(sectorStarts.map(()=>50)));localStorage.setItem(k+'-daily',JSON.stringify([goalDay(),49,false]));
   reset();for(let i=1;i<=sectorStarts.length;i++)soraBoard.progress({s:sectorStarts[i]??total,time:40*i});
   check(wallet.money===pay.daily&&purse.total===pay.daily,'the daily goal pays '+wallet.money);
   reset();check(wallet.money===pay.daily&&!purse.total,'after a restart');
   // A drift over the line counts for its length.
   purse.step({drifting:true,slip:.5},false,0,0);purse.step({drifting:true,slip:.5},true,0,100);purse.finish([],{drifting:true,carved:true,impact:0});
   check(purse.total===500&&wallet.money===pay.daily+500,'a drift over the line: '+purse.total)
  }))
 }
 // This tab couldn't store for a while; another one bought a car meanwhile.
 inGarage({money:9000},()=>{
  const real=Storage.prototype.setItem;
  try{Storage.prototype.setItem=()=>{throw Error('full')};wallet.earn(100)}finally{Storage.prototype.setItem=real}
  $('garageBtn').click();check($('garageHint').textContent.includes('saves nothing'),'says nothing about it: '+$('garageHint').textContent);shutGarage();
  localStorage.setItem(PURSE,'{"money":0,"cars":["rally"],"parts":{"rally":{"nitro":2}}}');
  wallet.earn(1);check(wallet.owns('rally')&&wallet.level('rally','nitro')===2&&wallet.money===101&&wallet.saved,'the other tab lost its car, or got its money back: '+wallet.money);
  // Cleared by the player to make room: this tab still has it all.
  try{Storage.prototype.setItem=()=>{throw Error('full')};wallet.earn(50)}finally{Storage.prototype.setItem=real}
  localStorage.removeItem(PURSE);check(wallet.money===151&&wallet.owns('rally'),'lost with the storage: '+wallet.money);wallet.earn(1);check(wallet.money===152&&wallet.saved,'stored again: '+wallet.money)
 })
});
soraTest('the garage opens after a crash, in a test drive and from the keyboard',({check})=>inGarage({money:5000,cars:['hatch']},()=>{
 const painted=()=>{let n=0;car.traverse(o=>{if(o.material===teal)n++});return n},whole=painted();
 toggle();crashFX.begin('car',40);crashFX.advance(.3);crashFX.animate(run);crashReason='car';change('crash');
 check(!painted(),'no scorch');$('garageBtn').click();check(painted()===whole,'a burnt car on the turntable');
 // A picture on the shelf follows the paint.
 for(let i=0;i<6;i++)showroom.frame(performance.now()+20*i);
 const before=showroom.pictures.get('coupe');showroom.turnTo('paint');onShelf('sun').click();$('garageGo').click();showroom.frame(performance.now()+200);
 check(showroom.pictures.get('coupe')&&showroom.pictures.get('coupe')!==before,'the old colour on the shelf');
 // The focus stays on a part that got too dear.
 wallet.earn(1200);showroom.turnTo('parts');onShelf('engine').focus();onShelf('engine').click();
 check(document.activeElement===onShelf('engine')&&onShelf('engine').getAttribute('aria-disabled')==='true','the focus went to '+document.activeElement.tagName);
 const {money}=wallet;onShelf('engine').click();check(wallet.money===money&&wallet.level('coupe','engine')===1,'bought what is too dear');
 shutGarage();check(mode==='ready'&&run.tune!==handling.coupe,'after the crash: '+mode);
 // Trying the rally car: a look into the garage neither ends that nor forgets the own car.
 takeCar('hatch');model=garage.find(c=>c.id==='rally');for(const refit of refits)refit();reset();
 $('garageBtn').click();shutGarage();
 check(practice?model.id==='rally':model.id==='coupe','now in the '+model.id);
 check(run.car===model.id&&run.tune===(wallet.parts(model.id)?run.tune:handling[model.id]),'looks like the '+model.id+', drives like the '+run.car);
 if(practice)check(localStorage.getItem('sora-car')==='hatch','forgot the own car')
}));
soraTest('a finish pays by medal, record and place, and says what is next',({check})=>{
 if(practice||world.hidden)return;
 const k=soraBoard.key(soraBoard.board());
 keepStorage([k,k+'-sectors',k+'-daily',k+'-line'],()=>inGarage({money:0},()=>{
  const ride=time=>{const from=wallet.money;reset();change('ready');toggle();run.time=time;run.s=practiceEnd-.1;run.speed=40;keys.KeyW=true;for(let i=0;i<300&&mode==='drive';i++)step(.01);check(mode==='finish','no finish');return wallet.money-from};
  // With the daily goal out of reach.
  for(const key of [k,k+'-sectors'])localStorage.removeItem(key);
  localStorage.setItem(k+'-daily',JSON.stringify([goalDay(),.01,false]));
  check(ride(999)===pay.ride[0],'a slow ride');
  const [bronze]=world.medals,more=ride(bronze/100-.05);
  check(more===pay.ride[1]+pay.best,'bronze and a record: '+more);
  const text=$('notice').querySelector('.payout').textContent;
  check(text.includes('+'+dollars(more))&&text.includes('BRONZE $8,000')&&text.includes('NEW RECORD $4,000')&&text.includes('HATCHBACK'),text);
  check($('garageBtn').textContent.includes(dollars(wallet.money)),'the button shows '+$('garageBtn').textContent);
  wallet.earn(9000);ride(999);check($('notice').textContent.includes('YOU CAN BUY THE HATCHBACK')&&$('garageBtn').classList.contains('can'),'enough for a car');
  $('garageBtn').click();onShelf('rally').click();shutGarage();check(mode==='finish'&&$('notice').querySelectorAll('.payout').length===1&&model.id==='coupe','looking at a car wipes the result: '+mode);
  try{
   for(const level of [1,2,3]){race.choose(level);const won=ride(1);check(won===pay.race[level][0],'first on level '+level+': '+won)}
   race.choose(2);reset();change('ready');toggle();for(let i=0;i<300;i++)step(.01);
   const from=wallet.money;for(const r of rivals.field){r.d.s=total-5;r.d.speed=60}for(let i=0;i<50;i++)step(.01);
   run.s=total-.1;run.speed=40;step(.01);
   check(mode==='finish'&&wallet.money-from===pay.race[2][5]&&$('notice').textContent.includes('6TH PLACE $5,000'),'the last in a race: '+(wallet.money-from))
  }finally{race.choose(0)}
 }))
});
soraTest('the garage: look, try on, buy, and leave with a car of your own',({check})=>inGarage({money:30000},()=>{
 const hex=()=>teal.color.getHex(),own=coupe.fit.paint;
 $('garageBtn').click();check(showroom.open&&$('garageShelf').children.length===5,'closed');
 onShelf('rally').click();
 check(model.id==='rally'&&$('garageGo').disabled&&$('garageGo').textContent==='$55,000 TO GO'&&!$('garageTry').hidden&&$('garageTry').href.includes('car=rally'),'a car too dear: '+$('garageGo').textContent);
 shutGarage();
 check(model.id==='coupe'&&run.car==='coupe'&&localStorage.getItem('sora-car')!=='rally','drove off in a car that is not paid');
 check(car.parent===scene&&sky.parent===scene&&sun.parent===scene&&!showroom.open&&!document.body.hasAttribute('data-garage'),'the ride lost something to the garage');
 $('garageBtn').click();showroom.turnTo('paint');onShelf('coral').click();
 check(hex()===0xf0563c&&$('garageGo').textContent.includes('$2,000')&&wallet.money===30000,'trying on');
 showroom.turnTo('rims');check(hex()===own,'the paint on trial stays on another shelf');
 showroom.turnTo('paint');onShelf('coral').click();shutGarage();check(hex()===own,'left with paint that is not paid');
 $('garageBtn').click();showroom.turnTo('paint');onShelf('coral').click();$('garageGo').click();
 check(wallet.money===28000&&hex()===0xf0563c&&showroom.open,'buying paint');
 showroom.turnTo('neon');onShelf('ice').click();$('garageGo').click();
 check(wallet.money===24000&&underglow.parent.visible,'buying neon');
 wallet.earn(4000);showroom.turnTo('cars');onShelf('hatch').click();$('garageGo').click();
 check(wallet.money===0&&wallet.owns('hatch')&&hex()===hatch.fit.paint&&!underglow.parent.visible,'buying a car');
 $('garageGo').click();shutGarage();
 check(model.id==='hatch'&&run.car==='hatch'&&localStorage.getItem('sora-car')==='hatch'&&mode==='ready','the new car stays behind');
 // The neon goes out with a crash and comes back.
 takeCar('coupe');crashFX.begin('car',40);crashFX.advance(.3);crashFX.animate(run);check(!underglow.visible,'neon under a wreck');crashFX.stop();check(underglow.visible&&underglow.parent.visible,'the neon is gone after a crash')
}));
soraTest('parts have times of their own and leave the stock car as it was',({check})=>{
 if(practice)return;
 const stock=world.board,k=soraBoard.key(stock);
 keepStorage([k,k+'-sectors',k+'-daily',k+'-tuned',k+'-tuned-sectors',k+'-tuned-daily'],()=>inGarage({money:5000},()=>{
  for(const key of [k,k+'-tuned'])localStorage.removeItem(key);
  reset();check(run.tune===handling.coupe&&soraBoard.board()===stock&&!soraBoard.tuned,'a stock car on '+soraBoard.board());
  soraBoard.record({time:100,boosts:1});
  $('garageBtn').click();showroom.turnTo('parts');onShelf('engine').click();
  check(wallet.level('coupe','engine')===1&&$('garageTuning').textContent==='PARTS ON','buying a part');shutGarage();
  check(run.tune.top>handling.coupe.top&&soraBoard.board()===stock+'-tuned'&&!soraBoard.best(),'with parts on '+soraBoard.board());
  soraBoard.record({time:90,boosts:1});check(soraBoard.best()===90&&soraBoard.load(stock)[0].time===100,'the times are mixed');
  $('podium').click();const tabs=[...$('kitTabs').children];
  check(!$('kitTabs').hidden&&tabs[1].getAttribute('aria-pressed')==='true'&&$('rankRows').textContent.includes(clock(90)),'the board with parts');
  tabs[0].click();check($('rankRows').textContent.includes(clock(100))&&!$('rankRows').textContent.includes(clock(90)),'the board without');$('raceBoard').close();
  $('garageBtn').click();showroom.turnTo('parts');$('garageTuning').click();shutGarage();
  check(run.tune===handling.coupe&&soraBoard.best()===100,'parts off is not the stock car');
  // The others in a race drive the stock car, whatever is in the player's.
  if(world.hidden)return;
  wallet.tune('coupe',true);try{race.choose(2);reset();check(run.tune!==handling.coupe&&rivals.field.every(r=>r.d.tune===handling.coupe),'the rivals got parts too')}finally{race.choose(0)}
 }))
});
soraTest('the garage draws within budget and gives the ride back as it was',({check})=>inGarage({money:99999},()=>{
 const gl=renderer.getContext(),was=graphics.chosen,w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
 // The clock stands still between the two pictures.
 const see=()=>{draw();draw();const a=new Uint8Array(4*w*h);draw();gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a};
 try{for(const level of practice||world.id!=='test'?[0]:[0,1,2]){
  graphics.choose(level);const before=see();
  $('garageBtn').click();for(let i=0;i<6;i++)showroom.frame(performance.now()+20*i);
  check(showroom.pictures.size===5,'pictures of '+showroom.pictures.size+' cars');
  for(const c of garage)for(const page of ['cars','neon']){
   showroom.turnTo('cars');showroom.choose(c.id);showroom.turnTo(page);
   renderer.info.autoReset=false;renderer.info.reset();showroom.draw();const {calls,triangles}=renderer.info.render;renderer.info.autoReset=true;
   check(calls<=350&&triangles<=800000,c.id+' on level '+level+': '+calls+' draw calls, '+triangles+' triangles')
  }
  const a=new Uint8Array(4);let light=0,n=0;showroom.draw();
  for(let x=.05;x<1;x+=.1)for(let y=.05;y<1;y+=.1){gl.readPixels(x*w|0,y*h|0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,a);light+=a[0]+a[1]+a[2];n+=3}
  check(light/n>30&&light/n<200,'the garage is black or white: '+light/n);
  shutGarage();check(model.id==='coupe','back in the '+model.id);
  const after=see();let off=0;for(let i=0;i<after.length;i++)if(abs(after[i]-before[i])>2)off++;
  check(off<after.length*.0005,'level '+level+': '+off+' of '+after.length+' values changed by a visit')
 }}finally{renderer.info.autoReset=true;graphics.choose(was)}
}));
soraTest('pending garage, discovery and championship writes retry after a tab switch',({check})=>{
 keepStorage(['sora-cups','sora-secrets',PURSE],()=>{
  const put=Storage.prototype.setItem;
  localStorage.removeItem('sora-cups');localStorage.setItem('sora-secrets','[]');secrets.log.forget();
  const money=wallet.money;
  try{
   Storage.prototype.setItem=()=>{throw Error('quota')};
   wallet.earn(700);cups.start('coast');secrets.log.add('pending');
   check(!wallet.saved&&!cups.saved,'missed quota failure')
  }finally{Storage.prototype.setItem=put}
  localStorage.setItem('sora-secrets','["other"]');
  window.dispatchEvent(new Event('pagehide'));
  check(wallet.saved&&wallet.money===money+700&&cups.saved&&cups.on('coast')?.tour,'lost on retry');
  secrets.log.forget();check(secrets.log.has('pending')&&secrets.log.has('other'),'lost discovery')
 })
});
