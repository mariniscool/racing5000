// Weather and the sound beside the road (weather.js, ambience.js, sounds.js).
const weatherAlong=fn=>{for(let s=0;s<=total;s+=40)fn(s)};

soraTest('what a world lets you hear is a recording, on its road',({check})=>{
 for(const o of world.sounds){
  const label=o.play+' at '+(o.at?.[0]??o.from);
  check(recordings[o.play],label+' has no recording');
  if(o.at)check(o.at.length===2&&o.at[0]>=0&&o.at[0]<=total+400&&(o.reach>0)!==(o.lead>0),label+' has no place');
  else check(o.from<o.to&&o.from<total,label+' has no stretch');
  if(!o.lead){const s=clamp(o.at?o.at[0]:(max(o.from,0)+min(o.to,total))/2,0,total);check(ambience.levels({s,offset:0})[o.play]?.[0]>0,label+' is silent')}
 }
 weatherAlong(s=>{
  for(const [name,[much,side]] of Object.entries(ambience.levels({s,offset:3})))check(recordings[name]&&much>0&&much<=1.3&&abs(side)<=1,name+' at '+s+': '+much+', '+side)
 });
 if(world.sounds.length){let quiet=0,longest=0;weatherAlong(s=>{quiet=tunnel(s)||Object.keys(ambience.levels({s,offset:0})).length?0:quiet+40;longest=max(longest,quiet)});check(longest<=1000,longest+' m without a sound of its own')}
});

soraTest('weather comes where the world has it, and never on LOW',({check})=>{
 const q=graphics.chosen,{rain,spray,splash,grains,veil,bolt,frame,amid}=showerFX,clock=skyTime.value;
 try{
  for(const level of [0,1,2]){
   graphics.choose(level);frame(practiceStart,run);
   weatherAlong(s=>{
    // In full view of a bolt, when its time has come.
    skyTime.value=showerFX.strike(3).at+.05;frame(s,run);
    const wet=amid(world.rain,s)>0,sand=amid(world.sand,s),storm=amid(world.thunder,s)>.5,label=' on level '+level+' at '+s;
    if(!level)return check(![rain,spray,splash,grains,veil,bolt].some(o=>o.visible),'weather'+label);
    check(rain.visible===wet&&splash.visible===wet,'rain'+label);
    check(!grains.visible||sand>0,'sand'+label);
    check(sand<.9||tunnel(s)||grains.visible&&veil.visible,'no sandstorm'+label);
    check(!veil.visible||world.sand.length||world.mist.length,'veils'+label);
    check(bolt.visible===(storm&&!gloom(s))||gloom(s)>0,'lightning'+label)
   })
  }
 }finally{skyTime.value=clock;graphics.choose(q);reset();draw()}
});

soraTest('lightning flashes at most twice, and rarely',({check})=>{
 const {strike,flashAt}=showerFX;let peaks=0,most=0;
 for(let t=.004;t<2;t+=.002){const x=flashAt(t);most=max(most,x);check(x>=0&&x<=1.05&&(t<.95||!x),'flash '+x+' at '+t);if(x>.05&&x>flashAt(t-.002)&&x>=flashAt(t+.002))peaks++}
 check(peaks===(reduceMotion?1:2)&&(!reduceMotion||most<.45),peaks+' flashes as bright as '+most);
 for(let n=0;n<200;n++){const gap=strike(n+1).at-strike(n).at;check(gap>3,'strike '+n+' follows after '+gap+' s')}
});

soraTest('every car has a voice, and only the coupé keeps the recording as it is',({check})=>{
 for(const c of garage){const [key,hz,gain]=c.voice;check(key>.7&&key<1.5&&hz>80&&hz<4000&&gain>=0&&gain<=6,c.id+': '+c.voice);check((key===1&&!gain)===(c.id==='coupe'),c.id+' sounds like the coupé')}
});
