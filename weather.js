'use strict';
// What falls and blows, each where the world asks for it: `rain`, `thunder`, `sand` and
// `mist` in worlds.js. LOW shows none of it but what lies on the road (materials.js). Snow and
// leaves fall in play.js and scenery.js, and what the tyres throw up dry is smoke there.
const showerFX=(()=>{
 // How much of one of them there is at s; it comes and goes over some 100 m.
 // None of it reaches a secret place (secrets.js).
 const hidden=s=>detour!==null&&s>=detour.deep&&s<detour.light;
 const amid=(list,s)=>hidden(s)?0:list.reduce((sum,[a,b,much=1,rise])=>sum+much*(rise?smoothstep(a,a+rise,s):smoothstep(a-20,a+90,s))*(1-smoothstep(b-90,b+20,s)),0);
 // Streaks in a box round the camera. They wrap in world space, so they sweep
 // past the lens in corners: drops that fall, and sand that flies along with the wind.
 const drops=1800,points=new Float32Array(drops*6);
 for(let i=0;i<drops;i++){
  const u=(i*.61803399)%1,v=(i*.75487766)%1,w=(i*.56984029)%1;
  points.set([u,v,w,u,v,w],6*i)
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(points,3));
 geo.setAttribute('end',new T.Float32BufferAttribute(Array.from({length:2*drops},(_,i)=>i%2),1));
 function streaks({box,speed,length,shine,strength}){
  const amount={value:0},o=new T.LineSegments(geo,new T.ShaderMaterial({
   uniforms:{clock:skyTime,amount},transparent:true,depthWrite:false,
   vertexShader:`#include <air>
    attribute float end;uniform float clock,amount;
    varying vec4 tint;
    void main(){
     vec3 box=vec3(${box});
     vec3 q=position*box+clock*vec3(${speed});
     vec3 p=cameraPosition+mod(q-cameraPosition+box*.5,box)-box*.5;
     float d=distance(p,cameraPosition);
     vec3 shine=${shine};
     tint=vec4(shine,amount*${strength}*smoothstep(2.,6.,d)*(1.-smoothstep(14.,21.,d))*(1.-end));
     p+=vec3(${length})*end;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`varying vec4 tint;void main(){gl_FragColor=tint;
#include <colorspace_fragment>
}`
  }));
  o.visible=false;o.frustumCulled=false;o.renderOrder=2;scene.add(o);
  return {o,amount}
 }
 // Drops catch the light of the sky and of the lamps they fall past.
 const rain=streaks({box:'42.,18.,42.',speed:'2.,-19.,0.',length:'-.082,.65,0.',strength:'.8',
  shine:'.5*(skyLight+groundLight)+.05*sunTint+.09*glowLight(p-cameraPosition,vec3(0.,1.,0.))'});
 const grains=streaks({box:'42.,14.,42.',speed:'17.,-1.4,6.',length:'-.62,.05,-.22',strength:'.9',
  shine:'vec3(1.,.74,.44)*(.34*(skyLight+groundLight)+.2*sunTint)'});

 // Drops burst where they hit the road: specks that hop from it, three to a drop,
 // each time at another place near the car. `deck` is the road there: a place on it, which
 // way it runs and climbs, how it lies (its bank, how that changes, half its bend), half
 // its width and how far the car has come.
 const hops=900,splashGeo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(Array.from({length:3*hops},(_,i)=>{const n=floor(i/9);return i%3===0?(n*.61803399)%1:i%3===1?(n*.75487766)%1:floor(i/3)%3}),3));
 const deck={road:{value:V()},runs:{value:V()},lay:{value:V()},reach:{value:7},gone:{value:0}};
 const splash=new T.Points(splashGeo,new T.ShaderMaterial({uniforms:{clock:skyTime,amount:rain.amount,pixels:{get value(){return heightPixels.value}},...deck},transparent:true,depthWrite:false,
  vertexShader:`#include <air>
   uniform float clock,amount,pixels,reach,gone;uniform vec3 road,runs,lay;varying vec4 tint;
   float dice(float x){return fract(sin(x)*43758.5);}
   void main(){
    float t=clock*(2.6+position.x)+position.y*7.,n=floor(t),age=t-n,a=position.z*2.1+n;
    // From 5 m behind the car to 34 ahead of it, over the width of the road, standing still in the world.
    float along=mod(dice(n*3.1+position.x*91.)*39.-gone,39.)-5.,side=(dice(n*5.7+position.y*77.)*2.-1.)*reach;
    vec2 way=normalize(runs.xz);vec3 p=road+vec3(way.x*along-way.y*side,runs.y*along,way.y*along+way.x*side);
    p.y-=side*(lay.x+lay.y*along);p.xz+=vec2(-way.y,way.x)*lay.z*along*along;
    p+=vec3(cos(a),0.,sin(a))*.13*age;p.y+=.03+(.34+.3*dice(a))*age*(1.-age);
    vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
    gl_PointSize=clamp(pixels*projectionMatrix[1][1]*.011/max(.2,-v.z),1.,5.);
    tint=vec4(.45*(skyLight+groundLight)+.08*sunTint+.16*glowLight(p-cameraPosition,vec3(0.,1.,0.)),amount*.75*(1.-age)*smoothstep(2.,4.,-v.z)*(1.-smoothstep(24.,38.,-v.z))*(1.-.95*airState.x));
   }`,
  fragmentShader:`varying vec4 tint;void main(){vec2 p=gl_PointCoord*2.-1.;gl_FragColor=vec4(tint.rgb,tint.a*max(0.,1.-.7*dot(p,p)));
#include <colorspace_fragment>
}`}));
 splash.visible=false;splash.frustumCulled=false;splash.renderOrder=2;scene.add(splash);

 // Banks of mist, and veils of sand that the wind drives over the plain: upright soft
 // clouds, one every so many metres of road, each with its own place and shape. The
 // wind takes sand across the road, over and over; mist only sways.
 const BANKS=40,EVERY=8,banks=new T.InstancedBufferGeometry();
 banks.setIndex([0,1,2,0,2,3]);
 banks.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 for(const [name,n] of [['spot',4],['look',4]])banks.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(BANKS*n),n).setUsage(T.DynamicDrawUsage));
 const veil=new T.Mesh(banks,new T.ShaderMaterial({uniforms:{clock:skyTime},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`#include <air>
   attribute vec4 spot,look;uniform float clock;varying vec2 corner;varying vec3 ray,tint;varying float alpha,seed;
   void main(){
    // spot: place and a random number; look: half its width and height, how much, and 1 for sand.
    vec3 p=spot.xyz;seed=spot.w;float ends=1.;
    if(look.w>.5){float x=fract(clock*(.13+.05*seed)+seed*7.);p.xz+=vec2(.94,.33)*(x*130.-65.);ends=smoothstep(0.,.22,x)*(1.-smoothstep(.74,1.,x));}
    else p.xz+=3.*vec2(sin(clock*.13+seed*40.),cos(clock*.11+seed*29.));
    vec3 to=p-cameraPosition;float d=length(to.xz);
    alpha=look.z*ends*smoothstep(7.,34.,d)*(1.-smoothstep(230.,310.,d))*(1.-airState.x);
    gl_Position=vec4(0.,0.,2.,1.);if(alpha<.004)return;
    corner=position.xy;p+=vec3(-to.z,0.,to.x)/d*corner.x*look.x;p.y+=corner.y*look.y;ray=p-cameraPosition;
    vec3 eye=normalize(ray);float through=pow(max(dot(eye,sunWay),0.),4.);
    tint=(mix(groundLight,skyLight,.65)*.34+sunTint*(.07+.3*through))*mix(vec3(1.),vec3(1.5,1.02,.6),look.w);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`#include <air>
#include <surface>
   uniform float clock;varying vec2 corner;varying vec3 ray,tint;varying float alpha,seed;
   void main(){
    float r=max(1.-dot(corner,corner),0.);if(r<=0.)discard;
    vec2 q=corner*vec2(.21,.1)+seed*vec2(5.,9.);q.x-=clock*.012;
    float n=.6*texture(surfaces,vec3(q,5.)).b+.4*texture(surfaces,vec3(q*2.3+.3,10.)).b,a=alpha*r*smoothstep(.3,.72,n+.25*(r-.5));
    if(a<.004)discard;
    gl_FragColor=vec4(haze(tint,ray),a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
   }`}));
 veil.visible=false;veil.frustumCulled=false;veil.renderOrder=1;scene.add(veil);
 const stands=new Int32Array(BANKS).fill(-1e6),dice=(n,k)=>{const x=sin(n*127.1+k*311.7)*43758.5453;return x-floor(x)};
 // Each bank is set once as it comes in sight, and leaves behind the camera. Neighbours
 // are 7 apart in the buffer, so MEDIUM, which draws its first part, misses no more than two in a row.
 function drawBanks(s){
  if(hidden(s)){stands.fill(-1e6);return false}
  let any=false;const {spot,look}=banks.attributes,first=floor(s/EVERY)-1;
  for(let k=first;k<first+BANKS;k++){
   const i=((7*k)%BANKS+BANKS)%BANKS;
   if(stands[i]!==k){
    stands[i]=k;const at_=clamp(k*EVERY,0,centers.length-1),sand=tunnel(at_)?0:amid(world.sand,at_)**2,mist=tunnel(at_)?0:amid(world.mist,at_),blown=sand>mist;
    // Most mist hangs beside the road, some of it across.
    const side=dice(k,1)<.5?-1:1,l=blown?0:dice(k,2)<.24?side*4*dice(k,3):side*(15+34*dice(k,3)),wide=blown?13+13*dice(k,4):15+17*dice(k,4),high=blown?3+4*dice(k,5):2.2+3.4*dice(k,5);
    const p=at(at_,l,blown?high*.72:.55*high+.3);
    spot.setXYZW(i,p.x,p.y,p.z,dice(k,6));look.setXYZW(i,wide,high,blown?min(.8*sand,.9):min(mist,1)*(abs(l)<9?.24:.5),+blown);
    spot.needsUpdate=look.needsUpdate=true
   }
   any||=look.getZ(i)>0
  }
  return any
 }

 // Lightning: a bolt somewhere ahead every 9 s or so, and the sky and all below it light up twice.
 // It depends on the clock alone, so a ride looks the same every time. The thunder
 // comes later, by how far away it was (ambience.js).
 const EACH=9,bolt=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(3*400),3).setUsage(T.DynamicDrawUsage)),
  new T.ShaderMaterial({...added,side:T.DoubleSide,uniforms:{power:{value:0}},vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform float power;void main(){gl_FragColor=vec4(vec3(2.6,2.9,4.)*power,1.);}'}));
 bolt.visible=false;bolt.frustumCulled=false;scene.add(bolt);
 let struck=-1;
 const strike=n=>({at:EACH*n+1.5+5.5*dice(n,1),far:500+900*dice(n,2),side:(dice(n,3)-.5)*(dice(n,4)<.5?.3:1.1)});
 // How bright the flash of strike n is after t seconds: twice, never faster than the eye may bear.
 // Reduced motion in the system leaves one soft one.
 const flashAt=t=>t<0||t>.9?0:reduceMotion?.4*exp(-4*t)*min(1,t*12):min(1,t*30)*exp(-9*t)+(t>.38?.75*min(1,(t-.38)*30)*exp(-7*(t-.38)):0);
 function forge(n,s){
  const {far,side}=strike(n),a=heading(s+60)+side,o=at(s,0),mid=V(o.x+sin(a)*far,0,o.z-cos(a)*far),right=V(cos(a),0,sin(a)),top=330,list=bolt.geometry.attributes.position;
  let v=0,k=0;
  const jag=(x,y,down,steps,wide)=>{for(let i=0;i<steps&&v<384;i++){
   const X=x+(dice(n,20+k)-.5)*down*.95,Y=y-down*(.6+.8*dice(n,60+k++)),w=wide*far*(1-.6*i/steps);
   for(const [e,h] of [[x-w,y],[x+w,y],[X+w,Y],[x-w,y],[X+w,Y],[X-w,Y]])list.setXYZ(v++,mid.x+right.x*e,h-8,mid.z+right.z*e);
   if(wide>.0015&&i>2&&dice(n,90+i)<.3)jag(X,Y,down*.55,6,.0011);
   x=X;y=Y
  }};
  jag(0,top,24,16,.0026);bolt.geometry.setDrawRange(0,v);list.needsUpdate=true
 }
 function lightning(s){
  const n=floor(skyTime.value/EACH),{at:start,far}=strike(n),t=skyTime.value-start,much=min(1,amid(world.thunder,s)),power=much>.2?much*flashAt(t)*(1-air.airState.value.x):0;
  bolt.visible=power>.02&&t<.62;bolt.material.uniforms.power.value=power;
  if(power>0){
   if(struck!==n){struck=n;forge(n,s);ambience.thunder(far)}
   // The clouds most of all, then what stands below. sky.js sets all of these again every frame.
   for(let i=0;i<3;i++){const c=[.62,.72,1][i]*power;skyNow.cloudLit[i]+=1.5*c;skyNow.cloudShade[i]+=.7*c;skyNow.top[i]+=.1*c;skyNow.mid[i]+=.32*c;skyNow.low[i]+=.4*c;skyNow.skyLight[i]+=2.2*c;skyNow.groundLight[i]+=.5*c}
   ambient.color.fromArray(skyNow.skyLight);ambient.groundColor.fromArray(skyNow.groundLight)
  }
  if(skyTime.value<strike(struck).at)struck=-1
 }

 // Spray: every tyre throws up drops and mist where it rolls, more out of the
 // pools that shine on the road (materials.js). The rear tyres leave two
 // plumes in the wake, the front ones wings of water beside the car. A
 // particle keeps a share of the car's speed, and is drawn as long as it moves
 // past the lens while the shutter is open. Water sends light on in the way it
 // was going: lamps and neon ahead shine through it, the tail lights redden
 // it and the flames of a boost turn it blue. One draw, only on wet road above
 // LOW.
 const count=3000,cloud=new T.InstancedBufferGeometry();
 cloud.setIndex([0,1,2,0,2,3]);
 cloud.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 // Place and birth; speed and a random number; mist or drop, strength, the road's slope.
 for(const [name,n] of [['from',4],['move',4],['look',3]])
  cloud.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(count*n),n).setUsage(T.DynamicDrawUsage));
 cloud.instanceCount=count;
 const u={clock:skyTime,pace:{value:V()},rear:{value:body.matrixWorld},glow:{value:0},lamp:{value:V()}};
 onCar(()=>u.lamp.value.set(...model.shape.tail));
 const spray=new T.Mesh(cloud,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`#include <air>
   attribute vec4 from,move;attribute vec3 look;
   uniform float clock;uniform vec3 pace;uniform mat4 rear;uniform float glow;uniform vec3 lamp;
   varying vec2 corner;varying vec3 tint,ray;varying float alpha,lift;flat varying vec2 kind;
   // Drops fall as they fly; mist soon hangs in the air.
   vec3 place(float t){
    float drag=mix(2.6,1.1,look.x);
    return from.xyz+move.xyz*(1.-exp(-drag*t))/drag-vec3(0.,mix(.5,4.9,look.x)*t*t,0.);
   }
   void main(){
    float t=clock-from.w,seed=move.w,life=mix(.55+.4*seed,.3+.35*seed,look.x),age=t/life;
    gl_Position=vec4(0.,0.,2.,1.);
    if(t<0.||age>=1.)return;
    vec3 p=place(t);vec4 a=viewMatrix*vec4(p,1.);
    if(a.z>-.6)return;
    // Where it was when the shutter opened, seen from the lens that moves along.
    float open=min(t,.011);vec4 b=viewMatrix*vec4(place(t-open)+pace*open,1.);b.z=min(b.z,-.3);
    vec2 way=a.xy/a.z-b.xy/b.z;way=way/max(length(way),1e-5);
    corner=position.xy;kind=vec2(look.x,seed);ray=p-cameraPosition;
    lift=p.y-from.y-look.z*length(p.xz-from.xz);
    if(look.x>.5){
     a=mix(b,a,corner.y*.5+.5);
     a.xy+=vec2(-way.y,way.x)*corner.x*max(.002+.0055*seed*seed*seed,-a.z*.0005);
     alpha=look.y*(1.-age*age)*smoothstep(-.02,.03,lift);
    }else{
     float r=mix(.1,.5+.45*seed,1.-exp(-7.*t));
     vec2 off=vec2(-way.y,way.x)*corner.x*r-way*corner.y*r*1.8;
     a.xy+=off;lift+=off.x*viewMatrix[1][0]+off.y*viewMatrix[1][1];
     alpha=look.y*smoothstep(0.,.05,t)*(1.-age)*smoothstep(1.,4.,-a.z);
    }
    if(alpha<.003)return;
    vec3 eye=normalize(ray),light=mix(groundLight,skyLight,.6)*(1.-.88*airState.x)
     +sunTint*sunShade(ray,vec3(0.,1.,0.))*(1.-airState.x)*(.3+2.*pow(max(dot(eye,sunWay),0.),6.));
    // The lamp of a boost hangs inside the plume: dimmed, or it bleaches the strands.
    for(int i=0;i<${LAMPS};i++){
     if(lampAt[i].w<=0.)break;
     vec3 l=lampAt[i].xyz-ray;float q=dot(l,l),far=max(1.-q/900.,0.),c=max(dot(l,eye)*inversesqrt(q),0.);
     light+=lampHue[i]*lampAt[i].w*far*far/(1.+.05*q)*min(.12+q/50.,1.)*(.3+.6*c*c+2.6*pow(c,10.));
    }
    vec3 own=(p-rear[3].xyz)*mat3(rear);own.x=abs(own.x);
    vec3 stop=own-lamp;
    light+=glow*vec3(1.,.035,.09)/(1.+5.*dot(stop,stop));
    tint=light*.6;
    gl_Position=projectionMatrix*a;
   }`,
  fragmentShader:`#include <air>
#include <surface>
   varying vec2 corner;varying vec3 tint,ray;varying float alpha,lift;flat varying vec2 kind;
   void main(){
    float a=alpha,side=1.-corner.x*corner.x;vec3 c=tint;
    if(kind.x>.5){a*=side*(.35+.65*smoothstep(-1.,.8,corner.y));c*=.5+3.*kind.y*kind.y;}
    else{
     float r=max(1.-dot(corner,corner),0.);vec2 q=corner*vec2(.16,.1)+kind.y*vec2(7.,13.);
     // Torn into strands along its way, with fine drops in it.
     float strands=texture(surfaces,vec3(q*vec2(2.2,.7),5.)).b,fine=texture(surfaces,vec3(q*vec2(5.,2.2),9.)).b;
     a*=r*smoothstep(.36,.74,strands+.7*(fine-.5))*1.15*smoothstep(0.,.3,lift);
    }
    if(a<.004)discard;
    gl_FragColor=vec4(haze(c,ray),min(a,1.));
#include <tonemapping_fragment>
#include <colorspace_fragment>
   }`}));
 spray.visible=false;spray.frustumCulled=false;spray.renderOrder=2;scene.add(spray);
 // How deep the water stands under a tyre: the pools the road's shader draws, deepest in
 // the two tracks that tyres polish in every lane.
 function pool(s,l){
  const {data,width:n}=air.surfaces.value.image,texel=(u,v,layer)=>data[4*(n*(n*layer+floor((v%1+1)%1*n))+floor((u%1+1)%1*n))+2]/255;
  const w=half(s)/7,a=abs(l),k=half(s)<5.49?abs(abs(a-3.5*w)-.78):min(abs(abs(a-1.62*w)-.78),abs(abs(a-4.72*w)-.78));
  return smoothstep(.5,.62,texel(l/31+.3,s/31+.3,5)+.12*(texel(s*.031,l*.083,10)-.5)+.05*exp(-9*k*k))
 }
 const last={clock:0,s:0,air:false,seen:false,wheels:[V(),V(),V(),V()]},due=new Float32Array(8);
 let next=0,sent=0,warm=0;
 function throwUp(kind,p,birth,forward,lateral,up,strength,h,slope){
  const i=next++%count,a=cloud.attributes;
  a.from.setXYZW(i,p.x,p.y,p.z,birth);
  a.move.setXYZW(i,sin(h)*forward+cos(h)*lateral,up+slope*forward,-cos(h)*forward+sin(h)*lateral,Math.random());
  a.look.setXYZ(i,kind,strength,slope)
 }
 // Per metre driven, so it looks the same at every frame rate.
 function wheels(s,d,wet){
  const now=skyTime.value,way=s-last.s,landed=last.air&&!d.air?d.landing*wet:0,yaw=pose.yaw,h=heading(s),f=Math.random;
  if(now<last.clock){cloud.attributes.from.array.fill(-1e4);cloud.attributes.from.clearUpdateRanges();cloud.attributes.from.needsUpdate=true;next=sent=0}
  const on=spray.visible&&last.seen&&way>0&&way<12&&!d.air&&d.y<.2,pace=clamp((d.speed-6)/44)*wet;
  const slope=(at(s+2).y-at(s-2).y)/4,slide=abs(yaw)>.14?(yaw>0?-1:1)*clamp((abs(yaw)-.14)/.38):0,spot=V(),{axles,track}=model.shape.fit;
  for(let w=0;w<4;w++){
   const side=w%2?1:-1,back=w<2,z=back?axles[1]+.13:axles[0]+.1,l=d.offset+side*track*cos(yaw)-z*sin(yaw),along=s-side*track*sin(yaw)-z*cos(yaw);
   const p=at(along,l,.05),before=last.wheels[w];
   if(on){
    const deep=pool(along,l),much=pace*(back?.75+.5*deep:.15+1.1*deep);
    due[w]+=way*much*(back?2.6:1.8)+12*landed;due[w+4]+=way*much*(back?26:20)+90*landed;
    for(;due[w]>=1;due[w]--){
     const x=f();spot.lerpVectors(before,p,x);
     throwUp(0,spot,mix(last.clock,now,x),d.speed*(back?.4+.2*f():.68+.12*f()),
      back?side*(.2+1.8*f())+slide*(2+4*f()):side*(1.5+3*f())*(.5+deep),(back?1.6+2.4*f():.7+1.3*f())*(.5+.5*pace+landed),min(1,.55+.4*much),h,slope)
    }
    for(;due[w+4]>=1;due[w+4]--){
     const x=f();spot.lerpVectors(before,p,x);
     throwUp(1,spot,mix(last.clock,now,x),d.speed*(back?.35+.35*f():.66+.2*f()),
      back?side*(3.6*f()-.6)+slide*(1+7*f()):side*(1+6*f())*(.4+deep),(back?1+4.5*f():.6+3.2*f()*(.4+deep))*(.5+.5*pace+landed),.35+.6*f(),h,slope)
    }
   }
   before.copy(p)
  }
  // The first frame in the rain sends the whole buffer, so nothing starts in it.
  last.clock=now;last.s=s;last.air=d.air;last.seen=spray.visible;
  u.pace.value.set(sin(h)*d.speed,slope*d.speed,-cos(h)*d.speed);
  u.glow.value=9*skyNow.dark[2]*(tail[0].material.opacity-.4);
  upload(cloud,['from','move','look'],sent,next,count,1);sent=next
 }
 function frame(s,d){
  const wet=amid(world.rain,s),damp=amid(wetRoad,s),on=graphics.level>0,sand=amid(world.sand,s)**2*(1-air.airState.value.x),hazy=on&&drawBanks(s);
  // Drawn once without a drop at a new level, or the first rain waits for its shaders.
  const first=on&&warm!==graphics.level;warm=graphics.level;
  rain.amount.value=wet*(1-air.airState.value.x);rain.o.visible=splash.visible=on&&(wet>0||first&&world.rain.length>0);spray.visible=on&&(damp>0||first&&wetRoad.length>0);
  air.airState.value.w=on?clamp(rain.amount.value):0;
  grains.amount.value=min(sand,1);grains.o.visible=on&&(sand>.01||first&&world.sand.length>0);
  veil.visible=hazy||first&&world.sand.length+world.mist.length>0;banks.instanceCount=graphics.level>1?BANKS:BANKS*.7;
  if(splash.visible){const h=heading(s);deck.road.value.copy(at(s,0));deck.runs.value.set(sin(h),(at(s+12).y-at(s).y)/12,-cos(h));deck.lay.value.set(between(tilts,s),(between(tilts,min(s+20,total))-between(tilts,s))/20,(heading(s+24)-h)/48);deck.reach.value=half(s);deck.gone.value=s}
  if(world.thunder.length&&on){lightning(s);bolt.visible||=first}else bolt.visible=false;
  if(wetRoad.length)wheels(s,d,damp*(1-air.airState.value.x))
 }
 return {rain:rain.o,spray,grains:grains.o,splash,veil,bolt,frame,amid,strike,flashAt,get thrown(){return next}}
})();
