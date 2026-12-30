'use strict';
// Tokyo Midnight. The first and last districts sit down at street level. Between
// them the road climbs out of the market, over the roofs and across Tokyo Bay.
(()=>{
const end=9200,market=1800,skyway=3400,bay=5340,arcade=7200;
const crossing=320,squareHalf=36;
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
const spectrum=[ice,ice,violet,violet,pink,pink,gold,gold,pink,violet,ice];
const neon=(s,d)=>overRiver(s)||high(s)&&s%128||forkAt(s,d)||abs(s-crossing)<=squareHalf+4||s>=end-500?null:
 [s>=7974&&s<=8154?spectrum[Math.round((s-7974)/18)]:old(s)?(d<0?red:gold):high(s)?(d<0?ice:violet):sin(s*.13+d)>0?pink:ice,d*(8.1+out(s,d)),4];
const night={...skies.night,stars:.16,sky:[0x694376,0x17284e,0x050c21,0x101324],peaks:[-1,0,0,0],haze:[.002,260],
 ambient:[0xbba6ff,0x694878,.84],moon:[.22,.25,1.3],stripes:[0xff668a,0xffac60,ice]};
const blue={...night,sky:[0x326480,0x062941,0x020d20,0x111737],ambient:[0x9abaff,0x435497,.94],haze:[.00145,300],clouds:[0x617ee1,0x1b2451,.26]};
const twilight={...blue,sky:[0x476790,0x124181,0x021836,0x08132e],moon:[-.34,.28,.62],haze:[.00103,250]};
const ruby={...night,sky:[0xcd6966,0x613765,0x130e32,0x311a44],clouds:[0x5468c8,0x221f55,.39],glow:[0xff7767,.32,2],ambient:[0xffc7ba,0x745178,.87]};
addWorld('tokyo',{name:'Tokyo Midnight',label:'Tokyo',length:end,bends,sectors,height,width,
 medals:[15700,13850,12900,12350],drift:[170000,290000,380000,465000],
 pads:[[145,1.65],[805,4.7],[1516,1.65],[2580,1.65],[3280,4.7],[3700,4.7],[4210,1.65],[5640,1.65],[6650,4.7],[7050,1.65],[7720,4.7],[8950,1.65]],
 ramps:[[925,1.65],[4330,4.7],[5800,1.65]],
 crossings:[{at:[crossing],side:-1,lead:184,span:squareHalf},{at:[7850],side:-1,lead:214}],
 traffic:{seed:37,bus:1,oncoming:[[1400],[3180],[5820],[6820],[8730]]},
 signs:[[168,[sectors[1][1].toUpperCase(),market],['SKYWAY',skyway]],[3312,['RAINBOW BAY',bay],['AKIHABARA',arcade]],[6020,['AKIHABARA',arcade],['FINISH',end]]],
 stage:94,streets:[[0,skyway],[arcade,end]],waterMirror:s=>ease(s,5160,5320)*(1-ease(s,6640,6800)),
 rain:[[-100,end+500,.16],[0,end+500,.84,8650]],thunder:[[4650,end+500,1,3970]],
 light:[[0,0,night],[1460,500,ruby],[2900,780,blue],[4690,800,twilight],[6300,900,{...night,stars:0,moon:[-.34,.28,.18],clouds:[0x715288,0x151739,.82]}]],
 colors:{road:0x85829b,line:[0xffb954,0xf5ebff,0xdedff5],sea:[0x080f34,0x163376],land:{soil:[0x3a384c,0x4a465c]},
  rail:[0x8c9cb8,0xaabdd7,0x5c6884,ice],lamp:[0x282447,0x4a4662,0xfff0cc,0xff9f7e],bend:[0x110e31,0xffc552,0xff682a]},
 areas:[[1490,480,{road:0x9f7476,line:[0xffbf54,0xffe6c6,0xffc7ba],bend:[0x441225,0xffda73,red],lamp:[0x371824,0x643a32,0xffd173,0xff592c]}],[3030,510,{road:0x6577a3,bend:[ink,ice,violet],lamp:[0x24294b,0x515e7b,0xffdea6,0xff9638]}],[5040,470,{road:0x5b7494,line:[0xffce76,0xb7f8ff,0xdedff5],bend:[ink,ice,0x468fff]}],
  [6820,600,{road:0x826b95,bend:[ink,0xffdc5e,pink]}]],
 sounds:[{play:'city',from:0,to:3480,level:.58},{play:'crowd',at:[crossing,12],reach:235,level:.58},
  {play:'crowd',from:1870,to:3100,level:.44},{play:'city',from:3450,to:5400,level:.29},
  {play:'horn',at:[6080,-237],lead:220,level:.4},{play:'city',from:5340,to:end,level:.45},
  {play:'crowd',at:[7850,11],reach:250,level:.6},{play:'crowd',from:end-500,to:end+60,level:.78},
  {play:'fireworks',from:end-500,to:end+180,level:.65}],
 wind:.55,surf:s=>ease(s,5130,5470)*(1-ease(s,6500,6850)),rail:s=>high(s)&&!overRiver(s),lamp:s=>!overRiver(s)||s%128===0,neon,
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
  emit(lettering,p.q(x+(.5-l)*w,y+(t-.5)*h,z),col,(u+2+(world.mirrored?1-l:l)*(a-4))/2048,1-(v+2+(1-t)*(b-4))/2048)
 }
}
// Street fronts. Signs on projecting brackets face the approaching driver.
function shop(s,d,setback){
 const k=s/16+100+d*47,p=pen(stand(s,rim(s,d,13.4+setback),.23),k%13),h=17+floor(6*dice(k))*3.6;
 const col=palette[k%6],w=15.8,wall=[0x34304f,0x434274,0x534062,0x283653][floor(4*dice(k,2))];
 const base=oblong(-w/2,0,w/2,15),kind=k%5;
 const cut=kind===2||kind===4?h-7:h;
 glass(p,base,-4,cut,k);p.lid(base,cut,ink);
 if(cut<h){
  const upper=oblong(-5,3,7,14);
  glass(p,upper,cut,h,k+1);p.lid(upper,h,wall);
  p.ledge(base,cut,.46,.32,wall);
  for(const x of [-6,-2,2,6])p.put('bud',x,cut+.8,1,.95,1.1,.94,0x447551,surface.tuft)
 }else if(kind===3){
  for(let i=-2;i<=2;i++)p.box(i*3,h*.5+3,0,.35,h-1,1.2,0x727ba6);
  p.box(0,h+1.5,8,9,3,8,wall)
 }
 p.box(0,2.3,-.08,w,5,.3,ink);
 for(let j=0;j<2;j++){
  const x=j*7.8-3.9;
  metro.shopWindow(p,6+floor(6*dice(k,6+j)),x-3.6,x+3.6,.18,3.55,-.25);
  p.box(x,3.75,-.78,7.65,.31,1.63,ink);p.box(x,3.6,-1.59,7.55,.09,.08,j?col:ice,lit);
  p.box(x+3.65,1.9,-.35,.17,3.6,.2,0xa88fa3)
 }
 const large=s>=arcade,show=large?k%2?1:4:floor(6*dice(k,4));
 const sign=azure.pick(large?[3,5,7,11,12,15]:[0,1,2,5,6,9,10,11,13,14,15],k,5);
 if(kind===0)poster(p,large?25:24,0,12,-.36,13,13);
 else if(kind===3||large&&kind===2)metro.screen(p,show,-7,7,6,min(cut-.45,16),-.8,col,kind===3?1.8:0);
 else if(kind===4){
  for(let y=6;y<cut-1;y+=3.8)p.balcony(-7.3,7.3,y,0,wall,0x868298);
  poster(p,large?19:17,0,4.7,-.59,12,1.5)
 }
 else{
  for(let f=0;f<3&&6+3.55*f<cut;f++)p.box(0,6+3.55*f,-.2,15.9,.13,.25,f?col:0xffe6bc,lit);
  poster(p,large?(k%3?19:22):[16,17,21,22,23][k%5],0,4.65,-.45,12,1.5)
 }
 if(k%4)p.box(-7.75,cut/2,-.12,.22,cut,.22,col,lit);
 const x=rim(s,d,10.94+setback),q=pen(across(s)),size=1.65+dice(k,13)*1.45;
 q.box(-x,5+2*size,0,size+.22,4*size+.22,.52,ink);poster(q,sign,-x,5+2*size,-.28,size,4*size);
 for(const y of [5.4,4.6+4*size])q.box(-x-d*1.35,y,.21,2.8,.14,.12,ink);
 if(k%3===0)metro.machines(pen(stand(s-5,rim(s-5,d,12),.23)),k);
 if(!large&&k%4===0)metro.rainy(pen(stand(s+4,rim(s+4,d,9.5),.23,d*1.25)),k)
}
// The market has tiled roofs, timber screens and paper lanterns.
// Paper over hoops, brightest round the flame inside.
function lantern(p,x,y,z,r,c){
 const rings=[[.62,-.8],[.96,-.42],[1,.05],[.94,.44],[.6,.8]],glow=[.16,.4,.72,.4,.16],n=8,tint=new T.Color(c);
 for(let i=0;i<4;i++)for(let j=0;j<n;j++)for(const [a,b] of [[i,j],[i,j+1],[i+1,j+1],[i+1,j+1],[i+1,j],[i,j]]){
  const [w,h]=rings[a],u=b*2*PI/n;emit(lit,p.q(x+r*w*cos(u),y+r*h,z+r*w*sin(u)),tint.clone().multiplyScalar(glow[a]*(j%2?.8:1)))
 }
 for(const d of [-1,1])p.box(x,y+d*r*.84,z,r*1.1,.13,r*1.1,ink)
}
// Wooden town houses, wall to wall: k picks what a house sells, its walls and its roof. Its front is
// at z=0, w wide: a shop, a tea room or a lattice under a small roof, and rooms behind paper above.
const timber=[0x8e2a1a,0x7a2c1c,0x4a2428,0x9a3c22],walls=[0xf0b070,0xe0803a,0xb83224,0x3c4a92,0xc8402a],cloth=[0xa02835,0x1f5a68,0x352857,0xc8862c],tiles=[0x4a5068,0x3a3c50,0x5a5260];
// A lamp of paper in a wooden frame, on a post at the kerb.
function andon(p){
 p.box(0,.3,0,.62,.6,.62,0x8a8690,surface.ashlar);p.box(0,1.9,0,.17,3.4,.17,0x3a2620,surface.wood);p.box(0,3.62,0,.78,.1,.78,0x3a2620,surface.wood);p.box(0,4.12,0,.56,.9,.56,0xffd9a4,lit);
 for(const x of [-1,1])for(const z of [-1,1]){p.box(x*.31,4.12,z*.31,.07,1,.07,0x3a2620,surface.wood)}for(const x of [-1,1]){p.box(x*.3,4.12,0,.03,.03,.62,0x3a2620);p.box(0,4.12,x*.3,.62,.03,.03,0x3a2620);p.box(x*.3,4.12,0,.03,.9,.03,0x3a2620);p.box(0,4.12,x*.3,.03,.9,.03,0x3a2620)}
 p.slope(oblong(-.6,-.6,.6,.6),4.66,oblong(-.06,-.06,.06,.06),5.06,0x4a5068);p.box(0,4.63,0,.98,.07,.98,0x3a2620,surface.wood)
}
function townHouse(p,k,w){
 const {pick}=azure,wood=pick(timber,k),wall=pick(walls,k,1),tile=pick(tiles,k,2),kind=floor(3*dice(k,3)),up=2.7+.5*floor(2*dice(k,4)),base=3.15,eave=base+.75+up,deep=11,e=w/2,W=surface.wood,{slab,glass}=azure.trimming(p,w,deep),lamp=[0xffc574,0xffd894,0xffae5c][floor(3*dice(k,5))];
 // The body, its posts and beams.
 p.box(0,eave/2-1,deep/2+.12,w,eave+2,deep,wall,surface.plaster);
 for(const x of [-e+.11,e-.11])p.box(x,eave/2,-.02,.22,eave,.3,wood,W);
 for(const y of [base,eave-.14])p.box(0,y,-.03,w,.26,.34,wood,W);
 for(const x of [-e,e]){for(const z of [2.4,5.4,8.4,deep])p.box(x,eave/2,z,.1,eave,.24,wood,W);for(const y of [base,eave-.1])p.box(x,y,deep/2,.1,.26,deep,wood,W)}
 // Below: 0 a shop, 1 a tea room behind paper, 2 a lattice with a door beside it.
 if(kind===0){metro.shopWindow(p,1+k%2,-e+.24,e-.24,.12,2.72,-.04,0x3a2018);p.box(0,.02,-.12,w-.4,.24,.4,0x8a8690,surface.ashlar)}
 else if(kind===1){glass(0,-e+.24,e-.24,.45,base-.13,glazed(26,lamp),k,.04);p.box(0,.38,-.55,w-.3,.14,1.1,wood,W);p.box(0,.18,-.2,w-.5,.3,.3,0x2a2026);for(const x of [-e*.55,e*.55]){p.box(x,.32,-1.7,1.5,.09,.5,0xb8262a,surface.smooth);for(const o of [-.6,.6])p.box(x+o,.14,-1.7,.08,.28,.4,wood,W)}}
 else{
  const door=e*.42;glass(0,-e+.24,e-door-.62,.5,base-.13,glazed(26,lamp),k,.04);glass(0,e-door-.5,e-.24,.1,base-.13,glazed(26,lamp),k+40,.04);p.box(-door/2-.2,.24,-.1,w-door-.6,.5,.3,0x2f2830,surface.ashlar);
  bulk=.7;for(let x=-e+.32;x<e-door-.62;x+=.13)p.face([x-.024,.5,-.17],[x+.024,.5,-.17],[x+.024,base-.13,-.17],[x-.024,base-.13,-.17],wood,W);bulk=1/0;p.box(-door/2-.2,1.6,-.15,w-door-.6,.09,.1,wood,W);p.box(e-door-.56,base/2,-.06,.18,base,.3,wood,W)
 }
 // The small roof over the pavement, and what hangs from it.
 const out=1.55,low=base+.02,roofAt=z=>low+.62*(1+z/out);
 p.face([-e-.12,low,-out],[e+.12,low,-out],[e+.12,low+.62,.02],[-e-.12,low+.62,.02],tile,surface.roof);p.face([-e-.12,low-.13,-out],[e+.12,low-.13,-out],[e+.12,low+.49,.02],[-e-.12,low+.49,.02],wood,W);p.box(0,low-.05,-out,w+.26,.17,.09,tile,surface.roof);
 bulk=.5;for(let x=-e+.3;x<e;x+=.62)p.face([x,low-.16,-out+.06],[x,low-.3,-out+.1],[x,low+.36,0],[x,low+.5,0],wood,W);bulk=1/0;
 if(kind===0){const n=Math.round((w-1)/.62),c=pick(cloth,k,6);for(let i=0;i<n;i++){const x=(i-(n-1)/2)*.62;p.face([x-.29,base-.95,-.42-.05*(i%2)],[x+.29,base-.95,-.38+.04*(i%2)],[x+.29,base-.16,-.36],[x-.29,base-.16,-.36],i===(n>>1)?0xf0e4d0:c,surface.smooth)}}
 else for(let i=-1;i<=1;i++)lantern(p,i*w*.3,low-.5,-out+.35,.3,(i+k)%2?red:gold);
 if(dice(k,7)<.42)lantern(p,e*(k%2?.72:-.72),low-1,-out-.1,.62,red);
 // Above: paper screens behind a rail, or a wide lattice, between walls with a beam across.
 const y0=base+.95,y1=eave-.42,half_=e*(dice(k,8)<.5?.8:.6);glass(0,-half_,half_,y0,y1,glazed(26,lamp),k+80,.02);
 for(const x of [-half_-.07,half_+.07])p.box(x,(y0+y1)/2,-.04,.14,y1-y0+.28,.2,wood,W);p.box(0,y1+.07,-.05,2*half_+.28,.14,.24,wood,W);p.box(0,y0-.07,-.05,2*half_+.28,.14,.24,wood,W);
 if(dice(k,9)<.55){p.box(0,y0+.72,-.52,2*half_+.3,.07,.08,wood,W);p.box(0,y0+.1,-.3,2*half_+.3,.07,.55,wood,W);bulk=.6;for(let x=-half_-.1;x<=half_+.11;x+=(2*half_+.2)/Math.round(half_*6))p.face([x-.02,y0+.1,-.52],[x+.02,y0+.1,-.52],[x+.02,y0+.7,-.52],[x-.02,y0+.7,-.52],wood,W);bulk=1/0}
 else{bulk=.7;for(let x=-half_;x<=half_;x+=.17)p.face([x-.03,y0,-.14],[x+.03,y0,-.14],[x+.03,y1,-.14],[x-.03,y1,-.14],wood,W);bulk=1/0}
 // The roof: tiles to a thick ridge, rafters and a line of light under the eaves, and a gable at each end.
 const ridge=eave+2.5,over=1.35,mid=deep*.46,s=.28;
 p.face([-e-s,eave-.05,-over],[e+s,eave-.05,-over],[e+s,ridge,mid],[-e-s,ridge,mid],tile,surface.roof);p.face([-e-s,eave-.05,deep+.6],[e+s,eave-.05,deep+.6],[e+s,ridge,mid],[-e-s,ridge,mid],tile,surface.roof);p.face([-e-s,eave-.22,-over],[e+s,eave-.22,-over],[e+s,ridge-.17,mid],[-e-s,ridge-.17,mid],wood,W);
 p.box(0,eave-.12,-over,w+2*s,.2,.1,tile,surface.roof);p.box(0,ridge+.1,mid,w+2*s+.1,.34,.42,tile,surface.roof);p.box(0,eave-.27,-over+.12,w,.045,.05,gold,lit);
 for(const x of [-1,1]){p.box(x*(e+s),ridge+.2,mid,.2,.62,.6,tile,surface.roof);const g=x*(e-.02);p.face([g,eave-.2,-.1],[g,eave-.2,deep+.1],[g,ridge-.2,mid],[g,ridge-.2,mid],wall,surface.plaster);p.face([x*(e+s),eave-.24,-over],[x*(e+s),eave+.02,-over],[x*(e+s),ridge+.05,mid],[x*(e+s),ridge-.25,mid],wood,W)}
 bulk=.5;for(let x=-e+.2;x<e;x+=.5)p.face([x,eave-.24,-over+.05],[x,eave-.38,-over+.1],[x,eave+.1,.05],[x,eave+.24,.05],wood,W);bulk=1/0
}
function teaHouse(s,d){
 const k=s/16+7*d,m=stand(s,rim(s,d,14.5),.23),two=dice(k,20)<.8,shift=.8*dice(k,21)-.4;
 for(const [x,w,j] of two?[[-3.95+shift/2,8.1+shift,0],[4.05+shift/2,7.9-shift,1]]:[[0,15.9,0]])townHouse(pen(m.clone().multiply(new T.Matrix4().makeTranslation(x,0,.5*dice(k,22+j)))),abs(k)*2+j,w-.12);
 for(let i=0;i<3;i++)if(dice(k,i+30)<.6)azure.pot(pen(stand(s-6+5.4*i,rim(s-6+5.4*i,d,13.7),.23)),i*2);
 if(k%4===0)metro.stall(pen(stand(s+4,rim(s+4,d,9.95),.23)),k);
 if(k%2)azure.person(pen(stand(s-4,rim(s-4,d,9.5),.23,d*1.1)),k);
 const x=rim(s,d,12.6),q=pen(across(s));q.box(-x,4.98,0,1.28,5,.25,ink);poster(q,8+k%4,-x,4.98,-.14,1.2,4.8)
}
// Deep eaves, a ridge with turned-up ends, vermilion pillars and a stair
// between two banks of lanterns. The halls face the approaching avenue.
function shrine(s,d){
 const p=pen(stand(s,rim(s,d,27),.25,-d*.43)),lac=0xc0301a,W=surface.wood,stone=surface.ashlar,glow=0x8a3412;
 p.box(0,0,2,34,3,21,0x8f8a94,stone);for(let j=0;j<6;j++)p.box(0,.12+j*.24,-12+j*.62,12,.24+j*.24,.68,0xa59fa8,stone);
 p.box(0,5,3,24,7,12,0x5a1c14,W);p.box(0,1.66,-4.6,25,.18,3.4,0x6a3a24,W);
 for(let j=-4;j<=4;j++){
  const x=j*3.1;p.opening(glazed(26,0xffb45c),j+20,[x-1.36,-3.08],[x+1.36,-3.08],1.8,7.1);p.box(x+1.55,4.6,-3.12,.26,5.7,.26,lac);
  p.put('tube',x,5,-6,.4,7.6,.4,lac,surface.smooth);p.put('tube',x,1.9,-6,.56,.8,.56,0x3a3436,surface.smooth);p.box(x,8.2,-6,1.5,.34,.9,0xd9a24a);
  if(abs(j)>1&&j<4||j===-4)for(const y of [2.35,2.8])p.box(x+(j<0?1.55:1.55),y,-6,3.1,.12,.14,lac);
  lantern(p,x,6.9,-7,abs(j)===0?1.15:.62,red)
 }
 // A rope of straw with paper streamers over the steps, a bell and a box for coins.
 for(let i=-6;i<6;i++){const f=i=>[i*.62,7.75-.55*(1-(i/6)**2),-6.5];metro.rod(p,f(i),f(i+1),.3-.018*abs(i),0xd8bd84,W);if(i%3===0)p.box(i*.62,6.7,-6.5,.3,.9,.04,0xfff8ec)}
 p.box(0,2.15,-7.2,2.6,.9,1,0x6a3a24,W);p.box(0,2.62,-7.2,2.7,.08,1.1,0xd9a24a);
 for(let j=0;j<2;j++){
  const y=8+j*4,w=18-j*4,z=-9+j*2,low=oblong(-w,z,w,12),mid=oblong(-w+1.7,z+2.4,w-1.7,10.4),top=oblong(-w+4,0,w-4,2),tile=0x3c4058;
  p.box(0,y+.5,1,1.52*w,2,13,0x8c2618,W);p.slope(low,y,mid,y+1.3,tile);p.slope(mid,y+1.3,top,y+5,tile);p.ledge(low,y-.22,.24,.02,0x2a2c40);
  p.face([-w,y-.1,z],[w,y-.1,z],[w-3,y+.35,-5.4+j],[-w+3,y+.35,-5.4+j],glow,lit);
  bulk=.6;for(let x=-w+.8;x<w;x+=1.15)p.box(x,y-.2,z+1.3,.2,.2,2.6,0x5a1c14,W);bulk=1/0;
  for(const d of [-1,1]){
   metro.rod(p,[d*(w-3),y+.12,z],[d*(w+.2),y+1,z-.1],.36,0x2a2c40);p.put('bud',d*(w+.2),y+1.1,z-.1,.26,.3,.26,gold);
   p.box(d*(w-3)/2,y-.26,z+.05,w-3,.07,.09,0xffc070,lit)
  }
  p.box(0,y+5.05,1,2*w-6,.7,1.3,0x2a2c40,surface.roof);for(const d of [-1,1])p.box(d*(w-3),y+5.5,1,.5,1.3,1.5,0x2a2c40)
 }
 for(const x of [-10,10])for(let i=-2;i<=2;i++)for(let j=0;j<3;j++)lantern(p,x+i*1.14,2+j*1.45,-10,.6,red)
}
// Open arcade halls: cabinets under a running light canopy and a pixel
// mascot facing down the street, visible before the player reaches the doors.
function gameHall(s,d,k){
 const p=pen(stand(s,rim(s,d,17),.24)),c=k%2?ice:pink;
 p.box(0,10,7,15.8,23,14,ink);
 metro.screen(p,6+k%2,-7.7,7.7,6,21,-.26,c);
 for(let i=-4;i<=4;i++){
  const x=i*1.65,hue=palette[(i+k)%6];
  p.box(x,1.55,-.9,1.46,3.1,1.55,0x211d49);
  p.box(x,2.18,-1.7,1.17,1.12,.13,hue,lit);
  p.box(x,1.4,-1.94,1.45,.21,.69,hue);
  p.put('post',x-.39,1.64,-2.09,.05,.31,.05,ink);
  p.put('bud',x-.39,1.82,-2.09,.115,.115,.115,red,lit);
  for(let j=0;j<3;j++)p.box(x+.06+.21*j,1.54,-2,.14,.08,.14,pink,lit)
 }
 p.box(0,4.7,-1.56,16,2,3.2,ink);poster(p,19,0,4.7,-3.22,15.6,1.94);
 metro.screen(p,4,-7.9,7.9,3.33,3.74,-3.32,c);
 const q=pen(across(s)),x=-rim(s,d,13.2),size=4.5;
 q.box(x,11,.2,9.5,9.5,1,ink);
 metro.screen(q,6+k%2,x-size,x+size,6.5,15.5,-.4,c);
 for(const u of [-1,1])q.box(x+u*4.54,11,-.74,.22,9,.2,c,lit)
}
// Alternate shopping streets with open forecourts and views into the city.
// Leave the temple, station entrances and crossing approaches clear.
const shrines=[[1952,1],[2384,-1],[2736,1],[3104,-1]];
const squares=[[144,1],[704,-1],[1120,1],[1552,-1],[7360,1],[7664,-1],[8096,1],[8560,-1]];
function frontage(s,d){
 const k=s/16+7*d;
 const squareAt=squares.find(([a,b])=>d===b&&abs(s-a)<44);
 if(squareAt){if(s===squareAt[0])square(s,d);return}
 if(old(s)){
  const temple=shrines.find(([m,b])=>d===b&&abs(s-m)<32);
  if(temple){
   if(s===temple[0])shrine(s,d);
   return
  }
  if(d<0&&s>2010&&s<2122||k%13===0){
   const garden=pen(stand(s,rim(s,d,13),.24));
   garden.box(0,.35,1,14,.7,1,0x474057);
   for(const x of [-5,5])lantern(garden,x,1.35,1,.46,gold);
   if(k%2===0)azure.bench(pen(stand(s,rim(s,d,11.4),.24)));
   return
  }
  teaHouse(s,d);return
 }
 if(abs(s-crossing)<78||abs(s-7850)<36)return;
 if(s<end-500&&k%11<2||s>8&&s<72&&d===1||d<0&&abs(s-510)<60){
  const p=pen(stand(s,rim(s,d,15),.24));
  p.box(0,.35,1,13,.7,3,ink);p.box(0,.66,-.52,13,.09,.08,0xffcf87,lit);
  if(k%2)metro.lightTree(p,k);
  else for(const x of [-4,0,4])p.put('bud',x,1.1,1,1.8,1,1.3,0x43715d,surface.tuft);
  azure.bench(pen(stand(s,rim(s,d,11.6),.24)));
  if(k%2)metro.rainy(pen(stand(s+4,rim(s+4,d,12),.23)),k);
  return
 }
 if(s>=arcade&&s<end-500&&k%3===0){gameHall(s,d,k);return}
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
 if(electric){
  for(let i=-1;i<=1;i++)metro.screen(p,i===0?1:6+(i>0),15*i-7.3,15*i+7.3,6,21,-.6,i===0?ice:c,2)
 }else metro.screen(p,2,-22,22,6,18,-.6,c,4);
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
// The station square. From the avenue the four corners frame the tower.
// The opposite bank has two different video walls above the shop windows.
function stationCorner(s,d,j){
 const w=j>0?20:15,p=pen(stand(s+j*57,d*32,.23,-d*j*.68)),c=d<0?ice:pink;
 const line=azure.rounded(-w,0,w,29,5),h=j<0?42:d<0?62:49;
 glass(p,line,-5,h,d>0?3:1,line,true);p.lid(line,h,ink);
 for(let y=5;y<h;y+=5)p.ledge(line,y,.35,.3,0x8997b1);
 for(const y of [5,7,h-1])p.ledge(line,y,.23,.4,c,lit);
 for(let i=-4;i<=4;i++){
  p.box(i*3,2.4,-.33,2.8,4.4,.15,i%3?0xffbe72:0x84b9ee,lit);
  p.box(i*3,2.1,-.48,2.26,3.8,.18,0x263957);
  p.box(i*3,1.9,-.6,.12,3.8,.13,ink)
 }
 p.box(0,5.9,-.63,2*w-3,2.17,.54,ink);
 poster(p,d<0?17:21,0,5.9,-.95,17,2);
 const top=d<0?33:36,show=j<0?(d<0?5:2):(d<0?0:8);
 metro.screen(p,show,-w+4,w-4,7.5,top,-.6,c,2.8);
 if(j>0){
  for(const a of [-1,1]){
   const x=a*(w-1.6);
   p.box(x,21,-.5,4,32,.8,ink);
   for(let i=0;i<2;i++)poster(p,(i*5+d*3+a+16)%16,x,13.6+i*15,-.94,3.65,14.4)
  }
  metro.screen(p,d<0?2:1,-16,16,top+1,h-2,-.6,gold,2);
  // A second row of slender signboards faces down the avenue.
  const blades=pen(across(s+77));
  for(let i=0;i<3;i++){
   const x=-d*(12.5+i*4.2),y=15+i*8;
   blades.box(x,y/2,1.1,.42,y,1.6,ink);
   blades.box(x,y,0,4.1,19,1,ink);poster(blades,[0,14,6,9,1,11][i+(d<0?0:3)],x,y,-.55,3.95,18.8)
  }
 }
}
// A taxi queue behind the stop line on each of the two cross streets.
function cab(p,x,z,k){
 const c=[0xffb32e,0x195950,0xececdf,0x312c4b][k%4];
 p.box(x,.65,z,2.04,.84,4.6,c);p.box(x,1.29,z+.16,1.86,.68,2.65,0x151932);
 p.box(x,1.65,z+.16,1.9,.13,2.68,c);p.box(x,1.84,z,.76,.26,.38,0xffdb76,lit);
 for(const d of [-1,1]){
  p.box(x+.74*d,.76,z-2.31,.45,.26,.08,0xffe6bb,lit);
  p.box(x+.99*d,.92,z,.07,.17,4.4,0xfff0cf);
  for(const q of [-1,1])p.put('post',x+.94*d,.35,z+q*1.52,.38,.24,.38,ink,surface.plain,0,0,PI/2)
 }
}
// One long diagonal like the crossing outside the station, a narrower
// diagonal through it and four crosswalks connecting the corners.
function scramble(s){
 const w=half(s),paint=0x959dac;
 for(const d of [-1,1]){
  const p=pen(stand(s,d*w)),h=s+d*(squareHalf-5);
  p.box(0,-.16,52,2*squareHalf,.32,104,0x464561,surface.asphalt);
  for(let i=-8;i<=8;i++)stripe(h-4.5,h+4.5,i*1.56-.42,i*1.56+.42,.04,0xdcdbe8);
  for(let i=-16;i<=16;i++)p.box(i*1.52,.026,16,.91,.036,8,paint,lit);
  // Keep the main diagonal continuous through the centre of the X.
  const atStripe=(x,z)=>[s+(x+z)*.71,d*(x-z)*.71];
  for(let i=-22;i<=22;i++){
   if(d>0&&abs(i)<5)continue;
   const a=i*1.36,b=d<0?5.7:3.7;
   roadPaint(atStripe(a-.36,-b),atStripe(a+.36,-b),atStripe(a+.36,b),atStripe(a-.36,b),.055,0xdcdbe8)
  }
  // Taxi lanes, island markings and a yellow kerb turning both corners.
  for(let i=-4;i<=4;i++)for(let n=0;n<10;n++)p.box(i*5,.026,25+8*n,.16,.03,i?4:8,i?paint:gold);
  p.box(0,.026,21,42,.03,.48,paint);
  for(let i=0;i<4;i++)for(let n=0;n<3;n++)cab(p,2.57+i*5,25+n*6+dice(i,d),i+n);
  for(const j of [-1,1]){
   stationCorner(s,d,j);
   p.box(j*(squareHalf+1),.232,9,.55,.04,16,gold,lit);
   p.box(j*(squareHalf+12),.232,1.3,22,.04,.55,gold,lit);
   // Green across the race route, red toward the waiting traffic.
   const x=j*(squareHalf+.65);
   p.box(x,3.75,.72,.24,7.5,.24,ink);p.box(x,7.4,-2,.25,.3,6,ink);
   p.box(x,6.8,-3.85,.72,1.24,3.4,ink);p.box(x,6.3,2,3.4,1.24,.72,ink);
   for(let k=-1;k<=1;k++){
    p.put('post',x-.39*d,6.8,-3.85+k,.42,.12,.42,k===-1?0x34ffc0:0x363043,k===-1?lit:solid,0,0,PI/2);
    p.put('post',x+k,6.3,2.42,.42,.12,.42,k===1?red:0x363043,k===1?lit:solid,0,PI/2)
   }
  }
  // Short, spaced race barriers. Keep the whole racing surface clear.
  for(let i=-4;i<4;i++){
   const x=(i+.5)*8.9;
   p.box(x,.5,1.2,4.6,1,.6,ink);
   for(let k=-2;k<=2;k++)p.box(x+k*.83,.6,.87,.82,.8,.07,k%2?0xa4a4b2:0xd31319,lit,0,0,.26);
   for(const a of [-1,1])p.box(x+a*2,1.15,1.2,.23,.25,.23,gold,lit)
  }
 }
}
// People cross the side streets and gather at the lights. Only the original
// walker from traffic.js enters the racing lanes.
function commuters(){
 const people=Array.from({length:8},()=>[]);
 for(const d of [-1,1])for(const j of [-1,1]){
  for(let i=0;i<90;i++){
   const k=i+j*97,r=i%9,t=floor(i/9),s=crossing+j*(squareHalf+2+t*1.75+dice(k,1));
   people[floor(8*dice(k,d))].push(stand(s,d*(9.9+r*1.44+dice(k)),.24,dice(k,2)*2-1,.88+.24*dice(k,7)))
  }
  // Streams on the diagonal stop at the barriers.
  for(let i=0;i<30;i++){
   const k=i+d*23+j*52,x=11+i%6*1.52+dice(k,1);
   const s=crossing+j*(x+(floor(i/6)-2)*1.8+dice(k,2));
   people[floor(8*dice(k,3))].push(stand(s,d*x,0,-j*d*.78,.9+.2*dice(k,4)))
  }
  for(let i=0;i<90;i++){
   const k=i+d*113,a=i<40,x=a?20.7+i%5*1.5:10.8+i%10*1.52;
   const s=crossing+j*(a?2+floor(i/5)*3.1:26+floor((i-40)/10)*1.95);
   people[floor(8*dice(k,j))].push(stand(s+dice(k),d*(x+dice(k,2)),0,a?PI/2*d*j:j<0?PI:0,.9+.2*dice(k,7)))
  }
 }
 walkers(people)
}
function shoppers(){
 const people=Array.from({length:8},()=>[]);
 for(const d of [-1,1])for(let a=28;a<market-30;a+=16){
  const n=1+floor(5*dice(a,d));
  for(let i=0;i<n;i++){
   const k=a+i+7*d,s=a+2*i+dice(k,1);
   if(abs(s-crossing)<58||forkAt(s,d))continue;
   const lane=dice(k,2),angle=(lane<.5?-1:1)*PI/2;
   people[floor(8*dice(k,3))].push(stand(s,rim(s,d,9.3+1.65*lane),.24,angle,.88+.24*dice(k,4)))
  }
 }
 walkers(people)
}
function walkers(people){
 people.forEach((list,k)=>plant(k<5?azure.passer:metro.rainy,list,{k,key:'commuters',small:true,reach:1,code:`
  float pace=t*5.+float(gl_InstanceID);
  transformed.y+=.045*abs(sin(pace));
  float leg=1.-smoothstep(.0,.9,position.y),arm=smoothstep(.17,.21,abs(position.x))*(1.-smoothstep(.8,1.4,position.y))*step(.7,position.y);
  transformed.z+=.6*sin(.21*pace)+clamp(position.x*14.,-1.,1.)*sin(pace)*(.24*leg-.15*arm);`}))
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
  band(9.5,34,.23,.22,old(s)?0xa08890:0x6a6a84,old(s)?surface.ashlar:surface.concrete);
  if(s%16===0&&abs(s-7850)>17&&s<end+192)frontage(s,d);
  if(c&&!nearZebra(s)&&s%8===4){
   box(s,edge(s,7.85),.79,.16,1.15,.16,ink);box(s,edge(s,7.85),1.25,.18,.16,.18,old(s)?gold:c,lit)
  }
 }
 if(c&&!nearZebra(s)&&s%32===0){
  if(old(s))andon(pen(stand(s,x,.2)));else box(s,x,4,.13,6.65,.15,c,lit);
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
 p.box(0,11,0,9.4,9.4,.7,ink);metro.screen(p,s===7950?7:6,-4.5,4.5,6.5,15.5,-.4,pink)
}
// Grandstands face the road. A wave of raised light sticks travels along
// each side of the final straight.
function supporters(p,k){
 const c=palette[k];p.sculpt('fan2',[0xf5c299,[ink,0x5a3a24,0x2a2028][k%3],c,[0x34405a,0x3a3040,0x2c3648][k%3],0xe4dccc,c]);p.box(-.37,2.24,-.06,.07,.66,.07,c,lit,0,0,.14)
}
function festival(){
 const seats=[[],[],[]];
 for(let s=end-500;s<end;s+=2)for(const d of [-1,1]){
  for(let i=0;i<2;i++){
   const k=dice(s,i+d*3),x=s+.45+i+.46*k;
   seats[floor(k*3)].push(stand(x,rim(x,d,9.4+1.35*i),.6+.7*i,k*.7-.35,.88+.24*dice(s,d)))
  }
 }
 seats.forEach((list,k)=>plant(supporters,list,{k,key:'fans',small:true,reach:.5,code:`
  float wave=sin(4.5*clock+float(gl_InstanceID)*.65);
  transformed.y+=max(0.,wave)*.13*smoothstep(.3,1.,position.y);
  transformed.x+=.26*wave*smoothstep(1.3,2.,position.y);`}));
 for(const [s,h,k] of [[8910,6,.22],[9094,5,.24],[end+125,4,.32]]){
  azure.fireworks(across(s,h).scale(V(k,k*.8,k)),s*.01)
 }
}
function finishArch(){
 const p=pen(across(end)),w=half(end)+5.6;
 for(const d of [-1,1]){
  const c=d<0?pink:ice;
  p.box(w*d,7.8,0,4.4,16,5.5,ink);
  for(let i=0;i<3;i++)p.box((w-1.6+i*1.6)*d,7.6,-2.8,.47,15,.22,i===1?gold:c,lit);
  metro.screen(p,4,d*w-1.6,d*w+1.6,1,13,-3.1,c);
  for(let j=0;j<3;j++){
   const r=w+j*1.1,f=t=>[d*r*cos(t),11+r*.68*sin(t),-2+j*1.8];
   for(let i=0;i<16;i++)metro.rod(p,f(i*PI/32),f((i+1)*PI/32),.68,j===1?gold:c,lit)
  }
  for(let i=0;i<4;i++)for(let j=0;j<6;j++)
   p.box(d*(7.5+i),6+j,-3.04,1,1,.32,(i+j)%2?ink:0xfff1de,lit);
  for(const y of [2,12,16])flare(group,p.q(w*d,y,-3.5),9,c,1)
 }
 p.box(0,9,0,24,7,5.8,ink);
 quad(finish,at(end-3,-9,5.4),at(end-3,9,5.4),at(end-3,9,12.4),at(end-3,-9,12.4),0xffffff);
 for(const y of [5.3,12.5])p.box(0,y,-3.25,24,.28,.3,gold,lit);
 poster(p,22,0,14.4,-1.7,18,2.25)
}
function build(s){
 if(s===end)finishArch();
 // Glazed pedestrian links over the department stores. The trusses have
 // their own internal lighting and the windows reveal silhouettes in transit.
 if([594,1206,1506].includes(s)){
  const p=pen(across(s));
  for(const y of [8.6,13])p.box(0,y,0,34,.55,4.6,ink);
  for(const y of [8.3,13.3])p.box(0,y,-2.36,34,.15,.25,s===1206?pink:ice,lit);
  p.box(0,10.8,.7,34,4,.28,0x356696,lit);
  for(let i=-6;i<=6;i++){
   const x=i*2.35;
   p.box(x,10.8,-2.3,.16,4.5,.16,ink);
   metro.rod(p,[x,9,-2.3],[x+2.35,12.76,-2.3],.15,ink);
   if(dice(s,i)>.4){
    p.box(x+.7,9.55,-.4,.51,1.39,.28,ink);
    p.put('bud',x+.7,10.43,-.4,.25,.28,.26,ink)
   }
  }
 }
 // Paper carp strung over the river market, their tails split into fins.
 if([2150,2206,2262,2822,2878].includes(s))festoon(s,9.3,1.4,6,(p,[x,y],b,i)=>{
  const c=[red,ice,gold][i%3],v=(a,h,z=0)=>[x+.45+a,y-h,z+.19*h];
  p.face(v(-.41,0),v(.41,0),v(.65,1.1),v(-.65,1.1),c,lit);
  p.face(v(-.65,1.1),v(.65,1.1),v(.29,2.38),v(-.29,2.38),c);
  for(const d of [-1,1])p.face(v(0,2.38),v(d*.29,2.38),v(d*.72,3.3),v(0,2.79),c,lit);
  p.put('dot',x+.37,y-.56,-.08,.32,.32,.1,0xfff9dd,lit);
  p.put('dot',x+.37,y-.56,-.17,.17,.17,.1,ink)
 });
 // The exposed Skyway has a banked wind screen with a travelling edge.
 if(s>=4540&&s<5040)for(const d of [-1,1]){
  const edge=(t,h)=>at(t,d*(9.04+out(t,d)+h*.17),h),h=t=>1.9+1.35*cos((t-4540)*.05+d);
  const a=h(s),b=h(s+2);
  if(s%6===0)box(s,rim(s,d,9.04+a*.085),a/2,.12,a,.18,0x394780,solid,0,-.17*d);
  quad(pulse(2+(s-4540)*.083),edge(s,a),edge(s+2,b),edge(s+2,b+.16),edge(s,a+.16),d<0?ice:violet)
 }
 // The lights chase the car through the spectrum, doubling back after gold.
 // Build the ledge with the road so it follows the bank right up to the fork.
 if(s>=7974&&s<8172)for(const d of [-1,1])if(!forkAt(s,d)){
  const x=rim(s,d,7.45),z=rim(s+2,d,7.45);
  strip(s,s+2,x,x,.23,ink,.57,solid,z,z);
  strip(s,s+2,x,x+d*.08,.76,d<0?0xc9286c:0x26a6db,.57,pulse(2+(s-7974)*.14),z,z+d*.08)
 }
 if(s>=7974&&s<=8154&&s%18===0){
  const n=(s-7974)/18,p=pen(across(s)),c=spectrum[n];
  p.box(0,10.72,0,20,.42,.68,ink);
  // Local x points left. Cantilever from the opposite pavement at a fork.
  for(const d of [-1,1])if(!forkAt(s,-d)){
   p.box(d*9.7,5.25,0,.42,10.5,.62,ink);
   p.box(d*9.7,5.25,-.33,.23,10.5,.07,c,pulse(2+n*.48));
   metro.rod(p,[d*9.7,7.6,.5],[d*6.4,10.72,.5],.32,ink)
  }
  for(let i=-9;i<=9;i++){
   const h=1+floor(3*(.5+.5*cos(i*.7+n*.74)));
   for(let j=0;j<h;j++)p.box(i*1.03,10.07-.69*j,0,.91,.58,.55,c,pulse(2+abs(i)*.45+n*.48))
  }
 }
 if(s>=end-500&&s<end)for(const d of [-1,1]){
  const l=rim(s,d,9.5),c=d<0?pink:ice;
  box(s+1,l,.27,2.2,.65,2.18,ink);
  box(s+1,l+1.4*d,.66,1.45,1.31,2.18,ink);
  box(s+1,l-d,1,.28,1.22,2.18,ink);
  box(s+1,l-1.17*d,1.5,.1,.15,2.18,c,lit)
 }
 if([7296,7950,8390].includes(s))marquee(s);
 if(s>=end-500&&s<end-120&&s%48===0){
  const p=pen(across(s)),w=half(s)+3,c=[ice,violet,pink][s/24%3];
  for(const d of [-1,1]){
   metro.rod(p,[d*w,8.5,0],[0,11.3,1.7],.23,c,lit);
   p.box(d*w,4.3,0,.21,8.6,.21,c,lit)
  }
 }
 if([76,390,736,1760,3330,7180,7780].includes(s)){
  const p=pen(across(s)),w=half(s)+2.4;
  for(const d of [-1,1]){
   p.box(d*w,5,0,.56,10,.55,ink);p.box(d*w,5,-.32,.19,9,.07,d<0?pink:ice,lit)
  }
  p.box(0,9.5,0,w*2+.6,2.85,.72,ink);
  poster(p,s===76?16:s===390?17:s===1760?18:s===3330?20:s===7180?19:23,0,9.5,-.39,w*2.02,2.56)
 }
 if([1848,2130,2420,2692,3012,3030,3048].includes(s))gate(s,s===1848?1.18:1);
 if(old(s)&&s%28===0&&s<3310&&(s<1930||s>2150)&&!forkAt(s,1)){
  const p=pen(across(s)),f=x=>[x,6.9+.023*x*x,0];
  for(let i=-5;i<5;i++){
   const x=i*1.6;metro.rod(p,f(x),f(x+1.6),.045,ink);
   if(i>-5)lantern(p,x,f(x)[1]-.44,0,.46,i%4?red:gold)
  }
 }
 // The cross streets at the stations, with signals on both approaches.
 if(s===crossing)scramble(s);
 if(s===7850)for(const d of [-1,1]){
  for(const j of [-1,1]){
   const p=pen(stand(s+j*29,rim(s,d,22),.23,-d*j*.65),j+4);
   const line=azure.rounded(-11,0,11,24,4),h=j>0?51:31;
   glass(p,line,-5,h,j<0?4:1,line,true);p.lid(line,h,ink);
   for(let y=5;y<h;y+=8)p.ledge(line,y,.26,.23,violet,lit);
   metro.screen(p,6,-10,10,6,23,-.5,violet,2.4);
   poster(p,j>0?19:(d<0?21:23),0,4,-.92,16,2)
  }
  const p=pen(stand(s,rim(s,d,9.5),.22));
  p.box(0,-.15,42,33,.31,84,0x484257);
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
  block(stand(s,l,-o.y),k,w,b,h,row>=2)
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
 const p=pen(stand(2090,-29,-1.1,0,1.3)),W=surface.wood,lac=0xc0301a,dark=0x4a1712,tile=0x3c4058,stone=surface.ashlar;
 p.box(0,-4,0,26,11,26,0x8a8690,stone);p.box(0,1.42,0,27,.3,27,0xaaa4ac,stone);
 for(let i=0;i<5;i++){
  const w=12-i*1.22,h=w*.6,y=i*7.5+1.5,bay=h*.64;p.box(0,y+3.6,0,2*h-.3,7.2,2*h-.3,dark,W);
  for(let j=0;j<4;j++){
   const q=pen(p.m.clone().multiply(new T.Matrix4().makeRotationY(j*PI/2)));
   for(let n=-1;n<=1;n++)q.opening(glazed(26,0xffb45c),i*12+j*3+n+1,[(n-.5)*bay+.2,-h+.05],[(n+.5)*bay-.2,-h+.05],y+(i?.9:.35),y+4);
   for(const x of [-1.5,-.5,.5,1.5])q.box(x*bay,y+2.6,-h-.04,.44,5.2,.46,lac);
   for(const u of [i?.6:.15,4.25])q.box(0,y+u,-h,2*h,.48,.42,lac);
   for(let n=-4;n<=4;n++){q.box(n*h*.235,y+4.72,-h-.5,.36,.32,1.2,0xd9a24a);q.box(n*h*.235,y+5.02,-h-1,.95,.22,.5,0x9c2a1a)}
   if(i){q.box(0,y+.12,-h-.85,2*h+3.4,.24,1.8,dark,W);for(const u of [.68,1.2])q.box(0,y+u,-h-1.6,2*h+3.4,.1,.12,lac);for(let n=-6;n<=6;n++)q.box(n*(h+1.6)/6,y+.7,-h-1.6,.1,1.1,.1,lac)}
   // A roof that hangs in a curve and turns up at its corners; its underside catches the light.
   const at=(n,k)=>{const t=n/6,r=[1,.85,.69,.5][k]*w;return [r*t,y+5.2+[0,.8,1.95,3.9][k]+[1.6,.75,.2,0][k]*abs(t)**3,-r]},under=n=>{const [x,u,z]=at(n,0);return [x,u-.28,z]},wall=n=>[h*n/6,y+5.1,-h];
   for(let n=-6;n<6;n++){
    for(let k=0;k<3;k++)q.face(at(n,k),at(n+1,k),at(n+1,k+1),at(n,k+1),tile,surface.roof);
    q.face(under(n),under(n+1),at(n+1,0),at(n,0),0x2a2c40);q.face(under(n),under(n+1),wall(n+1),wall(n),0x8a3412,lit);metro.rod(q,under(n),under(n+1),.1,0xffc070,lit)
   }
   for(let k=0;k<3;k++)metro.rod(q,at(6,k),at(6,k+1),.42,0x2a2c40);const [x,u,z]=at(6,0);q.put('bud',x,u+.25,z,.3,.42,.3,gold);lantern(q,x*.97,u-1.05,z*.97,.42,red)
  }
 }
 p.put('post',0,45,0,.2,13,.2,0xd9a24a,lit);for(let j=0;j<9;j++)p.put('drum',0,41.5+j*.85,0,1.5-j*.12,.22,1.5-j*.12,0xd9a24a,lit);p.put('ball',0,51.8,0,.5,.8,.5,0xffd98a,lit)
}
// The express catches up, runs level for two bends and climbs into the
// overhead station. Distance keeps the pass in view even after a restart.
function railway(){
 const line=[],start=3480,stop=4296;
 const track=s=>ease(s,4100,4270);
 const rail=(v,x,y)=>V(v[0]+x*v[3],v[1]+y,v[2]+x*v[4]);
 for(let s=start;s<=stop;s+=4){
  const k=track(s),l=mix(-13.5,0,k),h=mix(6.6,15,k),q=at(s,l,h);
  line.push([q.x,q.y,q.z,cos(angles[s]),sin(angles[s])]);
  if(s>start){
   const a=line.at(-2),b=line.at(-1);
   for(const [x,y,z,c] of [[.5,0,.9,0x566796],[.52,.38,.54,ice],[-.5,0,.9,0x505878]])quad(c===ice?lit:solid,rail(a,x,y),rail(b,x,y),rail(b,x,z),rail(a,x,z),c)
  }
  if(s%40===0){
   const p=pen(across(s)),y=q.y-centers[s].y+1.1;
   for(const d of k>0?[-1,1]:[1]){
    p.box(d*17,y-39,0,1.3,78,1.4,0x3e4565);
    p.box(d*16.3,y-4,0,.13,7,.2,ice,lit)
   }
   p.box(k?0:15,y,0,k?35:6,1,1.2,0x66678a)
  }
 }
 metro.skytrain(line,4,()=>run.s-start-70+57*ease(run.s,3450,3700)+122*ease(run.s,4040,4280));
 for(const s of [start,stop]){
  const p=pen(across(s)),x=s===start?13.5:0,y=s===start?6:14;
  p.box(x,y,0,s===start?8:27,7,30,ink);
  if(s===stop)poster(p,21,0,y,-15.08,24,3);
  for(const h of [-3,3])p.box(x,y+h,-15.2,s===start?8:27,.21,.3,ice,lit)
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
   quad(pulse(2+(s-5580)*.045),p(s,a),p(s+4,b),p(s+4,b+.52),p(s,a+.52),colours[k]);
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
  block(o,k,w,b,h,row>=2)
 }
}
// Wrap each floor stack between two outlines. A narrow top tapers the
// tower, a turn between levels twists it. Small punched openings, vertical fins, sliding
// doors, full-height glass, strips of light, a steel grid, pairs of windows and broad
// loft panes (FRONTS in materials.js).
const stone=[0x59647c,0x7f7a78,0x444c66,0x8c8a98,0x3b4762,0x6c6068,0xa09a94,0x525e70];
function glass(p,line,lo,hi,k,cap=line){
 const style=k%8,unit=[2.5,1.6,4.4,2.4,3.8,2,2.9,5][style],floors=max(1,Math.round((hi-lo)/(style===1?6.6:3.7))),col=glazed(style+1,stone[floor(8*dice(k,31))]);
 for(let i=0;i<line.length;i++){
  const n=(i+1)%line.length,[x,z]=line[i],[X,Z]=line[n],from=30*floor(24*dice(k,i)),wide=max(1,Math.round(Math.hypot(X-x,Z-z)/unit));
  for(const j of [0,1,2,2,3,0]){
   const end=j===1||j===2,top=j>=2,[u,v]=(top?cap:line)[end?n:i];
   emit(facade,p.q(u,top?hi:lo,v),col,2.6*(from+(end?wide:0)),top?3.8*floors:0)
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
const windowLight=k=>[0x86cfff,0xffb871,0x78edff,0xd18aff,0xff588c,0xffcc88][floor(6*dice(k,11))];
function block(frame,k,w,b,h,distant=false){
 const p=pen(frame),kind=floor(8*dice(k,9)),a=w/2,r=b/2;
 const light=windowLight(k);
 const base=oblong(-a,-r,a,r),scale=(line,f)=>line.map(([x,z])=>[f*x,f*z]);
 // Keep the window pattern for each building, varying the lit rooms even on identical floors.
 const wrap=(line,lo,hi,style=floor(8*dice(k,19)),cap=line)=>glass(p,line,lo,hi,8*k+style,cap);
 if(kind===0||kind===1){
  // Round residential towers and elliptical hotels with projecting balconies.
  const line=azure.oval(0,0,a,r,10),lip=scale(line,1.06);
  wrap(line,-9,h,kind?2:6);p.lid(line,h,ink);
  // Group floors into sky lobbies on distant blocks. Individual
  // overhangs down to the pavement disappear behind the nearer skyline.
  if(distant){
   if(h>75)balcony(p,lip,h*.68,1.6,light,lit);
   if(h>150)balcony(p,lip,h*.65,2.4,ink)
  }else for(let y=h-5;y>0;y-=kind?12:8)balcony(p,lip,y,1.05,0x60627a);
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
// A loaded freighter, bow to local +X. The bridge and navigation lights
// travel with the hull, even in the reflection.
function freighter(p){
 const deck=[[-59,-10],[43,-10],[62,0],[43,10],[-59,10]];
 p.slope(deck,-2,deck,6,0x243761);p.lid(deck,6,0x424666);
 p.ledge(deck,1.3,1,.1,0xc83527);p.ledge(deck,5.7,.32,.2,gold,lit);
 for(let i=0;i<7;i++)for(let j=-1;j<=1;j++)for(let h=0;h<3+floor(3*dice(i,j));h++){
  const c=[0xb94536,0x338996,0xe3983c,0x685baa,0xf5dbc3][floor(5*dice(10+i*4+h,j))];
  p.box(i*12-31,7.6+h*3.2,j*5.7,11.75,3.06,5.5,c);
  if(j&&h===2)p.box(i*12-31,15.4,j*8.52,10.6,.37,.22,gold,lit)
 }
 p.box(-48,13,0,13,15,16,0xf4eee2);p.box(-48,21,0,16,4,21,ink);
 p.box(-48,21,0,16.3,1.6,21.3,0xffe6a3,lit);
 p.box(-50,26,0,.8,8,.8,0xa9bacd);p.box(-50,30,0,1.1,1,1.1,red,lit);
 for(const x of [-13,23]){
  p.box(x,25,0,2,9,2,0xef9158);
  metro.rod(p,[x,29,0],[x+19,22,0],1.3,0xff9833,lit);
  metro.rod(p,[x,22,0],[x+19,22,0],.83,gold,lit);
  p.box(x,30,0,1,1,1,red,lit)
 }
 for(const d of [-1,1]){
  p.box(-45,24,d*9,2,1.2,1.2,d<0?red:0x30ffaa,lit);
  for(let i=-5;i<5;i++)p.box(i*10,7,d*9,.7,1,.7,0xffcc88,lit)
 }
}
function ferry(p,k){
 metro.moored(p,k);
 for(const d of [-1,1])metro.rod(p,[0,1.6,d*5.8],[0,16,-.8],.19,k?ice:gold,lit)
}
function shipping(){
 metro.liner(pen(quay(237,235,-8,-PI*.41)));
 plant(freighter,[quay(-201,288,-8),quay(178,392,-8,PI),quay(-182,-151,-8,PI)],
  {key:'freight',reach:90,code:'transformed.x+=85.*sin(t*.084);transformed.y+=.21*sin(t);'});
 for(const d of [-1,1])plant(ferry,Array.from({length:9},(_,i)=>
  quay(d*(75+56*dice(i,d)+(i>6&&d<0?144:0)),-422+i*110,-8,d*PI/2).scale(V(1.6,1.6,1.6))),
  {k:d+1,key:'ferry',reach:45,code:'transformed.xy=rot(.06*sin(t))*transformed.xy;transformed.z+=23.*sin(t*.22);transformed.y+=.24*sin(t*1.35);'});
}
// Broken columns of window light on the waves, also on levels without
// a mirror pass. Each begins under the tower that supplies its colour.
function reflections(){
 const m=new T.ShaderMaterial({...added,side:T.DoubleSide,vertexColors:true,polygonOffset:true,polygonOffsetUnits:-2,
  vertexShader:`varying vec2 q;varying vec3 tint;void main(){
   q=uv;tint=color;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
  }`,
  fragmentShader:`#include <air>
   varying vec2 q;varying vec3 tint;
   void main(){
    // At the edge of the quad multisampling can take q.y below 0, where a root is
    // no number. One such pixel in the mirror blackened a whole stretch of wet road.
    float wave=q.y*87.+airState.z*1.8,side=q.x-.5+.13*sin(wave*2.7)+.09*sin(wave*1.5);
    float intensity=.18+.82*pow(.5+.5*sin(wave+sin(wave*3.4)+side*4.),2.);
    gl_FragColor=vec4(tint,intensity*(1.-smoothstep(.0,.52,abs(side)))*sqrt(max(q.y,0.))*.86);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const p=pen(quay(0,0,-7.95));
 for(let i=-32;i<=32;i++){
  const x=i*54+9*dice(850+i),z=farBank-15;
  if(abs(x)<65)continue;
  const w=16+12*dice(i,3),length=420+600*dice(i,4);
  quad(m,p.q(x-w,0,z-length),p.q(x+w,0,z-length),p.q(x+w,0,z),p.q(x-w,0,z),windowLight(850+i))
 }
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
 landmark('Station crowd',commuters,[0,580]);
 landmark('Shopping street',shoppers,[0,market+160]);
 landmark('Tokyo Tower',tower);
 landmark('Pagoda',pagoda);
 landmark('Rainbow Bridge',bridge);
 landmark('Riverside',waterfront);
 landmark('Quay expressways',boulevards,[1980,9600]);
 landmark('Broadcast tower',beacon);
 landmark('Bayside wheel',harbour);
 landmark('River traffic',shipping);
 landmark('Window light',reflections,[4500,7350]);
 landmark('Outer bridges',()=>{viaduct(-1010);viaduct(1260)});
 landmark('Skyway train',railway);
 landmark('Interchange',()=>{flyover(3960,16);flyover(4450,22);flyover(4510,13);flyover(4990,16)});
 landmark('Sakura',()=>{
  // Short groups keep trees behind the camera out of the shadow pass.
  for(let start=1814;start<3350;start+=400){
   const trees=[];
   for(let s=start;s<min(start+400,3350);s+=20)for(const d of [-1,1]){
    if(!forkAt(s,d)&&!(d<0&&s>=2000&&s<=2100))trees.push(stand(s,rim(s,d,11.25),.25,dice(s,d)*6,1.18+.48*dice(s,3)))
   }
   plant(metro.blossom,trees,{k:floor(start/400),tree:true})
  }
 });
 landmark('Festival',festival,[8380,1e9])
}
})();
