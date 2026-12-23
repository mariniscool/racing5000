'use strict';
// A shower where the world has rain. It wraps in world space so it sweeps
// past the lens in corners. The tyres throw up what lies on the road.
const showerFX=(()=>{
 const drops=1800,points=new Float32Array(drops*6);
 for(let i=0;i<drops;i++){
  const u=(i*.61803399)%1,v=(i*.75487766)%1,w=(i*.56984029)%1;
  points.set([u,v,w,u,v,w],6*i)
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(points,3));
 geo.setAttribute('end',new T.Float32BufferAttribute(Array.from({length:2*drops},(_,i)=>i%2),1));
 const amount={value:0};
 const rain=new T.LineSegments(geo,new T.ShaderMaterial({
  uniforms:{clock:skyTime,amount},transparent:true,depthWrite:false,
  vertexShader:`#include <air>
   attribute float end;uniform float clock,amount;
   varying vec4 tint;
   void main(){
    vec3 box=vec3(42.,18.,42.);
    vec3 q=position*box+clock*vec3(2.,-19.,0.);
    vec3 p=cameraPosition+mod(q-cameraPosition+box*.5,box)-box*.5;
    float d=distance(p,cameraPosition);
    // Drops catch the light of the sky and of the lamps they fall past.
    vec3 shine=.35*(skyLight+groundLight)+.05*sunTint+.09*glowLight(p-cameraPosition,vec3(0.,1.,0.));
    tint=vec4(shine,amount*.58*smoothstep(2.,6.,d)*(1.-smoothstep(14.,21.,d))*(1.-end));
    p+=vec3(-.082,.65,0.)*end;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`varying vec4 tint;void main(){gl_FragColor=tint;
#include <colorspace_fragment>
}`
 }));
 rain.visible=false;rain.frustumCulled=false;rain.renderOrder=2;scene.add(rain);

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
  return smoothstep(.5,.62,texel(l/31+.3,s/31+.3,5)+.12*(texel(s*.031,l*.083,1)-.5)+.05*exp(-9*k*k))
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
  let wet=0;for(const [a,b] of world.rain)wet+=smoothstep(a-20,a+90,s)*(1-smoothstep(b-90,b+20,s));
  // Drawn once without a drop at a new level, or the first rain waits for its shaders.
  amount.value=wet;rain.visible=spray.visible=graphics.level>0&&(wet>0||warm!==graphics.level&&world.rain.length>0);warm=graphics.level;
  if(world.rain.length)wheels(s,d,wet*(1-air.airState.value.x))
 }
 return {rain,spray,frame,get thrown(){return next}}
})();
