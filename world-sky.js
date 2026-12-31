'use strict';
// Sky Road: nine kilometres above a sea of clouds, from the observatory of Snow Peak under the
// northern lights, over bridges from top to top, to the summit where the sun comes up. The world
// format is in worlds.js, its models are in props-sky.js.
(()=>{
const total=9000;
// Where one area ends and the next begins.
const bridgeIn=1040,needleIn=1490,needleOut=1880,harbourIn=2440,harbourOut=4040,iceIn=4120,iceOut=4760,handsIn=4860,ridgeIn=6240,ringIn=7700;
const bends=[
 // From the gate round the shoulders of Snow Peak.
 [215,145,-.7],[370,170,1.1,.1],[600,150,-.8],[850,140,.55],
 // Aurora Bridge, with the needle between its two spans.
 [1500,170,.8,.1],[1690,180,-1.1,.12],
 // Lantern Harbour, and through the ice.
 [2400,140,.5],[2620,150,-.85],[2850,160,.9],[3420,150,-.8],[3640,160,.95,.1],[3880,140,-.6],
 [4180,170,.7],[4420,170,-.9],[4640,120,.3],
 // From hand to hand.
 [4900,180,-1,.14],[5120,220,1.7,.18],[5420,220,-1.6,.18],[5720,200,1.2,.15],[5980,160,-.6],
 // Wind Ridge in hairpins, and straight into the sun.
 [6300,150,.8,.1],[6520,220,-1.9,.2],[6830,230,2.2,.2],[7150,220,-1.8,.2],[7440,170,1.1,.14],
 [7700,160,-.6],[7920,200,1.1,.14],[8200,170,-.65]];
const ease=(s,a,b)=>{const t=clamp((s-a)/(b-a));return t*t*(3-2*t)};
// What a list of [s, value, value, ...] gives at s: smooth from one to the next.
const along=list=>(s,k=1)=>{let i=list.findLastIndex(([a])=>s>=a);if(i<0)return list[0][k];if(i===list.length-1)return list[i][k];return mix(list[i][k],list[i+1][k],ease(s,list[i][0],list[i+1][0]))};
const height=along([[0,96],[200,96],[1000,66],[1290,40],[1500,48],[1880,50],[2150,36],[2440,56],[3000,66],[3420,66],[3700,74],[4120,68],[4760,62],[5300,72],[5900,84],[6240,92],[7650,158],[8200,150],[9000,196]]);
// The mountains the road stands on; between them it hangs over the clouds.
const tops=[[-300,bridgeIn],[needleIn,needleOut],[harbourIn,iceOut+70],[ridgeIn,total+900]];
const ground=s=>tops.reduce((k,[a,b])=>max(k,ease(s,a-6,a+30)*(1-ease(s,b-30,b+6))),0);
// How steeply they climb on the left and on the right: below 0 they fall into the clouds. In a bend
// the outside falls, so there you look out over them.
const slopes=along([[0,.35,-1],[170,.55,-1.1],[330,.5,-1],[400,-1,.6],[560,-1,.5],[620,.6,-1.1],[790,.5,-1],[860,-1,.5],[1000,-.9,-.6],
 [1500,-1,-.8],[1560,-1.2,1.1],[1660,-1.2,.9],[1720,1,-1.2],[1860,-.9,-1],
 [2450,-1,-1],[2560,.5,-1.2],[2800,.45,-1.2],[2900,-1,.5],[2985,.72,-1.6],[3600,.74,-1.6],[3680,-1,.6],[3820,-.9,.5],[3920,.6,-1.1],[4100,.8,-1.2],[4760,.9,-1.2],[4840,-.6,-1],
 [6250,-1,-1],[6320,-1,.4],[6460,-1,.35],[6560,.45,-1.1],[6760,.4,-1.1],[6880,-1.1,.5],[7080,-1.1,.45],[7190,.5,-1.1],[7380,.45,-1.1],[7480,-1,.45],[7640,-1,.35],[7740,.35,-1],[7880,.3,-1],[7980,-1,.4],[8140,-1,.35],[8260,-.5,-1],[8500,-.7,-.9],[9100,-.8,-.8]]);
// How much of the harbour's street there is: a pavement on the left, a quay on the right.
const street=[2990,3590],quay=s=>ease(s,street[0]-30,street[0])*(1-ease(s,street[1],street[1]+30));
// The height of the ground over the road, d metres beside it: a ledge, and then the mountain.
function relief(s,side,d){
 const k=slopes(s,side<0?1:2),o=max(0,d-11.5-quay(s)*(side<0?4:6)),wave=.5+.5*sin(s*.021+side*2)*sin(s*.0083+1);
 return k>0?k*o*(1-.25*clamp(o/160))*(.8+.4*wave):k*(o+min(o,40)**2/70)*(.7+.5*wave)
}
const {night,sunrise,sunset}=skies;
const aurora={...night,exposure:1.2,haze:[.0011,46],aurora:1,stars:1,moon:[-.62,.34,1],light:[-.7,.5,0x9fbcff,1.05],sky:[0x2a4a7a,0x14265a,0x060b24,0x0c1220],peaks:[.7,0x223a66,0x4a6ab0,0xa8c4f0],clouds:[0x6a88c8,0x1a2650,.12],ambient:[0x6f94d8,0x2c4a5c,.66]};
const blue={...aurora,exposure:1.16,aurora:.45,stars:.7,sky:[0xb86a8a,0x3a4a94,0x101a4a,0x141a34],glow:[0xff8a70,.35,2.2],sun:[.2,-.05,0xff9a58,0],light:[-.7,.5,0xa8b8ff,1.1],ambient:[0x8f9ae0,0x5a4a6c,.8],peaks:[.7,0x3a3a70,0x7a6ab0,0xd8b8d8],lamps:.95};
const dawn={...sunset,exposure:1.05,sun:[.1,.02,0xffb070,8],light:[.3,.36,0xff9a70,2.6],sky:[0xff9a7a,0xb45a9a,0x2c2a72,0x4a2c54],glow:[0xff7a50,.7,3],haze:[.0011,46],stars:.3,clouds:[0xffb898,0x7a4a94,.3],lamps:.4,peaks:[.7,0x6a4a88,0xe88a80,0xffc8b0]};
const gold={...sunrise,sun:[.02,.07,0xffd9a0,11],light:[.35,.38,0xffbc7c,3.6],haze:[.0011,46],clouds:[0xfff0dc,0xb49ac4,.34]};
// The first 43 m beside the road, in steps that show the layers of the rock.
const steps=[9.5,12,17,24,32,43];
function side(s,d){
 const e=s+2,{dice}=azure,ice=snowy(s),{soil,rock}=colorsAt(s).land;
 if(within([street],s)){pavementAt(s,d);return}
 if(ground(s)<.5||ground(e)<.5)return strip(s,e,d*(9.5+out(s,d)),d*(9.5+out(s,d)),.2,0x2c3452,-1.8,surface.plain,d*(9.5+out(e,d)));
 for(let i=0;i<5;i++){
  const [a,b]=[steps[i],steps[i+1]],o=out(s,d),o2=out(e,d),y=(s,a)=>i||a>9.5?relief(s,d,a)+(a>12&&a<43?.9*(dice(s&~3,a+d)-.5):0):.2,ya=y(s,a),yb=y(s,b),steep=abs(yb-ya)>.75*(b-a);
  quad(steep?surface.ledge:ice?surface.snow:surface.grass,at(s,d*(a+o),ya),at(s,d*(b+o),yb),at(e,d*(b+o2),y(e,b)),at(e,d*(a+o2),y(e,a)),new T.Color(steep?rock[(i+(dice(s,i)<.3))%2]:ice?[0xe2e8f8,0xd4dcf0][i%2]:soil[(i>2)*1]).multiplyScalar(.9+.2*dice(s,i+20)))
 }
}
// The harbour's street: flags of stone to the houses, and to the quay with its wall down into the clouds.
function pavementAt(s,d){
 const e=s+2,{dice}=azure,a=d*(9.5+out(s,d)),b=d*(d<0?15.6:17.4);
 for(let i=0;i<3;i++)strip(s,e,mix(a,b,i/3),mix(a,b,(i+1)/3),.22,[0x8a7e9a,0x7c7290,0x94889e][floor(3*dice(s,i+d))],.22,surface.ashlar);
 strip(s,e,a,a,.22,0xb8aec4,-.1,surface.plaster);
 if(d>0&&s%32===0&&hung(s))lanterns(s);
 if(d>0){strip(s,e,b,b,.5,0x9a90a8,-30,surface.ashlar);strip(s,e,b-.5,b,.5,0xc4bace,.5,surface.plaster);strip(s,e,b-.5,b-.5,.22,0xb8aec4,.5,surface.plaster)}
 else for(let i=0;i<3;i++){const f=(x,q)=>q>16?relief(x,d,q)+.8*(dice(x&~3,q)-.5):.22,[u,v]=[[15.6,24,33],[24,33,43]].map(l=>l[i]);quad(surface.ledge,at(s,-u,f(s,u)),at(s,-v,f(s,v)),at(e,-v,f(e,v)),at(e,-u,f(e,u)),colorsAt(s).land.rock[(i+(s>>2))%2])}
}
// The ground l metres beside the road, over the road: as drawn up to 43 m away, and the land beyond.
const groundAt=(s,l)=>{if(abs(l)<43)return relief(s,l<0?-1:1,abs(l));const p=at(s,l);return terrain.facet(p.x,p.z)-at(s,l).y};
const over=(s,h=0)=>azure.pen(azure.stand(s,0,h,-PI/2));
// Lanterns on a line over the street, from the houses to a mast on the quay. Every other line stands
// where a light of `neon` does, between its lanterns, and comes with the road.
const hung=s=>within([street],s)&&abs(s-3216)>18;
function lanterns(s){const p=over(s);p.box(-10.2,3.9,0,.2,7.5,.2,0x4a3040,surface.wood);aloft.string(p,[14.4,8.2,0],[-10.2,7.4,0],1.5,7,.42,[0xff8a3c,0xffb84a,0xff5a5a,0xffd070,0xff7ab0])}
const each=(a,b,step,fn)=>{const list=[];for(let s=a;s<b;s+=step)list.push(fn(s));return list.flat().filter(Boolean)};
// The two bridges under the northern lights: from, to, their pylons, and their colours.
const spans=[[bridgeIn-4,needleIn+4,bridgeIn+92,needleIn-92,0x4dffc3,0x58b8ff],[needleOut-4,harbourIn+4,needleOut+112,harbourIn-112,0x66a8ff,0xc07aff]];
const needleAt=[1606,62];
function needle(){
 const [s,l]=needleAt,m=azure.stand(s,l,groundAt(s,l)-30,.4,2.5),p=azure.pen(m);p.crag('stack',[0x6a628c,0x857ca8],24,snowy(s)?0xe8eefc:0x5a7a44,snowy(s)?surface.snow:undefined);
 const top=azure.stand(s,l,groundAt(s,l)-30+42*2.5-3,.4,1.25);aloft.beacon(azure.pen(top));
 const beam=new T.InstancedMesh(azure.beams(620),detailMats.beam,1);beam.setMatrixAt(0,top.clone().multiply(new T.Matrix4().makeTranslation(0,aloft.beaconAt-.3,0)));beam.computeBoundingSphere();group.add(beam)
}
const gateAt=104;
// In the last ride of the story the gate is shut until all six are there (story.js).
function moonGate(){
 const last=world.episode?.id==='sky';aloft.moonGate(over(gateAt),!last);if(last){const gate=aloft.seal(azure.stand(gateAt,0,0,-PI/2));scene.add(gate.root);world.gate=gate;if(story.seen('sky'))gate.cue(6,true)}
 for(const b of [-15,15])aloft.string(over(gateAt+3),[b,8,0],[b*.8,6.4,46],1.4,9,.34,aloft.six)
}
// Snow on the first kilometre: spruces, rocks, and lanterns on the edge of the road.
function snow(){
 const {stand,plant,dice}=azure;
 summit.observatory(azure.pen(stand(132,-96,groundAt(132,-96)+13,0,1.15)));
 const trees=[[],[],[]],rocks=[],banks=[];
 for(let s=-30,k=0;s<bridgeIn-20;s+=7)for(const d of [-1,1]){k++;const l=d*(14+out(s,d)+70*dice(k,1)**1.6),y=groundAt(s,l);if(forks.some(f=>f.clears(s,l))||abs(s-gateAt)<16&&abs(l)<34||y<-34||abs(s-132)<48&&l<-46)continue;(dice(k,2)<.7?trees[k%3]:k%2?rocks:banks).push(stand(s,l,y-.3,6*dice(k,3),.8+.7*dice(k,4)))}
 trees.forEach((list,k)=>plant(wild.white,list,{k,tree:true}));plant(summit.rock,rocks);plant(summit.bank,banks,{detail:true});
 plant(mist.lantern,each(24,bridgeIn-30,42,s=>[-1,1].map(d=>stand(s,d*(10.6+out(s,d)),.2))))
}
const bridgeOf=([a,b,t0,t1,hue,hue2])=>()=>{aloft.cables(a,b,t0,t1,hue,hue2);aloft.pylon(over(t0),hue,aloft.mixed(hue,hue2,.6));aloft.pylon(over(t1),aloft.mixed(hue,hue2,.4),hue2)};
// The town of the harbour, row above row on the mountain, and the quay with its piers and ships.
const piers=[3046,3130,3290,3376,3462],square=[3196,3236];
function town1(a,b){return ()=>{
 const {pen,stand,dice}=azure;
 for(let row=0;row<4;row++)for(let s=a+4.6,k=0;s<b;s+=row?10.4:9.1,k++){
  const id=k+row*60+a,l=-[15.6,34,52,71][row]-(row?3*dice(id,1):0);if(row===0&&s>square[0]&&s<square[1]||row&&dice(id,2)<.16)continue;
  aloft.house(pen(stand(s,l,row?groundAt(s,l)+.6:.22),id),id,{floors:2+floor(2.4*dice(id,3)),low:-8,shop:!row,w:row?8.4+dice(id,4):8.7})
 }
}}
function quays(){
 const {stand,plant,dice,pen}=azure;
 piers.forEach((s,k)=>aloft.pier(pen(stand(s,17.4,.4)),k));
 const ships=piers.map((s,k)=>[s+(k%2?-15:15),17.4+27,k]);
 ships.forEach(([s,l,k])=>aloft.airship(pen(stand(s,l,1.2+1.2*dice(k,2),k%2?PI/2:-PI/2)),k));
 plant(aloft.screw,ships.flatMap(([s,l,k])=>aloft.screws.map(v=>stand(s,l,1.2+1.2*dice(k,2),k%2?PI/2:-PI/2).multiply(new T.Matrix4().makeTranslation(...v)))),{key:'screw',code:'transformed.xy=rot(.6*t)*transformed.xy;'});
 // Who came to see them off, benches, tubs with flowers, and what stands ready.
 const crowd=[[],[],[],[],[]];for(let i=0;i<96;i++){const s=3000+floor(585*dice(i,1)),d=i%3?1:-1;crowd[i%5].push(stand(s,d>0?11.2+5.4*dice(i,2)**.6:-(10.6+3.4*dice(i,2)),.23,(d>0&&dice(i,3)<.75?PI:0)+1.6*(dice(i,4)-.5)))}
 crowd.forEach((list,k)=>plant(azure.passer,list,{k,small:true}));plant(azure.bench,each(3014,3586,27,s=>stand(s,13.6,.23,PI)),{detail:true});plant(azure.tub,each(3006,3586,18,s=>[stand(s,10.4,.23),stand(s+7,-10.4,.23)]),{detail:true});
 plant(aloft.post,each(3016,3590,32,s=>stand(s,10.2,.22,PI/2)));
 // The stairs from the square to the temple of the harbour, a lantern at every landing.
 const p=pen(stand(3216,-15.4,.22));
 for(let i=0;i<92;i++){const n=i%14>11,y=.62*i-.5*(floor(i/14)*2+max(0,i%14-11))*.62;p.box(0,y-1.4,.42+.84*i,13,3.4,.86,i%2?0xa89cb8:0x9a8eac,surface.ashlar);if(i%7===0)for(const d of [-1,1]){p.box(d*7.4,y+.6,.42+.84*i,1.5,5.4,1.5,0x8a7e9e,surface.ashlar);p.box(d*7.4,y+3.4,.42+.84*i,1.9,.3,1.9,0xb8aec8,surface.plaster);aloft.lantern(p,d*7.4,y+5.3,.42+.84*i,.62,[0xff8a3c,0xffb84a,0xff6a5a][i/7%3])}}
 aloft.shrine(pen(stand(3216,-108,groundAt(3216,-100)+4,0,2)),2);
 for(let s=3024;s<3590;s+=32)if(hung(s))lanterns(s);
}
// The way into the harbour and out of it, between blossom trees with lanterns.
function orchards(){
 const {stand,plant,dice}=azure,trees=[[],[],[]],posts=[],stones=[];
 for(let s=harbourIn+10,k=0;s<iceIn-10;s+=6.5)for(const d of [-1,1]){k++;const l=d*(14.5+34*dice(k,1)**1.5),y=groundAt(s,l);if(s>street[0]-14&&s<street[1]+14||y<-26||dice(k,2)<.34)continue;trees[k%3].push(stand(s,l,y-.35,6*dice(k,3),.8+.45*dice(k,4)))}
 trees.forEach((list,k)=>plant(mist.blossom,list,{k,tree:true}));
 for(let s=harbourIn+16;s<iceIn-20;s+=22)for(const d of [-1,1])if(s<street[0]-8||s>street[1]+8)posts.push(stand(s,d*(9.4+out(s,d)),.2,PI/2));plant(aloft.post,posts)
}
// Lanterns that are let go from the quay, and the dragon over it.
function wishes(){
 const {stand,plant,dice}=azure;
 for(const k of [0,1,2])plant(aloft.wish,Array.from({length:70},(_,i)=>stand(2840+floor(820*dice(i,k)),30+230*dice(i,k+4)**1.4,-46,0,1+.7*dice(i,k+8))),{k,key:'wish',reach:140,small:true,code:'float up=fract(t*.012);transformed*=smoothstep(0.,.06,up)*smoothstep(1.,.9,up);transformed+=vec3(9.*sin(t*.11),150.*up,7.*sin(t*.083));'});
 const m=stand(3150,42,30,0),wave='transformed.y+=2.8*sin(t);transformed.z+=2.*sin(t*1.+1.7);',along=i=>m.clone().multiply(new T.Matrix4().makeTranslation(2.2*i,0,0));
 plant(aloft.dragonHead,[along(-1.4)],{key:'dragon',reach:6,code:wave});for(const k of [0,1])plant(aloft.dragonDisc,Array.from({length:18},(_,i)=>along(2*i+k)),{k,key:'dragon',reach:6,code:wave})
}
// The hands: where each stands, and from which side it comes.
const hands=[4930,5170,5410,5650,5890,6130];
function carrying(s,g,k=235){
 const a=angles[s];return new T.Matrix4().makeBasis(V(sin(a),0,-cos(a)).multiplyScalar(g*k),V(cos(a),0,sin(a)).multiplyScalar(g*k),V(0,-k,0)).setPosition(at(s,-g*.214*k,-2.6-.408*k))
}
// The six mills of the ridge: where each stands, straight ahead before a bend, and from where it is seen.
const mills=[[6640,99,6420],[6950,-106,6740],[7260,55,7040],[7580,-97,7350],[7950,108,7760],[8440,111,8170]];
const facing=(s,l,h,from,k=1)=>{const p=at(s,l,h),q=at(from);return new T.Matrix4().makeRotationY(Math.atan2(p.x-q.x,p.z-q.z)).scale(V(k,k,k)).setPosition(p)};
const mill=([s,l,from],k)=>()=>{
 const {pen,plant}=azure,m=facing(s,l,-4,from);pen(facing(s,l,-96,from+k,2.3)).crag('stack',[0x7a6488,0x93789c],30,0x74924e);aloft.vaneTower(pen(m),k);
 plant(aloft.vane,[m.clone().multiply(new T.Matrix4().makeTranslation(...aloft.vaneAt))],{k,key:'vane',code:'transformed.xy=rot(-.42*t)*transformed.xy;'})
};
// The ridge in the wind: what turns, flies and waves there.
function ridge(){
 const {stand,plant,dice,pen}=azure,spin='transformed.xy=rot(2.2*t)*transformed.xy;',sunny=s=>slopes(s,1)>slopes(s,2)?-1:1;
 // Lines of cloths over the road, a colour for each of the six.
 const lines=each(ridgeIn+90,ringIn+60,58,s=>s),w=12.6,up=10.4;lines.forEach(s=>aloft.line(over(s),w+out(s,1),up));
 for(const k of [0,1,2,3,4,5])plant(aloft.cloth,lines.flatMap((s,n)=>Array.from({length:22},(_,i)=>i).filter(i=>(i+n)%6===k).map(i=>{const x=(i+.5)/11*w-w;return stand(s,0,0,-PI/2).multiply(new T.Matrix4().makeTranslation(x,aloft.hang(x,w,up),0))})),{k,key:'cloths',code:'transformed.z+=position.y*(.25+.4*sin(t*3.1+position.y*2.));transformed.x+=position.y*.12*sin(t*2.3);'});
 const poles=each(ridgeIn+40,ringIn+500,44,s=>{const d=sunny(s),l=d*(13+out(s,d));return stand(s,l,groundAt(s,l),d<0?PI/2:-PI/2)});plant(aloft.mastOf,poles);
 for(const k of [0,1,2,3,4,5])plant(aloft.carp,poles.flatMap((m,i)=>[0,1,2].filter(j=>(i+j*2)%6===k).map(j=>m.clone().multiply(new T.Matrix4().makeTranslation(.1,10.2-1.9*j,0)).multiply(new T.Matrix4().makeScale(1-.14*j,1-.14*j,1-.14*j)))),{k,key:'carp',code:'transformed.z+=position.x*.16*sin(t*4.-position.x*1.5);transformed.y-=position.x*(.09+.07*sin(t*1.3))-.1*position.x*sin(t*5.-position.x*1.7)*.6;'});
 const field=[];for(let i=0;i<420;i++){const s=floor(ridgeIn+60+1500*dice(i,1)),d=sunny(s),l=d*(11.6+out(s,d)+22*dice(i,2)**1.6);field.push([s,l,i])}
 plant(aloft.stick,field.map(([s,l])=>stand(s,l,groundAt(s,l)+1)),{detail:true});for(const k of [0,1,2,3,4,5])plant(aloft.pinwheel,field.filter(f=>f[2]%6===k).map(([s,l,i])=>stand(s,l,groundAt(s,l)+2.2,(l<0?-1:1)*(PI/2-.7)+.6*(dice(i,3)-.5),1.3+dice(i,4))),{k,key:'spin',detail:true,code:spin});
 for(const k of [0,1,2,3])plant(aloft.kite,Array.from({length:3},(_,i)=>stand(ridgeIn+260+340*i+80*k,(i%2?1:-1)*(26+14*dice(i,k)),30+16*dice(k,i+5),(i%2?-1:1)*PI/2,1.7)),{k,key:'kite',reach:12,code:'transformed.xy=rot(.25*sin(t*.7))*transformed.xy;transformed+=vec3(5.*sin(t*.31),3.*sin(t*.53),3.*sin(t*.23));transformed.x+=.25*sin(t*3.+position.y*.9)*smoothstep(-1.,-8.,position.y);'});
 const flocks=[[],[],[]];for(let i=0;i<30;i++){const s=floor(ridgeIn+80+1400*dice(i,11)),d=sunny(s),l=d*(18+26*dice(i,12));flocks[i%3].push(stand(s,l,groundAt(s,l)-.1,6*dice(i,13)))}
 flocks.forEach((list,k)=>plant(aloft.sheep,list,{k,detail:true}));
}
// Flowers beside the road from a to b, n of each kind, on the side where the ground is.
const flowers=(a,b,n,wide)=>()=>{
 const {stand,plant,dice}=azure,sunny=s=>slopes(s,1)>slopes(s,2)?-1:1;
 for(const k of [0,1,2,3])plant(aloft.bloom,Array.from({length:n},(_,i)=>{const s=floor(a+(b-a)*dice(i,k+20)),d=wide&&i%2?-sunny(s):sunny(s),l=d*(10.5+out(s,d)+16*dice(i,k+24)**1.6);return stand(s,l,groundAt(s,l)-.05,6*dice(i,k),1+.7*dice(i,k+28))}),{k,detail:true})
};
// Behind the finish: the ring with the sun in it, balloons, and cranes on their way to it.
const ringAt=total+86;
function firstLight(){
 const {plant,dice,stand}=azure,o=at(total),a=angles[total];aloft.sunRing(over(ringAt,10));
 // The last climb: banners, a sea of flowers and who came up to see the sun.
 const rows=each(8390,total+70,34,s=>[-1,1].map(d=>[s,d]));plant(aloft.pole,rows.map(([s,d])=>stand(s,d*(10.8+out(s,d)),.2,-PI/2)));
 for(const k of [0,1,2,3,4,5])plant(aloft.banner,rows.filter((_,i)=>(i>>1)%6===k).map(([s,d])=>stand(s,d*(10.8+out(s,d)),.2,d<0?PI/2:-PI/2)),{k,key:'banner',code:'transformed.z+=position.x*.2*sin(t*3.3-position.x*2.+position.y*.8);'});
 const crowd=[[],[],[],[],[]];for(let i=0;i<110;i++){const s=floor(8800+230*dice(i,1)),d=i%2?1:-1,l=d*(11.6+out(s,d)+3.4*dice(i,2)**1.4);crowd[i%5].push(stand(s,l,groundAt(s,l),.9*(dice(i,4)-.5)))}
 if(!world.episode?.empty)crowd.forEach((list,k)=>plant(azure.passer,list,{k,small:true}));
 plant(mist.lantern,each(8373,total+80,34,s=>[-1,1].map(d=>stand(s,d*(10.4+out(s,d)),.2))));
 const place=(f,l,h,y=0,k=1)=>new T.Matrix4().makeRotationY(-a+y).scale(V(k,k,k)).setPosition(o.x+sin(a)*f+cos(a)*l,o.y+h,o.z-cos(a)*f+sin(a)*l);
 const spots=[[-560,-70,-6],[-430,86,6],[-300,-104,18],[-170,92,-14],[260,-150,10],[330,140,34],[150,-210,-30],[470,-250,60],[520,230,-10],[640,-90,90],[700,320,70],[210,250,-40],[820,-340,20],[900,180,110],[60,-300,20],[-60,240,0],[-160,-190,-20]];
 for(const k of [0,1,2,3,4])plant(azure.balloon,spots.filter((_,i)=>i%5===k).map(([f,l,h],i)=>place(f,l,h,k+i,1.5)),{k,key:'float',reach:6,code:'transformed+=vec3(3.*sin(t*.05),2.*sin(t*.13),0.);'});
 for(const [f,l,h] of [[-420,-60,26],[-250,70,34]])plant(aloft.crane,Array.from({length:9},(_,i)=>{const j=(i+1)>>1,w=i%2?1:-1;return place(f-5*j,l+w*6*j,h+dice(i,1)*2,0,1.5)}),{key:'crane',reach:50,code:'transformed.y+=abs(transformed.x)*.34*sin(t*4.);transformed.z-=30.*sin(t*.05);'})
}
function landmarks(){
 landmark('moon gate',moonGate,[-1e9,bridgeIn+500]);landmark('snow',snow,[-1e9,bridgeIn+500]);landmark('needle',needle,[-1e9,harbourIn+300]);
 spans.forEach((span,i)=>landmark('bridge '+(i+1),bridgeOf(span),[-1e9,harbourIn+900]));
 for(let a=2990;a<3590;a+=100)landmark('town '+a,town1(a,min(3590,a+100)),[bridgeIn-340,handsIn]);
 landmark('quays',quays,[bridgeIn-340,handsIn]);landmark('bell tower',()=>aloft.bellTower(azure.pen(azure.stand(3512,30,.2,.5))),[bridgeIn-340,handsIn]);landmark('orchards',orchards,[bridgeIn-340,handsIn]);landmark('wishes',wishes,[bridgeIn-340,handsIn]);
 hands.forEach((s,i)=>landmark('hand '+(i+1),()=>aloft.giant(azure.pen(carrying(s,i%2?-1:1))),[harbourOut-600,ringIn]));
 mills.forEach((m,i)=>landmark('mill '+(i+1),mill(m,i),[handsIn-400,1e9]));landmark('ridge',ridge,[handsIn-400,1e9]);landmark('first light',firstLight,[handsIn,1e9]);
 for(let a=ridgeIn+20;a<total+80;a+=304)landmark('flowers '+a,a<8300?flowers(a,a+304,20):flowers(a,min(a+304,total+80),58,true),[a-2000,a+400])
}
// The cave: a skin of ice over the wall and the roof of the tunnel, blue where it is thick, with
// light in its faults; icicles, short where one looks out, and crystals at the foot of the pillars.
const iceRing=[[7.5,.05,0],[7.52,1.3,.16],[7.5,2.5,.26],[7.45,3.7,.6],[7.1,4.9,.9],[6,5.75,.8],[4.6,6.25,.5],[4.2,6.56,.03],[0,6.57,.02],[-4.2,6.56,.03],[-5.4,6.4,.5],[-7,6.1,.6],[-7.7,5.3,.25]];
const ices=[0x2f6fc4,0x3f86d8,0x58a4ea,0x7cc4f6,0xa4e0ff];
function ice(s){
 const {dice}=azure,gone=forkAt(s,-1)?.gap(s),f=(s,i)=>{const [l,h,r]=iceRing[i],k=dice(s,i);return at(s,-(l-Math.sign(l)*r*k),h-(i>3?.5*r*dice(s,i+40):0))},e=s+2;
 for(let i=gone?6:0;i<12;i++){const q=[f(s,i),f(e,i),f(e,i+1),f(s,i+1)],k=dice(s,i+20),c=new T.Color(ices[min(4,floor(i*.55+1.8*k))]).multiplyScalar(.85+.3*dice(s,i+60));for(const t of [[0,1,2],[0,2,3]]){const glows=i<7&&dice(s,i+20+9*t[1])>.9;quad(glows?lit:surface.plain,q[t[0]],q[t[1]],q[t[2]],q[t[2]],glows?[0x1f8ae0,0x3a6af0,0x20b0d8][i%3]:c.multiplyScalar(t[1]===1?1.06:.94))}}
 const p=over(s);for(const [x,h] of [[6.6,5.3],[5.2,6.1],[-6.4,6.2],[-7.4,5.4]]){const n=.5+(x<-7?.6:1.5)*dice(s,x);if(dice(s,h)<.7)p.put('cone',x+.5*dice(s,x+1),h-n/2+.2,1.4*dice(s,x+2),.16,-n,.16,0xc8f0ff)}
 if((s-iceIn)%16===0)for(let i=0;i<7;i++){const a=i*2.4+s,r=.9*sqrt(i),h=(2.2+3.6*dice(s,i))*(1-.09*i),x=-(11.2+out(s,1)+r*cos(a));p.put('dot',x,h*.3+groundAt(s,-x),r*sin(a),.3+.09*h,h,.3+.09*h,i%2?[0x1a6ab8,0x3448c0,0x1f8cb8,0x6a3cb8][(i+s/8)%4]:[0x6adcff,0x8aa8ff,0xb4f0ff,0xc79aff][(i+s/8)%4],i%2?lit:surface.plain,a,.25*cos(a),.25*sin(a))}
}
// The deck where it hangs: its sides lean in, with a line of light under the edge.
function build(s){
 const e=s+2;if(tunnel(s)){ice(s);return}
 if(ground(s)<.5||ground(e)<.5){
  const f=(s,d,l,h)=>at(s,d*(l+out(s,d)),h),hue=s<harbourIn?(s<needleIn?0x4dffc3:0x8a90ff):0xffa060;
  for(const d of [-1,1]){quad(surface.smooth,f(s,d,9.5,-.1),f(e,d,9.5,-.1),f(e,d,4.6,-2.7),f(s,d,4.6,-2.7),(s>>3)%2?0x5a6490:0x525c88);quad(lit,f(s,d,9.56,-.02),f(e,d,9.56,-.02),f(e,d,9.56,.12),f(s,d,9.56,.12),hue);
   // A tube of light on the cables, wherever one shines on the road.
   const [c,l,h]=s%32?[]:world.neon(s,d)||[];if(c!==undefined)box(s,l,h,.13,2.8,.13,c,lit)}
  quad(surface.smooth,f(s,-1,4.6,-2.7),f(e,-1,4.6,-2.7),f(e,1,4.6,-2.7),f(s,1,4.6,-2.7),0x4a5480)
 }
}
addWorld('sky',{
 name:'Sky Road',length:total,bends,height,clouds:34,after:'sky',stage:38,medals:[15300,13650,12800,12480],drift:[190000,330000,460000,515000],
 sectors:[[0,'Snow Gate'],[bridgeIn,'Aurora Bridge'],[harbourIn,'Lantern Harbour'],[handsIn-100,'Bridge of Hands'],[ridgeIn,'Wind Ridge'],[ringIn,'First Light']],
 // The lights of the bridges, the harbour with its bell, the wind on the ridge and the birds of the morning.
 sounds:[{play:'wind',from:-60,to:2460,level:.42},{play:'crowd',from:2960,to:3600,level:.34},{play:'horn',at:[3080,46],lead:150,level:.3},{play:'bell',at:[3512,30],lead:190,level:.62},
  {play:'wind',from:4760,to:7000,level:.5},{play:'birds',from:6900,to:9100,level:.4},{play:'horn',at:[8560,120],lead:160,level:.16},{play:'crowd',at:[9010,12],reach:240,level:.6}],
 crossings:[{at:[3216],side:-1,lead:214}],
 pads:[[150,1.65],[790,4.7],[1060,1.65],[1960,4.7],[2580,1.65],[3080,4.7],[3380,1.65],[4060,4.7],[4820,1.65],[5936,4.7],[6180,1.65],[6470,4.7],[7100,1.65],[7650,4.7],[8130,4.7]],
 ramps:[[1250,4.7],[2210,4.7],[8690,1.65]],
 traffic:{seed:29,bus:1,oncoming:[[1290],[3225],[6100],[7460],[8400]]},
 signs:[[1010,['LANTERN HARBOUR',harbourIn],['FIRST LIGHT',ringIn]],[4050,['WIND RIDGE',ridgeIn],['FIRST LIGHT',ringIn]],[6158,['FIRST LIGHT',ringIn],['FINISH',total]]],
 sights:[['moon gate',0,gateAt],['needle',1060,needleAt[0]],['bridge 1',900,spans[0][2]],['bridge 2',1880,spans[1][2]],['bell tower',2900,3512],['hand 1',4770,hands[0]],['hand 2',4930,hands[1]],['mill 1',6420,mills[0][0]],['mill 2',6740,mills[1][0]],['mill 3',7040,mills[2][0]],['mill 4',7350,mills[3][0]],['mill 6',8170,mills[5][0]],['first light',8380,ringAt]],
 snow:[[-45,bridgeIn+20],[bridgeIn-50,2300,.22]],wet:[[bridgeIn+30,3760]],streets:[street],
 slope:groundAt,rail:(s,d)=>!within([street],s),lamp:(s,d)=>d<0&&!within([[gateAt-60,gateAt+20],street,...spans],s),
 neon:(s,d)=>{const span=spans.find(([a,b])=>s>a&&s<b);return span?[aloft.mixed(span[4],span[5],(s-span[0])/(span[1]-span[0])),d*9.4,6.5]:hung(s)?[0xffa050,d<0?-9.1:8.4,6.6]:null},
 leaves:s=>s>2420&&s<4110||s>8300,tints:{leaf:[0xffa2dc,0xffc6f0,0xf47ac6,0xffdafa]},
 landmarks,build,
 tunnels:[[iceIn,iceOut,60,.7,1]],
 light:[[0,0,aurora],[harbourIn+100,700,blue],[iceIn+120,420,dawn],[ridgeIn+300,600,gold]],
 land:({s,d,side,z},y,M)=>{
  const near=y+relief(s,side,d)-1.4+70*(M-.32)*terrain.smooth(34,130,d),far=-70+520*max(0,M-.44);
  return mix(mix(-70,near,ground(s)),far,terrain.smooth(150,400,d))
 },
 forest:()=>false,side,
 colors:{land:{soil:[0x5a7a44,0x74924e],rock:[0x6a5a7e,0x857296],peak:[0x7c6c92,0x9a8aae],snow:[0xe8ecf8,0xf8faff],shore:0x9a8aae},
  tunnel:[0x9ac4ec,0x86b8ea,0x4f86cc,0xc8e8ff,0x6aa0e0,0x5a94dc,0x8cc0f0,0x5a90d8],tunnelLight:[0xd4f4ff,0x58c8ff,0x7ad4ff,0x5ab8ff,0xb0ecff],portal:[0x9ab8e0,0xaccaec,0xe4f4ff,0xb8d8f4,0x7ae0ff]}
})
})();
