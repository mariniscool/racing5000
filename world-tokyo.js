'use strict';
// Tokyo Midnight. The first and last districts sit down at street level. Between
// them the road climbs out of the market, over the roofs and across Tokyo Bay.
(()=>{
const end=9200,market=1800,skyway=3400,bay=5340,arcade=7200;
const sectors=[[0,'Shibuya'],[market,'Asakusa'],[skyway,'Skyway'],[bay,'Rainbow Bay'],[arcade,'Akihabara']];
const bends=[
 [410,160,.81],[610,150,-.98],[1080,180,-.64],[1310,175,1.08],[1570,155,-.49],
 [1860,164,.74],[2110,180,-1.23],[2360,164,.82],[2630,155,-.72],[2840,170,.94],[3070,170,-.56],
 [3430,206,1.15,.12],[3700,230,-1.9,.18],[4010,176,.96,.13],
 [4580,190,-1.21,.15],[4810,210,1.82,.18],[5080,206,-.59,.08],
 [5410,160,-.7,.08],[6140,192,.94,.13],[6410,220,-1.42,.16],[6760,212,1.12,.12],
 [7240,180,-.76],[7490,170,.92],[7990,150,-.8],[8190,190,1.04],[8480,174,-.85],[8720,172,.51]];
const ease=(s,a,b)=>{const t=clamp((s-a)/(b-a));return t*t*(3-2*t)};
const height=s=>4+4*ease(s,1120,1600)+38*ease(s,3120,3570)+15*ease(s,3830,4210)
 -34*ease(s,4550,5280)+7*ease(s,5480,5820)-16*ease(s,6000,6580)-14*ease(s,6840,7270);
const width=s=>16-2*ease(s,500,620)-4*ease(s,1650,1780)
 +2*ease(s,2490,2560)-2*ease(s,2600,2670)+4*ease(s,3060,3190)
 +2*ease(s,3380,3500)-2*ease(s,3970,4100)+2*ease(s,6990,7140)-2*ease(s,7770,7900);
const high=s=>s>=skyway&&s<arcade,old=s=>s>=market&&s<skyway;
const pink=0xff337e,ice=0x44efff,gold=0xffae44,red=0xff4326,violet=0x9762ff,ink=0x181731;
const overRiver=s=>s>=5240&&s<6720;
const neon=(s,d)=>overRiver(s)||high(s)&&s%128?null:[old(s)?(d<0?red:gold):high(s)?(d<0?ice:violet):sin(s*.13+d)>0?pink:ice,d*(8.1+out(s,d)),4];
const night={...skies.night,stars:.16,sky:[0x694376,0x17284e,0x050c21,0x101324],peaks:[-1,0,0,0],haze:[.002,260],
 ambient:[0xbba6ff,0x694878,.84],moon:[.22,.25,1.3],stripes:[0xff668a,0xffac60,ice]};
const blue={...night,sky:[0x326480,0x062941,0x020d20,0x111737],ambient:[0x9abaff,0x435497,.94],haze:[.00145,300],clouds:[0x617ee1,0x1b2451,.26]};
const twilight={...blue,sky:[0x476790,0x124181,0x021836,0x08132e],moon:[-.34,.28,.62],haze:[.00103,250]};
const ruby={...night,sky:[0xcd6966,0x613765,0x130e32,0x311a44],glow:[0xff7767,.32,2],ambient:[0xffc7ba,0x745178,.87]};
addWorld('tokyo',{name:'Tokyo Midnight',label:'Tokyo',length:end,bends,sectors,height,width,
 medals:[15700,13850,12900,12350],drift:[170000,290000,380000,465000],
 pads:[[145,1.65],[805,4.7],[1516,1.65],[2580,1.65],[3280,4.7],[3700,4.7],[4210,1.65],[5640,1.65],[6650,4.7],[7050,1.65],[7720,4.7],[8950,1.65]],
 ramps:[[925,1.65],[4330,4.7],[5800,1.65]],
 crossings:[{at:[320],side:-1,lead:184},{at:[7850],side:-1,lead:214}],
 traffic:{seed:37,bus:1,oncoming:[[1400],[3180],[5820],[6820],[8730]]},
 signs:[[168,[sectors[1][1].toUpperCase(),market],['SKYWAY',skyway]],[3312,['RAINBOW BAY',bay],['AKIHABARA',arcade]],[6020,['AKIHABARA',arcade],['FINISH',end]]],
 streets:[[0,skyway],[arcade,end]],rain:[[-100,1820],[7170,end+500]],thunder:[[780,1430,.55]],
 light:[[0,0,night],[1460,500,ruby],[2900,780,blue],[4690,800,twilight],[6300,900,night]],
 colors:{road:0x85829b,line:[0xffb954,0xf5ebff,0xdedff5],sea:[0x080f34,0x163376],
  rail:[0x425679,0xaabdd7,0x4c5872,ice],lamp:[0x282447,0x4a4662,0xfff0cc,0xff9f7e],bend:[0x110e31,0xffc552,0xff682a]},
 areas:[[1490,480,{lamp:[0x371824,0x643a32,0xffd173,0xff592c]}],[3030,510,{lamp:[0x24294b,0x515e7b,0xffdea6,0xff9638]}],[6820,600,{}]],
 sounds:[{play:'city',from:0,to:3480,level:.58},{play:'crowd',at:[320,12],reach:235,level:.58},
  {play:'crowd',from:1870,to:3100,level:.44},{play:'city',from:3450,to:5400,level:.29},
  {play:'horn',at:[6080,-237],lead:220,level:.4},{play:'city',from:5340,to:end,level:.45},
  {play:'crowd',at:[7850,11],reach:250,level:.6},{play:'fireworks',at:[9150,30],reach:640,level:.55}],
 surf:s=>ease(s,5130,5470)*(1-ease(s,6500,6850)),rail:s=>high(s)&&!overRiver(s),lamp:s=>!overRiver(s)||s%128===0,neon,
 forest:()=>false,land:riverbed,
 side,build,landmarks,sights:[['Tokyo Tower',0,515],['Pagoda',1940,2090],['Rainbow Bridge',5500,5700],['Bayside wheel',5580,6610],['Broadcast tower',5600,6940]]
});
const {pen,stand,oblong,dice,plant}=azure;
const rim=(s,d,n)=>d*(n+out(s,d)),across=(s,y=0)=>stand(s,0,y,-PI/2);
const palette=[pink,ice,gold,violet,0x68ffd1,0xff653e];
// One sheet for the signs. The left half holds shop blades, the right half
// marquees. A small latin caption doubles as a fallback for missing glyphs.
let lettering;
function paint(c){
 const faces=['渋谷駅','カメラ','ラーメン','ゲーム','東京湾','ソラ','書店','秋葉原','浅草','寿司','抹茶','音楽','電気街','桜通り','喫茶店','夜空'];
 const tags=['SHIBUYA','PHOTO','RAMEN','ARCADE','BAY','SORA','BOOKS','AKIBA','ASAKUSA','SUSHI','MATCHA','MUSIC','TECH','SAKURA','CAFE','NIGHT'];
 const colours=['#ff325e','#45efff','#ffae45','#9861ff','#5bffd7','#ff6640'];
 const font=' "Noto Sans CJK JP","Yu Gothic","Hiragino Sans",sans-serif';
 const text=(s,y,size,w,col)=>{c.fillStyle=col;c.font='900 '+size+'px'+font;c.fillText(s,0,y,w)};
 c.textAlign='center';c.textBaseline='middle';
 for(let i=0;i<16;i++){
  const hue=colours[i%6],litUp=i%3===0,white='#fff4db';
  c.save();c.translate(i%8*128+64,floor(i/8)*512);
  c.fillStyle=litUp?hue:'#170e33';c.fillRect(-64,0,128,512);
  c.strokeStyle=litUp?white:hue;c.lineWidth=5;c.strokeRect(-57,7,114,498);
  c.shadowColor=hue;c.shadowBlur=10;
  [...faces[i]].forEach((a,j)=>text(a,226+(j-(faces[i].length-1)/2)*104,98,104,white));
  text(tags[i],468,23,105,litUp?white:hue);c.restore()
 }
 const titles=['TOKYO   /   MIDNIGHT','SHIBUYA   渋谷','ASAKUSA   浅草','AKIBA   秋葉原','TOKYO   BAY','YAMANOTE   山手線','SORA    01','NIGHT   RUN'];
 for(let i=0;i<8;i++){
  const col=colours[i%6];c.save();c.translate(1536,64+i*128);c.fillStyle='#100c27';c.fillRect(-512,-64,1024,128);
  c.fillStyle=col;for(const d of [-1,1]){c.fillRect(-512,d*57-3,1024,6);for(let j=0;j<3;j++){c.beginPath();c.moveTo(d*(493-32*j),-36);c.lineTo(d*(464-32*j),0);c.lineTo(d*(493-32*j),36);c.lineWidth=12;c.strokeStyle=col;c.stroke()}}
  c.shadowBlur=14;c.shadowColor=col;text(titles[i],-1,86,740,'#fff6ee');c.restore()
 }
 // Two square billboards: a red sun over Fuji, and a pixel cat in headphones.
 for(let k=0;k<2;k++){
  c.save();c.translate(512+k*1024,1536);
  const grad=c.createLinearGradient(0,-512,0,512);grad.addColorStop(0,k?'#241361':'#47157b');grad.addColorStop(1,k?'#fc367c':'#ff793b');
  c.fillStyle=grad;c.fillRect(-512,-512,1024,1024);
  const disc=(r,col)=>{c.fillStyle=col;c.beginPath();c.arc(0,-78,r,0,2*PI);c.fill()};
  disc(330,k?'#f976bd':'#ffce87');
  if(!k){
   const path=(col,...pts)=>{c.fillStyle=col;c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.fill()};
   path('#261745',[-512,262],[-210,42],[-66,-130],[65,-130],[199,30],[512,222],[512,512],[-512,512]);
   path('#fff6de',[-195,24],[-66,-130],[65,-130],[186,14],[80,-32],[50,24],[-10,-61],[-90,0],[-100,-34]);
   for(let j=0;j<8;j++){c.fillStyle='#fc5286';c.fillRect(-512,173+16*j,1024,11-j)}
  }else{
   const pixels=['..x.........x..','..xx.......xx..','..xxx.....xxx..','..xxxxxxxxxxx..','.xxxxxxxxxxxxx.','.xxooxxxxxooxx.','axxoooxxxoooxxa','axxoooxxxoooxxa','axxoooxxxoooxxa','axxxxxxxxxxxxxa','..xxxoxxxoxxx..','...xxxoooxxx...','....xxxxxxx....'];
   pixels.forEach((row,j)=>[...row].forEach((a,i)=>{if(a!=='.'){c.fillStyle=a==='x'?'#191335':a==='a'?'#ffe660':'#66ffff';c.fillRect(i*46-345,j*46-379,46,46)}}))
  }
  text(k?'NEKO  /  08':'富士山   FUJI',379,123,852,'#fff4d8');c.restore()
 }
}
function poster(p,i,x,y,z,w,h){
 lettering??=signMaterial(texture(2048,2048,paint),1.85,true);
 const [u,v,a,b]=i<16?[i%8*128,floor(i/8)*512,128,512]:i<24?[1024,(i-16)*128,1024,128]:[(i-24)*1024,1024,1024,1024];
 const col=new T.Color(0xffffff);
 for(const j of [0,1,2,2,3,0]){
  const l=+(j===0||j===3),t=+(j>=2);
  emit(lettering,p.q(x+(.5-l)*w,y+(t-.5)*h,z),col,(u+2+l*(a-4))/2048,1-(v+2+(1-t)*(b-4))/2048)
 }
}
// Street fronts. Signs on projecting brackets face the approaching driver.
function shop(s,d,setback){
 const k=s/16+100+d*47,p=pen(stand(s,rim(s,d,13.4+setback),.23),k%13),h=17+floor(6*dice(k))*3.6;
 const col=palette[k%6],w=15.8,wall=[0x34304f,0x434274,0x534062,0x283653][floor(4*dice(k,2))];
 const base=oblong(-w/2,0,w/2,15),kind=k%5;
 const cut=kind===2||kind===4?h-7:h;
 glass(p,base,-4,cut,k,base,true);p.lid(base,cut,ink);
 if(cut<h){
  const upper=oblong(-5,3,7,14);
  glass(p,upper,cut,h,k+1,upper,true);p.lid(upper,h,wall);
  p.ledge(base,cut,.46,.32,wall);
  for(const x of [-6,-2,2,6])p.put('bud',x,cut+.8,1,.95,1.1,.94,0x447551,surface.leaf)
 }else if(kind===3){
  for(let i=-2;i<=2;i++)p.box(i*3,h*.5+3,0,.35,h-1,1.2,0x727ba6);
  p.box(0,h+1.5,8,9,3,8,wall)
 }
 p.box(0,2.3,-.08,w,5,.3,ink);
 for(let j=0;j<2;j++){
  const x=j*7.8-3.9;
  metro.picture(p,metro.front(6+floor(6*dice(k,6+j))),x-3.6,x+3.6,.18,3.55,-.25);
  p.box(x,3.75,-.78,7.65,.31,1.63,ink);p.box(x,3.6,-1.59,7.55,.09,.08,j?col:ice,lit);
  p.box(x+3.65,1.9,-.35,.17,3.6,.2,0xa88fa3)
 }
 const large=s>=arcade,show=large?k%2?1:4:floor(6*dice(k,4));
 const sign=large?[3,5,7,11,12,15][floor(6*dice(k,5))]:floor(16*dice(k,5));
 if(kind===0)poster(p,large?25:24,0,12,-.36,13,13);
 else if(kind===3||large&&kind===2)metro.screen(p,show,-7,7,6,min(cut-.45,16),-.8,col,kind===3?1.8:0);
 else if(kind===4){
  for(let y=6;y<cut-1;y+=3.8)p.balcony(-7.3,7.3,y,0,wall,0x868298);
  poster(p,large?19:17,0,4.7,-.59,12,1.5)
 }
 else{
  for(let f=0;f<3&&6+3.55*f<cut;f++)p.box(0,6+3.55*f,-.2,15.9,.13,.25,f?col:0xffe6bc,lit);
  poster(p,16+(large?(k%3?3:6):k%8),0,4.65,-.45,12,1.5)
 }
 if(k%4)p.box(-7.75,cut/2,-.12,.22,cut,.22,col,lit);
 const x=rim(s,d,10.94+setback),q=pen(across(s)),size=1.65+dice(k,13)*1.45;
 q.box(-x,5+2*size,0,size+.22,4*size+.22,.52,ink);poster(q,sign,-x,5+2*size,-.28,size,4*size);
 for(const y of [5.4,4.6+4*size])q.box(-x-d*1.35,y,.21,2.8,.14,.12,ink);
 if(k%3===0)metro.machines(pen(stand(s-5,rim(s-5,d,12),.23)),k);
 if(k%4===0)metro.rainy(pen(stand(s+4,rim(s+4,d,9.5),.23,d*1.25)),k)
}
// The market has tiled roofs, timber screens and paper lanterns.
function lantern(p,x,y,z,r,c){
 p.put('post',x,y,z,r,r*1.55,r,c,lit);
 for(const d of [-1,1])p.box(x,y+d*r*.8,z,r*1.38,.13,r*1.38,ink)
}
function teaHouse(s,d){
 const k=s/16+7*d,p=pen(stand(s,rim(s,d,14.5),.23)),col=k%3?0x9a3e27:0x613145;
 const h=6.8+2.7*(k%3===0),shopfront=k%4===0;
 p.box(0,h/2-1,6,15.8,h+2,12,col,surface.wood);
 p.slope(oblong(-8.2,-1.9,8.2,13),h,oblong(-7,4,7,7),h+3.2);
 p.box(0,h,-1.9,16.3,.28,.32,ink);p.box(0,h-.19,-1.87,16.2,.06,.12,gold,lit);
 for(const y of [1.65,4.95]){
  if(shopfront&&y<2){metro.picture(p,metro.front(1),-7.5,7.5,.15,3.2,-.08);continue}
  p.box(0,y,-.07,15.1,2.32,.11,y<2?[0xff9853,0xffbd7e,0xe55d41][k%3]:k%4?0xffcf88:0x9d694d,lit);
  for(let j=-10;j<=10;j++)p.box(j*.75,y,-.24,.085,2.45,.19,0x401527,surface.wood);
  p.box(0,y,-.21,15.2,.11,.14,ink)
 }
 p.box(0,3.37,-.75,16,.22,1.85,ink);
 if(k%3===0||shopfront){
  const cloth=[0xa02835,0x296171,0x352857][k%3];
  for(let i=-6;i<=6;i++)p.box(i*1.13,2.84,-1.45,1.08,1.04,.1,cloth,surface.wood);
  if(shopfront)metro.stall(pen(stand(s+4,rim(s+4,d,9.95),.23)),k)
 }else for(let i=-3;i<=3;i++)lantern(p,i*2.15,2.9,-1.53,.39,i%2?red:gold);
 if(k%2)azure.person(pen(stand(s-4,rim(s-4,d,9.5),.23,d*1.1)),k);
 const x=rim(s,d,12.6),q=pen(across(s));q.box(-x,4.98,0,1.28,5,.25,ink);poster(q,8+k%4,-x,4.98,-.14,1.2,4.8)
}
// Alternate shopping streets with open forecourts and views into the city.
// Leave the temple, station entrances and crossing approaches clear.
const squares=[[144,1],[704,-1],[1120,1],[1552,-1],[7360,1],[7664,-1],[8096,1],[8560,-1],[8864,1]];
function frontage(s,d){
 const k=s/16+7*d;
 const squareAt=squares.find(([a,b])=>d===b&&abs(s-a)<44);
 if(squareAt){if(s===squareAt[0])square(s,d);return}
 if(old(s)){
  if(d<0&&abs(s-2090)<98||d>0&&abs(s-2670)<64||k%8===0){
   const garden=pen(stand(s,rim(s,d,13),.24));
   garden.box(0,.35,1,14,.7,1,0x474057);
   for(const x of [-5,5])lantern(garden,x,1.35,1,.46,gold);
   if(k%2===0)azure.bench(pen(stand(s,rim(s,d,11.4),.24)));
   return
  }
  teaHouse(s,d);return
 }
 const crossing=min(abs(s-320),abs(s-7850));
 if(crossing<36)return;
 if(k%11===0||k%11===1||s>8&&s<72&&d===1||d<0&&abs(s-510)<60||s>9100&&d>0){
  const p=pen(stand(s,rim(s,d,15),.24));
  p.box(0,.35,1,13,.7,3,ink);p.box(0,.66,-.52,13,.09,.08,0xffcf87,lit);
  if(k%2)metro.lightTree(p,k);
  else for(const x of [-4,0,4])p.put('bud',x,1.1,1,1.8,1,1.3,0x43715d,surface.leaf);
  azure.bench(pen(stand(s,rim(s,d,11.6),.24)));
  if(k%2)metro.rainy(pen(stand(s+4,rim(s+4,d,12),.23)),k);
  return
 }
 const setback=4+floor(3*dice(floor(s/80),d))*2;
 if(k%5===1)metro.neonHouse(pen(stand(s,rim(s,d,13+setback),.23),k%13),k,15.6);
 else shop(s,d,setback)
}
// A curved video wall on a glass station hall and a stepped public plaza.
// A different screen and colour scheme on the arcade side of town.
function square(s,d){
 const electric=s>=arcade,c=electric?pink:ice;
 const p=pen(stand(s,rim(s,d,27),.23),s%17);
 const outline=azure.rounded(-31,0,31,20,5);
 glass(p,outline,-7,15,3,outline,true);p.lid(outline,15,ink);
 p.ledge(outline,5,.65,.5,ink);p.ledge(outline,5.6,.19,.55,c,lit);
 for(let i=-6;i<=6;i++){
  p.box(i*4,2.5,-.4,.21,5,.6,ink);
  p.box(i*4,2.5,-.72,.12,4,.09,0xffd998,lit)
 }
 for(let i=0;i<4;i++)p.box(0,.13*(3-i),-2-i*.95,42+i*2,.17,1,0x928093);
 metro.screen(p,electric?1:2,-22,22,6,18,-.6,c,4);
 poster(p,electric?19:16,0,4.25,-2,18,2.2);
 for(const x of [-24,24]){
  p.box(x,7,-.7,3.8,14,1.8,ink);poster(p,electric?12:0,x,7,-1.62,3.25,13)
 }
 for(const i of [-1,1]){
  const spot=t=>pen(stand(s+i*23,rim(s+i*23,d,t),.23));
  metro.lightTree(spot(15),s+i);
  metro.machines(spot(21),s+i);
  for(let j=0;j<4;j++)metro.rainy(pen(stand(s+i*(10+j*2.7),rim(s,d,12+4*dice(s+i,j)),.23,d*j*.4)),s+i+j)
 }
}
function station(s,d){
 const c=s===320?ice:pink;
 for(const j of [-1,1]){
  const p=pen(stand(s+j*29,rim(s,d,22),.23,d*j*.55),j+4);
  const line=azure.rounded(-11,0,11,24,4),h=j>0?51:31;
  glass(p,line,-5,h,j<0?4:1,line,true);p.lid(line,h,ink);
  for(let y=5;y<h;y+=8)p.ledge(line,y,.26,.23,c,lit);
  metro.screen(p,j>0?(d<0?0:3):(d<0?5:2),-9,9,6,23,-.5,c,2.4);
  poster(p,j>0?(s===320?17:19):(d<0?21:23),0,4,-.92,16,2)
 }
}
function side(s,d){
 const e=s+2,edge=(u,n)=>rim(u,d,n),band=(l,r,y,h,col,m)=>strip(s,e,edge(s,l),edge(s,r),y,col,h,m,edge(e,l),edge(e,r));
 const [c,x]=neon(s,d)||[];
 if(high(s)){
  band(9.5,9.5,.23,-2.1,0x353657);band(9.5,0,-2.1,-2.1,ink);
  if(overRiver(s)){
   band(7.36,7.36,.88,1.02,0x97afff);
   band(7.35,7.35,.89,.97,0x82e8ff,lit);
   if(s%8===0)box(s,edge(s,7.41),.6,.13,.85,.16,0x576a99)
  }else band(7.16,7.16,.33,.41,s>=bay?0x76cdff:violet,lit);
  if(s%40===0){box(s,d*4,-36,2.4,69,3.8,0x55618a);box(s,d*4,-2.8,9.8,1.9,4.2,0x647093)}
 }else{
  band(9.5,34,.23,.22,old(s)?0x826176:0x575671,surface.plaster);
  if(s%16===0&&abs(s-320)>17&&abs(s-7850)>17&&s<end+192){
   frontage(s,d);
   if(squares.some(([a,b])=>s===a&&d===b))square(s,d)
  }
  if(!nearZebra(s)&&s%8===4){
   box(s,edge(s,7.85),.79,.16,1.15,.16,ink);box(s,edge(s,7.85),1.25,.18,.16,.18,old(s)?gold:c,lit)
  }
 }
 if(c&&!nearZebra(s)&&s%32===0){
  box(s,x,4,.13,6.65,.15,c,lit);
  if(!high(s))flare(group,at(s,x,4),5,c,.55)
 }
}
// A double lintel and upswept cap. The opening clears the full road and its lamps.
function gate(s,scale){
 const p=pen(across(s)),w=half(s)+3,h=9*scale;
 for(const d of [-1,1]){
  p.put('drum',d*w,h/2,0,.53,h+1,.53,0xb62218);
  p.put('drum',d*w,.9,0,.62,1.9,.62,ink);
  for(const y of [2,h-2,h-.4])p.put('tube',d*w,y,0,.61,.14,.61,gold,lit);
  metro.rod(p,[d*(w+1),h+.6,0],[d*(w+3.1),h+1.15,0],.74,ink);
  lantern(p,d*(w-1.6),h-2.44,0,.73,red)
 }
 p.box(0,h,0,w*2+5,.75,1,0xd13623);p.box(0,h+.5,0,w*2+2.35,.8,1.45,ink);
 p.box(0,h-.3,-.55,w*2+4,.12,.1,gold,lit);p.box(0,h-1.5,0,w*2+3.4,.48,.6,0xce241a);
 p.box(0,h-.9,-.35,2.3,1.9,.48,ink);p.box(0,h-.9,-.64,1.06,1.06,.08,gold,lit,0,0,PI/4)
}
// An arcade marquee in the shape of the cat from the shop signs. The last
// street picks up its colours in a run of luminous chevrons above the car.
function marquee(s){
 const p=pen(across(s)),w=half(s)+2;
 for(const d of [-1,1]){
  const c=d<0?pink:ice;
  p.box(d*w,5,0,.54,10,.62,c,lit);
  metro.rod(p,[d*w,10,0],[d*3.1,10,0],.58,c,lit);
  metro.screen(p,4,d*(w+1)-1.5,d*(w+1)+1.5,4,11,-.55,c)
 }
 p.box(0,11,0,7.4,7.4,.7,ink);poster(p,25,0,11,-.38,7.1,7.1)
}
function build(s){
 if([7296,8140,9032].includes(s))marquee(s);
 if(s>=8832&&s<9130&&s%48===0){
  const p=pen(across(s)),w=half(s)+3,c=[ice,violet,pink][s/24%3];
  for(const d of [-1,1]){
   metro.rod(p,[d*w,8.5,0],[0,11.3,1.7],.23,c,lit);
   p.box(d*w,4.3,0,.21,8.6,.21,c,lit)
  }
 }
 if([76,362,736,1760,3330,7180,7780,9132].includes(s)){
  const p=pen(across(s)),w=half(s)+2.4;
  for(const d of [-1,1]){
   p.box(d*w,5,0,.56,10,.55,ink);p.box(d*w,5,-.32,.19,9,.07,d<0?pink:ice,lit)
  }
  p.box(0,9.5,0,w*2+.6,2.85,.72,ink);
  poster(p,s===76?16:s===362?17:s===1760?18:s===3330?20:s===7180?19:s===9132?22:23,0,9.5,-.39,w*2.02,2.56)
 }
 if([1848,2036,2420,2640,3012,3030,3048].includes(s))gate(s,s===1848?1.18:1);
 if(old(s)&&s%28===0&&s<3060&&abs(s-2090)>95&&abs(s-2670)>62){
  const p=pen(across(s)),f=x=>[x,6.9+.023*x*x,0];
  for(let i=-5;i<5;i++){
   const x=i*1.6;metro.rod(p,f(x),f(x+1.6),.045,ink);
   if(i>-5)lantern(p,x,f(x)[1]-.34,0,.35,i%2?red:gold)
  }
 }
 // The cross streets at the stations, with signals on both approaches.
 if(s===320||s===7850)for(const d of [-1,1]){
  station(s,d);
  const p=pen(stand(s,rim(s,d,9.5),.22));
  p.box(0,-.13,42,33,.31,84,0x484257);
  for(let i=0;i<9;i++){
   p.box(0,.04,10+8*i,.2,.02,4,0xffca74);
   for(const j of [-1,1])p.box(j*8,.04,10+8*i,.19,.02,3,0xf5ebff)
  }
  for(let j=0;j<12;j++)p.box(-8.25+1.5*j,.04,4,.76,.018,4,0xe9e1d6);
  for(let i=0;i<14;i++){
   const j=i<7?-1:1;
   metro.rainy(pen(stand(s+j*(6.8+i%7*2.24),rim(s,d,8.6+1.6*dice(i,d)),.23,d*.3)),i+18+d)
  }
  for(const x of [-10.7,10.7]){
   p.box(x,3,1,.2,6,.2,ink);p.box(x,5.75,-1.7,.2,.26,6,ink);p.box(x,5.32,-3.6,.6,.87,2.45,ink);
   for(let j=0;j<3;j++)p.put('post',x-.34*d,5.32,-4.32+j*.72,.26,.09,.26,j?0x363043:0x33ff9b,j?surface.plain:lit,0,0,PI/2)
  }
 }
}
// Neighbourhoods come in groups, leaving gaps down side streets. The last
// office blocks stop on the near bank. The opposite bank has its own grid.
function skyline(from){
 for(let s=from;s<from+480&&s<end+480;s+=40)for(const d of [-1,1])for(let row=0;row<4;row++){
  const k=3*s+row+17*d+60,express=high(s);
  if(s>=5250&&s<7300||!row&&(old(s)||express||dice(floor(s/160),d)<.55))continue;
  const l=d*([67,152,318,616][row]+dice(k)*[30,65,136,208][row]),o=at(s,l);
  if(s<5250&&acrossWater(o.x,o.z)>nearBank-40||s>=7300&&acrossWater(o.x,o.z)<farBank+80)continue;
  const w=17+18*dice(k,1),b=16+18*dice(k,2);
  if(!roadClear(o,s,express?90:57,1200))continue;
  const scale=(old(s)&&row<3?.37:.56+.66*dice(floor(s/260),d))*(row===3?1.26:1);
  const h=scale*(18+(row===0?66:170)*dice(k,3)**1.5);
  block(stand(s,l,-o.y),k,w,b,h)
 }
}
// Warm lattice tower at the end of the first avenue. Each face has crossed
// braces between the legs, red aircraft lights and two glazed viewing decks.
function tower(){
 const p=pen(stand(515,-46,-6,-PI/2)),r=y=>3+24*(1-y/149)**2;
 for(let j=0;j<12;j++){
  const y=j*12,z=y+12,a=r(y),b=r(z),c=j===7||j===10?0xffebce:0xff5022;
  for(const d of [-1,1])for(const e of [-1,1]){
   const u=[d*a,y,e*a],v=[d*b,z,e*b];
   metro.rod(p,u,v,j<6?1.8:1,c,lit);
   for(const dest of [[-d*b,z,e*b],[d*b,z,-e*b]])metro.rod(p,u,dest,.38,0xff782b,lit);
   metro.rod(p,u,[-d*a,y,e*a],.7,0xba2819)
  }
 }
 for(const y of [65,117]){
  const w=2*r(y)+10;p.box(0,y,0,w,7,w,ink);
  for(const t of [-3,0,3])p.box(0,y+t,0,w+.3,1.2,w+.3,t?gold:0xffede2,lit)
 }
 for(let i=0;i<8;i++)p.put('post',0,147+5*i,0,2.3-.24*i,5.1,2.3-.24*i,i%2?red:0xfff0de,lit)
}
function pagoda(){
 const p=pen(stand(2090,-29,-1.1)),trim=0xff762e;
 p.box(0,-4,0,25,11,25,0x575063);
 for(let i=0;i<5;i++){
  const w=12-i*1.22,y=i*7.5+1;
  p.box(0,y+3,0,w*1.22,6,w*1.22,0x93231c,surface.wood);
  p.box(0,y+3,0,w*1.24,2.2,w*1.24,0xffaf55,lit);
  for(let j=0;j<4;j++){
   const q=pen(p.m.clone().multiply(new T.Matrix4().makeRotationY(j*PI/2)));
   for(let n=-3;n<=3;n++)q.box(n*w*.2,y+2.9,-w*.63,.33,5,.36,0xc33618);
   for(let n=-6;n<6;n++){
    const edge=t=>[w*t/6,y+5+.038*t*t,-w],cap=t=>[.5*w*t/6,y+8.8,-w*.5];
    q.face(edge(n),edge(n+1),cap(n+1),cap(n),0x383459,surface.roof);
    metro.rod(q,edge(n),edge(n+1),.23,trim,lit)
   }
  }
 }
 p.put('post',0,44,0,.23,13,.23,gold,lit);
 for(let j=0;j<7;j++)p.put('drum',0,41+j,0,1.6-j*.17,.25,1.6-j*.17,gold,lit)
}
// A train sweeps past the expressway. The tracks curve with the road and
// disappear into a station at each end.
function railway(){
 const line=[],start=3480,stop=5260;
 const point=s=>at(s,-19,8.6),rail=(v,x,y)=>V(v[0]+x*v[3],v[1]+y,v[2]+x*v[4]);
 for(let s=start;s<=stop;s+=4){
  const q=point(s);line.push([q.x,q.y,q.z,cos(angles[s]),sin(angles[s])]);
  if(s>start){
   const a=line.at(-2),b=line.at(-1);
   for(const [x,y,z,c] of [[.5,0,.9,0x566796],[.52,.38,.54,ice],[-.5,0,.9,0x505878]])quad(c===ice?lit:solid,rail(a,x,y),rail(b,x,y),rail(b,x,z),rail(a,x,z),c)
  }
  if(s%40===0){
   const p=pen(stand(s,-23));
   p.box(0,-29,0,1.3,76,1.4,0x3e4565);p.box(0,9.3,-2,.84,1,6,0x66678a);
   p.box(0,4,-.78,.44,9,.12,ice,lit)
  }
 }
 metro.skytrain(line,4);
 for(const s of [start,stop]){
  const p=pen(stand(s,-19));
  p.box(0,7,0,30,7.3,8,ink);poster(p,21,0,7,-4.05,29,3.55);
  for(const y of [4,10])p.box(0,y,-4.15,30,.19,.3,ice,lit)
 }
}
// A rising and falling ribbon of colour on the suspension cables.
function bridge(){
 const colours=[pink,0xff653e,0xffca4e,0x4afcb2,ice,0x538aff,violet,pink];
 for(const s of [5700,5996]){
  const p=pen(across(s));
  for(const d of [-1,1]){
   p.box(d*13,-23,0,7,54,10,0x404675);
   metro.rod(p,[d*13,-2,0],[d*10,66,0],3.7,0xc0c7e8);
   metro.rod(p,[d*13,-2,-1.92],[d*10,66,-1.92],.48,ice,lit);
   p.box(d*10,68,0,2.1,3.9,1.9,0xd1e4ff);p.box(d*10,70.2,0,1,.95,1,red,lit);
   for(const h of [25,49])metro.rod(p,[d*10,h,0],[0,h+7,0],1.45,0xa5bad6)
  }
  for(const h of [33,57,65]){
   p.box(0,h,0,22.2,2.5,3.5,0xa2bef1);p.box(0,h-.6,-1.81,22,.33,.15,h===57?pink:ice,lit)
  }
 }
 for(const d of [-1,1]){
  const y=s=>7+52*(abs(s-5848)/148)**2;
  for(let s=5580;s<6116;s+=4){
   const high=t=>t<5700?7+52*((t-5580)/120)**2:t>5996?7+52*((6116-t)/120)**2:y(t);
   const p=(t,h)=>at(t,d*11.85,h),a=high(s),b=high(s+4),k=floor((s-5580)/20)%7;
   quad(lit,p(s,a),p(s+4,b),p(s+4,b+.52),p(s,a+.52),colours[k]);
   if(s%12===0){
    box(s,d*11.85,a/2,.095,a,.095,colours[k],lit);
    box(s,d*10.4,-.38,4,.85,.85,0x4a5172);
    flare(group,p(s,a),4,colours[k],.52)
   }
  }
 }
}
// River coordinates share the axis of the straight suspension span. x runs
// left along the quays, z across the channel. The road curves away at both ends.
const span=5848,nearBank=-560,farBank=740;
function acrossWater(x,z){
 const o=centers[span],a=angles[span];
 return (x-o.x)*sin(a)-(z-o.z)*cos(a)
}
function riverbed(p,yr,m,x,z){
 const u=acrossWater(x,z);
 return -4-26*ease(u,nearBank-18,nearBank+38)*(1-ease(u,farBank-38,farBank+18))
}
const quay=(x,z,y=0,turn=0)=>across(span,-height(span)).multiply(new T.Matrix4().makeTranslation(x,y,z)).multiply(new T.Matrix4().makeRotationY(turn));
// The shoreline steps up from a promenade to office blocks, then several
// clusters of tall buildings. Leave a corridor for the descending expressway.
function waterfront(){
 const p=pen(quay(0,0));
 for(const z of [nearBank,farBank]){
  const sign=z<0?-1:1;
  p.box(0,-7,z+sign*25,3200,13,70,0x353156);
  p.box(0,-.8,z-sign*10,3200,.6,1.3,0xffc98d,lit);
  for(let i=-54;i<=54;i++){
   const x=i*29;
   p.box(x,3,z,.3,7,.3,0x364267);
   p.box(x,6.6,z,1.5,.65,1,0xffdec0,lit);
   if(i%3===0)p.box(x,-6,z-sign*12,7,10,7,0x38456a)
  }
 }
 const peaks=[[-1130,220],[-675,310],[-305,200],[60,285],[495,345],[925,240],[1380,320]];
 for(let row=0;row<5;row++)for(let i=-34;i<=34;i++){
  const k=850+row*71+i,x=i*54+12*(row%3)+9*dice(k),z=farBank+[78,175,300,470,665][row]+dice(k,1)*37;
  const w=24+22*dice(k,2),b=22+24*dice(k,3),o=quay(x,z);
  const pos=V().setFromMatrixPosition(o);
  if(!roadClear(pos,6980,95,1600)){
   if(roadClear(pos,6980,48,1600))block(o,k,19,21,12+16*dice(k,4));
   continue
  }
  const peak=max(...peaks.map(([cx,h])=>h*Math.exp(-((x-cx)**2)/24500)));
  const h=row===0?12+32*dice(k,4):24+peak*[0,.25,.64,.87,.72][row]*(.21+.89*dice(k,4));
  block(o,k,w,b,h)
 }
}
// One sheet for the whole skyline. Floors, suites and individual windows
// switch off at different scales. Mipmaps keep distant windows from sparkling.
let windows,shopGlass;
function offices(c){
 for(let i=0;i<8;i++){
  const glass=['#131d31','#1c2537','#0e1930','#111832'][i%4];
  const lamp=['#ffd598','#c5f8ff','#ffb76a','#dae4ff','#fff1ce','#89dded','#ffddaa','#fffaff'][i];
  // Small punched openings, vertical fins, sliding doors, full-height glass,
  // strips of light, a steel grid, pairs of windows and broad loft panes.
  const [w,h]=[[4,4],[3,10],[6,7],[7,9],[8,3],[7,7],[5,6],[7,6]][i];
  c.fillStyle=glass;c.fillRect(i*128,0,128,1024);
  for(let y=0;y<102;y++){
   const k=i*103+y,on=dice(k,90);
   for(let x=0;x<16;x++){
    const suite=dice(k,floor(x/4)),r=dice(k,30+x);
    const litUp=on>.84||suite>.77&&on>.28||r>.89;
    c.fillStyle=litUp?(r>.95?'#ffeed1':lamp):'#46658b';
    c.globalAlpha=litUp?.35+.65*dice(k,55+x):.06+.35*r;
    const left=i*128+x*8,top=y*10;
    c.fillRect(left+(i===6?x%2?0:3:floor((8-w)/2)),top+floor((10-h)/2),w,h);
    if(i===2||i===7){c.fillStyle='#182339';c.fillRect(left+4,top,1,10)}
    if(i===5||i===4){c.fillStyle='#6b8190';c.globalAlpha=.55;c.fillRect(left,top,8,1)}
    if(i===1||i===6){c.fillStyle='#748db0';c.globalAlpha=.42;c.fillRect(i*128+x*8,y*10,1,10)}
   }
   c.globalAlpha=1
  }
 }
}
// Wrap each floor stack between two outlines. A narrow top tapers the
// tower, a turn between levels twists it. The shop version fades with its tile.
function glass(p,line,lo,hi,k,cap=line,street=false){
 if(!windows){
  const map=texture(1024,1024,offices);
  windows=signMaterial(map,1.85);windows.defines={LASTING:1};
  shopGlass=signMaterial(map,1.55,true)
 }
 const style=k%8,unit=[2.5,1.6,4.4,2.4,3.8,2,2.9,5][style];
 for(let i=0;i<line.length;i++){
  const n=(i+1)%line.length,[x,z]=line[i],[X,Z]=line[n],a=128*style+2;
  const w=min(124,8*max(1,Math.round(Math.hypot(X-x,Z-z)/unit))),h=min(1000,10*max(1,Math.round((hi-lo)/(style===1?6.6:3.7))));
  const y=8+floor((1000-h)*dice(k,i)),colour=new T.Color(i%2?0xa4b9d1:0xffffff);
  for(const j of [0,1,2,2,3,0]){
   const end=j===1||j===2,top=j>=2,[u,v]=(top?cap:line)[end?n:i];
   emit(street?shopGlass:windows,p.q(u,top?hi:lo,v),colour,(a+(end?w:0))/1024,(y+(top?h:0))/1024)
  }
 }
}
// A ribbon around an outline, without a solid floor between every balcony.
function balcony(p,line,y,h,c,m){
 line.forEach(([x,z],i)=>{
  const [u,v]=line[(i+1)%line.length];
  p.face([x,y,z],[u,y,v],[u,y+h,v],[x,y+h,z],c,m)
 })
}
function block(frame,k,w,b,h){
 const p=pen(frame),kind=floor(8*dice(k,9)),a=w/2,r=b/2;
 const light=[0x86cfff,0xffb871,0x78edff,0xd18aff,0xff588c,0xffcc88][floor(6*dice(k,11))];
 const base=oblong(-a,-r,a,r),scale=(line,f)=>line.map(([x,z])=>[f*x,f*z]);
 // Keep the window pattern for each building, varying the lit rooms even on identical floors.
 const wrap=(line,lo,hi,style=floor(8*dice(k,19)),cap=line)=>glass(p,line,lo,hi,8*k+style,cap);
 if(kind===0||kind===1){
  // Round residential towers and elliptical hotels with projecting balconies.
  const line=azure.oval(0,0,a,r,10),lip=scale(line,1.06);
  wrap(line,-9,h,kind?2:6);p.lid(line,h,ink);
  for(let y=h-5;y>0;y-=kind?12:8)balcony(p,lip,y,1.05,0x60627a);
  balcony(p,lip,h-1,1,light,lit);
  p.put('post',0,h+2,0,a*.6,4,r*.6,ink)
 }else if(kind===2&&h>55){
  // Faceted glass sails. The two sides of the crown are different heights.
  const top=base.map(([x,z])=>[x*.6+a*.31,z*.8]);
  wrap(base,-9,h,3,top);
  const rise=min(h*.28,w*.95);
  for(const j of [0,2]){
   const z=top[j][1],l=top[0][0],u=top[1][0];
   p.face([l,h,z],[u,h,z],[u,h+rise,z],[l,h+3,z],0x275383);
   metro.rod(p,[l,h+3,z],[u,h+rise,z],1,light,lit)
  }
  const l=top[0][0],u=top[1][0],z=top[2][1];
  p.face([l,h+3,-z],[l,h+3,z],[u,h+rise,z],[u,h+rise,-z],0x455572);
  p.box(l,h+1.5,0,.7,3,b*.8,0x5778a3);
  p.box(top[1][0],h+rise*.5,0,.7,rise,b*.8,0x5778a3)
 }else if(kind===3&&h>75){
  // Twisted octagonal office tower with two continuous strips up the corners.
  let line=azure.oval(0,0,a,r,8),bottom=-9;
  for(let i=1;i<=5;i++){
   const y=h*i/5,g=1-.28*(i/5)**2,top=line.map((_,j)=>[a*g*cos(j*PI/4+i*.24),r*g*sin(j*PI/4+i*.24)]);
   wrap(line,bottom,y,5,top);
   for(const j of [1,5])metro.rod(p,[line[j][0],bottom,line[j][1]],[top[j][0],y,top[j][1]],.9,light,lit);
   line=top;bottom=y
  }
  p.lid(line,h,ink);balcony(p,scale(line,1.01),h,.9,light,lit)
 }else if(kind===4&&h>58){
  // Twin shafts and a glazed sky lobby.
  for(const d of [-1,1]){
   const l=d*a*.63,top=h*(d===1?1:.86),line=oblong(l-a*.37,-r,l+a*.37,r);
   wrap(line,-9,top,1);p.lid(line,top,ink);
   p.box(l,top,0,a*.76,1.5,b+.3,light,lit)
  }
  p.box(0,h*.72,0,w*.32,h*.07,b*.62,0x43466e);
  p.box(0,h*.72,-r*.63,w*.32,1.2,.25,0xffe6a1,lit)
 }else{
  // Staggered terraces with warm ribbon windows or a low pitched roof.
  const levels=kind===6?3:2;
  let bottom=-9;
  for(let i=0;i<levels;i++){
   const y=h*(1-(levels-1-i)*.18),line=base.map(([x,z])=>[x*(1-i*.22)+a*i*.13,z*(1-i*.22)]);
   wrap(line,bottom,y);p.lid(line,y,ink);
   if(i||h>70)balcony(p,scale(line,1.01),y-.7,.7,i?0x536281:light,i?solid:lit);
   bottom=y
  }
  if(h<48&&kind%2)p.slope(scale(base,.84),h,scale(base,.49),h+4,0x495778);
  else if(h>85){
   p.box(0,h+8,0,.65,16,.65,0x96a6d2);p.box(0,h+16,0,1.5,1.65,1.5,red,lit)
  }
 }
}
// A tapering TV mast with two observation decks, silhouetted above the far bank.
function beacon(){
 const p=pen(quay(365,1160)),legs=6;
 const point=(i,y)=>{const a=i*2*PI/legs,r=10+24*(1-y/310)**2;return [r*cos(a),y,r*sin(a)]};
 for(let j=0;j<15;j++){
  const y=j*20;
  for(let i=0;i<legs;i++){
   const a=point(i,y),b=point(i+1,y+20);
   metro.rod(p,a,point(i,y+20),2.6,i%2?0xb7d2f3:0xffe6d4,lit);
   metro.rod(p,a,b,1.23,0x9ab3da,lit);
   metro.rod(p,point(i+1,y),point(i,y+20),1.2,0x90aeff)
  }
 }
 for(const [y,r] of [[225,29],[287,19]]){
  p.put('drum',0,y,0,r,12,r,ink);
  for(const off of [-6,-2,2,6])p.put('tube',0,y+off,0,r+.1,2.1,r+.1,abs(off)===6?0xffdda5:0xb5eaff,lit)
 }
 for(let i=0;i<12;i++){
  const r=6-i*.43;p.put('post',0,304+i*10,0,r,10,r,i%3?0xd4f2ff:0xffdaa8,lit)
 }
 p.put('ball',0,421,0,2.3,2.3,2.3,red,lit)
}
// Two distant crossings give the channel a visible direction and scale.
function viaduct(x){
 const p=pen(quay(x,0)),c=x>0?0xff9870:0x82bbff;
 p.box(0,13,90,17,4,1320,0x596899);
 for(const d of [-1,1])p.box(d*8.6,15,90,.5,.9,1320,c,lit);
 for(let i=-4;i<=5;i++){
  const z=140*i;
  p.box(0,0,z,9,26,10,0x576a99);
  if(i!==-1&&i!==2)continue;
  for(const d of [-1,1]){
   metro.rod(p,[d*9,13,z],[0,126,z],3.7,0x8699bc);
   for(let j=1;j<=9;j++)metro.rod(p,[0,76+j*5,z],[0,15,z+d*j*15],.63,c,lit)
  }
  p.box(0,128,z,2,3,2,red,lit)
 }
}
function harbour(){
 const f=quay(-425,farBank-37,-.5,-.35);
 const p=pen(f);p.box(0,-6,0,128,12,100,0x373a65);p.box(0,-.5,-50,128,.5,1,pink,lit);
 metro.wheelLegs(p,-2);
 plant(metro.wheel,[f.clone().multiply(new T.Matrix4().setPosition(0,metro.wheelHub,0))],{key:'wheel',code:'transformed.xy=rot(.07*t)*transformed.xy;'});
 metro.fountains(Array.from({length:26},(_,j)=>quay(-500+j*6,farBank-108,-8).multiply(new T.Matrix4().makeScale(3,14+19*sin(j*PI/25),3))))
}
function shipping(){
 metro.liner(pen(quay(237,235,-8,-PI*.41)));
 for(const d of [-1,1])plant(metro.moored,Array.from({length:9},(_,i)=>quay(d*(85+345*dice(i,d)),-440+i*108,-8,d*(1.15+dice(i)*.67))),{k:d+1})
}
// The expressways at the foot of the city run along both banks, under the
// race route. The headlights and tail lights move with their cars.
function boulevards(){
 const cars=[];
 for(const z of [nearBank-20,farBank+20]){
  const p=pen(quay(0,z,7));
  p.box(0,-1,0,3000,2,16,0x444962);
  for(const d of [-1,1]){
   p.box(0,.35,d*7.9,3000,.7,.25,0x747081);
   p.box(0,.51,d*8.1,3000,.22,.21,0xff983a,lit)
  }
  for(let i=-37;i<=37;i++){
   const x=40*i;
   p.box(x,-5,0,2.4,10,6,0x514b64);
   if(!roadClear(p.q(x,0,0),z<0?5200:6700,24,500))continue;
   p.box(x,4,0,.24,8,.24,ink);p.box(x,8,0,.22,.25,7,0x768297);
   for(const d of [-1,1]){
    p.box(x,7.85,d*3.5,.65,.3,1.65,0xffc371,lit);
    flare(group,p.q(x,7.9,d*3.5),12,0xff8a26,.85)
   }
  }
  for(let i=0;i<80;i++)for(const d of [-1,1])cars.push(quay(0,z+d*(i%2?2:5.7),7,d===1?0:PI))
 }
 plant(p=>{
  p.box(0,.69,0,4.7,1.13,1.97,0x58526a);p.box(-.25,1.52,0,2.65,.62,1.83,0x252641);
  for(const d of [-1,1]){
   p.box(2.35,.8,d*.7,.32,.42,.55,0xfff0ce,lit);
   p.box(-2.31,.86,d*.7,.46,.39,.61,0xff371d,lit)
  }
 },cars,{key:'riverTraffic',reach:1500,code:`
 float i=floor(float(gl_InstanceID)/2.),lane=mod(i,2.);
 float offset=37.5*mod(i,80.)+32.*sin(i*4.15);
 transformed.x+=mod(clock*(25.+lane*6.)+offset,3000.)-1500.;`})
}
// Flyovers cut across the skyline in two levels.
function flyover(s,y){
 const p=pen(across(s,y));
 p.box(0,0,0,220,1.55,14,0x494871);
 for(const d of [-1,1]){
  p.box(0,1,d*6.9,220,1.22,.42,0x747b94);p.box(0,1.18,d*7.14,220,.17,.1,d>0?gold:0xff9a47,lit);
  for(const x of [18,56,94]){
   p.box(d*x,-39,0,2.7,78,6,0x464561);p.box(d*x,-1.9,0,4,2.2,12,0x5c638a);
   p.box(d*x,4.6,-6.7,.16,7,.16,ink);p.box(d*x,8,-5.7,.28,.16,2,gold,lit);flare(group,p.q(d*x,8,-5.7),7,0xff963a,.93)
  }
 }
 for(let x=-12;x<=12;x+=4)p.box(x,-.86,0,.22,.15,9,ice,lit)
}
function landmarks(){
 for(let s=0;s<end+400;s+=480)landmark('Skyline '+s,()=>skyline(s),[s-3300,s+1720]);
 landmark('Tokyo Tower',tower);
 landmark('Pagoda',pagoda);
 landmark('Rainbow Bridge',bridge);
 landmark('Riverside',waterfront);
 landmark('Quay expressways',boulevards,[1980,9600]);
 landmark('Broadcast tower',beacon);
 landmark('Bayside wheel',harbour);
 landmark('River traffic',shipping);
 landmark('Outer bridges',()=>{viaduct(-1010);viaduct(1260)});
 landmark('Skyway train',railway);
 landmark('Interchange',()=>{flyover(3960,16);flyover(4450,22);flyover(4510,13);flyover(4990,16)});
 landmark('Sakura',()=>{
  const trees=[[],[]];
  for(let s=1814,i=0;s<3090;s+=24,i++)for(const d of [-1,1]){
   if(i%3!==1)trees[i%2].push(stand(s,rim(s,d,11.25),.25,dice(i,d)*6,1+.28*dice(i,3)))
  }
  trees.forEach((list,k)=>plant(metro.blossom,list,{k}))
 });
 landmark('Festival',()=>azure.fireworks(across(end+170,0)),[6980,1e9])
}
})();
