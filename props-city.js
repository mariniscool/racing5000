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
 const shelf=(k,x,y,w,n,cols,tall)=>{fill('#3a2018',x,y,w,6);for(let i=0;i<n;i++){const u=w/n,h=tall*(.6+.4*rnd(k,i));fill(cols[floor(rnd(k,i+40)*cols.length)],x+i*u+u*.14,y-h,u*.72,h)}};
 for(let i=0;i<12;i++){
  const x=(i%4)*W,y=(i>>2)*H,cold=i>5,g=c.createLinearGradient(0,0,0,H);
  const [top,low]=[['#ffc874','#c8662e'],['#ffd896','#b8683a'],['#ffcf80','#d07a3a'],['#ffd8a0','#9a5230'],['#ff9f5a','#7a2f22'],['#ffe0a8','#7f8a4a'],['#ffb060','#a83020'],['#5a3cc8','#1a1050'],['#ff8ac0','#5a2068'],['#eafcff','#8fd8ee'],['#ff5a9a','#3a1050'],['#fff0b0','#e06a90']][i];
  c.save();c.beginPath();c.rect(x,y,W,H);c.clip();c.translate(x,y);g.addColorStop(0,top);g.addColorStop(1,low);c.fillStyle=g;c.fillRect(0,0,W,H);
  // Lamps above, and what each shop has on its shelves.
  const bottles=['#3f8a5a','#c8902c','#8a2f3a','#e8d8a0','#3a6a9a'],books=['#a83a30','#2f5f8a','#d8a03c','#4a7a4a','#e8dcc0'],goods=['#ff5a6a','#ffd040','#4ac0e8','#5ad080','#ff9a40','#fff'];
  if(i===0||i===4||i===10){shelf(i,40,110,430,26,bottles,46);shelf(i+20,40,178,430,24,bottles,48);fill('#4a2418',0,246,W,95);fill('#8a4a28',0,238,W,12)}
  else if(i===1||i===2){shelf(i+9,30,200,110,7,['#f4ead4','#c8643c','#3f6a5a'],30);shelf(i+12,372,200,110,7,['#f4ead4','#c8643c','#3f6a5a'],30);fill('#6a3a24',0,232,W,14);fill('#8a5236',0,246,W,95);for(let k=0;k<16;k++)fill('#74432c',k*32,246,3,95);fill('#fff0c8',150,60,210,74);fill('#5a3020',160,70,190,54);for(let k=0;k<5;k++)fill('#fff0c8',172,78+k*9,100+50*rnd(i,k),3)}
  else if(i===3)for(let k=0;k<4;k++)shelf(i+k,24,86+k*66,464,38,books,54);
  else if(i===5){for(let k=0;k<90;k++)ring(20+472*rnd(i,k),120+190*rnd(i,k+100),9+13*rnd(i,k+200),['#e8486a','#ffd84a','#fff4f0','#e87ab0','#5a9a4a','#7ab05a','#ff8a4a'][k%7]);fill('#6a4a30',0,310,W,31)}
  else if(i===6){for(let k=0;k<6;k++){ring(45+k*84,70,24,'#ff4a2a');glow(45+k*84,70,60,'#ffb060',.7);fill('#3a1210',38+k*84,42,14,6);fill('#3a1210',38+k*84,92,14,6)}fill('#5a1f18',0,226,W,12);fill('#7a2a1c',0,238,W,103)}
  else if(i===7){for(let k=0;k<6;k++){const u=14+k*83;fill('#120a2c',u,96,70,245);fill(hues[k],u+7,110,56,66);fill('#fff',u+18,126+20*rnd(i,k),24,6);fill('#0a0618',u+22,150,18,12);fill(hues[(k+2)%6],u,96,70,8);glow(u+35,144,74,hues[k],.55)}}
  else if(i===8){for(let k=0;k<10;k++){const u=52+(k%5)*102,v=78+(k>4)*104;fill(goods[(k*3+1)%6],u-40,v-40,80,80);ring(u,v,30,'#160a1c');ring(u,v,10,goods[(k+2)%6])}fill('#38123c',0,250,W,91);for(let k=0;k<26;k++)fill(goods[(k*5+2)%6],8+k*19.5,232,13,24)}
  else if(i===9)for(let k=0;k<4;k++){fill('#fff',14,40+k*74,484,4);shelf(i+k,18,100+k*74,476,30,goods,46)}
  else for(let k=0;k<15;k++){const u=14+(k%5)*99,v=22+floor(k/5)*106;fill(['#e83a4a','#fff','#3ab0e0'][floor(k/5)],u,v,88,96);fill('#30203a',u+8,v+8,72,54);for(let j=0;j<8;j++)ring(u+18+(j%4)*18,v+48-(j>3)*14,8,goods[(j+k)%6]);ring(u+44,v+78,9,'#d8d0e0')}
  for(let k=0;k<3;k++)if(!cold||i===10||i===6)glow(90+k*166,16,110,'#fff2c0',.7);
  c.restore()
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
// A square bar from a to b, w thick.
function rod(p,a,b,w,col,made=surface.plain){const d=[0,1,2].map(i=>b[i]-a[i]),l=Math.hypot(...d);p.put('box',...[0,1,2].map(i=>(a[i]+b[i])/2),w,w,l,col,made,Math.atan2(d[0],d[2]),-Math.asin(d[1]/l))}
let print;
const prints=()=>{if(!print){print=signMaterial(texture(2048,2048,drawPrint),1.5);print.name='prints'}return print};
// A picture of that sheet, [left, top, width, height] in parts of it, on the plane z.
function picture(p,[u,v,w,h],x0,x1,y0,y1,z,tone=0xffffff){
 if(world.mirrored){u+=w;w=-w}
 const m=prints(),c=new T.Color(tone),q=[[x0,y0,u+w,v+h],[x1,y0,u,v+h],[x1,y1,u,v],[x0,y1,u+w,v]];
 for(const i of [0,1,2,2,3,0]){const [x,y,s,t]=q[i];emit(m,p.q(x,y,z),c,s,1-t)}
}
// The window of one of the twelve shops of that sheet, with the shop behind it (`facade`).
let shops=0;
function shopWindow(p,i,x0,x1,y0,y1,z,frame=0x2a2028){
 facade.uniforms.goods.value??=prints().map;p.opening(glazed(10+i,frame),shops++,[x0,z],[x1,z],y0,y1)
}
const nameAt=i=>[(i%4)/4,.5+floor(i/4)/16,.25,1/16],uprightAt=i=>[i/16,.75,1/16,.25];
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
 if(shop){shopWindow(p,floor(6*dice(k,4)),-w/2+.5,w/2-.5,.45,3.6,-.06);p.box(0,3.95,-.12,w,.7,.35,cream);board(p,floor(8*dice(k,5)),0,3.35,-.5,min(5.2,w-2));if(k%3)p.awning(0,3.55,-.3,w-1,pick([0xb83a34,0x2f6a70,0xd89a3c],k,6),1.7)}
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
 for(let i=0;i<7;i++){const a=i*2.4+k,o=i<5?1.5:.4;wild.lump(p,o*cos(a),i<5?4.5+.4*dice(k,i):5.9,o*sin(a),1.35,1.05,k*3+i,[0x8a5a34,0xa8683a,0x6a5a34][i%3],surface.maple,.34,1.35,0)}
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
 const col=[0xd8543a,0x2f7f9a][k%2],bar=(a,b,w)=>rod(p,a,b,w,col);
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
 const bar=(...a)=>rod(p,...a);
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
 const n=120,at=i=>loop(2*PI*i/n),bar=(...a)=>rod(p,...a);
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
// Giant screens: uv.x is the show (whole part) and how far across (the rest), uv.y
// how high for its width in quarters (whole part) and how far up; colour is the hue.
let screens;
const screenMaterial=()=>screens??=new T.ShaderMaterial({name:'screens',vertexColors:true,side:T.DoubleSide,fog:false,
 vertexShader:`varying vec3 tint,ray;varying vec2 face;
void main(){vec4 p=modelMatrix*vec4(position,1.);tint=color;face=uv;ray=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`#define LASTING
#include <air>
varying vec3 tint,ray;varying vec2 face;
float noise1(float x){return fract(sin(x*127.1)*43758.5);}
vec3 hue(float h){return .5+.5*cos(6.283*(h+vec3(0.,.33,.67)));}
void main(){
 float show=floor(face.x),tall=floor(face.y)*.25,t=airState.z;vec2 q=vec2(fract(face.x),fract(face.y));vec3 c;
 vec2 m=vec2(q.x-.5,(q.y-.5)*tall);
 if(show<.5){
  // The sun of the pass over a grid that runs toward you.
  float h=q.y-.42;c=mix(vec3(1.,.36,.42),vec3(.16,.05,.4),clamp(h*2.2,0.,1.));
  vec2 o=vec2(m.x,(q.y-.6)*tall);float r=length(o),cut=smoothstep(.02,-.02,sin(o.y*70.-t*.8)*.5+.32+o.y*4.);
  c=mix(c,mix(vec3(1.,.3,.5),vec3(1.,.86,.4),smoothstep(-.2,.22,o.y)),smoothstep(.27,.262,r)*(1.-cut));
  if(h<0.){float z=.12/(.02-h);vec2 g=vec2(m.x*z*9.,z*4.+t*1.1),f=abs(fract(g)-.5),w=fwidth(g)*1.2+.03;c=vec3(.1,.02,.24)+mix(vec3(.2,.9,1.),tint,q.y*2.)*(smoothstep(.5-w.x,.5,f.x)+smoothstep(.5-w.y,.5,f.y))*smoothstep(0.,.06,-h);}
 }else if(show<1.5){
  // Bars that dance.
  float n=14.,i=floor(q.x*n),f=fract(q.x*n),b=.18+.62*(.5+.5*sin(t*(1.1+noise1(i)*1.7)+i*1.7))*(.55+.45*noise1(i+9.)),s=fract(q.y*22.);
  c=mix(tint,hue(q.y*.6+.55),q.y)*step(q.y,b)*step(.14,f)*step(.22,s)+vec3(.05,.02,.12)+tint*.12*q.y;
 }else if(show<2.5){
  // Ribbons of silk.
  c=vec3(.03,.02,.1);for(int i=0;i<5;i++){float k=float(i),y=.5+.3*sin(q.x*(2.2+k*.5)+t*(.35+k*.09)+k*1.3)*cos(q.x*1.7-t*.21+k);c+=hue(.55+k*.09+q.x*.18)*.016/(abs(q.y-y)+.02);}
 }else if(show<3.5){
  // Rings that open like drops on water.
  c=mix(vec3(.02,.1,.24),tint*.35,q.y);for(int i=0;i<5;i++){float k=float(i),a=fract(t*.14+k*.2),n=floor(t*.14+k*.2)+k*7.;vec2 o=m-vec2(noise1(n)-.5,(noise1(n+3.)-.5)*tall)*.8;c+=mix(tint,vec3(.8,.95,1.),.4)*smoothstep(.02,0.,abs(length(o)-a*.55))*(1.-a);}
 }else if(show<4.5){
  // Chevrons that point the way.
  float s=fract(q.y*tall*4.-abs(q.x-.5)*2.-t*.55);c=mix(vec3(.08,.02,.16),tint,smoothstep(0.,.06,s)*smoothstep(.56,.5,s));
 }else if(show<5.5){
  // Blossom falling through the night.
  c=mix(vec3(.28,.06,.3),vec3(.06,.04,.24),q.y);for(int i=0;i<14;i++){float k=float(i),y=1.-fract(t*(.05+.04*noise1(k))+noise1(k+5.)),x=noise1(k+20.)+.09*sin(t*.7+k*2.);vec2 o=(q-vec2(x,y))*vec2(1.,tall);float a=t*.6+k;o=mat2(cos(a),sin(a),-sin(a),cos(a))*o;c+=vec3(1.,.55,.78)*smoothstep(1.,.6,length(o/vec2(.05,.028)));}
 }else if(show>7.5){
  // The station's Shiba Inu. Ears, cream cheeks and a blinking face
  // move together against the turning sunburst.
  float a=atan(m.y,m.x)+.22*t;
  c=mix(vec3(.69,.025,.048),vec3(1.,.165,.048),smoothstep(-.1,.1,sin(a*16.)));
  c=mix(c,vec3(1.,.59,.13),1.-smoothstep(.38,.39,length(m)));
  a=.15*sin(t*1.6);vec2 p=mat2(cos(a),sin(a),-sin(a),cos(a))*m;
  p.y+=.035+.023*sin(t*2.7);p.x=abs(p.x);
  vec3 fur=vec3(.99,.31,.045),dark=vec3(.034,.009,.023);
  float ear=p.y+abs(p.x-.216)*1.75;
  if(ear<.355&&p.y>.09)c=fur;
  if(ear<.285&&p.y>.1)c=vec3(.48,.063,.045);
  if(length(p*vec2(.84,1.))<.26){
   c=fur;
   if(p.y<-.12+.08*cos(p.x*19.)||length(p-vec2(.255,-.142))<.139)c=vec3(1.,.87,.62);
   if(length((p-vec2(.114,.112))*vec2(.61,1.))<.024)c=vec3(1.,.86,.52);
   float blink=smoothstep(.02,.08,abs(fract(.38*t)-.5));
   if(length((p-vec2(.122,.032))*vec2(1.,mix(4.,.85,blink)))<.03)c=dark;
   if(blink>.5&&length(p-vec2(.114,.043))<.009)c=vec3(1.);
   if(length((p-vec2(0.,-.068))*vec2(.65,1.))<.032)c=dark;
   if(p.y<-.097&&abs(length(p-vec2(.052,-.09))-.053)<.008)c=dark;
  }
 }else{
  // Akiba's two pixel mascots: a blinking lucky cat and a rocket with
  // a trailing exhaust. Sample on a fixed grid with a moving star field.
  vec2 grid=floor(m*23./min(tall,1.)+.5);
  float stars=noise1(dot(grid+vec2(0.,floor(t*8.)),vec2(1.,67.)));
  c=vec3(.035,.008,.12)+.32*tint*step(.5,fract((grid.x+grid.y)*.0625+t*.38));
  if(stars>.97)c+=vec3(.8);
  float x=abs(grid.x),y=grid.y-floor(1.3*sin(3.*t)),a=abs(y);
  vec3 trim=hue(.12*t+q.x*.45);
  if(show<6.5){
   if((x<8.&&a<6.&&x+a<12.)||(x<=6.&&y>=5.&&y<x+4.))c=vec3(1.,.52,.25);
   if(x<6.&&y>=5.&&y<=x+2.)c=vec3(.91,.03,.18);
   if(a<3.&&x<6.)c=vec3(.045,.012,.16);
   if(x>=2.&&x<=3.&&a<(fract(t*.48)<.1?1.:2.))c=vec3(.2,1.8,1.5);
   if(x>=7.&&x<=8.&&a<=2.)c=trim*1.6;
   if(x<2.&&y==-4.)c=vec3(.18,.01,.16);
  }else{
   if(x<=2.&&y<-3.&&y>-10.+mod(floor(t*9.),3.)+x)c=vec3(1.9,.45,.05);
   if(x<7.&&y<=2.-x&&y>=-6.)c=trim*1.7;
   if(x<=3.&&y>-5.&&y<=8.-x*1.5)c=y>4.?vec3(1.,.03,.22):vec3(1.,.92,.76);
   if(x*x+(y-1.)*(y-1.)<5.)c=vec3(.04,.3,1.);
  }
 }
 // Its lamps show from nearby only.
 vec2 lamps=vec2(1.,tall)*96.*q,w=fwidth(lamps);float near=smoothstep(.55,.2,max(w.x,w.y));vec2 d=fract(lamps)-.5;c*=mix(1.,.72+.6*smoothstep(.5,.25,length(d)),near);
 c*=mix(.5,1.35,airDark.z);
 gl_FragColor=vec4(haze(c,ray),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
// A screen from x0 to x1 and y0 to y1 on the plane z, in a frame with a lit edge. With
// `bend` it curves forward by that much in the middle.
function screen(p,show,x0,x1,y0,y1,z,tint=0xff4fa0,bend=0){
 const m=screenMaterial(),c=new T.Color(tint),tall=min(15,max(1,Math.round((y1-y0)/(x1-x0)*4))),n=bend?12:1,out=u=>z-bend*sin(PI*u)-.14,w=x1-x0;
 for(let i=0;i<n;i++){
  const [a,b]=[i/n,(i+1)/n],q=[[a,0],[b,0],[b,1],[a,1]];
  for(const k of [0,1,2,2,3,0]){const [u,v]=q[k];emit(m,p.q(x0+w*u,mix(y0,y1,v),out(u)),c,show+.999-.998*u,tall+.001+.998*v)}
  for(const [y,h] of [[y0,-1],[y1,1]])p.face([x0+w*a,y,out(a)-.1],[x0+w*b,y,out(b)-.1],[x0+w*b,y+.35*h,out(b)-.1],[x0+w*a,y+.35*h,out(a)-.1],tint,lit)
 }
 for(const x of [x0-.2,x1+.2])p.box(x,(y0+y1)/2,z-.2,.4,y1-y0+.7,.5,iron);if(!bend)p.box((x0+x1)/2,(y0+y1)/2,z+.2,w+.3,y1-y0+.6,.5,iron)
}
// The houses of Light City: a shop or two at the street and one of six fronts over
// it. w wide, k tells which.
const nights=[0x34305c,0x42285a,0x28385c,0x4a2c4c,0x2c3048],glows=[0x46e0ff,0xff4fa0,0xffb84a,0x8f7bff,0x5dffb0];
function neonHouse(p,k,w){
 const kind=(k*3+floor(k/7))%7,wall=pick(nights,k,1),glow=pick(glows,k,2),glow2=pick(glows,k,3),g=5,floors=4+floor(5*dice(k,4)),d=16,line=oblong(-w/2,0,w/2,d);
 let H=g+3.6*floors;
 p.walls(line,-3,g,0x1c1630,99,99);
 const n=w>15?2:1;for(let i=0;i<n;i++){const u=w/n,x=(i-(n-1)/2)*u;shopWindow(p,6+floor(6*dice(k,5+i)),x-u/2+.35,x+u/2-.35,.3,3.9,-.08);board(p,8+floor(8*dice(k,8+i)),x,4,-.7,min(6.4,u-1));p.box(x,3.95,-.8,u-.3,.16,1.5,iron);p.box(x,3.85,-1.52,u-.3,.12,.12,i?glow2:glow,lit)}
 for(let i=0;i<=n;i++)p.box(-w/2+.15+i*(w-.3)/n,2.4,-.2,.5,4.8,.5,0x2a2044);
 if(kind===0){
  // Brick floors with a band of light under each, and a screen on the roof.
  p.walls(line,g,H,glazed(7,wall),w/Math.round(w/2.2),3.6);for(let f=1;f<=floors;f++)p.box(0,g+3.6*f-.1,-.14,w,.22,.3,f%2?0x4a3c6a:glow,f%2?surface.plain:lit);
  screen(p,floor(6*dice(k,12)),-w*.42,w*.42,H+1.4,H+1.4+w*.5,1.5,glow2);for(const x of [-w*.35,0,w*.35])p.box(x,H+w*.28,2.6,.3,w*.56,.3,iron)
 }else if(kind===1){
  // One large screen over the shop, and flats behind it.
  H=g+12+4*floor(3*dice(k,13));p.walls(line,g,H+3,glazed(6,wall),2.4,3.6);screen(p,floor(6*dice(k,12)),-w/2+.9,w/2-.9,g+1.1,H,-.4,glow);p.box(0,H+2.7,-.2,w+.2,.3,.3,glow2,lit)
 }else if(kind===2){
  // A round tower on the corner with rings of light that change colour upward.
  H=30+4*floor(4*dice(k,13));const r=w*.42,o=azure.oval(0,r+.3,r,r,24);p.box(0,g+.3,d/2,w,.6,d,0x2a2044);p.walls(o,g+.6,H,glazed(4,wall),2.2,3.6);
  for(let y=g+4,i=0;y<H;y+=3.6,i++)p.ledge(o,y,.22,.28,[glow,glow2][floor(i/3)%2],lit);p.lid(o,H,iron);for(let i=0;i<3;i++)p.put('drum',0,H+.8+1.3*i,r+.3,r*(.8-.22*i),1,r*(.8-.22*i),i%2?glow2:glow,lit);p.put('stem',0,H+8,r+.3,.2,9,.2,iron);p.put('ball',0,H+12.6,r+.3,.5,.5,.5,0xff3050,lit)
 }else if(kind===3){
  // Fins of light from the street to above the roof, stepped toward the middle.
  H=26+3.6*floor(5*dice(k,13));p.walls(line,g,H*.7,glazed(2,wall),2.2,3.6);p.walls(oblong(-w*.3,.6,w*.3,d),H*.7,H,glazed(2,wall),2.2,3.6);p.lid(line,H*.7,iron);p.lid(oblong(-w*.3,.6,w*.3,d),H,iron);
  for(let i=-4;i<=4;i++){const x=i*w/9,top=H*(.74+.3*(1-abs(i)/4)),far=abs(x)<w*.3;p.box(x,(g+top)/2,-.35,.34,top-g,.8,0x3a2c58);p.box(x,(g+top)/2,-.8,.16,top-g-.4,.12,i%2?glow2:glow,lit);if(far)p.box(x,(H*.7+top)/2,.5,.34,top-H*.7,1.4,0x3a2c58)}
 }else if(kind===4){
  // Capsules, each with a round window.
  const cols=Math.round(w/3.4),u=w/cols;H=g+3.4*floors;p.walls(oblong(-w/2+.6,1.2,w/2-.6,d),g,H,0x1c1630,99,99);p.lid(line,H,iron);
  for(let f=0;f<floors;f++)for(let i=0;i<cols;i++){const x=(i-(cols-1)/2)*u,y=g+1.7+3.4*f,o=.5*dice(k+i,f),on=dice(k+f*9,i)<.72;p.box(x,y,1.2-o,u-.35,3.05,3,pick([0x8a84a8,0x6e6890,0x9a94b4],k+i,f+3));p.put('drum',x,y,-.34-o,1.02,.12,1.02,iron,surface.plain,0,PI/2);p.put('drum',x,y,-.42-o,.84,.1,.84,on?pick([0xffcf8a,0xffb060,0x9ae8ff,0xff8ac8],k+i,f):0x241c3c,on?lit:surface.plain,0,PI/2)}
  p.box(0,H+.4,.2,w,.3,.3,glow,lit)
 }else if(kind===5){
  // A theatre: a fan of neon arches over its marquee.
  H=g+17;p.walls(line,g,H,0x221a3e,99,99);for(let i=0;i<7;i++){const r=w*.46-1.05*i,c=[0xff4f70,0xff8a4a,0xffd25a,0x5dffb0,0x46e0ff,0x8f7bff,0xff4fa0][(i+k)%7];if(r<1)break;for(let j=0;j<16;j++){const [a,b]=[j,j+1].map(v=>v*PI/16),f=a=>[r*cos(a),g+3.6+r*sin(a),-.3];rod(p,f(a),f(b),.3,c,lit)}}
  p.box(0,g+1.8,-1.7,w*.9,2.6,3.4,0x2a2044);p.box(0,g+3.2,-1.7,w*.92,.2,3.5,glow,lit);p.box(0,g+.45,-1.7,w*.92,.2,3.5,glow2,lit);for(let i=0;i<14;i++)for(const y of [g+.8,g+2.8])p.put('bud',(i-6.5)*w*.066,y,-3.45,.13,.13,.13,0xffe8b0,lit);board(p,8+k%8,0,g+.95,-3.5,6.4);p.box(0,H+.2,0,w+.3,.5,.5,glow,lit)
 }else{
  // Glass from floor to roof, with the life of a mall behind it.
  H=g+4.2*4;p.walls(line,g,H,0x1c1630,99,99);for(let f=0;f<4;f++)for(let i=0;i<2;i++)shopWindow(p,6+floor(6*dice(k+f,i+20)),-w/2+.4+i*w/2,-w/2+.1+(i+1)*w/2-.5,g+.5+4.2*f,g+3.9+4.2*f,-.1);
  for(let i=0;i<=6;i++)p.box(-w/2+i*w/6,(g+H)/2,-.24,.16,H-g,.24,0x5a5080);for(let f=0;f<=4;f++)p.box(0,g+4.2*f+.1,-.3,w,.34,.5,f%4?0x5a5080:glow,f%4?surface.plain:lit);
  p.box(0,H+2.4,1,w*.7,.3,.3,iron);board(p,8+k%8,0,H+.7,1.2,w*.72)
 }
 if(dice(k,30)<.75&&kind!==1&&kind!==5)upright(p,floor(16*dice(k,31)),(dice(k,32)<.5?-1:1)*(w/2-1.2),g+1.6,-.4,7.2+2*floor(2*dice(k,33)))
}
// Dark walls behind the zebra of Light City, their lights above a walker's head.
function vault(p,k,w=26){
 const line=oblong(-w/2,0,w/2,14),glow=glows[k&1];p.walls(line,-3,6,0x1a1430,99,99);p.walls(line,6,20,glazed(8,0x2c2450),2.6,3.6);p.box(0,6.2,-.3,w,.24,.4,glow,lit);p.lid(line,20,iron);p.box(0,19.8,-.2,w,.3,.3,glow,lit);
 for(let i=0;i<4;i++){const x=(i-1.5)*w/4;p.box(x,3,-.2,w/4-1.4,5.4,.3,0x241c40);p.box(x+w/8,3,-.35,.5,6,.6,0x2f2650)}screen(p,2+k%2*3,-w*.34,w*.34,8,17.4,-.4,glow)
}
// Someone under an umbrella; some umbrellas have a lit rim.
function rainy(p,k){
 azure.passer(p,k,'coat');const c=pick([0xff5a8a,0x46c8e8,0xf4f0ff,0xffc24a,0x8a6ae8],k,8),n=8,r=.95;p.put('stem',-.2,1.6,-.22,.025,1.3,.025,0xd8d8e8);
 for(let i=0;i<n;i++){const [a,b]=[i,i+1].map(j=>j*2*PI/n),f=(t,q,y)=>[.12+q*cos(t),y,-.1+q*sin(t)];p.face(f(a,r,2.12),f(b,r,2.12),f(b,.5,2.4),f(a,.5,2.4),c);wild.tri(p,f(a,.5,2.4),f(b,.5,2.4),[.12,2.5,-.1],c,surface.plain);if(k%3===0)p.face(f(a,r,2.06),f(b,r,2.06),f(b,r,2.13),f(a,r,2.13),0xe8fbff,lit)}
}
// A cherry tree in bloom in a ring of stone, with small lights in its crown: a crooked trunk that
// parts low down, long boughs and flat clouds of blossom that hang at their ends.
function blossom(p,k){
 const bark=0x4a3634,pinks=[0xffc4dc,0xffb0cf,0xffd9e8,0xf79cc2],lean=.5*(dice(k,1)-.5),fork=[lean,1.75,.4*(dice(k,2)-.5)],{limb,lump}=wild;
 p.put('drum',0,.3,0,1.2,.62,1.2,0x8f8a92,surface.ashlar);p.put('tube',0,.5,0,1.23,.07,1.23,k%2?0x8fe8ff:0xffb2d0,lit);p.put('drum',0,.6,0,1.06,.1,1.06,0x5c4a3c,surface.litter);
 limb(p,[[0,.3,0,.34],[-lean*.6,1.05,0,.23],[...fork,.21]],bark,7);
 for(let i=0;i<5;i++){
  const a=i*1.2566+k+.4*dice(k,i+3),r=1.75+.5*dice(k,i+9),y=3.25+.75*dice(k,i+15),c=cos(a),z=sin(a),x=fork[0]+r*c,w=.95+.3*dice(k,i+21);
  limb(p,[[...fork,.15],[fork[0]+.8*c,2.65,fork[2]+.8*z,.11],[x*.9,y-.1,r*z*.9,.06]],bark,5);limb(p,[[fork[0]+.8*c,2.65,fork[2]+.8*z,.08],[1.05*cos(a+.7),4.1,1.05*sin(a+.7),.04]],bark,4);
  lump(p,x,y,fork[2]+r*z,w*1.15,w*.56,k*3+i,pinks[(i+k)%4],surface.petals,.3,w*1.15,0);lump(p,x+.75*c,y-.55,fork[2]+(r+.75)*z,w*.62,w*.44,k*3+i+20,pinks[(i+k+2)%4],surface.petals,.3,w*.62,0);
  lump(p,1.15*cos(a+.7),4.45+.35*dice(k,i+27),1.15*sin(a+.7),w,w*.52,k*3+i+40,pinks[(i+k+1)%4],surface.petals,.3,w,0)
 }
 lump(p,lean,5.05,0,1.15,.58,k*3+60,pinks[(k+2)%4],surface.petals,.3,1.15,0);
 for(let i=0;i<22;i++){const a=i*2.4+k,t=(i+.5)/22,r=2.7*sqrt(1-t*t*.75);p.put('dot',r*cos(a),2.9+2.3*t,r*sin(a),.045,.045,.045,0xffe2b8,lit)}
}
// A row of machines that sell drinks.
function machines(p,k){for(let i=0;i<3;i++){const x=(i-1)*1.15,c=[0xff4f70,0x46b8e8,0xf4f0ff][(i+k)%3];p.box(x,1,.4,1.05,2,.8,c);p.box(x-.1,1.3,-.02,.75,1.05,.06,[0xbff4ff,0xffe8c0][(i+k)%2],lit);for(let j=0;j<9;j++)p.box(x-.36+.26*(j%3),1+.34*floor(j/3),-.07,.12,.22,.06,pick([0xff5a4a,0x3a9ae8,0x5ac070,0xffc040],k+i,j));p.box(x,.35,-.02,.7,.22,.06,0x1c1630)}}
// The tower at the end of a view: a drum of glass round a tall curved screen, with
// rings that hang free round its crown.
function beacon(p,k){
 const c=[[0x46e0ff,0xff4fa0],[0xff4fa0,0xffb84a]][k%2],H=66,o=azure.oval(0,17,15,15,28);
 p.walls(o,-3,7,0x1c1630,99,99);p.walls(o,7,H,glazed(4,0x2c2858),2.4,3.6);p.lid(o,H,iron);for(let y=14;y<H;y+=7.2)p.ledge(o,y,.24,.3,y%14<7?c[0]:c[1],lit);
 screen(p,k%2?0:5,-13,13,12,46,5.2,c[1],4.8);p.box(0,29,8,27,36,6,0x1c1630);
 board(p,8,0,49,-.2,22);for(let i=0;i<9;i++)p.box((i-4)*3,3.4,2.2+abs(i-4)*.35,2.4,5.4,.3,0xffd8a0,lit);p.box(0,7.4,-.4,30,.5,6,0x2a2044);p.box(0,7.4,-3.5,30,.24,.24,c[0],lit);
 for(let i=0;i<4;i++){const y=H+3+3.2*i,r=14-2.6*i;for(let j=0;j<28;j++){const [a,b]=[j,j+1].map(v=>v*PI/14);rod(p,[r*cos(a),y,17+r*sin(a)],[r*cos(b),y,17+r*sin(b)],.42,c[i%2],lit)}}
 p.put('post',0,H+12,17,1.3,24,1.3,0x3a3058);p.put('stem',0,H+32,17,.3,18,.3,0x3a3058);p.put('ball',0,H+41,17,1,1.2,1,0xff3050,lit)
}
// The needle over the street, 96 m high, with two round decks.
function needle(p){
 const legs=3;for(let i=0;i<legs;i++){const a=i*2*PI/legs+PI/2,f=(r,y)=>[r*cos(a),y,8+r*sin(a)];let last=f(8,-3);for(const [r,y] of [[5,14],[3,30],[1.9,48],[1.4,72]]){const q=f(r,y);rod(p,last,q,1.5,0x5a5088);rod(p,[last[0]*1.05,last[1],last[2]-.9],[q[0]*1.05,q[1],q[2]-.9],.24,0x46e0ff,lit);last=q}}
 p.put('post',0,34,8,1.2,76,1.2,0x3a3460);for(let y=10;y<70;y+=7)p.put('tube',0,y,8,2.6-y*.018,.3,2.6-y*.018,y%14<7?0xff4fa0:0x46e0ff,lit);
 for(const [y,r] of [[50,7.6],[68,5]]){p.put('cone',0,y-1.6,8,r,-3,r,0x3a3460);p.put('drum',0,y+1,8,r,2.4,r,0xffcf8a,lit);for(let i=0;i<16;i++)p.put('stem',r*1.01*cos(i*PI/8),y+1,8+r*1.01*sin(i*PI/8),.12,2.4,.12,0x2a2448);p.put('drum',0,y+2.5,8,r+.7,.6,r+.7,0x4a4478);p.put('tube',0,y+2.5,8,r+.8,.26,r+.8,0xff4fa0,lit);p.put('cone',0,y+4,8,r*.8,2.6,r*.8,0x3a3460)}
 p.put('stem',0,84,8,.4,24,.4,0xffe0f0,lit);p.put('ball',0,96,8,.8,1,.8,0xff3050,lit)
}
// The gate: hoops of light over the road, r wide, with dashes that run round them.
const hoop=(r,c)=>p=>{for(let i=0;i<64;i++){const [a,b]=[i,i+1].map(j=>j*PI/32),f=(t,q,z)=>[q*cos(t),q*sin(t),z];for(const z of [-.5,.5]){p.face(f(a,r-.12,z),f(b,r-.12,z),f(b,r+.42,z),f(a,r+.42,z),c,lit)}p.face(f(a,r-.12,-.5),f(b,r-.12,-.5),f(b,r-.12,.5),f(a,r-.12,.5),c,lit);p.face(f(a,r+1.5,-.9),f(b,r+1.5,-.9),f(b,r+1.5,.9),f(a,r+1.5,.9),0x2a2448);for(const z of [-.9,.9])p.face(f(a,r+.5,z),f(b,r+.5,z),f(b,r+1.5,z),f(a,r+1.5,z),0x3a3460)}};
const dashes=(r,c)=>p=>{for(let i=0;i<18;i++)for(let j=0;j<3;j++){const a=(i+j*.22)*PI/9;p.box((r+1)*cos(a),(r+1)*sin(a),-1.02,1.1,.44,.1,j?c:0xffffff,lit,0,0,a+PI/2)}};
// Light in the shape of a whale, 30 m long, its head toward -z: it swims in the shader.
let ghost;
function whale(places){
 const pos=[],n=26,m=14,ring=i=>{const t=i/n,z=-13+27*t,r=t<.42?3.6*sin(PI*.5*min(1,t/.3+.12))**.7:3.6*max(0,1-(t-.42)/.58)**1.25+.16;return j=>{const a=2*PI*j/m;return [r*1.06*cos(a),r*(sin(a)>0?.92:1.05)*sin(a)+.3*t*t*4,z]}},tri=(...q)=>q.forEach(v=>pos.push(...v));
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const [a,b]=[ring(i),ring(i+1)];tri(a(j),a(j+1),b(j+1),b(j+1),b(j),a(j))}
 for(const s of [-1,1]){tri([s*3.2,-1.4,-6],[s*3,-1.6,-3.4],[s*9,-4.6,1.4]);tri([s*3.2,-1.4,-6],[s*9,-4.6,1.4],[s*8,-3.8,-1.8]);tri([0,1.3,13],[s*5.4,1.9,17.6],[s*1.4,1.7,15.6]);tri([0,1.3,13],[s*4.4,1.8,14.6],[s*5.4,1.9,17.6])}tri([0,3.2,4],[0,3,7],[0,4.8,8]);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 ghost??=new T.ShaderMaterial({name:'whale',...added,side:T.DoubleSide,fog:false,
  vertexShader:`uniform vec4 airState;varying vec3 ray,own;varying float life;
void main(){float t=airState.z,way=fract(t/40.+.4);life=smoothstep(0.,.12,way)*smoothstep(1.,.86,way);own=position;vec3 q=position;
 float bend=smoothstep(-6.,17.,q.z);q.y+=2.4*bend*sin(t*1.1-q.z*.16);if(abs(q.x)>3.1&&q.z<4.)q.y+=.35*(abs(q.x)-3.)*sin(t*.8);
 q.y+=1.2*sin(t*.35);q.z-=way*150.;vec4 p=instanceMatrix*vec4(q,1.);ray=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`#define LASTING
#include <air>
varying vec3 ray,own;varying float life;
void main(){vec3 n=normalize(cross(dFdx(ray),dFdy(ray))+vec3(0.,1e-12,0.));float rim=pow(1.-abs(dot(n,normalize(ray))),1.6),line=.72+.28*sin(own.y*9.-airState.z*2.);
 float ribs=smoothstep(.82,1.,sin(own.x*7.))*step(own.y,-.4)*step(own.z,1.),spots=smoothstep(.93,1.,sin(own.z*2.3)*sin(own.y*3.1+1.));
 vec3 c=mix(vec3(.16,.75,1.),vec3(.85,.35,1.),clamp(own.z/26.+.5,0.,1.));
 gl_FragColor=vec4(c*(.1+1.05*rim+.55*ribs+.8*spots)*line*life*airDark.z*(1.-hazeAmount(ray)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
 const o=new T.InstancedMesh(g,ghost,places.length);places.forEach((v,i)=>o.setMatrixAt(i,v));o.computeBoundingSphere();o.boundingSphere.radius+=170;o.renderOrder=3;group.add(o)
}
// The hanging train of Light City: its hull along the whole line, of which the shader
// shows only where a train is. `line` has [x, y, z, sideways x, z] every so many metres.
function skytrain(line,step,tail){
 const pos=[],uv=[],shape=[[-.9,0],[.9,0],[1.35,-.6],[1.35,-2.3],[.95,-2.9],[-.95,-2.9],[-1.35,-2.3],[-1.35,-.6]];
 for(let i=0;i<line.length-1;i++)for(let j=0;j<8;j++){
  const f=(q,[x,y])=>[q[0]+q[3]*x,q[1]+y,q[2]+q[4]*x],[a,b]=[shape[j],shape[(j+1)%8]],v=[[line[i],a,i],[line[i],b,i],[line[i+1],b,i+1],[line[i+1],b,i+1],[line[i+1],a,i+1],[line[i],a,i]];
  for(const [q,s,n] of v){pos.push(...f(q,s));uv.push(-s[1]/2.9,n*step)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const hull=new T.ShaderMaterial({name:'train',uniforms:tail?{tail:{get value(){return tail()}}}:{},side:T.DoubleSide,fog:false,
  vertexShader:`varying vec3 ray;varying vec2 lane;void main(){vec4 p=modelMatrix*vec4(position,1.);lane=uv;ray=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}`,
  // A single paced train or one of 54 m in every 430; the inside shows only where it is cut, so there it is
  // painted as the tail and the nose.
  fragmentShader:`#define LASTING
#include <air>
#include <surface>
varying vec3 ray;varying vec2 lane;
uniform float tail;
void main(){
 float x=${tail?'lane.y-tail':'mod(lane.y-airState.z*31.,430.)'},h=lane.x;if(x<0.||x>54.)discard;
 float car=mod(x,18.),w=fwidth(lane.y)+.001;vec3 c;
 if(!gl_FrontFacing)c=h<.52&&h>.14?vec3(1.,.8,.5)*.9:h>.62&&h<.8?vec3(1.6,.1,.16):vec3(.16,.15,.24);
 else{
  vec3 n=flatNormal(ray);c=vec3(.42,.42,.54)*lightOn(ray,n)*1.3+vec3(.03);float u=fract(car/2.25),edge=w/2.25;
  float pane=smoothstep(.1-edge,.1+edge,u)*smoothstep(.9+edge,.9-edge,u)*step(.2,h)*step(h,.56);
  c=mix(c,vec3(1.,.8,.52)*(.35+.75*airDark.z)*(.75+.25*sin(floor(lane.y/2.25)*4.7)),pane);
  c+=vec3(.2,.85,1.)*(.4+1.4*airDark.z)*smoothstep(.05,.03,abs(h-.7));c*=1.-.8*smoothstep(.35,.15,min(car,18.-car));
 }
 gl_FragColor=vec4(haze(c,ray),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
 const m=new T.Mesh(g,hull);g.computeBoundingSphere();group.add(m)
}
// The fountains in the bay: columns of lit water that dance, each a frame 1 high whose
// scale says how wide and how high. The colour runs along them.
let water;
function fountains(places){
 const pos=[],uv=[];for(let i=0;i<3;i++){const c=cos(i*PI/3),s=sin(i*PI/3);for(const [x,y] of [[-1,0],[1,0],[1,1],[1,1],[-1,1],[-1,0]]){pos.push(x*c,y,x*s);uv.push(x,y)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 water??=new T.ShaderMaterial({name:'fountains',...added,side:T.DoubleSide,fog:false,
  vertexShader:`uniform vec4 airState;varying vec3 ray,hue;varying vec2 at;varying float own;
void main(){float t=airState.z,k=dot(instanceMatrix[3].xz,vec2(.05,.037)),a=.5+.5*sin(t*.9+k*2.),b=.5+.5*sin(t*.37-k),h=.14+.86*mix(a*a,b,.35);
 own=k*31.;at=uv;hue=.55+.45*cos(6.283*(k*.35+t*.03+vec3(.55,.3,.05)));vec3 q=position;q.y*=h;q.xz*=.5+.5*uv.y+.2*h;
 vec4 p=instanceMatrix*vec4(q,1.);ray=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`#define LASTING
#include <air>
varying vec3 ray,hue;varying vec2 at;varying float own;
float rnd(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
void main(){float x=at.x,y=at.y,t=airState.z,wide=.16+.8*y*y;
 float core=smoothstep(wide,0.,abs(x)),drop=0.;for(int i=0;i<2;i++){float n=7.+6.*float(i);vec2 q=vec2(x*n+own,y*9.-t*(3.+float(i))),c=floor(q);vec2 f=fract(q)-.5;drop+=step(.45,rnd(c))*smoothstep(.45,.05,length(f*vec2(1.,.55)));}
 float a=core*(mix(1.15,.25,smoothstep(0.,.75,y))+.75*drop)*smoothstep(1.,.72,y);
 gl_FragColor=vec4(mix(hue,vec3(1.),.35*core*(1.-y))*a*(.25+.9*airDark.z)*(1.-hazeAmount(ray)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
 const o=new T.InstancedMesh(g,water,places.length);places.forEach((v,i)=>o.setMatrixAt(i,v));o.computeBoundingSphere();o.renderOrder=3;group.add(o)
}
return {screen,picture,shopWindow,skytrain,neonHouse,vault,rainy,blossom,machines,beacon,needle,hoop,dashes,whale,fountains,rod,pylon,tallShip,wheel,wheelHub,wheelLegs,coaster,train,trainCode,dropTower,dropRing,dropCode,carousel,booth,bulbs,board,gabled,warehouse,clockTower,stall,lightTree,moored,liner,crane,boxes,iron}
})();
