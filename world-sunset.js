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
// A city street with the water on its right, and the pines of the mountains.
const quay=s=>s>=cityIn&&s<quayEnd||s>=promenade&&s<cityEnd,pines=s=>inValley(s)||s>=bridgeOut&&s<bridgeOut+240||onPeak(s);
// From lowIn on the cliffs make way for low meadows, with Light City behind them.
const inMeadows=s=>s>=lowIn&&s<finalCity;
// Where the view on the right is what counts, and no trees stand along the drop.
const open=s=>s>400&&s<660||s>bridgeOut&&s<4430||s>4760&&s<5020;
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
function tree(s,l,y,r,root=0){
const tall=pines(s)||rnd()<.17;
if(tall){
 shape(trunk,s,l,y+2*r-root/2,.24*r,5.3*r+root,.24*r,0x4a342c);
 let w=1.5+rnd()*.9;
 for(let j=0;j<4;j++){
  const radius=(w-j*.3)*r;
  shape(pine,s,l,y+(3.6+j*1.51)*r,radius,4.7*r,radius,(snowy(s)?[0x1c2c28,0x2a3e36,0x6a7a80,0xdde2f0]:[0x1f3329,0x2a4434,0x385840,0x4d6e4a])[j],solid,rnd()*2);
 }
 return;
}
r*=.83+.33*rnd();
shape(trunk,s,l,y+2.6*r-root/2,.22*r,5.6*r+root,.22*r,0x54392e,solid,0,rnd()*.23-.11);
let colors=[[0x7c2c34,0xb8463c,0xe8794e],[0x6a2a3c,0x9c3a48,0xd0604e],[0xa85a34,0xdc8a48,0xffc070],[0x3e4a2c,0x5e6a34,0x8a8a44]][floor(rnd()*4)];
for(let j=0;j<6;j++){
let k=2.1*r*(.72+rnd()*.36);shape(leaf,s+r*cos(j*2.4),l+r*sin(j*2.4),y+(4.2+j*.45)*r,k,k*.93,k,colors[floor(j/2)],solid,rnd()*4,rnd()*2)}}
function building(s,d){
const old=s<finalCity,quiet=crossings.some(x=>abs(x-s)<26);
const h=old?7+floor(2*rnd())*3:10+floor(4*rnd())*3;
const wall=old?[0x874855,0xb36a60,0x36616b][floor(rnd()*3)]:[0x392c59,0x432249,0x422f54][floor(rnd()*3)];
const accent=old?0xffcb77:(rnd()>.5?0x76ecff:0xf0469b);
if(quiet){
 // A plain dark wall behind the zebra keeps the walker readable; what shines on it
 // starts above their head. In Harbor City it's a warehouse with tall windows.
 boxOut(s,d*16,2.9,8,7.3,16,old?0x4a3040:0x362b4a);
 boxOut(s,d*12,6.6,.37,.11,15,0x976378);
 if(old){
  boxOut(s,d*16,8,8,3,16,wall);boxOut(s,d*16,9.7,8.6,.4,16,0x3a2734);
  boxOut(s,d*11.9,2.9,.3,.25,16,0xb98a78);
  for(const j of [-4,0,4]){
   boxOut(s+j,d*11.95,4.7,.12,2.7,2.7,0xffbf74,lit);
   for(const k of [-.45,.45])boxOut(s+j+k,d*11.86,4.7,.1,2.7,.12,0x4a3040);
   boxOut(s+j,d*11.86,5,.1,.12,2.7,0x4a3040);boxOut(s+j,d*11.9,6.25,.3,.35,3.2,0xb98a78)
  }
 }else{
  boxOut(s,d*11.74,6.3,.14,.12,15,accent,lit);
  for(let j of [-4,0,4]){
   boxOut(s+j,d*11.91,4.4,.15,1.9,3.2,0x51436c);
   boxOut(s+j,d*11.8,5.48,.21,.08,3.2,0xffcb98,lit)
  }
 }
 for(let j of [-6,-2,2,6])boxOut(s+j,d*11.8,3,.6,6,.45,0x39314b);
 return
}
if(old){
 // Terracotta pitched roof, striped shade and warm lamps.
 const peak=atOut(s,d*15,h+3.4);
 for(let k of [-1,1]){
  const a=atOut(s+7.7*k,d*15,h);
  const e=V(5.2*cos(angles[s]),0,5.2*sin(angles[s]));
  quad(surface.roof,a.clone().sub(e),a.clone().add(e),peak.clone().add(e),peak.clone().sub(e),k<0?0xc0604a:0xa04c3c)
 }
 for(let j=-6;j<=6;j++)boxOut(s+j,d*9.15,3.54,1.66,.25,1.02,j%2?0xe89470:0xffe6c6,solid,0,d*.28);
}else{
 boxOut(s,d*9.75,h-.3,.2,.11,15,accent,lit);
 if(rnd()>.58){
  for(let j of [-6,6])boxOut(s+j,d*9.5,h*.5+2,.26,h-4,.24,accent,lit)
 }else{
  boxOut(s,d*15,h+1.36,8,2.6,11,wall);
  boxOut(s,d*15,h+2.7,8,.12,11,accent,lit)
 }
}
boxOut(s,d*15,h+.18,10.6,.38,15.4,0x21182e);
boxOut(s,d*13,h+.94,2,1.58,4,0x4a304c);
for(let f of [-6,-4,-2,0,2,4,6]){
 boxOut(s+f,d*9.76,1.46,.11,2.77,.079,0x36213c);
 boxOut(s+f,d*9.77,2.13,.14,.083,1.88,0x281735);
 boxOut(s+f,d*9.78,.44,.17,.22,1.86,0x562b40);
}
for(let j of [-7,0,7])boxOut(s+j,d*9.58,1.91,.54,3.8,.46,0x41213a);
boxOut(s,d*8.92,3.33,.16,.09,14.4,accent,lit);
boxOut(s,d*9.29,3.55,.95,.45,14.8,0x723454);
for(let j=-5;j<7;j+=4){
 if(crossings.some(x=>abs(x-s-j)<4))continue;
 boxOut(s+j,d*9.42,.51,.5,.5,2.7,0x332139);
 shape(leaf,s+j,kerb(s,d*9.42),.98,.46,.54,1.42,0x7d4352);
}
boxOut(s,d*15,h/2-1,10,h+2,15,wall);
for(let y=4;y<h;y+=3){
boxOut(s,d*10,y,1,.21,15.2,0x271c36);
for(let j=-6;j<=6;j+=2)boxOut(s+j,d*9.95,y+1.4,.15,1.6,1.23,rnd()>.46?0xffab79:0x261835,lit)}
for(let j=-6;j<7;j+=2)boxOut(s+j,d*9.93,1.45,.2,2.5,1.8,rnd()>.4?0xfa886b:0x68304e,lit);
boxOut(s,d*9.4,3.8,1.6,.21,14.7,0xa4395b);
quad(shop[old?floor(rnd()*4):4+floor(rnd()*6)],atOut(s+3*d,9*d,3.4),atOut(s-3*d,9*d,3.4),atOut(s-3*d,9*d,4.9),atOut(s+3*d,9*d,4.9),0xffffff);
if(old||rnd()>.6)return;
boxOut(s+5,d*9,5.7,1.4,4,.32,accent,lit);
for(let j=0;j<4;j++)boxOut(s+4.8,d*9,4.5+j*.8,.92,.16,.08,0xffd890,lit)}
function tower(s,d){
 const size=12+rnd()*7,h=19+38*rnd(),l=kerb(s,d*(28+rnd()*21)),wall=[0x3a2c5a,0x4a2f60,0x2f2a52][floor(rnd()*3)],foot=-9-at(s).y;
 const corners=[[s-size/2,l-size/2],[s-size/2,l+size/2],[s+size/2,l+size/2],[s+size/2,l-size/2]];
 for(let j=0;j<4;j++){
   const [a,b]=[corners[j],corners[(j+1)%4]],c=new T.Color(wall);
   for(const [p,u,y] of [[a,0,foot],[b,1,foot],[b,1,h],[b,1,h],[a,0,h],[a,0,foot]])emit(facade,at(...p,y),c,u*size,y-foot);
 }
 box(s,l,h,size,.33,size,0xeb6392,lit);
 box(s,l,h+1.6,.33,3.2,.33,0x342040);
 flare(group,at(s,l,h+3.3),2.6,0xff264f,.93)
}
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
function terraces(){planes.forEach((list,k)=>azure.plant(metro.lightTree,list,{k}));tables.forEach((list,k)=>azure.plant((p,k)=>azure.parasol(p,k,true),list,{k,detail:true}))}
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
 for(let i=0;i<40;i++)azure.person(pen(at(-50+100*dice(i,1),1+8*dice(i,2),0,6*dice(i,3))),i);
 for(let x=-52;x<54;x+=13)metro.bulbs(p,[x,6,1.4],[x+13,6,1.4],1.1,[0xffdf9c,0xff8a6a,0x7fe8ff],.9),p.put('stem',x,3,1.4,.09,6,.09,metro.iron)
}
function bigWheel(){const f=azure.stand(wheel,0,0,-PI/2);metro.wheelLegs(azure.pen(f),-9);azure.plant(metro.wheel,[f.clone().multiply(new T.Matrix4().setPosition(0,metro.wheelHub,0))],{key:'wheel',code:'transformed.xy=rot(.07*t)*transformed.xy;'})}
const clock=()=>azure.stand(2740,0,0,-PI/2).multiply(new T.Matrix4().setPosition(-2,-1,118));
function spire(s){
 const l=kerb(s,-21);
 box(s,l,21,7,54,7,0x211831);
 for(const d of [-1,1])box(s,l+d*3.53,26,.22,46,7,0x6baaff,lit);
 for(let i=0;i<5;i++){
  const w=14-abs(2-i)*2;
  box(s,l,48+i*1.6,w,1.7,w,0x3c214e);
  box(s,l,48.7+i*1.6,w+.2,.25,w+.2,i%2?0x8edfff:0xff4c98,lit)
 }
 shape(pine,s,l,66,2.8,24,2.8,0x703651);
 box(s,l,73,.36,20,.36,0xff8cc7,lit);flare(group,at(s,l,83),11,0xf953bc,.98)
}
// The observatory just past the finish, left of the road: a plinth, a drum with a
// band of warm windows under a snowy dome with its slit turned to the sky, a
// smaller dome, and a red beacon on a mast.
const nearObservatory=s=>abs(s-observatoryAt)<66;
function observatory(s){
 const l=-66,y=20,k=1.5;
 // The knoll it stands on.
 for(const [ds,dl,w,h] of [[0,0,46,24],[-30,6,30,15],[28,8,32,17],[4,24,30,13]])shape(stone,s+ds,l+dl,-3,w,h,w,0xcfd8f2,surface.snow,ds);
 box(s,l,y-9,52,18,52,0x4b4366);
 shape(drum,s,l,y+9*k,15*k,18*k,15*k,0xc9c2e0);
 for(const [h,t] of [[4.5,.8],[11,1.8]])shape(drum,s,l,y+h*k,15.2*k,t*k,15.2*k,0xffc98a,lit);
 shape(dome,s,l,y+18*k,16*k,16*k,16*k,0xf2eef9);shape(dome,s,l,y+18*k,3*k,16.4*k,16.4*k,0x2a2142,solid,-.5);
 shape(drum,s-19,l+17,y+4,8,10,8,0xb8b0d4);shape(dome,s-19,l+17,y+9,8.6,8.6,8.6,0xe8e3f4);
 box(s+20,l-18,y+32,.9,64,.9,0x2a1b37);flare(group,at(s+20,l-18,y+65),14,0xff2448,.95);
 flare(group,at(s,l+24,y+16),44,0xffb070,.5)
}
// `sides` has [side, metres from the road to the first tower, how much deeper the
// city is, and to where along the road].
function skyline(from,to,sides){
 const pos=[],col=[],uv=[],towers=[],tint=new T.Color();
 detailSeed=from*7919>>>0;
 // A box of half sizes hw, hd from y0 to y1 at (x,z), turned by a; u runs round
 // it in metres, or both are minus `kind` for a light (`facade`).
 function block(x,z,a,hw,hd,y0,y1,color,kind=0){
  const c=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(([u,v])=>V(x+u*cos(a)-v*sin(a),0,z+u*sin(a)+v*cos(a)));
  const put=(p,y,u)=>{pos.push(p.x,y,p.z);col.push(tint.r,tint.g,tint.b);uv.push(kind?-kind:u,kind?-kind:y)};
  let u=floor(dr()*20)*2.6;tint.set(color);
  for(let j=0;j<4;j++){
   const A=c[j],B=c[(j+1)%4],len=A.distanceTo(B);
   for(const [p,y,k] of [[A,y0,0],[B,y1,1],[B,y0,1],[B,y1,1],[A,y0,0],[A,y1,0]])put(p,y,u+k*len);
   u+=len
  }
  for(const j of [0,2,1,0,3,2])put(c[j],y1,0)
 }
 const glass=[0x2b2350,0x1e2b46,0x3b2548,0x23324c,0x4a3a5c],crown=from<finalCity?[0xffb36b,0x84fbe7]:[0x47d5fd,0xfe4379,0xa58bff];
 for(let s=from;s<to;s+=5+dr()*8)for(const [d,near,spread,lo=from,hi=to] of sides){
  if(s<lo||s>hi||d>0&&s<lo+80)continue;
  const w=13+dr()*16,dd=w*(.7+.6*dr()),r=Math.hypot(w,dd)/2,p=at(s,d*(near+r+dr()**1.6*spread));
  if(towers.some(t=>t.p.distanceTo(p)<t.r+r+4))continue;
  // Overpasses keep a corridor free of towers.
  if(!roadClear(p,s,r+min(near,60),900)||p.distanceTo(at(wheel))<r+75||p.distanceTo(V(0,0,0).applyMatrix4(clock()))<r+45||overpasses.some(x=>{const q=p.clone().sub(at(x)),a=angles[x];return abs(q.x*cos(a)+q.z*sin(a))<230&&abs(q.x*sin(a)-q.z*cos(a))<r+14}))continue;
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
// Shop signs and the freeways' traffic.
let shop,trails;
function setup(){
shop=[
 signTex('PIER 07','#123143','#88f7e9'),signTex('TIDE','#164752','#ffdea0'),
 signTex('THE QUAY','#753345','#fff2c3'),signTex('MARINA','#194460','#a5ffe9'),
 signTex('SORA','#b23868','#fff5bd'),signTex('MOTEL','#242047','#8dffea'),
 signTex('PULSE','#45105b','#ff91eb'),signTex('KAZE 86','#1a1734','#ff8298'),
 signTex('GALAXY','#192361','#85efff'),signTex('NIGHT','#242047','#ff75a1')
];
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
skyline(cityIn,cityOut-60,[[-1,30,200],[1,250,320,cityIn,quayEnd],[1,30,200,quayEnd]]);skyline(finalCity,cityEnd-40,[[-1,30,200],[1,60,200,finalCity,promenade-40]]);
}
// Everything along the road from s to s+2 but the road itself.
function build(s){
const e=s+2,city=town(s);
if(onPeak(s))summit.build(s);
if(city&&s>=finalCity&&!quay(s)&&s%24===0&&!underpass(s,24))tower(s,1);
if(s>=cityIn&&s<quayEnd)freeway(s,e,bayway(s),bayway(e),-1.2);
if(overpasses.includes(s))overpass(s);
if((onMarket(s)&&s%12===0||s>quayEnd&&s<cityOut-30&&s%48===0)&&!nearZebra(s))lanterns(s);
if(onBridge(s))span(s)
}
// What the road was laid out for, in sight from far away.
function landmarks(){
 for(const [a,b] of [[-45,290],[410,780],[780,1140],[1140,1500],[3400,3740],[4060,4400],[4400,4700],[4700,5050],[5050,5400]])landmark('Woods '+a,woods(a,b),a<cityIn?[-1e9,cityOut]:[2900,6000]);
 const sun=(name,make)=>landmark(name,make,[-1e9,cityOut]);sun('Bay',bay);sun('Start',startLine);sun('Balloons',balloons);
 for(const [a,b] of [[1500,1820],[1820,2140],[2140,2460],[2460,2780],[2780,3096]])landmark('Harbour '+a,harbour(a,b),[a<2300?-1e9:1500,cityOut]);
 sun('Terraces',terraces); sun('Moorings',moorings);sun('Funfair',funfair);sun('Ferris wheel',bigWheel);sun('Clock tower',()=>metro.clockTower(azure.pen(clock())));
 landmark('Star Bridge',()=>{cables();for(const s of pylons)metro.pylon(azure.pen(azure.stand(s,0,0,-PI/2)),-34-at(s).y)},[2900,1e9]);landmark('Fjord',fjord,[2900,5600]);landmark('Meadows',meadows,[3400,6000]);
 landmark('Waterfall',()=>waterfall(bridgeOut),[2900,5600]);
 landmark('Lighthouse',()=>lighthouse(lighthouseAt));
 landmark('Light City',()=>{neonGate(gate);spires.forEach(spire)});
 landmark('Observatory',()=>observatory(observatoryAt));
 landmark('Laser',laser);landmark('Lanterns',lanternsAloft)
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
 const beam=new T.InstancedMesh(g,detailMats.beam,1);beam.setMatrixAt(0,new T.Matrix4().setPosition(at(observatoryAt,-66,-2)));beam.computeBoundingSphere();group.add(beam)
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
// The way into Light City: a frame of light over the road.
function neonGate(s){
 for(const d of [-1,1]){
  boxOut(s,d*11.5,10,4,44,4,0x231a38);
  for(const [k,c] of [[-2.1,0x47d5fd],[2.1,0xfe4379]])boxOut(s+k,d*9.4,15,.24,33,.3,c,lit);
  flare(group,atOut(s-2,d*9.4,31),12,d<0?0x47d5fd:0xfe4379,.8)
 }
 box(s,0,31,27+2*out(s,1),5,4,0x231a38);
 for(const [y,c] of [[28.6,0xfe4379],[31,0xffd890],[33.4,0x47d5fd]])box(s-2.1,0,y,23+2*out(s,1),.34,.24,c,lit)
}
// The neon tubes on the street's posts; they light what stands round them. None on a
// railing by the water, nor on the right before the city tunnel: its lamps and the
// street's are all that light the road there (LAMPS in graphics.js).
const neon=(s,d)=>town(s)&&(d<0||!quay(s)&&!(s>cityOut-150&&s<cityOut))?[s<finalCity?0x84fbe7:sin(.19*s+d*1.7)>0?0x47d5fd:0xfe4379,kerb(s,d*8.03),4.2]:null;
// One side of a city street: the harbour's railing, or shops, neon and wires.
function street(s,d){
const e=s+2,neonCity=s>=finalCity,clear=!nearZebra(s),band=(l,r,...args)=>strip(s,e,kerb(s,l),kerb(s,r),...args,undefined,kerb(e,l),kerb(e,r));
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
if(!neonCity)band(9.5,15,.2,0x6a5a62);
if(neonCity&&s%16===0&&!underpass(s,16)&&abs(s-gate)>8)building(s,d);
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
// The waterfall drops down the far wall of the fjord, left of the bridge, in two
// steps between pillars of basalt.
function waterfall(s){
 const {stand,plant,pen,dice}=azure,o=centers[s].y,here=(x,y,z)=>stand(s,0,-o,-PI/2).multiply(new T.Matrix4().makeTranslation(x,y,z)),p=pen(here(0,0,0)),drops=[],spray=[],mid=94;
 [[98,47,28,-46,mid],[46,-9,34,-64,mid-2]].forEach(([y,foot,w,z,x],i)=>{
  mist.pillars(p,i+3,x-w/2-4,x+w/2+4,z,15,y-1,foot-6,3.6);
  for(const d of [-1,1])mist.pillars(p,i*7+d+40,min(x+d*(w/2+4),x+d*(w/2+22+8*i)),max(x+d*(w/2+4),x+d*(w/2+22+8*i)),z-2-2*i,15,y+3-2*i,foot-8,3.6);
  p.box(x,y-.4,z+3,w,1.4,9,0x9fd0d8,lit);
  const parts=[[-.28*w,.38*w],[.21*w,.5*w]];parts.forEach(([c,b],n)=>mist.curtain(p,i*5+n,x+c,b,foot,y+.4,z-3));
  for(let k=0;k<30+14*i;k++){const [c,b]=parts[k%2];drops.push(here(x+c+b*(dice(k,i)-.5),y+.5,z-6-1.6*dice(k,i+4)).multiply(new T.Matrix4().makeScale(1.5,y-foot,1)))}
  for(let k=0;k<12+8*i;k++)spray.push(here(x+w*1.1*(dice(k,i+9)-.5),foot+.8,z-8-5*dice(k,i+12)).multiply(new T.Matrix4().makeScale(2+i,2+i,2)));
  for(let k=0;k<7;k++)p.put('bud',x+(k-3)*w*.17,foot+.8,z-9-3*dice(k,i),2.4+dice(k,2),2.6,2.4,[0x4c5150,0x5b605c][k%2],surface.rock,k)
 });
 for(const k of [0,1]){plant(mist.streak,drops.filter((_,i)=>i%2===k),{k,key:'fall',reach:60,code:'float age=fract(t*.36);transformed.y=transformed.y*(.4+age)-age*age;'});plant(mist.foam,spray.filter((_,i)=>i%2===k),{k,key:'spray',code:'float age=fract(t*.55);transformed=transformed*(.4+age)*smoothstep(1.,.6,age)+vec3(0.,3.4*age*(1.6-age),-2.4*age);'})}
 const arc=mist.rainbow(38);arc.matrixAutoUpdate=false;arc.matrix.copy(here(mid-24,-8,-88));arc.castShadow=false;group.add(arc)
}
// Cabins on the crag of Pine Valley, ships in the fjord and a hamlet at its end.
function fjord(){
 const {stand,pen,plant,dice}=azure,sea=(s,l,turned=0,k=1)=>stand(s,l,water(s),turned,k);
 [[3436,31],[3508,34],[3566,30],[3640,33],[3694,31]].forEach(([s,l],k)=>wild.cabin(pen(stand(s,-l,bank(s,-1,l)+.6,.3-.6*dice(k,2),1.25)),k));
 for(const [s,l,t,k] of [[3850,170,1.9,1.5],[4000,330,-.8,1.7]])azure.clipper(pen(sea(s,l,t,k)));
 wild.stilts(pen(sea(3905,-128,.1,1.5)),8);
 [[3650,210,2,1.8],[3560,330,3,2.4],[3790,300,5,2.2],[3960,140,1,1.4],[4130,230,4,1.9]].forEach(([s,l,k,size])=>{if(roadClear(at(s,l),s,40))wild.islet(pen(sea(s,l,k*2.1,size)),k)});
 for(const v of [0,1,2])plant(wild.racer,Array.from({length:4},(_,i)=>sea(3560+140*i+40*v,150+90*v+60*dice(i,v),-.7+.4*dice(i,v+3),1.5)),{k:v+1,key:'race',reach:40,code:sailing})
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
  quad(steep?surface.rock:surface.grass,p,q,r,t,new T.Color(steep?rock[(i+(dice(s,i)<.3))%2]:soil[(i>4)*1]).multiplyScalar(.9+.2*dice(s,i+20)))
 }
}
// Trees and stones as [matrix, colour], drawn once for all.
function grove(make,k,list,o){
 const from=group.children.length,c=new T.Color();azure.plant(make,list.map(x=>x[0]),{k,...o});
 for(const mesh of group.children.slice(from))list.forEach(([,tint],i)=>mesh.setColorAt(i,c.set(tint)))
}
const autumn=[0xd8482c,0xe8743a,0xf0a03c,0xb83430,0xe25a34,0xa8a040,0xf2b84c],fresh=[0x6a9a44,0x7fae4c,0x568a40,0x94b45a],heath=[0xc85a34,0xa8783c,0x8a8a44,0xb84a3c];
// What grows beside the open road from a to b.
const woods=(a,b)=>()=>{
 const {dice,pick,stand}=azure,lists={maple:[[],[]],crown:[[]],birch:[[]],spruce:[[],[]],shrub:[[]],tuft:[[]],boulder:[[]]};
 const probe={},valley=inValley(a),put=(name,k,s,d,l,y,size,tint)=>{if(d<0&&(inField(s,l)||[4962,5228,4690].some(x=>abs(x-s)<16&&l>22)))return;const all=lists[name];all[k%all.length].push([azure.stand(s,d*(l+out(s,d)),y,6*dice(k,91),size),tint])};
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
   k++;const l=meadow?24+70*dice(k,2):50+75*dice(k,2),e=s+4*dice(k,1),p=at(e,-l);if(dice(k,3)>(meadow?.3:.6)||!roadClear(p,e,meadow?20:44))continue;
   const y=(meadow&&l<43?bank(e,-1,l)+p.y:terrain.ground(p.x,p.z,probe).y)-p.y-(meadow?.4:1.6);
   if(dice(k,4)<(valley?.65:.25))put('spruce',k,e,-1,l,y,1+.5*dice(k,7),needles(k));else put(meadow?'maple':'crown',k,e,-1,l,y,1+.6*dice(k,7),leaves(k))
  }
 }
 for(const name in lists)lists[name].forEach((list,k)=>grove(wild[name],k+1,list,{detail:name==='tuft'}))
};
// What floats moves with the swell.
const bob='transformed.xy=rot(.05*sin(t*1.1))*transformed.xy;transformed.y+=.14*sin(t*.8);';
const sailing='transformed.xy=rot(.13+.04*sin(t*.9))*transformed.xy;transformed.z-=26.*sin(t*.035);transformed.y+=.1*sin(t*.8);';
const water=s=>-8-centers[floor(s)].y;
// The bay of Sun Pass: islands of rock with pines, a hamlet on stilts under the road,
// yachts racing in the last sun and fishermen with their lanterns.
function bay(){
 const {stand,pen,plant,dice}=azure,sea=(s,l,turned=0,k=1)=>stand(s,l,water(s),turned,k);
 [[120,70,1,1.1],[205,118,2,1.5],[90,170,5,1.7],[520,150,4,1.5],[610,235,1,2.1],[700,150,3,1.2],[640,120,6,.8],[985,120,2,1.4],[1090,170,5,1.8],[1240,110,1,1.1],[1310,150,4,1.3]].forEach(([s,l,k,size])=>{if(roadClear(at(s,l),s,34))wild.islet(pen(sea(s,l,k*2.1,size)),k)});
 wild.stilts(pen(sea(870,52,PI+.12)),8);
 const boats=[[820,64],[845,72],[905,70],[930,62],[560,90],[590,104],[250,60],[60,58],[1180,70],[1210,84]];
 for(const v of [0,1,2])plant(wild.dory,boats.filter((_,i)=>i%3===v).map(([s,l],i)=>sea(s,l,2*i+v)),{k:v,key:'swell',code:bob});
 const race=Array.from({length:12},(_,i)=>[440+34*i+20*dice(i,1),190+110*dice(i,2)]).concat([[30,120],[150,210],[260,170]]).filter(([s,l])=>roadClear(at(s,l),s,70));
 for(const v of [0,1,2,3])plant(wild.racer,race.filter((_,i)=>i%4===v).map(([s,l],i)=>sea(s,l,-.7+.3*dice(i,v),1.25)),{k:v+1,key:'race',reach:40,code:sailing})
}
// The start: a deck over the drop with campers and a crowd, flags, and more people
// under the crag.
function startLine(){
 const {stand,pen,dice}=azure;
 for(let s=8;s<52;s+=4){box(s+2,13.6,.05,8.2,.3,4.05,0xa87c54,surface.wood);box(s+2,17.5,1.2,.14,.14,4,0xe8d8c0);box(s,17.5,.7,.16,1.1,.16,0xe8d8c0);if(s%8===0)box(s,16.6,-5,.5,10,.5,0x6a4c38,surface.wood)}
 for(const s of [8,52])box(s,13.8,1.2,7.4,.14,.14,0xe8d8c0);
 [[16,0],[42,1]].forEach(([s,k])=>wild.camper(pen(stand(s,14.6,.2,PI/2+.15*k)),k));
 for(let i=0;i<34;i++){const right=i%3>0,s=right?10+40*dice(i,1):4+66*dice(i,1),l=right?10.2+2.2*dice(i,2):-(10.2+1.3*dice(i,2));azure.person(pen(stand(s,l,right?.2:bank(s,-1,-l),.8*dice(i,3)-.4)),i)}
 for(const d of [-1,1])for(let s=2,k=0;s<76;s+=12,k++)if(abs(s-56)>5)azure.flag(pen(stand(s,d*9.1,.1,PI/2)),k)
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
   if(r<4)for(const x of [1.5,4.5])near.push([stand(s+x,-(l+out(s,-1)),bank(s+x,-1,l)-.12,0,1),tint])
  }
 }
 grove(wild.blooms,1,near,{detail:true});
 const mill=stand(4962,-44,bank(4962,-1,43)-.4,.45);wild.mill(pen(mill));plant(wild.sails,[mill.clone().multiply(new T.Matrix4().makeTranslation(0,wild.axle,-wild.snout))],{key:'mill',code:'transformed.xy=rot(.5*t)*transformed.xy;'});
 wild.barn(pen(stand(5228,-33,bank(5228,-1,33)-.2,.5,1.1)));wild.barn(pen(stand(4690,-52,bank(4690,-1,43)-1.5,-.4)));
 wild.diner(pen(stand(4896,9.8,.35)));[[4920,1],[4928,2]].forEach(([s,k])=>wild.camper(pen(stand(s,12.4,.05,PI/2+.1*k)),k));
 for(let s=4914;s<4936;s+=4)box(s,12.6,-.2,5.8,.3,4.05,0x9a7450,surface.wood),box(s,12.6,-6,.5,12,.5,0x5a4236,surface.wood);
 [[4330,250,1,1.7],[4660,190,4,1.6],[4800,260,5,2.1],[5090,170,2,1.3],[5250,230,3,1.8]].forEach(([s,l,k,size])=>{if(roadClear(at(s,l),s,40))wild.islet(pen(sea(s,l,k*2.1,size)),k)});
 for(const v of [0,1,2])plant(wild.dory,[[4640,80],[4760,60],[4830,95],[5010,70],[5130,60],[5300,75]].filter((_,i)=>i%3===v).map(([s,l],i)=>sea(s,l,2*i+v)),{k:v,key:'swell',code:bob});
 for(const v of [1,3])plant(wild.racer,Array.from({length:5},(_,i)=>sea(4420+190*i+60*v,130+110*dice(i,v),-.7+.4*dice(i,v+3),1.4)),{k:v+1,key:'race',reach:40,code:sailing})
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
function hillside(s,d){
 const e=s+2,ice=snowy(s),o=9.5+out(s,d),o2=9.5+out(e,d),ground=(s,a,first)=>at(s,d*a,first?.2:rise(s,d*a)),up=rise(s,d*14);
 for(const [a,b,c,a2=a] of [[o,14,up>2?ice?0x6a6876:0x7a5a4c:ice?0xdfe2f2:0x5e5632,o2],[14,26,ice?0xd4d8ea:0x57542f],[26,43,ice?0xe2e5f4:0x645a36]])
  quad(bandOf(s,b-a,abs(rise(s,d*b)-(a===o?0:rise(s,d*a))),new T.Color(c)),ground(s,a,a===o),ground(s,b),ground(e,b),ground(e,a2,a===o),c);
 if(nearObservatory(s)&&d<0||onRight(s)&&d>0)return;
 // Trees above the road; below it only where their tops leave the view free.
 const high=rise(s,d*22)>-2,thin=s>8300;
 if(s%(thin?18:8)===0){
  const l=d*(high?17+rnd()*6:36+rnd()*6);tree(s,l,rise(s,l)-.4,.7+rnd()*.5)
 }
 if(s%12===4){
  const l=d*(12+rnd()*3),h=1.4+rnd()*2.4;shape(stone,s,l,rise(s,l)+h*.2,h*1.2,h,h*1.4,ice?0x6a6876:0x8d6a58,solid,rnd()*3,.1)
 }
 if(ice&&s%4===0)shape(leaf,s,d*(o-.2),.3,.85,.4+rnd(),1.7,rnd()>.5?0xdcdff0:0x9a9cb0,solid,rnd(),.15)
}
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
  // Snow Peak: more pines on the slopes above the road.
  if(onPeak(s)){
   if(s%6===0&&s<8450)for(const d of [-1,1]){
    const l=d*(26+dr()*16),y=rise(s,l),k=.9+dr()*.7;
    if(y>-2&&!(d>0&&onRight(s)))put('pine',dr()<.5?1:2,s,l,y-.4*k,k,k*(.9+dr()*.3),k,dr()*6,dr()*.06-.03)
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
 const {smooth,ramp,ridges}=terrain,isle=max(0,ridges(x+5e3,z,1/600)*170-96)*smooth(260,600,d);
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
  y=mix(y,-32+max(0,d-170)*.5+400*M*smooth(170,800,d),gorge)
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
const forest=(s,side)=>s<8450&&(side<0?terrain.ramp(s,cityIn,cityOut,60):0)+terrain.ramp(s,quayEnd,cityOut,60)*(side>0)+terrain.ramp(s,finalCity,cityEnd,60)<.3;
const sunset={...skies.sunset,haze:[.0009,160]},night={...skies.night,haze:[.0011,140]};
addWorld('sunset',{
 name:'Sunset Pass',length:total,
 next:['?world=sunrise','Sunrise Pass　⇄'],
 medals:[18674,16628,16203,15944],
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
 crossings:[{at:[2620],side:-1,lead:168},{at:[6190],side:-1,lead:200}],
 pads:[[640,1.65],[1840,4.7],[2490,1.65],[3730,4.7],[4840,1.65],[5990,4.7],[6480,1.65],[7790,1.65],[8520,4.7]],
 ramps:[[1090,1.65],[3900,4.7],[8630,1.65]],
 busJump:6690,
 // One car in the bay, one in the tunnel, one on the cliffs, one in the village.
 traffic:{seed:11,bus:1,oncoming:[[770],[2990],[4740],[7690]]},
 signs,
 streets:[[cityIn,cityOut],[finalCity,cityEnd]],
 rain:[[finalCity,snowIn]],neon,
 snow:[[snowIn,1e5]],
 leaves:s=>!town(s)&&!inValley(s)&&!onBridge(s)&&!onPeak(s),
 // The open bay, a calm harbour, none by the lake, in the streets or on the mountain.
 surf:s=>quay(s)?.4:town(s)||inValley(s)||onPeak(s)?0:onBridge(s)?.3:1,
 rail:(s,d)=>!town(s)&&(d>0&&s>=bridgeOut&&s<finalCity?'wall':true),
 lamp:(s,d)=>d<0||onBridge(s)||town(s),
 sights:[['Ferris wheel',412,wheel],['Star Bridge',valley+2,pylons[0]],['Waterfall',bridgeIn-60,bridgeOut],['Lighthouse',bridgeIn+20,lighthouseAt],['Light City',4640,gate],['Observatory',8060,total],['Laser',6800,total],['Lanterns',8400,total]],
 setup,landmarks,build,side,detail,land,forest,
 // A sunset over the bay, night in Harbor City and a bright day at the end of the
 // tunnel behind it. Along the cliffs the sun sinks again, through a golden afternoon
 // into the haze over Light City. There it is night, with the aurora over Snow Peak.
 light:[[0,0,sunset],[960,540,night],[cityOut+20,120,{...skies.noon,haze:[.0008,220]}],
  [bridgeOut+20,400,{...skies.afternoon,haze:[.0009,160]}],[4540,400,sunset],[4960,440,night],[cityEnd,1750,{...night,aurora:1}]],
 colors:{
  road:0x9d929c,line:[0xffb860,0xfff0dc,0xe0cfc4],zebra:0xffefda,verge:[0x8a7c80,0x665a62,0x9a8c90],
  rail:[0x5a5460,0xd8c0b8,0x3c3644,0xffbd66],lamp:[0x34303c,0x302c38,0xfff0c4,0xff975e],bend:[0x381c38,0xffbd5a,0xff5d19],
  tunnel:[0xc8a898,0xa88878,0x5e4850,0xc8987c,0x4a3a42,0x6a5658,0x8a7068,0x40343c],
  tunnelLight:[0xffe6ac,0xff8a43,0xffaa62,0xfb975a,0xffd791],
  portal:[0x7a5a4c,0x846454,0xb09a92,0xa08c86,0xffc28a],
  land:{soil:[0x57502f,0x6a5c36],rock:[0x7a5a4c,0x967060],peak:[0x86707a,0x9c8690],snow:[0xe8e2ea,0xf8f0f0],shore:0xc09a78},
  trees:[0x2a3f30,0x36503a,0x5a4a2c,0x7a5230,0x24382e]
 },
 // Pine Valley in the daylight: granite and fresh green.
 areas:[[cityOut,240,{portal:[0x74726e,0x7e7c76,0xb0aca4,0xa09c94,0xffc28a],
  land:{soil:[0x466430,0x64803e],rock:[0x74716c,0x96928a],peak:[0x8c8a90,0xa6a4a8],snow:[0xeef2f8,0xfafcff],shore:0xb8ac94},trees:[0x2a4c36,0x2f5433,0x24442e,0x3d6338]}],
  [bridgeOut,600,{}]],
 tints:{round:[0xb8463c,0xdc8a48,0x9c3a48,0x7a7a3c,0xd0604e],pine:[0x385840,0x2a4434,0x4d6e4a],cypress:[0x3c5a3e,0x2e4a38,0x5e6a34],rock:[0x8d6a58,0x7a5a4c,0x9a7a66,0x6e5648]}
});
})();
