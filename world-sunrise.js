'use strict';
// Sunrise Pass: down into Red Canyon, through a sandstorm and Mist Valley, over
// the ridge to Azure Coast, along the boulevard of Azure City and round the
// lighthouse to the finish, where the sun comes up from the sea.
(()=>{
const ease=(s,a,b)=>{const t=clamp((s-a)/(b-a));return t*t*(3-2*t)};
// Fixed dice for the rocks: 0 to 1.
const {dice}=azure;
// The road's y at places along the way, with a smooth line in between that has no
// tops or dips of its own.
const heights=[[-45,93],[0,89.5],[300,64],[500,46],[700,27],[880,12],[1000,9],[1250,10],[1500,13],[1900,22],[2250,27],
 [2500,29],[2720,29],[2860,21],[3000,26],[3140,35],[3290,36],[3440,27],[3600,33],[3790,27],[3950,32],[4080,28],[4200,35],
 [4400,31],[4450,34],[4640,61],[4780,83],[4870,95],[4905,97],[4940,95],[5010,85],[5200,64],[5460,57],[5700,51],[5880,48],[6100,44],[6500,40],
 [6690,28],[6860,18],[6960,13],[7080,2.5],[7200,-2.6],[8250,-2.6],[8500,9],[8700,24],[8900,39],[9010,44],[9050,44],[9120,38],
 [9240,18],[9330,5],[9400,2],[9700,2]];
function height(s){
 const n=heights.length,j=clamp(heights.findIndex(([x])=>x>s),1,n-1);
 const [[x0,a],[x1,b]]=[heights[j-1],heights[j]],w=x1-x0;
 const fall=i=>(heights[i+1][1]-heights[i][1])/(heights[i+1][0]-heights[i][0]);
 const way=i=>{if(i<1||i>n-2)return 0;const p=fall(i-1),q=fall(i);return p*q>0?2*p*q/(p+q):0};
 const t=clamp((s-x0)/w);
 return a+(b-a)*t*t*(3-2*t)+w*t*(1-t)*(way(j-1)*(1-t)-way(j)*t)
}
// The land across the road at places along the way: [s, left, right, rough left,
// rough right]. Left and right are the heights at distances from the road, by
// turns, with straight slopes in between; rough is how high the mountains rise on
// top, far from the road. The road cuts into this land or lies on a bank.
const across=[
 // The rim of the canyon on the left, then its floor with high walls on both sides.
 [0,[15,89,30,40,52,6,250,2,300,40,350,84,900,96],[16,90,60,95,420,99,560,150,900,160],10,26],
 [300,[17,61,40,12,70,3,230,1,290,45,340,88,900,98],[17,63,40,90,140,95,420,99,900,150],10,26],
 [500,[16,43,38,8,62,2,210,1,260,50,300,90,900,98],[17,45,44,90,150,97,900,130],10,26],
 [700,[22,24,44,3,170,1,215,52,250,92,900,99],[20,26,50,60,66,94,900,120],10,26],
 [880,[26,11,46,5,96,4,124,60,146,94,900,99],[24,12,46,52,60,95,900,110],10,20],
 // The narrow part with the arch.
 [1000,[17,10,30,46,40,92,900,99],[17,10,30,48,41,94,900,105],10,20],
 [1110,[30,10,54,50,72,95,900,99],[32,10,58,56,76,94,900,105],10,20],
 // It opens into a wide valley with the train across.
 [1280,[90,9,150,14,186,64,214,92,900,99],[96,10,132,60,160,90,900,100],10,20],
 [1560,[130,13,170,60,196,88,900,95],[110,14,150,60,176,86,900,96],10,20],
 [1820,[170,20,260,54,330,72,900,80],[130,21,220,60,280,80,900,92],16,30],
 // The plain of the sandstorm, up to the mountains with the tunnel.
 [2050,[220,25,600,40,1200,60],[200,26,500,46,1200,70],40,40],
 [2380,[80,29,200,56,420,110,900,130],[70,30,180,58,400,120,900,140],70,70],
 [2560,[40,60,120,96,400,150],[40,60,120,96,400,150],110,110],
 // Mist Valley: a cliff on the left, woods and a lake on the right.
 [2750,[44,28,84,58,150,130,420,180],[44,27,120,48,220,100,500,160],110,120],
 [2870,[50,20,84,38,120,118,420,185],[60,18,150,30,260,90,500,160],110,120],
 [3010,[44,27,70,46,100,122,420,190],[60,22,170,18,320,60,560,150],110,120],
 [3220,[52,34,60,60,70,146,420,205],[70,30,170,12,360,20,560,140],90,120],
 [3460,[40,28,80,58,130,128,420,190],[36,24,90,2,140,-13,420,-15,520,20,760,130],110,130],
 [3800,[34,29,84,52,170,120,420,180],[44,24,110,4,150,-10,340,-12,440,24,760,150],110,130],
 [4060,[50,26,150,50,320,120,600,150],[60,27,160,60,320,130,700,170],80,130],
 // The ridge: its flank, the pass, and the slope to the sea.
 [4320,[30,30,120,18,300,30,480,20,800,-24],[30,36,90,84,200,140,600,190],20,120],
 [4620,[18,63,70,44,160,60,300,60,480,-14,800,-40],[17,66,60,112,160,168,600,210],20,120],
 [4780,[17,86,44,106,100,104,190,60,360,-20,700,-40],[17,88,50,128,160,180,600,220],10,120],
 [4900,[17,95,32,86,84,52,180,8,250,-18,700,-40],[18,98,60,97,110,120,180,186,600,230],0,110],
 [5010,[15,79,40,48,100,4,160,-16,600,-40],[18,84,42,74,90,76,160,140,600,230],0,110],
 // The village above its harbour, then cliffs.
 [5200,[20,61,64,34,94,-5.2,146,-5.8,153,-16,600,-40],[24,65,44,72,80,96,150,142,600,220],0,110],
 [5440,[22,57,60,22,90,-5.2,146,-5.8,153,-16,600,-40],[22,60,60,92,150,150,600,220],0,110],
 [5600,[15,53,30,12,46,-13,600,-40],[16,56,42,94,130,140,600,210],0,110],
 [5920,[15,47,30,8,46,-14,600,-40],[16,48,42,45,66,88,130,140,600,210],0,110],
 [6480,[15,40,32,6,48,-14,600,-40],[16,42,46,72,140,120,600,200],0,110],
 // Terraces down to the bay of the city.
 [6640,[18,32,90,8,140,-2,180,-16,600,-40],[17,35,70,64,170,112,600,190],0,110],
 [6880,[18,17,60,2,100,-4,130,-16,600,-40],[18,20,80,36,240,84,600,180],0,110],
 // The boulevard: the beach and the harbour on the left (see cityLand), the city
 // on the right.
 [7060,[26,1,60,-6,110,-14,600,-40],[70,0,150,6,260,34,460,84,800,170],0,90],
 [8160,[26,-3,60,-6,110,-14,600,-40],[70,-2,150,4,240,30,400,70,800,150],0,90],
 // The cape: a headland over the tunnel, then a rock in the sea with the lighthouse.
 [8330,[30,14,60,20,130,2,170,-16,600,-40],[40,20,160,60,400,90,800,150],0,60],
 [8500,[16,11,34,-2,52,-16,600,-40],[20,13,90,30,190,10,240,-16,700,-40],0,0],
 [8700,[15,24,34,-1,50,-16,600,-40],[20,26,44,34,90,30,150,-4,180,-16,700,-40],0,0],
 [8860,[15,36,36,4,52,-16,600,-40],[17,37,36,34,80,14,120,-6,150,-16,700,-40],0,0],
 [9000,[14,43,34,6,52,-16,600,-40],[14,43,34,16,60,-4,84,-16,700,-40],0,0],
 [9200,[13,23,30,-6,46,-16,600,-40],[13,24,30,-4,50,-16,700,-40],0,0],
 [9330,[12,3,22,-10,34,-16,600,-40],[12,3,22,-10,34,-16,700,-40],0,0]
];
const along=(line,d)=>{let i=2;while(i<line.length-2&&line[i]<d)i+=2;return mix(line[i-1],line[i+1],clamp((d-line[i-2])/(line[i]-line[i-2])))};
// Valleys cut through that land: from l metres beside the road at s, in a compass
// direction (0 is -z, right is positive) over so many metres, half as wide as the
// next number says at the bottom, which runs from one height to the other. The
// sides rise by the last.
const cuts=()=>[
 [3215,-18,PI/2+.05,260,32,-14,-16,2.6],     // the gorge with the waterfall
 [4400,-40,-1.08,900,95,4,-40,.5],       // the gap with the first strip of sea
 [5790,-220,PI/2-.5,280,24,-16,-14,1.35],    // a cove with a beach
 [6930,-160,PI/2-.2,230,10,-14,2,1.1]        // the valley with the aqueduct
];
let ways;
function deepest(x,z){
 ways??=cuts().map(([s,l,way,len,...more])=>{const a=at(s,l);return [a.x,a.z,sin(way)*len,-cos(way)*len,len*len,...more]});
 let low=1e3;
 for(const [ax,az,qx,qz,q,wide,y,y2,rise] of ways){
  const t=clamp(((x-ax)*qx+(z-az)*qz)/q),d=Math.hypot(x-ax-t*qx,z-az-t*qz);
  low=min(low,mix(y,y2,t)+max(0,d-wide)*rise)
 }
 return low
}
// Where the road runs over a cut.
const bridges=[[3160,3270],[5720,5862],[6894,6968]],bridge=s=>within(bridges,s);
// The land with its road: y is the road's height, M the ridges of terrain.js.
function relief({s,z:way,d,side},y,M,x,z){
 let j=across.findIndex(([at])=>at>way);if(j<0)j=across.length-1;if(j<1)j=1;
 const [a,b]=[across[j-1],across[j]],t=terrain.smooth(a[0],b[0],way),k=side<0?1:2;
 // Walls and shores wander, more so further out, but not the cliff of the waterfall.
 const w=d+(15*sin(x*.021+2.1*sin(z*.013))+9*sin(z*.041-x*.03))*terrain.smooth(22,120,d)*(1-terrain.ramp(way,3140,3290,50));
 let h=mix(along(a[k],w),along(b[k],w),t)+mix(a[k+2],b[k+2],t)*(M-.3)*terrain.smooth(60,420,d);
 const edge=9.5+out(min(s,total+600),side),over=bridge(s);
 h=min(h,deepest(x,z));
 if(way>7030&&way<8300)h=mix(h,cityLand(way,d,side,y,h),terrain.ramp(way,7080,8262,20));
 // Banks and cuttings: at most this steep from the edge of the road.
 return over?min(h,y-6+2.6*max(0,d-24)):clamp(h,y+.23-2.6*max(0,d-edge),y+.23+2.8*max(0,d-edge))
}
// The boulevard lies level between the hotels and the promenade. Behind its
// balustrade the beach slopes into the sea and the harbour is deep.
const cityLand=(s,d,side,y,h)=>side>0?d<70?y+.2:max(h,y+.2):d<25.7?y+.2:s<7452?min(y-1.6,(d<74?beachAt(d):-8.9-(d-74)*.12)-.5):max(-14,h-20);
// Beside the road strips draw that land up to 47 m; terrain.js stays below them.
// Under the streets of the city it stays below them further out.
const land=(p,y,M,x,z)=>{const town=p.side>0&&p.s>cityFrom-20&&p.s<cityTo+20;return relief(p,y,M,x,z)-6*(1-terrain.smooth(town?165:44,town?185:60,p.d))};
const reliefAt=(x,z)=>{
 const p={...terrain.nearest(x,z)},y=mix(centers[p.s].y,centers[Math.round(p.z)].y,terrain.smooth(40,220,p.d));
 return relief(p,y,terrain.ridges(x,z),x,z)
};
// Heights above the road at s of the land l metres to the side.
const groundAt=(s,l)=>{const p=at(s,l);return reliefAt(p.x,p.z)-centers[floor(s)].y};
// One side of the land from its edge out, and a skirt below its far end.
const rows=[];
function row(s,d){
 const k=d<0?0:1,old=rows[k]?.find(r=>r.s===s);if(old)return old;
 const edge=9.5+out(s,d),quay=d<0&&s>=cityFrom&&s<=cityTo,points=(quay?[0,.1,.2,.399,.405,.55,.7,.85,1]:[0,.07,.17,.29,.42,.56,.7,.85,1]).map(f=>{const p=at(s,d*mix(edge,47,f));if(f)p.y=reliefAt(p.x,p.z);return p});
 points[0].y=at(s,d*edge,.23).y;points.push(points.at(-1).clone().add(V(0,-9,0)));
 const made={s,points};rows[k]=[rows[k]?.at(-1),made].filter(Boolean);return made
}
const strata=[0xb4512e,0xc8683c,0x9a4226,0xd68b58,0xa94a2a,0xdfa577];
// The colour and surface of the land at s: flat ground and bare rock.
const skin=(s,y)=>s<1950?[0xc48a5c,strata[floor(max(0,y+30)/8)%6],surface.sand]:s<2600?[0xcda06c,0xb87a50,surface.sand]:
 s<7030||s>8244?[colorsAt(s).land.soil[0],colorsAt(s).land.rock[0],surface.grass]:y<-3.6?[0xf3dfb2,0xd8c8aa,surface.sand]:[0xe2cfb0,0xd8c8aa,surface.plaster];
function side(s,d){
 if(bridge(s))return;
 const {points:a}=row(s,d),{points:b}=row(s+2,d);
 for(let i=0;i<9;i++){
  const wide=a[i].clone().setY(0).distanceTo(a[i+1].clone().setY(0)),steep=abs(a[i+1].y-a[i].y)>.75*wide;
  const [flat,rock,made]=skin(s,(a[i].y+a[i+1].y)/2);
  quad(steep?surface.rock:made,a[i],a[i+1],b[i+1],b[i],steep?rock:flat)
 }
 // The ends of the banks at a bridge.
 for(const e of [s,s+2])if(bridge(e)!==bridge(e-1)){const q=e===s?a:b;for(let i=0;i<8;i++)quad(surface.rock,q[i],q[i+1],q[i+1].clone().add(V(0,-14,0)),q[i].clone().add(V(0,-14,0)),0xa89a86)}
}

// The big things to see from afar, in simple shapes for now.
// A natural arch of red rock over the road.
function arch(s){
 const n=16,ring=(j,x,w,h,r)=>{const a=PI*j/n;return at(s+x+r*(dice(j,x)-.5),-(w+r*(dice(j,w)-.5))*cos(a),h*sin(a)**.75*(1+.12*r/6*(dice(j,h)-.5))-6)};
 const loops=[[-9,20,46,0],[-14,29,60,6],[-11,42,86,8],[-5,58,104,9],[5,58,104,9],[11,42,86,8],[14,29,60,6],[9,20,46,0]];
 for(let i=0;i<8;i++)for(let j=0;j<n;j++){
  const [a,b]=[loops[i],loops[(i+1)%8]],p=ring(j,...a),q=ring(j+1,...a),u=ring(j+1,...b),v=ring(j,...b);
  quad(surface.rock,p,q,u,v,strata[floor(max(0,(p.y+v.y)/2+20)/9)%6])
 }
}
// The railway on its viaduct across the canyon, with a train.
function railway(s){
 const y=27,stone1=0xb89878;
 box(s,-10,y-1.2,420,2.4,5,stone1,surface.rock);
 for(const k of [-2.3,2.3])box(s+k,-10,y+.4,420,.8,.4,0xc9ad8c);
 for(let l=-196;l<=176;l+=24)if(abs(l)>16){const low=groundAt(s,l);if(low<y-4)box(s,l,(low-3+y-2)/2,4.4,y+1-low,4.4,stone1,surface.rock)}
 for(let k=0;k<7;k++)box(s,-78+k*17,y+2.6,15.6,3.4,3,k?0xe8dfcc:0xa83a2c),box(s,-78+k*17,y+3.1,15.7,.9,3.1,0x2c3440)
}
// Mist Valley's waterfall: white water from the top of the cliff to the river.
function waterfall(s){
 // Strands down along the cliff, a little before it, between dark rocks.
 const top=groundAt(s,-104);
 for(let k=-4;k<=4;k++){
  const line=[];for(let l=-106+3*dice(k,1);l<-42;l+=6)line.push(at(s+k*4,l+5,max(...[-3,0,3].map(j=>groundAt(s+k*4+j,l)))+1));
  const side=at(s+2.2).sub(at(s)).setY(0);
  for(let i=1;i<line.length;i++){const [a,b]=[line[i-1],line[i]];quad(lit,a.clone().sub(side),a.clone().add(side),b.clone().add(side),b.clone().sub(side),k%2?0xe6f1f4:0xf4fafc)}
 }
 for(let k=0;k<12;k++)shape(leaf,s+(dice(k,1)-.5)*40,-44+9*dice(k,2),-43,6,3,6,0xf2f8fa,lit);
 for(const k of [-1,1])for(let i=0;i<3;i++)shape(stone,s+k*(28+5*i),-60-15*i,top*(.1+.3*i)-6,11,top*.3,11,i%2?0xb98f6c:0xa88062)
}
// The suspension bridge over the gorge: two gates and the cables between them.
function hangingBridge([a,b]){
 const L=6.9;
 for(const s of [a+4,b-4])for(const d of [-1,1])box(s,d*L,5,1.3,38,1.6,0xa8452f);
 for(const s of [a+4,b-4])for(const y of [10,22])box(s,0,y,14.6,1.6,1.4,0xa8452f);
 const line=s=>{const m=(a+b)/2,h=(b-a)/2-4;return s<a+4?23*(s-a+26)/30:s>b-4?23*(b+26-s)/30:2+21*((s-m)/h)**2};
 for(const d of [-1,1])for(let s=a-24;s<b+24;s+=6){
  const p=at(s,d*L,line(s)),q=at(s+6,d*L,line(s+6)),w=V(0,.42,0);
  quad(solid,p,q,q.clone().add(w),p.clone().add(w),0x7a3426);
  if(s>a+4&&s<b-4)box(s,d*L,line(s)/2,.14,line(s),.14,0x7a3426)
 }
}
// The frame of something far off the road, k times as big: x runs across the view
// from s, or turned from that, z away from it and y up from the sea. Places along
// the road would spread it out in a bend.
function afar(s,way,far,k,turned=0){
 const a=at(s),w=way+turned;return new T.Matrix4().set(k*cos(w),0,k*sin(w),a.x+sin(way)*far,0,k,0,-8,k*sin(w),0,-k*cos(w),a.z-cos(way)*far,0,0,0,1)
}
// A house of the village with its front at s, l, low enough for the ground there and
// at its back.
function cottage(s,l,k,o,turned=0){
 const g=groundAt(s,l),back=groundAt(s,l+(l<0?-1:1)*(turned?-o.d:o.d));azure.cottage(azure.pen(azure.stand(s,l,g,turned)),k,{...o,low:min(0,back-g)-3})
}
// The white village: along the street, up the hill and down toward its harbour.
function village(){
 const {pen,stand,plant}=azure;
 for(let s=5208,k=0;s<5454;s+=12.6)for(const d of [-1,1]){
  k++;if(abs(s-5330)<15||d<0&&k%5===1)continue;
  cottage(s,d*(9.9+out(s,d)),k,{w:10.4+1.4*dice(k,8),d:9,h:d<0?3.6+3*floor(1.6*dice(k,9)):6.4+3*floor(3*dice(k,9))})
 }
 for(let s=5196,k=100;s<5460;s+=14)for(let i=0;i<5;i++){k++;if(dice(k,8)<.82&&(abs(s-5290)>18||i>2))cottage(s+5*dice(k,6),29+i*14+5*dice(k,7),k,{w:8+3*dice(k,9),d:8,h:3.6+3*floor(2.4*dice(k,3))},.5*dice(k,11)-.25)}
 for(let s=5200,k=300;s<5452;s+=15)for(let i=0;i<4;i++){k++;if(dice(k,8)<.78)cottage(s+6*dice(k,6),-(27+i*15+5*dice(k,7)),k,{w:8+3*dice(k,9),d:8,h:3.6+3*floor(2*dice(k,3))},.5*dice(k,11)-.25)}
 azure.church(pen(stand(5290,40,groundAt(5290,40)+.5,-.35,1.15)),-12);
 // Windmills on the ridge, with turning sails.
 const mills=[[5148,60],[5168,82],[5192,100]].map(([s,l])=>stand(s,l,groundAt(s,l)+4,-1.1,1.25));
 mills.forEach(m=>azure.mill(pen(m)));plant(azure.sails,mills.map(m=>m.clone().multiply(new T.Matrix4().makeTranslation(0,5.2,-6.1))),{key:'mill',code:'transformed.xy=rot(.45*t)*transformed.xy;'});
 // Paving between the road and the doors.
 for(let s=5196;s<5448;s+=4)for(const d of [-1,1]){const l=6.5+out(s,d),p=(s,l)=>at(s,d*l,groundAt(s,d*l)+.12);quad(surface.plaster,p(s,l+1),p(s,l+5),p(s+4,l+5),p(s+4,l+1),(s/4)%2?0xe0cba6:0xd4bc94)}
 // Garlands and flower tubs in the street, and trees between the houses.
 for(const s of [5222,5272,5312,5372,5422])azure.garland(pen(stand(s,0,0,PI/2)),2*(9.9+out(s,1)),6.6);
 const green=[];for(let k=0;k<90;k++){const s=5190+270*dice(k,1),l=dice(k,2)<.55?26+80*dice(k,3):-(24+62*dice(k,3));green.push(stand(s,l,groundAt(s,l)-.4,6*dice(k,4),.8+.6*dice(k,5)))}
 plant(azure.cypress,green,{detail:true});
}
// Its harbour below.
function harbour(){
 const {stand,plant,pick}=azure;
 // The harbour front, in all the colours of the coast, looks at the sea.
 for(let s=5196,k=500;s<5452;s+=9.6,k++)cottage(s,-104-3*dice(k,1),k,{w:9.4,d:9,h:6.6+3*floor(2.5*dice(k,2)),col:pick([0xf6c4a0,0xf3d88c,0xf0a890,0xbfd8d0,0xfff2dc,0xe8b8b8],k)},PI);
 // The quay with its boats.
 const quay=[];
 for(let s=5196;s<5452;s+=4){const y=-5.4-centers[s].y,p=(l,h)=>at(s,l,y+h),q=(l,h)=>at(s+4,l,y+h);quad(surface.plaster,p(-112,.3),p(-151,.3),q(-151,.3),q(-112,.3),0xe4d3b4);quad(surface.rock,p(-151,.3),p(-151,-9),q(-151,-9),q(-151,.3),0xc9b28e)}
 for(let s=5206,k=0;s<5450;s+=30,k++){box(s,-166,-6.7-centers[s].y,30,.4,2.4,0xc9a878,surface.wood);for(let j=0;j<4;j++)for(const f of [-1,1])if(dice(k,j+f+4)<.8)quay.push([s+f*4.4,-(157+j*6.6),8*k+2*j+(f>0)])}
 for(const v of [0,1,2,3,4])plant(azure.skiff,quay.filter(q=>q[2]%5===v).map(([s,l])=>stand(s,l,-8-centers[floor(s)].y,l%2?PI/2:-PI/2)),{k:v,key:'bob',code:bob})
}
// A ship under sail before an arch of rock in the sea, among stacks.
function seaRocks(){
 const m=afar(5740,-.84,600,1.5,.35),p=azure.pen(m);
 azure.rock(p,[[-46,-10,19],[-44,8,16],[-38,26,12],[-26,41,10],[-8,49,9.5],[12,48,10],[27,38,12],[36,22,14],[40,6,17],[42,-10,20]],3,undefined,20);
 for(const [x,z,h,r,k] of [[-86,10,34,13,5],[82,-14,42,12,6],[112,24,22,11,7],[-122,-20,16,9,8]]){const q=azure.pen(m.clone().multiply(new T.Matrix4().makeTranslation(x,0,z)));azure.rock(q,[[0,-8,r*1.2],[1,h*.35,r],[-1,h*.7,r*.8],[1,h*.92,r*.62],[1,h,.6]],k,undefined,h*.6)}
}
// Stone pines on the cliffs between the village and the city.
function pines(){
 const {stand,plant}=azure,list=[];
 for(let s=5476,k=0;s<6092;s+=17)for(const d of [-1,1])for(let i=0;i<(d<0?2:7);i++){
  // None on the left before the view of the ship and the arch.
  k++;const l=d*(13+out(s,d)+i*(i<3?11:16)+7*dice(k,1)),e=s+9*dice(k,2);if(bridge(e-14)||bridge(e+14)||dice(k,3)<(d<0?.55:.4)||d<0&&s<5950)continue;
  list.push([stand(e,l,groundAt(e,l)-.5,6*dice(k,4),.85+.45*dice(k,5)),k%3])
 }
 for(const v of [0,1,2])plant(azure.pine,list.filter(p=>p[1]===v).map(p=>p[0]),{k:v+1})
}
// Terraces with lemon trees down to the bay: [from, to], metres from the road.
function terraces(){
 const {pen,stand,plant}=azure,trees=[],cypress=[],flowers=[];
 for(const d of [-1,1])for(let j=0;j<(d<0?5:8);j++)for(let s=6512;s<6884;s+=6){
  const bed=d<0?9:5.4,l=16+j*bed,g=(s,l)=>groundAt(s,d*l)+.15,[near,far]=[l,l+bed],high=d>0?far:near;if(bridge(s)||bridge(s+6))continue;
  const p=(s,l,y)=>at(s,d*l,y),e=s+6,a=g(s,high),b=g(e,high),w=d>0?near:far;
  if(abs(g(s,far)-g(s,near))<.4)continue;
  quad(surface.grass,p(s,near,a),p(s,far,a),p(e,far,b),p(e,near,b),j%2?0x94a254:0x86984c);
  quad(surface.rock,p(s,w,g(s,w)-1.2),p(e,w,g(e,w)-1.2),p(e,w,b+.35),p(s,w,a+.35),(s/6)%2?0xd2bd98:0xc6ae86);
  if(d>0&&dice(s,j+20)<.16)flowers.push(stand(s+3,w,b+.45,0));
  if(dice(s,j+9*d)<(d<0?.82:.6))trees.push(stand(s+3,d*(l+(d<0?bed/2:2.2)+1.6*dice(s,j)-.8),(a+b)/2,6*dice(s,j+3),.95+.35*dice(s,j+4)))
 }
 for(const v of [1,2,3])plant(azure.drape,flowers.filter((_,i)=>i%3===v-1),{k:v});
 plant(azure.lemon,trees.filter((_,i)=>i%2),{k:1,detail:true});plant(azure.lemon,trees.filter((_,i)=>i%2===0),{k:2});
 for(const [s,l,k] of [[6546,74,1],[6610,80,2],[6676,72,3],[6742,84,4],[6806,76,5],[6590,-74,6],[6720,-70,7],[6800,-72,8]]){azure.villa(pen(stand(s,l,groundAt(s,l)+.8,.3*dice(k,1)-.15)),k);for(let i=0;i<5;i++)cypress.push(stand(s-14+7*i,l+12*dice(k,i)-4,groundAt(s,l)-.6,k*i,1+.5*dice(k,i+5)))}
 plant(azure.cypress,cypress,{detail:true})
}
// Azure City, from the models in props-azure.js: the front row along the boulevard
// as [s, model, options], higher behind it, villas up the hill.
const cityFrom=7060,cityTo=8270;
const front=[[7088,'palace',{name:'HOTEL AZUR'}],[7146,'deco',{name:'MIRAMAR'}],[7202,'palace',{col:0xf6cfae,cloth:0xd8654c,floors:6}],[7255,'flats',{col:0xf2c79a}],
 [7346,'deco',{accent:0x5fb7b4,glow:0x7ff0ec,name:'RIVIERA'}],[7402,'palace',{col:0xf3c6bd,cloth:0x4a8f6a,roof:0x6f7f96}],
 [7600,'palace',{w:52,floors:6,col:0xfbf1df,cloth:0x24507c,name:'GRAND HOTEL'}],[7660,'flats',{col:0xefb193,floors:6}],[7704,'deco',{accent:0xf2b356,glow:0xffc65e,floors:8,name:'BELLE VUE'}],
 [7760,'palace',{col:0xf5dcae,cloth:0xb8475a}],[7812,'flats',{col:0xf5dfb8,shut:0x4f7fa8}],[7850,'flats',{w:26,col:0xeeb7a4,floors:4}],
 [7922,'palace',{col:0xf8e4d0,cloth:0x2f8fa8,name:'SPLENDIDE'}],[7978,'deco',{accent:0x7fa8d8,glow:0x8fc4ff}],[8032,'flats',{col:0xf3cf8e,floors:6}],[8084,'palace',{col:0xf2bfa2,cloth:0x3f7f8f,name:'LE PALAIS'}],
 [8140,'deco',{accent:0xe8705a}],[8192,'flats',{col:0xf6d8c0,shut:0x8a5a7a}],[8232,'flats',{col:0xefb98a,floors:4}]];
const plaza=[7436,7566];   // the square before the casino
// What stands from a to b: all of it for ever, in one landmark.
function quarter(a,b){
 const here=s=>s>=a&&s<b,{pen,stand,plant}=azure,each=(from,to,step,make)=>{const list=[];for(let s=from;s<to;s+=step)if(here(s)&&!crossings.some(x=>abs(s-x)<11))list.push(...[make(s)].flat());return list.filter(Boolean)};
 const line=(s,d,l)=>d*(l+out(s,d)-2);
 front.forEach(([s,kind,o],i)=>{if(here(s))azure[kind](pen(stand(s,line(s,1,21),.23),7*i),o)});
 if(here(7501)){azure.casino(pen(stand(7501,56,.23),40));for(const f of [-1,1])azure.fountain(pen(stand(7501+f*30,33,.23,0,.8)))}
 // The rows behind: flats, then towers.
 for(let s=7084,i=0;s<8240;s+=47,i++)if(here(s)){
  const o={floors:7+floor(5*dice(i,1)),col:[0xf3d3b0,0xe9e0d0,0xf0bfa0,0xdfe6e4][i%4],shops:false,roof:[0xc8693f,0xb95a38][i%2],w:33.8};
  if(s<plaza[0]-10||s>plaza[1]+20)azure.flats(pen(stand(s,58+6*dice(i,2),1),i),o);
  if(i%2===0&&abs(s-7500)>70){const h=46+floor(9*dice(i,3))*7*(.5+.5*sin(PI*(s-7000)/1250));azure.tower(pen(stand(s+12,112+34*dice(i,4),3,.3*dice(i,6)-.15),3*i),{w:23+6*dice(i,5),h,round:i%4===0,col:[0xb9d3dc,0xe9dcc6,0xc9d8d4][i%3]})}
 }
 // The streets behind them, with gardens, and the beach, both wider than side() goes.
 const ground=(from,to,stops,high,look)=>{for(let s=max(a,from);s<min(b,to);s+=8)for(let i=1;i<stops.length;i++){const [l,r]=[stops[i-1],stops[i]],p=(s,l)=>at(s,l,high(s,l)),[made,col]=look(s,i);quad(made,p(s,l),p(s,r),p(s+8,r),p(s+8,l),col)}};
 ground(cityFrom,cityTo-6,[44,56,74,92,112,134,158,184],(s,l)=>groundAt(s,l)+.25,(s,i)=>i>3&&(s>>3)%6<3?[surface.grass,0x6f9a4c]:[surface.plaster,i%2?0xdccbae:0xcfbd9e]);
 // A wall where it begins, as the land before it lies lower.
 if(here(cityFrom)){const o=out(cityFrom,1),stops=[9.5+o,26,44,56,74,92,112,134,158,184],y=l=>groundAt(cityFrom,l)+.25;for(let i=1;i<stops.length;i++){const p=(l,h)=>at(cityFrom,l,y(l)+h),[l,r]=[stops[i-1],stops[i]];quad(surface.rock,p(l,.5),p(r,.5),p(r,-11),p(l,-11),0xd2bd98);quad(surface.plaster,p(l,.5),p(r,.5),at(cityFrom+1,r,y(r)+.5),at(cityFrom+1,l,y(l)+.5),0xf4e8d2);quad(surface.plaster,at(cityFrom+1,l,y(l)+.5),at(cityFrom+1,r,y(r)+.5),at(cityFrom+1,r,y(r)),at(cityFrom+1,l,y(l)),0xf4e8d2)}}
 ground(cityFrom,7452,[-26,-36,-46,-56,-66,-76,-88],(s,l)=>beachAt(-l)-centers[s].y,(s,i)=>[surface.sand,i>4?0xd9c08c:0xf3dfb2]);
 // Villas between trees up the hill.
 const green=[],hill=[];
 for(let s=7070,i=0;s<8250;s+=17,i++)if(here(s))for(let r=0;r<4;r++){
  const k=i*4+r,l=178+r*46+26*dice(k,1);if(dice(k,2)<.2)continue;
  hill.push([s+9*dice(k,3),l,k]);for(let t=0;t<2;t++){const e=s+9+12*dice(k,t+4),m=l+14*dice(k,t+6)-20;green.push(stand(e,m,groundAt(e,m)-.4,6*dice(k,8),1+.8*dice(k,t+9)))}
 }
 for(const [s,l,k] of hill)azure.villa(pen(stand(s,l,groundAt(s,l)+1,.5*dice(k,5)-.25),k),k);
 plant(azure.cypress,green,{detail:true});
 // Palms: a row on the promenade and one before the hotels.
 plant(azure.palm,[...each(7076,8240,16,s=>stand(s,line(s,1,13.9),.23,s*2.4,.95+.2*dice(s,1))),...each(7068,8240,16,s=>stand(s,line(s,-1,15.6),.23,s*1.7,.95+.25*dice(s,2)))]);
 plant(azure.palm,each(plaza[0]+8,plaza[1],12,s=>[28,40].map(l=>abs(s-7501)>16&&stand(s,l,.23,s*l,1.05+.2*dice(s,l)))),{k:1});
 plant(azure.tub,each(7068,8240,8,s=>s%16===12&&stand(s,line(s,1,14),.23)),{detail:true});
 plant((p,k)=>azure.parasol(p,k,true),each(7064,8240,5,s=>(s<plaza[0]||s>plaza[1])&&dice(s,7)<.62&&stand(s,17.2+.8*dice(s,8),.23,6*dice(s,9))),{k:1,detail:true});
 plant(azure.bench,each(7060,8240,16,s=>stand(s,line(s,-1,19.6),.25)),{detail:true});
 // The beach, up to the harbour.
 const beach=f=>each(7094+3.5*f,7436,7,s=>[0,1,2,3,4].map(r=>(r+floor(s/7))%3===f&&stand(s,-(33+r*7.4),beachAt(33+r*7.4)-centers[floor(s)].y)));
 for(const f of [0,1,2])plant(azure.parasol,beach(f),{k:3*f+1,detail:true});
 // The harbour: jetties with yachts and sloops at both sides.
 const big=[],small=[];
 for(let s=7500,i=0;s<7960;s+=44,i++)if(here(s)){
  const water=-8-centers[s].y,p=pen(stand(s,-26,water));
  p.box(0,1.1,36,2.6,.25,72,0xc9a878,surface.wood);p.box(0,1.1,72,12,.25,3,0xc9a878,surface.wood);for(let z=4;z<74;z+=8)for(const x of [-1.1,1.1])p.put('post',x,.6,z,.16,3.4,.16,0x7a6248,surface.wood),p.box(x,2.4,z,.22,.22,.22,0xffe2a8,lit);
  for(let j=0;j<6;j++)for(const f of [-1,1]){const k=12*i+2*j+(f>0),large=dice(k,3)<.45,size=large?.75+.3*dice(k,4):.95+.35*dice(k,4);if(dice(k,5)>.12)(large?big:small).push(stand(s+f*(3+(large?9.5:6)*size),-(37+j*11.4),water+.1,f>0?-PI/2:PI/2,size))}
 }
 for(const k of [0,1]){plant(azure.yacht,big.filter((_,i)=>i%2===k),{k:k+3,key:'bob',code:bob});plant(azure.sloop,small.filter((_,i)=>i%2===k),{k:k+5,key:'bob',code:bob})}
 // People, and garlands between the lamps along the harbour.
 for(let s=7063,k=0;s<8240;s+=3.7,k++)if(here(s)&&!crossings.some(x=>abs(x-s)<9)){
  const walk=dice(k,1)<.5?-1:1,l=walk<0?line(s,-1,15.8+6.6*dice(k,2)):line(s,1,12.4+7*dice(k,2));
  if(dice(k,3)<.55)for(let j=0;j<1+(dice(k,4)<.4);j++)azure.person(pen(stand(s+.25,l+.7*j,.25,(dice(k,5)<.5?-1:1)*PI/2+.5*dice(k,6)-.25)),2*k+j)
 }
 for(let s=7616;s<=7968;s+=32)if(here(s)&&!nearZebra(s)){const w=2*(7.45+out(s,1));azure.garland(pen(stand(s,0,0,PI/2)),w,7.75)}
 if(here(7720)){
  azure.fireworks(stand(7980,-290,-5));
  // The largest lies along the quay, and a breakwater keeps the sea out.
  plant(azure.yacht,[stand(7985,-37,-8-centers[7985].y,PI/2,2.6)],{k:8});
  for(let s=7470;s<7990;s+=7)shape(stone,s,-(128+5*dice(s,1)),-7.6-centers[s].y+dice(s,2),5+3*dice(s,3),3.4+1.6*dice(s,4),5+2*dice(s,5),0xb9a68c,solid,s)
 }

}
// The great wheel on its own square in the sea.
function greatWheel(){
 const {pen,stand,plant}=azure;
 const s=8064,l=-61,ground=pen(stand(s,-25,.18));ground.walls(azure.oblong(-60,0,60,72),-14,-.4,0xd8c8aa,99,99);ground.box(0,-.2,36,120.8,.4,72.8,0xe8d6ba,surface.plaster);
 for(let r=0;r<4;r++)ground.put('drum',0,.02+.01*r,36,30-7*r,.05,30-7*r,r%2?0xe8d6ba:0x6fb8b8,surface.plaster);
 azure.wheelLegs(pen(stand(s,l,.23,PI/2-.2)));plant(azure.wheel,[stand(s,l,.23+azure.wheelSize+7,PI/2-.2)],{key:'wheel',code:'transformed.xy=rot(.1*t)*transformed.xy;'})
}
// Boats lie still, but for the swell.
const bob='transformed.xy=rot(.025*sin(t*1.1))*transformed.xy;transformed.y+=.12*sin(t*.8);';
// The height of the beach d metres from the road.
const beachAt=d=>mix(-4.8,-8.9,clamp((d-28)/46));
// The edges of the boulevard: a hedge on a low wall, and on the promenade a path
// for bicycles, paving in bands and a balustrade over the beach and the harbour.
function boulevard(s){
 const free=!crossings.some(x=>abs(s+1-x)<4);
 for(const d of [-1,1]){
  const o=out(s,d),o2=out(s+2,d),band=(l,r,y,col,h,made)=>strip(s,s+2,d*(l+o),d*(r+o),y,col,h,made,d*(l+o2),d*(r+o2));
  if(free){
   band(7.25,7.25,0,0xf4e8d2,.5,surface.plaster);band(7.25,8.5,.5,0xf4e8d2,.5,surface.plaster);band(8.5,8.5,.5,0xf4e8d2,.1,surface.plaster);
   band(7.4,7.55,.5,0x3f7f3c,1,surface.leaf);band(7.55,8.2,1,0x4c8c44,1.05,surface.leaf);band(8.2,8.35,1.05,0x3f7f3c,.5,surface.leaf);
   if(s%6===0)for(let k=0;k<3;k++)shape(leaf,s+.5*k,d*(7.7+.25*(k%2)+o),1.02,.26,.2,.26,[0xe0457a,0xf27aa6,0xfff0f4][(s/6+k)%3]);
   if(s%4===0)box(s,d*(7.2+o),.3,.12,.1,.08,0xffdf9c,lit)
  }
  if(d>0)band(9.5,18.8,.24,s%8<4?0xe9d8bc:0xdfc9a8,.24,surface.plaster);
  else{
   band(9.7,11.9,.25,0x4aa5a6,.25,surface.asphalt);if(s%6===0)strip(s,s+2,-(10.75+o),-(10.85+o),.262,0xffffff);
   band(12.1,23.4,.25,s%8<4?0xf0dcc0:0xe2b99a,.25,surface.plaster);band(17.4,17.8,.262,0xffffff,.262);
   // The balustrade, except where the square with the wheel begins.
   if(s<8004||s>=8124){band(23.3,23.3,.23,0xf4e8d2,.5,surface.plaster);band(23.2,23.7,1.18,0xfaf0de,1.18,surface.plaster);band(23.2,23.2,1.04,0xfaf0de,1.18,surface.plaster);for(let k=0;k<4;k++)box(s+.25+k*.5,-(23.45+o),.77,.17,.56,.17,0xfaf0de);if(s%16===0)box(s,-(23.45+o),.8,.7,1.5,.7,0xfaf0de,surface.plaster)}
  }
 }
}
const lighthouseAt=[8762,50];
// The lighthouse on the cape, with its two beams.
function lighthouse(){
 const {pen,stand}=azure,[s,l]=lighthouseAt,foot=stand(s,l,groundAt(s,l)+1,PI);
 azure.lighthouse(pen(foot,20));
 const beam=new T.InstancedMesh(azure.beams(),detailMats.beam,1);
 beam.setMatrixAt(0,foot.clone().multiply(new T.Matrix4().makeTranslation(0,azure.lampAt-.6,0)));beam.computeBoundingSphere();group.add(beam)
}
// Rocks in the surf below the road, and flags and a crowd at the finish.
function cape(){
 const {pen,stand}=azure;
 for(let k=0;k<60;k++){const s=8500+9*k,d=dice(k,1)<.7?-1:1,l=d*(d<0?34+30*dice(k,2):150+90*dice(k,2));shape(stone,s,l,-8-centers[s].y+2*dice(k,3),3+5*dice(k,4),3+6*dice(k,5)**2,3+5*dice(k,6),[0xa88468,0x97745c,0xb99878][k%3],solid,k)}
 for(const d of [-1,1]){
  for(let s=8868,k=0;s<=9060;s+=12,k++)azure.flag(pen(stand(s,d*(9+out(s,d)),0,PI/2)),k);
  // On the bank, which slopes from the edge of the road (see side()).
  for(let s=8952,k=0;s<9012;s+=1.6,k++)if(dice(k,d+3)<.75){const edge=9.5+out(s,d),u=.4+1.8*dice(k,d+5);azure.person(pen(stand(s,d*(edge+u),mix(.23,groundAt(s,d*(edge+2.625)),u/2.625),.6*dice(k,d+7)-.3)),3*k+d)}
 }
}
// Balloons that rise with the sun beyond the finish.
function balloons(){
 const {plant,stand}=azure,a=angles[total],o=at(total);
 // Where each floats: how far beyond the finish, to the side and up.
 const places=[[300,-120,58],[420,60,120],[520,-40,60],[640,210,95],[700,-260,150],[780,90,40],[860,-90,170],[960,300,130],[1050,20,95],[1120,-330,80],[1240,170,190],[1350,-160,120],[380,190,46],[560,-210,100],[900,-420,60]];
 for(const k of [0,1,2,3,4])plant(azure.balloon,places.filter((_,i)=>i%5===k).map(([f,l,h],i)=>new T.Matrix4().makeRotationY(k+i).scale(V(1.7,1.7,1.7)).setPosition(o.x+sin(a)*f+cos(a)*l,h,o.z-cos(a)*f+sin(a)*l)),{k,key:'float',code:'transformed+=vec3(3.*sin(t*.05),2.*sin(t*.13),0.);'})
}
const quarters=[['city east',cityFrom-40,7300],['city',7300,7620],['city west',7620,7960],['city end',7960,cityTo]];
function landmarks(){
 landmark('arch',()=>arch(1000));landmark('railway',()=>railway(1500));
 landmark('waterfall',()=>waterfall(3215));landmark('bridge',()=>hangingBridge(bridges[0]));
 landmark('village',village);landmark('harbour',harbour);landmark('sea arch',seaRocks);landmark('ship',()=>azure.clipper(azure.pen(afar(5740,-.93,400,1.35,PI/2+.75))));landmark('terraces',terraces);landmark('pines',pines);
 for(const [a,b] of bridges.slice(1))landmark('arches',()=>azure.arches(a,b,s=>groundAt(s,0)));
 landmark('lighthouse',lighthouse);landmark('cape',cape);landmark('fort',()=>{const p=at(8342,6),y=terrain.ground(p.x,p.z,{}).y-p.y;azure.fort(azure.pen(azure.stand(8322,6,y-3,-PI/2),30))});landmark('balloons',balloons);
 landmark('sail',()=>azure.sail(azure.pen(azure.stand(7492,104,.23,.12),50)));landmark('great wheel',greatWheel);
 quarters.forEach(([name,a,b])=>landmark(name,()=>quarter(a,b)))
}
// What stands at the road itself.
// Whether p stands before the waterfall, seen from the tunnel.
function inSight(p){
 const a=at(2690),b=at(3215,-58).sub(a),q=p.clone().sub(a),t=(q.x*b.x+q.z*b.z)/(b.x*b.x+b.z*b.z);
 return abs(q.x*b.z-q.z*b.x)/Math.hypot(b.x,b.z)<8+16*t
}
function build(s){
 // Bridges: a deck on arches, or hanging.
 const span=bridges.find(([a,b])=>s>=a&&s<b);
 if(span){
  const w=9.5+out(s,1);
  box(s+1,0,-1,2*w,1.5,2.04,0xa89a86);for(const d of [-1,1])strip(s,s+2,d*w,d*w,-1.8,0xb8aa94,.25,surface.rock);
 }
 if(tunnel(s))return;
 // Trees as high as towers in Mist Valley, clear of the view of the waterfall.
 if(s>=2730&&s<4300&&s%22===0&&!span)for(const d of [-1,1]){
  if(dice(s,d)<.25)continue;
  const l=d*(13+out(s,d)+16*dice(s,d+3)),p=at(s,l),y=groundAt(s,l),r=1.5+1.3*dice(s,d+5),h=30+16*dice(s,d+7);
  if(y<-9||s<3215&&inSight(p))continue;
  shape(trunk,s,l,y+h/2-2,r,h+4,r,0x6b4c38);
  for(let j=0;j<5;j++)shape(leaf,s+6*cos(j*2.4),l+6*sin(j*2.4),y+h*(.72+.1*j),7.5-j,5,7.5-j,[0x35582f,0x43693a,0x2c4a2b][j%3],solid,j)
 }
 // A ruined temple whose gate spans the road.
 if(s===3800){
  for(const d of [-1,1]){box(s,d*10.5,8,5,18,6,0x9a917c,surface.rock);for(let k=1;k<5;k++)box(s+k*11,d*12,k%2?3.4:5.6,2.4,k%2?8:13,2.4,0x9a917c,surface.rock);for(let k=0;k<4;k++)box(s+8,d*(22+k*5),groundAt(s+8,d*(22+k*5))+3+4*k,7,14,16-3*k,0x8c836f,surface.rock)}
  box(s,0,18.5,30,3.4,7,0x9a917c,surface.rock);box(s,-2,21.4,18,2.6,5.4,0x8c836f,surface.rock)
 }
 if(s>=cityFrom&&s<cityTo)boulevard(s)
}
const flat={peaks:[-1,0,0,0]},day=from=>({...skies.noon,sun:[from,.95,0xfff6e2,12],light:[from,.85,0xfff0d6,4.1],haze:[.0006,300],...flat});
addWorld('sunrise',{name:'Sunrise Pass',length:9000,board:'sunrise2',
 bends:[
  // Along the rim and down in long banked bends, to the arch at 1000.
  [-400,300,.38],[150,250,-.85,.16],[420,180,.45,.1],[620,180,-.6,.14],[800,170,.52,.12],
  // The canyon opens; straight on under the train.
  [1080,230,.75,.12],[1330,140,-.4],[1660,250,-.85,.1],
  // One long bend through the sandstorm to the tunnel.
  [1960,480,.8,.06],
  // Mist Valley: left and right between the trees, straight over the gorge.
  [2760,180,-.75,.08],[2960,190,.8,.08],[3310,200,-.8,.1],[3530,180,.9,.1],[3870,190,-.65,.06],[4070,200,-.65,.06],
  // Toward the gap with the sea, up the ridge, over the top and down to the coast.
  [4430,200,.9,.12],[4650,200,-.75,.15],[5000,190,.85,.15],
  // The village street and the bends along the cliffs.
  [5230,220,-.4],[5470,130,.8,.12],[5610,120,-.95,.14],[5880,140,.9,.14],[6010,80,-.35],
  // Sea Gallery, then down between the terraces to the aqueduct.
  [6180,240,-.35],[6520,160,-.65,.1],[6690,170,.75,.1],
  // The boulevard, the tunnel under the cape and the bend round the lighthouse.
  [7090,360,-.4],[7650,420,.5],[8320,160,-.85],[8580,340,1.15,.15]],
 height,
 width:s=>14+4*ease(s,120,300)-4*ease(s,1650,1800)-4*ease(s,2710,2780)+4*ease(s,4560,4640)-5*ease(s,5110,5200)+
  5*ease(s,5455,5535)+4*ease(s,7000,7080)-6*ease(s,8200,8300)+2*ease(s,8490,8560),
 rail:(s,d)=>s>=cityFrom&&s<cityTo?false:s>5200&&s<6100||s>6500&&s<7000?'wall':true,
 sectors:[[0,'Red Canyon'],[2700,'Mist Valley'],[4900,'Azure Coast'],[7000,'Azure City'],[8500,'Sunrise Cape']],
 tunnels:[[2500,2700,60],[6100,6500,36,.5,-1],[8300,8500,40,-.6]],
 crossings:[{at:[5330],side:-1,lead:170},{at:[7300],side:1,lead:330},{at:[7880],side:-1,lead:190}],
 pads:[[130,1.65],[1030,4.7],[1940,1.65],[2740,1.65],[5800,1.65],[7060,4.7],[7480,1.65],[8530,1.65]],
 ramps:[[1590,1.65],[4910,4.7],[6930,1.65],[7560,4.7]],
 traffic:{seed:11,bus:2,oncoming:[[2440],[8040]]},
 signs:[[1322,['MIST VALLEY',2700],['FINISH',9000]],[3300,['AZURE COAST',4900],['FINISH',9000]],[7020,['LIGHTHOUSE',8760],['FINISH',9000]]],
 streets:[[5200,5460],[7000,8300]],
 sights:[['arch',0,1000],['railway',1100,1500],['waterfall',2706,3215],['bridge',3060,3215],['village',5020,5300],
  ['ship',5700,5740],['sea arch',5700,5740],['sail',5800,7492],['sail',6740,7492],['great wheel',7400,8064],['fort',8000,8330],['lighthouse',8506,8762],['balloons',8780,9000]],
 surf:s=>.4*ease(s,4850,5000)+.6*ease(s,5480,5560),
 medals:[19158,16742,16275,16011],
 next:['?lang','Sunset Pass　⇄'],
 lamp:(s,d)=>s>6900&&s<8300||s>5180&&s<5460&&d>0,
 landmarks,build,side,land,
 forest:(s,d)=>s>2700&&s<(d<0?4280:5060),
 // Noon in the canyon, from behind on the left, so the walls on the right are lit; a
 // sandstorm; a misty morning in the forest behind the tunnel. The mist lifts toward
 // the ridge, and the coast lies in the midday sun with a clear view of what comes
 // next. The sun sinks into the sea from the Sea Gallery on, Azure City has its night,
 // and in the tunnel under the cape the day breaks, straight ahead of the finish.
 // Below 0 the peaks are gone.
 light:[[0,0,{...day(-2.2),sky:[0xf0dcbc,0x8cbfe2,0x2a6cbe,0x9a8a68]}],[1850,400,{...skies.sandstorm,sun:[-2.2,.8,0xffd9a0,1.5],light:[-2.2,.8,0xffc888,2]}],
  [2520,110,{...skies.mist,sun:[-.5,.3,0xfff0cc,7],light:[-.6,.5,0xffe6b4,3.4],ambient:[0xc2dcdc,0x8a9a74,2.1],...flat}],[4200,500,day(-1.9)],
  [5850,600,{...skies.sunset,sun:[-.75,.1,0xffc070,10],light:[-1,.4,0xff9a58,3.7],haze:[.0007,160],...flat}],
  [6600,450,{...skies.night,sun:[-.75,-.16,0xff9a58,0],light:[-.75,.8,...skies.night.light.slice(2)],haze:[.0007,160],...flat}],[8330,140,{...skies.sunrise,haze:[.0005,160],...flat}]],
 areas:[
  // Mist Valley.
  [2520,160,{slope:0x567f38,portal:[0x6e7468,0x7a8072,0xb8b8a8,0xa4a694,0xffd8a0],sea:[0x0e4a4a,0x4f9a86],
   land:{soil:[0x4d7734,0x5f8a3a],rock:[0x7c8274,0x8f9484],peak:[0x8a8a80,0xa6a49a],shore:0x9a9474}}],
  // The coast: pale limestone and olive green.
  [4350,450,{slope:0x8a9a50,portal:[0xc4ab8a,0xccb494,0xe4d8c0,0xd6c8ac,0xffc28a],
   land:{soil:[0x74934a,0x93a75a],rock:[0xc4ab8a,0xd8c4a4],peak:[0xcdbb9e,0xe0d2b8],shore:0xe6d5ad},
   trees:[0x4a7038,0x5c8242,0x3a5c34,0x6f8f4c,0x4f7a3e]}]
 ],
 colors:{slope:0xb8683f,portal:[0xb07a54,0xb98660,0xd8c4a4,0xc9b492,0xffc28a],wall:[0xb9a88c,0xad9c80,0xd8cab0],sea:[0x04506e,0x35c2b8],
  land:{soil:[0xc0603a,0xd58a5a],rock:[0x96523c,0xbd8260],peak:[0xd58a5a,0xe0a274],shore:0xdcc79c},
  trees:[0x35582f,0x43693a,0x2c4a2b,0x587a40,0x3a6238]}
})
})();
