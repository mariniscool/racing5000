'use strict';
// What the secret places are built with (secrets-sunset.js and the other three): halls along
// the road, crystals, still water, shafts of light. The light of a hall that never changes is
// painted into its colours: `lights` lists what shines, [s, l, h, colour, reach, power], and
// paint() works out what reaches a place.
const den=(()=>{
const {dice}=azure;
let lights=[];
const color=new T.Color(),mixed=new T.Color();
function light(list){lights=list.map(([s,l,h,c,reach=20,power=1])=>({p:at(s,l,h),c:new T.Color(c).multiplyScalar(power),reach}))}
// The colour of something at p under a light of `base` all round.
function paint(p,col,base=.25){
 mixed.setRGB(base,base,base);
 for(const {p:q,c,reach} of lights){const far=p.distanceTo(q)/reach;if(far<1){const k=(1-far)**2;mixed.r+=c.r*k;mixed.g+=c.g*k;mixed.b+=c.b*k}}
 return color.set(col).multiply(mixed)
}
// A skin along the road: ring(s,k) gives its outline as [l, h] from one side to the other,
// tint(i,k,p) the colour of a face, or null for a hole. Every face gets its own light.
function skin(from,to,step,ring,tint,made=surface.rock,base){
 let last=null;const n=Math.ceil((to-from)/step),mid=V();
 for(let k=0;k<=n;k++){
  const s=min(to,from+k*step),row=ring(s,k).map(([l,y])=>at(s,l,y));
  if(last)for(let i=0;i<row.length-1;i++){
   const a=last[i],b=last[i+1],c=row[i+1],d=row[i],flip=(i+k)&1;
   for(const [p,q,r] of flip?[[a,b,d],[b,c,d]]:[[a,b,c],[a,c,d]]){
    mid.copy(p).add(q).add(r).multiplyScalar(1/3);const own=tint(i,k,mid);if(own===null)continue;const col=paint(mid,own,base);
    emit(made,p,col);emit(made,q,col);emit(made,r,col)
   }
  }
  last=row
 }
}
// Smooth dice, 0 to 1.
function noise(x,y=0){
 const i=floor(x),j=floor(y),u=(x-i)**2*(3-2*(x-i)),v=(y-j)**2*(3-2*(y-j));
 return mix(mix(dice(i,j),dice(i+1,j),u),mix(dice(i,j+1),dice(i+1,j+1),u),v)
}
const of=(v,...a)=>typeof v==='function'?v(...a):v;
// The rough walls of a cave: w metres to either side (or w(s,side)) and h high, from `low`
// up and over in n steps, with folds and ledges `rough` deep.
const cavern=({w,h,low=-3,n=36,rough=3.4,seed=0})=>s=>Array.from({length:n+1},(_,i)=>{
 const a=PI*(1-i/n),c=cos(a),W=of(w,s,c<0?-1:1),H=of(h,s);
 const r=rough*(noise(s/17+seed,i*7/n)-.5)*2+rough*.45*(noise(s/5+9,i*19/n+seed)-.5)*2;
 return [(W+r)*c*(1+.1*sin(a)),i===0||i===n?low:max(low,low+(H-low+r)*sin(a)**.8)]
});
// A wall across the road at s, from the outline of one ring to that of another.
function wall(s,inner,outer,tint,made=surface.rock,rows=5,base,deep=2.5,d=1){
 const a=inner(s,0),b=outer(s,0),n=b.length-1,near=t=>{const x=t*(a.length-1),i=min(a.length-2,floor(x));return [mix(a[i][0],a[i+1][0],x-i),mix(a[i][1],a[i+1][1],x-i)]};
 const grid=Array.from({length:rows+1},(_,k)=>b.map((q,i)=>{const p=near(i/n),t=k/rows,o=k&&k<rows?deep*(noise(i*.9+k*7,k*1.7+s)-.3):0;return at(s+d*o,mix(p[0],q[0],t),mix(p[1],q[1],t))})),mid=V();
 for(let k=0;k<rows;k++)for(let i=0;i<n;i++){
  const [p,q,r,u]=[grid[k][i],grid[k][i+1],grid[k+1][i+1],grid[k+1][i]];
  for(const f of (i+k)&1?[[p,q,u],[q,r,u]]:[[p,q,r],[p,r,u]]){mid.copy(f[0]).add(f[1]).add(f[2]).multiplyScalar(1/3);const c=paint(mid,tint(i,k,mid),base);for(const v of f)emit(made,v,c)}
 }
}
// What fn builds, and again upside down below the height h at s: what still water mirrors.
function twice(s,h,fn){
 const y=2*at(s,0,h).y,was=new Map([...buffers].map(([m,b])=>[m,b.p.length]));fn();
 for(const [m,b] of buffers){
  const from=was.get(m)||0,to=b.p.length;
  for(let i=from;i<to;i+=3){b.p.push(b.p[i],y-b.p[i+1],b.p[i+2]);const j=i/3;for(let k=0;k<3;k++)b.c.push(b.c[i+k]);b.uv.push(b.uv[2*j],b.uv[2*j+1]);if(i%9===0)b.bulk.push(b.bulk[i/9]);if(b.half.length)b.half.push(b.half[j])}
 }
}
// A tooth of rock at s, l from height h, long metres up or (below 0) down.
function tooth(s,l,h,long,r,col,made=surface.rock,n=7,base){
 const foot=at(s,l,h),k=s*3.1+l,rows=[[0,1.15],[.22,.72],[.5,.42],[.8,.2],[1,0]].map(([t,w],j)=>Array.from({length:n+1},(_,i)=>{const a=2*PI*(i%n+.5*(j&1))/n,q=r*w*(.8+.4*dice(k+i%n,j));return V(foot.x+q*cos(a)+r*.3*t*(dice(k)-.5),foot.y+long*t,foot.z+q*sin(a))})),mid=V();
 for(let j=0;j<4;j++)for(let i=0;i<n;i++)for(const f of [[rows[j][i],rows[j][i+1],rows[j+1][i+1]],[rows[j][i],rows[j+1][i+1],rows[j+1][i]]]){mid.copy(f[0]).add(f[1]).add(f[2]).multiplyScalar(1/3);const c=paint(mid,col,base);for(const v of f)emit(made,v,c)}
}
// A round passage: the way in and out.
const passage=(wide=s=>half(s)+1.25,h=6.4,n=10,rough=.35)=>(s,k)=>Array.from({length:n+1},(_,i)=>{
 const a=PI*(1-i/n),r=rough*(dice(Math.round(s*3),i)-.5)*2;return [(of(wide,s)+r)*cos(a),i===0||i===n?-.1:max(0,(h+r)*sin(a)**.62)]
});
// The road itself: a strip of a surface with a shine along both edges.
function lane(from,to,{col=0x4a4652,edge,made=surface.asphalt,step=4,low,side=0x3a3540,wide=.4}){
 for(let s=from;s<to;s+=step){
  const e=min(to,s+step),w=half(s)+wide,v=half(e)+wide,p=at((s+e)/2,0);
  const c=typeof col==='function'?col(s):col,tone=paint(p,c,.55).clone();
  quad(made,at(s,-w),at(s,w),at(e,v),at(e,-v),tone);
  for(const d of [-1,1]){
   if(edge){const g=half(s)+.08,j=half(e)+.08;quad(lit,at(s,d*g,.02),at(s,d*(g+.14),.02),at(e,d*(j+.14),.02),at(e,d*j,.02),edge)}
   if(low!==undefined)quad(surface.rock,at(s,d*w),at(s,d*(w+.5),low),at(e,d*(v+.5),low),at(e,d*v),paint(at(s,d*w,-1),side,.35).clone())
  }
 }
}
// Crystals: sharp prisms that glow from within, most at their tips.
let gems;
const gem=()=>gems??=Object.assign(new T.ShaderMaterial({name:'gem',vertexColors:true,side:T.DoubleSide,fog:false,
 vertexShader:`varying vec3 tint,ray;varying vec2 grow;
void main(){vec4 p=modelMatrix*vec4(position,1.);tint=color;grow=uv;ray=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`#include <air>
#include <surface>
varying vec3 tint,ray;varying vec2 grow;
void main(){
 vec3 v=normalize(ray),n=flatNormal(ray),place=ray+cameraPosition;if(dot(n,v)>0.)n=-n;
 float rim=pow(1.-abs(dot(v,n)),3.);vec3 r=reflect(v,n),in_=refract(v,n,.72);vec2 spot;
 // Faults inside, seen through the face.
 float fault=surfaceAt(10,place*1.7+in_*1.9,n,spot).b,vein=surfaceAt(10,place*.6-in_*1.1,n,spot).b;
 float pulse=1.+.18*sin(airState.z*.9+grow.y*6.3),side=.55+.45*dot(n,normalize(vec3(.5,.35,.6))),glow=(.05+.85*pow(grow.x,2.4)+.5*smoothstep(1.02,1.35,fault)*(.3+grow.x))*pulse*(.45+.8*side);
 vec3 c=tint*glow+mix(tint,vec3(1.),.35)*.55*smoothstep(1.,1.5,vein)*(.2+grow.x)+tint*glowLight(ray,n)*.1;
 // The hall mirrors in the faces, with sparks where a light would stand.
 c+=(airColor(r)*.55+tint*.5)*rim;
 float star=max(dot(r,normalize(vec3(.35,.8,-.5))),0.),star2=max(dot(r,normalize(vec3(-.7,.45,.3))),0.);
 // What grows (a second number above 2) has no polish.
 c+=step(grow.y,1.5)*(vec3(.8)+tint)*(pow(star,48.)*1.6+pow(star2,70.)*1.2);
 gl_FragColor=vec4(haze(c,ray),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`}));
// One from its foot at p along `way`, as long and thick as given.
const turnTo=new T.Quaternion(),upright=V(0,1,0),frame=new T.Matrix4(),vertex=V();
function shard(p,way,long,r,col,luck=0,n=6){
 frame.compose(p,turnTo.setFromUnitVectors(upright,way.clone().normalize()),V(1,1,1));const c=new T.Color(col),m=gem();
 const ring=(y,k,j)=>vertex.set(r*k*cos(2*PI*(j+luck)/n),y,r*k*sin(2*PI*(j+luck)/n)).applyMatrix4(frame).clone();
 for(let j=0;j<n;j++){
  const h=long*(.72+.1*dice(j,luck*9)),h1=long*(.72+.1*dice((j+1)%n,luck*9)),a=ring(-.3,.82,j),b=ring(-.3,.82,j+1),d=ring(h,1,j),e=ring(h1,1,j+1),t=ring(long,.06,j);
  for(const [q,u] of [[a,0],[b,0],[e,h1/long],[a,0],[e,h1/long],[d,h/long],[d,h/long],[e,h1/long],[t,1]])emit(m,q,c,u,luck)
 }
}
// A cluster of them, leaning apart; `flip` hangs it from above or mirrors it in the water.
function cluster(s,l,y,k,size,cols,count=7,flip=1){
 const foot=at(s,l,y);
 for(let i=0;i<count;i++){
  const a=i*2.4+k,out=i?.25+.5*dice(k,i):.06,way=V(cos(a)*out,flip,sin(a)*out),long=size*(i?.35+.5*dice(k,i+9):1),r=long*(.1+.05*dice(k,i+5));
  shard(foot.clone().add(V(cos(a)*size*.16*(i&&1),0,sin(a)*size*.16*(i&&1))),way,long,r,cols[floor(dice(k,i+3)*cols.length)],dice(k,i+7))
 }
}
// Still, dark water at height y: what is mirrored in it stands upside down below, and shows
// through. An air of ripples moves over it.
const waters=new Map();
const mere=(deep,shine)=>{
 const key=deep+'-'+shine;if(!waters.has(key))waters.set(key,new T.ShaderMaterial({name:'mere',transparent:true,side:T.DoubleSide,fog:false,
  uniforms:{deep:{value:new T.Color(deep)},shine:{value:new T.Color(shine)}},
  vertexShader:`varying vec3 ray;void main(){vec4 p=modelMatrix*vec4(position,1.);ray=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`#include <air>
varying vec3 ray;uniform vec3 deep,shine;
void main(){
 vec3 p=ray+cameraPosition,v=normalize(ray);float t=airState.z,near=1./(1.+.02*length(ray));
 vec2 g=vec2(cos(p.x*.9+t*1.1)+cos(p.x*.5+p.z*1.3-t*1.4),cos(p.z*1.1-t)+cos(p.z*.6-p.x*1.4+t*1.2))*.022*near;
 vec3 n=normalize(vec3(g.x,1.,g.y));float f=.04+.96*pow(1.-abs(dot(v,n)),4.);
 vec3 c=deep+shine*(.25*f+.5*pow(max(0.,.5+.5*sin(p.x*1.7+g.y*60.)*sin(p.z*1.3+g.x*60.+t*.6)),14.)*near)+glowLight(ray,n)*.05*(deep*8.+.1);
 gl_FragColor=vec4(haze(c,ray),mix(.82,.34,f));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`}));
 return waters.get(key)
};
function flood(from,to,wide,y,m,step=16){for(let s=from;s<to;s+=step){const e=min(to,s+step),w=wide(s),v=wide(e);quad(m,at(s,-w,y),at(s,w,y),at(e,v,y),at(e,-v,y),0xffffff)}}
// A shaft of light from a to b, r wide at its foot, of air that glows.
let shafts;
const shaft=()=>shafts??=new T.ShaderMaterial({...added,name:'shaft',vertexColors:true,side:T.DoubleSide,
 vertexShader:`varying vec3 tint,ray;varying vec2 p;void main(){vec4 q=modelMatrix*vec4(position,1.);tint=color;p=uv;ray=q.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*q;}`,
 fragmentShader:`#include <air>
varying vec3 tint,ray;varying vec2 p;
void main(){
 vec3 n=normalize(cross(dFdx(ray),dFdy(ray))+vec3(0.,1e-9,0.));float soft=pow(abs(dot(n,normalize(ray))),1.6);
 float stripe=.7+.3*sin(p.y*31.+sin(airState.z*.3+p.y*9.)*1.4);
 gl_FragColor=vec4(tint*stripe,soft*(1.-p.x)*(.3+.7*p.x)*smoothstep(3.,14.,length(ray))*(1.-hazeAmount(ray)));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
function beam(a,b,r0,r1,col,power=.5,n=14){
 const c=new T.Color(col).multiplyScalar(power),m=shaft(),way=b.clone().sub(a).normalize(),x=V(1,0,0).cross(way).normalize(),y=way.clone().cross(x);
 const f=(o,r,j)=>o.clone().addScaledVector(x,r*cos(2*PI*j/n)).addScaledVector(y,r*sin(2*PI*j/n));
 for(let j=0;j<n;j++){const p=[[a,r0,j,0],[a,r0,j+1,0],[b,r1,j+1,1],[b,r1,j,1]];for(const i of [0,1,2,2,3,0]){const [o,r,q,t]=p[i];emit(m,f(o,r,q),c,t,q/n)}}
}
// The way in and out: a passage from one place to another, with a line of light along both
// edges. `dark` says how much daylight it shuts out at s.
function way(from,to,{tint=0x6a6070,glow,ring=passage(),base=.5,made,dark=()=>.6,road}={}){
 for(let s=from;s<to;s+=6){
  const e=min(to,s+6);indoor=dark((s+e)/2);
  skin(s,e,3,ring,(i,k)=>new T.Color(tint).multiplyScalar(.75+.5*dice(k+s,i+3)),made,base);lane(s,e,{edge:glow,step:3,wide:1.4,...road})
 }
 indoor=0
}
const LANEWAY=6.9;
// A cleft in the hills beside the road, and the mouth of a passage in it: `site` is the ground
// in the gap, `beside` the cliff that stands back for it, `face` the rock round the mouth.
function cleft({rock,floor,high=13,made=surface.rock,ground}){
 const rough=(s,i)=>dice(s*.37+i*17,i)-.5,tone=(s,i,cols=rock)=>new T.Color(cols[(i+(dice(s,i)<.35))%cols.length]).multiplyScalar(.9+.2*dice(s,i+20));
 // The outline of the land at s: [l, h] from the verge up.
 const line=(s,p)=>{
  const foot=s<p.door?max(12.6,p.x(s)+secrets.LANE+2):10.4,k=s<p.door?1:.35,top=high+2*rough(s,9);
  const w=ground?T.MathUtils.smoothstep(s,p.fork.from,p.door-24)*(1-T.MathUtils.smoothstep(s,p.door+10,p.fork.to)):1,out0=out(s,p.side);
  return [[9.5+out0,.2],[foot,.25],[foot+1.1*k,4+rough(s,1)],[foot+2.2*k,7.4+1.6*rough(s,2)],[foot+4*k,8.4+rough(s,3)],[foot+5*k,top-1],[foot+7*k,top],[max(37,foot+9),top+1],[max(47,foot+16),13]].map(([l,h],i)=>i>1&&i<7?[l+1.5*k*rough(s,i+4),h]:[l,h]).map(([l,h],i)=>i<1||w===1?[l,h]:[l,mix(ground(s,p.side*l),h,w)])
 };
 const land=(s,d,p,from)=>{
  const a=line(s,p),b=line(s+4>=p.door&&s<p.door?p.door-.01:s+4,p),e=s+4;
  for(let i=from;i<8;i++){const steep=abs(a[i+1][1]-a[i][1])>.7*(a[i+1][0]-a[i][0]);quad(steep?made:floor[1],at(s,d*a[i][0],a[i][1]),at(s,d*a[i+1][0],a[i+1][1]),at(e,d*b[i+1][0],b[i+1][1]),at(e,d*b[i][0],b[i][1]),tone(s,i,steep?rock:floor[0]))}
 };
 return {
  site(s,d,p){
   if(s%4)return;const e=s+4,x=p.x(s),y=p.x(e),w=secrets.LANE;
   quad(surface.asphalt,at(s,d*7,.012),at(s,d*max(7,x+w),.012),at(e,d*max(7,y+w),.012),at(e,d*7,.012),tint(s).multiplyScalar(.62));
   quad(floor[1],at(s,d*max(7,x+w),.01),at(s,d*line(s,p)[1][0],.25),at(e,d*line(min(e,p.door-.01),p)[1][0],.25),at(e,d*max(7,y+w),.01),tone(s,0,floor[0]));
   land(s,d,p,1)
  },
  beside(s,d,p){
   if(s%4)return;
   if(s<p.gap[1]||s>=p.door)return land(s,d,p,0);
   // The verge runs out in a point between the two roads.
   const e=s+4,x=p.x(s),y=p.x(e),w=secrets.LANE,o=9.5+out(s,d),f=line(s,p)[1][0],g=line(min(e,p.door-.01),p)[1][0];land(s,d,p,1);
   quad(surface.asphalt,at(s,d*(x-w),.012),at(s,d*(x+w),.012),at(e,d*(y+w),.012),at(e,d*(y-w),.012),tint(s).multiplyScalar(.62));
   quad(floor[1],at(s,d*o,.2),at(s,d*(x-w),.01),at(e,d*(y-w),.01),at(e,d*o,.2),tone(s,0,floor[0]));quad(floor[1],at(s,d*(x+w),.01),at(s,d*f,.25),at(e,d*g,.25),at(e,d*(y+w),.01),tone(s,1,floor[0]))
  },
  face(p){
   const d=p.side,s=p.door,x=p.x(s),n=12,hole=[],edge=[];
   for(let i=0;i<=n;i++){
    const a=PI*(1-i/n),c=cos(a),h=sin(a);
    hole.push([x+(LANEWAY+.1)*c,i===0||i===n?-.3:max(0,6.5*h**.62)]);
    edge.push([clamp(x+15*c*(1+.3*h),10.2,x+13.5),i===0||i===n?-.3:min(high+1,16*h**.7)])
   }
   const at2=([l,h],o=0)=>at(s+o,d*l,h);
   for(let k=0;k<3;k++)for(let i=0;i<n;i++){
    const f=(i,k)=>{const t=k/3,a=hole[i],b=edge[i],r=k?2.2*rough(i*7,k):0;return at2([mix(a[0],b[0],t),mix(a[1],b[1],t)],(k===0?0:-2.6*sin(PI*t*.8)+r))};
    const [q,r,u,v]=[f(i,k),f(i,k+1),f(i+1,k+1),f(i+1,k)];quad(made,q,r,u,u,tone(i,k));quad(made,q,u,v,v,tone(i+3,k))
   }
   // Boulders where the cliff begins and ends, and at the foot of the mouth.
   for(const [q,l,r] of [[p.fork.from-1,14.5,3.6],[p.fork.from+3,18,5],[s-2,x-LANEWAY-1.1,1.7],[s-3,x+LANEWAY+1.6,2.4],[p.fork.to-1,13,4.6],[p.fork.to+2,17,6]])shape(stone,q,d*l,r*.35,r,r*.9,r*1.1,tone(q,2),made,l,.2)
  }
 }
}
// Pictures between two outlines of as many points each, of world places.
function mend(a,b,col,made=surface.plaster,base){for(let i=0;i<a.length-1;i++)quad(made,a[i],a[i+1],b[i+1],b[i],paint(a[i].clone().lerp(b[i+1],.5),col,base).clone())}
// The wall of a tunnel of the route that stands back for a lane, and where the lane goes on
// alone. `low`, `mid` and `high` are the colours of its wall, `glow` of a band of light.
function bay({low,mid,high,roof,floor=0x5a5450,glow,made=surface.plaster,extra}){
 const edge=(s,p)=>max(7.8+out(s,p.side),p.x(s)+secrets.LANE+1.5);
 const band=(s,d,p,h0,h1,col,m=made,near=0)=>quad(m,at(s,d*(edge(s,p)-near),h0),at(s+2,d*(edge(s+2,p)-near),h0),at(s+2,d*(edge(s+2,p)-near),h1),at(s,d*(edge(s,p)-near),h1),col);
 return {
  site(s,d,p){
   const e=s+2,f=(q,h,l)=>at(q,d*l,h),t=.94+.12*dice(s);
   quad(surface.asphalt,f(s,.012,7),f(s,.012,edge(s,p)),f(e,.012,edge(e,p)),f(e,.012,7),tint(s).multiplyScalar(.8));
   band(s,d,p,-.1,1.1,new T.Color(low).multiplyScalar(t));band(s,d,p,1.1,4.6,new T.Color(mid).multiplyScalar(t));band(s,d,p,4.6,6.7,new T.Color(high).multiplyScalar(t));
   band(s,d,p,1.1,1.24,glow,lit,.05);band(s,d,p,4.55,4.65,glow,lit,.05);
   quad(made,f(s,6.6,7.4),f(s,6.6,edge(s,p)),f(e,6.6,edge(e,p)),f(e,6.6,7.4),roof);extra?.(s,d,p,edge(s,p))
  },
  // In metres of the route: the rock between the two roads.
  face(p,ring=passage()){
   const s=p.door,d=p.side,a=along(p,()=>ring(p.sill,0).map(([l,y])=>at(p.sill,l,y)));if(d<0)a.reverse();
   const l0=7.5+out(s,d),l1=edge(s-2,p)+.6,n=a.length-1,b=a.map((_,i)=>{const t=i/n*(6.7*2+l1-l0);return t<6.7?at(s,d*l0,t):t<6.7+l1-l0?at(s,d*(l0+t-6.7),6.7):at(s,d*l1,max(0,6.7*2+l1-l0-t))});
   // Closes what is open between this wall and where that of the tunnel goes on.
   quad(made,at(s,d*l0,-.1),at(s+8,d*(8+out(s+8,d)),-.1),at(s+8,d*(8+out(s+8,d)),6.7),at(s,d*l0,6.7),paint(at(s,d*l0,3),high,1));
   // The door stands askew: ground for the corner between the two floors.
   quad(surface.asphalt,at(s,d*l0,-.03),at(s,d*l1,-.03),at(s+3,d*l1,-.03),at(s+3,d*l0,-.03),tint(s).multiplyScalar(.8));
   // A point of the outline in each corner, or the sky shows there.
   for(const [t,l] of [[6.7,l0],[6.7+l1-l0,l1]])b[Math.round(t/(6.7*2+l1-l0)*n)].copy(at(s,d*l,6.7));
   b[0].copy(at(s,d*l0,-.2));b[n].copy(at(s,d*l1,-.2));mend(a,b,high,made,1);
   for(let i=0;i<n;i++)for(const [p0,p1] of [[a[i],a[i+1]]]){const c=along(p,()=>at(p.sill,0,2.4)),k=(q,g)=>q.clone().sub(c).multiplyScalar(g).add(c),o=heading(s),shift=V(-sin(o)*.12,0,cos(o)*.12);quad(lit,k(p0,1.01).add(shift),k(p1,1.01).add(shift),k(p1,1.06).add(shift),k(p0,1.06).add(shift),glow)}
  }
 }
}
// Turns what was drawn into the buffers since into meshes of g.
function bake(g){
 batchLights(g);
 for(const [m,b] of buffers){
  const o=new T.BufferGeometry();for(const [key,list,n] of [['position',b.p,3],['color',b.c,3],['uv',b.uv,2],['halfWidth',b.half,1]])if(list.length)o.setAttribute(key,new T.Float32BufferAttribute(list,n));
  if(m===pavement||m.smooth)o.computeVertexNormals();g.add(new T.Mesh(o,m))
 }
}
// A creeper, `long` metres down from height h.
const vine=(s,l,h,long,k)=>{for(let i=0;i<floor(long/.55);i++){const y=h-i*.55,r=.34-.18*i*.55/long,o=.3*sin(i*.8+k),a=dice(i,k)*6;const p=at(s+o,l+.2*cos(i+k),y),g=[0x5c8a3a,0x6f9c40,0x4a7634][floor(3*dice(i,k+1))];quad(surface.leaf,p,p.clone().add(V(r*cos(a),-.3,r*sin(a))),p.clone().add(V(0,-.72,0)),p.clone().add(V(-r*cos(a),-.3,-r*sin(a))),paint(p,g,1.1).clone())}};
// A thing that moves: drawn with a pen in a frame of its own, placed with `to(matrix)`.
function loose(make){
 const was=[group,buffers],g=new T.Group();group=g;buffers=new Map();make(azure.pen(new T.Matrix4()));bake(g);
 [group,buffers]=was;group.add(g);g.matrixAutoUpdate=false;g.to=m=>{g.matrix.copy(m);g.matrixWorldNeedsUpdate=true};return g
}
// A double-sided enamel badge. The gold rim identifies a collectable even
// when everything else in the hall is the same colour as its emblem.
function badge(p,[kind,col]){
 const dot=(x,y,w,h,c=col,a=0)=>p.put('bud',x,y,-.09,w,h,.06,c,lit,0,0,a);
 const stroke=(x,y,u,v,w=.084,c=col)=>metro.rod(p,[x,y,-.16],[u,v,-.16],w,c,lit);
 const spoke=(a,r,from=.03,w=.077)=>stroke(from*cos(a),from*sin(a),r*cos(a),r*sin(a),w);
 const circle=(r,w,c)=>{for(let i=0;i<16;i++){
  const a=i*PI/8,b=a+PI/8;stroke(r*cos(a),r*sin(a),r*cos(b),r*sin(b),w,c)
 }};
 p.put('drum',0,0,0,.81,.1,.81,0x151531,lit,0,PI/2);
 circle(.8,.075,0xffd05e);
 switch(kind){
  case 'PRISM':
   for(const d of [-1,1]){stroke(0,.59,d*.42,0);stroke(d*.42,0,0,-.59)}stroke(0,.59,0,-.59,.04);break;
  case 'CLOCK':
   circle(.55,.055,col);stroke(0,0,0,.44);stroke(0,0,.28,-.14);break;
  case 'SNOWFLAKE':
   for(let j=0;j<6;j++){const a=j*PI/3;spoke(a,.61);for(const d of [-1,1])stroke(.3*cos(a),.3*sin(a),.47*cos(a+d*.38),.47*sin(a+d*.38),.06)}break;
  case 'CAP':
   dot(0,.14,.67,.38);stroke(0,-.46,0,.06,.22);break;
  case 'SUN':
   dot(0,0,.31,.31);for(let j=0;j<10;j++)spoke(j*PI/5,.62,.4);break;
  case 'FISH':
   dot(.12,0,.5,.31);for(const d of [-1,1])stroke(-.22,0,-.53,.24*d,.13);break;
  case 'BLOSSOM':
   for(let j=0;j<5;j++){const a=j*PI*.4;dot(.33*sin(a),.33*cos(a),.18,.32,col,-a)}dot(0,0,.15,.15,0xffce61);break;
  case 'WHEEL':
   circle(.53,.1,col);for(let j=0;j<5;j++)spoke(j*PI*.4,.47);break;
  case 'STAR':
   for(let j=0;j<10;j++){const f=i=>{const a=i*PI/5,r=i%2?.25:.6;return [r*sin(a),r*cos(a)]};stroke(...f(j),...f(j+1),.09)}break;
  case 'LANTERN':
   for(const d of [-1,1]){stroke(d*.22,.42,d*.42,.12);stroke(d*.42,.12,d*.42,-.12);stroke(d*.42,-.12,d*.22,-.42);stroke(-.22,d*.42,.22,d*.42)}stroke(0,.42,0,.62);stroke(0,-.42,0,-.62);dot(0,0,.17,.24);break;
  case 'PINWHEEL':
   for(let j=0;j<4;j++){const a=j*PI/2,f=(r,t)=>[r*cos(a+t),r*sin(a+t)];stroke(0,0,...f(.62,0));stroke(...f(.62,0),...f(.44,.8));stroke(...f(.44,.8),0,0)}dot(0,0,.12,.12,0xffd05e);break;
  case 'TICKET':
   for(const d of [-1,1]){stroke(-.48,d*.32,.48,d*.32);stroke(.48*d,-.32,.48*d,.32)}
   for(let i=-1;i<=1;i++)stroke(.17,.18*i,.17,.18*i+.1,.055)
 }
}
return {badge,vine,mend,bay,bake,loose,of,cleft,LANEWAY,noise,wall,twice,tooth,light,paint,skin,cavern,passage,lane,gem,shard,cluster,mere,flood,beam,way,dice}
})();
