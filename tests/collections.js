// The same driving helper as tests/secrets.js. Reaction is in simulation steps.
soraTest('a driver reacting after 400 ms can collect every badge',({check})=>keepStorage(['sora-car','sora-secrets','sora-garage'],()=>{
 if(!openRoad.length)return;
 const was=model.id;
 try{
  for(const {id} of garage){
   takeCar(id);
   for(const p of openRoad)for(const nitro of [false,true]){
    soraDrift=0;
    const ride=secretRide(p,{nitro,reaction:40});
    check(ride.ok&&secrets.hits===3,id+' in '+p.id+(nitro?' on nitro':'')+' collected '+secrets.hits)
   }
  }
 }finally{takeCar(was);secrets.log.forget();reset()}
}));
soraTest('all nine pay extra only in a single drive',({check})=>{
 if(!openRoad.length)return;
 keepStorage(['sora-secrets','sora-garage'],()=>{
  try{
   for(const split of [true,false]){
    reset();change('ready');toggle();
    for(const [i,p] of openRoad.entries()){
     if(split&&i===1){reset();change('ready');toggle()}
     run.offset=5.6*p.side;run.s=p.leave+.2;secrets.step(run,p.leave-.2,.01);
     check(detour===p,'missed the turn into '+p.id);
     const paid=wallet.money,price=secrets.log.has('set-'+p.id)?pay.repeat:pay.set;
     for(const {s,l} of p.badges){
      run.s=s+.4;run.offset=l;secrets.step(run,s-.4,.01)
     }
     check(wallet.money-paid===price+(!split&&i===2?pay.sweep:0),'wrong payout at '+p.id);
     run.s=p.to+1;secrets.step(run,p.to-.1,.01)
    }
   }
  }finally{secrets.log.forget();reset()}
 })
});
