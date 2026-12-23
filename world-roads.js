'use strict';
// Every shape a road can have, one after the other, only at ?world=roads: a
// walled 9 m street, an 18 m boulevard with traffic, banked hairpins up and down
// a hill, a tunnel, a sweeper between gravel shoulders and a tunnel open to the
// sea. It is night, noon and night again on the way, and a green area lies between
// grey ones. Tests and tools drive it; it isn't on any menu.
(()=>{
const ease=(s,a,b)=>{const t=clamp((s-a)/(b-a));return t*t*(3-2*t)};
// How far the land on the left has fallen away to the sea: 0 to 1.
const cove=(s,d)=>d<0?ease(s,2330,2430)*(1-ease(s,2730,2830)):0;
addWorld('roads',{name:'Road Shapes',board:'roads2',length:2800,hidden:true,
 bends:[[290,110,.4],[400,120,-.6],[950,130,.4],
  [1130,170,.9,.2],[1310,180,-2.3,.2],[1520,180,2.3,.2],[1730,170,-.7,.15],[2080,240,-1.3,.15],[2420,300,.8]],
 height:s=>6+36*ease(s,1150,1450)-32*ease(s,1560,1830),
 width:s=>14-5*ease(s,120,200)+9*ease(s,420,560)-7*ease(s,1060,1170)+5*ease(s,1840,1920),
 shoulder:(s,d)=>(d<0?2:0)*ease(s,1180,1220)*(1-ease(s,1700,1740))+3*ease(s,2060,2110)*(1-ease(s,2340,2390)),
 rail:(s,d)=>s<430||s>560&&s<1060&&d>0?'wall':s>1060,
 sectors:[[0,'Old Street'],[500,'Boulevard'],[1100,'Hairpins'],[1900,'Tunnel'],[2440,'Sea Tunnel']],
 tunnels:[[1950,2050,48,-.5],[2470,2690,56,.5,-1]],
 crossings:[{at:[640],side:-1,lead:200}],
 pads:[[760,1.65],[2060,4.7]],ramps:[[860,4.7]],
 traffic:{seed:7,bus:0,oncoming:[[90]]},
 surf:s=>cove(s,-1),
 light:[[0,0,skies.night],[480,440,skies.noon],[1964,60,skies.night],[2070,400,skies.noon]],
 areas:[[1000,400,{slope:0x5f8a3c,road:0xa8a49a,land:{soil:[0x4f7a34,0x6a9444]},trees:[0x4a7038,0x5c8242],sea:[0x0e4a4a,0x4f9a86]}],[1960,80,{}]],
 // The default slope and land, except where they drop off to the sea.
 side(s,d){
  const p=(s,l,y)=>at(s,d*(l+out(s,d)),y),low=s=>[mix(43,27,cove(s,d)),mix(5,-22,cove(s,d))];
  const rock=cove(s,d)>.4,{portal,slope}=colorsAt(s);
  quad(rock?surface.rock:surface.grass,p(s,9.5,.23),p(s,...low(s)),p(s+2,...low(s+2)),p(s+2,9.5,.23),rock?portal[0]:slope)
 },
 land(p,y,M){return mix(plainWorld.land(p,y,M),min(y-3,y-3-1.4*(p.d-9)),cove(p.z,p.side))}
})
})();
