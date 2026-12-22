// The light and the colours that change along the way (`light` and `areas` in worlds.js).
// Where a leap may stand: deep enough in a closed tunnel that neither mouth shows it.
const hidden=(w,from,to)=>w.tunnels.some(([a,b,,,open])=>!open&&from>=a+10&&to<=b-20);
soraTest('every world changes its light slowly, or out of sight in a tunnel',({check})=>{
 for(const w of Object.values(worlds)){
  check(w.light.length&&w.light[0][0]===0&&w.light.every(([,,o])=>Object.keys(skies.noon).every(k=>o[k]!==undefined)),w.id+': an incomplete sky');
  for(const list of [w.light,[[0,0],...w.areas]])for(let i=1;i<list.length;i++){
   const [from,over]=list[i],[f,o]=list[i-1],name=w.id+' at '+from;
   check(Number.isInteger(from)&&Number.isInteger(over)&&over>0&&from>=f+o&&from+over<=w.length,name+': begins before the last change is over');
   if(list===w.light)check(over>=400||hidden(w,from,from+over),name+': the light leaps in sight')
  }
 }
});
soraTest('no jump in light, colour or shadow along the way',({check})=>{
 const was=graphics.chosen,way=V(),tint=V(),flat=()=>['low','mid','top','glow','skyLight','groundLight','cloudLit','cloudShade','look','dark'].flatMap(k=>[...skyNow[k]]);
 try{
  let before=null;
  for(let s=practiceStart;s<practiceEnd;s+=2){
   setSky(s);const now=flat(),sea=colorsAt(s).sea.flatMap(c=>new T.Color(c).toArray());
   if(before&&!hidden(world,s-2,s)){
    const most=max(...now.map((v,i)=>abs(v-before.now[i])/max(1,abs(v),abs(before.now[i]))));
    check(most<.025,'the sky jumps by '+most.toFixed(3)+' at '+s);
    // From a noon sun of 6 to none in 200 m, eased at both ends.
    check(tint.distanceTo(air.sunTint.value)<.15,'the sun jumps by '+tint.distanceTo(air.sunTint.value).toFixed(3)+' at '+s);
    // Shadows turn at most half a degree per metre, or while there are none.
    check(way.angleTo(air.sunWay.value)<.018||air.sunTint.value.length()<.12,'the shadows swing by '+way.angleTo(air.sunWay.value).toFixed(3)+' at '+s);
    check(sea.every((v,i)=>abs(v-before.sea[i])<.03),'the colour of the sea jumps at '+s)
   }
   before={now,sea};way.copy(air.sunWay.value);tint.copy(air.sunTint.value)
  }
 }finally{graphics.choose(was);reset();draw()}
});
soraTest('each moment has its own sky, light and reflections',({check})=>{
 const was=graphics.chosen,a=new Uint16Array(4);
 // One spot in the mixed picture that shiny things reflect here.
 const up=()=>{const {env}=graphics;renderer.readRenderTargetPixels(env,env.width>>1,env.height*.375|0,1,1,a);return [...a].slice(0,3).map(T.DataUtils.fromHalfFloat)};
 try{
  graphics.choose(1);
  moments.forEach(({from,over,sky:own},i)=>{
   run.s=from+over+(i?1:0);if(run.s<practiceStart||run.s>practiceEnd)return;
   draw();const {at,t}=momentAt(run.s);
   check(at===i&&t===1&&own.low.every((v,k)=>abs(v-skyNow.low[k])<1e-5),'moment '+i+' never comes at '+run.s);
   const seen=up();check(seen.every(Number.isFinite)&&seen.some(v=>v>0),'no reflections at '+run.s+': '+seen);
   if(!i)return;
   run.s=from+over/2;draw();const half=up();run.s=from;draw();const old=up();
   check(half.every((v,k)=>abs(v-(old[k]+seen[k])/2)<.02+.02*v),'reflections at '+run.s+' are not halfway: '+[old,half,seen].map(c=>c.map(v=>v.toFixed(3))).join(' | '))
  })
 }finally{graphics.choose(was);reset();draw()}
});
soraTest('the land takes the colours of its area',({check})=>{
 const {colors,areas}=world;
 check(colorsAt(0)===(areas[0]?.[0]===0?areas[0][2]:colors),'the ride starts in another area');
 areas.forEach(([from,over,own],i)=>{
  check(colorsAt(from+over)===own&&own.trees.length&&own.land.snow.length===2,'area '+i+' misses colours');
  const half=colorsAt(from+over/2),old=i?areas[i-1][2]:colors;
  check(half===colorsAt(from+over/2)&&half.road===new T.Color(old.road).lerp(new T.Color(own.road),.5).getHex(),'no mix halfway into area '+i)
 });
 check(!areas.length||terrain.landMat.fragmentShader.includes('area'+areas.length),'the land has one colour')
});
