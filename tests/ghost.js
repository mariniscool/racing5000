// The ghost of the best ride (ghost.js) and the way a stored line keeps (trail.js).
soraTest('the ghost drives the best ride again, also through a secret place',({check})=>{
 if(practice||world.round){check(!ghost.on,'a ghost in practice');return}
 const box=ghost.option,was=box.checked,board=soraBoard.key(soraBoard.board()),kept=[board,board+'-line','sora-garage','sora-secrets'];
 keepStorage(kept,()=>{
  // A ride with every secret in it, faster than what is stored.
  for(const k of kept.slice(0,2))localStorage.removeItem(k);
  const ride=each=>{
   reset();change('ready');clearInput();toggle();traffic.flow().length=0;
   for(let i=0;i<26000&&mode==='drive';i++){
    const p=secrets.places.find(p=>!detour&&run.s>p.gap[0]-300&&run.s<p.leave+4),aim=p&&p.side*(run.s<p.gap[0]?3.4:6.6),soon=run.offset+.3*run.lateral;
    soraKeys(p?{nitro:true,dodge:{KeyD:soon<aim-.25,KeyA:soon>aim+.25}}:{nitro:true,dodge:null});step(.01);each?.(i)
   }
  };
  // Without the other traffic.
  const {tick}=traffic;traffic.tick=()=>null;
  try{
   box.checked=true;ride();
   check(mode==='finish','the ride ended at '+run.s);
   const ways=secrets.taken.map(k=>secrets.places[k].id);reset();
   check(bestLine.ride&&bestLine.ride.ways.map(([p])=>p.id).join()===ways.join()&&ways.length===secrets.places.length,'the line went '+bestLine.ride?.ways.map(([p])=>p.id));
   // The same keys make the same ride, so the ghost is where the car is, but for a tap on
   // the rail that it makes good.
   let worst=0,where=0,seen=0,off=0;
   ride(i=>{
    if(i%10||run.time<1||mode!=='drive')return;
    ghost.draw();const d=ghost.root.position.distanceTo(at(run.s,run.offset,.03+run.y));if(d>1.5)off++;seen++;if(d>worst){worst=d;where=run.s}
   });
   check(seen>50&&off<seen*.03,'the ghost is '+worst.toFixed(1)+' m off at '+where.toFixed(0)+', and off '+off+' of '+seen+' times');
   // Who takes the road doesn't see a ghost that is behind rock.
   for(const [p,a,b] of bestLine.ride.ways){const t=bestLine.ride.samples[3*floor((a+b)/2)]/100;mode='drive';take(null);run.time=t;run.s=ghost.find(t).s-20;ghost.draw();check(!ghost.root.visible,'a ghost through the rock of '+p.id)}
   box.checked=false;ghost.draw();check(!ghost.root.visible,'cannot be switched off')
  }finally{traffic.tick=tick;box.checked=was;take(null);reset();change('ready')}
 });
 reset()
});
soraTest('a line from before the ghost, or a broken one, still loads or is left out',({check})=>{
 if(practice||world.round)return;
 const key=soraBoard.key(soraBoard.board())+'-line',old=JSON.parse(localStorage.getItem(key));check(old,'no line');
 const load=o=>{localStorage.setItem(key,JSON.stringify(o));bestLine.reset();return bestLine.ride};
 try{keepStorage([key],()=>{
  const {moves,ways,...bare}=old;check(load(bare)?.moves===null&&bestLine.ride.ways.length===0,'an old line is lost');
  check(load({...old,ways:[['nowhere',5,9],['crystal',9,5],7,null]})?.ways.length===0,'took a way that is none');
  check(load({...old,moves:[1,2]})?.moves===null,'took broken moves');
  check(!load({...old,samples:old.samples.map((v,i)=>i===4?1e9:v)}),'took a broken line')
 })}finally{bestLine.reset()}
});
