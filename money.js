'use strict';
// Money, and what it buys. Drifts, rides and races pay; the garage (showroom.js) sells
// cars, paint, rims, neon and parts. Everything is kept in this browser only.
const dollars=n=>'$'+Math.round(n).toLocaleString('en-US');
// What there is to buy, by kind. A car is bought once, a colour once for all cars, and
// parts for each car apart. The first of paint, rims and neon is how the car came.
// finish: roughness, metalness, clear coat and how much its colour shifts with the angle.
const finishes={gloss:[.36,.42,1,0],metal:[.3,.72,1,0],matte:[.62,.2,0,0],pearl:[.26,.55,1,1],chrome:[.05,1,1,0],gold:[.22,.8,1,0]};
const shop={
 cars:{coupe:0,hatch:28000,cabrio:48000,rally:85000,hyper:250000},
 paint:[
  {id:'own',name:'FACTORY',price:0},
  ...[['coral','CORAL',0xf0563c],['tangerine','TANGERINE',0xf58220],['sun','SUN YELLOW',0xf5c022],['mint','MINT',0x5fd6ac],['sky','SKY BLUE',0x3f9df0],['bubblegum','BUBBLEGUM',0xf272a8],['cream','CREAM',0xf0e4c8],['ink','INK',0x14161d]].map(([id,name,color])=>({id,name,color,finish:'gloss',price:2000})),
  ...[['silver','SILVER',0xb9c0c8],['crimson','CRIMSON',0xa80f28],['emerald','EMERALD',0x067a50],['midnight','MIDNIGHT',0x16307c],['copper','COPPER',0xc0693a]].map(([id,name,color])=>({id,name,color,finish:'metal',price:4000})),
  ...[['shadow','SHADOW',0x24252b],['sage','SAGE',0x7d8f74],['clay','CLAY',0xb06a50]].map(([id,name,color])=>({id,name,color,finish:'matte',price:7000})),
  ...[['dusk','DUSK PEARL',0x8a3fc0],['lagoon','LAGOON PEARL',0x1f8f9c]].map(([id,name,color])=>({id,name,color,finish:'pearl',price:15000})),
  {id:'chrome',name:'CHROME',color:0xe6e9ee,finish:'chrome',price:35000},
  // Not for sale: for whoever wins that cup (cups.js).
  {id:'coast',name:'COAST WAVE',color:0x18b4d8,finish:'pearl',price:0,cup:'coast'},{id:'summit',name:'ALPENGLOW',color:0xff7f86,finish:'pearl',price:0,cup:'summit'},{id:'sora',name:'SORA GOLD',color:0xffb41e,finish:'gold',price:0,cup:'sora'},
  // Nor these: for whoever finds every secret place of that road, or of all (secrets.js).
  {id:'geode',name:'GEODE',color:0x7a3ff0,finish:'pearl',price:0,secret:'sunset'},{id:'glowcap',name:'GLOWCAP',color:0x35e8a4,finish:'pearl',price:0,secret:'sunrise'},{id:'sakura',name:'SAKURA',color:0xff91bc,finish:'pearl',price:0,secret:'tokyo'},{id:'lantern',name:'LANTERN GLOW',color:0xffa25c,finish:'pearl',price:0,secret:'sky'},{id:'aurora',name:'AURORA',color:0x4fd9ee,finish:'gold',price:0,secret:'all'},
  // Nor these: for whoever wins the duel against that driver (story.js).
  {id:'milo',name:'MILO BLUE',color:0x2f7df0,finish:'metal',price:0,rival:'milo'},{id:'dash',name:'DASH AMBER',color:0xf6b21c,finish:'metal',price:0,rival:'dash'},{id:'vega',name:'VEGA VIOLET',color:0x7a4de8,finish:'pearl',price:0,rival:'vega'},{id:'noor',name:'NOOR WHITE',color:0xf2ede4,finish:'matte',price:0,rival:'noor'},{id:'riko',name:'RIKO RED',color:0xe0283c,finish:'metal',price:0,rival:'riko'},{id:'yuna',name:'FIRST LIGHT',color:0x7dffe6,finish:'pearl',price:0,rival:'yuna'}],
 rims:[{id:'own',name:'FACTORY',price:0},
  ...[['steel','STEEL',0xc6ccd4],['black','BLACK',0x191a20],['white','WHITE',0xeeeeea],['bronze','BRONZE',0xa8703a],['gold','GOLD',0xe0ac3c],['red','RED',0xd8283a],['mint','MINT',0x6fe0ba],['pink','PINK',0xf06aa8]].map(([id,name,color])=>({id,name,color,price:3000}))],
 neon:[{id:'own',name:'NONE',price:0},
  ...[['ice','ICE',0x3fd0ff],['pink','PINK',0xff3f9c],['violet','VIOLET',0x8a4cff],['amber','AMBER',0xff8a1f],['lime','LIME',0x5cff5a],['red','RED',0xff2436]].map(([id,name,color])=>({id,name,color,price:4000}))],
 parts:[
  {id:'engine',name:'ENGINE',about:'Higher top speed, pulls harder'},
  {id:'nitro',name:'NITRO',about:'More speed in every boost'},
  {id:'tyres',name:'TYRES',about:'Holds bends better'},
  {id:'drift',name:'DRIFT KIT',about:'Nitro sooner, loses less speed'}],
 // What level 1, 2 and 3 of a part cost.
 levels:[4000,9000,18000]
};
// What a ride pays. A drift pays for its length and for the moment it ends, up to
// three times over in a chain of GREAT and PERFECT ones.
const pay={
 metre:5,grades:{GOOD:200,GREAT:400,PERFECT:600},chain:3,
 ride:[5000,8000,10000,12500,15000],// without a medal, then BRONZE to SORA
 best:4000,daily:5000,
 race:[null,[8000,6500,5500,4500,4000,3500],[18000,13000,10000,8000,6500,5000],[32000,23000,17000,12000,9000,7000]],
 // A duel, won and lost, and on top of it what a step of the career pays, once (story.js).
 duel:[12000,4000],
 // The first three of a four-race cup. A longer tour also pays a finishing bonus.
 tour:[null,[30000,18000,12000,6000,4000,3000],[67500,40500,27000,12000,9000,6000],[120000,72000,48000,22000,15000,10000]],
 cup:[null,[20000,12000,8000],[45000,27000,18000],[80000,48000,32000]],
 // A chase: for reaching the line, and on the way for every police car that is out, every
 // roadblock passed or jumped, and every time none of them can keep up.
 chase:[null,8000,15000,22000],drift:[4000,8000,12000,18000,25000],takedown:1000,roadblock:300,jump:1000,lost:500,
 // A secret place, the first time.
 secret:10000,set:4500,repeat:1500,sweep:3000
};
// What is won, and not for sale.
const prized=x=>x?.cup||x?.secret||x?.rival;
const wallet=(()=>{
 const KEY='sora-garage',START=10000;
 // The first garage counted in amounts ten times as small: money without this mark grows along.
 const SCALE=10;
 // What this session couldn't store, and how much money was stored at that time.
 let memory=null,base=0;
 const list=a=>Array.isArray(a)?[...new Set(a.filter(x=>typeof x==='string'))]:[],plain=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{};
 // Read every time: another tab may have earned or bought something.
 const stored=()=>{try{return JSON.parse(localStorage.getItem(KEY))}catch{return null}};
 function read(){
  const kept=stored(),other=clean(kept);
  if(!memory)return other;
  // What another tab could store meanwhile stays earned, spent and bought.
  const s=clean(memory);
  if(!kept)return s;
  s.money=Math.max(0,s.money+other.money-base);
  for(const k of ['cars','paint','rims','neon'])s[k]=list([...s[k],...other[k]]);
  for(const car of Object.keys(shop.cars))for(const {id} of shop.parts){
   const n=level(other,car,id);if(n>level(s,car,id))s.parts[car]={...plain(s.parts[car]),[id]:n}
  }
  return s
 }
 function clean(s){
  s=plain(s);
  return {...s,scale:SCALE,money:Number.isFinite(s.money)?Math.max(0,Math.floor(s.scale===SCALE?s.money:s.money*SCALE)):START,cars:list(['coupe',...list(s.cars)]),
   paint:list(s.paint),rims:list(s.rims),neon:list(s.neon),looks:{...plain(s.looks)},parts:{...plain(s.parts)},stock:list(s.stock)}
 }
 function write(s){try{localStorage.setItem(KEY,JSON.stringify(s));memory=null}catch{memory=s;base=clean(stored()).money}}
 const change=fn=>{const s=read(),done=fn(s);if(done!==false)write(s);return done!==false};
 const spend=(s,price)=>price<=s.money&&(s.money-=price,true);
 const level=(s,car,part)=>{const n=plain(s.parts[car])[part];return Number.isInteger(n)?Math.min(3,Math.max(0,n)):0};
 const item=(kind,id)=>shop[kind].find(x=>x.id===id);
 return {
  get money(){return read().money},retry(){if(memory)write(read())},get saved(){return !memory},
  earn(n){if(n>0)change(s=>{s.money+=Math.round(n)})},
  owns:car=>shop.cars[car]===0||read().cars.includes(car),
  has:(kind,id)=>id==='own'||read()[kind].includes(id),
  buyCar:car=>change(s=>!s.cars.includes(car)&&car in shop.cars&&spend(s,shop.cars[car])&&!!s.cars.push(car)),
  // Paint, rims or neon, once for every car, and straight onto this one.
  buy:(kind,id,car)=>change(s=>{
   const x=item(kind,id);if(!x||prized(x)||id==='own'||s[kind].includes(id)||!spend(s,x.price))return false;
   s[kind].push(id);s.looks[car]={...plain(s.looks[car]),[kind]:id}
  }),
  // What a cup or a duel is won with, or the secret places. False if it was won before.
  award:(kind,id)=>change(s=>{const x=item(kind,id);if(!prized(x)||s[kind].includes(id))return false;s[kind].push(id)}),
  wear:(kind,id,car)=>change(s=>{if(!item(kind,id)||id!=='own'&&!s[kind].includes(id))return false;s.looks[car]={...plain(s.looks[car]),[kind]:id}}),
  // What a car wears: an entry of shop.paint, shop.rims and shop.neon.
  look(car){const s=read(),worn=plain(s.looks[car]);return Object.fromEntries(['paint','rims','neon'].map(k=>[k,s[k].includes(worn[k])&&item(k,worn[k])||shop[k][0]]))},
  level:(car,part)=>level(read(),car,part),
  price:(car,part)=>shop.levels[level(read(),car,part)],
  upgrade:(car,part)=>change(s=>{
   const n=level(s,car,part);if(n>2||!shop.parts.some(p=>p.id===part)||!spend(s,shop.levels[n]))return false;
   s.parts[car]={...plain(s.parts[car]),[part]:n+1};s.stock=s.stock.filter(c=>c!==car)
  }),
  // The parts a car drives with, or null when it has none or they are switched off. A friend lends those of the ride (challenge.js).
  parts(car){if(challenge.ride?.car===car)return challenge.ride.parts;const s=read();if(s.stock.includes(car))return null;const own=Object.fromEntries(shop.parts.map(p=>[p.id,level(s,car,p.id)]));return Object.values(own).some(Boolean)?own:null},
  tuning:car=>!read().stock.includes(car),
  tune:(car,on)=>change(s=>{s.stock=s.stock.filter(c=>c!==car);if(!on)s.stock.push(car)})
 }
})();
// What this ride has earned. Drift money is the player's at once, whatever happens next.
const purse=(()=>{
 let open=false,own=true,slid=0,drifts=0,last=0,lines=[];
 const sum=()=>lines.reduce((all,[,n])=>all+n,0);
 return {
  // paid: whether a drift pays here; in a drift run its points do (drift.js). A replay pays nothing.
  start(on,paid=true){open=on;own=paid;slid=drifts=last=0;lines=[]},
  // After every step: was says whether it drifted before, boosts how many it had and
  // metres how far it came.
  step(d,was,boosts,metres){
   if(!open||!own||replay.on)return;
   if(d.drifting){if(!was)slid=0;if(Math.abs(d.slip)>.2)slid+=metres;return}
   if(!was)return;
   const won=d.boosts>boosts,times=Math.min(pay.chain,Math.max(1,d.chain));
   // Nothing for a drift that ended in the rail or never was in a bend.
   last=d.impact||d.wreck||!d.carved?0:50*Math.round((slid*pay.metre+(won?pay.grades[d.grade]*times:0))/50);
   slid=0;drifts+=last;wallet.earn(last)
  },
  // Something earned on the way, such as the daily goal: the player's at once too.
  bonus(what,n){if(!open||!n||replay.on)return;const line=lines.find(l=>l[0]===what);if(line)line[1]+=n;else lines.push([what,n]);wallet.earn(n)},
  // The end of a ride: [what for, how much] for each reward. A drift over the line, d
  // being the car, still counts for its length.
  finish(rewards,d){
   if(!open)return;
   if(d?.drifting)this.step({carved:d.carved,impact:d.impact,boosts:0},true,0,0);
   open=false;rewards=rewards.filter(([,n])=>n>0);wallet.earn(rewards.reduce((all,[,n])=>all+n,0));
   lines=[...drifts?[['DRIFTS',drifts]]:[],...lines,...rewards]
  },
  get last(){return last},get drifts(){return drifts},get lines(){return lines},get total(){return sum()+(open?drifts:0)},get open(){return open}
 }
})();
