'use strict';
// Sunrise Pass: over the red bridge of Mist Valley with its waterfall, up through
// the red gates, along the chasm of Red Canyon between two stone kings into the city
// carved in its walls, past an oasis and a buried temple into a sandstorm, on to
// Azure Coast, along the boulevard of Azure City and round the lighthouse to the
// finish, where the sun comes up from the sea.
(()=>{
const ease=(s,a,b)=>{const t=clamp((s-a)/(b-a));return t*t*(3-2*t)};
// Fixed dice for the rocks: 0 to 1.
const {dice}=azure;
// The road's y at places along the way, with a smooth line in between that has no
// tops or dips of its own.
const heights=[[-45,38],[0,37.6],[140,35],[290,36],[440,27],[600,33],[790,27],[880,29],[950,34],[1100,49],[1250,66],[1380,80],[1490,88],
 [1590,88],[1760,74],[1900,60],[2010,50],[2160,36],[2330,15],[2440,1],[2520,-2],[2600,-2],[2700,0],[2840,5],[3090,12],[3490,22],[3840,27],[4090,29],[4310,29],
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
 // Mist Valley: a cliff on the left, woods and a long lake on the right.
 [0,[70,36,110,46,142,124,420,190],[34,34,74,12,124,-11,170,-13,460,-15,560,20,800,130],110,120],
 [120,[112,33,130,44,158,140,420,200],[38,32,82,10,132,-12,300,-14,500,-15,550,20,790,130],100,120],
 [220,[52,34,60,60,70,146,420,205],[44,30,90,8,140,-12,440,-15,540,20,780,130],90,120],
 [460,[40,28,80,58,130,128,420,190],[36,24,90,2,140,-13,420,-15,520,20,760,130],110,130],
 [800,[34,29,84,52,170,120,420,180],[44,24,110,4,150,-10,340,-12,440,24,760,150],110,130],
 // Up its side, high over the lake, to the tunnel.
 [950,[36,36,90,70,180,130,420,190],[30,29,80,8,150,-10,340,-12,440,24,760,150],110,130],
 [1150,[20,57,60,84,150,140,420,200],[18,50,60,28,130,0,200,-12,380,-12,500,30,800,150],110,130],
 [1340,[24,82,70,112,180,160,500,210],[24,78,70,96,180,130,500,190],110,130],
 [1490,[30,112,110,140,400,180],[30,112,110,140,400,180],100,100],
 [1560,[30,104,110,126,400,170],[30,104,110,126,400,170],60,60],
 // A ledge along a wall on the right, high over a chasm with a river, to the kings.
 [1600,[14,87,24,50,50,-6,70,-14,138,-14,152,30,178,150,270,172,900,180],[25,87,32,110,46,160,110,186,900,190],12,20],
 [1900,[14,60,24,30,46,-6,66,-14,134,-14,148,30,174,150,260,172,900,180],[25,60,32,84,46,140,110,176,900,190],12,20],
 [1960,[36,54,46,44,60,24,74,34,90,110,200,165,900,180],[36,54,44,84,60,136,110,170,900,185],10,20],
 // The city: a street between two walls.
 [2020,[35,49,40,82,54,104,100,140,900,175],[35,49,40,82,54,104,100,140,900,175],8,16],
 [2160,[35,36,40,69,54,92,100,130,900,175],[35,36,40,69,54,92,100,130,900,175],8,16],
 [2300,[36,19,42,52,56,78,100,125,900,170],[36,19,42,52,56,78,100,125,900,170],8,16],
 // The oasis in a bowl of rock, and out through the arch.
 [2370,[37,9,46,34,65,92,110,140,900,165],[37,9,46,34,65,92,110,140,900,165],8,16],
 [2440,[26,0,90,-2,104,30,126,104,200,140,900,160],[30,0,64,3,80,40,100,104,200,140,900,160],8,16],
 [2530,[20,-2,60,-2,74,30,94,94,160,130,900,150],[24,-2,50,0,64,40,84,98,160,130,900,150],8,16],
 [2590,[17,-1,44,24,66,76,120,120,900,140],[17,-1,44,24,66,76,120,120,900,140],10,20],
 [2630,[34,-1,42,34,56,84,120,116,900,130],[34,-1,42,34,56,84,120,116,900,130],10,20],
 [2700,[36,0,50,38,72,92,900,110],[37,0,52,42,76,92,900,110],10,20],
 // It opens into a wide valley with the train across.
 [2870,[90,5,150,12,186,72,214,106,900,115],[96,6,132,64,160,104,900,115],10,20],
 [3150,[130,13,170,60,196,88,900,95],[110,14,150,60,176,86,900,96],10,20],
 [3410,[170,20,260,54,330,72,900,80],[130,21,220,60,280,80,900,92],16,30],
 // The plain of the sandstorm, up to the mountains with the tunnel.
 [3640,[220,25,600,40,1200,60],[200,26,500,46,1200,70],40,40],
 [3970,[80,29,200,56,420,110,900,130],[70,30,180,58,400,120,900,140],70,70],
 [4150,[40,60,120,96,400,150],[40,60,120,96,400,150],110,110],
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
// A cut that follows places [s, metres to the side], a straight piece between each two.
const course=(places,shape)=>places.map(([s,l])=>at(s,l)).flatMap((b,i,all)=>{const a=all[i-1];return a?[[a,Math.atan2(b.x-a.x,a.z-b.z),Math.hypot(b.x-a.x,b.z-a.z),...shape]]:[]});
// Valleys cut through that land: from l metres beside the road at s, in a compass
// direction (0 is -z, right is positive) over so many metres, half as wide as the
// next number says at the bottom, which runs from one height to the other. The
// sides rise by the last.
const cuts=()=>[
 [215,-18,PI/2+.05,260,32,-14,-16,2.6],     // the gorge with the waterfall
 // The long lake beside Mist Valley.
 ...course([[290,215],[420,215],[560,215],[720,220],[900,225]],[82,-15,-15,.5]),
 // The river of the chasm, that leaves through a side valley, and the pool of the oasis.
 ...course([[1590,-105],[1760,-100],[1930,-104],[1965,-230],[1950,-420]],[16,-15,-15,1.5]),
 [2420,-52,angles[2440],90,21,-13,-13,.8],
 [4400,-40,-1.08,900,95,4,-40,.5],       // the gap with the first strip of sea
 [5790,-220,PI/2-.5,280,24,-16,-14,1.35],    // a cove with a beach
 [6930,-160,PI/2-.2,230,10,-14,2,1.1]        // the valley with the aqueduct
];
let ways;
function deepest(x,z){
 ways??=cuts().map(c=>{const [way,len,...more]=c.slice(c[0].isVector3?1:2),a=c[0].isVector3?c[0]:at(c[0],c[1]);return [a.x,a.z,sin(way)*len,-cos(way)*len,len*len,...more]});
 let low=1e3;
 for(const [ax,az,qx,qz,q,wide,y,y2,rise] of ways){
  const t=clamp(((x-ax)*qx+(z-az)*qz)/q),d=Math.hypot(x-ax-t*qx,z-az-t*qz);
  low=min(low,mix(y,y2,t)+max(0,d-wide)*rise)
 }
 return low
}
// Where the road runs over a cut.
const bridges=[[160,270],[4334,4686],[5720,5862],[6894,6968]],bridge=s=>within(bridges,s);
// The land with its road: y is the road's height, M the ridges of terrain.js.
function relief({s,z:way,d,side},y,M,x,z){
 let j=across.findIndex(([at])=>at>way);if(j<0)j=across.length-1;if(j<1)j=1;
 const [a,b]=[across[j-1],across[j]],t=terrain.smooth(a[0],b[0],way),k=side<0?1:2;
 // Walls and shores wander, more so further out, but not the cliff of the waterfall.
 const w=d+(15*sin(x*.021+2.1*sin(z*.013))+9*sin(z*.041-x*.03))*terrain.smooth(22,120,d)*(1-terrain.ramp(way,140,290,50));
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
// The land l metres to the side of the road at s: its height above the sea, and the
// height at() and stand() need to put something on it, also where the road leans.
// The height of the land: beside the road as it is, beyond that as terrain.js draws it.
const landAt=(s,l)=>{const p=at(s,l);return abs(l)>48?terrain.facet(p.x,p.z):reliefAt(p.x,p.z)},groundAt=(s,l)=>landAt(s,l)-at(s,l).y;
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
const skin=(s,y)=>s>1480&&s<3540?[0xc48a5c,strata[floor(max(0,y+30)/8)%6],surface.sand]:s>1480&&s<4190?[0xcda06c,0xb87a50,surface.sand]:
 s<7030||s>8244?[colorsAt(s).land.soil[0],colorsAt(s).land.rock[0],surface.grass]:y<-3.6?[0xf3dfb2,0xd8c8aa,surface.sand]:[0xe2cfb0,0xd8c8aa,surface.plaster];
function side(s,d){
 if(bridge(s))return;
 const {points:a}=row(s,d),{points:b}=row(s+2,d);
 for(let i=0;i<9;i++){
  const wide=a[i].clone().setY(0).distanceTo(a[i+1].clone().setY(0)),steep=abs(a[i+1].y-a[i].y)>.75*wide;
  const [flat,rock,made]=skin(s,(a[i].y+a[i+1].y)/2);
  quad(steep?s>1480&&s<4190?surface.rock:surface.ledge:made,a[i],a[i+1],b[i+1],b[i],steep?rock:flat)
 }
 // The ends of the banks at a bridge.
 for(const e of [s,s+2])if(bridge(e)!==bridge(e-1)){const q=e===s?a:b;for(let i=0;i<8;i++)quad(surface.rock,q[i],q[i+1],q[i+1].clone().add(V(0,-36,0)),q[i].clone().add(V(0,-36,0)),0xa89a86)}
}

// Red Canyon: its walls in steps, and what stands loose in it: [s, metres to the
// side, radius, height].
const buttes=[[1705,-92,12,124],[1800,-82,9,112],[1885,-104,14,132],[2835,-78,15,66],[2985,84,12,70],[3250,-120,24,80],[3290,-64,9,44],[3525,-205,34,92],[3580,96,9,56],[3630,150,26,78],[3720,-118,15,62],[3760,-160,6,50],[3855,112,16,58],[3920,-150,22,70]];
const canyonWalls=(a,b)=>()=>canyon.cliffs(a,b,{reach:300,land:reliefAt,rocks:buttes.filter(([s])=>s>a-150&&s<b+150).map(([s,l,r,h])=>{const p=at(s,l);return [p.x,p.z,r,h]})});
// The railway across the canyon, with a train that comes out of the one wall and
// goes into the other.
function railway(s){
 const {pen,plant}=azure,a=angles[s],o=at(s,0,28),c=cos(a),n=sin(a),m=new T.Matrix4().set(c,0,-n,o.x,0,1,0,o.y,n,0,c,o.z,0,0,0,1);
 canyon.trestle(pen(m),-214,196,(x,z)=>{const p=V(x,0,z).applyMatrix4(m);return reliefAt(p.x,p.z)-p.y},x=>abs(x)<20);
 // Every carriage by the same clock, so without the head start of its place.
 const run='transformed.x+=mod((t-instanceMatrix[3].x*.37-instanceMatrix[3].z*.23)*17.+300.,560.)-230.;',car=i=>m.clone().multiply(new T.Matrix4().makeTranslation(-17*i+(i===1?2:0),0,0));
 [[0],[1],[2,4,6],[3,5,7]].forEach((list,k)=>plant(canyon.wagon,list.map(car),{k,key:'train',code:run,reach:360}));
 plant(canyon.puff,[0,1,2,3,4,5].map(i=>m.clone().multiply(new T.Matrix4().makeTranslation(4.7,6,0)).multiply(new T.Matrix4().makeScale(1+i*.001,1,1))),{key:'steam',reach:360,
  code:'float wait=(length(instanceMatrix[0].xyz)-1.)*1000.,clock2=t-instanceMatrix[3].x*.37-instanceMatrix[3].z*.23,age=fract(clock2*.5+wait/6.);transformed*=(.5+2.2*age)*smoothstep(1.,.7,age);transformed.x-=26.*age;transformed.y+=7.*age;transformed.z+=3.*age*sin(wait*2.);'+run})
}
// Plants and rocks of the desert beside the road from a to b.
const desert=(a,b)=>()=>{
 const {stand,plant}=azure,lists={cactus:[],agave:[],bush:[],boulder:[],hoodoo:[]};
 for(let s=a,k=a+30;s<b;s+=7)for(const d of [-1,1]){
  k++;const wall=d>0&&s<1980,near=wall||dice(k,1)<.6,l=d*(11.5+out(s,d)+(wall?5:near?13:60)*dice(k,2)),e=s+7*dice(k,3),y=groundAt(e,l),slope=abs(groundAt(e,l+d*2)-y);
  if(slope>1.3||abs(e-3090)<14||within([[2604,2766],[3270,3675],[3795,3895]],e)&&abs(l)<48)continue;
  const kind=dice(k,4),name=kind<.2?'cactus':kind<.42?'agave':kind<.72?'bush':kind<.94?'boulder':'hoodoo';if(name==='hoodoo'&&(near||e>3490)||e>3640&&kind<.42)continue;
  lists[name].push([stand(e,l,y-.2,6*dice(k,5),(name==='boulder'?.5:.75)+.6*dice(k,6)),k%3])
 }
 for(const name in lists)for(const v of [0,1,2])plant(canyon[name],lists[name].filter(p=>p[1]===v).map(p=>p[0]),{k:v+1,detail:name==='agave'||name==='bush'});
};
// Telegraph poles along the plain, with wires, and what the settlers left.
function poles(){
 const {pen,stand,plant}=azure,poles=[];for(let s=2720;s<4030;s+=36)if(abs(s-3090)>12&&abs(s-3804)>16)poles.push([s,16.5+out(s,1)]);
 plant(canyon.pole,poles.map(([s,l])=>stand(s,l,groundAt(s,l),PI/2,1)));
 poles.forEach(([s,l],i)=>{const next=poles[i+1];if(!next||next[0]-s>80)return;for(const w of [-.9,.9])for(const h of [7.1,6.2]){const f=t=>at(mix(s,next[0],t),mix(l,next[1],t)+w,mix(groundAt(s,l),groundAt(...next),t)+h-1.4*(1-(2*t-1)**2));for(let j=0;j<5;j++){const p=f(j/5),q=f((j+1)/5);quad(solid,p,q,q.clone().add(V(0,.07,0)),p.clone().add(V(0,.07,0)),0x3a3230)}}});
 for(const [s,l,y] of [[3010,-34,.4],[3470,38,-.5],[3820,-36,.6]]){const m=stand(s,l,groundAt(s,l),y);canyon.windpump(pen(m));plant(canyon.vanes,[m.clone().multiply(new T.Matrix4().makeTranslation(0,canyon.pumpTop,-.8))],{key:'vanes',code:'transformed.xy=rot(1.3*t)*transformed.xy;'})}
 for(const [s,l,y] of [[2930,30,.5],[3680,-29,-.4]])canyon.cart(pen(stand(s,l,groundAt(s,l)-.35,y)));
 plant(canyon.eagle,[[1770,-90,34],[2010,-60,100],[2350,40,100],[2570,-10,100],[2770,30,80]].map(([s,l,y],i)=>stand(s,l,y,i,1.6)),{key:'eagle',reach:46,code:'transformed.y+=abs(transformed.x)*.35*sin(t*5.)*smoothstep(.2,.7,sin(t*.5));transformed=orbit(transformed,26.,t*.22,.35);'})
}
// What people and beasts left on the plain of the sandstorm: a ghost town with its
// mine, and bones that bend over the road.
function plain(){
 const {pen,stand,plant}=azure,there=(s,l,turned=0,k=1,sunk=.2)=>stand(s,l,groundAt(s,l)-sunk,turned,k);
 [[3558,21],[3572,-20],[3575,22],[3591,-21],[3594,20.5],[3610,-20],[3616,22],[3631,-22]].forEach(([s,l],i)=>canyon.saloon(pen(there(s,l+Math.sign(l)*out(s,Math.sign(l)),.06*sin(i*2),1,-.3)),i,i%3===0));
 canyon.tank(pen(there(3640,27)));canyon.tank(pen(there(3540,-31,.4,.8)));canyon.headframe(pen(there(3654,-38,.3,1.1)));
 canyon.ribs(pen(stand(3826,0,0,-PI/2)),15.5,17);canyon.skull(pen(there(3812,25,-PI/2+.5,1.25,1.7)));
 // Tumbleweeds hop beside the road, along with the wind.
 plant(canyon.tumbleweed,Array.from({length:26},(_,i)=>{const d=i%2?1:-1,s=3310+28*i;return there(s,d*(19+out(s,d)+22*dice(i,1)),0,.8+.5*dice(i,2),-.9)}),{key:'weed',reach:32,
  code:'transformed.xy=rot(-3.*t)*transformed.xy;transformed.y+=.8*abs(sin(t*2.3));transformed.x+=22.*sin(t*.11);'})
}
// A fall from y down to foot (both above the sea), w wide, l metres beside the road
// and turned toward who comes. With mist at its foot.
function fall(s,l,w,y,foot,turned,k){
 const m=azure.stand(s,l,-centers[s].y,turned),p=azure.pen(m);
 p.box(0,y-1,6,w*1.1,1.4,16,canyon.hue(y),surface.rock);
 mist.cascades(m,[[w,y+.5,foot,0]]);
 for(const d of [-1,1])for(let i=0;i<5;i++)p.box(d*(w*.72+1.5*dice(k,i)),mix(foot,y+3,(i+.5)/5),3,w*.45,(y-foot+8)/5,9+3*dice(k,i+5),canyon.hue(mix(foot,y,(i+.5)/5)),surface.rock);
}
// Fire in bowls beside the road at [s, metres to the side].
function fires(list){
 const {stand,plant}=azure,places=list.map(([s,l,k=1.3])=>stand(s,l,groundAt(s,l)-.1,0,k));plant(ruins.brazier,places);
 azure.fires(places.map(m=>m.clone().multiply(new T.Matrix4().makeTranslation(0,3.55,0))))
}
// The two kings that guard the city, and smaller ones along the wall on the way there.
const kings=()=>{
 const {pen,stand,plant}=azure;
 for(const d of [-1,1])ruins.king(pen(stand(1990,0,0,-PI/2).multiply(new T.Matrix4().makeTranslation(d*27.5,0,0)).multiply(new T.Matrix4().makeRotationY(d*.12).scale(V(1.15,1.15,1.15)))),d+1);
 plant(ruins.king,[1646,1702,1758,1814,1870,1926].map(s=>stand(s,21.5,groundAt(s,21.5)-.4,-.35,.42)),{k:1})
};
const kingFires=()=>fires([[1618,12.4],[1674,12.4],[1730,12.4],[1786,12.4],[1842,12.4],[1898,12.4],[1968,-14.5,2],[1968,14.5,2]]);
// The street of the city: [s, side, kind, width, height].
const fronts=[[2036,1,1,31,36],[2040,-1,0,32,40],[2083,1,2,29,33],[2086,-1,1,31,38],[2130,1,0,33,42],[2134,-1,2,29,32],[2178,1,1,31,36],[2182,-1,0,32,41],[2226,1,0,31,38],[2230,-1,1,31,35],[2274,1,2,29,33],[2278,-1,1,31,37],[2320,1,1,30,34],[2324,-1,2,29,30]];
function carvedCity(a,b){return ()=>{
 const {pen,stand}=azure;
 for(const [s,d,k,w,h] of fronts)if(s>=a&&s<b){const m=stand(s,d*21.5,drop(s,d*21.5)),y=centers[s].y;ruins.front(pen(m),k,w,h,v=>canyon.hue(v+y))}
 // Houses of clay stand on the rock above them.
 fronts.forEach(([s,d,,,h],i)=>{if(s>=a&&s<b&&i%2&&s<2320)ruins.pueblo(pen(stand(s+20,d*30,h-7,.1*sin(i))),i)})
}}
const cityStreet=()=>{
 const {pen,stand}=azure;
 [[2060,23,1],[2108,21,2],[2204,22,3],[2252,24,0],[2300,20,5]].forEach(([s,y,k])=>ruins.canopy(pen(stand(s,0,0,-PI/2)),k,22,y));
 for(const [s,y,k] of [[2158,17,1],[2342,15,2]])ruins.footbridge(pen(stand(s,0,y,-PI/2)),25,k);
 for(const s of [2050,2096,2146,2192,2240,2288,2330])azure.garland(pen(stand(s,0,0,PI/2)),44,10.5);
 // The pavement, wider than side() draws it in the colour of the city.
 for(let s=2004;s<2352;s+=4)for(const d of [-1,1]){const l=9.6+out(s,d),r=9.6+out(s+4,d),p=(s,l,h=.12)=>at(s,d*l,groundAt(s,d*l)+h);for(const [u,v] of [[0,4],[4,8.4],[8.4,12.6]])quad(surface.plaster,p(s,l+u),p(s,l+v),p(s+4,r+v),p(s+4,r+u),(s/4+u)%2?0xd8a878:0xc89464)}
 for(let s=2012,k=0;s<2340;s+=13,k++)for(const d of [-1,1])if(dice(k,d+2)<.62){const e=s+3*dice(k,d),l=d*(13.4+out(s,d));ruins.stall(pen(stand(e,l,groundAt(e,l)+.12)),2*k+d+1)}
 for(let s=2008,k=0;s<2346;s+=3.4,k++){const l=(k%2?1:-1)*(11.4+6*dice(k,2)**2);if(dice(k,1)<.7)azure.passer(pen(stand(s,l,groundAt(s,l)+.12,6*dice(k,3))),k)}
 fires([2022,2064,2112,2160,2206,2252,2300,2344].flatMap(s=>[[s,-11.2],[s,11.2]]));
};
// The oasis: palms and tents round a pool, with a fall from the rock.
function oasis(){
 const {pen,stand,plant}=azure,palms=[[],[]],green=[[],[]],reeds=[],tents=[[2388,19,0],[2412,24,1],[2446,20,2],[2474,25,3],[2546,-21,4],[2392,-24,5]];
 for(let k=0;k<150;k++){const s=2356+216*dice(k,1),d=dice(k,2)<.55?-1:1,l=d*(14.5+out(s,d)+(d<0?62:34)*dice(k,3)),g=groundAt(s,l),y=landAt(s,l);if(y<-7.4||y>14||abs(groundAt(s,l+2*d)-g)>1.6)continue;if(k%5<3&&!tents.some(([a,b])=>abs(a-s)<9&&abs(b-l)<9))palms[k%2].push(stand(s,l,g-.3,6*dice(k,4),1+.55*dice(k,5)));green[k%2].push(stand(s+2,l+2*d,groundAt(s+2,l+2*d)-.15,6*dice(k,6),.9+.6*dice(k,7)))}
 for(let k=0;k<70;k++){const s=2400+130*dice(k,8),l=-(16+75*dice(k,9)),y=landAt(s,l);if(y>-8.1&&y<-6.6)reeds.push(stand(s,l,groundAt(s,l)-.1,6*dice(k,1),1.5))}
 palms.forEach((list,k)=>plant(azure.palm,list,{k,tree:true}));green.forEach((list,k)=>plant(mist.fern,list,{k,detail:true}));plant(mist.fern,reeds,{k:2});
 tents.forEach(([s,l,k])=>ruins.tent(pen(stand(s,l,groundAt(s,l),.3*sin(k*2),1.25)),k));
 [[2430,15.5,1.2,0],[2434,18.5,.8,1],[2462,16,2.4,0],[2500,17,-1,0],[2504,21,.4,1],[2380,-16,2,0]].forEach(([s,l,y,k])=>ruins.camel(pen(stand(s,l,groundAt(s,l),y,1.25)),k));
 for(let k=0;k<12;k++)azure.passer(pen(stand(2380+13*k,(k%4?1:-1)*(14+3*dice(k,1)),groundAt(2380+13*k,(k%4?1:-1)*15),6*dice(k,2))),k+60);
 const lilies=[];for(let k=0;k<60;k++){const s=2410+110*dice(k,3),l=-(24+60*dice(k,4));if(landAt(s,l)<-8.6)lilies.push(stand(s,l,-7.95-centers[floor(s)].y,6*dice(k,5),1+dice(k,6)))}plant(mist.lily,lilies,{k:1,detail:true});
 fires([[2372,12.5],[2372,-12.5],[2440,13],[2520,13],[2520,-13]])
}
const falls=()=>{fall(1868,-158,20,112,-9,.75,1);fall(1936,-152,14,106,-9,.75,2);fall(1800,-156,15,108,-9,.75,4)};
const oasisFall=()=>fall(2505,-70,22,84,-9,.75,3);
// Beyond the arch people live against the walls, in houses of clay.
function cliffHouses(){
 const {pen,stand}=azure;
 for(const [s,l,k] of [[2634,-21,1],[2640,21,2],[2664,-22,3],[2672,22,4],[2698,-24,5],[2708,24,6],[2734,-29,8],[2744,30,9]])ruins.pueblo(pen(stand(s,l,groundAt(s,l),.12*sin(k*3))),k);
 for(const [s,l,k] of [[2612,15,1],[2650,-15.5,2],[2688,15.5,5],[2726,-17,7]])ruins.stall(pen(stand(s,l,groundAt(s,l))),k);
 for(let k=0;k<16;k++){const s=2608+9*k,l=(k%2?1:-1)*(13.5+4*dice(k,5));azure.passer(pen(stand(s,l,groundAt(s,l),6*dice(k,6))),k+90)}
 fires([[2618,-13],[2654,13],[2694,-13],[2730,13]])
}
// What the sand buried: pillars and obelisks along the road, a temple of steps, and
// the head and hand of a king.
function buried(){
 const {pen,stand,plant}=azure,ahead=(s,l,k=1,turned=0)=>stand(s,0,landAt(s,l)-at(s).y,-PI/2).multiply(new T.Matrix4().makeTranslation(-l,0,0)).multiply(new T.Matrix4().makeRotationY(turned)).multiply(new T.Matrix4().makeScale(k,k,k));
 ruins.ziggurat(pen(ahead(3405,88,1.2,-.3)));
 ruins.bust(pen(ahead(3452,-40,3.3,.45).multiply(new T.Matrix4().makeRotationZ(.2)).multiply(new T.Matrix4().makeTranslation(0,-1.6,0))),0);ruins.hand(pen(ahead(3408,-27,2,.3)));
 for(let s=3282,i=0;s<3440;s+=26,i++)for(const d of [-1,1]){const l=d*(21+out(s,d));if(d<0&&s>3395)continue;if(i%3===1)ruins.obelisk(pen(ahead(s,l)),i+d+1);else ruins.pillar(pen(ahead(s,l,1,i)),(i*3+(d>0?1:0))%4)}
 fires([3270,3322,3374,3426].flatMap(s=>[[s,-12.6,1.5],[s,12.6,1.5]]))
}
// Mist Valley. Its waterfall comes down from the cliff in three steps between
// pillars of basalt: [how far from the road, height above the sea].
const steps=[[-93,138],[-76,88],[-59,40],[-42,-9]];
function waterfall(s,turned){
 // It is turned toward the start.
 const {stand,pen}=azure,o=centers[s].y,move=(x,y,z)=>new T.Matrix4().makeTranslation(x,y,z),face=stand(s,0,-o,PI).multiply(move(0,0,62)).multiply(new T.Matrix4().makeRotationY(turned)).multiply(move(0,0,-62)),p=pen(face),shelves=[];
 for(let i=0;i<3;i++){
  const [l,y]=steps[i],[,foot]=steps[i+1],w=[17,25,34][i],z=-l-(i?0:4);
  // The shelf that the water falls from, open in the middle, and rocks at its foot.
  mist.pillars(p,i+3,-w/2-3,w/2+3,z,24,y-1,foot-8);
  for(const d of [-1,1])mist.pillars(p,i*7+d+40,min(d*(w/2+5),d*(w/2+60-8*i)),max(d*(w/2+5),d*(w/2+60-8*i)),z-2-3*i,30,y+9-3*i,foot-9);
  p.box(0,y-.9,z+5,w,1.4,14,0x4c5150,surface.rock);
  shelves.push([w,y+.6,foot,z-1.6]);
  for(let k=0;k<7;k++)p.put('bud',(k-3)*w*.17,foot+.8,z-10-3*dice(k,i),2.2+dice(k,2),2.4,2.2,[0x4c5150,0x5b605c][k%2],surface.rock,k)
 }
 mist.cascades(face,shelves);
 const arc=mist.rainbow(36);arc.matrixAutoUpdate=false;arc.matrix.copy(face).multiply(new T.Matrix4().makeRotationY(-.1)).multiply(move(2,24,46));arc.castShadow=false;group.add(arc)
}
// A small flock climbs through the span as the car clears the first gate.
// Position follows the approach, wingbeats follow the clock, so even a
// standing start at the gate leaves the whole crossing in view.
function herons(){
 const birds=[];
 for(let i=-4;i<=4;i++){
  const s=219+4*i+dice(i,3),h=8+.52*abs(i)+1.6*dice(i,7);
  birds.push(azure.stand(s,0,h,-PI/2,.83+.14*dice(i,5)).setPosition(at(s,-2.7*abs(i),h)))
 }
 azure.plant(p=>{
  const white=0xfff9df,slate=0x304258;
  p.put('bud',0,0,0,.98,.25,.25,white);
  p.put('bud',-1,.24,0,.39,.2,.17,white);
  p.face([-1,.36,0],[-1.95,.28,0],[-1,.21,0],[-.62,.21,0],0xee9837);
  for(const d of [-1,1]){
   const wing=(x,t)=>[x,.5*sin(PI*t),d*t*2.35];
   p.face(wing(-.6,0),wing(-.56,.55),wing(.5,.55),wing(.6,0),white);
   p.face(wing(-.56,.55),wing(.3,1),wing(.72,.93),wing(.5,.55),slate)
  }
 },birds,{key:'herons',reach:90,code:`
  float span=abs(transformed.z),side=clamp((metres-139.)*.27,-34.,34.);
  transformed.y+=span*(.4*sin(6.4*t)+.12)+.19*side;
  transformed.xz=rot(.65+.16*sin(t))*transformed.xz;
  transformed.z-=.73*side;
  transformed.x-=side;
  transformed*=smoothstep(0.,75.,metres)*(1.-smoothstep(225.,290.,metres));
 `})
}
// The red suspension bridge over the gorge: two gates, cables with lanterns and
// ropes down to the deck.
function hangingBridge([a,b]){
 const {pen,stand,plant}=azure,L=10.9,H=34,gates=[a+4,b-4],line=s=>{const m=(a+b)/2,h=(b-a)/2-4;return s<a+4?(H-1)*(s-a+34)/38:s>b-4?(H-1)*(b+34-s)/38:3+(H-4)*((s-m)/h)**2};
 for(const s of gates)mist.gate(pen(stand(s,0,0,-PI/2)),L,H+1);
 const lamps=[];
 for(const d of [-1,1])for(let s=a-32,i=0;s<b+32;s+=5,i++){
  const f=(s,h=0)=>at(s,d*L,line(s)+h),e=s+5;
  {const w=.22,h=.44,side=at(s,d*(L+w)).sub(at(s,d*L));for(const v of [side,side.clone().negate()])quad(solid,f(s).add(v),f(e).add(v),f(e,h).add(v),f(s,h).add(v),0x8a2c20);quad(solid,f(s,h).sub(side),f(s,h).add(side),f(e,h).add(side),f(e,h).sub(side),0xa83a28)}
  if(s>a+6&&s<b-6){box(s,d*L,line(s)/2-.6,.13,line(s)+1.2,.13,0x8a2c20);if(i%2)lamps.push(stand(s+2.5,d*L,line(s+2.5)-1,0,1))}
 }
 plant(p=>{p.box(0,.55,0,.05,.6,.05,0x3a2622);p.put('drum',0,0,0,.42,.62,.42,0xffb45e,lit);for(const y of [-.36,.36])p.put('drum',0,y,0,.3,.12,.3,0x3a2622)},lamps,{key:'lantern',code:'transformed.xy=rot(.12*sin(t*1.7))*transformed.xy;'});
 // Stone blocks hold the ends of the cables, and a railing of red beams runs
 // between the ropes.
 for(const s of [a-32,b+32])for(const d of [-1,1]){const y=groundAt(s,d*L)-3,top=line(s)+1.6;box(s,d*L,(y+top)/2,2.6,top-y,4.6,mist.stones[1],surface.rock);box(s,d*L,top+.2,3.2,.5,5.2,mist.stones[3],surface.rock)}

 for(let s=a+6;s<b-6;s+=6)for(const d of [-1,1]){box(s,d*L,.9,.3,2,.3,mist.vermilion);for(const y of [.8,1.7]){const p=at(s,d*L,y),q=at(s+6,d*L,y),h=V(0,.16,0);quad(solid,p,q,q.clone().add(h),p.clone().add(h),mist.vermilion)}}
}
// Where trees would hide what the road leads to: from, to, metres to the side and
// how wide the view must stay.
const views=[[-10,215,-62,24],[-10,215,0,14],[0,270,215,34],[490,800,0,16],[320,500,205,16]];
const inView=(s,p)=>views.some(([from,to,l,wide])=>{
 if(s<from-20||s>to+30)return false;const a=at(from),b=at(to,l).sub(a),q=p.clone().sub(a),t=(q.x*b.x+q.z*b.z)/(b.x*b.x+b.z*b.z);
 return t>-.05&&t<1.05&&abs(q.x*b.z-q.z*b.x)/Math.hypot(b.x,b.z)<6+wide*max(0,t)
});
const wet=(s,l)=>landAt(s,l)<-6.5,gorge=s=>within([[150,280]],s),clear=s=>gorge(s)||abs(s-400)<9||abs(s-806)<24;
// The giant trees from a to b, lighter ones further from the road. None between the
// start and the sun over the lake.
const jungle=(a,b)=>()=>{
 const {stand,plant}=azure,near=[],far=[];
 for(let s=a,k=a;s<b;s+=8)for(const d of [-1,1])for(let r=0;r<5;r++){
  k++;const e=s+8*dice(k,1),l=d*(16+out(e,d)+r*(r<2?13:24)+9*dice(k,2)),g=groundAt(e,l);if(dice(k,3)>[.36,.4,.42,.4,.36][r]||d>0&&e<75||wet(e,l)||inView(e,at(e,l))||clear(e)&&r<2||gorge(e))continue;
  if(abs(groundAt(e,l+3*d)-g)<7)(r<2?near:far).push(stand(e,l,g-1.6,6*dice(k,8),k%7/14+.8))
 }
 for(const v of [0,1,2])plant(mist.giant,near.filter((_,i)=>i%3===v),{k:v,tree:true});for(const v of [3,4])plant(mist.giant,far.filter((_,i)=>i%2===v-3),{k:v,tree:true})
};
// What grows between them beside the road.
const undergrowth=(a,b)=>()=>{
 const {stand,plant}=azure,lists={fern:[],stone:[],shrooms:[]};
 for(let s=a,k=a;s<b;s+=8)for(const d of [-1,1])for(let r=0;r<4;r++){k++;const e=s+8*dice(k,4),l=d*(11.2+out(e,d)+12*dice(k,5)**1.5),kind=dice(k,6);if(gorge(e)||wet(e,l)||abs(e-806)<14)continue;lists[kind<.62?'fern':kind<.86?'stone':'shrooms'].push(stand(e,l,groundAt(e,l)-.15,6*dice(k,8),k%7/14+.8))}
 for(const name in lists)for(const v of [0,1])plant(mist[name],lists[name].filter((_,i)=>i%2===v),{k:v+1,detail:name!=='stone'})
};
// A giant that fell across the road: its roots stand on the right.
function fallenGiant(s){const p=azure.pen(azure.stand(s,0,0,-PI/2)),x=l=>-l;mist.fallen(p,x(21),x(-64),11.5,16);mist.rootplate(p,x(21.5),10,8.5);for(let i=0;i<5;i++)p.put('bud',x(21+3*dice(i,1)),groundAt(s,22)+1.2,8*dice(i,2)-4,2.6,2.8,2.6,mist.stones[i%4],surface.rock,i)}
// Red gates over the climb, one behind the other, and blossom trees beside them and
// at the start.
const gates=[];for(let s=1096;s<=1372;s+=23)gates.push(s);
const redGates=()=>azure.plant(p=>mist.arch(p,10.8,12),gates.map(s=>azure.stand(s,0,0,-PI/2)));
const blossoms=(a,b,step)=>()=>{
 const {stand,plant}=azure,trees=[[],[],[]];
 for(let s=a,k=a+90;s<b;s+=step)for(const d of [-1,1])for(let r=0;r<3;r++){
  k++;const e=s+step*dice(k,1),l=d*(14.5+out(e,d)+r*11+5*dice(k,2)),g=groundAt(e,l);if(dice(k,3)>[.85,.6,.4][r]||gorge(e)||inView(e,at(e,l))||abs(groundAt(e,l+3*d)-g)>7)continue;
  trees[k%3].push(stand(e,l,g-.4,6*dice(k,4),.85+.5*dice(k,5)))
 }
 trees.forEach((list,k)=>plant(mist.blossom,list,{k,tree:true}))
};
// Old ones that lean over the road, between the gates; at the start on the side of the lake only,
// for the view of the waterfall.
const bowers=(a,b,step,left)=>()=>{
 const {stand,plant}=azure,trees=[[],[]];
 for(let s=a,k=a;s<b;s+=step){const d=++k%2&&left?-1:1,l=d*(10.6+out(s,d)),g=groundAt(s,l);if(g<-3)continue;trees[k%4>>1].push(stand(s,l,g-.3,(d>0?PI:0)+.5*(dice(k,3)-.5),.92+.2*dice(k,4)))}
 trees.forEach((list,k)=>plant(mist.bower,list,{k,tree:true}))
};
// The temple in the woods: a gate over the road under a tower with four faces, lower
// towers beside it, galleries, and pillars along the way there.
function temple(s){
 const {pen,stand,plant}=azure,frame=stand(s,0,0,-PI/2),g=pen(frame),rock=surface.rock,side=(d,x)=>pen(frame.clone().multiply(new T.Matrix4().makeTranslation(d*x,0,0)));
 // The passage narrows toward its top in steps, as they built before the arch.
 for(const d of [-1,1]){
  for(let i=0;i<7;i++){const h=[4,2.4,1.5,1.4,1.3,1.2,1.2][i],y=[-1.4,2.6,5,6.5,7.9,9.2,10.4][i],inner=i<3?10.4:10.4-1.5*(i-2)**1.25;g.box(d*(inner+19)/2,y+h/2,0,19-inner,h,9.5-.3*(i%2),mist.stones[(i+(d>0))%4],rock)}
  g.box(d*10.9,5.2,-5.1,1.6,9.5,.9,0x9a9a86,rock);g.box(d*18.4,5.2,-5.1,1.8,9.5,.9,0x9a9a86,rock);
  // A guard in each niche.
  g.put('bud',d*14.6,2.5,-5.4,1.5,2,1,0xa6a690,rock);g.put('ball',d*14.6,5.1,-5.5,.85,1,.85,0xa6a690,rock);g.put('cone',d*14.6,6.6,-5.4,.7,1.4,.7,0x9a9a86,rock);
  mist.prasat(side(d,17.5),d+5,4.6,11.5,5);
  // Galleries into the woods, broken off at their ends.
  for(let i=0;i<5;i++){const l=23+i*6.2,y=groundAt(s,-d*l)-1,h=8.4-1.1*i;g.box(d*l,y+h/2,0,6.1,h,6,mist.stones[(i+2)%4],rock);g.box(d*l,y+h*.55,-3.1,2,h*.5,.3,0x3a3c34,rock);g.box(d*l,y+h+.3,0,6.4,.7,7,0xa8a894,rock);if(i%2===0)g.put('bud',d*l,y+h+.9,0,2.6,.9,2.6,mist.moss[i%3],surface.leaf)}
  mist.prasat(side(d,52),d+20,5.4,groundAt(s,-d*52)-2,6)
 }
 g.box(0,12.7,0,38.6,2.4,9.8,0x8f917e,rock);g.box(0,14.1,0,39.6,.6,10.6,0xa8a894,rock);
 mist.prasat(g,11,8.2,14.2,6);
 mist.roots(g,13,12.6,-5.3,3);mist.roots(g,-15.5,12.6,-5.3,9,5);
 for(const v of [0,1,2,3])plant(mist.column,[...Array(16).keys()].filter(i=>i%4===v).map(i=>{const d=i%2?1:-1,e=s-20-9*(i>>1),l=d*(14+out(e,d));return stand(e,l,groundAt(e,l)-.4,i,1)}),{k:v});
 plant(mist.lantern,[...Array(12).keys()].map(i=>{const d=i%2?1:-1,e=s+16-18*(i>>1),l=d*(10.8+out(e,d));return stand(e,l,groundAt(e,l)-.1)}))
}
// A red gate and lilies in the lake beside the road.
function lake(){
 const {pen,stand,plant}=azure,[s,l]=[500,205],o=stand(s,l,-8-centers[s].y,-.8,1.3);mist.gate(pen(o),8,18);
 const list=[];for(let k=0;k<150;k++){const e=420+200*dice(k,1),m=130+170*dice(k,2);if(!wet(e,m)||landAt(e,m)>-8.6)continue;list.push(stand(e,m,-7.95-centers[floor(e)].y,6*dice(k,3),1.2+1.2*dice(k,4)))}
 for(const v of [0,1])plant(mist.lily,list.filter((_,i)=>i%2===v),{k:v,detail:true})
}
// Flowers and stone pines on the way up the ridge, from a to b.
const ridge=(a,b)=>()=>{
 const {stand,plant}=azure,flowers=[[],[],[]],pines=[[],[]],stones=[[],[]];
 for(let s=a,k=a*3;s<b;s+=3.4)for(const d of [-1,1]){
  if(bridge(s)||bridge(s+4)){k+=4;const l=d*(24+60*dice(k,7)),g=groundAt(s,l);if(dice(k,6)<.3&&!farmed(s,d,abs(l)))pines[k%2].push(stand(s,l,g-.6,6*dice(k,8),1.2+.6*dice(k,9)));continue}
  for(let r=0;r<3;r++){k++;const e=s+3*dice(k,1),l=d*(10.6+out(e,d)+(r?5+16*dice(k,2):4*dice(k,2))),g=groundAt(e,l);if(dice(k,3)<.72&&abs(groundAt(e,l+d)-g)<2.2)flowers[floor(3*dice(floor(e/22),d))].push(stand(e,l,g-.05,6*dice(k,4),.9+.5*dice(k,5)))}
  k++;if(dice(k,6)<.42){const e=s,l=d*(17+out(e,d)+70*dice(k,7)),g=groundAt(e,l);if(!farmed(e,d,abs(l))&&(d>0||e<4360||e>4600))pines[k%2].push(stand(e,l,g-.6,6*dice(k,8),1+.6*dice(k,9)))}
 }
 // A row along the road before the village, on the land side: the sea stays free.
 for(let s=max(a,4590),k=0;s<min(b,5004);s+=19){const e=s+7*dice(++k,1),l=12.4+out(e,1)+2*dice(k,2);if(!bridge(e)&&abs(groundAt(e,l+1)-groundAt(e,l))<1.5)pines[k%2].push(stand(e,l,groundAt(e,l)-.5,6*dice(k,8),1.05+.3*dice(k,9)))}
 for(let s=a,k=a;s<b;s+=11)for(const d of [-1,1]){k++;const l=d*(12.5+out(s,d)+30*dice(k,2)**2);if(dice(k,1)<.6&&abs(groundAt(s,l+d)-groundAt(s,l))<1){stones[k%2].push(stand(s,l,groundAt(s,l)-.5,6*dice(k,3),.7+1.3*dice(k,4)))}}
 stones.forEach((list,k)=>plant(mist.stone,list,{k:k+1}));
 flowers.forEach((list,k)=>plant(mist.meadow,list,{k,detail:true}));pines.forEach((list,k)=>plant(azure.pine,list,{k:k+1,tree:true}))
};
// The farm on the slope above the ridge road: rows of lavender and vines along the hill, on terraces
// behind walls of dry stone, and its house among cypresses. [from, to, nearest, furthest, vines]
const plots=[[4408,4496,80,148],[4512,4580,70,138,1],[4594,4682,56,126]],farmed=(s,d,l)=>d>0&&s>4396&&s<4694&&l>50&&l<160;
function farm(){
 const {pen,dice,pick}=azure,way=V(),c=new T.Color(),spot=(s,l,up)=>{const p=at(s,l);p.y=terrain.facet(p.x,p.z)+up;return p},grow=(s,l,up,wide,col,made,light=1)=>spray(spot(s,l,up),way.set(.15*sin(s),.95,.1).normalize(),wide,c.set(col).multiplyScalar(light),made);
 for(const [a,b,near,far,vines] of plots){
  let r=0;for(let l=near;l<far;l+=vines?2.9:2.05,r++)for(let s=a,k=0;s<b;s+=vines?1.1:.8,k++){
   const m=r*997+k,e=s+.25*dice(m,1),n=l+.3*dice(m,2),light=.86+.28*dice(m,3);
   if(vines){grow(e,n,.55,1.35,pick([0x5f8f38,0x76a244,0x4f7c30],m,4),surface.maple,light);grow(e+.4,n,1.15,1.5,pick([0x7cab48,0x92b850,0x689a3c],m,5),surface.maple,light)}
   else{grow(e,n,.2,1,0x8a9a6c,surface.aspen,light);grow(e+.2,n,.55,1.2,pick([0x8c5ed8,0xa076ea,0x764ac4],m,4),surface.cypress,light)}
  }
  // The walls between the terraces, stone on stone.
  for(const l of [near-1.6,far+1.2])for(let s=a-2;s<b+2;s+=4){
   const f=(e,n,up)=>spot(e,n,up),[p,q]=[s,s+4],top=.85+.2*dice(s,l);
   quad(surface.ashlar,f(p,l,-.6),f(q,l,-.6),f(q,l,top),f(p,l,top),0xc9b89a);quad(surface.ashlar,f(p,l,top),f(q,l,top),f(q,l+.7,top),f(p,l+.7,top),0xd8c8aa);quad(surface.ashlar,f(q,l+.7,-.6),f(p,l+.7,-.6),f(p,l+.7,top),f(q,l+.7,top),0xc9b89a)
  }
 }
 const place=(s,l,turn=0,size=1)=>{const m=azure.stand(s,l,0,turn,size),p=spot(s,l,-.4);return m.setPosition(p)};
 azure.villa(pen(place(4504,104,-PI/2)),1);azure.villa(pen(place(4587,96,-PI/2)),2);
 forest.plant(azure.cypress,[[4499,95],[4503,92],[4509,96],[4497,117],[4511,118],[4582,86],[4588,83],[4593,88],[4581,110]].map(([s,l],i)=>place(s,l,i,1+.3*dice(i))),{k:0});
 forest.plant(azure.pine,[[4402,140],[4506,146],[4584,134],[4590,142]].map(([s,l],i)=>place(s,l,i,1.2)),{k:1})
}
// White wind turbines along the ridge, in sight all the way up.
function turbines(){
 const {stand,plant}=azure,list=[[4470,150],[4560,128],[4650,112],[4740,100],[4830,88],[4910,76]].map(([s,l],i)=>stand(s,l,groundAt(s,l)-2,-PI/2-angles[s]+angles[4650]-.35,1));
 plant(mist.mast,list);plant(mist.rotor,list.map(m=>m.clone().multiply(new T.Matrix4().makeTranslation(0,mist.hub,-3.4))),{key:'rotor',code:'transformed.xy=rot(.8*t)*transformed.xy;'})
}
// Walls of mossy basalt behind the woods.
const slate=[0x8f9484,0x7a8276,0xa2a390,0x868b78,0xb0ae9a],mistWalls=(a,b,sides)=>()=>canyon.cliffs(a,b,{reach:230,land:reliefAt,sides,walls:slate,ledge:[0x5f8a3a,0x6f9a44,0x4d7734],cell:11,thick:7});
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
  cottage(s,d*(9.9+out(s,d)),k,{street:true,w:10.4+1.4*dice(k,8),d:9,h:d<0?3.6+3*floor(1.6*dice(k,9)):6.4+3*floor(3*dice(k,9))})
 }
 for(let s=5196,k=100;s<5460;s+=14)for(let i=0;i<5;i++){k++;if(dice(k,8)<.82&&(abs(s-5290)>18||i>2))cottage(s+5*dice(k,6),29+i*14+5*dice(k,7),k,{w:8+3*dice(k,9),d:8,h:3.6+3*floor(2.4*dice(k,3))},.5*dice(k,11)-.25)}
 for(let s=5200,k=300;s<5452;s+=15)for(let i=0;i<4;i++){k++;if(dice(k,8)<.78)cottage(s+6*dice(k,6),-(27+i*15+5*dice(k,7)),k,{w:8+3*dice(k,9),d:8,h:3.6+3*floor(2*dice(k,3))},.5*dice(k,11)-.25)}
 azure.church(pen(stand(5290,40,groundAt(5290,40)+.5,-.35,1.15)),-12);
 // Windmills on the ridge, with turning sails.
 const mills=[[5148,60],[5168,82],[5192,100]].map(([s,l])=>stand(s,l,groundAt(s,l)+4,-1.1,1.25));
 mills.forEach(m=>azure.mill(pen(m)));plant(azure.sails,mills.map(m=>m.clone().multiply(new T.Matrix4().makeTranslation(0,5.2,-6.1))),{key:'mill',code:'transformed.xy=rot(.45*t)*transformed.xy;'});
 // Paving between the road and the doors.
 for(let s=5196;s<5448;s+=4)for(const d of [-1,1]){const l=6.5+out(s,d),p=(s,l)=>at(s,d*l,groundAt(s,d*l)+.12);quad(surface.ashlar,p(s,l+1),p(s,l+5),p(s+4,l+5),p(s+4,l+1),0xe6d8bc)}
 // Jars of flowers at the doors, and tables in the sun.
 const jars=[[],[],[]],tables=[[],[]];for(let s=5200,k=0;s<5452;s+=2.6,k++)for(const d of [-1,1]){const l=d*(8.5+out(s,d)+.7*dice(k,d+3)),m=stand(s,l,groundAt(s,l)+.12,6*dice(k,1),.9+.5*dice(k,2));if(abs(s-5330)<9)continue;if(dice(k,d+5)<.5)jars[(k+d+3)%3].push(m);else if(dice(k,d+7)<.24)tables[k%2].push(m)}
 jars.forEach((list,k)=>plant(azure.pot,list,{k,small:true}));tables.forEach((list,k)=>plant((p,k)=>azure.parasol(p,k,true),list,{k,small:true}));
 // Garlands and flower tubs in the street, and trees between the houses.
 for(const s of [5222,5272,5312,5372,5422])azure.garland(pen(stand(s,0,0,PI/2)),2*(9.9+out(s,1)),6.6);
 const green=[];for(let k=0;k<90;k++){const s=5190+270*dice(k,1),l=dice(k,2)<.55?26+80*dice(k,3):-(24+62*dice(k,3));green.push(stand(s,l,groundAt(s,l)-.4,6*dice(k,4),.8+.6*dice(k,5)))}
 plant(azure.cypress,green,{detail:true,tree:true});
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
 const stone=[0xe0c4a0,0xb98f6c],put=(name,x,z,size,turn,green,reach)=>{const n=m.clone().multiply(new T.Matrix4().makeRotationY(turn).scale(V(size,size,size)).setPosition(x,0,z)),o=V().setFromMatrixPosition(n);azure.pen(n).crag(name,stone,green);if(reach)shoals.push([o.x,o.z,reach*size*1.5])};
 put('seaarch',0,0,1,0,40);for(const x of [-46,43]){const o=V(x,0,0).applyMatrix4(m);shoals.push([o.x,o.z,24])}
 put('stack',-88,10,.86,1,24,15);put('stack',84,-14,1.05,3,24,15);put('stack',116,26,.55,5,24,15);put('skerry',-126,-20,1.1,2,9,17);put('skerry',150,-6,.8,4,9,17);put('skerry',-62,44,.55,.6,9,17)
}
// Yachts race round the arch, on the water that shows all the way down from the ridge.
function regatta(){
 const {dice,plant}=azure,boats=[],arch=afar(5740,-.84,600,1.5,.35);
 for(let i=0;i<16;i++){
  const m=arch.clone().multiply(new T.Matrix4().makeTranslation(-300+40*i+20*dice(i,1),0,-150-150*dice(i,2)).multiply(new T.Matrix4().makeRotationY(1.1+.7*dice(i,3)))),[x,,z]=m.elements.slice(12);
  if([-60,0,60].every(d=>terrain.ground(x+d,z,{}).y<-9&&terrain.ground(x,z+d,{}).y<-9))boats.push(m)
 }
 for(const v of [0,1])plant(wild.racer,boats.filter((_,i)=>i%2===v),{k:2*v+1,key:'race',reach:40,code:'transformed.xy=rot(.13+.04*sin(t*.9))*transformed.xy;transformed.z-=26.*sin(t*.035);transformed.y+=.1*sin(t*.8);'})
}
// Stone pines on the cliffs between the village and the city.
function pines(){
 const {stand,plant}=azure,list=[];
 for(let s=5476,k=0;s<6092;s+=17)for(const d of [-1,1])for(let i=0;i<(d<0?2:7);i++){
  // None on the left before the view of the ship and the arch.
  k++;const l=d*(13+out(s,d)+i*(i<3?11:16)+7*dice(k,1)),e=s+9*dice(k,2);if(bridge(e-14)||bridge(e+14)||dice(k,3)<(d<0?.55:.4)||d<0&&s<5950)continue;
  list.push([stand(e,l,groundAt(e,l)-.5,6*dice(k,4),.85+.45*dice(k,5)),k%3])
 }
 for(const v of [0,1,2])plant(azure.pine,list.filter(p=>p[1]===v).map(p=>p[0]),{k:v+1,tree:true})
}
// Terraces with lemon trees down to the bay: [from, to], metres from the road.
function terraces(){
 const {pen,stand,plant}=azure,trees=[],cypress=[],flowers=[];
 for(const d of [-1,1])for(let j=0;j<(d<0?5:8);j++)for(let s=6512;s<6884;s+=6){
  const bed=d<0?9:5.4,l=16+j*bed,g=(s,l)=>groundAt(s,d*l)+.15,[near,far]=[l,l+bed],high=d>0?far:near;if(bridge(s)||bridge(s+6))continue;
  const p=(s,l,y)=>at(s,d*l,y),e=s+6,a=g(s,high),b=g(e,high),w=d>0?near:far;
  if(abs(g(s,far)-g(s,near))<.4)continue;
  quad(surface.grass,p(s,near,a),p(s,far,a),p(e,far,b),p(e,near,b),j%2?0x94a254:0x86984c);
  quad(surface.ledge,p(s,w,g(s,w)-1.2),p(e,w,g(e,w)-1.2),p(e,w,b+.35),p(s,w,a+.35),(s/6)%2?0xd2bd98:0xc6ae86);
  if(d>0&&dice(s,j+20)<.16)flowers.push(stand(s+3,w,b+.45,0));
  if(dice(s,j+9*d)<(d<0?.82:.6))trees.push(stand(s+3,d*(l+(d<0?bed/2:2.2)+1.6*dice(s,j)-.8),(a+b)/2,6*dice(s,j+3),.95+.35*dice(s,j+4)))
 }
 for(const v of [1,2,3])plant(azure.drape,flowers.filter((_,i)=>i%3===v-1),{k:v});
 plant(azure.lemon,trees.filter((_,i)=>i%2),{k:1,detail:true,tree:true});plant(azure.lemon,trees.filter((_,i)=>i%2===0),{k:2,tree:true});
 for(const [s,l,k] of [[6546,74,1],[6610,80,2],[6676,72,3],[6742,84,4],[6806,76,5],[6590,-74,6],[6720,-70,7],[6800,-72,8]]){azure.villa(pen(stand(s,l,groundAt(s,l)+.8,.3*dice(k,1)-.15)),k);for(let i=0;i<5;i++)cypress.push(stand(s-14+7*i,l+12*dice(k,i)-4,groundAt(s,l)-.6,k*i,1+.5*dice(k,i+5)))}
 plant(azure.cypress,cypress,{detail:true,tree:true})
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
 plant(azure.cypress,green,{detail:true,tree:true});
 // Palms: a row on the promenade and one before the hotels.
 plant(azure.palm,[...each(7076,8240,16,s=>stand(s,line(s,1,13.9),.23,s*2.4,.95+.2*dice(s,1))),...each(7068,8240,16,s=>stand(s,line(s,-1,15.6),.23,s*1.7,.95+.25*dice(s,2)))],{tree:true});
 plant(azure.palm,each(plaza[0]+8,plaza[1],12,s=>[28,40].map(l=>abs(s-7501)>16&&stand(s,l,.23,s*l,1.05+.2*dice(s,l)))),{k:1,tree:true});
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
 // Pennants along the last bends: they stream along the road, away from the car.
 azure.pennants(Array.from({length:15},(_,k)=>8544+24*k).flatMap(s=>[-1,1].map(d=>stand(s,d*(8.7+out(s,d)),0,PI/2).multiply(new T.Matrix4().makeRotationY(d<0?PI:0)))));
 azure.flags([-1,1].flatMap(d=>Array.from({length:17},(_,k)=>stand(8868+12*k,d*(9+out(8868+12*k,d)),0,PI/2))));
 for(const d of [-1,1]){
  // On the bank, which slopes from the edge of the road (see side()).
  for(let s=8952,k=0;s<9012;s+=1.6,k++)if(dice(k,d+3)<.75){const edge=9.5+out(s,d),u=.4+1.8*dice(k,d+5);azure.passer(pen(stand(s,d*(edge+u),mix(.23,groundAt(s,d*(edge+2.625)),u/2.625),.6*dice(k,d+7)-.3)),3*k+d)}
 }
}
// A formation crosses the last headland, climbing away as the driver rounds
// the lighthouse. Each smoke ribbon follows the path of its own tail.
function flypast(){
 const frame=azure.stand(8992,0,39,-PI/2),reach=620;
 // Cross the vista before the last straight. Bend the whole formation,
 // including the trails, along the same shallow pull-up.
 const flight=`
  transformed*=1.68*smoothstep(8460.,8560.,metres);
  transformed.x+=clamp((8824.-metres)*1.46,-390.,390.);
  transformed.y+=.00086*transformed.x*transformed.x;
 `;
 const pos=[],rgba=[],index=[];
 azure.plant(p=>{
  for(const d of [-1,0,1]){
   const x=17*abs(d),y=8*d,z=11*d,c=[0x23b7db,0xfff9df,0xe64635][d+1];
   p.put('bud',x,y,z,8,1.3,1.38,c);
   p.put('bud',x-1.6,y+1,z,2.4,.74,.85,0x243650);
   for(const e of [-1,1]){
    p.face([x-3,y,z],[x+2,y-e*3,z+e*9],[x+3.4,y-e*3,z+e*9],[x+2,y,z],c,surface.plain);
    p.face([x+4,y,z],[x+6,y-e,z+e*3],[x+7,y-e,z+e*3],[x+7,y,z],c,surface.plain);
    p.box(x+2.7,y-e*3,z+e*9,1.5,.25,.24,c,lit)
   }
   p.face([x+3,y,z],[x+6,y+3,z],[x+7,y+3,z],[x+7,y,z],c);
   // Feather both edges and disperse the oldest smoke. One transparent
   // mesh for all three plumes, with no particle updates on the CPU.
   const colour=new T.Color(c).multiplyScalar(1.38);
   for(let i=0;i<=32;i++){
    const t=i/32,w=(.52+3.6*t)*(1-.67*t*t),a=1-T.MathUtils.smoothstep(t,.24,1);
    const n=pos.length/3;
    for(const k of [-1,-.46,.46,1]){
     pos.push(x+6+115*t,y+w*k+t*sin(i*.61+d),z);
     rgba.push(colour.r,colour.g,colour.b,abs(k)===1?0:a)
    }
    if(i)for(let j=n;j<n+3;j++)index.push(j-4,j-3,j,j,j-3,j+1)
   }
  }
 },[frame],{key:'flypast',reach,code:flight});
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(rgba,4));g.setIndex(index);
 const smoke=new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true});
 const trails=new T.InstancedMesh(g,moving(smoke,'trails',flight),1);
 trails.setMatrixAt(0,frame);trails.computeBoundingSphere();trails.boundingSphere.radius+=reach;group.add(trails)
}
// Balloons that rise with the sun beyond the finish.
function balloons(){
 const {plant,stand}=azure,a=angles[total],o=at(total);
 // Where each floats: how far beyond the finish, to the side and up.
 const places=[[300,-120,90],[420,60,120],[520,-40,88],[640,210,95],[700,-260,150],[780,90,85],[860,-90,170],[960,300,130],[1050,20,95],[1120,-330,80],[1240,170,190],[1350,-160,120],[380,190,76],[560,-210,100],[900,-420,60]];
 for(const k of [0,1,2,3,4])plant(azure.balloon,places.filter((_,i)=>i%5===k).map(([f,l,h],i)=>new T.Matrix4().makeRotationY(k+i).scale(V(1.7,1.7,1.7)).setPosition(o.x+sin(a)*f+cos(a)*l,h,o.z-cos(a)*f+sin(a)*l)),{k,key:'float',code:'transformed+=vec3(3.*sin(t*.05),2.*sin(t*.13),0.);'})
}
const quarters=[['city east',cityFrom-40,7300],['city',7300,7620],['city west',7620,7960],['city end',7960,cityTo]];
// Each area leaves the picture behind mountains: Mist Valley in the tunnel after its
// climb, Red Canyon in the one before the ridge, and over the ridge Azure Coast
// comes in.
function landmarks(){
 const green=(name,make)=>landmark(name,make,[-1e9,1480]),red=(name,make,from=1250)=>landmark(name,make,[from,4180]),blue=(name,make)=>landmark(name,make,[4700,1e9]);
 green('waterfall',()=>waterfall(215,-.6));green('bridge',()=>hangingBridge(bridges[0]));green('Herons',herons);
 for(const [a,b] of [[-40,300],[300,700],[700,1100]])green('jungle '+a,jungle(a,b));
 green('blossoms',blossoms(-40,150,12));green('blossoms 2',blossoms(1060,1375,13));green('red gates',redGates);green('bowers',bowers(24,150,21));green('bowers 2',bowers(1068,1372,11.5,true));
 // Small things come in while they are smaller than a pixel.
 for(let a=-40;a<1376;a+=236)landmark('undergrowth '+a,undergrowth(a,a+236),[a<600?-1e9:a-640,a+540]);
 green('mist walls',mistWalls(-40,150,[-1]));green('mist walls 2',mistWalls(246,950,[-1]));green('fallen giant',()=>fallenGiant(400));green('temple',()=>temple(806));green('lake',lake);
 red('arch',()=>canyon.arch(2590));[[1580,1800],[1800,2010],[2010,2200],[2200,2400],[2400,2600],[2600,2830],[2830,3290],[3290,4086]].forEach(([a,b],i)=>red('canyon '+(i+1),canyonWalls(a,b),i<2?1080:1250));
 red('kings',kings);red('king fires',kingFires);red('falls',falls);for(const [a,b] of [[2000,2100],[2100,2200],[2200,2400]])red('carved city '+a,carvedCity(a,b));red('city street',cityStreet);red('oasis',oasis);red('oasis fall',oasisFall);red('cliff houses',cliffHouses);red('buried',buried);
 for(const [a,b] of [[1590,1980],[2620,3090],[3090,4030]])red('desert '+a,desert(a,b));red('poles',poles);red('plain',plain);red('railway',()=>railway(3090));
 landmark('ridge',ridge(4290,4600),[3950,4700]);landmark('ridge top',ridge(4600,4890),[3950,5060]);landmark('turbines',turbines,[3950,5060]);landmark('farm',farm,[4100,4860]);
 blue('village',village);blue('harbour',harbour);blue('sea arch',seaRocks);blue('regatta',regatta);blue('ship',()=>azure.clipper(azure.pen(afar(5740,-.93,400,1.35,PI/2+.75))));blue('terraces',terraces);blue('pines',pines);
 landmark('ridge viaduct',()=>azure.arches(...bridges[1],s=>groundAt(s,0)),[3950,4960]);for(const [a,b] of bridges.slice(2))blue('arches',()=>azure.arches(a,b,s=>groundAt(s,0)));
 blue('lighthouse',lighthouse);blue('cape',cape);blue('fort',()=>{const p=at(8342,6),y=terrain.ground(p.x,p.z,{}).y-p.y;azure.fort(azure.pen(azure.stand(8322,6,y-3,-PI/2),30))});blue('balloons',balloons);if(!world.episode?.empty)landmark('Flypast',flypast,[8400,1e9]);
 blue('sail',()=>azure.sail(azure.pen(azure.stand(7492,104,.23,.12),50)));blue('great wheel',greatWheel);
 quarters.forEach(([name,a,b])=>blue(name,()=>quarter(a,b)))
}
// What stands at the road itself.
function build(s){
 // Bridges: a deck on arches, or hanging.
 const span=bridges.find(([a,b])=>s>=a&&s<b);
 if(span){
  const w=s=>9.5+out(s,1),p=(e,d,y)=>at(e,d*w(e),y);
  quad(surface.concrete,p(s,-1,-1.75),p(s,1,-1.75),p(s+2,1,-1.75),p(s+2,-1,-1.75),0xa89a86);for(const d of [-1,1])strip(s,s+2,d*w(s),d*w(s),-1.8,0xc8b896,.25,surface.ashlar);
 }
 if(tunnel(s))return;
 if(s>=cityFrom&&s<cityTo)boulevard(s);
 // Prayer cords and folded paper catch the sun below the forest canopy.
 if([414,468,562,616,924,972].includes(s))festoon(s,8.6,1.6,16,(p,[x,y],b,i)=>{
  if(i%2)return;
  for(let j=0;j<3;j++)p.box(x+.19*(j%2),y-.24-j*.4,.04*j,.35,.58,.04,0xffefd6,surface.plain,0,0,j%2?.54:-.54);
  p.box(x,y+.06,0,.53,.23,.22,0xc23920)
 });
 // A mine's overhead ore conveyor breaks the silhouette of the desert.
 if([3500,3640,3896].includes(s)){
  const p=azure.pen(azure.stand(s,0,0,-PI/2)),iron=0x663731;
  for(const d of [-1,1]){
   for(const x of [13,34,55]){
    for(const j of [-1,1])p.box(d*x+j*1.6,-2,0,.56,36,.69,iron);
    for(let i=0;i<5;i++)metro.rod(p,[d*x-1.6,-4+i*4,0],[d*x+1.6,i*4,0],.31,iron)
   }
  }
  for(const z of [-1.6,1.6]){
   for(const y of [15.2,19.5])p.box(0,y,z,140,.57,.45,iron);
   for(let j=-15;j<15;j++)metro.rod(p,[4.6*j,j%2?19.5:15.2,z],[4.6*(j+1),j%2?15.2:19.5,z],.33,0xbd6938)
  }
  p.box(0,15,0,140,.42,3.6,0x433336);
  for(let i=-6;i<=6;i++)p.box(10*i,14.61,-1.67,1.9,.18,.33,0xffad49,lit)
 }
 // On the ridge, wind fills the sails of a hillside sculpture garden.
 if(s>=4670&&s<4890&&s%24===0){
  const d=1,p=azure.pen(azure.stand(s,9.6+out(s,d))),h=6+3*dice(s),n=8,m=7,cols=[[0xffefe0,0xf2b84c],[0x1b8cba,0xffefe0],[0xf46237,0xffefe0]][s/24%3];
  p.put('post',0,h/2,0,.07,h,.07,0xe8eced,surface.smooth);
  const f=(i,j)=>{const t=i/n,u=j/m;return [4*t*(1-u)**.8,.5+(h-.5)*u,1.7*sin(PI*t)**.8*(1-u)**.9*sin(PI*min(1,.22+u*.8))]};
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)p.face(f(i,j),f(i+1,j),f(i+1,j+1),f(i,j+1),cols[+(j===1||j===4)],surface.smooth)
 }
 // A fan of gold and blue ribs above the waterfront promenade.
 if(s>=7600&&s<7810&&s%14===0){
  const p=azure.pen(azure.stand(s,0,0,-PI/2)),x=half(s)+1.85;
  p.box(x,4,0,.34,8,.4,0x263953);
  for(let i=0;i<6;i++){
   const tip=j=>[x-9*(1-cos(j*.23)),7.8+6*sin(j*.23),-j*.52];
   metro.rod(p,tip(i),tip(i+1),.23,i<2?0xffb94a:0x4edfff,pulse(2+(s-7600)*.023))
  }
 }
}
// Keep the low sun warm but confine its glow to the disc's surroundings.
const flat={peaks:[-1,0,0,0]},clearSky=ground=>({...flat,sky:[0xa2dcff,0x459fec,0x1556b4,ground],clouds:[0xfffbf4,0xa9c8ef,.18],glow:[0xffdfac,.25,6]});
const limestone={slope:0x8a9a50,portal:[0xc4ab8a,0xccb494,0xe4d8c0,0xd6c8ac,0xffc28a],
   land:{soil:[0x74934a,0x93a75a],rock:[0xc4ab8a,0xd8c4a4],peak:[0xcdbb9e,0xe0d2b8],shore:0xe6d5ad,drawn:1},
   trees:[0x4a7038,0x5c8242,0x3a5c34,0x6f8f4c,0x4f7a3e]};
addWorld('sunrise',{name:'Sunrise Pass',length:9000,board:'sunrise3',
 // Up to 4290 these end exactly where the coast begins: move one, and the others
 // have to make up for it, or the whole coast moves over other land.
 bends:[
  // Mist Valley: straight at the bridge, then left and right between the trees.
  [-400,300,.2287],[330,140,-.7198,.12],[540,145,.7966,.12],
  // Behind the temple left and right up the mountain, through the red gates.
  [850,130,-.6134,.12],[1040,140,.5087,.1],
  // Along the rim of the canyon and down in long banked bends, to the arch at 2590.
  [1770,130,-.5304,.14],[2020,125,.5539,.1],[2230,115,-.5639,.14],[2400,130,.2996,.1],
  // It opens; straight on under the train.
  [2700,125,.4655,.12],[2930,110,-.2294],[3290,150,-.3233,.08],
  // One long bend through the sandstorm to the tunnel.
  [3630,440,-.8228,.06],
  // Toward the gap with the sea, up the ridge, over the top and down to the coast.
  [4430,200,.9,.12],[4650,200,-.75,.15],[5000,190,.85,.15],
  // The village street and the bends along the cliffs.
  [5230,220,-.4],[5470,130,.8,.12],[5610,120,-.95,.14],[5880,140,.9,.14],[6010,80,-.35],
  // Sea Gallery, then down between the terraces to the aqueduct.
  [6180,240,-.35],[6520,160,-.65,.1],[6690,170,.75,.1],
  // The boulevard, the tunnel under the cape and the bend round the lighthouse.
  [7090,360,-.4],[7650,420,.5],[8320,160,-.85],[8580,340,1.15,.15]],
 height,
 width:s=>14-2*ease(s,290,350)+2*ease(s,950,1010)+4*ease(s,2350,2500)-4*ease(s,3240,3390)-5*ease(s,5110,5200)+
  5*ease(s,5455,5535)+4*ease(s,7000,7080)-6*ease(s,8200,8300)+2*ease(s,8490,8560),
 rail:(s,d)=>s>=cityFrom&&s<cityTo?false:s>5200&&s<6100||s>6500&&s<7000?'wall':true,
 sectors:[[0,'Mist Valley'],[1580,'Red Canyon'],[4290,'Azure Coast'],[7000,'Azure City'],[8500,'Sunrise Cape']],
 tunnels:[[1380,1580,60],[4090,4290,60],[6100,6500,36,.5,-1],[8300,8500,40,-.6]],
 crossings:[{at:[5330],side:-1,lead:216},{at:[7300],side:1,lead:395},{at:[7880],side:-1,lead:242}],
 pads:[[130,1.65],[1290,1.65],[1720,1.65],[2620,4.7],[3530,1.65],[5800,1.65],[7060,4.7],[7480,1.65],[8100,4.7],[8530,1.65]],
 ramps:[[3180,1.65],[4910,4.7],[6930,1.65],[7560,4.7]],
 traffic:{seed:20,bus:2,oncoming:[[4030],[8040]]},
 signs:[[316,['RED CANYON',1580],['FINISH',9000]],[2912,['AZURE COAST',4290],['FINISH',9000]],[7020,['LIGHTHOUSE',8760],['FINISH',9000]]],
 streets:[[5200,5460],[7000,8300]],
 // Mist from the lake to the temple. Sand drifts through the canyon, and blows on the plain.
 mist:[[-200,595,.7],[525,1330]],sand:[[1620,3335,.3],[3265,4080]],
 sights:[['waterfall',0,215],['bridge',0,215],['temple',520,800],['red gates',1040,1200],['kings',1660,1990],['arch',2400,2590],['railway',2690,3090],['village',5020,5300],
  ['ship',5700,5740],['sea arch',5700,5740],['sail',5800,7492],['sail',6740,7492],['great wheel',7400,8064],['fort',8000,8330],['lighthouse',8506,8762],['balloons',8780,9000]],
 surf:s=>.4*ease(s,4850,5000)+.6*ease(s,5480,5560),
 // The forest with its waterfall and a temple bell, the wind and the market of the canyon,
 // the train, cicadas on the coast, the feast of Azure City.
 sounds:[{play:'birds',from:-60,to:1400,level:.65},{play:'falls',at:[230,-80],reach:480},{play:'bell',at:[776,10],lead:110,level:.6},
  {play:'wind',from:1580,to:4080,level:.4},{play:'crowd',from:2000,to:2370,level:.5},{play:'falls',at:[2506,-72],reach:240,level:.6},{play:'whistle',at:[3090,-20],lead:240,level:.4},
  {play:'wind',from:4300,to:5060,level:.35},{play:'cicadas',from:4320,to:6080,level:.28},{play:'crowd',from:5200,to:5460,level:.25},{play:'horn',at:[5740,120],lead:110,level:.2},
  {play:'city',from:7000,to:8300,level:.45},{play:'crowd',from:7060,to:8280,level:.35},{play:'fireworks',at:[7980,-290],reach:1000,level:.8},{play:'crowd',at:[9010,14],reach:240,level:.7}],
 medals:[15000,13200,12450,12270],drift:[60000,110000,175000,270000],
 lamp:(s,d)=>s>6900&&s<8300||s>5180&&s<5460&&d>0,
 landmarks,build,side,land,
 forest:(s,d,l)=>s<1480||d>0&&s>4180&&s<5060&&!farmed(s,d,l),
 leaves:s=>s<140||s>1050&&s<1380,litter:[[-40,140],[1050,1380]],tints:{leaf:[0xfaa4d0,0xfcc4e2,0xf082bc]},
 // A golden morning in the misty forest, with the sun over the lake. In the tunnel it
 // becomes noon: from behind on the left, so the walls on the right of the canyon are
 // lit; a sandstorm; and behind it the coast in the midday sun with a clear view of
 // what comes next. The sun sinks into the sea from the Sea Gallery on, Azure City has
 // its night, and in the tunnel under the cape the day breaks, straight ahead of the
 // finish. Below 0 the peaks are gone.
 light:[[0,0,{...skies.morning,sun:[.62,.24,0xffe2b0,9],light:[1.35,.5,0xffd09a,3.9],haze:[.0017,40],...clearSky(0x7c7a66)}],
  [1410,110,{...skies.afternoon,sun:[-.62,.3,0xffd890,12],light:[-1.8,.62,0xffdcae,4.4],ambient:[0xacc2fc,0xcc8660,2],haze:[.0008,260],gain:[1.01,1,.98],lamps:.5,...clearSky(0xa86a48),clouds:[0xfff4e4,0xa9b6d6,.4]}],
  [3340,420,{...skies.sandstorm,sun:[-2.2,.8,0xffd9a0,1.5],light:[-2.2,.8,0xffc888,2],sky:[0xe6b87c,0x83bce4,0x377ac6,0xb88250]}],
  [4120,110,{...skies.noon,sun:[-1.9,.95,0xfff6e2,12],light:[-1.9,.85,0xfff0d6,4.1],haze:[.0006,300],...clearSky(0x8b9278),clouds:[0xfffbf4,0x9fbde6,.4]}],
  [5850,600,{...skies.sunset,sun:[-.75,.1,0xffc070,10],light:[-1,.4,0xff9a58,3.7],haze:[.0007,160],sky:[0x93c6f4,0x397ddd,0x142e80,0x4a2c44],clouds:[0xffdfc4,0x6080b5,.18],glow:[0xffae56,.45,6],...flat}],
  [6600,450,{...skies.night,sun:[-.75,-.16,0xff9a58,0],light:[-.75,.8,...skies.night.light.slice(2)],haze:[.0007,160],...flat}],
  [8330,140,{...skies.sunrise,haze:[.0005,160],...clearSky(0x7c6a5c),clouds:[0xffdcb4,0x8fa6d8,.42]}]],
 areas:[
  [1410,130,{road:0xb88f76,line:[0xffcf73,0xffedd5,0xf5dfc2],bend:[0x44242a,0xffda73,0xcf4026],rail:[0xb07a62,0xcf9378,0x6d4a40,0xffdb63],slope:0xbb7f58,portal:[0xb07a54,0xb98660,0xd8c4a4,0xc9b492,0xffc28a],sea:[0x086a80,0x4fe6d4],
   land:{soil:[0xc4683e,0xd88e5a],rock:[0x9c5238,0xc07c54],peak:[0xcf8252,0xdf9c68],shore:0xdcc79c}}],
  // The coast: pale limestone and olive green.
  [4120,130,{road:0x999fa3,bend:[0x103953,0xffec94,0x188cbe],tunnelLight:[0xdafcff,0x40bee7,0x47fbe3,0x439fff,0xf3fffb],...limestone,sea:[0x04506e,0x35c2b8]}],
  [6640,410,{...limestone,road:0x79778c,sea:[0x083b68,0x29babb],lamp:[0x26284a,0x696079,0xffecae,0xffb759],bend:[0x24334e,0xffdd97,0xe39545]}],
  [8320,145,{...limestone,road:0xa09891,rail:[0xaeb8bc,0xe6e5d6,0x5a6c74,0xff9742],sea:[0x16496a,0x57b8b8]}]
 ],
 colors:{road:0x74809e,bend:[0x29302a,0xffe1ad,0xe34832],slope:0x567f38,portal:[0x6e7468,0x7a8072,0xb8b8a8,0xa4a694,0xffd8a0],wall:[0xb9a88c,0xad9c80,0xd8cab0],sea:[0x0e4a4a,0x4f9a86],
  land:{soil:[0x4d7734,0x5f8a3a],rock:[0x7c8274,0x8f9484],peak:[0x8a8a80,0xa6a49a],shore:0x9a9474},
  trees:[0x35582f,0x43693a,0x2c4a2b,0x587a40,0x3a6238]}
})
})();
