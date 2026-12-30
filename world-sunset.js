'use strict';
// Sunset Pass: from the bay through a harbour city, over a high bridge and along
// the cliffs to a neon city, and up a snowy mountain to the finish. The world
// format is in worlds.js. Snow Peak's cableway and lodges are in summit.js.
(()=>{
const total=8800;
// Where one area ends and the next begins. The sea lies along the road's right
// from the start to quayEnd, from bridgeOut to finalCity, and again from promenade on.
const cityIn=1500,quayEnd=2350,cityOut=3100,valley=3400,bridgeIn=3740,bridgeOut=4060,finalCity=5400,promenade=6440,lowIn=4640,cityEnd=6950,snowIn=7150;
// The landmarks the road was laid out for: each comes into view from far away.
const wheel=2000,pylons=[3820,3980],lighthouseAt=4500,gate=5400,spires=[5880,6870],observatoryAt=total+90;
const inValley=s=>s>=valley&&s<bridgeIn,onBridge=s=>s>=bridgeIn&&s<bridgeOut,onPeak=s=>s>=cityEnd;
// A city street with the water on its right.
const streets=[[cityIn,cityOut],[finalCity,cityEnd]];
const quay=s=>s>=cityIn&&s<quayEnd||s>=promenade&&s<cityEnd;
// From lowIn on the cliffs make way for low meadows, with Light City behind them.
const inMeadows=s=>s>=lowIn&&s<finalCity;
// Where the view on the right is what counts, and no trees stand along the drop.
const open=s=>s>400&&s<660||s>bridgeOut&&s<4430||s>4560&&s<4610||s>4760&&s<5020;
const bends=[
 // Round the bay: the ferris wheel stands across the water from the first tunnel on.
 [40,150,.12],[440,160,-.8],[650,180,1.1],[1190,130,-.7],[1350,150,.8],
 // Harbor City: straight under the wheel, then through the streets.
 [2070,170,-.9],[2300,160,.85],[2740,150,-.8],[2930,130,.5],
 // The woods, and out over the bridge.
 [3290,140,-.6],[3470,150,.8],
 // Lighthouse Bay: round the lighthouse, straight at the sun, down to the city.
 [4070,150,-.85],[4240,170,1.1,.15],[4430,170,-.9,.14],[4620,150,.7],[5000,170,-.95,.14],[5200,160,.7,.12],
 // Light City: Snow Peak rises at the end of its last street.
 [5550,140,.5],[5770,170,-1],[6240,150,.5],
 // Snow Peak's hairpins, and straight on to the top.
 [6970,140,.95,.1],[7170,230,-2.1,.18],[7500,220,2.2,.2],[7960,220,-2.2,.2],[8250,190,1.15,.14]];
const district=s=>s<cityIn?tunnel(s)?'Cape Tunnel':'Sun Pass':s<cityOut?'Harbor City':s<valley?'City Tunnel':
 s<bridgeIn?'Pine Valley':s<bridgeOut?'Star Bridge':s<finalCity?'Lighthouse Bay':s<cityEnd?'Light City':'Snow Peak';
// Gantries sign the next place and the finish.
const signs=[56,2440,4230].map(s=>[s,
 [['HARBOR CITY',cityIn],['STAR BRIDGE',bridgeIn],['LIGHT CITY',finalCity]].find(([,x])=>x>s),['FINISH',total]]);
const ease=(s,a,b)=>{const t=clamp((s-a)/(b-a));return t*t*(3-2*t)};
// Along a street everything stands as much further out as the road is wider than
// 14 m: these take the metres to the side on a 14 m road.
const kerb=(s,l)=>l+Math.sign(l)*out(s,Math.sign(l));
const boxOut=(s,l,...args)=>box(s,kerb(s,l),...args),atOut=(s,l,h)=>at(s,kerb(s,l),h);
// Harbor City's freeway on piers over the bay, from lateral offset m at s to n at
// e, deck height y: just below the road, so its traffic shows over the low
// barrier. It swings out across the water at both ends. Light ribbons (`trails`)
// stand for the traffic: white head lights come toward the player on the near
// lanes, red tail lights run ahead on the far ones.
const swing=(s,a,b,w)=>w+170*((1-clamp((s-a)/220))**2+(1-clamp((b-s)/220))**2);
const bayway=s=>swing(s,cityIn,quayEnd,63);
function freeway(s,e,m,n,y){
 const g=Math.sign(m),pier=-8-at(s).y,side=(k,y0,y1,col,mat=solid)=>quad(mat,at(s,m+g*k,y0),at(s,m+g*k,y1),at(e,n+g*k,y1),at(e,n+g*k,y0),col,s,e);
 quad(solid,at(s,m-7,y),at(s,m+7,y),at(e,n+7,y),at(e,n-7,y),0x3b2c46);
 side(-7,y-1.5,y+.45,0x6a5566);side(-7.05,y-.95,y-.7,0xffb36b,lit);side(6.8,y,y+.9,0x4a3b55);side(0,y,y+.7,0x56445f);
 for(const [k,col] of [[-5.2,0xfff2d8],[-2.4,0xffe2c4],[2.4,0xff3040],[5.2,0xff2a26]])side(k,y+.3,y+.95,col,trails);
 if(s%32===16)for(const k of [-4.5,4.5])box(s,m+k,(pier+y-1.5)/2,1.6,y-1.5-pier,1.6,0x3a2e46);
 if(s%32===0){box(s,m+g*6.9,y+4.5,.22,9,.22,0x2a1b37);box(s,m+g*5.9,y+8.9,2,.12,.12,0x281935);flare(group,at(s,m+g*4.9,y+8.7),5,0xff975e,.85)}
}
// Light City's overpasses: freeways cross 12 m above the street and run out
// 200 m to either side with lamps along their median; the buildings under them
// step aside.
const overpasses=[5648,6000],underpass=(s,w)=>overpasses.some(x=>abs(x-s)<w);
function overpass(s){
 const y=12,u=V(sin(angles[s]),0,-cos(angles[s])),w=-8-at(s).y;
 box(s,0,y,400,2.4,16,0x2c2340);box(s,0,y-.45,400,.5,16.16,[0x47d5fd,0xfe4379][overpasses.indexOf(s)],lit);
 for(const k of [-7.85,7.85])box(s+k,0,y+1.45,400,.5,.3,0x3a2e46);
 for(const [k,col] of [[-6.4,0xfff2d8],[-3.6,0xffe2c4],[3.6,0xff3040],[6.4,0xff2a26]])
  quad(trails,at(s+k,-200,y+1.35),at(s+k,-200,y+1.95),at(s+k,200,y+1.95),at(s+k,200,y+1.35),col,-200,200);
 for(let l=-180;l<=180;l+=40){
  if(l>0)for(const d of [-1,1]){boxOut(s,d*(l-8),y-1.6,2.8,.8,14,0x3a2e46);for(const k of [-4.5,4.5])boxOut(s+k,d*(l-8),(w+y-2)/2,1.8,y-2-w,1.8,0x3a2e46)}
  box(s,l,y+5,.3,7.6,.3,0x2a1b37);box(s,l,y+8.7,.14,.14,6.2,0x281935);
  for(const k of [-3,3])flare(group,at(s,l,y+8.5).addScaledVector(u,k),6,0xff975e,.9)
 }
}
// The lighthouse on its island, metres from the road and its lamp's height above it.
const capeAt=165,lampAt=40;
const lighthouse=s=>wild.lighthouse(azure.pen(azure.stand(s,capeAt,lampAt-wild.lampAt-.4,.5)));
// Harbor City: gabled houses with shops and terraces, a quay full of masts, a market
// under strings of lights and warehouses behind the zebra. The houses stand 14 m from
// the middle of a 14 m road.
const nearWalk=s=>crossings.some(x=>abs(x-s)<26),onMarket=s=>s>=market[0]&&s<market[1];
const place=(s,l,y=.2,turned=0,k=1)=>azure.stand(s,kerb(s,l),y,turned,k),planes=[[],[]],tables=[[],[]];
const harbour=(a,b)=>()=>{
 const {pen,dice}=azure;
 for(const d of [-1,1]){
  if(d>0&&b<=quayEnd)continue;
  for(let s=max(a,d>0?quayEnd+6:cityIn+4),k=a+d*7;s<b-4;k++){
   const w=8+3.4*dice(k,40),mid=s+w/2;s+=w;if(d<0&&abs(mid-wheel)<17||nearWalk(mid)||s>cityOut-8)continue;
   metro.gabled(pen(place(mid,d*14,0),k%7),k,{w:w*1.03})
  }
  // Life on the pavement: trees, terraces, walkers and stalls.
  for(let s=a+6,k=a*3+d;s<b-4;s+=6,k++){
   if(nearWalk(s)||d>0&&s<quayEnd+8||d<0&&abs(s-wheel)<17||arrows.has(2*Math.round(s/2)))continue;
   if(onMarket(s)){metro.stall(pen(place(s,d*11.4)),k);for(let j=0;j<2;j++)azure.person(pen(place(s-2+2.4*j+dice(k,j),d*(9.9+.5*dice(k,j+3)),.2,PI*(dice(k,j+5)<.4)+.8*dice(k,j+7)-.4)),k*2+j);continue}
   if(k%4===0)planes[k%8>3?1:0].push(place(s,d*10.9,.2,6*dice(k,8),.9+.2*dice(k,9)));
   else if(dice(k,1)<.55)tables[k%2].push(place(s,d*(11.7+.6*dice(k,2)),.2,6*dice(k,3)));
   if(dice(k,4)<.6)azure.person(pen(place(s+2.5,d*(9.9+dice(k,5)),.2,(dice(k,6)<.5?-1:1)*PI/2+.5*dice(k,7))),k)
  }
 }
 // Warehouses behind the zebra: dark up to above the head of who crosses.
 for(const x of crossings)if(x>=a&&x<b)for(const d of [-1,1])for(const j of [-13,13])metro.warehouse(pen(place(x+j,d*14,0)),j+d)
};
// The trees and tables of all of it, drawn once.
function terraces(){planes.forEach((list,k)=>azure.plant(metro.lightTree,list,{k,tree:true}));tables.forEach((list,k)=>azure.plant((p,k)=>azure.parasol(p,k,true),list,{k,detail:true}))}
// The quay: sloops with their lights on, a tall ship, and a liner across the freeway.
function moorings(){
 const {stand,pen,plant}=azure,sea=(s,l,turned=0,k=1)=>stand(s,l,-8-centers[floor(s)].y,turned,k),list=[];
 for(let s=1530,k=0;s<quayEnd-10;s+=11,k++)if(abs(s-wheel)>26&&(s<2040||s>2228)&&abs(s-1760)>34&&azure.dice(k,3)<.86)list.push(sea(s,kerb(s,9.6)+8.6,(azure.dice(k,1)<.4?PI:0)+.08*azure.dice(k,2),1));
 for(const v of [0,1,2])plant(metro.moored,list.filter((_,i)=>i%3===v),{k:v,key:'swell',code:bob});
 metro.tallShip(pen(sea(1760,kerb(1760,9.6)+8,PI/2)));
 metro.liner(pen(sea(1660,136,PI/2+.05)));
 // The container port, before the first houses.
 const port=pen(sea(1440,96));port.box(0,3,12,150,11,60,0x6a6068,surface.plaster);[-50,-6,40].forEach((x,k)=>metro.crane(pen(sea(1440,96).multiply(new T.Matrix4().makeTranslation(x,8.4,0))),k));metro.boxes(pen(sea(1440,96).multiply(new T.Matrix4().makeTranslation(0,8.5,18))),5,11,5)
}
// The funfair on its pier, past the great wheel.
const pierAt=2130;
function funfair(){
 const {stand,pen,plant,dice}=azure,l=kerb(pierAt,9.6),at=(x,z,y=0,turned=0)=>stand(pierAt,l,0).multiply(new T.Matrix4().makeRotationY(turned).setPosition(x,y,z)),p=pen(at(0,0));
 p.box(0,-.35,21,108,.7,42,0x8a6248,surface.wood);for(let x=-50;x<=50;x+=12.5)for(const z of [3,20,39])p.put('post',x,-8,z,.6,15,.6,0x5a4238,surface.wood);
 for(const [a,b] of [[[-54,42],[54,42]],[[-54,0],[-54,42]],[[54,0],[54,42]]]){const w=Math.hypot(b[0]-a[0],b[1]-a[1]);p.box((a[0]+b[0])/2,1,(a[1]+b[1])/2,abs(b[0]-a[0])+.12,.12,abs(b[1]-a[1])+.12,0xfff0dc);p.box((a[0]+b[0])/2,-.5,(a[1]+b[1])/2,abs(b[0]-a[0])+.3,.18,abs(b[1]-a[1])+.3,0xffb45e,lit)}
 metro.coaster(pen(at(2,25)));plant(metro.train,[at(2,25)],{key:'coaster',code:metro.trainCode,reach:60});
 metro.dropTower(pen(at(-40,12)));plant(metro.dropRing,[at(-40,12)],{key:'drop',code:metro.dropCode,reach:46});
 plant(metro.carousel,[at(-16,12)],{key:'carousel',code:'transformed.xz=rot(.35*t)*transformed.xz;'});
 for(let i=0;i<7;i++)metro.booth(pen(at(-4+7.4*i,5,0,dice(i,2)*.2-.1)),i);
 for(let i=0;i<40;i++)azure.passer(pen(at(-50+100*dice(i,1),1+8*dice(i,2),0,6*dice(i,3))),i);
 for(let x=-52;x<54;x+=13)metro.bulbs(p,[x,6,1.4],[x+13,6,1.4],1.1,[0xffdf9c,0xff8a6a,0x7fe8ff],.9),p.put('stem',x,3,1.4,.09,6,.09,metro.iron)
}
function bigWheel(){const f=azure.stand(wheel,0,0,-PI/2);metro.wheelLegs(azure.pen(f),-9);azure.plant(metro.wheel,[f.clone().multiply(new T.Matrix4().setPosition(0,metro.wheelHub,0))],{key:'wheel',code:'transformed.xy=rot(.07*t)*transformed.xy;'})}
const clock=()=>azure.stand(2740,0,0,-PI/2).multiply(new T.Matrix4().setPosition(-2,-1,118));
// Light City: neon houses over shops, a train that hangs over the pavement, screens at
// the end of each view and a whale of light over the bay.
// The towers at the end of a view, as [where the straight ends, how far beyond, to the left].
const beacons=[[5770,122,4],[6240,128,2]],beaconAt=([s,z,x])=>azure.stand(s,0,0,-PI/2).multiply(new T.Matrix4().setPosition(x,0,z));
const petals=[[],[]];
const neonCity=(a,b)=>()=>{
 const {pen,dice}=azure,far=(s,l,m,r)=>at(s,l).distanceTo(V(0,0,17).applyMatrix4(m))>r,towers=beacons.map(beaconAt);
 for(const d of [-1,1]){
  const end=d>0?min(b,promenade-2):b;
  for(let s=a,k=a+d*5;s<end-6;k++){
   const w=min(12+9*dice(k,40),end-s),mid=s+w/2,l=kerb(mid,d*22);
   // The deck of an overpass is 16 m wide.
   if(overpasses.some(x=>abs(x-mid)<w/2+10)||nearWalk(mid)||w<8||d<0&&spires.some(x=>abs(x-mid)<w/2+9)||!towers.every(m=>far(mid,l,m,28))){s+=4;continue}
   s+=w;metro.neonHouse(pen(place(mid,d*14,0),k%7),k,w*1.02)
  }
  for(let s=a+3,k=a*3+d;s<end-2;s+=4,k++){
   if(nearWalk(s)||underpass(s,11)||arrows.has(2*Math.round(s/2)))continue;
   if(k%7===0)petals[k%2].push(place(s,d*(d<0?12.2:11),.2,6*dice(k,8),.95+.25*dice(k,9)));
   else if(k%7===3&&dice(k,2)<.6)metro.machines(pen(place(s,d*13.1)),k);
   if(dice(k,4)<.62)metro.rainy(pen(place(s+2,d*(9.9+2.4*dice(k,5)),.2,(dice(k,6)<.5?-1:1)*PI/2+.6*dice(k,7))),k)
  }
 }
 for(const x of crossings)if(x>=a&&x<b)for(const d of [-1,1])for(const j of [-13,13])metro.vault(pen(place(x+j,d*14,0)),j+d)
};
function lightCity(){
 const {pen,stand,plant}=azure,turn=z=>stand(gate,0,9,-PI/2).multiply(new T.Matrix4().setPosition(0,0,z));
 beacons.forEach((q,i)=>metro.beacon(pen(beaconAt(q),i*3),i));for(const s of spires)metro.needle(pen(place(s,-16,0)));
 // The gate: three hoops round the road, dashes running along them.
 [[17,0,0x46e0ff,0xff4fa0],[18.2,14,0xff4fa0,0xffd25a],[19.4,28,0x9a7bff,0x46e0ff]].forEach(([r,z,c,c2],i)=>{const m=turn(z);metro.hoop(r,c)(pen(m));plant(metro.dashes(r,c2),[m],{key:'hoop'+i%2,code:`transformed.xy=rot(${i%2?'-':''}.32*t)*transformed.xy;`})});
 petals.forEach((list,k)=>plant(metro.blossom,list,{k,tree:true}));
 metro.whale([stand(6660,225,20,PI/2-1.05,1.7)])
}
// The line on the left, its beam 10 m over the pavement between two stations.
const trainFrom=5444,trainTo=6904;
function skytrain(){
 const {pen}=azure,l=s=>kerb(s,-9.05),line=[];
 for(let s=trainFrom;s<=trainTo;s+=4){const q=at(s,l(s),9.6);line.push([q.x,q.y,q.z,cos(angles[s]),sin(angles[s])])}
 metro.skytrain(line,4);
 for(let s=trainFrom;s<trainTo;s+=4){
  const [a,b]=[line[(s-trainFrom)/4],line[(s-trainFrom)/4+1]],q=(p,x,y)=>V(p[0]+p[3]*x,p[1]+y,p[2]+p[4]*x);
  for(const x of [-.45,.45])quad(surface.plain,q(a,x,.1),q(a,x,1),q(b,x,1),q(b,x,.1),0x5a5684);quad(surface.plain,q(a,-.45,.1),q(a,.45,.1),q(b,.45,.1),q(b,-.45,.1),0x3a3660);quad(lit,q(a,.48,.45),q(a,.48,.62),q(b,.48,.62),q(b,.48,.45),0x46e0ff);
  if((s-trainFrom)%28===0&&!overpasses.some(x=>abs(x-s)<10)&&!nearZebra(s)){const p=pen(place(s,-12.3,0));p.box(0,5,.1,.7,10.6,.7,0x4a4670);p.box(0,10.9,-1.6,.6,.7,4.2,0x4a4670);p.box(-.38,5,.1,.06,8,.2,0xff4fa0,lit)}
 }
 // A station at both ends: the trains come out of one and go into the other.
 for(const s of [trainFrom,trainTo]){const p=pen(place(s,-9.9,0));for(const x of [-9,9])for(const z of [-2.3,2.3])p.box(x,3,z,.6,6.2,.6,0x4a4670);p.box(0,8.4,0,21,5.8,5.4,0x2a2650);for(const z of [-2.8,2.8]){p.box(0,5.7,z,21.2,.2,.2,0xff4fa0,lit);p.box(0,11.2,z,21.2,.2,.2,0x46e0ff,lit)}for(let i=0;i<8;i++)p.box(-7.7+2.2*i,8.6,-2.75,1.5,2,.1,i%3?0xc88a50:0x7a62b8,lit);metro.board(p,8,0,11.8,-2.4,9)}
}
// The bay beside the promenade: fountains that dance, sloops, and lanterns on the water.
function lightBay(){
 const {stand,plant,dice}=azure,sea=(s,l,turned=0,k=1)=>stand(s,l,water(s),turned,k),jets=[],glows=[[],[]];
 // Two rows, and a bow of high ones in the middle.
 for(let i=0;i<64;i++){const row=i%2,s=6544+2.3*i;jets.push(sea(s,48+15*row+5*sin(i*.45)).multiply(new T.Matrix4().makeScale(2.6,row?30:18,2.6)))}
 for(let i=0;i<9;i++)jets.push(sea(6580+9*i,78+9*sin(i*PI/8)).multiply(new T.Matrix4().makeScale(5,34+22*sin(i*PI/8),5)));
 metro.fountains(jets);
 for(const v of [0,1,2])plant(metro.moored,[0,1,2,3,4,5,6,7,8,9,10].filter(i=>i%3===v).map(i=>sea(6522+(i>6?64:0)+17*i,kerb(6600,9.6)+9+3*dice(i,2),PI*(i%2)+.1*dice(i))),{k:v,key:'swell',code:bob});
 for(let i=0;i<70;i++)glows[i%2].push(sea(6500+430*dice(i,1),30+100*dice(i,2),6*dice(i,3),.9+.5*dice(i,4)));
 glows.forEach((list,k)=>plant(p=>{p.box(0,.1,0,1.3,.16,1.3,0x5a4238,surface.wood);p.put('drum',0,.8,0,.42,1.1,.42,[0xffb45a,0xff7a9a][k],lit)},list,{key:'swell',code:bob}))
}
// The observatory just past the finish, left of the road: a plinth, a drum with a
// band of warm windows under a snowy dome with its slit turned to the sky, a
// smaller dome, and a red beacon on a mast.
const nearObservatory=s=>abs(s-observatoryAt)<66;
const observatory=s=>summit.observatory(azure.pen(azure.stand(s,-72,29,0,1.3)));
// `sides` has [side, metres from the road to the first tower, how much deeper the
// city is, and to where along the road].
function skyline(from,to,sides){
 const glass=[0x2b2350,0x1e2b46,0x3b2548,0x23324c,0x4a3a5c],pos=[],col=[],uv=[],towers=[],tint=new T.Color();
 detailSeed=from*7919>>>0;
 // A box of half sizes hw, hd from y0 to y1 at (x,z), turned by a; u runs round
 // it in metres, or both are minus `kind` for a light (`facade`).
 function block(x,z,a,hw,hd,y0,y1,color,kind=0){
  const c=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(([u,v])=>V(x+u*cos(a)-v*sin(a),0,z+u*sin(a)+v*cos(a)));
  const put=(p,y,u)=>{pos.push(p.x,y,p.z);col.push(tint.r,tint.g,tint.b);uv.push(kind?-kind:u,kind?-kind:y)};
  let u=floor(dr()*20)*2.6;tint.copy(glazed(kind?0:4-glass.indexOf(color)%3,color));
  for(let j=0;j<4;j++){
   const A=c[j],B=c[(j+1)%4],len=A.distanceTo(B);
   for(const [p,y,k] of [[A,y0,0],[B,y1,1],[B,y0,1],[B,y1,1],[A,y0,0],[A,y1,0]])put(p,y,u+k*len);
   u+=len
  }
  for(const j of [0,2,1,0,3,2])put(c[j],y1,0)
 }
 const crown=from<finalCity?[0xffb36b,0x84fbe7]:[0x47d5fd,0xfe4379,0xa58bff];
 for(let s=from;s<to;s+=5+dr()*8)for(const [d,near,spread,lo=from,hi=to] of sides){
  if(s<lo||s>hi||d>0&&s<lo+80)continue;
  const w=13+dr()*16,dd=w*(.7+.6*dr()),r=Math.hypot(w,dd)/2,p=at(s,d*(near+r+dr()**1.6*spread));
  if(towers.some(t=>t.p.distanceTo(p)<t.r+r+4))continue;
  // Overpasses keep a corridor free of towers.
  if(!roadClear(p,s,r+min(near,60),900)||p.distanceTo(at(wheel))<r+75||p.distanceTo(V().applyMatrix4(clock()))<r+45||[...beacons,...spires.map(s=>[s])].some(q=>p.distanceTo(q[1]?V(0,0,17).applyMatrix4(beaconAt(q)):at(q[0],kerb(q[0],-24)))<r+(q[1]?24:12))||overpasses.some(x=>{const q=p.clone().sub(at(x)),a=angles[x];return abs(q.x*cos(a)+q.z*sin(a))<230&&abs(q.x*sin(a)-q.z*cos(a))<r+14}))continue;
  towers.push({p,r});
  // Taller toward the middle of the city, a few giants; setbacks narrow the top.
  const core=sin(PI*clamp((s-from)/(to-from))),h=p.y+26+dr()**2*(60+210*core)+(dr()<.07*core?120:0),tiers=1+floor(dr()*3);
  const a=-angles[floor(s)]+(dr()<.2?PI/4:0),g=glass[floor(dr()*5)];
  let y=-8,k=1;
  for(let t=0;t<tiers;t++){const top=t===tiers-1?h:y+(h-y)*(.5+.2*dr());block(p.x,p.z,a,w*k/2,dd*k/2,y,top,g);y=top;k*=.74}
  k/=.74;
  block(p.x,p.z,a,w*k/2+.3,dd*k/2+.3,h-2.6,h-1.2,crown[floor(dr()*crown.length)],1);
  const mast=h+.14*(h-p.y);
  if(h-p.y>150){block(p.x,p.z,a,.45,.45,h,mast,0x231a33,1);block(p.x,p.z,a,1.3,1.3,mast,mast+2.6,0xff2238,3)}
 }
 const g=new T.BufferGeometry();
 for(const [name,v,n] of [['position',pos,3],['color',col,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(v,n));
 g.computeBoundingSphere();const m=new T.Mesh(g,facade);m.castShadow=true;scene.add(m)
}
// The freeways' traffic.
let trails;
function setup(){
// Freeway traffic as light ribbons: uv.y is metres along the road, uv.x runs up
// the ribbon. Green-free tints (tail lights) drive with the player, the others
// against; cars move with the clock.
trails=new T.ShaderMaterial({vertexColors:true,...added,side:T.DoubleSide,
 fog:false,
 vertexShader:`varying vec3 tint,ray;varying vec2 lane;
void main(){vec4 p=modelMatrix*vec4(position,1.);tint=color;lane=uv;ray=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`#include <air>
varying vec3 tint,ray;varying vec2 lane;
void main(){
 float x=(lane.y-(tint.g>.5?-1.:1.)*airState.z*27.)/19.,f=fract(x);
 float car=step(.4,fract(sin(floor(x)*12.9898+tint.b*78.2)*43758.54));
 gl_FragColor=vec4(tint*mix(.5,3.,airDark.z)*car*smoothstep(0.,.06,f)*(1.-smoothstep(.3,.48,f))*(1.-abs(2.*lane.x-1.))*(1.-hazeAmount(ray)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
// The skylines: towers up to 330 m tall behind the streets of both cities, one
// mesh per city built once at load, clear of the road, the street towers and
// the overpasses.
// Left of the road behind the street; right of it across the harbour, or behind
// the street towers. Where the promenade opens, Snow Peak stands free.
skyline(cityIn,cityOut-60,[[-1,30,200],[1,250,320,cityIn,quayEnd],[1,30,200,quayEnd]]);skyline(finalCity,cityEnd-40,[[-1,30,200],[1,36,200,finalCity,promenade-40]]);
}
// Everything along the road from s to s+2 but the road itself.
function build(s){
const e=s+2,city=town(s);
if(onPeak(s))summit.build(s);
 if(s===502||s===574||s===708||s===828){
  // Windsocks above the take-off field, with white bands and a split tail.
  const p=azure.pen(azure.stand(s,8.9+out(s,1)));
  p.box(0,4,0,.15,8,.15,0x514753);p.put('bud',0,8,0,.23,.23,.23,0xff7842,lit);
  for(let i=0;i<7;i++){
   const ring=(k,j)=>[.61*k,7.53-.11*k+.053*sin(k)+(.59-.052*k)*sin(j*PI/4),.45*k+(.59-.052*k)*cos(j*PI/4)];
   for(let j=0;j<8;j++)p.face(ring(i,j),ring(i+1,j),ring(i+1,j+1),ring(i,j+1),i%2?0xfff0ce:0xf04425,surface.plain)
  }
 }
 if([1640,1680,1720,1810,1850].includes(s))festoon(s,8.3,2,18,(p,a,b,i)=>{
  const [x,y]=a,c=[0x4fecec,0xff7060,0xffbd42,0xfff3cf][(i+s/10)%4];
  p.face(a,b,[x+.63,y-1.42,.37],[x+.63,y-1.42,.37],c,lit);
  p.put('dot',x,y,0,.14,.14,.14,0xffd88a,pulse(1+i*.36))
 });
 // An open timber avalanche gallery, looking out across the fjord.
 if(s>=3504&&s<=3592&&s%8===0){
  // Two long openings, each spanning two bays. Keep their centres
  // free of crossbeams so each gives one steady pool of sunlight.
  const skylight=s>=3520&&s<3536||s>=3560&&s<3576;
  const middle=s===3528||s===3568;
  const p=azure.pen(azure.stand(s,0,0,-PI/2));
  for(const d of [-1,1]){
   const x=d*(8.6+out(s,-d));
   p.box(x,3.3,0,.84,10,.88,0x705038,surface.wood);
   if(!middle)metro.rod(p,[x,4.4,0],[x*.5,8,0],.54,0x95623c,surface.wood);
   p.box(x,1,0,1.14,2.1,1.15,0x999389,surface.rock);
   if(!middle)p.box(x*.86,7.52,0,.75,.22,.46,0xffdb94,lit)
  }
  if(!middle)p.box(0,8.12,0,21,.66,.91,0x8c5639,surface.wood);
  if(s<3592)for(const d of [-1,1]){
   const edge=skylight?6.6:0,h=9.52-edge*1.14/10.4;
   strip(s,s+8,d*edge,d*10.4,h,0x4f5655,8.38,surface.roof);
   strip(s,s+8,d*8.6,d*8.6,7.84,0x8c5639,8.62,surface.wood);
   if(skylight)strip(s,s+8,d*edge,d*edge,8.34,0xb17b50,h,surface.wood)
  }
 }
 // A wave of light runs along the ceiling of the shopping street.
 if(s>=5710&&s<=5880&&s%10===0){
  const p=azure.pen(azure.stand(s,0,0,-PI/2)),k=(s-5710)/10;
  for(const d of [-1,1]){
   const a=[d*13,12,0],b=[d*4,9+1.75*cos(k*.54+d),0],c=[0,10+1.5*cos(k*.54),0];
   for(const [u,v] of [[a,b],[b,c]])metro.rod(p,u,v,.24,d<0?0xff398b:0x5aeaff,pulse(1+k*.45))
  }
 }
 // The observatory's approach is a procession of illuminated snow stars.
 if(s>=8430&&s<8660&&s%28===0)for(const d of [-1,1]){
  const p=azure.pen(azure.stand(s,d*(8.55+out(s,d)),0,-PI/2));
  p.box(0,2.6,0,.12,5.2,.12,0x384268);
  for(let j=0;j<6;j++){
   const ray=(r,a=0)=>[r*cos(j*PI/3+a),5+r*sin(j*PI/3+a),0];
   metro.rod(p,ray(0),ray(1.7),.12,0xc0f4ff,lit);
   for(const a of [-.35,.35])metro.rod(p,ray(.8),ray(1.35,a),.08,0x63cfff,lit)
  }
 }
if(s>=cityIn&&s<quayEnd)freeway(s,e,bayway(s),bayway(e),-1.2);
if(overpasses.includes(s))overpass(s);
if((onMarket(s)&&s%12===0||inVillage(s)&&s%24===8||s>quayEnd&&s<cityOut-30&&s%48===0)&&!nearZebra(s))lanterns(s);
if(onBridge(s))span(s)
}
// What the road was laid out for, in sight from far away.
function landmarks(){
 for(const [a,b] of [[-45,290],[410,780],[780,1140],[1140,1500],[3400,3740],[4060,4400],[4400,4700],[4700,5050],[5050,5400]])landmark('Woods '+a,woods(a,b),[a<cityIn?-1e9:a<4100?2900:a<4600?3980:4060,b+130]);
 for(const list of arbours){const a=list[0][0];landmark('Avenue '+a,avenue(list),[a<cityIn?-1e9:4060,list.at(-1)[0]+130])}
 const sun=(name,make)=>landmark(name,make,[-1e9,cityOut]);sun('Bay',bay);sun('Start',startLine);sun('Balloons',balloons);
 for(const [a,b] of [[1500,1820],[1820,2140],[2140,2460],[2460,2780],[2780,3096]])landmark('Harbour '+a,harbour(a,b),[a<2000?-1e9:a<2300?1300:1500,cityOut]);
 sun('Terraces',terraces); sun('Moorings',moorings);sun('Funfair',funfair);sun('Ferris wheel',bigWheel);sun('Clock tower',()=>metro.clockTower(azure.pen(clock())));
 landmark('Star Bridge',()=>{cables();for(const s of pylons)metro.pylon(azure.pen(azure.stand(s,0,0,-PI/2)),-34-at(s).y)},[2900,1e9]);landmark('Fjord',fjord,[2900,5600]);landmark('Meadows',meadows,[4060,5500]);
 landmark('Fjord wall',gorge,[2900,4060]);landmark('Waterfall',()=>pour([0]),[2900,4060]);
 landmark('Lighthouse',()=>lighthouse(lighthouseAt));
 for(const [a,b,from] of [[5418,5710,4030],[5710,6010,4030],[6010,6310,4030],[6310,6620,finalCity],[6620,6944,finalCity]])landmark('Neon '+a,neonCity(a,b),[from,b+60]);
 landmark('Light City',lightCity);landmark('Skytrain',skytrain,[3980,cityEnd+700]);landmark('Promenade',lightBay,[finalCity,cityEnd+900]);
 landmark('Observatory',()=>observatory(observatoryAt));
 for(const [a,b,from] of [[cityEnd+14,7400,6310],[7400,7850,6250],[7850,8300,6310],[8300,8900,6250]])landmark('Taiga '+a,taiga(a,b),[from,1e9]);landmark('Village',village,[6250,1e9]);landmark('Ski slope',skiSlope,[6700,1e9]);
 landmark('Laser',laser);landmark('Lanterns',lanternsAloft,[6480,1e9])
}
// The observatory's laser, straight up out of the slit of its dome. The mountain hides
// the top of the route from Light City; this shows where it is.
function laser(){
 const g=new T.BufferGeometry(),pos=[],col=[],w=5,h=390,n=6,light=new T.Color(0x58ffa0).multiplyScalar(1.6);
 // Two crossed sheets, bright along the middle and gone at the edges and the top.
 for(const [x,z] of [[w,0],[0,w]])for(const d of [-1,1])for(let i=0;i<n;i++)for(const [k,j] of [[0,0],[d,0],[d,1],[0,0],[d,1],[0,1]]){
  pos.push(k*x,h*(i+j)/n,k*z);const c=k?0:1-(i+j)/n;col.push(light.r*c,light.g*c,light.b*c)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
 const beam=new T.InstancedMesh(g,detailMats.beam,1);beam.setMatrixAt(0,new T.Matrix4().setPosition(at(observatoryAt,-72,74)));beam.computeBoundingSphere();group.add(beam)
}
// Paper lanterns that rise over the valley beyond the finish.
function lanternsAloft(){
 const a=angles[total],o=at(total),dice=azure.dice,places=[[],[],[]];
 for(let i=0;i<150;i++){
  const f=150+1150*dice(i,1),l=(dice(i,2)-.5)*(260+f),k=1.6+1.6*dice(i,3);
  places[i%3].push(new T.Matrix4().makeRotationY(6*dice(i,4)).scale(V(k,k,k)).setPosition(o.x+sin(a)*f+cos(a)*l,o.y-10+(.12+.3*dice(i,5))*f,o.z-cos(a)*f+sin(a)*l))
 }
 places.forEach((list,k)=>azure.plant(p=>{
  p.put('drum',0,1.1,0,.8,2,.8,[0xffa040,0xff7a3c,0xffc468][k],lit);p.put('drum',0,.05,0,.6,.1,.6,0xfff0c0,lit)
 },list,{key:'float',code:'transformed+=vec3(3.*sin(t*.05),2.*sin(t*.13),0.);'}))
}
function side(s,d){
if(town(s))street(s,d);
else if(onPeak(s))hillside(s,d);
else if(!onBridge(s))slopes(s,d)
}
// Strings of lights over the market street.
const market=[2520,2740];
function lanterns(s){
 const y=t=>8.4-2.6*(1-t*t),p=t=>atOut(s,9.4*t,y(t));
 for(let i=0;i<12;i++){
  const a=i/6-1,b=a+1/6,A=p(a),B=p(b),up=V(0,.05,0),c=[0xffcb77,0xff8a5a,0xffe6b0][i%3];
  quad(lit,A,B,B.clone().add(up),A.clone().add(up),0x2a1b37);
  if(i)box(s,9.4*a,y(a)-.22,.3,.42,.3,c,lit);
  if(i%4===2)flare(group,A,4.5,0xffa84a,.55)
 }
}
// The neon tubes on the street's posts; they light what stands round them. None on a
// railing by the water, nor on the right before the city tunnel: its lamps and the
// street's are all that light the road there (LAMPS in graphics.js).
const neon=(s,d)=>town(s)&&(d<0||!quay(s)&&!(s>cityOut-150&&s<cityOut))?[s<finalCity?0x84fbe7:sin(.19*s+d*1.7)>0?0x47d5fd:0xfe4379,kerb(s,d*8.03),4.2]:null;
// One side of a city street: the harbour's railing, or shops, neon and wires.
function street(s,d){
const e=s+2,neonCity=s>=finalCity,clear=!nearZebra(s),band=(l,r,y,col,h)=>strip(s,e,kerb(s,l),kerb(s,r),y,col,h,undefined,kerb(e,l),kerb(e,r));
if(quay(s)&&d>0){
 band(9.5,9.6,.19,0x39293e,-30);
 if(clear){
  band(8.5,8.5,1.09,0x905870,1.23);
  if(s%4===0){
   boxOut(s,8.5,.75,.22,1.35,.22,0x452a48);
   boxOut(s,8.5,1.47,.24,.14,.24,0xffbc83,lit)
  }
 }else band(9.5,9.5,.2,0x39304e,2.9)
 return
}
band(d*9.5,d*15,.2,neonCity?0x4a4460:0x6a5a62);
if(neonCity&&clear&&s%32===8){
 boxOut(s,d*7.9,1.75,.11,3.5,.11,0x2a1325);
 boxOut(s,d*7.9,2.86,.8,1.79,.16,0x291937);
 for(let j=0;j<3;j++)boxOut(s-.1,d*7.9,2.37+.4*j,.49,.11,.08,0xffb564,lit);
}
const tube=neon(s,d);
if(!clear||s%32||!tube)return;
const [c]=tube;
boxOut(s,d*8.15,3.8,.08,6.6,.15,c,lit);
flare(group,atOut(s,d*8.03,4.2),5,c,.41);
if(neonCity&&neon(s+32,d)&&!nearZebra(s+32))for(const y of [6.8,7.24,7.68])for(let n=0;n<8;n++){
const A=atOut(s+n*4,d*7.46,y-.7*sin(n*PI/8)),B=atOut(s+n*4+4,d*7.46,y-.7*sin((n+1)*PI/8));
quad(lit,A,B,B.clone().add(V(0,.045,0)),A.clone().add(V(0,.045,0)),0x271e36)}
}
// Star Bridge: a deck 60 m above the fjord between two pairs of pylons. Main cables
// hang from their tops to 8 m over the deck and down into both ends of it.
const cable=s=>{const [a,b]=pylons,mid=(a+b)/2;return s<a?-1+47*((s-bridgeIn)/(a-bridgeIn))**1.6:s>b?-1+47*((bridgeOut-s)/(bridgeOut-b))**1.6:8+38*((s-mid)/(b-mid))**2};
function span(s){
for(const d of [-1,1]){
 strip(s,s+2,d*9.5,d*9.5,.2,0x8a2c30,-1.6);
 if(s%8)continue;
 box(s,7.44*d,1.5,.13,1.7,.13,0x3a2430);
 box(s,7.44*d,2.5,.3,.5,.3,0xffb070,lit);box(s,7.44*d,2.8,.42,.12,.42,0x3a2430);
}
}
// Its cables with a lamp on every hanger, and the truss under the deck.
function cables(){
 const p=azure.pen(new T.Matrix4()),at3=(s,l,y,r)=>{const q=at(s,l,y);return [q.x,q.y,q.z,r]},red=0xb83632;
 for(const d of [-1,1]){
  const line=[];for(let s=bridgeIn;s<=bridgeOut;s+=8)line.push(at3(s,d*9.6,cable(s),.42));wild.limb(p,line,red,6);
  for(let s=bridgeIn+8;s<bridgeOut;s+=8){
   if(cable(s)>.8)box(s,d*9.6,cable(s)/2,.14,cable(s),.14,0x9a3a3a);box(s,d*9.6,cable(s)+.62,.42,.5,.42,0xffd8a0,lit);
   const e=s-8,odd=s/8%2?1:0;wild.limb(p,[at3(e,d*9.3,odd?-1.4:-6.4,.24),at3(s,d*9.3,odd?-6.4:-1.4,.24)],red,4);box(s,d*9.3,-3.9,.4,5,.4,red);wild.limb(p,[at3(e,d*9.3,-6.4,.36),at3(s,d*9.3,-6.4,.36)],red,4);
   if(d>0)box(s,0,-6.4,.4,.4,18.6,red)
  }
 }
}
// The far wall of the fjord, left of the bridge: rock in steps with the woods on them. A
// brook comes down the mountain in a ravine of its own and falls from the rim, broad and
// in three drops, and two smaller ones do further in. In the wall's frame z runs along the
// road and x to the left; y is the height of the world.
const fjordWall=()=>azure.stand(bridgeOut,0,-centers[bridgeOut].y,-PI/2);
const falls=[{x:90,w:22,lip:91,stops:[1,3],path:[[90,-36],[97,-14],[112,6],[134,20],[162,28],[192,30]]},
 {x:150,w:7,lip:139,cut:7,stops:[1,2,4],path:[[150,-60],[157,-42],[170,-28]]},{x:212,w:8,lip:192,cut:8,stops:[1,3,5,7],path:[[212,-82],[222,-60],[238,-44]]}];
let wallShape,brooks=null,digging=false; // made once, from the land as it was
function dug(x,z,y){
 if(digging)return y;
 const q=V(x,0,z).applyMatrix4((brooks??=digBrooks()).back);
 for(const {w,bed} of brooks.list){let best=1e9,level=0;for(const [a,b,h] of bed){const e=(a-q.x)**2+(b-q.z)**2;if(e<best){best=e;level=h}}y=min(y,mix(level-15,y,terrain.smooth(w/2+10,w/2+30,sqrt(best))))}
 return y
}
// The height of the land at x, z of the wall before the brooks wore it down.
function uncut(x,z){const q=V(x,0,z).applyMatrix4(brooks?.wall??fjordWall());digging=true;const y=terrain.ground(q.x,q.z,{}).y;digging=false;return y}
function digBrooks(){const wall=fjordWall();return {wall,back:wall.clone().invert(),list:falls.map(f=>({w:f.w,bed:wild.brook(f,uncut)}))}}
function shapeWall(p){
 const columns=new Map();
 // Where the land rises above y, coming from the bridge: every 3 m once per column.
 const land=x=>{if(!columns.has(x))columns.set(x,Array.from({length:84},(_,i)=>uncut(x,-3*i)));return columns.get(x)};
 const front=(x,y)=>{const l=land(x);let i=l.findIndex(h=>h<y);return i<0?-252:-3*max(0,i-1)};
 return wild.gorge(p,{x0:13,x1:285,top:x=>min(land(x)[4]+1,LIMIT),front,falls})
}
const LIMIT=196;
function gorge(){
 const {pen,dice}=azure,m=fjordWall(),p=pen(m),{ledges}=wallShape=shapeWall(p),here=(x,y,z,turned,k)=>m.clone().multiply(new T.Matrix4().makeRotationY(turned).scale(V(k,k,k)).setPosition(x,y,z)),lists={crown:[],birch:[],spruce:[],shrub:[]};
 // Two cabins on the broadest ledges, in sight of the bridge.
 const homes=[];for(const l of ledges.filter(([x,y])=>y>40&&y<125&&x>90&&x<215).sort((a,b)=>b[3]-a[3]))if(homes.length<2&&homes.every(o=>abs(o[0]-l[0])>24))homes.push(l);
 homes.forEach(([x,y,z],k)=>wild.cabin(pen(here(x,y+.2,z+3.5,.25-.5*k,.9)),k));
 ledges.forEach(([x,y,z,w],k)=>{
  if(homes.some(o=>abs(o[0]-x)<9&&abs(o[1]-y)<9))return;
  const kind=dice(k,1),tint=autumn[floor(dice(k,5)*autumn.length)],size=min(1.5,.55+w*.09)*(.8+.45*dice(k,7));
  if(kind<.8)lists[kind<.2?'spruce':kind<.36?'birch':'crown'].push([here(x+2*dice(k,2),y-.3,z+w*(.35+.3*dice(k,3)),6*dice(k,4),size),kind<.2?0xe8e0c8:tint]);
  if(dice(k,8)<.6)lists.shrub.push([here(x-2*dice(k,9),y-.15,z+.8,k,.6+.5*dice(k,6)),dice(k,10)<.5?tint:0x94b45a])
 });
 // The road is straight here: what grows on the wall is out of sight 25 m on.
 const back=m.clone().invert(),along=at=>bridgeOut+V().setFromMatrixPosition(at).applyMatrix4(back).z;
 // The ravines, with trees leaning over the water.
 const {soil}=colorsAt(bridgeOut).land;
 brooks.list.forEach(({w,bed},n)=>{
  wild.ravine(p,w,bed,uncut,soil);
  bed.forEach(([x,z,,ax,az],i)=>{for(const s of [-1,1])if(i>1&&dice(i,s+n*7)<.42){const v=s*(w/2+9+9*dice(i,s+2)),kind=dice(i,s+4),X=x+ax*v,Z=z+az*v;lists[kind<.35?'spruce':kind<.5?'birch':'crown'].push([here(X,uncut(X,Z)-.4,Z,i,.8+.5*dice(i,s+6)),kind<.35?0xe8e0c8:autumn[floor(dice(i,s+8)*autumn.length)]])}})
 });
 for(const name in lists)if(lists[name].length)grove(wild[name],3,lists[name].map(([at,tint])=>[at,tint,along(at)]),{detail:name==='shrub',passed:25});
 falls.forEach((f,n)=>wild.rims(p,flow(n)));
 pour([1,2]);
 const arc=mist.rainbow(31);arc.matrixAutoUpdate=false;arc.matrix.copy(m).multiply(new T.Matrix4().makeTranslation(74,49,-90));arc.castShadow=false;arc.renderOrder=3;group.add(arc)
}
const flow=n=>wild.descent(falls[n],brooks.list[n].bed,wallShape.profile(falls[n].x).line);
// The water of some of the falls, and the mist at the foot of each drop.
function pour(some){
 const {dice}=azure,m=fjordWall(),clouds=[],ways=some.map(flow);
 wild.falling(m,ways);
 for(const way of ways)way.forEach(([x,y,z,ax,az,w,h],i)=>{
  if(h<5||way[i+1]?.[6])return;
  const n=Math.round(5+w*.6+h*.2);for(let k=0;k<n;k++){const r=(1.2+.13*h+.09*w)*(.6+.9*dice(k,i)),v=w*1.5*(dice(k,i+1)-.5);clouds.push(m.clone().multiply(new T.Matrix4().makeScale(r,r,r).setPosition(x+ax*v,y+.5+.3*r,z+az*v-1-3*dice(k,i+2))))}
 });
 wild.vapour(clouds)
}
// Cabins on the crag of Pine Valley, ships in the fjord and a hamlet at its end.
function fjord(){
 const {stand,pen,plant,dice}=azure,sea=(s,l,turned=0,k=1)=>stand(s,l,water(s),turned,k);
 [[3436,31],[3508,34],[3566,30],[3640,33],[3694,31]].forEach(([s,l],k)=>wild.cabin(pen(stand(s,-l,bank(s,-1,l)+.6,.3-.6*dice(k,2),1.25)),k));
 for(const [s,l,t,k] of [[3850,170,1.9,1.5],[4000,330,-.8,1.7]]){const p=at(s,l);azure.clipper(pen(sea(s,l,t,k)));reefs.push([p.x,p.z,24*k])}
 wild.stilts(pen(sea(3905,-128,.1,1.5)),8);
 isles([[3650,210,2,1.8],[3560,330,3,2.4],[3790,300,5,2.2],[3960,140,1,1.4],[4130,230,4,1.9]]);
 for(const v of [0,1,2])plant(wild.racer,Array.from({length:4},(_,i)=>sea(3560+140*i+40*v,150+90*v+60*dice(i,v),-.7+.4*dice(i,v+3),1.5)).filter(afloat),{k:v+1,key:'race',reach:40,code:sailing})
}
// The land beside the open road, as lines of ten points [metres to the side on a 14 m
// road, height above it]: on the left a crag in two steps, which flattens into low
// meadows from lowIn on, on the right a green edge and rocks down to the water.
const drift=(s,step,k)=>{const i=floor(s/step),t=s/step-i;return mix(azure.dice(i,k),azure.dice(i+1,k),t*t*(3-2*t))};
const lines=new Map();
function line(s,d){
 const key=s*2+(d>0),old=lines.get(key);if(old)return old;
 const rough=(i,k)=>azure.dice(s*.5+i*31,k+d)-.5;let points;
 if(d<0){
  const foot=12.6+4*drift(s,46,1),low=4+5*drift(s,38,2),ledge=foot+2.4+3+5*drift(s,30,3),high=low+4+6*drift(s,52,4),flat=ease(s,lowIn-60,lowIn+50);
  points=[[9.5,.2],[(9.5+foot)/2,.45],[foot,1.2],[foot+1.1,low*.55],[foot+2.4,low],[ledge,low+1.1],[ledge+1.3,(low+high)/2+.6],[ledge+2.8,high],[37,max(high+1.4,12.6)],[47,13]]
   .map(([a,h],i)=>i>2&&i<8?[a+1.7*rough(i,1),h+1.3*rough(i,2)]:[a,h])
   .map(([a,h],i)=>[mix(a,[9.5,11,13,16,20,25,30,36,42,47][i],flat),mix(h,[.2,.1,-.05,-.2,-.35,-.45,-.5,-.55,-.6,-1.6][i],flat)])
 }else{
  const edge=11.2+2.6*drift(s,34,6);
  points=[[9.5,.2],[edge-.8,.05],[edge,-.5],[edge+.9,-3],[edge+1.6,-6.5],[edge+3,-7.8],[edge+4,-13],[edge+5.4,-17],[edge+8.5,-25],[31,-37]]
   .map(([a,h],i)=>i>2&&i<8?[a+1.3*rough(i,3),h+1.5*rough(i,4)]:[a,h])
 }
 lines.set(key,points);return points
}
const heightAt=(points,a)=>{let i=0;while(i<8&&points[i+1][0]<a)i++;const [[a0,h0],[a1,h1]]=[points[i],points[i+1]];return mix(h0,h1,clamp((a-a0)/(a1-a0)))};
// The height of that land above the road, a metres to side d.
const bank=(s,d,a)=>{const i=4*floor(s/4);return mix(heightAt(line(i,d),a),heightAt(line(i+4,d),a),(s-i)/4)};
const isOpen=s=>!town(s)&&!tunnel(s)&&!onBridge(s)&&!onPeak(s);
function slopes(s,d){
 // Pieces of 4 m, shorter where the open road begins or ends.
 if(s%4&&isOpen(s-2))return;
 const e=s%4||!isOpen(s+2)?s+2:s+4,a=line(s,d),b=line(e,d),o=out(s,d),o2=out(e,d),{soil,rock}=colorsAt(s).land,{dice}=azure;
 for(let i=0;i<9;i++){
  const [p,q,r,t]=[at(s,d*(a[i][0]+o),a[i][1]),at(s,d*(a[i+1][0]+o),a[i+1][1]),at(e,d*(b[i+1][0]+o2),b[i+1][1]),at(e,d*(b[i][0]+o2),b[i][1])];
  const steep=abs(a[i+1][1]-a[i][1])>.8*(a[i+1][0]-a[i][0]);
  quad(steep?surface.ledge:surface.grass,p,q,r,t,new T.Color(steep?rock[(i+(dice(s,i)<.3))%2]:soil[(i>4)*1]).multiplyScalar(.9+.2*dice(s,i+20)))
 }
}
// Trees and stones as [matrix, colour, how far along the road], drawn once for all.
// The last ones come first: what the car has `passed` that many metres ago is left out.
function grove(make,k,list,o={}){
 const {detail,passed=130}=o;
 list.sort((a,b)=>b[2]-a[2]);
 const from=group.children.length,c=new T.Color();azure.plant(make,list.map(x=>x[0]),{k,tints:list.map(x=>x[1]),...o});
 if(!o.tree)for(const mesh of group.children.slice(from)){
  list.forEach(([,tint],i)=>mesh.setColorAt(i,c.set(tint)));
  // Shrubs, stones and banks of snow may go at two pixels, trees at one.
  if(detail)mesh.userData.grown/=2;
  // How many are left; the order of the list is the order of the instances.
  const left=mesh.userData.left=()=>{let a=0,b=list.length;while(a<b){const m=(a+b)>>1;if(list[m][2]>run.s-passed)a=m+1;else b=m}return a};
  mesh.onBeforeRender=mesh.onBeforeShadow=()=>{mesh.count=left()}
 }
}
const autumn=[0xd8482c,0xe8743a,0xf0a03c,0xb83430,0xe25a34,0xa8a040,0xf2b84c],fresh=[0x6a9a44,0x7fae4c,0x568a40,0x94b45a],heath=[0xc85a34,0xa8783c,0x8a8a44,0xb84a3c];
// What grows beside the open road from a to b.
const woods=(a,b)=>()=>{
 const {dice,pick,stand}=azure,lists={maple:[[],[]],crown:[[]],birch:[[]],spruce:[[],[]],shrub:[[]],tuft:[[]],boulder:[[]]};
 const probe={},valley=inValley(a),put=(name,k,s,d,l,y,size,tint)=>{if(d<0&&(l>43&&s<bridgeOut+90&&s>=bridgeOut&&(p=>dug(p.x,p.z,0)<-.5)(at(s,-l))||inField(s,l)||[4962,5228,4690].some(x=>abs(x-s)<16&&l>22)))return;const all=lists[name];all[k%all.length].push([azure.stand(s,d*(l+out(s,d)),y,6*dice(k,91),size),tint,s])};
 const leaves=k=>valley?pick(fresh,k,5):pick(autumn,k,5),needles=k=>pick([0xffffff,0xd8e4d0,0xe8e0c8],k,6),granite=s=>colorsAt(s).land.rock[0];
 for(let s=a+3,k=(a+50)*7;s<b-3;s+=4.5){
  const meadow=inMeadows(s-20);
  if([-14,14].some(x=>!isOpen(s+x)))continue;
  // On the crag: small trees on its ledge, tall ones on top.
  for(let r=0;r<4;r++){
   k++;const e=s+4*dice(k,1);if(meadow)break;
   const ground=line(4*floor(e/4),-1),l=r?[0,33,39,45][r]+5*dice(k,2)-2.5:(ground[4][0]+ground[5][0])/2,y=bank(e,-1,l)-.35;if(dice(k,3)>[.34,.5,.5,.5][r])continue;
   const kind=dice(k,4);
   if(r===0)put(kind<.5?'shrub':valley?'spruce':'maple',k,e,-1,l,y,kind<.5?1+.6*dice(k,7):.42+.2*dice(k,7),leaves(k));
   else if(kind<(valley?.72:.2))put('spruce',k,e,-1,l,y,.8+.6*dice(k,7),needles(k));
   else put(kind<(valley?.86:.36)?'birch':r<2?'maple':'crown',k,e,-1,l,y,.85+.5*dice(k,7),leaves(k))
  }
  // At its foot shrubs, stones and dry grass; and along the edge of the drop.
  for(const d of [-1,1])for(let r=0;r<3;r++){
   k++;const e=s+4*dice(k,1),free=d>0&&open(e),l=d<0?10.4+(meadow?26:2.6)*dice(k,2):10+1.6*dice(k,2),y=bank(e,d,l)-.12,kind=dice(k,4);if(dice(k,3)>.62)continue;
   if(kind<.4)put('tuft',k,e,d,l,y+.1,.8+.7*dice(k,7),0xffffff);
   else if(kind<.78)put('shrub',k,e,d,l,y,(free?.35:.5)+.5*dice(k,7),valley?pick(fresh,k,8):pick(heath,k,8));
   else put('boulder',k,e,d,l,y,.35+.5*dice(k,7),granite(e))
  }
  // Now and then a tree on the edge of the drop.
  k++;if(!valley&&!open(s)&&!arrows.has(2*Math.round(s/2))&&dice(k,3)<.17)put(dice(k,4)<.5?'maple':'birch',k,s,1,12.6,bank(s,1,12.6)-.5,.55+.25*dice(k,7),leaves(k));
  // The lake's own slope is full of spruces, their tops no higher than the road.
  if(valley)for(let r=0;r<2;r++){k++;const l=20+22*dice(k,2),p=at(s,l),y=terrain.ground(p.x,p.z,probe).y-p.y;if(p.y+y>-7)put('spruce',k,s+2*dice(k,1),1,l,y-1,min(1.1,(-y-1)/12),needles(k))}
  // Further up the mountain, or in the meadows.
  for(let r=0;r<(meadow?1:3);r++){
   k++;const l=meadow?24+70*dice(k,2):50+75*dice(k,2),e=s+4*dice(k,1),p=at(e,-l-out(e,-1));if(dice(k,3)>(meadow?.3:.6)||!roadClear(p,e,meadow?20:44))continue;
   const y=(meadow&&l<43?bank(e,-1,l)+p.y:terrain.facet(p.x,p.z))-p.y-(meadow?.4:.8);
   if(dice(k,4)<(valley?.65:.25))put('spruce',k,e,-1,l,y,1+.5*dice(k,7),needles(k));else put(meadow?'maple':'crown',k,e,-1,l,y,1+.6*dice(k,7),leaves(k))
  }
 }
 for(const name in lists)lists[name].forEach((list,k)=>grove(wild[name==='spruce'?'fir':name],k+1,list,['tuft','shrub','boulder'].includes(name)?{detail:true}:{tree:true}))
};
// Old trees that lean over the road, as [s, side]: rows on both sides whose crowns meet above
// it, and a few that open the view of Light City and frame it. From 4430 to 5050 none may
// stand in front of the city or the sun beside it (the owner's wish).
const row=(a,b)=>Array.from({length:Math.ceil((b-a)/7.5)},(_,i)=>[a+7.5*i,i%2?1:-1]);
const arbours=[row(128,252),row(1196,1392),[[4336,-1],[4366,-1],[4396,-1],[4420,-1],[4694,-1],[4711,-1]],row(5062,5330)];
const avenue=list=>()=>{
 const lists=[[],[]],{dice}=azure;
 list.forEach(([s,d],i)=>{const k=list[0][0]+i+1,l=(d<0?10.6:10.3)+.5*dice(k,2);if(d>0&&[-6,-4,-2,0,2,4,6].some(x=>arrows.has(2*Math.round(s/2)+x))||at(s,d*l).y<0)return;
  lists[k%4>>1].push([azure.stand(s,d*(l+out(s,d)),bank(s,d,l)-.3,(d>0?PI:0)+.5*(dice(k,3)-.5),.94+.2*dice(k,4)),pick2(k),s])});
 lists.forEach((list,k)=>grove(wild.arbour,k+1,list,{tree:true}))
};
const pick2=k=>azure.pick([0xe8743a,0xf0a03c,0xd8482c,0xf2b84c,0xe25a34],k,5);
// What floats moves with the swell.
const bob='transformed.xy=rot(.05*sin(t*1.1))*transformed.xy;transformed.y+=.14*sin(t*.8);';
const sailing='transformed.xy=rot(.13+.04*sin(t*.9))*transformed.xy;transformed.z-=26.*sin(t*.035);transformed.y+=.1*sin(t*.8);';
const reefs=[],afloat=m=>[-40,-30,-15,0,15,30,40].every(z=>{const p=V(0,0,z).applyMatrix4(m);return terrain.ground(p.x,p.z,{}).y<-9&&(abs(z)>30||reefs.every(([x,z,r])=>Math.hypot(p.x-x,p.z-z)>r))});
// Islands of rock as [s, l, shape, size]. The boats that come after them stay clear of
// all reefs, as [x, z, radius].
const isles=list=>list.forEach(([s,l,k,size])=>{const p=at(s,l);if(roadClear(p,s,40)){wild.islet(azure.pen(azure.stand(s,l,water(s),k*2.1,size)),k);reefs.push([p.x,p.z,14*size]);shoals.push([p.x,p.z,(5+4*(k%3!==1))*size])}});
const water=s=>-8-centers[floor(s)].y;
// The bay of Sun Pass: islands of rock with pines, a hamlet on stilts under the road,
// yachts racing in the last sun and fishermen with their lanterns.
function bay(){
 const {stand,pen,plant,dice}=azure,sea=(s,l,turned=0,k=1)=>stand(s,l,water(s),turned,k);
 isles([[120,70,1,1.1],[205,118,2,1.5],[90,170,5,1.7],[520,150,4,1.5],[610,235,1,2.1],[700,150,3,1.2],[640,120,6,.8],[985,120,2,1.4],[1090,170,5,1.8],[1240,110,1,1.1],[1310,150,4,1.3]]);
 wild.stilts(pen(sea(870,52,PI+.12)),8);
 const boats=[[820,64],[845,72],[905,70],[930,62],[560,90],[590,104],[250,60],[60,58],[1180,70],[1210,84]];
 for(const v of [0,1,2])plant(wild.dory,boats.filter((_,i)=>i%3===v).map(([s,l],i)=>sea(s,l,2*i+v)),{k:v,key:'swell',code:bob});
 const race=Array.from({length:12},(_,i)=>[440+34*i+20*dice(i,1),190+110*dice(i,2)]).concat([[30,120],[150,210],[260,170]]).filter(([s,l])=>roadClear(at(s,l),s,70));
 for(const v of [0,1,2,3])plant(wild.racer,race.filter((_,i)=>i%4===v).map(([s,l],i)=>sea(s,l,-.7+.3*dice(i,v),1.25)).filter(afloat),{k:v+1,key:'race',reach:40,code:sailing})
}
// The start: a deck over the drop with campers and a crowd, flags, and more people
// under the crag.
function startLine(){
 const {stand,pen,dice}=azure;
 for(let s=8;s<52;s+=4){box(s+2,13.6,.05,8.2,.3,4.05,0xa87c54,surface.wood);box(s+2,17.5,1.2,.14,.14,4,0xe8d8c0);box(s,17.5,.7,.16,1.1,.16,0xe8d8c0);if(s%8===0)box(s,16.6,-5,.5,10,.5,0x6a4c38,surface.wood)}
 for(const s of [8,52])box(s,13.8,1.2,7.4,.14,.14,0xe8d8c0);
 [[16,0],[42,1]].forEach(([s,k])=>wild.camper(pen(stand(s,14.6,.2,PI/2+.15*k)),k));
 for(let i=0;i<34;i++){const right=i%3>0,s=right?10+40*dice(i,1):4+66*dice(i,1),l=right?10.2+2.2*dice(i,2):-(10.2+1.3*dice(i,2));azure.passer(pen(stand(s,l,right?.2:bank(s,-1,-l),.8*dice(i,3)-.4)),i)}
 azure.flags([-1,1].flatMap(d=>[2,14,26,38,50,62,74].map(s=>stand(s,d*9.1,.1,PI/2))))
}
// The meadows before Light City: flowers in rows, a mill, a farm and boats that come home.
const fields=[[4716,4884],[5024,5196]],inField=(s,l)=>l<37&&fields.some(([a,b])=>s>a-3&&s<b+3),dahlias=[0xf0566a,0xffb43c,0xe8e0f0,0xb84a9a,0xff7a3c,0xd83050,0xffd45a];
function meadows(){
 const {stand,pen,plant,dice}=azure,sea=(s,l,turned=0,k=1)=>stand(s,l,water(s),turned,k),near=[];
 for(const [a,b] of fields)for(let r=0;r<11;r++){
  const l=13.4+2.1*r,tint=dahlias[(r*3+(a>5000)*2)%7],high=i=>.55+.2*dice(i,r);
  for(let s=a;s<b;s+=6){
   const e=s+6,f=(s,x,h)=>at(s,-(l+x+out(s,-1)),bank(s,-1,l+x)+h),h=high(s),g=high(e);
   quad(surface.leaf,f(s,-.75,-.1),f(s,-.45,h),f(e,-.45,g),f(e,-.75,-.1),0x4a6a34);quad(surface.leaf,f(s,.75,-.1),f(s,.45,h),f(e,.45,g),f(e,.75,-.1),0x4a6a34);quad(surface.leaf,f(s,-.45,h),f(s,.45,h),f(e,.45,g),f(e,-.45,g),tint);
   if(r<3)for(const x of [1.5,4.5])near.push([stand(s+x,-(l+out(s,-1)),bank(s+x,-1,l)-.12,0,1),tint,s])
  }
 }
 grove(wild.blooms,1,near,{detail:true});
 const mill=stand(4962,-44,bank(4962,-1,43)-.4,.45);wild.mill(pen(mill));plant(wild.sails,[mill.clone().multiply(new T.Matrix4().makeTranslation(0,wild.axle,-wild.snout))],{key:'mill',code:'transformed.xy=rot(.5*t)*transformed.xy;'});
 wild.barn(pen(stand(5228,-33,bank(5228,-1,33)-.2,.5,1.1)));wild.barn(pen(stand(4690,-52,bank(4690,-1,43)-1.5,-.4)));
 wild.diner(pen(stand(4896,9.8,.35)));[[4920,1],[4928,2]].forEach(([s,k])=>wild.camper(pen(stand(s,12.4,.05,PI/2+.1*k)),k));
 for(let s=4914;s<4936;s+=4)box(s,12.6,-.2,5.8,.3,4.05,0x9a7450,surface.wood),box(s,12.6,-6,.5,12,.5,0x5a4236,surface.wood);
 isles([[4330,250,1,1.7],[4660,190,4,1.6],[4800,260,5,2.1],[5090,170,2,1.3],[5250,230,3,1.8]]);
 for(const v of [0,1,2])plant(wild.dory,[[4640,80],[4760,60],[4830,95],[5010,70],[5130,60],[5300,75]].filter((_,i)=>i%3===v).map(([s,l],i)=>sea(s,l,2*i+v)),{k:v,key:'swell',code:bob});
 for(const v of [1,3])plant(wild.racer,Array.from({length:5},(_,i)=>sea(4420+190*i+60*v,130+110*dice(i,v),-.7+.4*dice(i,v+3),1.4)).filter(afloat),{k:v+1,key:'race',reach:40,code:sailing})
}
// Balloons over the bay: a flock beside the jump, and some to look at before it.
function balloons(){
 const list=[[1010,52,4],[1052,34,20],[1085,74,8],[1120,44,34],[1150,62,15],[1196,48,26],[1075,120,44],[1160,130,30],[470,120,46],[600,170,62],[760,140,38],[330,190,70],[60,200,54]];
 for(const k of [0,1,2,3,4])azure.plant(azure.balloon,list.filter((_,i)=>i%5===k).map(([s,l,y],i)=>azure.stand(s,l,y,i+k,1.15)),{k,key:'float',reach:8,code:'transformed+=vec3(4.*sin(t*.05),2.5*sin(t*.13),0.);'})
}
// Snow Peak is one slope toward -z: its ground is as high as the road is at the
// same z, so between the hairpins it always runs from one bend up to the next.
function peakHeight(z,near){
 let i=min(floor(near),centers.length-2);
 while(i<centers.length-2&&centers[i+1].z>z)i++;while(i>0&&centers[i].z<z)i--;
 return mix(centers[i].y,centers[i+1].y,clamp((centers[i].z-z)/(centers[i].z-centers[i+1].z)))
}
// How far that ground lies above the road's own level, l metres to the side.
const rise=(s,l)=>{const p=at(s,l);return peakHeight(p.z,s)-p.y};
// The snow lies in waves, as high as the road at its edge.
const wave=(s,l)=>abs(l)<14?0:sin(PI*clamp((abs(l)-14)/29))*(2.6*drift(s,19,l<0?71:72)-.5),snowAt=(s,l)=>rise(s,l)+wave(s,l);
const shelves=[14,18.5,23,29,36,43];
function hillside(s,d){
 const e=s+2,ice=snowy(s),o=9.5+out(s,d),o2=9.5+out(e,d),ground=(s,a,first)=>at(s,d*a,first?.2:snowAt(s,d*a)),{dice}=azure;
 [o,...shelves].forEach((a,i,all)=>{
  if(i===all.length-1)return;const b=all[i+1],a2=i?a:o2,high=snowAt(s,d*b)-(i?snowAt(s,d*a):0),steep=abs(high)>.9*(b-a),c=new T.Color(steep?ice?0x76748a:0x7a5a4c:ice?[0xe2e5f4,0xd4d8ea][i%2]:[0x5e5632,0x57542f][i%2]).multiplyScalar(.95+.1*dice(s,i));
  quad(steep?surface.rock:ice?surface.snow:surface.grass,ground(s,a,!i),ground(s,b),ground(e,b),ground(e,a2,!i),c)
 })
}
// What grows and lies on the slopes of Snow Peak from a to b.
const taiga=(a,b)=>()=>{
 const {dice,stand}=azure,lists={spruce:[[],[]],white:[[],[]],far:[[]],wood:[[]],rock:[[]],bank:[[]],shrub:[[]]};
 const put=(name,k,s,l,y,size,tint=0xffffff)=>{const all=lists[name];all[k%all.length].push([stand(s,l,y,6*dice(k,91),size),tint,s])};
 for(let s=a+2,k=a*7;s<b;s+=5)for(const d of [-1,1]){
  const edge=9.5+out(s,d);
  if(!(d>0&&onRight(s))&&s<8690)for(let r=0;r<6;r++){
   k++;const e=min(b-1,s+5*dice(k,1)),l=d*[17+4*dice(k,2),24+6*dice(k,2),34+8*dice(k,2),48+16*dice(k,2),70+22*dice(k,2),98+30*dice(k,2)][r];
   if(dice(k,3)>(s>8300?.28:.42)||onPiste(e,l)||d<0&&(nearObservatory(e)||inVillage(e)&&r<3||e>8430&&r<3)||nearArch(e)&&r<2)continue;
   const p=at(e,l);if(!roadClear(p,e,r<3?15:18))continue;
   const y=r<3?snowAt(e,l):terrain.facet(p.x,p.z)-p.y;let size=(.7+.6*dice(k,7))*(r<3?1:1.25);
   // Below the road only tops that leave the view free.
   if(y<-1.5&&r<4){if(y+11*size>3)size=(3-y)/11;if(size<.45)continue}
   put(r>2?snowy(e)?'far':'wood':snowy(e)?'white':'spruce',k,e,l,y-.5,size,[0xffffff,0xe8f0ff,0xdce6f4][k%3])
  }
  k++;const e=s+4*dice(k,1);if(d>0&&onRight(e)||abs(e-total)<9)continue;
  if(snowy(e)){if(dice(k,3)<.72)put('bank',k,e,d*(edge+.9+1.2*dice(k,2)),.05,.55+.5*dice(k,4))}else if(dice(k,3)<.5)put('shrub',k,e,d*(edge+1.4),.1,.6+.4*dice(k,4),fresh[k%4]);
  if(dice(k,5)<.22&&!(d<0&&inVillage(e))){const l=d*(13+9*dice(k,6));put('rock',k,e,l,snowAt(e,l)-.4,.6+.9*dice(k,8))}
 }
 // In a hairpin the road behind comes back into the picture.
 const o={passed:500},low={...o,detail:true},trees={tree:true};
 lists.spruce.forEach((list,k)=>grove(wild.spruce,k+1,list,trees));lists.white.forEach((list,k)=>grove(wild.white,k+1,list,trees));
 grove(wild.white,3,lists.far[0],trees);grove(wild.spruce,3,lists.wood[0],trees);
 grove(summit.rock,1,lists.rock[0],o);grove(summit.bank,2,lists.bank[0],low);grove(wild.shrub,2,lists.shrub[0],low)
};
// The village: chalets on both sides of the road, a market, trees full of lights and a
// chapel on the hill; and the arch of ice above it.
const inVillage=s=>s>7728&&s<7934,archAt=8336,nearArch=s=>abs(s-archAt)<20,onPiste=(s,l)=>l<-40&&s>7575&&s<7705;
function village(){
 const {pen,stand,plant,dice}=azure,trees=[[],[]],hill=(s,l)=>{const p=at(s,l);return abs(l)<43?snowAt(s,l):terrain.facet(p.x,p.z)-p.y};
 for(const [s,k] of summit.lodges)summit.chalet(pen(stand(s,13.2+out(s,1),.1)),k,-34);
 [7744,7765,7787,7809,7874,7895,7917].forEach((s,i)=>{const l=-(17+5*dice(i,3)+out(s,-1));summit.chalet(pen(stand(s,l,max(.2,hill(s,l)-1.2),.12-.24*dice(i,4))),i+1,-9)});
 [[7756,-52],[7800,-58],[7890,-50],[7930,-56]].forEach(([s,l],i)=>summit.chalet(pen(stand(s,l,hill(s,l)-.8,.3-.6*dice(i,8))),i+2,-9));summit.chapel(pen(stand(7826,-64,hill(7826,-64)+1,.35,1.3)));
 for(let s=7732,k=0;s<7934;s+=11,k++)for(const d of [-1,1])if(abs(s-summit.lift)>9&&!(d>0&&onRight(s)))trees[k%2].push(stand(s,d*(12+out(s,d)),.1,k,.55+.15*dice(k,d)));
 for(let i=0;i<46;i++){const s=7730+206*dice(i,1),d=dice(i,2)<.65?-1:1,m=pen(stand(s,d*(10.4+out(s,d)+1.4*dice(i,3)),.2,1.6*dice(i,4)-.8));i%4===1?summit.snowman(m,i):i%4===2?summit.skier(m,i):azure.passer(m,i)}
 for(const [s,d] of [[7754,-1],[7776,-1],[7798,-1],[7884,-1],[7906,-1]])metro.stall(pen(stand(s,d*(11.4+out(s,d)),.2)),s);
 // The finish: trees with lights, bowls of fire, flags and everyone who came to see it.
 const poles=[];for(const d of [-1,1]){
  for(let s=8700,k=0;s<8864;s+=18,k++)trees[k%2].push(stand(s,d*(15.5+out(s,d)),snowAt(s,d*15.5)-.2,k,.85));
  for(let s=8703;s<8850;s+=18)if(abs(s-total)>8)poles.push(stand(s,d*(9.6+out(s,d)),.1,PI/2));
  for(let s=8716,k=0;s<8838;s+=1.25,k++)if(abs(s-total)>5&&dice(k,d+3)<.8){const u=.7+2.6*dice(k,d+5);(k%6?azure.passer:summit.skier)(pen(stand(s,d*(9.5+out(s,d)+u),.2,.6*dice(k,d+7)-.3)),3*k+d)}
 }
 azure.flags(poles);trees.forEach((list,k)=>plant(summit.feast,list,{k,tree:true}));
 const fires=[];for(let s=8698;s<8860;s+=18)for(const d of [-1,1])if(abs(s-total)>8)fires.push(stand(s,d*(10+out(s,d)),.2));for(const s of [7740,7820,7930])fires.push(stand(s,-10-out(s,-1),.2));
 plant(summit.bowl,fires);azure.fires(fires.map(m=>m.clone().multiply(new T.Matrix4().makeTranslation(0,1.95,0))));
 summit.iceArch(pen(stand(archAt,0,0,-PI/2)));azure.fireworks(stand(9080,130,16,-PI/2,.83))
}
// The slope on the hill outside the hairpin, lit for the night: lamps, skiers with
// torches and a chairlift.
function skiSlope(){
 const {pen,plant,dice}=azure,o=at(7640),a=angles[7640],place=(out,along,up=0)=>{const x=o.x-cos(a)*out+sin(a)*along,z=o.z-sin(a)*out-cos(a)*along;return V(x,terrain.ground(x,z,{}).y+up,z)},way=t=>34*sin(t*8.4)*(1-.35*t),p=pen(new T.Matrix4()),torches=[];
 const n=62,far=t=>62+318*t,edge=(i,side,up)=>{const t=i/n;return place(far(t),way(t)+side*(8.5-2*t),up)};
 for(let i=0;i<n;i++){
  for(const [u,v] of [[-1,-.33],[-.33,.33],[.33,1]])quad(lit,edge(i,u,.7),edge(i,v,.9),edge(i+1,v,.9),edge(i+1,u,.7),i%2?0x5a6c9c:0x62749f);
  for(const s of [-1,1])if((i+(s>0)*3)%6===0){const q=edge(i,s*1.16,0);p.put('stem',q.x,q.y+3.6,q.z,.12,8,.12,iron);p.put('ball',q.x,q.y+7.8,q.z,.5,.5,.5,0xffe0a8,lit);flare(group,V(q.x,q.y+7.8,q.z),9,0xffc890,.55)}
  if(i%2){const q=edge(i+dice(i),1.1*sin(i*1.9)*.6,1.6),m=new T.Matrix4().setPosition(q);torches.push(m)}
 }
 plant((p,k)=>{p.put('dot',0,0,0,.45,.7,.45,0xff9a40,lit);p.box(0,-.6,0,.4,1.2,.3,0x2a3050)},torches,{key:'torch',code:'transformed*=.85+.25*sin(t*7.);transformed.x+=2.*sin(t*.5);'});
 // The lift, beside it.
 const line=t=>place(56+330*t,-58,0),tops=[];for(let i=0;i<=8;i++){const q=line(i/8);p.put('post',q.x,q.y+5,q.z,.35,13,.35,0x5a5870);p.box(q.x,q.y+11.4,q.z,.5,.4,5,0x5a5870,surface.plain,-a+PI/2);tops.push(q.clone().add(V(0,11,0)))}
 for(let i=0;i<8;i++)for(const d of [-2.2,2.2]){const u=V(sin(a),0,-cos(a)).multiplyScalar(d),[q,r]=[tops[i].clone().add(u),tops[i+1].clone().add(u)];wild.limb(p,[[q.x,q.y,q.z,.09],[r.x,r.y,r.z,.09]],iron,3);for(const t of [.25,.75]){const c=q.clone().lerp(r,t);p.box(c.x,c.y-1.6,c.z,.1,3,.1,iron);p.box(c.x,c.y-3.1,c.z,1.8,.8,.6,0xd8504a,surface.plain,-a);p.box(c.x,c.y-2.2,c.z,.3,.3,.3,0xffd08a,lit)}}
}
const iron=0x2a2438;
// The village stands right of the road, over the drop.
const onRight=s=>abs(s-summit.lift)<14||[...summit.lodges.keys()].some(x=>abs(x-s)<12);
function detail(start,{put,light,add}){
 for(let s=start;s<start+64;s+=2){
  if(tunnel(s)||tunnel(s-8)||tunnel(s+8)||s>=bridgeIn-14&&s<bridgeOut+14)continue;
  const city=town(s),railing=quay(s),quiet=crossings.some(x=>abs(s-x)<26);
  const sign=[-4,-2,0,2,4].some(j=>arrows.has(s+j));
  if(city){
   if(quiet)continue;
   for(const d of [-1,1]){
    // Kerb bollards between the existing posts (the quay railing has its own),
    // promenade lamps between the street lights.
    if(s%8===2&&!sign&&!(railing&&d>0))put('bollard',s%16===10?1:2,s,kerb(s,d*7.5),.2,1,1,1,dr()*PI);
    if(s%32===16&&!sign)put('lamp',1,s,kerb(s,d*7.95),.2,1)
   }
   continue
  }
 }
 // Landmarks come after the loop so the trees keep their places. All sit on
 // ground the sections build: the ridge step (to 46 m left) and the sea drop.
 const j=(start+32)/64,mid=start+32,away=s=>!town(s)&&!tunnel(s-40)&&!tunnel(s+40)&&!(s>=bridgeIn-40&&s<bridgeOut+20)&&!onPeak(s)&&s>60;
 const sea=s=>away(s)&&!inValley(s),stops=[4896];
 // Wind farms on the ridge of Sun Pass, turned to face the
 // oncoming car; the rotor shares the mast's transform.
 if(j%6===2||j%6===3)for(const s of [mid-16,mid+16])
  if(away(s)&&away(s+40)&&s<cityIn){
   const k=.9+.2*dr();add('rotor',put('mill',1,s,-45,13.6,k,k,k,.3))
  }
 // The power line on the ridge of Lighthouse Bay: a pylon every 128 m, sagging wires to the next.
 const pylon=s=>s%128===0&&s>bridgeOut+40&&s<lowIn;
 if(pylon(mid)){
  put('pylon',1,mid,-44,13.4,1);
  const frame=s=>new T.Matrix4().compose(at(s,-44,13.4),new T.Quaternion().setFromEuler(new T.Euler(0,-angles[s],0,'YXZ')),V(1,1,1));
  const a=frame(mid),b=frame(mid+128),tips=props.pylon.tips,along=V(1,0,0);
  for(let i=0;pylon(mid+128)&&i<tips.length;i+=3){
   const A=V(...tips.slice(i,i+3)).applyMatrix4(a),B=V(...tips.slice(i,i+3)).applyMatrix4(b);
   const P=t=>A.clone().lerp(B,t).add(V(0,-14*t*(1-t),0));
   for(let n=0;n<8;n++){
    const p=P(n/8),v=P(n/8+1/8).sub(p),len=v.length();
    add('wire',[1,mid+16*n+8,-44,0,0,0,0,0,0,0,1,new T.Matrix4().compose(p.addScaledVector(v,.5),new T.Quaternion().setFromUnitVectors(along,v.normalize()),V(len,1,1))])
   }
  }
 }
 // The sea side.
 for(let s=start;s<start+64;s+=2){
  if(!sea(s)||stops.some(x=>abs(x-s)<11))continue;
  // Low lamps behind the rail, halfway between the ridge side's lamps (every
  // 32 m), clear of the trees on the drop and of the bend arrows.
  if(s%32===16&&s%22>3&&s%22<19&&![-4,-2,0,2,4].some(j=>arrows.has(s+j)))light('globe',put('lantern',1,s,8.1,.23,1));
 }
 // Life in the air, circling or drifting round these points (see `moving`):
 // gull flocks over the drop and the harbour, the lighthouse beams, and over
 // the bay a balloon every third section with paragliders between, above the
 // gulls. Both stay over their section's middle, so their paths never meet.
 const harbor=quay(mid)&&abs(mid-wheel)>80;
 if((sea(mid)||harbor)&&!tunnel(mid-40)&&!tunnel(mid+40)&&dr()<.6){
  const s=mid+dr()*40-20,l=26+dr()*24,y=10+dr()*10,n=3+floor(dr()*4);
  for(let i=0;i<n;i++){const k=1.2+dr()*.5;put('gull',i<3?1:2,s+dr()*12-6,l+dr()*12-6,y+dr()*5,k,k,k,dr()*6)}
 }
 if(sea(mid)&&j%3!==1&&dr()<.35)put('glider',1,mid,40+dr()*30,33+dr()*12,1,1,1,dr()*6);
 if(lighthouseAt>=start&&lighthouseAt<start+64)put('beam',1,lighthouseAt,capeAt,lampAt,2.6);
}
// The shape of the land (terrain.js).
function land({d,side,z:sz},yr,M,x,z){
 const {smooth,ramp,ridges}=terrain,isle=max(0,ridges(x+5e3,z,1/600,.57)*170-96)*smooth(260,600,d);
 // A fjord under the bridge: the road leaves its walls as straight as they get.
 const gorge=ramp(sz,bridgeIn+14,bridgeOut-14,22);
 let y;
 if(side<0){
  // The road runs along the foot of the range: rising faster than the line of
  // sight over the ridge and its trees, so the slopes show above them, to snowy
  // peaks of 500-700 m some 700 m away.
  const cliff=yr+(d<43?.48*(d-8)-2.3:14.5+(d-43)*.56)+400*M*smooth(43,650,d);
  const town=yr-.5+max(0,d-260)*.5+400*M*smooth(260,900,d);
  y=mix(cliff,town,ramp(sz,cityIn,cityOut,60)+ramp(sz,lowIn,cityEnd,60));
  y=mix(y,-32+max(0,d-170)*.5+400*M*smooth(170,800,d),gorge);
  if(d<300&&sz>bridgeOut-90&&sz<bridgeOut+90)y=dug(x,z,y)
 }else{
  const sea=max(-34,yr-13-(d-12)*1.2)+isle;
  // Behind the lake of Pine Valley low hills: higher ones would hide the low sun.
  const lake=sea-isle+(max(0,d-280)*.25+110*M*smooth(280,700,d))*ramp(sz,cityOut,bridgeIn,60);
  y=mix(lake+isle*(1-ramp(sz,cityOut,bridgeIn,60)),max(-34,yr-.5-max(0,d-300)*.25),ramp(sz,quayEnd,cityOut,40)+ramp(sz,finalCity,promenade,50));
  y=mix(y,-34+isle,gorge);
  // The island under the lighthouse, flat on top: a tile has a point every 16 m.
  const c=at(lighthouseAt,capeAt),r=Math.hypot(x-c.x,z-c.z);
  y=max(y,c.y+lampAt-46-.7*max(0,r-26)+30*(M-.5)*smooth(26,60,r))
 }
 return sz>cityEnd-60?mix(y,peak(x,z,sz,d,M),smooth(cityEnd-60,cityEnd+60,sz)):y
}
// Snow Peak: the slope of the hairpins (peakHeight), a range rising to its left
// that sinks away toward the top, and on the right the fall to the sea. Past the
// finish the land drops on all sides, but for a horn of rock that marks the top
// from as far as Light City.
function peak(x,z,sz,d,M){
 const {smooth}=terrain,a=centers[cityEnd],b=centers[total],h=peakHeight(z,sz);
 const q=x-mix(a.x,b.x,(a.z-z)/(a.z-b.z))-88,wide=max(0,abs(q)-165),high=smooth(7900,8650,sz);
 let y=h-1.6*(1-smooth(43,75,d))+26*(M-.4)*smooth(45,140,d);
 y+=q<0?mix(.3,-.45,high)*wide+300*M*smooth(0,500,wide)*(1-.8*high):-.5*wide;
 const beyond=smooth(total+60,total+330,sz)*smooth(40,160,d);
 y=mix(y,max(h-12-(d-40)*.3,8)+170*M*smooth(500,1500,d),beyond);
 const horn=at(9010,-175);
 return max(-34,y,horn.y+105-1.05*Math.hypot(x-horn.x,z-horn.z)+90*(M-.5))
}
// Trees stay out of the cities, off the water and below the top.
const forest=(s,side)=>s<8450&&!onPiste(s,43*side)&&(side<0?terrain.ramp(s,cityIn,cityOut,60):0)+terrain.ramp(s,quayEnd,cityOut,60)*(side>0)+terrain.ramp(s,finalCity,cityEnd,60)<.3;
// The evening over the bay before Light City: the sun a ball of gold beside its towers.
const golden={...skies.sunset,sun:[.37,.118,0xffc868,10],light:[.72,.4,0xffa450,4],sky:[0xff9450,0xe0647a,0x4a3c94,0x5a3c38],glow:[0xff9a40,.5,3.6],
 ambient:[0xb6b2ea,0x9c7060,1.65],haze:[.0009,160],clouds:[0xffc48c,0x96587c,.44],peaks:[.9,0xb4748c,0xf0a07c,0xfcd0a8],stars:.08,lamps:.3,gain:[1.03,1,.95]};
const sunset={...skies.sunset,haze:[.0009,160]},night={...skies.night,haze:[.0011,140]};
addWorld('sunset',{
 name:'Sunset Pass',length:total,
 medals:[14800,13050,12360,12160],drift:[100000,180000,270000,400000],
 bends,
 // From 24 m above the bay down to the harbour, up through the tunnel to the
 // bridge, down the cliffs to Light City, and 150 m up Snow Peak.
 height:s=>14-6*ease(s,420,900)-8*ease(s,1150,1500)+10*ease(s,2850,3150)+26*ease(s,3090,3480)+20*ease(s,3380,3760)-50*ease(s,4150,5350)
  +60*ease(s,cityEnd,7700)+60*ease(s,7500,8500)+30*ease(s,8250,8850)-30*ease(s,8900,9400),
 // A boulevard along the harbour, a wide one into Light City, a narrow climb.
 width:s=>14+4*ease(s,1510,1600)-4*ease(s,2200,2290)+4*ease(s,5420,5510)-4*ease(s,6370,6460)-2*ease(s,7080,7140)+2*ease(s,8420,8480),
 sectors:[[0,'Sun Pass'],[cityIn,'Harbor City'],[valley,'Mountain Road'],[finalCity,'Light City'],[cityEnd,'Snow Peak']],
 district,
 // The first mountain is a headland, falling to the sea on the right.
 tunnels:[[290,410,48,.7],[cityOut,valley,64,.45]],
 crossings:[{at:[2620],side:-1,lead:214},{at:[6190],side:-1,lead:255}],
 pads:[[220,1.65],[640,1.65],[1570,1.65],[1840,4.7],[2490,1.65],[3730,4.7],[4840,1.65],[5430,4.7],[5990,4.7],[6480,1.65],[7790,1.65],[8520,4.7]],
 ramps:[[1090,1.65],[3900,4.7],[8630,1.65]],
 busJump:6690,
 // One car in the bay, one in the tunnel, one on the cliffs, one in the village.
 traffic:{seed:11,bus:1,oncoming:[[710],[2990],[4740],[7690]]},
 signs,
 streets,
 rain:[[finalCity-120,snowIn-120,.35,200],[finalCity,snowIn,.65,300]],thunder:[[finalCity+80,cityEnd]],neon,
 snow:[[snowIn,1e5]],
 litter:[[-40,1500],[bridgeOut+20,finalCity]],
 leaves:s=>!town(s)&&!inValley(s)&&!onBridge(s)&&!onPeak(s),
 // Both cities, the funfair, a ship that leaves the harbour, the woods by day, the waterfall
 // at Star Bridge, and the feast on Snow Peak.
 sounds:[{play:'crowd',at:[30,16],reach:140,level:.5},{play:'city',from:cityIn,to:cityOut,level:.5},{play:'horn',at:[1440,96],lead:160,level:.3},{play:'crowd',at:[wheel,30],reach:280,level:.6},
  {play:'birds',from:valley+40,to:bridgeIn,level:.6},{play:'falls',at:[4034,-124],reach:460},{play:'birds',from:bridgeOut+40,to:5250,level:.35},
  {play:'city',from:finalCity,to:cityEnd,level:.5},{play:'crowd',at:[6500,50],reach:300,level:.5},{play:'fireworks',at:[9080,130],reach:1500,level:.7},{play:'crowd',at:[total+10,14],reach:240,level:.7}],
 // The open bay, a calm harbour, none by the lake, in the streets or on the mountain.
 surf:s=>quay(s)?.4:within(streets,s)||inValley(s)||onPeak(s)?0:onBridge(s)?.3:1,
 rail:(s,d)=>!town(s)&&(d>0&&s>=bridgeOut&&s<finalCity?'wall':true),
 lamp:(s,d)=>d<0&&(s<3504||s>3592)||onBridge(s)||town(s),
 sights:[['Ferris wheel',412,wheel],['Star Bridge',valley+2,pylons[0]],['Waterfall',bridgeIn-20,bridgeOut],['Lighthouse',bridgeIn+20,lighthouseAt],['Light City',4640,gate],['Observatory',8060,total],['Laser',6800,total],['Lanterns',8400,total]],
 // The height of the slopes of Snow Peak beside the road, for what is cut into them.
 slope:snowAt,
 setup,landmarks,build,side,detail,land,forest,
 // A sunset over the bay, night in Harbor City and a bright day at the end of the
 // tunnel behind it. From Star Bridge on the sun sinks again, through a golden afternoon,
 // and stands low beside Light City for as long as you drive toward it. There it is night,
 // with the aurora over Snow Peak.
 light:[[0,0,sunset],[960,540,night],[cityOut+20,120,{...skies.noon,haze:[.0008,220]}],
  [bridgeIn+20,400,{...skies.afternoon,haze:[.0009,160],lamps:0}],[4180,400,golden],[4980,420,night],[cityEnd,1750,{...night,aurora:1}]],
 colors:{
  road:0x9d929c,line:[0xffb860,0xfff0dc,0xe0cfc4],zebra:0xffefda,verge:[0x8a7c80,0x665a62,0x9a8c90],
  rail:[0xaaa2a8,0xd8c0b8,0x5c5660,0xffbd66],lamp:[0x34303c,0x302c38,0xfff0c4,0xff975e],bend:[0x381c38,0xffbd5a,0xff5d19],
  tunnel:[0xc8a898,0xa88878,0x5e4850,0xc8987c,0x4a3a42,0x6a5658,0x8a7068,0x40343c],
  tunnelLight:[0xffe6ac,0xff8a43,0xffaa62,0xfb975a,0xffd791],
  portal:[0x7a5a4c,0x846454,0xb09a92,0xa08c86,0xffc28a],
  land:{soil:[0x57502f,0x6a5c36],rock:[0x7a5a4c,0x967060],peak:[0x86707a,0x9c8690],snow:[0xe8e2ea,0xf8f0f0],shore:0xc09a78,drawn:1},
  trees:[0x2a3f30,0x36503a,0x5a4a2c,0x7a5230,0x24382e]
 },
 // Pine Valley in the daylight: granite and fresh green.
 areas:[[1190,340,{road:0x81788e,bend:[0x1a203e,0xffdc81,0xe37547],lamp:[0x2a3046,0x594968,0xffecd3,0xffad74],tunnelLight:[0xffe6ac,0xff8a43,0x48ffe7,0x42cbd8,0xffd791]}],
  [cityOut,240,{road:0x98989a,rail:[0xa4a6b0,0xc7d7de,0x5a5660,0xff8945],portal:[0x74726e,0x7e7c76,0xb0aca4,0xa09c94,0xffc28a],
  land:{soil:[0x466430,0x64803e],rock:[0x74716c,0x96928a],peak:[0x8c8a90,0xa6a4a8],snow:[0xeef2f8,0xfafcff],shore:0xb8ac94},trees:[0x2a4c36,0x2f5433,0x24442e,0x3d6338]}],
  [bridgeOut,600,{}],
  [5000,480,{road:0x786987,line:[0xffb354,0xe7fbff,0xdedaff],bend:[0x231332,0x74f4ff,0xff4481],lamp:[0x201c38,0x353056,0xe2f3ff,0x84baff]}],
  [6830,480,{land:{drawn:0},road:0x8992aa,verge:[0xb6c4df,0xe1e9fa,0xbcc4dd],rail:[0xa8b4d0,0xdee6ff,0x5f6a88,0x81efff],bend:[0x1e2350,0xffcf65,0xee6434]}]],
 tints:{leaf:[0xc0452a,0xd9772f,0xe0a03a,0x9a3a34],round:[0xb8463c,0xdc8a48,0x9c3a48,0x7a7a3c,0xd0604e],pine:[0x385840,0x2a4434,0x4d6e4a],cypress:[0x3c5a3e,0x2e4a38,0x5e6a34],rock:[0x8d6a58,0x7a5a4c,0x9a7a66,0x6e5648]}
});
})();
