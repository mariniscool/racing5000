// Worlds (worlds.js): what every world has to keep to, also before anyone drives
// it, and the old links to Sunset Pass.
soraTest('every world keeps to the format',({check})=>{
 const all=Object.entries(worlds),even=w=>[...w.crossings.flatMap(c=>c.at),...w.tunnels.flatMap(t=>t.slice(0,2)),...w.signs.map(s=>s[0]),...w.sectors.map(s=>s[0])];
 check(new Set(all.map(([,w])=>String(w.board))).size===all.length,'two worlds share their records');
 for(const [id,w] of all){
  check(w.id===id&&w.name&&w.length>0&&w.length%4===0,id+': name or length '+w.length);
  check(w.sectors[0][0]===0&&even(w).every(s=>s%2===0&&s>=0&&s<w.length),id+': a place is odd or off the road');
  check([...w.pads,...w.ramps].every(([s,lane])=>Number.isInteger(s)&&s>0&&s<w.length&&(lane===1.65||lane===4.7)),id+': a pad or ramp off its lane');
  check(![...w.pads,...w.ramps].some(([s])=>w.bends.some(([from,len])=>s>from&&s<from+len)),id+': a pad or ramp in a bend');
  // A car that sets out meets the player within 215 m, and 35 further in practice.
  check(!w.traffic.oncoming.flat().some(s=>w.crossings.some(c=>c.at.some(x=>x>s&&x<s+250))),id+': an oncoming car drives over a crossing');
  check(!w.medals||w.medals.length===4&&w.medals.every((t,i)=>!i||t<w.medals[i-1]),id+': medals');
  let angle=0;for(const [,,turn] of w.bends){angle+=turn;check(abs(angle)<1.4,id+': turns back')}
 }
});
soraTest('the road runs on without a gap',({check})=>{
 check(centers.length>total+500,'the road ends at '+centers.length);
 for(let s=1;s<centers.length;s++)check(centers[s].z<centers[s-1].z&&centers[s].distanceTo(centers[s-1])<1.2,'the road breaks at '+s);
});
soraTest('Sunset Pass keeps its links and has its records',({check})=>{
 // Tests skip what a world doesn't have. Sunset Pass has it all.
 const w=worlds.sunset;
 check([w.crossings,w.ramps,w.pads,w.tunnels,w.traffic.oncoming,w.streets,w.rain,w.light,w.areas].every(a=>a?.length)&&w.busJump>0&&w.medals.length===4&&w.surf(95)===1,w.id+' lost something the tests drive past');
 check(!sunset||hasDetail,'no instanced detail');
 check(['','?lang','?kort','?practice=2','?kort&practice=2','?world=nowhere','?world=toString','?world=__proto__','?world=sunset-short','?world=test']
  .map(q=>pickWorld(new URLSearchParams(q)).id).join()==='sunset,sunset,sunset,sunset,sunset,sunset,sunset,sunset,sunset,test','a link opens another world');
 check(soraBoard.key(w.board)==='sora-ranked-v'+RANKED_VERSION+'-sunset','record keys');
 check(soraBoard.key(worlds.test.board)==='sora-ranked-v'+RANKED_VERSION+'-test','a new world has its name in the key');
 const tabs=[...$('boardTabs').children].map(b=>b.textContent);
 check(tabs[0]==='Sunset Pass'&&tabs.includes('Test World')===(world.id==='test'),'tabs '+tabs);
 // Keys with a dash belong to a board's own line, sectors and daily goal.
 let refused=0;try{addWorld('test-line',{name:'x',length:4,bends:[],sectors:[[0,'x']]})}catch{refused=1}
 check(refused===1&&!worlds['test-line'],'a board that can overwrite the line of another');
 const land=(addWorld('partial',{name:'x',length:4,bends:[],colors:{land:{soil:[1,2]}}}),worlds.partial.colors.land);
 delete worlds.partial;check(land.soil[1]===2&&land.rock.length===2,'one land colour drops the others');
});
