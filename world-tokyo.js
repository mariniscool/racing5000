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
const neon=(s,d)=>[old(s)?(d<0?red:gold):high(s)?(d<0?ice:violet):sin(s*.13+d)>0?pink:ice,d*(8.1+out(s,d)),4];
const night={...skies.night,sky:[0x813e81,0x33155b,0x0d0a29,0x161027],peaks:[-1,0,0,0],haze:[.002,260],
 ambient:[0xbba6ff,0x694878,.84],moon:[.22,.25,1.3],stripes:[0xff668a,0xffac60,ice]};
const blue={...night,sky:[0x28689d,0x142c65,0x080e30,0x111737],ambient:[0x9abaff,0x435497,.94],haze:[.00145,300],clouds:[0x617ee1,0x1b2451,.26]};
const ruby={...night,sky:[0xe7676c,0x683475,0x180d39,0x311a44],glow:[0xff7767,.32,2],ambient:[0xffc7ba,0x745178,.87]};
addWorld('tokyo',{name:'Tokyo Midnight',label:'Tokyo',length:end,bends,sectors,height,width,
 medals:[15700,13850,12900,12350],drift:[170000,290000,380000,465000],
 pads:[[145,1.65],[805,4.7],[1516,1.65],[2580,1.65],[3280,4.7],[3700,4.7],[4210,1.65],[5640,1.65],[6650,4.7],[7050,1.65],[7720,4.7],[8950,1.65]],
 ramps:[[925,1.65],[4330,4.7],[5800,1.65]],
 crossings:[{at:[320],side:-1,lead:184},{at:[7850],side:-1,lead:214}],
 traffic:{seed:37,bus:1,oncoming:[[1400],[3180],[5820],[6820],[8730]]},
 signs:[[168,[sectors[1][1].toUpperCase(),market],['SKYWAY',skyway]],[3312,['RAINBOW BAY',bay],['AKIHABARA',arcade]],[6020,['AKIHABARA',arcade],['FINISH',end]]],
 streets:[[0,skyway],[arcade,end]],rain:[[-100,1820],[7170,end+500]],thunder:[[780,1430,.55]],
 light:[[0,0,night],[1460,500,ruby],[2900,780,blue],[6210,900,night]],
 colors:{road:0x85829b,line:[0xffb954,0xf5ebff,0xdedff5],sea:[0x080f34,0x163376],
  rail:[0x425679,0xaabdd7,0x4c5872,ice],lamp:[0x282447,0x4a4662,0xfff0cc,0xff9f7e],bend:[0x110e31,0xffc552,0xff682a]},
 areas:[[1490,480,{lamp:[0x371824,0x643a32,0xffd173,0xff592c]}],[3030,510,{lamp:[0x24294b,0x515e7b,0xeaffff,0x72dfff]}],[6820,600,{}]],
 sounds:[{play:'city',from:0,to:3480,level:.58},{play:'crowd',at:[320,12],reach:235,level:.58},
  {play:'crowd',from:1870,to:3100,level:.44},{play:'city',from:3450,to:5400,level:.29},
  {play:'horn',at:[5950,100],lead:220,level:.4},{play:'city',from:5340,to:end,level:.45},
  {play:'crowd',at:[7850,11],reach:250,level:.6},{play:'fireworks',at:[9150,30],reach:640,level:.55}],
 surf:s=>ease(s,5200,5510)*(1-ease(s,6720,7150)),rail:high,lamp:()=>true,neon,
 forest:()=>false,land:({z})=>-4-26*ease(z,5140,5360)*(1-ease(z,6990,7190)),
 side,build,landmarks,sights:[['Tokyo Tower',0,515],['Pagoda',1940,2090],['Rainbow Bridge',5500,5700],['Bayside wheel',5840,6150]]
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
function shop(s,d){
 const k=s/16+100+d*47,p=pen(stand(s,rim(s,d,13.4),.23),k%13),h=19+floor(13*dice(k))*3.6;
 const col=palette[k%6],w=15.8,wall=[0x34304f,0x434274,0x534062,0x283653][floor(4*dice(k,2))];
 const base=oblong(-w/2,0,w/2,15);
 p.walls(base,-4,h,wall,2.6,3.55);p.lid(base,h,ink);
 p.box(0,2.3,-.08,w,5,.3,ink);
 for(let j=0;j<2;j++){
  const x=j*7.8-3.9;
  metro.picture(p,metro.front(6+floor(6*dice(k,6+j))),x-3.6,x+3.6,.18,3.55,-.25);
  p.box(x,3.75,-.78,7.65,.31,1.63,ink);p.box(x,3.6,-1.59,7.55,.09,.08,j?col:ice,lit);
  p.box(x+3.65,1.9,-.35,.17,3.6,.2,0xa88fa3)
 }
 const large=s>=arcade,show=large?k%2?1:4:floor(6*dice(k,4));
 const sign=large?[3,5,7,11,12,15][floor(6*dice(k,5))]:floor(16*dice(k,5));
 if(k%(large?4:5)===0)poster(p,large?25:24,0,12,-.36,13,13);
 else if(k%3===0||large&&k%2)metro.screen(p,show,-7,7,6,16,-.3,col);
 else{
  for(let f=0;f<3;f++)p.box(0,6+3.55*f,-.2,15.9,.13,.25,f?col:0xffe6bc,lit);
  poster(p,16+(large?(k%3?3:6):k%8),0,4.65,-.45,12,1.5)
 }
 if(k%4)p.box(-7.75,h/2,-.12,.22,h,.22,col,lit);
 const x=rim(s,d,10.94),q=pen(across(s)),size=1.55+dice(k,13)*1.25;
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
 const k=s/16+7*d,p=pen(stand(s,rim(s,d,12),.23)),col=k%3?0x9a3e27:0x613145;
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
 const x=rim(s,d,10.1),q=pen(across(s));q.box(-x,4.98,0,1.28,5,.25,ink);poster(q,8+k%4,-x,4.98,-.14,1.2,4.8)
}
function side(s,d){
 const e=s+2,edge=(u,n)=>rim(u,d,n),band=(l,r,y,h,col,m)=>strip(s,e,edge(s,l),edge(s,r),y,col,h,m,edge(e,l),edge(e,r));
 const [c,x]=neon(s,d);
 if(high(s)){
  band(9.5,9.5,.23,-2.1,0x353657);band(9.5,0,-2.1,-2.1,ink);
  band(7.16,7.16,.33,.41,s>=bay?0x76cdff:violet,lit);
  if(s%40===0){box(s,d*4,-36,2.4,69,3.8,0x55618a);box(s,d*4,-2.8,9.8,1.9,4.2,0x647093)}
 }else{
  band(9.5,23,.23,.22,old(s)?0x826176:0x575671,surface.plaster);
  if(s%16===0&&abs(s-320)>17&&abs(s-7850)>17&&s<end+192){
   if(old(s))teaHouse(s,d);else shop(s,d)
  }
  if(!nearZebra(s)&&s%8===4){
   box(s,edge(s,7.85),.79,.16,1.15,.16,ink);box(s,edge(s,7.85),1.25,.18,.16,.18,old(s)?gold:c,lit)
  }
 }
 if(!nearZebra(s)&&s%32===0){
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
 if([7296,7524,8140,8490,9032].includes(s))marquee(s);
 if(s>=8712&&s<9130&&s%24===0){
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
 if(old(s)&&s%28===0&&s<3060){
  const p=pen(across(s)),f=x=>[x,6.9+.023*x*x,0];
  for(let i=-5;i<5;i++){
   const x=i*1.6;metro.rod(p,f(x),f(x+1.6),.045,ink);
   if(i>-5)lantern(p,x,f(x)[1]-.34,0,.35,i%2?red:gold)
  }
 }
 // The cross streets at the stations, with signals on both approaches.
 if(s===320||s===7850)for(const d of [-1,1]){
  const p=pen(stand(s,rim(s,d,9.5),.22));
  p.box(0,-.24,21,34,.43,42,0x484257);
  for(let j=0;j<12;j++)p.box(-8.25+1.5*j,.01,4,.76,.018,4,0xe9e1d6);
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
// A neighbourhood in silhouette, built in strips so the far end of the city
// stays visible above nearer roofs. Test the footprint against bends in the road.
function skyline(from){
 for(let s=from;s<from+480&&s<end+480;s+=32)for(const d of [-1,1])for(let row=0;row<3;row++){
  const k=3*s+row+17*d,water=s>=5250&&s<7150;
  if(water&&row!==2||old(s)&&!row)continue;
  const l=d*([48,104,212][row]+dice(k)*[12,49,94][row]),o=at(s,l);
  const w=17+15*dice(k,1),b=16+14*dice(k,2),h=(old(s)?.54:1)*(23+(row===0?73:155)*dice(k,3)**1.4);
  let clear=true;
  for(let i=max(0,s-500);i<=min(end+550,s+500);i+=12)if(Math.hypot(centers[i].x-o.x,centers[i].z-o.z)<(high(i)?30:44)){clear=false;break}
  if(!clear)continue;
  const p=pen(stand(s,l,-o.y),k%31),wall=[0x283353,0x353063,0x202541,0x3e4565][k&3];
  const cylinder=dice(k,6)>.81,base=cylinder?azure.oval(0,0,w/2,b/2,12):oblong(-w/2,-b/2,w/2,b/2);
  const top=base.map(([x,z])=>[.72*x,.72*z]);
  p.walls(base,-12,h,wall,2.7,3.45);p.lid(base,h,ink);
  if(cylinder)for(let f=0;f<3;f++)p.ledge(base,h-2-f*3,.37,.15,palette[abs(k)%6],lit);
  if(water)p.box(0,-8,0,w+8,4,b+8,0x233555);
  if(k%3){
   p.walls(top,h,h+8,wall);p.lid(top,h+8,ink);
   if(k%4)p.ledge(base,h,.42,.1,palette[abs(k)%6],lit)
  }else{
   p.box(0,h+4,0,.42,8,.42,ink);p.box(0,h+8,0,.67,.67,.67,red,lit)
  }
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
function harbour(){
 const sea=(s,l,a=0)=>stand(s,l,-8-height(s),a);
 const f=sea(6150,122,PI*.32);
 metro.wheelLegs(pen(f),-2);
 plant(metro.wheel,[f.clone().multiply(new T.Matrix4().setPosition(0,metro.wheelHub,0))],{key:'wheel',code:'transformed.xy=rot(.07*t)*transformed.xy;'});
 metro.liner(pen(sea(5850,-148,-PI/2)));
 for(let j=0;j<3;j++)plant(metro.moored,Array.from({length:11},(_,i)=>sea(5490+i*112+j*29,(i%2?1:-1)*(57+j*41),3*dice(i,j))),{k:j});
 metro.fountains(Array.from({length:32},(_,j)=>sea(6690+j*6,67).multiply(new T.Matrix4().makeScale(3,14+19*sin(j*PI/31),3))))
}
// Flyovers cut across the skyline in two levels.
function flyover(s,y){
 const p=pen(across(s,y));
 p.box(0,0,0,220,1.55,14,0x494871);
 for(const d of [-1,1]){
  p.box(0,1,d*6.9,220,1.22,.42,0x747b94);p.box(0,1.18,d*7.14,220,.17,.1,d>0?pink:ice,lit);
  for(const x of [18,56,94]){
   p.box(d*x,-39,0,2.7,78,6,0x464561);p.box(d*x,-1.9,0,4,2.2,12,0x5c638a);
   p.box(d*x,4.6,-6.7,.16,7,.16,ink);p.box(d*x,8,-5.7,.28,.16,2,gold,lit)
  }
 }
 for(let x=-12;x<=12;x+=4)p.box(x,-.86,0,.22,.15,9,ice,lit)
}
function landmarks(){
 for(let s=0;s<end+400;s+=480)landmark('Skyline '+s,()=>skyline(s),[s-2600,s+990]);
 landmark('Tokyo Tower',tower);
 landmark('Pagoda',pagoda);
 landmark('Rainbow Bridge',bridge);
 landmark('Bayside wheel',harbour);
 landmark('Skyway train',railway);
 landmark('Interchange',()=>{flyover(3960,16);flyover(4450,22);flyover(4510,13);flyover(4990,16)});
 landmark('Sakura',()=>{
  const trees=[[],[]];
  for(let s=1814,i=0;s<3090;s+=24,i++)for(const d of [-1,1]){
   trees[i%2].push(stand(s,rim(s,d,9.6),.25,dice(i,d)*6,1+.28*dice(i,3)))
  }
  trees.forEach((list,k)=>plant(metro.blossom,list,{k}))
 });
 landmark('Festival',()=>azure.fireworks(across(end+170,0)),[6980,1e9])
}
})();
