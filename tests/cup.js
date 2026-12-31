// The championship (cups.js, cup.js, podium.js): what is kept of a cup, its points, and,
// on the page of a round (?cup=sora), a whole last round up to the prize-giving.
const inCups=fn=>{const was=localStorage.getItem('sora-cups');try{localStorage.removeItem('sora-cups');return fn()}finally{if(was===null)localStorage.removeItem('sora-cups');else localStorage.setItem('sora-cups',was)}};
soraTest('cups count points and break ties',({check})=>{
 const order=results=>cups.standings(results).map(r=>r.i).join(''),of=(results,i)=>cups.standings(results).find(r=>r.i===i);
 check(order([])==='012345'&&of([],3).points===0,'before the first round');
 check(order([[6,5,4,3,2,1]])==='543210'&&of([[6,5,4,3,2,1]],5).points===10,'after one round');
 // 0 and 1 have 11 points each, but 0 has won once.
 const won=[[1,3,2,4,5,6],[6,4,1,2,3,5],[6,4,1,2,3,5]];
 check(of(won,0).points===12&&of(won,1).points===11,'points '+of(won,0).points+', '+of(won,1).points);
 const tie=[[1,2,3,4,5,6],[2,1,3,4,5,6]];
 check(of(tie,0).points===of(tie,1).points&&of(tie,1).place===1&&of(tie,0).place===2,'a tie goes to who did better last');
 // Equal points: one win and a last place against two middling ones.
 const wins=[[1,2,3,4,5,6],[6,3,1,2,4,5]];
 check(of(wins,0).points===11&&of(wins,1).points===12,'sums');
 for(const c of cups.list)check(c.rounds.length===cups.ROUNDS&&c.rounds.every(r=>worlds[r.road]&&cupPictures[r.picture])&&shop.paint.some(p=>p.id===c.paint&&p.cup===c.id)&&pay.cup[c.level]&&rivals.levels[c.level],c.id+' lacks something');
 for(const c of cups.list)for(const w of Object.values(worlds).filter(w=>!w.hidden)){
  // A road that is still shut for who hasn't played the career is in no cup.
  check(c.rounds.filter(r=>r.road===w.id).length===(w.after?0:2),c.id+' has '+w.id+' '+c.rounds.filter(r=>r.road===w.id).length+' times');
  check(pay.tour[c.level].length===6&&pay.tour[c.level].every((n,i,a)=>n>0&&(!i||n<a[i-1])),'tour prizes')
 }
 // A look may change the light and the weather, never the road or the race.
 for(const looks of Object.values(cups.looks))for(const [name,look] of Object.entries(looks))check(Object.keys(look).every(k=>['about','light','rain','thunder','mist'].includes(k)),name+' changes '+Object.keys(look))
});
soraTest('cups keep every round once, whatever is stored',({check})=>{
 inCups(()=>{
  const results=[[1,2,3,4,5,6],[2,1,3,4,5,6]],put=x=>localStorage.setItem('sora-cups',typeof x==='string'?x:JSON.stringify(x));
  const {number}=cups.start('coast');
  check(cups.start('coast').number===number&&cups.start('summit').number===number+1,'a cup that is on starts again');
  check(cups.record('coast',number,0,results[0])&&!cups.record('coast',number,0,results[1])&&cups.on('coast').results.length===1,'a round counted twice');
  check(!cups.record('coast',number+5,1,results[1])&&!cups.record('coast',number,1,[1,1,3,4,5,6])&&!cups.record('sora',number,0,results[0]),'a round of another cup, or no result');
  const pick=q=>cups.pick(new URLSearchParams(q));
  const now=pick('cup=coast');check(now.round.index===1&&now.id==='sunset'&&!now.mirrored&&now.board===worlds.sunset.board,'the next round is '+now.round.index);
  check(!pick('cup=sora')&&!pick('cup=none')&&!pick('cup=coast&practice=1')&&!pick(''),'a page without a cup');
  for(let i=1;i<cups.ROUNDS;i++)check(cups.record('coast',number,i,[2,3,4,5,6,1]),'round '+(i+1));
  check(!cups.on('coast')&&cups.best('coast')===1&&cups.on('summit'),'the end of a cup');
  const again=cups.start('coast');check(again.number>number&&!again.results.length,'the same cup again');
  for(let i=0;i<cups.ROUNDS;i++)cups.record('coast',again.number,i,results[0]);check(cups.best('coast')===1,'a worse cup took the best place');
  for(const junk of ['','null','7','[]','{"on":5,"best":[]}','{"on":{"coast":{"number":"x","results":[]}}}','{"on":{"coast":{"number":2,"results":[[1,2]]}},"best":{"coast":9},"count":-1}','{"on":{"coast":{"number":2,"results":[[1,2,3,4,5,6],[1,2,3,4,5,6],[1,2,3,4,5,6],[1,2,3,4,5,6]]}}}']){
   put(junk);check(!cups.on('coast')&&!cups.best('coast')&&cups.start('coast').number>0,'stored '+junk)
  }
  put({on:{},best:{sora:2},count:3,later:'kept'});cups.start('sora');check(JSON.parse(localStorage.getItem('sora-cups')).later==='kept'&&cups.best('sora')===2,'something of a later version got lost')
  put({on:{moon:{number:9}},best:{moon:1}});cups.start('coast');const later=JSON.parse(localStorage.getItem('sora-cups'));check(later.on.moon.number===9&&later.best.moon===1,'a cup of a later version got lost');
  // A full store: this page goes on by itself, and takes nothing from another tab after it.
  localStorage.removeItem('sora-cups');const mine=cups.start('coast').number,full=Storage.prototype.setItem;
  try{Storage.prototype.setItem=()=>{throw Error('full')};check(cups.record('coast',mine,0,results[0])&&!cups.saved&&cups.on('coast').results.length===1,'a round that could not be stored')}finally{Storage.prototype.setItem=full}
  put({on:{coast:{number:mine,results:[]},summit:{number:mine+1,results:[results[1]]}},best:{sora:1},count:mine+1});
  check(cups.on('coast').results.length===1&&cups.on('summit').results.length===1&&cups.best('sora')===1,'two tabs');
  cups.drop('coast');check(!cups.on('coast')&&cups.saved&&cups.best('sora')===1&&cups.on('summit'),'stored again');
  // Going on with a cup stores what could not be stored before, and loses no round.
  try{Storage.prototype.setItem=()=>{throw Error('full')};cups.start('sora');check(!cups.saved,'stored in a full store')}finally{Storage.prototype.setItem=full}
  check(cups.start('summit').results.length===1&&cups.saved&&JSON.parse(localStorage.getItem('sora-cups')).on.summit.results.length===1,'a cup that goes on after that')
 })
});
soraTest('cups are chosen on a page of their own',({check})=>{
 if(practice||world.round){check($('raceBtn').hidden&&(!practice||$('cupBtn').hidden),'buttons that lead nowhere');return}
 const go=cup.go;let to='';cup.go=url=>to=url;
 try{inCups(()=>{
  $('cupBtn').click();const cards=[...document.querySelectorAll('#cup .cups section')],button=(id,cls='.go')=>document.querySelector('#cup .'+id+' '+cls);
  check($('cup').open&&cards.length===3&&document.querySelectorAll('#cup .round img').length===18,'the choice of cups');
  // The game rests under the menu.
  $('cup').dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true}));check(mode==='ready','the ride started under the menu');
  button('summit').click();check(to==='?cup=summit'&&cups.on('summit')&&!cups.on('coast'),'started '+to);
  const {number}=cups.on('summit');cups.record('summit',number,0,[1,2,3,4,5,6]);cup.show('menu');
  check(button('summit').textContent.includes('ROUND 2')&&button('coast','.again').hidden&&button('summit','.now'),'a cup that is on');
  button('summit','.again').click();check(cups.on('summit').number===number,'one press threw the points away');
  button('summit','.again').click();check(cups.on('summit').number>number&&!cups.on('summit').results.length,'starting over');
  $('cupClose').click();check(!$('cup').open&&!document.body.hasAttribute('data-cup')&&cup.finish([]).length===0&&!cup.done,'closed')
 })}finally{cup.go=go}
});
soraTest('cup paints are won, not bought',({check})=>{
 const was=localStorage.getItem('sora-garage');
 try{
  localStorage.removeItem('sora-garage');wallet.earn(1e6);const {money}=wallet;
  check(!wallet.buy('paint','sora','coupe')&&!wallet.has('paint','sora')&&wallet.money===money,'bought a prize');
  check(!wallet.award('paint','coral')&&!wallet.award('paint','none')&&!wallet.has('paint','coral'),'won what is for sale');
  check(wallet.award('paint','sora')&&!wallet.award('paint','sora')&&wallet.has('paint','sora')&&wallet.wear('paint','sora','coupe')&&wallet.look('coupe').paint.id==='sora','a prize that was won')
 }finally{if(was===null)localStorage.removeItem('sora-garage');else localStorage.setItem('sora-garage',was);dress()}
});
soraTest('cup rounds steer as the page shows them, on the same race',({check})=>{
 if(!world.round)return;
 check(race.level===world.round.cup.level&&$('start').textContent.includes('ROUND 4')&&$('sectorLabel').textContent==='SORA CUP · ROUND 4 OF 4','the page of a round');
 check(world.mirrored&&getComputedStyle(renderer.domElement).transform==='matrix(-1, 0, 0, 1, 0, 0)'&&getComputedStyle($('shade')).transform==='none','only the picture is turned');
 toggle();for(let i=0;i<300;i++){keys.KeyW=true;step(.01)}
 // Right is where the page shows it: to the left of the road that lies turned over.
 const from=run.offset;for(let i=0;i<60;i++){Object.assign(keys,{KeyW:true,KeyD:true});step(.01)}
 check(run.offset<from-.2,'right went from '+from+' to '+run.offset);
 // As often as it is started, it is one race; it is no other than the plain one.
 const field=()=>JSON.stringify(rivals.field.map(r=>[r.d.s,r.d.offset,r.bends]));
 reset();const grid=field();reset();check(field()===grid,'a restart changed the round');
 rivals.reset(world.round.cup.level,world.round.number*4+world.round.index,model.id);check(field()===grid,'another race than its number says')
});
soraTest('cup light keeps a full race within 800,000 triangles on MEDIUM',({check})=>{
 if(practice||world.round||!cups.looks[world.id])return;
 // Where the light comes from decides how much throws a shadow.
 const was=graphics.chosen,own=[...moments];
 try{
  graphics.choose(1);race.choose(2);reset();change('ready');toggle();for(let i=0;i<300;i++)step(.01);
  for(const [name,{light}] of Object.entries(cups.looks[world.id])){
   moments.splice(0,moments.length,...light.map(([from,over,sky])=>({from,over,sky:flatSky(sky)})));
   for(const s of world.id==='tokyo'?[320,560,1940,2480,2720,4040,5848,7840,8040,8130,8940]:world.id==='sunrise'?[140,165,800,5040,6880,7040,7080,7200,7214,7280,8840]:[80,2930,3014,3520,3860,4200,6310,6320,6880,7320,8570]){
    run.s=s;rivals.field.forEach((r,i)=>Object.assign(r.d,{s:s+8+i*14,offset:i%2?3:-3,y:0,air:false}));
    const {calls,triangles}=frameCost();check(calls<=350&&triangles<=8e5,name+': '+calls+' draw calls and '+triangles+' triangles at '+s)
   }
  }
 }finally{moments.splice(0,moments.length,...own);race.choose(0);graphics.choose(was);reset();change('ready')}
});
soraTest('cup rounds stay within 350 draw calls and 800,000 triangles on MEDIUM',({check})=>{
 if(!world.round)return;
 const was=graphics.chosen;
 try{
  graphics.choose(1);toggle();for(let i=0;i<300;i++)step(.01);
  for(const s of [500,1900,2480,3860,4400,5900,6310,7600,8300]){
   run.s=s;rivals.field.forEach((r,i)=>Object.assign(r.d,{s:s+8+i*14,offset:i%2?3:-3,y:0,air:false}));
   const {calls,triangles}=frameCost();check(calls<=350&&triangles<=8e5,calls+' draw calls and '+triangles+' triangles at '+s)
  }
 }finally{graphics.choose(was)}
});
soraTest('cup round that another tab started over does not count in the new one',({check})=>{
 if(!world.round)return;
 const kept=localStorage.getItem('sora-cups'),{cup:{id},number,index}=world.round;
 try{
  cups.drop(id);cups.start(id);
  check(!cups.record(id,number,index,[1,2,3,4,5,6])&&!cups.on(id).results.length,'a round of the old cup counted in the new one')
 }finally{localStorage.setItem('sora-cups',kept)}
});
soraTest('cup and prize-giving: the last round from start to paint',({check,sim})=>{
 if(!world.round)return;
 const go=cup.go,was=graphics.chosen;let to='';cup.go=url=>to=url;
 try{
  graphics.choose(1);const {money}=wallet;toggle();
  for(let i=0;i<40000&&mode==='drive';i++){soraKeys({nitro:true,dodge:null});if(world.mirrored)[keys.KeyA,keys.KeyD]=[keys.KeyD,keys.KeyA];step(.01)}
  check(mode==='finish'&&!run.wrecks,'the round ended in '+mode+' with '+run.wrecks+' crashes');
  const {done}=cup,place=race.order().indexOf(null)+1;
  check(done.last&&done.place===1&&done.results[3][5]===place,'the cup ended at '+done.place);
  check(!cups.on('sora')&&cups.best('sora')===1,'it is kept');
  check(wallet.has('paint','sora')&&wallet.money===money+purse.total&&purse.lines.some(([what,n])=>what==='SORA CUP 1ST'&&n===80000),'the prize: '+JSON.stringify(purse.lines));
  check(!Object.keys(localStorage).some(k=>k.startsWith('sora-ranked-v'+RANKED_VERSION)&&JSON.parse(localStorage[k]).length),'a round was ranked');
  relived(check,'the round');
  // From here nothing drives this round again.
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR'}));check($('cup').open&&cup.page==='standings'&&mode==='finish'&&document.querySelectorAll('#cup .table li').length===6,'the standings');
  $('cupGo').click();check(podium.open&&cup.page==='podium'&&car.parent!==scene,'the prize-giving');
  podium.time=9;renderer.info.autoReset=false;renderer.info.reset();podium.draw();const {calls,triangles}=renderer.info.render;renderer.info.autoReset=true;
  check(calls<=350&&triangles<=8e5,'prize-giving: '+calls+' draw calls and '+triangles+' triangles');
  $('cupGarage').click();check(showroom.open&&!podium.open&&!$('cup').open&&car.parent!==scene,'from the podium into the garage');
  showroom.turnTo('paint');check(!$('garageShelf').querySelector('[data-id=sora] small').textContent&&$('garageShelf').querySelector('[data-id=coast] small').textContent==='CUP','the paint on the shelf');
  shutGarage();check(car.parent===scene&&sky.parent===scene&&water.parent===scene&&sun.parent===scene,'the ride lost something to the podium');
  cup.show('podium');cup.show('menu');check(car.parent===scene&&!podium.open,'back from the podium');
  $('cupClose').click();$('start').click();check(cup.page==='standings','start after the cup');$('cupClose').click()
 }finally{cup.go=go;graphics.choose(was)}
});
soraTest('cup saves resume the right calendar, including both visits to Tokyo',({check})=>{
 inCups(()=>{
  for(const c of cups.list){
   const q=new URLSearchParams('cup='+c.id),win=[2,3,4,5,6,1];
   localStorage.setItem('sora-cups',JSON.stringify({on:{[c.id]:{number:8,results:[win,win]}},count:8}));
   const old=cups.pick(q);
   check(old.round.cup.rounds.length===4&&old.id!=='tokyo'&&old.round.index===2,'lost original round');
   for(let i=2;i<4;i++)check(cups.record(c.id,8,i,win),'old finish');
   const {number}=cups.start(c.id);
   for(const [i,r] of c.rounds.entries()){
    const w=cups.pick(q);
    check(w.round.number===number&&w.round.index===i&&w.id===r.road&&w.mirrored===r.mirrored&&w.board===worlds[r.road].board,'resuming '+c.id+' '+i);
    check(cups.record(c.id,number,i,win)&&!cups.record(c.id,number,i,win),'double finish')
   }
   check(!cups.pick(q)&&cups.best(c.id)===1,'tour did not finish')
  }
 })
});
