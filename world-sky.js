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
 [180,150,-.7],[370,170,1.1,.1],[600,150,-.8],[850,140,.55],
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
 [2450,-1,-1],[2560,.5,-1.2],[2800,.45,-1.2],[2900,-1,.5],[2990,.3,-1.3],[3600,.4,-1.3],[3680,-1,.6],[3820,-.9,.5],[3920,.6,-1.1],[4100,.8,-1.2],[4760,.9,-1.2],[4840,-.6,-1],
 [6250,-1,-1],[6320,-1,.4],[6460,-1,.35],[6560,.45,-1.1],[6760,.4,-1.1],[6880,-1.1,.5],[7080,-1.1,.45],[7190,.5,-1.1],[7380,.45,-1.1],[7480,-1,.45],[7640,-1,.35],[7740,.35,-1],[7880,.3,-1],[7980,-1,.4],[8140,-1,.35],[8260,-.5,-1],[8500,-.7,-.9],[9100,-.8,-.8]]);
// The height of the ground over the road, d metres beside it: a ledge, and then the mountain.
function relief(s,side,d){
 const k=slopes(s,side<0?1:2),o=max(0,d-11.5),wave=.5+.5*sin(s*.021+side*2)*sin(s*.0083+1);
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
 if(ground(s)<.5||ground(e)<.5)return strip(s,e,d*(9.5+out(s,d)),d*(9.5+out(s,d)),.2,0x2c3452,-1.8,surface.plain,d*(9.5+out(e,d)));
 for(let i=0;i<5;i++){
  const [a,b]=[steps[i],steps[i+1]],o=out(s,d),o2=out(e,d),y=(s,a)=>i||a>9.5?relief(s,d,a)+(a>12&&a<43?.9*(dice(s&~3,a+d)-.5):0):.2,ya=y(s,a),yb=y(s,b),steep=abs(yb-ya)>.75*(b-a);
  quad(steep?surface.ledge:ice?surface.snow:surface.grass,at(s,d*(a+o),ya),at(s,d*(b+o),yb),at(e,d*(b+o2),y(e,b)),at(e,d*(a+o2),y(e,a)),new T.Color(steep?rock[(i+(dice(s,i)<.3))%2]:ice?[0xe2e8f8,0xd4dcf0][i%2]:soil[(i>2)*1]).multiplyScalar(.9+.2*dice(s,i+20)))
 }
}
addWorld('sky',{
 name:'Sky Road',length:total,bends,height,clouds:34,
 sectors:[[0,'Snow Gate'],[bridgeIn,'Aurora Bridge'],[harbourIn,'Lantern Harbour'],[handsIn-100,'Bridge of Hands'],[ridgeIn,'Wind Ridge'],[ringIn,'First Light']],
 snow:[[-45,2300]],
 tunnels:[[iceIn,iceOut,60,.7,1]],
 light:[[0,0,aurora],[harbourIn+100,700,blue],[iceIn+120,420,dawn],[ridgeIn+300,600,gold]],
 land:({s,d,side,z},y,M)=>{
  const near=y+relief(s,side,d)-1.4+70*(M-.32)*terrain.smooth(34,130,d),far=-70+520*max(0,M-.44);
  return mix(mix(-70,near,ground(s)),far,terrain.smooth(150,400,d))
 },
 forest:()=>false,side,
 colors:{land:{soil:[0x5a7a44,0x74924e],rock:[0x6a5a7e,0x857296],peak:[0x7c6c92,0x9a8aae],snow:[0xe8ecf8,0xf8faff],shore:0x9a8aae}}
})
})();
