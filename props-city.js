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
  const x=(i%4)*W,y=(i>>2)*H,cold=i>5,g=c.createLinearGradient(0,y,0,y+H);
  const [top,low]=[['#ffc874','#c8662e'],['#ffd896','#b8683a'],['#ffcf80','#d07a3a'],['#ffd8a0','#9a5230'],['#ff9f5a','#7a2f22'],['#ffe0a8','#7f8a4a'],['#ffb060','#a83020'],['#5a3cc8','#1a1050'],['#ff8ac0','#5a2068'],['#eafcff','#8fd8ee'],['#ff5a9a','#3a1050'],['#fff0b0','#e06a90']][i];
  c.save();c.beginPath();c.rect(x,y,W,H);c.clip();c.translate(x,y);g.addColorStop(0,top);g.addColorStop(1,low);c.fillStyle=c.createLinearGradient(0,0,0,H);{const q=c.createLinearGradient(0,0,0,H);q.addColorStop(0,top);q.addColorStop(1,low);c.fillStyle=q}c.fillRect(0,0,W,H);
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
 p.walls(line,-3,g,0x4a3434,99,99);p.walls(line,g,H,col,w/Math.round(w/2.4),3.5);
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
return {names,uprights,picture,front,nameAt,uprightAt,board,upright,gabled,warehouse,clockTower,stall,lightTree,moored,liner,crane,boxes,iron,cream}
})();
