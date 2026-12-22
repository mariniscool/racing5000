// Leaderboard and storage regression tests. Each one restores the stored
// boards, the rider name and any Storage stubs it touches.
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
 });
});
soraTest('leaderboard version archive',({check})=>{
 const v3=soraBoard.key(world.board,3),v4=soraBoard.key(world.board,4),top=JSON.stringify([{name:'Oud',time:40,boosts:1,id:'v3run'}]);
 keepStorage([v3,v4],()=>{
  localStorage.setItem(v3,top);localStorage.removeItem(v4);
  const has=(archive,v)=>soraBoard.load(world.board,archive,v).some(s=>s.id==='v3run');
  check(v4==='sora-ranked-v4-'+world.board&&soraBoard.key(world.board)===soraBoard.key(world.board,typeof RANKED_VERSION!=='undefined'?RANKED_VERSION:3),'key');
  check(has(false,3)&&!has(true,3),'v3 record is current under version 3');
  check(!has(false,4)&&has(true,4),'v3 record moved to archive under version 4');
 });
});

soraTest('medal boundaries, live splits and daily bests',({check})=>{
 if(practice){check(!soraBoard.goalText(),'practice target');return}
 if(!sunset)return check(!world.medals===!soraBoard.medal(50),'medals');
 const t=shortRide?[55.13,51.50,50.17,48.82]:[236.67,207.35,201.19,197.97];
 t.forEach((v,i)=>check(soraBoard.medal(v).startsWith(['BRONZE','SILVER','GOLD','SORA'][i]),'tier '+i));
 check(soraBoard.medal(t[3]+.01).includes('0.01 S TO GO'),'next medal');
 const k=boardKey();
 keepStorage([k,k+'-sectors',k+'-daily'],()=>{
  const n=sectorStarts.length;
  localStorage.setItem(k,JSON.stringify([{time:10*n,splits:sectorStarts.map(()=>10)}]));
  localStorage.removeItem(k+'-daily');localStorage.removeItem(k+'-sectors');
  soraBoard.reset();
  for(let i=1;i<=n;i++){
   soraBoard.progress({s:sectorStarts[i]??total,time:i*9});
   if(i===1){
    check($('record').textContent==='S1 −1.00'&&!$('record').hidden,'delta');
    soraBoard.progress({s:sectorStarts[1],time:10.5});check($('record').hidden,'toast timeout')
   }
   if(i===n-1)check(!!$('timer').style.color,'last sector lead')
  }
  soraBoard.record({time:9*n,boosts:2});soraBoard.reset();
  const goal=soraBoard.goalText();
  check(goal.includes(clock(9*n))&&goal.includes('00:09.80 ✓'),'stored target '+goal)
 })
});
