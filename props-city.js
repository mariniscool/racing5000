'use strict';
// What Harbor City and Light City are built from. Models draw with the pen of
// props-azure.js: x along the street, y up, z away from it, the front at z=0.
const metro=(()=>{
const {dice,pick,oblong}=azure,cream=0xfff0dc,iron=0x2a2438;
// One picture for all that is painted or drawn in neon: twelve shop fronts (4 by 3),
// sixteen names (4 by 4) and sixteen upright signs. Fronts 0 to 5 and names 0 to 7
// belong to the harbour, the others to Light City.
const names=['OYSTER BAR','THE ANCHOR','LA SIRENA','CAFE TIDE','PIER 07','NORTH STAR','THE QUAY','MARINA','SORA','KAZE 86','GALAXY','PULSE','RAMEN','ARCADE','MIDNIGHT','ORBIT'];
const uprights=['HOTEL','SORA','CLUB','RAMEN','KAZE','DISCO','24H','NEON','SUSHI','PLAY','RADIO','MOTEL','BAR','TOKIO','LASER','VINYL'];
const hues=['#46e0ff','#ff4fa0','#ffd25a','#8f7bff','#5dffb0','#ff7a4a'];
function drawPrint(c){
 const W=512,H=341,rnd=(a,b)=>dice(a+3,b+7);
 const fill=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)},ring=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()};
 const glow=(x,y,r,col,a=.8)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');c.globalAlpha=a;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.globalAlpha=1};
 const person=(x,y,s,col)=>{ring(x,y-58*s,11*s,col);c.fillStyle=col;c.beginPath();c.moveTo(x-19*s,y);c.quadraticCurveTo(x-21*s,y-46*s,x,y-47*s);c.quadraticCurveTo(x+21*s,y-46*s,x+19*s,y);c.fill()};
 const shelf=(k,x,y,w,n,cols,tall)=>{fill('#3a2018',x,y,w,6);for(let i=0;i<n;i++){const u=w/n,h=tall*(.6+.4*rnd(k,i));fill(cols[floor(rnd(k,i+40)*cols.length)],x+i*u+u*.14,y-h,u*.72,h)}};
 for(let i=0;i<12;i++){
  const x=(i%4)*W,y=(i>>2)*H,cold=i>5,g=c.createLinearGradient(0,0,0,H);
  const [top,low]=[['#ffc874','#c8662e'],['#ffd896','#b8683a'],['#ffcf80','#d07a3a'],['#ffd8a0','#9a5230'],['#ff9f5a','#7a2f22'],['#ffe0a8','#7f8a4a'],['#ffb060','#a83020'],['#5a3cc8','#1a1050'],['#ff8ac0','#5a2068'],['#eafcff','#8fd8ee'],['#ff5a9a','#3a1050'],['#fff0b0','#e06a90']][i];
  c.save();c.beginPath();c.rect(x,y,W,H);c.clip();c.translate(x,y);g.addColorStop(0,top);g.addColorStop(1,low);c.fillStyle=g;c.fillRect(0,0,W,H);
  // Lamps above, and what each shop has on its shelves.
  const bottles=['#3f8a5a','#c8902c','#8a2f3a','#e8d8a0','#3a6a9a'],books=['#a83a30','#2f5f8a','#d8a03c','#4a7a4a','#e8dcc0'],goods=['#ff5a6a','#ffd040','#4ac0e8','#5ad080','#ff9a40','#fff'];
  if(i===0||i===4||i===10){shelf(i,40,110,430,26,bottles,46);shelf(i+20,40,178,430,24,bottles,48);fill('#4a2418',0,246,W,95);fill('#8a4a28',0,238,W,12);for(let k=0;k<4;k++)person(70+k*118+24*rnd(i,k),252,1.25,'#3a1a1c')}
  else if(i===1||i===2){for(let k=0;k<4;k++){fill('#5a2f20',34+k*122,214,86,8);fill('#5a2f20',74+k*122,214,6,120);person(50+k*122,300,1.4,'#5a2a24');person(112+k*122,300,1.35,'#74382a')}fill('#fff0c8',150,60,210,74);fill('#5a3020',160,70,190,54);for(let k=0;k<5;k++)fill('#fff0c8',172,78+k*9,100+50*rnd(i,k),3)}
  else if(i===3)for(let k=0;k<4;k++)shelf(i+k,24,86+k*66,464,38,books,54);
  else if(i===5){for(let k=0;k<90;k++)ring(20+472*rnd(i,k),120+190*rnd(i,k+100),9+13*rnd(i,k+200),['#e8486a','#ffd84a','#fff4f0','#e87ab0','#5a9a4a','#7ab05a','#ff8a4a'][k%7]);fill('#6a4a30',0,310,W,31)}
  else if(i===6){for(let k=0;k<6;k++){ring(45+k*84,70,24,'#ff4a2a');glow(45+k*84,70,60,'#ffb060',.7);fill('#3a1210',38+k*84,42,14,6);fill('#3a1210',38+k*84,92,14,6)}fill('#5a1f18',0,226,W,12);fill('#7a2a1c',0,238,W,103);for(let k=0;k<5;k++)person(60+k*98,268,1.35,'#2a1018')}
  else if(i===7){for(let k=0;k<6;k++){const u=14+k*83;fill('#120a2c',u,96,70,245);fill(hues[k],u+7,110,56,66);fill('#fff',u+18,126+20*rnd(i,k),24,6);fill('#0a0618',u+22,150,18,12);fill(hues[(k+2)%6],u,96,70,8);glow(u+35,144,74,hues[k],.55);if(k%2)person(u+38,341,1.7,'#0c0620')}}
  else if(i===8){for(let k=0;k<10;k++){const u=52+(k%5)*102,v=78+(k>4)*104;fill(goods[(k*3+1)%6],u-40,v-40,80,80);ring(u,v,30,'#160a1c');ring(u,v,10,goods[(k+2)%6])}fill('#38123c',0,250,W,91);person(150,290,1.5,'#200a28');person(330,290,1.5,'#200a28')}
  else if(i===9)for(let k=0;k<4;k++){fill('#fff',14,40+k*74,484,4);shelf(i+k,18,100+k*74,476,30,goods,46)}
  else for(let k=0;k<15;k++){const u=14+(k%5)*99,v=22+floor(k/5)*106;fill(['#e83a4a','#fff','#3ab0e0'][floor(k/5)],u,v,88,96);fill('#30203a',u+8,v+8,72,54);for(let j=0;j<8;j++)ring(u+18+(j%4)*18,v+48-(j>3)*14,8,goods[(j+k)%6]);ring(u+44,v+78,9,'#d8d0e0')}
  for(let k=0;k<3;k++)if(!cold||i===10||i===6)glow(90+k*166,16,110,'#fff2c0',.7);
  // The frame of the window and a door.
  c.fillStyle=cold?'#181028':'#2c1a1c';for(const u of [0,168,340,504])c.fillRect(u,0,8,H);c.fillRect(0,0,W,9);c.fillRect(0,H-30,W,30);if(!cold)c.fillRect(0,64,W,5);c.restore()
 }
 // Names: painted boards for the harbour, neon tubes for Light City.
 c.textAlign='center';c.textBaseline='middle';
 names.forEach((name,i)=>{
  const x=(i%4)*512,y=1024+(i>>2)*128,col=hues[i%6];c.save();c.beginPath();c.rect(x,y,512,128);c.clip();
  if(i<8){fill(['#1c3a44','#5a2028','#1f4038','#6a4a1c','#24304c','#4a2440','#234a50','#5c3420'][i],x,y,512,128);c.strokeStyle='#f0d8a0';c.lineWidth=5;c.strokeRect(x+10,y+10,492,108);c.font='700 74px Georgia, serif';c.fillStyle='#ffecc0';c.fillText(name,x+256,y+68,450)}
  else{fill('#140c26',x,y,512,128);c.font='900 italic 88px Arial, sans-serif';c.shadowColor=col;c.shadowBlur=26;c.lineWidth=9;c.strokeStyle=col;c.strokeText(name,x+256,y+68,450);c.shadowBlur=8;c.lineWidth=3;c.strokeStyle='#fff';c.strokeText(name,x+256,y+68,450)}
  c.restore()
 });
 uprights.forEach((name,i)=>{
  const x=i*128,y=1536,col=hues[(i*5+1)%6],step=min(150,470/name.length);c.save();c.beginPath();c.rect(x,y,128,512);c.clip();fill(i%3?'#120a22':col,x,y,128,512);
  c.strokeStyle=i%3?hues[(i+2)%6]:'#fff';c.lineWidth=6;c.shadowColor=c.strokeStyle;c.shadowBlur=14;c.strokeRect(x+9,y+9,110,494);c.shadowBlur=i%3?18:0;c.shadowColor=col;c.fillStyle=i%3?'#fff':'#1a0c2c';c.font='900 '+min(92,step*.95)+'px Arial, sans-serif';
  [...name].forEach((l,j)=>{c.fillText(l,x+64,y+256+(j-(name.length-1)/2)*step,88);if(i%3)c.fillText(l,x+64,y+256+(j-(name.length-1)/2)*step,88)});c.restore()
 })
}
let print;
const prints=()=>{if(!print){print=signMaterial(texture(2048,2048,drawPrint),1.5);print.name='prints'}return print};
// A picture of that sheet, [left, top, width, height] in parts of it, on the plane z.
function picture(p,[u,v,w,h],x0,x1,y0,y1,z,tone=0xffffff){
 const m=prints(),c=new T.Color(tone),q=[[x0,y0,u+w,v+h],[x1,y0,u,v+h],[x1,y1,u,v],[x0,y1,u+w,v]];
 for(const i of [0,1,2,2,3,0]){const [x,y,s,t]=q[i];emit(m,p.q(x,y,z),c,s,1-t)}
}
const inset=.002;
const front=i=>[(i%4)/4+inset,floor(i/4)/6+inset,.25-2*inset,1/6-2*inset],nameAt=i=>[(i%4)/4,.5+floor(i/4)/16,.25,1/16],uprightAt=i=>[i/16,.75,1/16,.25];
// A sign on its board, w wide, and an upright one that sticks out over the pavement:
// both its sides show.
const board=(p,i,x,y,z,w)=>{picture(p,nameAt(i),x-w/2,x+w/2,y,y+w/4,z-.12);p.box(x,y+w/8,z,w+.2,w/4+.2,.2,iron)};
function upright(p,i,x,y,z,h){
 const w=h/4,turned=azure.pen(p.m.clone().multiply(new T.Matrix4().makeTranslation(x,0,z-w/2-.3)).multiply(new T.Matrix4().makeRotationY(PI/2)));
 for(const s of [-1,1]){const q=s<0?turned:azure.pen(turned.m.clone().multiply(new T.Matrix4().makeRotationY(PI)));picture(q,uprightAt(i),-w/2,w/2,y,y+h,-.2)}
 p.box(x,y+h/2,z-w/2-.3,.36,h+.2,w+.2,iron);for(const v of [.2,.8])p.box(x,y+h*v,z-.1,.1,.1,.6,iron)
}
// Houses of the harbour, of brick and painted plaster under stepped, bell-shaped or
// pointed gables, with a shop below. w wide.
const bricks=[0x9a4a3a,0x7a3a34,0xb8643c,0x4a6470,0xd8b888,0x8a5a4a,0x3f5a58,0xc87848];
function gabled(p,k,{w=9,floors=3+floor(2*dice(k,1)),d=12,shop=true}={}){
 const col=pick(bricks,k,2),g=shop?4.4:1,H=g+3.5*floors,kind=floor(4*dice(k,3)),line=oblong(-w/2,0,w/2,d),top=[3.6,4.2,3.4,1.2][kind];
 p.walls(line,-3,g,0x4a3434,99,99);p.walls(line,g,H,col,w/Math.round(w/2.1),3.5);
 if(shop){picture(p,front(floor(6*dice(k,4))),-w/2+.5,w/2-.5,.45,3.6,-.06);p.box(0,3.95,-.12,w,.7,.35,cream);board(p,floor(8*dice(k,5)),0,3.35,-.5,min(5.2,w-2));if(k%3)p.awning(0,3.55,-.3,w-1,pick([0xb83a34,0x2f6a70,0xd89a3c],k,6),1.7)}
 // White bands between the floors, a warm line of light under the gable, and sills.
 for(let f=1;f<=floors;f++)p.box(0,g+3.5*f-.1,-.08,w+.1,.2,.3,cream);p.box(0,H-.45,-.2,w-.4,.1,.1,0xffb868,lit);
 const wallTo=(pts,z)=>{for(let i=1;i<pts.length-1;i++){const t=new T.Color(col);for(const [x,y] of [pts[0],pts[i],pts[i+1]])emit(surface.plaster,p.q(x,y,z),t)}},roof=pick([0x7a3a30,0x4a3a44,0x8a4a38],k,7);
 if(kind<3){
  const line=kind===0?[[-w/2,H],[-w/2,H+1],[-w*.34,H+1],[-w*.34,H+2.1],[-w*.18,H+2.1],[-w*.18,H+3.3],[w*.18,H+3.3],[w*.18,H+2.1],[w*.34,H+2.1],[w*.34,H+1],[w/2,H+1],[w/2,H]]:
   kind===1?[[-w/2,H],[-w*.4,H+.5],[-w*.3,H+1.4],[-w*.24,H+2.8],[-w*.14,H+3.6],[0,H+4],[w*.14,H+3.6],[w*.24,H+2.8],[w*.3,H+1.4],[w*.4,H+.5],[w/2,H]]:[[-w/2,H],[0,H+3.3],[w/2,H]];
  const fan=[[0,H],...line];wallTo(fan,-.02);wallTo(fan,.5);for(let i=0;i<line.length-1;i++){const [a,b]=[line[i],line[i+1]];p.face([a[0],a[1]+.12,-.22],[b[0],b[1]+.12,-.22],[b[0],b[1]+.12,.62],[a[0],a[1]+.12,.62],cream,surface.plaster);p.face([a[0],a[1]-.12,-.22],[b[0],b[1]-.12,-.22],[b[0],b[1]+.14,-.22],[a[0],a[1]+.14,-.22],cream,surface.plaster)}
  for(const s of [-1,1])p.face([s*w/2,H,.4],[s*w/2,H,d],[0,H+2.6,d],[0,H+2.6,.4],roof,surface.roof);
  p.put('drum',0,H+1.5,-.06,.62,.14,.62,0xffc070,lit,0,PI/2);p.box(0,H+top-.9,-.9,.16,.16,1.7,iron)
 }else{p.slope(azure.oblong(-w/2-.3,-.3,w/2+.3,d+.3),H,oblong(-w/2+1.6,1.8,w/2-1.6,d-1.8),H+3.4,roof);p.lid(oblong(-w/2+1.6,1.8,w/2-1.6,d-1.8),H+3.4,0x3a3040);for(const x of [-w*.24,w*.24]){p.box(x,H+1.5,.9,1.5,2,1.6,cream,surface.plaster);p.box(x,H+1.5,.06,1,1.4,.1,0xffbe74,lit);p.box(x,H+2.65,.9,1.9,.3,2,roof,surface.roof)}}
 p.box(w*.36,H+3,d*.6,.9,3.4,.9,0x6a3a34,surface.plaster);
 // A lantern beside the door.
 p.box(-w/2+.2,3,-.5,.3,.44,.3,0xffb860,lit);p.box(-w/2+.2,3.3,-.35,.4,.1,.7,iron)
}
// A brick warehouse, dark up to above a walker's head: it stands behind the zebras.
function warehouse(p,k,w=26){
 const col=pick([0x6a3834,0x5c3a3c],k),H=13,line=oblong(-w/2,0,w/2,14),n=Math.round(w/5.2);
 p.walls(line,-3,3.2,0x2c2030,99,99);p.walls(line,3.2,H,col,99,99);p.ledge(line,3,.3,.25,0x8a6a5a);p.ledge(line,H,.6,.5,0x9a7462);
 for(let i=0;i<n;i++){
  const x=(i-(n-1)/2)*5.2;p.box(x,6.2,-.05,3,4.2,.1,0xffb866,lit);p.put('drum',x,8.3,-.05,1.5,.1,1.5,0xffb866,lit,0,PI/2);
  for(const u of [-.75,0,.75])p.box(x+u,6.7,-.14,.12,6,.1,iron);for(const y of [5.2,6.8,8.3])p.box(x,y,-.14,3,.12,.1,iron);p.box(x,4,-.2,3.5,.24,.5,0xb08a78);p.box(x+2.6,8,-.15,.7,10,.4,col,surface.plaster)
 }
 for(const s of [-1,1])p.face([s*w/2,H,0],[s*w/2,H,14],[0,H+4.6,14],[0,H+4.6,0],0x4a3a44,surface.roof);p.face([-w/2,H,.1],[w/2,H,.1],[0,H+4.6,.1],[0,H+4.6,.1],col);
 board(p,4+k%4,0,H-1.7,-.4,8);for(const x of [-6,6])p.box(x,H+.9,-1.4,.14,.14,2.4,iron),p.put('cone',x,H+.6,-2.4,.5,.4,.5,0xffd08a,lit)
}
// A clock tower of brick, some 62 m high, with a lit dial on every side.
function clockTower(p){
 const w=5,col=0x9a5240;
 const sq=(r,z=6)=>oblong(-r,z-r,r,z+r);
 p.walls(sq(8),-3,9,0xc8a884,5.3,9);p.ledge(sq(8),9,.8,.7,cream);p.lid(sq(8.6),9.8,0x8a7468);
 p.walls(sq(w),9,38,col,3.3,5.4);for(const s of [-1,1])for(const t of [-1,1])p.box(s*w,24,6+t*w,1.3,30,1.3,0xb87a58,surface.plaster);
 for(const y of [20,30,38])p.ledge(sq(w),y,.6,.7,cream);p.ledge(sq(w),37.6,.16,.6,0xffb868,lit);
 p.walls(sq(w+.4),38.6,49,0xc8a884,99,99);
 for(let i=0;i<4;i++){const a=i*PI/2,f=(x,y,o,W,H,D,c,m)=>p.box(x*cos(a)+(w+.4+o)*sin(a),y,6-x*sin(a)+(w+.4+o)*cos(a),W,H,D,c,m,a);
  const disc=(r,o,c,m)=>p.put('drum',(w+.4+o)*sin(a),43.8,6+(w+.4+o)*cos(a),r,.2,r,c,m,a,PI/2);disc(4.1,.05,iron);disc(3.7,.16,0xffe6b0,lit);for(let h=0;h<12;h++){const b=h*PI/6;f(3.1*sin(b),43.8+3.1*cos(b),.32,h%3?.22:.4,h%3?.5:.8,.1,iron)}
  f(.7,44.9,.36,.3,2.8,.1,iron);f(-1,43.3,.38,2.4,.26,.1,iron)}
 p.ledge(sq(w+.4),49,.8,.9,cream);p.ledge(sq(w+.4),48.7,.16,.8,0xffb868,lit);
 for(const s of [-1,1])for(const t of [-1,1]){p.box(s*4.4,52,6+t*4.4,1.1,5,1.1,0xb87a58,surface.plaster);p.put('cone',s*4.4,55.6,6+t*4.4,.9,2.4,.9,0x4f8a7a)}
 p.walls(sq(3.4),49.8,54.4,0xffb060,99,99);p.box(0,52,6,5.6,3.4,5.6,0xffb45e,lit);for(let i=0;i<4;i++)for(const u of [-2.4,0,2.4]){const a=i*PI/2;p.box(u*cos(a)+3.4*sin(a),52,6-u*sin(a)+3.4*cos(a),.6,4.8,.6,0xb87a58,surface.plaster,a)}
 p.slope(sq(5.2),54.4,sq(2.2),59,0x4f8a7a);p.slope(sq(2.2),59,sq(.1),68,0x4f8a7a);p.put('ball',0,68.6,6,.6,.6,.6,0xe8b84c);p.put('stem',0,71,6,.08,4.6,.08,0xe8b84c)
}
// A market stall: goods under a striped cloth, with a string of bulbs.
function stall(p,k){
 const col=pick([0xd8483c,0x2f8f8a,0xe8a03c,0x6a5ab0],k);
 p.box(0,.5,.8,3.4,1,1.5,0x6a4632,surface.wood);p.awning(0,3.1,1.7,3.8,col,2.6);for(const x of [-1.8,1.8]){p.put('stem',x,1.3,1.7,.05,3.2,.05,0x4a3428);p.put('stem',x,1,-.8,.05,2.4,.05,0x4a3428)}
 for(let i=0;i<4;i++){const x=-1.25+.84*i,c=pick([[0xe8503c,0xf07a3c],[0xf2c23a,0xffe08a],[0x6aa84a,0x8ac25a],[0xe87aa0,0xfff0f0],[0xc8d8dc,0x9ab8c8]],k,i);p.face([x-.38,1.05,.15],[x+.38,1.05,.15],[x+.38,1.4,1.3],[x-.38,1.4,1.3],0x8a6040,surface.wood);for(let j=0;j<6;j++)p.put('bud',x-.22+.22*(j%3),1.22+.13*(j>2),.4+.45*(j>2),.14,.14,.15,c[j%2])}
 for(let i=0;i<5;i++)p.put('bud',-1.6+.8*i,2.1-.1*(i%2),-.75,.12,.15,.12,0xffd48a,lit)
}
// A plane tree of the quay, wound with lights.
function lightTree(p,k){
 wild.limb(p,[[0,0,0,.26],[0,2.6,0,.2],[.3,4.2,0,.12]],0x5a4038,5);for(let i=0;i<4;i++){const a=i*1.57+k;wild.limb(p,[[0,2.5,0,.13],[1.5*cos(a),4.4,1.5*sin(a),.06]],0x5a4038,4)}
 for(let i=0;i<7;i++){const a=i*2.4+k,o=i<5?1.5:.4;wild.lump(p,o*cos(a),i<5?4.5+.4*dice(k,i):5.9,o*sin(a),1.35,1.05,k*3+i,[0x8a5a34,0xa8683a,0x6a5a34][i%3],surface.leaf,.34,1.35,0)}
 for(let i=0;i<26;i++){const a=i*2.4,t=(i+.5)/26,y=3.6+3.4*t,r=2.75*sin(PI*min(1,.25+.75*t))+.12;p.put('dot',r*cos(a),y,r*sin(a),.1,.1,.1,0xffdf9c,lit)}
 for(let i=0;i<8;i++){const a=i*.9;p.put('dot',.27*cos(a),.4+.3*i,.27*sin(a),.06,.06,.06,0xffdf9c,lit)}
}
// A sloop in the harbour, lights along its stays.
function moored(p,k){
 azure.sloop(p,k);for(const z of [-5.8,5.8])for(let i=0;i<9;i++){const t=(i+.5)/9;p.put('dot',0,mix(1.6,16,t),mix(z,-.8,t),.13,.13,.13,[0xffe2a0,0xffb46a,0x9ae8ff][k%3],lit)}
}
// A liner of 200 m, dressed in lights: bow toward -z, waterline at y=0.
function liner(p){
 const line=(g=0,a=-98,b=96,w=14)=>{const pts=[];for(let i=0;i<=6;i++){const t=i/6;pts.push([(w-g)*sin(PI/2*t)**.8,a+g+34*t])}pts.push([w-g,b-8-g],[w*.8-g,b-g]);return [...pts,...pts.slice(1).reverse().map(([x,z])=>[-x,z])]};
 const hull=line();p.walls(hull,-1,2,0xb83a34,99,99);p.walls(hull,2,9,0x18264a,99,99);p.walls(hull,9,13,0xf4f0e8,2.6,4);p.ledge(hull,9,.3,.15,0xffd48a,lit);p.lid(hull,13,0xb08a60,surface.wood);
 for(let i=0;i<6;i++){const y=13+3.4*i,l=line(1.2+.5*i,-62+5*i,88-4*i,13.6);p.walls(l,y,y+3.4,0xf6f2ea,2.6,3.4);p.ledge(l,y+3.2,.25,1,0xfffaf0);p.lid(l,y+3.4,0xb89a74,surface.wood)}
 const y=33.4;p.box(0,y+1.5,-38,20,3,8,0xf6f2ea);p.box(0,y+1.6,-42.1,19,1.4,.2,0xffd48a,lit);
 for(const z of [6,40]){for(let i=0;i<8;i++){const a=i*PI/4,b=a+PI/4,f=(a,y,o)=>[4*cos(a),y,z+o+6*sin(a)];p.face(f(a,y,0),f(b,y,0),f(b,y+11,3),f(a,y+11,3),i%8<9?0xd8482c:0,surface.plain);p.face(f(a,y+8.4,2.3),f(b,y+8.4,2.3),f(b,y+11.2,3.1),f(a,y+11.2,3.1),0x1c2030,surface.plain);p.face(f(a,y+7.6,2.05),f(b,y+7.6,2.05),f(b,y+8.4,2.3),f(a,y+8.4,2.3),0xffe6b0,lit)}}
 p.box(0,y+.3,24,12,.3,9,0x4ad8e8,lit);p.put('stem',0,y+11,-34,.3,18,.3,0xf6f2ea);
 for(const s of [-1,1])for(let i=0;i<9;i++){const z=-46+i*12;p.box(s*14.2,15.4,z,2,1.7,8,0xf08a3c);p.box(s*14.2,16.4,z,1.9,.5,7.6,0xfff4e0)}
 // Bulbs from the bow over the mast and the funnels to the stern.
 const rope=[[13,-96],[y+20,-34],[y+13,8],[y+13,42],[14,94]];for(let i=0;i<4;i++){const [a,b]=[rope[i],rope[i+1]],n=Math.round((b[1]-a[1])/3);for(let j=0;j<n;j++){const t=j/n;p.put('dot',0,mix(a[0],b[0],t)-3*sin(PI*t),mix(a[1],b[1],t),.34,.34,.34,0xffe6a8,lit)}}
}
// A tall ship at the quay, its sails furled and bulbs along the rigging: bow toward -z.
function tallShip(p){
 const line=(g,y=0)=>{const pts=[];for(let i=0;i<=5;i++){const t=i/5;pts.push([(5.2-g)*sin(PI/2*t)**.7,-26+g+y+15*t])}pts.push([5-g,20-g],[3.6-g,25-g]);return [...pts,...pts.slice(1).reverse().map(([x,z])=>[-x,z])]};
 p.slope(line(1.6,4),-1,line(0),4.4,0x5a3626,surface.wood);p.walls(line(0),4.4,5.8,0xf0dcb8,99,99);p.ledge(line(0),4.3,.2,.16,0xffc878,lit);p.ledge(line(0),5.8,.3,.25,0x8a5a3a,surface.wood);p.lid(line(.4),5,0x9a7048,surface.wood);p.box(0,6.6,17,7.4,3,11,0x6a4430,surface.wood);p.box(0,6.9,11.45,5.6,1.2,.1,0xffc070,lit);
 p.put('stem',0,8.6,-31,.26,15,.26,0x7a5234,surface.wood,0,-PI/2+.35);
 const tops=[[-12,33],[2,38],[14,28]];
 for(const [z,h] of tops){p.put('post',0,h/2+4,z,.36,h,.36,0x7a5234,surface.wood);for(let j=1;j<5;j++){const y=5+j*h/5.2,w=7.4-1.25*j;p.box(0,y,z-.4,2*w,.24,.24,0x7a5234,surface.wood);for(let i=0;i<5;i++)p.put('bud',(i-2)*w*.4,y+.35,z-.4,w*.23,.4,.42,0xf0dcb8)}}
 const gold=[0xffe2a0];bulbs(p,[0,11,-37],[0,36,-12],1.6,gold,1.4);bulbs(p,[0,36,-12],[0,41,2],.8,gold,1.4);bulbs(p,[0,41,2],[0,31,14],.8,gold,1.4);bulbs(p,[0,31,14],[0,8,24],1.4,gold,1.4);
 for(const s of [-1,1])for(const [z,h] of tops)bulbs(p,[s*5,6,z+2],[0,h*.8+4,z],.3,gold,1.6)
}
// A crane of the container port, its arm out toward -z.
function crane(p,k){
 const col=[0xd8543a,0x2f7f9a][k%2],bar=(a,b,w)=>{const [x,y,z]=[0,1,2].map(i=>(a[i]+b[i])/2),d=[0,1,2].map(i=>b[i]-a[i]),l=Math.hypot(...d);p.put('box',x,y,z,w,w,l,col,surface.plain,Math.atan2(d[0],d[2]),-Math.asin(d[1]/l))};
 for(const x of [-9,9])for(const z of [-8,10]){bar([x,0,z],[x,38,z],1.4);bar([x,14,z],[-x,14,z],1.1)}
 for(const x of [-9,9]){bar([x,14,-8],[x,14,10],1.1);bar([x,15,-8],[x,37,10],.7);bar([x,37,-8],[x,37,10],1.4)}
 for(const x of [-3,3]){bar([x,40,-58],[x,40,30],1.3);for(let z=-56;z<28;z+=7)bar([x,40,z],[-x,40,z+3.5],.4)}
 bar([0,40,2],[0,62,2],1.6);for(const z of [-54,-28,26])bar([0,62,2],[0,40,z],.4);p.box(0,41,18,8,5,11,0xe8e0d4);p.box(0,37.4,-30,3,2.6,3,0xffd48a,lit);
 for(const [y,z] of [[62.8,2],[41.5,-58],[41.5,30]])p.put('ball',0,y,z,.8,.8,.8,0xff2a2a,lit);for(let z=-50;z<30;z+=13)p.box(0,39,z,1.4,.3,1,0xfff0c4,lit)
}
// Stacked containers: n along x, m high.
function boxes(p,k,n,m){for(let i=0;i<n;i++)for(let j=0;j<2;j++){const h=1+floor(m*dice(k+i,j));for(let y=0;y<h;y++)p.box((i-(n-1)/2)*12.6,1.3+2.6*y,j*2.7,12.2,2.5,2.4,pick([0xb8443a,0x2f6a8a,0xd89a3c,0x4a7a5a,0xb8b0a8,0x7a4a7a],k+i,y*2+j))}}
// The great wheel over the harbour street, 120 m high, its hub at the origin; it
// turns in the plane of x and y. Its spokes are a star of light.
const wheelHub=70;
function wheel(p){
 const R=55,n=24,ring=(r,z,w,tone,made=lit)=>{for(let i=0;i<96;i++){const [a,b]=[i,i+1].map(j=>2*PI*j/96),f=(t,k)=>[k*cos(t),k*sin(t),z];p.face(f(a,r-w),f(b,r-w),f(b,r+w),f(a,r+w),tone(i),made)}};
 const warm=i=>[0xff5a78,0xff8a4a,0xffc45a,0xff8a4a][floor(i/4)%4],white=()=>0xfff0d8,grey=()=>0x6a5470;
 for(const s of [-1,1]){
  ring(R,s*2.7,.42,warm);ring(R-3.4,s*2.6,.16,white);ring(R*.62,s*2.4,.22,i=>i%8<4?0x64e8ff:0xa48cff);ring(R-1.7,s*2.5,.5,grey,surface.plain);
  for(let i=0;i<n;i++){
   const a=2*PI*i/n,c=cos(a),d=sin(a),bar=(from,to,w,col,z=2.4)=>p.box((from+to)/2*c,(from+to)/2*d,s*z,to-from,w,.1,col,lit,0,0,a);
   p.box(R*.5*c,R*.5*d,s*2.2,R,.2,.2,0x6a5470,surface.plain,0,0,a);
   // The star: long and short rays in turn, and a tip of another colour.
   if(i%2)bar(7,R*.6,.34,0xff6a8a);else{bar(5,R*.6,.5,0xffd27a);bar(R*.64,R-4,.34,i%4?0x64e8ff:0xffd27a)}
   for(let j=0;j<3;j++){const b=a+(j+.5)*PI/36;p.box((R-1.7)*cos(b),(R-1.7)*sin(b),s*2.62,.5,.5,.12,0xfff4d0,lit,0,0,b)}
  }
 }
 for(let i=0;i<n;i++){
  const a=2*PI*i/n,x=(R+2.6)*cos(a),y=(R+2.6)*sin(a),col=[0xff5a78,0x3fd0d8,0xffb84a][i%3];
  p.box(R*cos(a),R*sin(a),0,.4,.4,5.4,0x6a5470);
  p.put('ball',x,y,0,2.2,2.2,2.1,0xfff2e0);p.put('drum',x,y,0,2.3,.5,2.3,col,lit,0,PI/2);for(const s of [-1,1])p.put('drum',x,y,s*2.05,1.35,.1,1.35,0xffe2a0,lit,0,PI/2)
 }
 p.put('drum',0,0,0,3.4,8,3.4,0x6a3a54,surface.plain,0,PI/2);for(const s of [-1,1]){p.put('drum',0,0,s*4.1,2.6,.2,2.6,0xffe0a0,lit,0,PI/2);p.put('drum',0,0,s*4.2,1.3,.2,1.3,0xff5a78,lit,0,PI/2)}
}
// Its legs over the road: the front looks at the player, y=0 is the street, and the
// feet stand `low` deep on the side of the water (minus x).
function wheelLegs(p,low=-9){
 const bar=(a,b,w,col,made=surface.plain)=>{const d=[0,1,2].map(i=>b[i]-a[i]),l=Math.hypot(...d);p.put('box',...[0,1,2].map(i=>(a[i]+b[i])/2),w,w,l,col,made,Math.atan2(d[0],d[2]),-Math.asin(d[1]/l))};
 for(const s of [-1,1]){
  const foot=s<0?low:-1,at=(t,z)=>[s*36*t,wheelHub+(foot-wheelHub)*t,z*(4.6+6*t)];
  for(const z of [-1,1]){
   bar(at(0,z),at(1,z),1.7,0x7a4a66);
   // A row of bulbs up each leg, on the side of the player.
   for(let i=1;i<34;i++){const [x,y,w]=at(i/34,z);p.box(x,y,w-1,.5,.5,.2,i%3?0xffd48a:0xff6a8a,lit)}
  }
  for(let t=.2;t<1;t+=.2){bar(at(t,-1),at(t,1),.9,0x7a4a66);bar(at(t,-1),at(min(1,t+.2),1),.5,0x7a4a66)}
  p.box(s*36,foot-1,0,8,5,30,0x4a3a44,surface.plaster)
 }
}
// The roller coaster on the pier: its loop, a train that follows it and the same
// line for the shader.
const loop=a=>[42*cos(a)+4*cos(3*a),13+7.5*sin(2*a+.6)+3.4*cos(3*a),13.5*sin(a)-3*sin(2*a)];
function coaster(p){
 const n=120,at=i=>loop(2*PI*i/n),bar=(a,b,w,col,made)=>{const d=[0,1,2].map(i=>b[i]-a[i]),l=Math.hypot(...d);p.put('box',...[0,1,2].map(i=>(a[i]+b[i])/2),w,w,l+.1,col,made,Math.atan2(d[0],d[2]),-Math.asin(d[1]/l))};
 for(let i=0;i<n;i++){
  const a=at(i),b=at(i+1),l=Math.hypot(b[0]-a[0],b[2]-a[2]),u=[(b[2]-a[2])/l,(a[0]-b[0])/l],off=(q,k,y=0)=>[q[0]+u[0]*k,q[1]+y,q[2]+u[1]*k];
  for(const k of [-.7,.7])bar(off(a,k),off(b,k),.2,0xff5a8a,surface.plain);bar(off(a,0,-.5),off(b,0,-.5),.26,i%6<3?0xff4f88:0x62e6ff,lit);bar(off(a,-.7),off(a,.7),.14,0xf4e8e0,surface.plain);
  if(i%4===0){const s=[a[0],0,a[2]];for(const k of [-1.3,1.3])bar(off(a,k*.5,-.4),[s[0]+u[0]*k,.2,s[2]+u[1]*k],.24,0xe8dcd4,surface.plain);if(a[1]>9)bar([s[0]-u[0],a[1]*.5,s[2]-u[1]],[s[0]+u[0],a[1]*.5,s[2]+u[1]],.16,0xe8dcd4,surface.plain)}
 }
}
function train(p){
 for(let i=0;i<6;i++){const x=-i*2.7,c=[0xff4f70,0xffc040][i%2];p.box(x,.7,0,2.3,.8,1.5,c);p.box(x-.8,1.3,0,.3,.9,1.4,0x2a2438);p.box(x,.32,0,2.35,.14,1.56,0xffe6a0,lit);for(const z of [-.36,.36]){p.box(x+.1,1.4,z,.34,.6,.4,pick([0x2f8fc0,0xf2b84c,0x3f8f6a],i,z>0));p.put('bud',x+.1,1.9,z,.18,.2,.18,0xf0c8a4);p.box(x+.35,2,z,.1,.6,.1,0xf0c8a4)}}
 p.box(1.3,.75,0,.2,.4,.9,0xfff2c0,lit)
}
const trainCode=`{float a=.42*t+transformed.x*.0215;vec3 q=vec3(42.*cos(a)+4.*cos(3.*a),13.+7.5*sin(2.*a+.6)+3.4*cos(3.*a),13.5*sin(a)-3.*sin(2.*a));
 vec3 f=normalize(vec3(-42.*sin(a)-12.*sin(3.*a),15.*cos(2.*a+.6)-10.2*sin(3.*a),13.5*cos(a)-6.*cos(2.*a))),r=normalize(cross(f,vec3(0.,1.,0.)));
 transformed=q+r*transformed.z+cross(r,f)*transformed.y;}`;
// A free fall tower: the mast, and the ring of seats that climbs and drops.
function dropTower(p){
 for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1]])p.box(x,24,z,.4,48,.4,0xf4e8e0);for(let y=2;y<48;y+=2)for(let i=0;i<4;i++){const a=i*PI/2;p.box(sin(a),y,cos(a),2.6,.2,.16,0xf4e8e0,surface.plain,a,0,y%4?.7:-.7)}
 for(let y=3;y<47;y+=1.6)for(let i=0;i<4;i++){const a=i*PI/2;p.box(1.26*sin(a),y,1.26*cos(a),.7,.5,.1,[0xff4f88,0xffb84a,0x62e6ff][floor(y/6)%3],lit,a)}
 p.put('cone',0,50,0,3,4,3,0xff5a78);p.put('ball',0,52.4,0,.6,.6,.6,0xfff0c0,lit)
}
const dropRing=p=>{p.put('tube',0,0,0,2.4,1.2,2.4,0x3a3050);p.put('tube',0,.8,0,2.6,.3,2.6,0xffe6a0,lit);for(let i=0;i<10;i++){const a=i*PI/5;p.box(2.8*sin(a),-.1,2.8*cos(a),.9,1.3,.5,i%2?0xff5a78:0x3fd0d8,surface.plain,a);p.put('bud',3*sin(a),.8,3*cos(a),.2,.24,.2,0xf0c8a4)}};
const dropCode='{float a=fract(t*.07);transformed.y+=mix(3.,42.,a<.62?smoothstep(0.,.62,a):a<.74?1.:pow(1.-smoothstep(.74,.86,a),1.6));}';
// A merry-go-round under a striped tent.
function carousel(p){
 for(let i=0;i<16;i++){const [a,b]=[i,i+1].map(j=>j*PI/8),f=(r,t,y)=>[r*cos(t),y,r*sin(t)],c=i%2?0xfff2e0:0xe8486a;p.face(f(5.4,a,5),f(5.4,b,5),f(.4,b,7.8),f(.4,a,7.8),c,surface.plain);p.face(f(5.4,a,4.3),f(5.4,b,4.3),f(5.4,b,5),f(5.4,a,5),i%2?0xffd48a:0xff6a8a,lit);p.box(5*cos(a),2.5,5*sin(a),.12,4.6,.12,0xf2c860);p.box(3.7*cos(a),1.5+.3*(i%3),3.7*sin(a),1.3,.7,.4,[0xfff6ea,0x8a5a3c,0x3a3040][i%3],surface.plain,-a+PI/2);p.box(3.7*cos(a)-.6*sin(a),2.1+.3*(i%3),3.7*sin(a)+.6*cos(a),.4,.8,.3,[0xfff6ea,0x8a5a3c,0x3a3040][i%3],surface.plain,-a+PI/2)}
 p.put('drum',0,.2,0,5.4,.4,5.4,0x8a5a4c,surface.wood);p.put('tube',0,2.6,0,1.6,4.6,1.6,0xffc878,lit);p.put('ball',0,8.2,0,.5,.5,.5,0xffe6a0,lit)
}
// A booth with a lit front, for tickets and sweets.
function booth(p,k){
 const c=pick([0xe8486a,0x3fb0b8,0xf2a83c,0x7a5ac0],k);p.box(0,1.5,1.4,3.4,3,2.4,c);p.box(0,1.75,.17,2.8,1.4,.1,0xffe0a0,lit);p.box(0,.95,-.05,3.2,.14,.7,cream);p.awning(0,3.3,.3,3.8,c,1.4);p.put('cone',0,4,1.4,2.7,1.8,2.7,c);for(let i=0;i<7;i++)p.put('bud',-1.8+.6*i,3.2-.05*(i%2),-1.05,.11,.11,.11,0xffe6a0,lit)
}
// A string of bulbs from one point of the frame to another.
function bulbs(p,a,b,sag=1.5,cols=[0xffdf9c],step=1){
 const n=max(2,Math.round(Math.hypot(...a.map((x,i)=>b[i]-x))/step)),f=t=>[0,1,2].map(i=>mix(a[i],b[i],t)-(i===1)*4*sag*t*(1-t));
 for(let i=0;i<n;i++){const [q,r]=[f(i/n),f((i+1)/n)];p.face(q,r,[r[0],r[1]+.05,r[2]],[q[0],q[1]+.05,q[2]],iron,surface.plain);if(i)p.put('dot',q[0],q[1]-.12,q[2],.13,.15,.13,cols[i%cols.length],lit)}
}
// A pylon of Star Bridge, its front to the player: y=0 is the deck, `foot` the
// bottom of the sea. Its legs taper in three steps, with a star between them.
function pylon(p,foot){
 const red=0xc23a34,dark=0x9a2c30,pale=0xf2b89a,beam=(y,h,w,z=3)=>{p.box(0,y+h/2,0,w,h,z,red);p.box(0,y+.2,0,w,.4,z+.5,dark);p.box(0,y+h-.2,0,w,.4,z+.6,pale)};
 for(const s of [-1,1]){
  const tiers=[[foot,-3,13.2,12,6.4,5.4],[-3,17,11.6,11.4,4.6,4.4],[17,37,11.2,10.6,3.8,3.6],[37,50,10.5,10.2,3.2,2.9]];
  for(const [y0,y1,x0,x1,w0,w1] of tiers){
   const f=(x,w,c)=>[[-1,-.55],[-.55,-1],[.55,-1],[1,-.55],[1,.55],[.55,1],[-.55,1],[-1,.55]].map(([a,b])=>[s*x+a*w*c,b*w*c]),a=f(x0,w0,.5),b=f(x1,w1,.5);
   for(let i=0;i<8;i++){const j=(i+1)%8;p.face([a[i][0],y0,a[i][1]],[a[j][0],y0,a[j][1]],[b[j][0],y1,b[j][1]],[b[i][0],y1,b[i][1]],i%2?red:i===4||i===0?dark:0xb8342f,surface.plaster)}
   p.box(s*x1,y1,0,w1+.7,.7,w1+.7,pale,surface.plaster);if(y0>-9)p.box(s*(x0+x1)/2,(y0+y1)/2,-(w0+w1)/4-.04,.42,y1-y0-2.6,.12,0xff9a5a,lit,0,0)
  }
  p.box(s*13,foot+6,0,12,12,14,0x9a8c84,surface.plaster);p.put('cone',s*10.2,52,0,1.9,3.6,1.9,pale);p.put('stem',s*10.2,55.5,0,.12,5,.12,0x3a2c38);p.put('ball',s*10.2,58,0,.6,.7,.6,0xff3040,lit);
  // Haunches under the portal, and the cable's saddle.
  for(const [y,h] of [[14.6,3.4],[34.4,2.6]])p.face([s*9.6,y,-1.4],[s*(9.6-h*1.1),y,-1.4],[s*9.6,y-h,-1.4],[s*9.6,y-h,-1.4],red,surface.plaster),p.face([s*9.6,y,1.4],[s*(9.6-h*1.1),y,1.4],[s*9.6,y-h,1.4],[s*9.6,y-h,1.4],red,surface.plaster)
 }
 beam(14.6,3.2,20);beam(34.4,2.6,19);beam(47,2.6,19,2.6);beam(-7,3,22);
 const bar=(a,b,w)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);p.box((a[0]+b[0])/2,(a[1]+b[1])/2,0,w,l,1.1,dark,surface.plain,0,0,Math.atan2(a[0]-b[0],b[1]-a[1]))};
 for(const s of [-1,1]){bar([s*9.2,18],[-s*8.8,34],.8);bar([s*11.6,-7],[-s*12.6,-30],1)}
 // The star, in a ring between the two upper beams.
 for(const z of [-.7,.7])for(let i=0;i<10;i++){const a=PI/2+i*PI/5,b=a+PI/5,f=(t,r)=>[r*cos(t),42.1+r*sin(t),z];p.face([0,42.1,z*1.7],f(a,i%2?1.55:3.7),f(b,i%2?3.7:1.55),f(b,i%2?3.7:1.55),i%2?0xffe2a0:0xffc860,lit)}
 for(let i=0;i<28;i++){const a=i*PI/14;p.box(4.3*cos(a),42.1+4.3*sin(a),0,1.02,.4,.9,pale,surface.plain,0,0,a+PI/2)}
 for(const s of [-1,1])p.box(s*7,42.1,0,5.4,.5,.6,dark)
}
return {pylon,tallShip,wheel,wheelHub,wheelLegs,coaster,train,trainCode,dropTower,dropRing,dropCode,carousel,booth,bulbs,names,uprights,picture,front,nameAt,uprightAt,board,upright,gabled,warehouse,clockTower,stall,lightTree,moored,liner,crane,boxes,iron,cream}
})();
