// Leaderboard and storage regression tests. Each one restores the stored
// boards, the rider name and any Storage stubs it touches.
const goalDay=()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000};
const boardKey=()=>soraBoard.key(world.board);
function keepStorage(keys,fn){
 const saved=keys.map(k=>[k,localStorage.getItem(k)]),{getItem,setItem}=Storage.prototype;
 try{fn()}finally{
  Object.assign(Storage.prototype,{getItem,setItem});
  saved.forEach(([k,v])=>v===null?localStorage.removeItem(k):localStorage.setItem(k,v));
  soraBoard.reset();if($('raceBoard').open)$('raceBoard').close()
 }
}
soraTest('leaderboard malformed entries',({check})=>keepStorage([boardKey()],()=>{
 localStorage.setItem(boardKey(),JSON.stringify([
  {name:{toString:0},time:50,id:'bad'},null,7,'x',
  {name:'<b>x</b>',time:51,boosts:2,id:'ok',splits:[10,'y']},
  {name:'Tekst',time:'52'},{name:'Neg',time:-1},{name:[{toString:0}],time:53,boosts:1.5,splits:{}}]));
 $('podium').click();
 const rows=[...$('rankRows').rows].map(r=>[...r.cells].map(c=>c.textContent));
 check(rows.length===3,'board did not open with a malformed name: '+rows.length+' rows');
 check(rows[1][1]==='<b>x</b>'&&!$('rankRows').querySelector('b'),'name rendered as html');
 check(rows[0][1]==='Player'&&rows[2][3]==='00:53.00'&&rows[2][2]==='–','malformed fields repaired');
 check(soraBoard.best()===50,'best time');
}));
soraTest('leaderboard after failed write',({check})=>keepStorage([boardKey(),'sora-rider'],()=>{
 const input=$('driverName'),{getItem,setItem}=Storage.prototype;
 const fail=()=>{throw new DOMException('vol','QuotaExceededError')};
 const rename=n=>{input.value=n;$('nameForm').onsubmit({preventDefault(){}})};
 $('podium').click();const rider=input.value;$('raceBoard').close();
 localStorage.setItem(boardKey(),JSON.stringify([{name:'Opslag',time:61.5,boosts:3,id:'kept'}]));
 Storage.prototype.setItem=fail;rename('Testrijder');Storage.prototype.setItem=setItem;
 check(soraBoard.best()===61.5,'stored board hidden after a failed write: '+soraBoard.best());
 if(!practice){
  // Without any storage, a result still counts for this session.
  Object.assign(Storage.prototype,{getItem:fail,setItem:fail});
  soraBoard.record({time:60,boosts:1});
  check(soraBoard.best()===60,'session-only result: '+soraBoard.best());
  $('podium').click();
  check($('boardScope').textContent==='This session only'&&$('rankRows').rows.length===1,'session-only board');
  $('raceBoard').close();
  Object.assign(Storage.prototype,{getItem,setItem});
  soraBoard.record({time:999,boosts:0});
  const board=JSON.parse(localStorage.getItem(boardKey()));
  check(board.length===3&&board[0].time===60&&board[1].id==='kept'&&board[1].time===61.5&&board[2].time===999,
   'recovery lost a stored or session result');
 }
 rename(rider);
 check(localStorage.getItem('sora-rider')===rider,'rider name saved again');
}));
soraTest('leaderboard tie keeps holder',({check})=>{
 if(practice)return;
 keepStorage([boardKey()],()=>{
  localStorage.setItem(boardKey(),JSON.stringify([{name:'Houder',time:50,boosts:2,id:'holder'}]));
  soraBoard.reset();soraBoard.record({time:50,boosts:4});
  const board=JSON.parse(localStorage.getItem(boardKey()));
  check(board.length===2&&board[0].id==='holder','tied run took the record');
  const text=soraBoard.summary({time:50,boosts:4});
  check(text.includes('Record matched')&&text.includes('Place 2')&&!text.includes('NEW RECORD'),'tie summary: '+text);
  // The clock's rounding is no faster: these all show 00:50.00.
  for(const time of [49.9999999999988,50.0000000000012]){
   soraBoard.reset();soraBoard.record({time,boosts:1});
   check(soraBoard.load(world.board)[0].id==='holder'&&!/Place 1\D/.test(soraBoard.summary({time,boosts:1})),time+' took the record')
  }
 });
});
soraTest('times from before the overhaul are gone',({check})=>{
 // integration.test.py stores these before the page loads.
 const left=['sora-top10-2600','sora-v2-11000','sora-ranked-v3-11000','sora-ranked-v7-2600-sectors'].filter(k=>localStorage.getItem(k)!==null);
 check(!left.length,'left: '+left);
 check(!!localStorage.getItem('sora-ranked-v8-other')===RANKED_VERSION<9&&localStorage.getItem('sora-ranked-v9-later'),'version 8 goes with version 9, later times stay');
});
soraTest('medal boundaries, live splits and daily bests',({check})=>{
 if(practice){check(!soraBoard.goalText(),'practice target');return}
 if(!sunset)return check(!world.medals===!soraBoard.medal(50),'medals');
 const t=shortRide?[55.13,51.50,50.17,48.82]:[236.67,207.35,201.19,197.97];
 t.forEach((v,i)=>check(soraBoard.medal(v).startsWith(['BRONZE','SILVER','GOLD','SORA'][i]),'tier '+i));
 check(soraBoard.medal(t[3]+.01).includes('0.01 S TO GO'),'next medal');
 const k=boardKey(),today=goalDay()%sectorStarts.length;
 keepStorage([k,k+'-sectors',k+'-daily'],()=>{
  const n=sectorStarts.length,pass=(i,time)=>soraBoard.progress({s:sectorStarts[i]??total,time}),el=$('record');
  localStorage.setItem(k,JSON.stringify([{time:10*n,splits:sectorStarts.map(()=>10)}]));
  localStorage.setItem(k+'-sectors',JSON.stringify(sectorStarts.map(()=>10)));localStorage.removeItem(k+'-daily');
  soraBoard.reset();
  // As fast as the best ride is no lead, whichever way the clock's sum rounds.
  for(let i=1;i<n;i++)pass(i,i*10-2e-12);
  check(!$('timer').style.color,'gold clock without a lead');
  soraBoard.reset();
  for(let i=1;i<=n;i++){
   pass(i,i*9);
   if(i<n)check(el.textContent==='S'+i+' −1.00'+(today===i-1?' · DAILY GOAL ✓':'')&&!el.hidden&&el.className==='split','delta '+el.textContent);
   if(i===1){
    soraBoard.progress({s:sectorStarts[1],time:11.5});
    check(el.textContent==='Best ride  '+clock(10*n)&&!el.hidden&&!el.className&&!el.style.color,'the best time stays away after a split: '+el.textContent)
   }
   if(i===n-1)check(!!$('timer').style.color,'last sector lead')
  }
  soraBoard.record({time:9*n,boosts:2});
  check(soraBoard.summary({time:9*n,boosts:2}).includes('Daily goal ✓'),'the result keeps quiet about the daily goal');
  soraBoard.reset();
  const goal=soraBoard.goalText();
  check(goal.includes(clock(9*n))&&goal.includes('00:09.80 ✓'),'stored target '+goal)
 })
});
soraTest('driven sectors survive a crash, a restart and another tab',({check})=>{
 if(practice||!sunset)return;
 const k=boardKey(),n=sectorStarts.length,stored=()=>JSON.parse(localStorage.getItem(k+'-sectors'));
 keepStorage([k,k+'-sectors',k+'-daily'],()=>{
  for(const key of [k,k+'-sectors',k+'-daily'])localStorage.removeItem(key);
  soraBoard.reset();soraBoard.progress({s:sectorStarts[1],time:12.3000000000004});
  crashing=true;change('crash');crashing=false;reset();change('ready');
  check(stored()[0]===12.3&&stored()[1]===null&&!soraBoard.best(),'after a crash '+stored());
  check(soraBoard.goalText()===(goalDay()%n?'':'DAILY GOAL S1 '+clock(12.05)),'goal after a crash: '+soraBoard.goalText());
  // Another tab drives a faster first sector while this one is on its way.
  localStorage.setItem(k+'-sectors',JSON.stringify([11,...Array(n-1).fill(null)]));
  soraBoard.progress({s:sectorStarts[1],time:12});soraBoard.progress({s:sectorStarts[2],time:25});
  check(stored()[0]===11&&stored()[1]===13,'overwrote the other tab: '+stored());
  // Nor is this ride a record once the other tab has a faster one.
  const ride=time=>{toggle();run.time=time;change('finish')};
  ride(50);localStorage.setItem(k,JSON.stringify([{time:40,id:'tab'}]));ride(45);
  check(!$('notice').style.color&&!$('notice').textContent.includes('RECORD')&&$('record').hidden,'record against an old best time');
  reset();change('ready');
  check($('record').textContent==='Best ride  '+clock(40)&&!$('record').hidden,'best time of the other tab: '+$('record').textContent);
  localStorage.removeItem(k);
  // A goal of 98% counts as it shows: 12.31 meets 12.3088.
  localStorage.setItem(k+'-sectors',JSON.stringify(sectorStarts.map(()=>12.56)));localStorage.removeItem(k+'-daily');
  soraBoard.reset();
  for(let i=1;i<=n;i++)soraBoard.progress({s:sectorStarts[i]??total,time:12.31*i});
  check(JSON.parse(localStorage.getItem(k+'-daily')).join()===[goalDay(),12.31,true].join(),'goal '+localStorage.getItem(k+'-daily'))
 })
});
