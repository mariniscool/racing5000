'use strict';
// Every shape a road can have, one after the other, only at ?world=roads: a
// walled 9 m street, an 18 m boulevard with traffic, banked hairpins up and down
// a hill, a tunnel and a sweeper between gravel shoulders. Tests and tools
// drive it; it isn't on any menu.
(()=>{
const ease=(s,a,b)=>{const t=clamp((s-a)/(b-a));return t*t*(3-2*t)};
addWorld('roads',{name:'Road Shapes',length:2400,hidden:true,
 bends:[[290,110,.4],[400,120,-.6],[950,130,.4],
  [1130,170,.9,.2],[1310,180,-2.3,.2],[1520,180,2.3,.2],[1730,170,-1.1,.15],[2080,240,-.9,.15]],
 height:s=>6+36*ease(s,1150,1450)-32*ease(s,1560,1830),
 width:s=>14-5*ease(s,120,200)+9*ease(s,420,560)-7*ease(s,1060,1170)+5*ease(s,1840,1920),
 shoulder:(s,d)=>(d<0?2:0)*ease(s,1180,1220)*(1-ease(s,1700,1740))+3*ease(s,2060,2110),
 rail:(s,d)=>s<430||s>560&&s<1060&&d>0?'wall':s>1060,
 sectors:[[0,'Old Street'],[500,'Boulevard'],[1100,'Hairpins'],[1900,'Tunnel']],
 tunnels:[[1950,2050]],
 crossings:[{at:[640],side:-1,lead:200}],
 pads:[[760,1.65],[2060,4.7]],ramps:[[860,4.7]],
 traffic:{seed:7,bus:0,oncoming:[[90]]}
})
})();
