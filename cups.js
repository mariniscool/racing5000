'use strict';
// The championship: three cups of six races each over three roads, against the five
// drivers of rivals.js. Every round is one of eighteen: a road by its own light, or by
// another day (`looks`), and that once more mirrored. This file says what the cups are and
// keeps how far the player is, in this browser only. It has no DOM or WebGL and loads
// before the page picks its world; cup.js drives the rounds, podium.js crowns the winner.
const cups=(()=>{
 const flat={peaks:[-1,0,0,0]};
 // After the sun is gone: blue above, a last glow in the west.
 const dusk={...skies.sunset,exposure:1.12,sun:[-.75,.02,0xff8a58,5],light:[-1,.42,0xc79ad8,1.7],sky:[0xf08a78,0x7d5fa8,0x232a66,0x2c2a44],glow:[0xff7a4c,.5,2.6],ambient:[0x8a96e0,0x6a5474,1.35],
  haze:[.0011,160],clouds:[0xe0809c,0x4a3a74,.4],stars:.5,lamps:.85,stripes:[0xff9a7a,0xd86aa8,0x7a78ec]};
 // A full moon over places without street lamps.
 const moonlit={...skies.night,exposure:1.3,light:[1.05,.6,0xc4d4ff,2.1],sky:[0x4a6494,0x22386e,0x0c1638,0x1a2030],ambient:[0xa6acdc,0x74607a,1.05],moon:[.5,.3,1],haze:[.0013,60],lamps:1};
 // Low clouds, by day.
 const storm={...skies.noon,exposure:1.02,sun:[.6,.3,0xdfe6ee,0],light:[.7,.7,0xd4dde8,1.25],sky:[0x9fb0bc,0x748898,0x4c5f72,0x5a5f5c],glow:[0xdfe8ee,.12,2],ambient:[0xa8bccc,0x74787a,1.5],
  haze:[.0026,170],clouds:[0xaab6c0,0x5c6a78,.78],peaks:[.95,0x6c7f8e,0x8496a2,0xb4c2ca],lamps:.75,lift:[.004,.008,.012],gamma:[1,1,1.01],gain:[.98,1,1.02],saturation:.98,stripes:[0xd8e4ec,0x86b4d0,0x4f7fb0]};
 // Where the light comes from also decides how much throws a shadow: these keep a race with
 // all five in view within the budget (AGENTS.md).
 // What a round changes of its world. Only light and weather: the road, and with it the
 // race, stays what it is.
 // Keep the Tokyo skyline and the direction of its shadows as the weather clears.
 const citySky=(sky,extra={})=>({...sky,...flat,light:worlds.tokyo.light[0][2].light,...extra});
 const looks={
  tokyo:{
   firstlight:{about:'Clear skies over the bay',rain:[],thunder:[],light:[[0,0,citySky(moonlit)],[1800,1500,citySky(dusk)],[3800,1600,citySky(skies.sunrise,{haze:[.0012,230]})],[6200,1700,citySky(skies.morning,{haze:[.0014,240],light:[.8,.65,0xffdbac,3.6]})]]},
   squall:{about:'Storm front over the bay',rain:[[-100,8050,.45],[2700,7100,.55,2100]],thunder:[[3000,6950]],light:[[0,0,citySky(dusk)],[2100,1400,citySky(storm,{haze:[.0017,240]})],[5100,1600,citySky(moonlit)],[7200,1400,citySky(skies.night,{aurora:.8})]]}
  },
  sunrise:{
   evening:{about:'From the last sun into the night',light:[[0,0,{...skies.afternoon,sun:[.62,.2,0xffd08a,11],light:[1.35,.42,0xffb868,4],haze:[.0017,40],...flat}],
    [1410,110,{...skies.sunset,sun:[-.62,.12,0xffc070,10],light:[-1.5,.5,0xff9a5c,4],haze:[.0008,260],...flat}],[4120,110,{...dusk,...flat}],
    [5850,600,{...skies.night,light:[-.75,.8,0x9fbcff,1.2],haze:[.0007,160],...flat}],[8330,140,{...moonlit,haze:[.0005,160],aurora:1,...flat}]]},
   dawn:{about:'By moonlight into the day',light:[[0,0,{...moonlit,haze:[.0017,40],...flat}],[1410,110,{...moonlit,light:[-1.8,.62,0xc4d4ff,2.1],haze:[.0008,260],...flat}],
    [4120,110,{...skies.sunrise,sun:[-1.5,.06,0xffd9a0,11],light:[-1.6,.42,0xffb888,3.6],haze:[.0008,200],...flat}],[5850,600,{...skies.morning,sun:[-.75,.3,0xffe2b0,9],light:[-1.4,.75,0xffdcae,3.9],haze:[.0007,160],lamps:0,...flat}],
    [8330,140,{...skies.noon,sun:[.27,.5,0xfff6e2,12],light:[.6,.8,0xfff0d6,4.1],haze:[.0005,200],...flat}]]}
  },
  sunset:{
   day:{about:'From the morning into the night',light:[[0,0,skies.morning],[960,540,{...skies.noon,haze:[.0011,220]}],[4540,700,skies.afternoon],[5700,700,{...skies.sunset,light:[1.2,.45,0xff9a58,3.7]}],[7080,1200,{...skies.night,aurora:1}]]},
   rain:{about:'Rain, until the sun comes up',rain:[[0,280],[420,2840],[3010,7080]],thunder:[[420,2840],[3010,7000]],mist:[[2900,4300,.8]],light:[[0,0,storm],[960,540,skies.night],[2870,120,storm],[4400,560,skies.night],[7080,1000,skies.sunrise]]}
  }
 };
 // [road, look, mirrored]. Each cup is a step up in the level of its drivers.
 const round=(road,look='',mirrored=false)=>({road,look,mirrored,picture:road+(look&&'-'+look),
  name:worlds[road].name,about:[{'':'As you know it',evening:'Evening',dawn:'Dawn',day:'Morning',rain:'Rain',firstlight:'First light',squall:'Squall'}[look],mirrored&&'mirrored'].filter(Boolean).join(', ')});
 const list=[
  {id:'coast',name:'COAST CUP',level:1,about:'Three roads, from morning to midnight',paint:'coast',rounds:[round('sunrise'),round('sunset'),round('sunrise','evening'),round('sunset','day')]},
  {id:'summit',name:'SUMMIT CUP',level:2,about:'Rain, moonlight and left for right',paint:'summit',rounds:[round('sunset','rain'),round('sunrise','dawn'),round('sunset','',true),round('sunrise','',true)]},
  {id:'sora',name:'SORA CUP',level:3,about:'The best drivers on mirrored roads',paint:'sora',rounds:[round('sunrise','evening',true),round('sunset','day',true),round('sunrise','dawn',true),round('sunset','rain',true)]}];
 // Preserve the original calendar and race seeds for four-round saves.
 const classic=new Map(list.map(c=>[c.id,{...c,rounds:c.rounds.slice(),about:'Original series · four races'}]));
 for(const [i,[first,last]] of [['','firstlight'],['squall',''],['firstlight','squall']].entries()){
  list[i].rounds.splice(2,0,round('tokyo',first,i===2));
  list[i].rounds.push(round('tokyo',last,i>0))
 }
 const find=(id,state)=>state&&!state.tour?classic.get(id):list.find(c=>c.id===id);
 // Points for the first to the last. The player is number 5, after the drivers of rivals.js.
 const points=[10,7,5,3,2,1],PLAYER=5,ROUNDS=6;

 // What is kept: of every cup that is on, its number and the places in each round driven
 // (places[i] is where number i came, from 1), and of every cup ever won the best place.
 const KEY='sora-cups',plain=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{},whole=(n,from,to)=>Number.isInteger(n)&&n>=from&&n<=to;
 const isRound=p=>Array.isArray(p)&&p.length===6&&[1,2,3,4,5,6].every(n=>p.includes(n));
 // What this page couldn't store, and the cups that ended or were dropped on it.
 let memory=null;const over={};
 const stored=()=>{try{return JSON.parse(localStorage.getItem(KEY))}catch{return null}};
 // Cups of a later version are left as they are.
 function clean(s){
  s=plain(s);const on={...plain(s.on)},best={...plain(s.best)};
  for(const {id} of list){
   const c=plain(on[id]);
   // One broken round, or as many as a cup has, and it is no cup that can go on.
   if(whole(c.number,1,1e9)&&Array.isArray(c.results)&&c.results.length<find(id,c).rounds.length&&c.results.every(isRound))on[id]={...c,results:[...c.results]};else delete on[id];
   if(!whole(best[id],1,6))delete best[id]
  }
  return {...s,on,best,count:Math.max(whole(s.count,0,1e9)?s.count:0,...list.map(({id})=>on[id]?.number||0))}
 }
 function read(){
  const kept=clean(stored());if(!memory)return kept;
  // What another tab could store meanwhile stays: its cups and its best places.
  const s=clean(memory);s.count=Math.max(s.count,kept.count);
  for(const {id} of list){
   const mine=s.on[id],other=kept.on[id];
   if(other&&!(other.number<=over[id])&&(!mine||other.number>mine.number||other.number===mine.number&&other.results.length>mine.results.length))s.on[id]=other;
   if(kept.best[id]&&!(s.best[id]<=kept.best[id]))s.best[id]=kept.best[id]
  }
  return s
 }
 function write(s){try{localStorage.setItem(KEY,JSON.stringify(s));memory=null}catch{memory=s}}
 function end(s,id){if(s.on[id])over[id]=s.on[id].number;delete s.on[id]}
 // The cup that is on, or a new one. Every cup has a number, and with it other races.
 function start(id){
  const s=read();
  if(!s.on[id]){s.on[id]={number:++s.count,tour:true,results:[]};write(s)}
  // What couldn't be stored before gets another chance.
  else if(memory)write(s);
  return s.on[id]
 }
 function drop(id){const s=read();end(s,id);write(s)}
 // The places in round `index` of cup `number`, once. After the last round the cup is over.
 function record(id,number,index,places){
  const s=read(),c=s.on[id];
  if(!find(id)||!c||c.number!==number||c.results.length!==index||!isRound(places))return false;
  c.results.push(places);
  if(c.results.length===find(id,c).rounds.length){const {place}=standings(c.results).find(r=>r.i===PLAYER);s.best[id]=Math.min(s.best[id]??6,place);end(s,id)}
  write(s);return true
 }
 // All six from first to last. Equal points: who won more often, came second more often
 // and so on, and then who did better in the last round.
 function standings(results){
  const all=[0,1,2,3,4,5].map(i=>{const places=results.map(r=>r[i]);return {i,places,points:places.reduce((sum,p)=>sum+points[p-1],0),often:points.map((_,p)=>places.filter(q=>q===p+1).length)}});
  all.sort((a,b)=>{
   if(a.points!==b.points)return b.points-a.points;
   const p=a.often.findIndex((n,k)=>n!==b.often[k]);if(p>=0)return b.often[p]-a.often[p];
   return results.length?a.places.at(-1)-b.places.at(-1):a.i-b.i
  });
  return all.map((r,at)=>({...r,place:at+1}))
 }
 // The world of the next round, when the page is opened with ?cup=<id> and that cup is on.
 function pick(query){
  const id=query.get('cup'),state=!query.get('practice')&&read().on[id],cup=find(id,state);if(!state||!cup)return null;
  const index=state.results.length,round=cup.rounds[index],{about,...look}=looks[round.road][round.look]||{};
  return {...worlds[round.road],...look,mirrored:round.mirrored,round:{cup,index,number:state.number,results:state.results,...round}}
 }
 return {list,looks,points,PLAYER,ROUNDS,find,start,drop,record,standings,pick,on:id=>read().on[id]||null,best:id=>read().best[id]||0,retry(){if(memory)write(read())},get saved(){return !memory}}
})();
