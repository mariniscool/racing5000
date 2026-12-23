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
function lighthouse(s){
 const k=3.2,base=lampAt-14*k,h=y=>base+y*k;
 shape(stone,s,capeAt,base-3,19,14,21,0x7a5a4c);
 for(let j=0;j<6;j++)shape(trunk,s,capeAt,h(3+j*2),(2.2-j*.19)*k,2.15*k,(2.2-j*.19)*k,j%2?0xa73148:0xffe6c1);
 shape(trunk,s,capeAt,h(14),1.66*k,1.77*k,1.66*k,0xffeaa3,lit);
 shape(pine,s,capeAt,h(15.88),2*k,2.5*k,2*k,0xa83156);flare(group,at(s,capeAt,h(14)),36,0xffab68,1)
}
// The harbour opens onto the bay. The boats sit directly on the water plane.
function yacht(s){
 const l=25+rnd()*24,deck=-8-at(s).y;
 const pt=(x,y)=>at(s,l+x,deck+y);
 quad(lit,pt(-4,-.17),pt(4,-.17),pt(5.3,1.4),pt(-5.3,1.4),0xc48178);
 box(s,l,deck+8,.12,16,.12,0x271e36);
 for(const d of [-1,1]){
  const tip=pt(.25*d,d>0?15.7:12.4);
  quad(lit,pt(.25*d,2),pt(4.7*d,2.2),tip,tip,d>0?0xffdac2:0xb4758e);
 }
 flare(group,pt(0,16),2.6,0xffdab0,.85)
}
// The great wheel, 120 m high: the road runs between its legs and under its rim.
function ferrisWheel(s){
 const a=angles[s],hub=66,origin=at(s,0,hub),pt=(x,y,z=0)=>origin.clone().add(V(x*cos(a)+z*sin(a),y,x*sin(a)-z*cos(a)));
 function beam(x0,y0,z0,x1,y1,z1,w,col,mat=lit){
  const ratio=w/Math.hypot(x1-x0,y1-y0),dx=(y0-y1)*ratio,dy=(x1-x0)*ratio;
  quad(mat,pt(x0-dx,y0-dy,z0),pt(x0+dx,y0+dy,z0),pt(x1+dx,y1+dy,z1),pt(x1-dx,y1-dy,z1),col)
 }
 for(const d of [-1,1]){
  // Two legs a side, from the axle to the street on the left and the water on the right.
  for(const z of [-7,7]){
   beam(0,0,z*.8,d*33,d<0?-hub-2:-hub-9,z*1.6,1.1,0x7a4a66,solid);
   beam(d*16,-32,z*1.2,d*17,-32,z*1.2,1.4,0xffb491)
  }
  box(s,d*33,d<0?-1.5:-6,7,d<0?7:9,28,0x38283f)
 }
 box(s,0,hub,4.2,4.2,15,0x613451);
 for(const z of [-2.6,2.6])for(let j=0;j<48;j++){
  const t=PI*j/24,next=PI*(j+1)/24;
  for(const r of [51,54.6])beam(r*cos(t),r*sin(t),z,r*cos(next),r*sin(next),z,r>52?.55:.3,r>52?0xffca7b:0xff8274);
  if(j%4===0)beam(0,0,z,51*cos(t),51*sin(t),z,.16,0xffb491)
 }
 for(let j=0;j<24;j++){
  const t=PI*j/12,x=57*cos(t),y=57*sin(t)-1.6,c=j%2?0x6cfff5:0xff6689;
  shape(cube,s,x,hub+y,4.6,3.6,4.2,0x381c45);
  for(const z of [-1,1])beam(x-1.9,y,z*2.34,x+1.9,y,z*2.34,.9,c);
  flare(group,pt(x,y),11,c,.7)
 }
 flare(group,origin,34,0xffbeb0,.94)
}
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
  if(!roadClear(p,s,r+min(near,60),900)||p.distanceTo(at(wheel))<r+75||overpasses.some(x=>{const q=p.clone().sub(at(x)),a=angles[x];return abs(q.x*cos(a)+q.z*sin(a))<230&&abs(q.x*sin(a)-q.z*cos(a))<r+14}))continue;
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
const e=s+2,city=town(s),clearOfWheel=abs(s-wheel)>30;
if(onPeak(s))summit.build(s);
if(city&&s>=finalCity&&!quay(s)&&s%24===0&&!underpass(s,24))tower(s,1);
if(s>=cityIn&&s<quayEnd)freeway(s,e,bayway(s),bayway(e),-1.2);
if(overpasses.includes(s))overpass(s);
if(quay(s)&&quay(s+50)&&s%36===0&&clearOfWheel)yacht(s);
if(s>=market[0]&&s<market[1]&&s%12===0&&!nearZebra(s))lanterns(s);
if(onBridge(s))span(s)
}
// What the road was laid out for, in sight from far away.
function landmarks(){
 landmark('Ferris wheel',()=>ferrisWheel(wheel));
 landmark('Star Bridge',()=>{for(let s=bridgeIn;s<bridgeOut;s+=4)cables(s);pylons.forEach(pylon)});
 landmark('Waterfall',()=>waterfall(bridgeOut));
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
if(s%16===0&&!underpass(s,16)&&abs(s-wheel)>40&&abs(s-gate)>8)building(s,d);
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
 strip(s,s+2,d*9.5,d*9.5,.2,0x6a3a52,-2.6);
 if(s%8)continue;
 box(s,7.44*d,1.82,.13,1.7,.13,0x201c39);
 box(s,7.44*d,2.48,.29,.47,.29,0xff6589,lit);
 flare(group,at(s,7.44*d,2.53),3.7,0xff4468,.78)
}
}
function cables(s){
const e=s+4;
for(const d of [-1,1]){
 const p=(s,l,y)=>at(s,d*l,cable(s)+y);
 quad(solid,p(s,8.6,-.25),p(s,8.6,.25),p(e,8.6,.25),p(e,8.6,-.25),0x8a3a4e);
 quad(solid,p(s,8.35,0),p(s,8.85,0),p(e,8.85,0),p(e,8.35,0),0x8a3a4e);
 if(s%8===0)box(s,d*8.6,cable(s)/2,.13,cable(s),.13,0x6e3552)
}
}
function pylon(s){
const foot=-34-at(s).y;
for(const d of [-1,1]){
 box(s,d*10.4,(foot+48)/2,4.4,48-foot,2.8,0x9a4456);
 box(s,d*10.4,48.6,5,1.2,3.4,0xffb9a0);
 box(s-1.5,d*10.4,24,.6,44,.2,0xff8167,lit);
 flare(group,at(s,d*10.4,50),13,0xff4468,1)
}
for(const y of [15,44])box(s,0,y,21,3.2,3.4,0x9a4456)
}
// The waterfall drops down the far wall of the fjord, left of the bridge, to the sea.
function waterfall(s){
 const spot={},ribbon=(l,w,col,lift)=>{
  const p=i=>{const q=at(s+12-4*i,l);q.y=max(-8.5,terrain.ground(q.x,q.z,spot).y+lift);return q},side=V(w*cos(angles[s]),0,w*sin(angles[s]));
  for(let i=0;i<22;i++){const a=p(i),b=p(i+1);quad(surface.plain,a.clone().sub(side),a.clone().add(side),b.clone().add(side),b.clone().sub(side),col)}
 };
 for(let j=0;j<9;j++)ribbon(-104+2.6*j,1.5+.8*rnd(),[0xd4eaf4,0xf4fbff,0xb4d4e4][j%3],3+rnd());
 for(const l of [-104,-94,-84])flare(group,at(s-70,l).setY(-3),30,0x9fc4d6,.5)
}
// The land beside the open road. The left is a cliff and the right a drop to the
// sea, or to the lake in Pine Valley.
function slopes(s,d){
const e=s+2,cliff=d<0,foot=9.5+out(s,d),foot2=9.5+out(e,d),{soil:[grass,dry],rock:[fall,crag]}=colorsAt(s).land;
if(cliff&&inMeadows(s)){
 strip(s,e,-foot,-43,.2,0x6a6a34,-.6,undefined,-foot2);
 if(s%8===0)shape(leaf,s,-(12+rnd()*24),-.1,2+rnd()*2,.8+rnd(),2+rnd()*2,rnd()>.5?0x8a5a3a:0x7a4a34,solid,rnd()*3,.1);
 if(s%32===16)tree(s,-(20+rnd()*16),-.4,.8+rnd()*.4)
}else if(cliff){
strip(s,e,d*foot,d*43,.2,grass,17,undefined,d*foot2);
strip(s,e,-14,-18,.12,crag,7);
strip(s,e,-18,-26,7,grass,11);
strip(s,e,-26,-46,11,dry,14);
if(s%8===0){
let h=5+rnd()*5;
shape(stone,s,21*d,h*.38,10,h,12,crag,solid,rnd()*.3,.1);
shape(leaf,s,d*15.3,1,5,4+rnd()*4,6,inValley(s)?0x46663a:0x8a5a3a,solid,rnd(),.19)}
if(s%6===0&&(s>115||s%18===0)){
let r=.65+rnd()*.51;
tree(s,d*(18+rnd()*4),5.7,r);
if(s>140)tree(s,d*(25+rnd()*4),9,r*1.3)}
}else{strip(s,e,d*foot,12*d,.2,fall,-13,undefined,d*foot2);
if(s%22===0&&!open(s)&&!inValley(s))tree(s,d*10,-1,.7,3.8)}
if(cliff&&s%12===0){
 for(let f=0;f<3;f++){
  let h=.2+rnd()*.55;
  shape(pine,s+f*.42,8.48*d,h*.5,.135,h,.12,f===0?0xe68863:0xae5362,solid,.43,d*(.15+rnd()*.25))
 }
}
if(s%4===0)shape(leaf,s,9.3*d,.3,.85,.4+rnd(),1.7,rnd()>.5?inValley(s)?0x4e7040:0xa85a3c:0x6a6a34,solid,rnd(),.15)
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
// The height of the cliff's ground, from the strips above.
const cliffGround=a=>max(.2+(a-9.5)*.5015,a<14?-9:a<18?.12+(a-14)*1.72:a<26?7+(a-18)*.5:11+(a-26)*.15);
function detail(start,{put,light,add}){
 for(let s=start;s<start+64;s+=2){
  if(tunnel(s)||tunnel(s-8)||tunnel(s+8)||s>=bridgeIn-14&&s<bridgeOut+14)continue;
  const city=town(s),railing=quay(s),quiet=crossings.some(x=>abs(s-x)<26);
  const conifers=pines(s);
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
  // The cliff side: a second tree line on the ridge, boulders at its foot.
  if(inMeadows(s+14))continue;
  if(s%6===0)for(let row=0;row<2;row++){
   const a=30+row*7+dr()*5,y=cliffGround(a),pick=dr(),k=1+dr()*.6;
   const kind=conifers?'pine':pick<.25?'cypress':'round';
   put(kind,row?2:1,s+dr()*4-2,-a,y-.3*k,k,k*(.9+dr()*.25),k,dr()*6,dr()*.08-.04)
  }
  if(s%8===4&&dr()<.6){const k=.5+dr()*.7,a=8.8+dr()*1.6;put('rock',dr()<.5?1:2,s,-a,cliffGround(a)-.25*k,k,k,k,dr()*6,dr()*.3)}
  // Pines down the slope to the lake, their tops no higher than the road.
  if(inValley(s)&&s%4===0){const a=16+dr()*24,k=.9+dr()*.6;put('pine',dr()<.5?1:2,s+dr()*3,a,-13-(a-12)*1.2-.5,k,k*(.9+dr()*.3),k,dr()*6,dr()*.06-.03)}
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
 // A diner on a deck over the sea, on a straight between two trees
 // of the drop and clear of the bend arrows.
 for(const s of stops)if(s>=start&&s<start+64)put('diner',1,s,9.5,.2,1);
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
 const drop=a=>.2-(a-9)*4.4,water=s=>-8-at(s).y;
 for(let s=start;s<start+64;s+=2){
  if(!sea(s)||stops.some(x=>abs(x-s)<11))continue;
  // Low lamps behind the rail, halfway between the ridge side's lamps (every
  // 32 m), clear of the trees on the drop and of the bend arrows.
  if(s%32===16&&s%22>3&&s%22<19&&![-4,-2,0,2,4].some(j=>arrows.has(s+j)))light('globe',put('lantern',1,s,8.1,.23,1));
  // Cypresses and crowns rising from the edge of the drop between its trees
  // (every 22 m), their tops 1.5-4 m above the road. Cypresses stay slim; gaps
  // keep the sea in view.
  if(s%6!==2||s%22<4||s%22>18||open(s)||dr()>.5)continue;
  const a=9.6+dr()*.6,y=drop(a)-.3,k=(1.5+dr()*2.5-y)/6.9,slim=dr()<.3;
  put(slim?'cypress':'round',dr()<.5?1:2,s+dr()*2-1,a,y,slim?.6*k:k,k*(.95+dr()*.2),slim?.6*k:k,dr()*6,dr()*.08-.04)
 }
 // Out on the water an item keeps r metres from every road point, so no other
 // bend runs through it: sea stacks (a low one carries a cypress), boats with
 // a masthead light and, now and then, a village on an island.
 const offshore=(s,l,r)=>roadClear(at(s,l),s,r);
 // Close enough to show through the fog; a village section keeps its island clear.
 if(sea(mid)&&abs(lighthouseAt-mid)>160){
  if(j%10===1){const l=95+dr()*30;if(offshore(mid,l,60))light('windows',put('village',1,mid,l,water(mid),1,1,1,dr()*.6-.3))}
  else{
   if(dr()<.5){
    const s=mid+dr()*40-20,l=34+dr()*26,w=3+dr()*6,h=(5+dr()*14)/1.1;
    if(offshore(s,l,30)){put('rock',1,s,l,water(s),w,h,w*(.8+dr()*.4),dr()*6,dr()*.2-.1);if(h<9)put('cypress',1,s,l,water(s)+h*.95,1.1,1.1,1.1,dr()*6)}
   }
   // Boats sail a 16 m circle round their place, beyond the stacks and clear
   // of the next sections' islands.
   if(j%10!==0&&j%10!==2&&dr()<.6){const s=mid+dr()*40-20,l=90+dr()*60;if(offshore(s,l,61))light('mastlight',put('boat',1,s,l,water(s),1,1,1,dr()*6))}
  }
 }
 // Life in the air, circling or drifting round these points (see `moving`):
 // gull flocks over the drop and the harbour, the lighthouse beams, and over
 // the bay a balloon every third section with paragliders between, above the
 // gulls. Both stay over their section's middle, so their paths never meet.
 const harbor=quay(mid)&&abs(mid-wheel)>80;
 const flock=abs(mid-1090)<160;
 if((sea(mid)||harbor)&&!flock&&!tunnel(mid-40)&&!tunnel(mid+40)&&dr()<.6){
  const s=mid+dr()*40-20,l=26+dr()*24,y=10+dr()*10,n=3+floor(dr()*4);
  for(let i=0;i<n;i++){const k=1.2+dr()*.5;put('gull',i<3?1:2,s+dr()*12-6,l+dr()*12-6,y+dr()*5,k,k,k,dr()*6)}
 }
 if(sea(mid)&&!flock&&j%3===1&&dr()<.8)light('burner',put('balloon',1,mid,70+dr()*90,16+dr()*30,1,1,1,dr()*6));
 if(sea(mid)&&j%3!==1&&dr()<.35)put('glider',1,mid,40+dr()*30,33+dr()*12,1,1,1,dr()*6);
 // The jump over the bay flies past a flock of balloons, all in one section.
 if(mid===1088)for(const [s,l,y] of [[1010,46,2],[1060,30,17],[1100,64,9],[1130,34,26],[1165,52,14]])light('burner',put('balloon',1,s,l,y,1,1,1,dr()*6));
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
 pads:[[150,1.65],[640,1.65],[1570,1.65],[1840,4.7],[2490,1.65],[3730,4.7],[4840,1.65],[5430,4.7],[5990,4.7],[6480,1.65],[7790,1.65],[8520,4.7]],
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
