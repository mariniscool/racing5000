'use strict';
// Sunset Pass, the short and the long ride: both drive the same road from the
// same start. The world format is in worlds.js. Snow Peak's cableway and lodges
// are in summit.js.
(()=>{
const sunset=short=>{
const total=short?2600:11000;
// The long ride goes on from Light City over a causeway across the bay, the
// Aurora Freeway, and climbs Snow Peak to the finish.
const [cityIn,cityOut,finalCity,cityEnd,snowIn]=short?[560,1232,1824,1e5,1e5]:[1344,3296,5488,7800,8950];
const woodsEnd=short?1570:4250;
const causeway=s=>s>=cityEnd&&s<snowIn,inWoods=s=>s>=cityOut&&s<woodsEnd,onBridge=s=>s>=4544&&s<4736;
const bends=[[48,146,.49],[205,112,-.63],[427,150,.71],[658,165,-.99],[880,144,.89],[1080,171,-1.04],[1300,130,.96],[1480,128,-.94],[1640,202,1.07],[1900,173,-.88],[2080,143,.55],[2380,145,-.31]];
if(!short)bends.push(
 [2660,210,-.72],[2920,180,.94],[3160,230,-.55],[3420,144,.74],
 [3620,205,-.94],[3880,228,.89],[4170,185,-.81],[4410,210,.56],
 [4720,270,.47],[5030,220,-1.03],[5310,155,.78],[5490,152,-.89],
 [5690,226,.96],[5950,252,-.85],[6260,210,.76],[6500,205,-.68],
 [6880,280,.84],[7190,160,-.68],[7410,210,.43],
 // The Aurora Freeway's long sweeps over the bay, then the hairpins of Snow Peak.
 [7850,300,-.55],[8250,320,.85],[8650,260,-.6],
 [8960,160,.85],[9180,200,-1.2],[9440,160,.9],[9650,150,-.45],
 [9850,180,-.6],[10080,215,1.3],[10350,190,-1.1],[10590,200,.75]);
const district=s=>town(s)?(s<finalCity?'Harbor City':'Light City'):tunnel(s)?'Mountain Tunnel':
 s<cityIn?'Sun Pass':s<4500?'Pine Valley':s<4750?'Star Bridge':s<cityEnd?'Lighthouse Bay':s<snowIn?'Aurora Freeway':'Snow Peak';
// Gantries sign the next district and Light City (from there the finish).
const signs=(short?[56,1592]:[56,696,3672,4216,5080,7864,8504]).map(s=>{
 const next=[['HARBOR CITY',cityIn],['PINE VALLEY',cityOut],['STAR BRIDGE',4500],['LIGHTHOUSE BAY',4750],['LIGHT CITY',finalCity],['SNOW PEAK',snowIn]]
  .filter(([,x])=>x<=total).sort((a,b)=>a[1]-b[1]).find(([,x])=>x>s);
 return [s,next,next[1]<finalCity?['LIGHT CITY',finalCity]:['FINISH',total]]
});
function tree(s,l,y,r,root=0){
const tall=(s>3000&&s<4500)||snowy(s)||rnd()<.17;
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
const quay=s<finalCity,quiet=crossings.some(x=>abs(x-s)<26);
const h=quay?7+floor(2*rnd())*3:10+floor(4*rnd())*3;
const wall=quay?[0x874855,0xb36a60,0x36616b][floor(rnd()*3)]:[0x392c59,0x432249,0x422f54][floor(rnd()*3)];
const accent=quay?0xffcb77:(rnd()>.5?0x76ecff:0xf0469b);
if(quiet){
 // A shaded pedestrian plaza behind the zebra keeps its silhouette readable.
 box(s,d*16,2.9,8,7.3,16,0x362b4a);
 box(s,d*12,6.6,.37,.11,15,0x976378);
 if(!quay){
  box(s,d*11.74,6.3,.14,.12,15,accent,lit);
  for(let j of [-4,0,4]){
   box(s+j,d*11.91,4.4,.15,1.9,3.2,0x51436c);
   box(s+j,d*11.8,5.48,.21,.08,3.2,0xffcb98,lit)
  }
 }
 for(let j of [-6,-2,2,6])box(s+j,d*11.8,3,.6,6,.45,0x39314b);
 return
}
if(quay){
 // Terracotta pitched roof, striped shade and warm lamps.
 const peak=at(s,d*15,h+3.4);
 for(let k of [-1,1]){
  const a=at(s+7.7*k,d*15,h);
  const e=V(5.2*cos(angles[s]),0,5.2*sin(angles[s]));
  quad(surface.roof,a.clone().sub(e),a.clone().add(e),peak.clone().add(e),peak.clone().sub(e),k<0?0xc0604a:0xa04c3c)
 }
 for(let j=-6;j<=6;j++)box(s+j,d*9.15,3.54,1.66,.25,1.02,j%2?0xe89470:0xffe6c6,solid,0,d*.28);
}else{
 box(s,d*9.75,h-.3,.2,.11,15,accent,lit);
 if(rnd()>.58){
  for(let j of [-6,6])box(s+j,d*9.5,h*.5+2,.26,h-4,.24,accent,lit)
 }else{
  box(s,d*15,h+1.36,8,2.6,11,wall);
  box(s,d*15,h+2.7,8,.12,11,accent,lit)
 }
}
box(s,d*15,h+.18,10.6,.38,15.4,0x21182e);
box(s,d*13,h+.94,2,1.58,4,0x4a304c);
for(let f of [-6,-4,-2,0,2,4,6]){
 box(s+f,d*9.76,1.46,.11,2.77,.079,0x36213c);
 box(s+f,d*9.77,2.13,.14,.083,1.88,0x281735);
 box(s+f,d*9.78,.44,.17,.22,1.86,0x562b40);
}
for(let j of [-7,0,7])box(s+j,d*9.58,1.91,.54,3.8,.46,0x41213a);
box(s,d*8.92,3.33,.16,.09,14.4,accent,lit);
box(s,d*9.29,3.55,.95,.45,14.8,0x723454);
for(let j=-5;j<7;j+=4){
 if(crossings.some(x=>abs(x-s-j)<4))continue;
 box(s+j,d*9.42,.51,.5,.5,2.7,0x332139);
 shape(leaf,s+j,d*9.42,.98,.46,.54,1.42,0x7d4352);
}
box(s,d*15,h/2-1,10,h+2,15,wall);
for(let y=4;y<h;y+=3){
box(s,d*10,y,1,.21,15.2,0x271c36);
for(let j=-6;j<=6;j+=2)box(s+j,d*9.95,y+1.4,.15,1.6,1.23,rnd()>.46?0xffab79:0x261835,lit)}
for(let j=-6;j<7;j+=2)box(s+j,d*9.93,1.45,.2,2.5,1.8,rnd()>.4?0xfa886b:0x68304e,lit);
box(s,d*9.4,3.8,1.6,.21,14.7,0xa4395b);
quad(shop[quay?floor(rnd()*4):4+floor(rnd()*6)],at(s+3*d,9*d,3.4),at(s-3*d,9*d,3.4),at(s-3*d,9*d,4.9),at(s+3*d,9*d,4.9),0xffffff);
if(quay||rnd()>.6)return;
box(s+5,d*9,5.7,1.4,4,.32,accent,lit);
for(let j=0;j<4;j++)box(s+4.8,d*9,4.5+j*.8,.92,.16,.08,0xffd890,lit)}
function tower(s,d){
 const size=12+rnd()*7,h=19+38*rnd(),l=d*(28+rnd()*21),wall=[0x3a2c5a,0x4a2f60,0x2f2a52][floor(rnd()*3)];
 const corners=[[s-size/2,l-size/2],[s-size/2,l+size/2],[s+size/2,l+size/2],[s+size/2,l-size/2]];
 for(let j=0;j<4;j++){
   const [a,b]=[corners[j],corners[(j+1)%4]],c=new T.Color(wall);
   for(const [p,u,y] of [[a,0,-7],[b,1,-7],[b,1,h],[b,1,h],[a,0,h],[a,0,-7]])emit(facade,at(...p,y),c,u*size,y+7);
 }
 box(s,l,h,size,.33,size,0xeb6392,lit);
 box(s,l,h+1.6,.33,3.2,.33,0x342040);
 flare(group,at(s,l,h+3.3),2.6,0xff264f,.93)
}
// Freeways on piers over the bay, from lateral offset m at s to n at e, deck
// height y, on either side (the sign of m): their near side, lamps and lanes
// face the road. Harbor City's runs just below the road so its traffic shows
// over the low barrier; the Aurora Freeway's two decks stand above it. Both
// swing out across the water at their ends. Light ribbons (`trails`) stand for
// the traffic: white head lights come toward the player on the near lanes,
// red tail lights run ahead on the far ones.
const swing=(s,a,b,w)=>w+170*((1-clamp((s-a)/220))**2+(1-clamp((b-s)/220))**2);
const bayway=s=>swing(s,cityIn,cityOut,63),highway=s=>swing(s,cityEnd,snowIn,70);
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
const overpasses=short?[1936,2432]:[6304,6944,7472],underpass=(s,w)=>overpasses.some(x=>abs(x-s)<w);
function overpass(s){
 const y=12,u=V(sin(angles[s]),0,-cos(angles[s])),w=-8-at(s).y;
 box(s,0,y,400,2.4,16,0x2c2340);box(s,0,y-.45,400,.5,16.16,[0x47d5fd,0xfe4379,0xa58bff][overpasses.indexOf(s)],lit);
 for(const k of [-7.85,7.85])box(s+k,0,y+1.45,400,.5,.3,0x3a2e46);
 for(const [k,col] of [[-6.4,0xfff2d8],[-3.6,0xffe2c4],[3.6,0xff3040],[6.4,0xff2a26]])
  quad(trails,at(s+k,-200,y+1.35),at(s+k,-200,y+1.95),at(s+k,200,y+1.95),at(s+k,200,y+1.35),col,-200,200);
 for(let l=-180;l<=180;l+=40){
  if(l>0)for(const d of [-1,1]){box(s,d*(l-8),y-1.6,2.8,.8,14,0x3a2e46);for(const k of [-4.5,4.5])box(s+k,d*(l-8),(w+y-2)/2,1.8,y-2-w,1.8,0x3a2e46)}
  box(s,l,y+5,.3,7.6,.3,0x2a1b37);box(s,l,y+8.7,.14,.14,6.2,0x281935);
  for(const k of [-3,3])flare(group,at(s,l,y+8.5).addScaledVector(u,k),6,0xff975e,.9)
 }
}
function beacon(s){
 let p=at(s,32,14);
 shape(stone,s,32,-8,11,14,12,0x7a5a4c);
 for(let j=0;j<6;j++)shape(trunk,s,32,3+j*2,2.2-j*.19,2.15,2.2-j*.19,j%2?0xa73148:0xffe6c1);
 shape(trunk,s,32,14,1.66,1.77,1.66,0xffeaa3,lit);
 shape(pine,s,32,15.88,2,2.5,2,0xa83156);flare(group,p,14,0xffab68,1)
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
function ferrisWheel(s){
 const a=angles[s]-.27,origin=at(s,32,18);
 const pt=(x,y)=>origin.clone().add(V(x*cos(a),y,x*sin(a)));
 function beam(x0,y0,x1,y1,w,col){
   const ratio=w/Math.hypot(x1-x0,y1-y0);
   const dx=(y0-y1)*ratio,dy=(x1-x0)*ratio;
   quad(lit,pt(x0-dx,y0-dy),pt(x0+dx,y0+dy),pt(x1+dx,y1+dy),pt(x1-dx,y1-dy),col)
 }
 box(s,32,-11,28,21,12,0x38283f);
 for(let k of [-1,1])beam(0,0,k*7,-19,.72,0x613451);
 for(let j=0;j<48;j++){
  const t=PI*j/24,next=PI*(j+1)/24;
  for(let r of [14,15])beam(r*cos(t),r*sin(t),r*cos(next),r*sin(next),.12,r===15?0xffca7b:0xff8274);
  if(j%2)continue;
  const x=15*cos(t),y=15*sin(t),c=j%4?0x6cfff5:0xff6689;
  beam(0,0,x,y,.07,0xffb491);
  quad(lit,pt(x-1,y-1.6),pt(x+1,y-1.6),pt(x+1,y),pt(x-1,y),0x381c45);
  quad(lit,pt(x-.84,y-1),pt(x+.84,y-1),pt(x+.84,y-.23),pt(x-.84,y-.23),c);
  flare(group,pt(x,y),4,c,.64)
 }
 flare(group,origin,12,0xffbeb0,.94)
}
function spire(s){
 const l=-21;
 box(s,l,24,7,48,7,0x211831);
 for(const d of [-1,1])box(s,l+d*3.53,26,.22,46,7,0x6baaff,lit);
 for(let i=0;i<5;i++){
  const w=14-abs(2-i)*2;
  box(s,l,48+i*1.6,w,1.7,w,0x3c214e);
  box(s,l,48.7+i*1.6,w+.2,.25,w+.2,i%2?0x8edfff:0xff4c98,lit)
 }
 shape(pine,s,l,66,2.8,24,2.8,0x703651);
 box(s,l,73,.36,20,.36,0xff8cc7,lit);flare(group,at(s,l,83),11,0xf953bc,.98)
}
// The observatory on the slope just past the finish, left of the road and
// clear of trees: a plinth, a drum with a band of warm windows, a snowy dome
// with its slit turned to the sky, a smaller dome and a red beacon on a mast.
const observatoryAt=short?-1e5:total+110,nearObservatory=s=>abs(s-observatoryAt)<32;
function observatory(s){
 const l=-32,y=13;
 box(s,l,y-5,19,11,19,0x4b4366);
 shape(drum,s,l,y+3.5,7.2,7,7.2,0xc9c2e0);shape(drum,s,l,y+4.4,7.3,.7,7.3,0xffc98a,lit);
 shape(dome,s,l,y+7,7.6,7.6,7.6,0xf2eef9);shape(dome,s,l,y+7,1.5,7.75,7.75,0x2a2142,solid,-.5);
 shape(drum,s+9,l+6,y+1.5,3,3,3,0xb8b0d4);shape(dome,s+9,l+6,y+3,3.2,3.2,3.2,0xe8e3f4);
 box(s-8,l-5,y+8,.3,16,.3,0x2a1b37);flare(group,at(s-8,l-5,y+16.2),5,0xff2448,.95);
 flare(group,at(s,l+7.5,y+4.4),16,0xffb070,.5)
}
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
 for(let s=from;s<to;s+=5+dr()*8)for(const [d,near,spread] of sides){
  if(d>0&&s<from+80)continue;
  const w=13+dr()*16,dd=w*(.7+.6*dr()),r=Math.hypot(w,dd)/2,p=at(s,d*(near+r+dr()**1.6*spread));
  if(towers.some(t=>t.p.distanceTo(p)<t.r+r+4))continue;
  // Overpasses keep a corridor free of towers.
  if(!roadClear(p,s,r+min(near,60),900)||overpasses.some(x=>{const q=p.clone().sub(at(x)),a=angles[x];return abs(q.x*cos(a)+q.z*sin(a))<230&&abs(q.x*sin(a)-q.z*cos(a))<r+14}))continue;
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
// against; cars move with the clock at the camera-motion speed.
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
// Left of the road behind the street; right of it across the harbour and, in
// Light City, behind the street towers.
skyline(cityIn,cityOut,[[-1,30,200],[1,250,320]]);skyline(finalCity,short?total+300:cityEnd-40,[[-1,30,200],[1,60,200]]);
}
// Everything along the road from s to s+2 but the road itself.
function build(s){
const e=s+2,city=town(s),quay=city&&s<finalCity;
if(snowy(s))summit.build(s);
if(city&&!quay&&s%24===0&&!underpass(s,24))tower(s,1);
if(quay)freeway(s,e,bayway(s),bayway(e),-1.2);
if(causeway(s))for(const d of [-1,1])freeway(s,e,d*highway(s),d*highway(e),3.5);
if(overpasses.includes(s))overpass(s);
if(quay&&s%36===0)yacht(s);
if(s===cityIn+192||(!short&&s===cityOut-248))ferrisWheel(s);
if(s===finalCity+208||s===min(cityEnd,total)-80)spire(s);
if(s===observatoryAt)observatory(s);
if(s===4760||s===174)beacon(s);
if(onBridge(s))span(s);
if(s===4736)for(const d of [-1,1])box(s,d*7.89,6,.71,12,.87,0x512d4b)
}
function side(s,d){
if(town(s))street(s,d);
else if(!onBridge(s))slopes(s,d)
}
// The neon tubes on the street's posts, none on the harbour's railing; they light
// what stands round them.
const neon=(s,d)=>town(s)&&(d<0||s>=finalCity)?[s<finalCity?0x84fbe7:sin(.19*s+d*1.7)>0?0x47d5fd:0xfe4379,d*8.03,4.2]:null;
// One side of a city street: the harbour's railing, or shops, neon and wires.
function street(s,d){
const e=s+2,quay=s<finalCity,clear=!nearZebra(s);
if(quay&&d>0){
 strip(s,e,9.5,9.6,.19,0x39293e,-30);
 if(clear){
  strip(s,e,8.5,8.5,1.09,0x905870,1.23);
  if(s%4===0){
   box(s,8.5,.75,.22,1.35,.22,0x452a48);
   box(s,8.5,1.47,.24,.14,.24,0xffbc83,lit)
  }
 }else strip(s,e,9.5,9.5,.2,0x39304e,2.9)
 return
}
if(s%16===0&&!underpass(s,16))building(s,d);
if(!quay&&clear&&s%32===8){
 box(s,d*7.9,1.75,.11,3.5,.11,0x2a1325);
 box(s,d*7.9,2.86,.8,1.79,.16,0x291937);
 for(let j=0;j<3;j++)box(s-.1,d*7.9,2.37+.4*j,.49,.11,.08,0xffb564,lit);
}
if(!clear||s%32)return;
const [c]=neon(s,d);
box(s,d*8.15,3.8,.08,6.6,.15,c,lit);
flare(group,at(s,d*8.03,4.2),5,c,.41);
if(!quay)for(const y of [6.8,7.24,7.68])for(let n=0;n<8;n++){
const A=at(s+n*4,d*7.46,y-.7*sin(n*PI/8)),B=at(s+n*4+4,d*7.46,y-.7*sin((n+1)*PI/8));
quad(lit,A,B,B.clone().add(V(0,.045,0)),A.clone().add(V(0,.045,0)),0x271e36)}
}
// Star Bridge's red lamps, towers and cables.
function span(s){
if(s%8===0)for(const d of [-1,1]){
 box(s,7.44*d,1.82,.13,1.7,.13,0x201c39);
 box(s,7.44*d,2.48,.29,.47,.29,0xff6589,lit);
 flare(group,at(s,7.44*d,2.53),3.7,0xff4468,.78)
}
if(s%64===0)for(const d of [-1,1]){
 box(s,d*7.89,6,.71,12,.87,0x512d4b);
 box(s,d*7.89,12.19,.76,.32,.82,0xff8167,lit);
 for(let n=0;n<16;n++){
  const A=at(s+n*4,d*7.9,11.8-8.5*sin(n*PI/16)),B=at(s+n*4+4,d*7.9,11.8-8.5*sin((n+1)*PI/16));
  quad(lit,A,B,B.clone().add(V(0,.15,0)),A.clone().add(V(0,.15,0)),0x4e2445);
  const y=11.8-8.5*sin(n*PI/16);box(s+n*4,d*7.9,y/2,.095,y,.095,0x6e3552)
 }
}
}
// The land beside the open road. The left is a cliff and the right the woods
// or a drop to the sea. The causeway has the sea on both sides; Snow Peak's ridge
// and drop wear snow, lit by the moon (it is always night there).
function slopes(s,d){
const e=s+2,cliff=d<0&&!causeway(s),woods=inWoods(s),ice=snowy(s);
if(cliff||woods){
strip(s,e,d*8,d*43,.18,ice?0xd8dcee:0x57542f,cliff?17:5);
if(!cliff&&s%4===0){
 shape(leaf,s,13*d,1.08,3.5,1.25,4,0x7a4a34,solid,.41,.13);
 shape(leaf,s,18*d,2,5,1.7,5,0xa85a3c,solid,.22,.11)
}
if(cliff){
 strip(s,e,-14,-18,.12,ice?0xdfe2f2:0x8a6450,7);
 strip(s,e,-18,-26,7,ice?0xd4d8ea:0x5e5632,11);
 strip(s,e,-26,-46,11,ice?0xe2e5f4:0x645a36,14)
}
if(cliff&&s%8===0){
let h=5+rnd()*5;
shape(stone,s,21*d,h*.38,10,h,12,ice?0x6a6876:0x8d6a58,solid,rnd()*.3,.1);
shape(leaf,s,d*15.3,1,5,4+rnd()*4,6,ice?0xe4e6f4:0x8a5a3a,solid,rnd(),.19)}
if(s%6===0&&(s>115||s%18===0)&&!(cliff&&nearObservatory(s))){
let r=.65+rnd()*.51;
tree(s,d*((cliff?18:11)+rnd()*4),cliff?5.7:-.2,r);
if(woods||s>140)tree(s,d*((cliff?25:18)+rnd()*4),cliff?9:1,r*1.3)}
}else{strip(s,e,9*d,12*d,.2,ice?0xc4c8dc:0x7d5c4c,-13);
if(s%22===0&&!causeway(s))tree(s,d*10,-1,.7,3.8)}
if((woods||cliff)&&!ice&&s%12===0){
 for(let f=0;f<3;f++){
  let h=.2+rnd()*.55;
  shape(pine,s+f*.42,8.48*d,h*.5,.135,h,.12,f===0?0xe68863:0xae5362,solid,.43,d*(.15+rnd()*.25))
 }
}
if(s%4===0&&!causeway(s))shape(leaf,s,9.3*d,.3,.85,.4+rnd(),1.7,ice?(rnd()>.5?0xdcdff0:0x9a9cb0):rnd()>.5?0xa85a3c:0x6a6a34,solid,rnd(),.15)
}
// Ground heights of the cliff (left) and the woods' right slope, from the strips in build.
const cliffGround=a=>max(.18+(a-8)*.4806,a<14?-9:a<18?.12+(a-14)*1.72:a<26?7+(a-18)*.5:11+(a-26)*.15);
const woodsGround=a=>.18+(a-8)*.1377;
function detail(start,{put,light,add}){
 for(let s=start;s<start+64;s+=2){
  if(tunnel(s)||tunnel(s-8)||tunnel(s+8)||(s>=4530&&s<4750)||causeway(s))continue;
  const city=town(s),quay=city&&s<finalCity,quiet=crossings.some(x=>abs(s-x)<26);
  const woods=inWoods(s),pines=s>3000&&s<4500||snowy(s);
  const sign=[-4,-2,0,2,4].some(j=>arrows.has(s+j));
  if(city){
   if(quiet)continue;
   for(const d of [-1,1]){
    // Kerb bollards between the existing posts (the quay railing has its own),
    // promenade lamps between the street lights.
    if(s%8===2&&!sign&&!(quay&&d>0))put('bollard',s%16===10?1:2,s,d*7.5,.2,1,1,1,dr()*PI);
    if(s%32===16&&!sign)put('lamp',1,s,d*7.95,.2,1)
   }
   continue
  }
  // The cliff side: a second tree line on the ridge, boulders at its foot.
  if(s%6===0&&!nearObservatory(s))for(let row=0;row<2;row++){
   const a=30+row*7+dr()*5,y=cliffGround(a),pick=dr(),k=1+dr()*.6;
   const kind=pines||(woods&&pick<.3)?'pine':pick<.25?'cypress':'round';
   put(kind,row?2:1,s+dr()*4-2,-a,y-.3*k,k,k*(.9+dr()*.25),k,dr()*6,dr()*.08-.04)
  }
  if(s%8===4&&dr()<.6){const k=.5+dr()*.7,a=8.8+dr()*1.6;put('rock',dr()<.5?1:2,s,-a,cliffGround(a)-.25*k,k,k,k,dr()*6,dr()*.3)}
  if(!woods)continue;
  // Deeper woods on the right slope, rocks behind the guard rail.
  if(s%4===0)for(let row=0;row<3;row++){
   if(row===2&&s%8)continue;
   const a=24+row*7+dr()*(row===2?3:5),pick=dr(),k=1+dr()*.6;
   put(pines||pick<.35?'pine':pick<.5?'cypress':'round',row?2:1,s+dr()*3-1.5,a,woodsGround(a)-.3*k,k,k*(.9+dr()*.25),k,dr()*6,dr()*.08-.04)
  }
  if(s%8===0&&dr()<.4){const k=.4+dr()*.5,a=8.7+dr()*1.2;put('rock',2,s,a,woodsGround(a)-.25*k,k,k,k,dr()*6,dr()*.3)}
 }
 // Landmarks come after the loop so the trees keep their places. All sit on
 // ground the sections build: the ridge step (to 46 m left) and the sea drop.
 const j=(start+32)/64,mid=start+32,away=s=>!town(s)&&!tunnel(s-40)&&!tunnel(s+40)&&!(s>=4500&&s<4760)&&s>60;
 // No sea life by the causeway's decks or up in the snow.
 const sea=s=>away(s)&&!inWoods(s)&&!causeway(s)&&!snowy(s),stops=short?[1661]:[4983];
 // Wind farms on the ridge of Sun Pass and Lighthouse Bay, turned to face the
 // oncoming car; the rotor shares the mast's transform.
 if(j%6===2||j%6===3)for(const s of [mid-16,mid+16])
  if(away(s)&&away(s+40)&&/Sun|Lighthouse/.test(district(s))){
   const k=.9+.2*dr();add('rotor',put('mill',1,s,-45,13.6,k,k,k,.3))
  }
 // One diner per route on a deck over the sea, on a straight between two trees
 // of the drop and clear of the bend arrows.
 for(const s of stops)if(s>=start&&s<start+64)put('diner',1,s,9.5,.2,1);
 // Pine Valley's power line on the ridge: a pylon every 128 m, sagging wires to the next.
 const pylon=s=>s%128===0&&district(s)==='Pine Valley'&&!tunnel(s-144);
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
  if(s%6!==2||s%22<4||s%22>18||dr()>.5)continue;
  const a=9.6+dr()*.6,y=drop(a)-.3,k=(1.5+dr()*2.5-y)/6.9,slim=dr()<.3;
  put(slim?'cypress':'round',dr()<.5?1:2,s+dr()*2-1,a,y,slim?.6*k:k,k*(.95+dr()*.2),slim?.6*k:k,dr()*6,dr()*.08-.04)
 }
 // Out on the water an item keeps r metres from every road point, so no other
 // bend runs through it: sea stacks (a low one carries a cypress), boats with
 // a masthead light and, now and then, a village on an island.
 const offshore=(s,l,r)=>roadClear(at(s,l),s,r);
 // Close enough to show through the fog; a village section keeps its island clear.
 if(sea(mid)&&![174,4760].some(x=>abs(x-mid)<60)){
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
 const harbor=town(mid)&&mid<finalCity&&!crossings.some(x=>abs(x-mid)<40);
 if((sea(mid)||harbor)&&!tunnel(mid-40)&&!tunnel(mid+40)&&dr()<.6){
  const s=mid+dr()*40-20,l=26+dr()*24,y=10+dr()*10,n=3+floor(dr()*4);
  for(let i=0;i<n;i++){const k=1.2+dr()*.5;put('gull',i<3?1:2,s+dr()*12-6,l+dr()*12-6,y+dr()*5,k,k,k,dr()*6)}
 }
 if(sea(mid)&&j%3===1&&dr()<.8)light('burner',put('balloon',1,mid,70+dr()*90,16+dr()*30,1,1,1,dr()*6));
 if(sea(mid)&&j%3!==1&&dr()<.35)put('glider',1,mid,40+dr()*30,33+dr()*12,1,1,1,dr()*6);
 for(const s of [174,4760])if(s>=start&&s<start+64)put('beam',1,s,32,14,1);
}
// The shape of the land (terrain.js).
function land({s,d,side,z:sz},yr,M,x,z){
 const {smooth,ramp,ridges}=terrain,last=total+660;
 // The left side. The road runs along the foot of the range: rising faster
 // than the line of sight over the ridge and its trees, so the slopes show
 // above them, to snowy peaks of 500-700 m some 700 m away.
 const city=ramp(sz,cityIn,cityOut,60)+ramp(sz,finalCity,cityEnd,60),bay=short?0:ramp(sz,4500,4760,60)+ramp(sz,cityEnd,snowIn,60);
 const cliff=yr+(d<43?.48*(d-8)-2.3:14.5+(d-43)*.56)+400*M*smooth(43,650,d);
 const town=yr-.5+max(0,d-260)*.5+400*M*smooth(260,900,d);
 const sea=max(-34,yr-3-(d-8)*.9)+max(0,d-240)*.42+400*M*smooth(240,900,d);
 let y=mix(mix(cliff,town,city),sea,bay);
 if(side>0){
  const woods=ramp(sz,cityOut,woodsEnd,70),lights=ramp(sz,finalCity,cityEnd,60);
  const isle=max(0,ridges(x+5e3,z,1/600)*170-96)*smooth(260,600,d);
  const sea=max(-34,yr-13-(d-12)*1.2)+isle;
  // Low hills: higher ones would hide the low sun ahead to the right.
  const slope=yr+(d<43?.137*(d-8)-2.5:2.3+(d-43)*.12)+110*M*smooth(43,600,d);
  // Toward the end of the route the right side takes the left side's land,
  // so past the end, where the sides meet, there is no seam.
  y=mix(mix(mix(sea,slope,woods),max(-34,yr-.5-max(0,d-300)*.25),lights),y,smooth(last-400,last-100,sz))
 }
 // Past the Snow Peak finish the land falls away on both sides and ahead,
 // so the summit looks out over a valley under the night sky.
 const top=short?0:smooth(total-300,total+200,sz)*smooth(40,160,d);
 return top>0?mix(y,max(yr-12-(d-40)*.3,8)+170*M*smooth(500,1500,d),top):y
}
// Trees stay out of the cities; to the right of the harbour lies the sea.
const forest=(s,side)=>(side<0?terrain.ramp(s,cityIn,cityOut,60):0)+terrain.ramp(s,finalCity,cityEnd,60)<.3;
// Night falls over the same share of both rides: the long ride's last 3.2 km
// (the Aurora Freeway and Snow Peak) run in full night, and an aurora rises
// over the first 900 m of the causeway.
const share=short?total/7800:1;
return {
 name:'Sunset Pass',length:total,label:short?'2.6 km':'11.0 km',query:short?'?kort':'?lang',
 // Records are kept by distance, as they were before there were worlds.
 board:total,
 next:short?['?lang','Long ride · 11.0 km　⇄']:['?kort','Short ride · 2.6 km　⇄'],
 // Calibrated for RANKED_VERSION 8 (traffic in the player's lanes, the bus
 // ride), bots braking below 90 km/h for walkers and steering round cars
 // (steering 51.10 / 205.60 s, drifting 48.62 / 197.47 s), with the
 // RANKED_VERSION 7 margins; gas only (52.10 / 219.60 s) still earns bronze.
 medals:short?[5513,5150,5017,4882]:[23667,20735,20119,19797],
 bends,
 // Snow Peak climbs 100 m to the finish.
 height(i){
  const climb=clamp((i-8950)/2000);
  return (i>2500?8*(1-cos((i-2500)/232)):0)+2.7*sin(i/117)-2.4*sin(i/201)+1.4*cos(i/71)+100*climb*climb*(3-2*climb)
 },
 // Its records are from before hills counted in the driving.
 hills:false,
 sectors:[[0,'Sun Pass'],[cityIn,'Harbor City'],[cityOut,'Mountain Road'],[finalCity,'Light City'],[cityEnd,'Summit Road']].filter(([s])=>s<total),
 district,
 flanks:false,       // its three tunnels lie straight ahead, in mountains of their own
 // The first mountain is a headland, falling to the sea on the right.
 tunnels:[[288,400,48,.7],[3328,3568,64,.45],[9632,9792,64,.45]].filter(([s])=>s<total),
 crossings:short?[{at:[900,2220],side:-1,lead:168}]:[{at:[1570,2640],side:-1,lead:168},{at:[6200,7100],side:1,lead:310}],
 pads:short?[[1265,1.65],[1445,4.7],[1860,1.65]]:
  [[1035,1.65],[1865,4.7],[3850,1.65],[4370,4.7],[5265,1.65],[7365,4.7],[8920,1.65],[9815,4.7]],
 ramps:short?[[625,1.65],[1045,4.7]]:[[2240,1.65],[4640,4.7],[6720,1.65],[8160,4.7],[10810,1.65]],
 busJump:short?1650:7700,
 traffic:short?{seed:7,bus:0,oncoming:[[400,1200]]}:{seed:11,bus:1,oncoming:[[338],[3450],[4910],[8420]]},
 signs,
 streets:[[cityIn,cityOut],[finalCity,cityEnd]],
 rain:[[finalCity,cityEnd]],neon,
 snow:short?[]:[[snowIn,1e5]],
 dusk:[3000*share,4350*share],
 aurora:short?null:[cityEnd,900],
 leaves:s=>!town(s)&&!(s>=4500&&s<4760)&&!causeway(s)&&!snowy(s),
 // The open bay, a calm harbour, none in the woods or the last city.
 surf:s=>inWoods(s)||snowy(s)?0:!town(s)?1:s<finalCity?.4:0,
 rail:s=>!town(s),
 lamp:(s,d)=>d<0||onBridge(s)||town(s)||causeway(s),
 setup,build,side,detail,land,forest,
 light:[skies.sunset,skies.night],
 colors:{
  road:0x9d929c,line:[0xffb860,0xfff0dc,0xe0cfc4],zebra:0xffefda,verge:[0x8a7c80,0x665a62,0x9a8c90],
  rail:[0x5a5460,0xd8c0b8,0x3c3644,0xffbd66],lamp:[0x34303c,0x302c38,0xfff0c4,0xff975e],bend:[0x381c38,0xffbd5a,0xff5d19],
  tunnel:[0xc8a898,0xa88878,0x5e4850,0xc8987c,0x4a3a42,0x6a5658,0x8a7068,0x40343c],
  tunnelLight:[0xffe6ac,0xff8a43,0xffaa62,0xfb975a,0xffd791],
  portal:[0x7a5a4c,0x846454,0xb09a92,0xa08c86,0xffc28a],
  land:{soil:[0x57502f,0x6a5c36],rock:[0x7a5a4c,0x967060],peak:[0x86707a,0x9c8690],snow:[0xe8e2ea,0xf8f0f0],shore:0xc09a78},
  trees:[0x2a3f30,0x36503a,0x5a4a2c,0x7a5230,0x24382e]
 },
 tints:{round:[0xb8463c,0xdc8a48,0x9c3a48,0x7a7a3c,0xd0604e],pine:[0x385840,0x2a4434,0x4d6e4a],cypress:[0x3c5a3e,0x2e4a38,0x5e6a34],rock:[0x8d6a58,0x7a5a4c,0x9a7a66,0x6e5648]}
}
};
addWorld('sunset-short',sunset(true));addWorld('sunset',sunset(false))
})();
