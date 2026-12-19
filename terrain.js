'use strict';
// The land round the route: mountains behind the ridge, hills beyond the
// woods, city ground, a mountain over each tunnel and, on the sea side, the
// sea floor with far islands. A height field in 256 m tiles of 16 m facets,
// built round the camera (all of them at load, then a few per frame). Heights
// follow the distance to the road and the district. Within 31 m of the road
// the land stays under the road's own strips, except over the tunnels, where
// it covers them (the portals hide the seam). Far tiles sink below the horizon
// (gentler than the skylines) and their haze thins with height, so the peaks stand out
// of the fog. Forests of low conifers ride on each tile as one instanced draw,
// fewer of them below HIGH. Visual only: it never touches the simulation.
const terrain=(()=>{
 const TILE=256,N=16,STEP=TILE/N,RANGE=1900,first=-45,last=centers.length-1;
 const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
 const ramp=(s,a,b,r)=>smooth(a-r,a+r,s)*(1-smooth(b-r,b+r,s));
 // Integer hash noise, so the world's rnd() sequence never moves.
 const hash=(x,z)=>{let h=Math.imul(x|0,374761393)+Math.imul(z|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296};
 function noise(x,z){
  const i=floor(x),j=floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);
  return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b)
 }
 // Ridged noise, 0..1: sharp crests, finer detail along them.
 function ridges(x,z,f=1/820){
  let sum=0,amp=1,norm=0,w=1;
  for(let o=0;o<5;o++){let n=1-abs(2*noise(x*f+o*31.7,z*f-o*17.3)-1);n*=n*w;w=clamp(n*1.7);sum+=n*amp;norm+=amp;amp*=.5;f*=2.03}
  return sum/norm
 }
 // The route runs steadily toward -z: the road distance at a given z.
 function along(z){
  if(z>=centers[first].z)return first;if(z<=centers[last].z)return last;
  let a=first,b=last;
  while(b-a>1){const m=(a+b)>>1;if(centers[m].z>z)a=m;else b=m}
  return a+(centers[a].z-z)/(centers[a].z-centers[b].z)
 }
 // Nearest road point: its distance, distance from it and side (-1 left).
 const near={s:0,d:0,side:1,z:0};
 function nearest(x,z){
  const sz=along(z),i0=Math.round(sz),c0=centers[i0],w=min(abs(x-c0.x)*1.6+6,1200),step=w>240?6:2;
  let best=Infinity,bi=i0;
  const scan=(a,b,k)=>{for(let i=max(first,a);i<=min(last,b);i+=k){const c=centers[i],e=(c.x-x)**2+(c.z-z)**2;if(e<best){best=e;bi=i}}};
  scan(Math.round(i0-w),Math.round(i0+w),step);scan(bi-step,bi+step,1);
  const c=centers[bi],a=angles[bi];
  near.s=bi;near.d=sqrt(best);near.side=(x-c.x)*cos(a)+(z-c.z)*sin(a)<0?-1:1;near.z=sz;
  return near
 }
 const woodsEnd=shortRide?1570:4250;
 // Mountains over the tunnels: extra height over the middle of each, and how
 // fast it falls toward the sea on the right (the first one is a headland).
 const hills=tunnelRanges.map(([a,b],i)=>[a,b,i?64:48,i?.45:.7]);
 // Height at x,z and how the land meets the road: 0 open, 1 under the road
 // strips, 2 over a tunnel. Triangles that mix 1 and 2 are left out.
 function ground(x,z,out){
  const {s,d,side,z:sz}=nearest(x,z),yr=mix(centers[s].y,centers[Math.round(sz)].y,smooth(40,220,d)),M=ridges(x,z);
  // The left side. The road runs along the foot of the range: rising faster
  // than the line of sight over the ridge and its trees, so the slopes show
  // above them, to snowy peaks of 500-700 m some 700 m away.
  const city=ramp(sz,cityIn,cityOut,60)+ramp(sz,finalCity,cityEnd,60),bay=shortRide?0:ramp(sz,4500,4760,60)+ramp(sz,cityEnd,snowIn,60);
  const cliff=yr+(d<43?.48*(d-8)-2.3:14.5+(d-43)*.56)+400*M*smooth(43,650,d);
  const town=yr-.5+max(0,d-260)*.5+400*M*smooth(260,900,d);
  const sea=max(-34,yr-3-(d-8)*.9)+max(0,d-240)*.42+400*M*smooth(240,900,d);
  let y=mix(mix(cliff,town,city),sea,bay);
  if(side>0){
   const woods=ramp(sz,cityOut,woodsEnd,70),lights=ramp(sz,finalCity,cityEnd,60);
   const isle=max(0,ridges(x+5e3,z,1/600)*170-96)*smooth(260,600,d);
   const sea=max(-34,yr-13-(d-12)*1.2)+isle;
   // Low hills: higher ones would hide the low sun ahead to the right.
   const slope=yr+(d<43?.137*(d-8)-2.5:2.3+(d-43)*.12)+110*M*smooth(43,600,d);
   // Toward the end of the route the right side takes the left side's land,
   // so past the end, where the sides meet, there is no seam.
   y=mix(mix(mix(sea,slope,woods),max(-34,yr-.5-max(0,d-300)*.25),lights),y,smooth(last-400,last-100,sz))
  }
  // Past the Snow Peak finish the land falls away on both sides and ahead,
  // so the summit looks out over a valley under the night sky.
  const top=shortRide?0:smooth(total-300,total+200,sz)*smooth(40,160,d);
  if(top>0)y=mix(y,max(yr-12-(d-40)*.3,8)+170*M*smooth(500,1500,d),top);
  let flag=0;
  for(const [a,b,h,fall] of hills){
   const bell=smooth(a+10,a+70,sz)*(1-smooth(b-70,b-10,sz));
   if(d<31){if(s>a+6&&s<b-6){y=max(y,yr+13+h*bell);flag=2}}
   else y+=ramp(sz,a,b,25)*max(0,yr+13+h*bell-(side>0)*(d-31)*fall-y)
  }
  if(d<31&&!flag){y=min(y,yr-3);flag=1}
  out.y=y;out.flag=flag;out.d=d;out.city=side<0?ramp(sz,cityIn,cityOut,60)+ramp(sz,finalCity,cityEnd,60):ramp(sz,finalCity,cityEnd,60);
  return out
 }

 // Colours are written as sRGB and used as linear light, like the rest of the scene.
 const lin=h=>{const c=new T.Color(h);return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`};
 const uniforms={grade,dusk:night,
  sunColor:{value:sun.color},sunPower:{get value(){return sun.intensity}},skyColor:{value:ambient.color},groundColor:{value:ambient.groundColor},skyPower:{get value(){return ambient.intensity}}};
 // Shared GLSL: sink beyond 1 km, flat facet normals and the scene's two
 // lights, plus a warm glow on faces turned to the low sun. Distance fades the
 // land toward the sky at the horizon (the sky shader's own gradient, sun glow
 // and the mist at the foot of its ranges), less so higher up, and fully
 // before the tiles end; it is mixed after the tone mapping, like the sky.
 const sink=`p.y-=pow(max(0.,distance(p.xz,cameraPosition.xz)-1e3),2.)*4e-4;`;
 // Past the foot of Snow Peak (the route runs toward -z) snow lies down to the shore.
 const snowZ=shortRide?null:centers[snowIn].z,snowFrom=w=>snowZ===null?'0.':`1.-smoothstep(${(snowZ-250).toFixed(1)},${(snowZ+150).toFixed(1)},${w}.z)`;
 const common=`uniform vec3 sunColor,skyColor,groundColor;uniform float dusk,sunPower,skyPower;
varying vec3 world,ray;varying float depth;${graded}
vec3 facet(){vec3 n=normalize(cross(dFdx(world),dFdy(world)));return n.y<0.?-n:n;}
vec3 shade(vec3 albedo,vec3 n){
 vec3 hemi=mix(groundColor,skyColor,.5+.5*n.y)*skyPower;
 vec3 c=albedo*(hemi+sunColor*sunPower*max(dot(n,vec3(.597,.717,-.358)),0.))*.3183;
 c+=albedo*vec3(1.,.42,.24)*pow(max(dot(n,vec3(.355,.2,-.913)),0.),2.)*(1.-.8*dusk)*.9;
 return mix(c,c*vec3(.5,.56,1.),.6*dusk);
}
vec3 horizon(){
 vec3 d=normalize(ray);float h=max(d.y,0.);
 vec3 col=mix(vec3(1.,.51,.48),vec3(.69,.2,.44),smoothstep(.01,.21,h));
 col=mix(col,vec3(.13,.055,.265),smoothstep(.14,.49,h));
 col+=vec3(.32,.33,.13)*exp(-4.*distance(d,normalize(vec3(.39,.119-dusk*.088,-1.))));
 col=mix(col,vec3(1.,.55,.52),.3);
 return mix(col,col*vec3(.41,.44,.74),dusk);
}
void haze(){
 float d=.0011*depth,f=1.-exp(-d*d*exp(-max(world.y-12.,0.)/160.));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,finish(horizon()).rgb,max(f,smoothstep(${RANGE-480}.,${RANGE-60}.,depth)));
}`;
 const landMat=new T.ShaderMaterial({uniforms,extensions:{derivatives:true},
  vertexShader:`varying vec3 world,ray;varying float depth;
void main(){vec3 p=position;world=p;${sink}ray=p-cameraPosition;vec4 v=viewMatrix*vec4(p,1.);depth=-v.z;gl_Position=projectionMatrix*v;}`,
  fragmentShader:`${common}
void main(){
 // r varies from facet to facet but is smooth in the normal, so it stays steady across one.
 vec3 n=facet();float r=.5+.5*sin(n.x*29.+n.z*23.),steep=1.-n.y,h=world.y+50.*(r-.5),snowy=${snowFrom('world')};
 // Meadow and forest floor, rock on steep faces, pale rock up high, snow
 // on the tops where it can lie, wet sand along the water.
 vec3 c=mix(${lin(0x3a1f3c)},${lin(0x502a4a)},r);
 c=mix(c,mix(${lin(0x5c3652)},${lin(0x744a66)},r),smoothstep(.3,.5,steep));
 c=mix(c,mix(${lin(0x6e5476)},${lin(0x82688a)},r),smoothstep(150.,230.,h)*(1.-smoothstep(.55,.75,steep)));
 c=mix(c,mix(${lin(0xf0d8dc)},${lin(0xfff0ea)},r),smoothstep(mix(265.,-6.,snowy),mix(300.,8.,snowy),h)*(1.-smoothstep(.45,.62,steep)));
 c=mix(${lin(0x8a5260)},c,smoothstep(-7.5,-5.,world.y));
 gl_FragColor=vec4(shade(c,n),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 haze();
}`});
 // A conifer: two open six-sided cones, 1 m tall, on its own instanced
 // attributes (place and height, colour), so the world's InstancedMesh detail
 // stays as it is.
 const cone=(r,h,y)=>[...new T.ConeGeometry(r,h,6,1,true).translate(0,y,0).toNonIndexed().attributes.position.array];
 const conifer=[...cone(.36,.62,.36),...cone(.27,.5,.68)];
 const treeMat=new T.ShaderMaterial({uniforms,extensions:{derivatives:true},
  vertexShader:`attribute vec4 spot;attribute vec3 tint;varying vec3 world,ray,paint;varying float depth;
void main(){float a=fract(spot.x*.137+spot.z*.71)*6.283;vec3 p=position*spot.w;p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
p+=spot.xyz;world=p;paint=mix(tint,vec3(.78,.74,.9),smoothstep(.55,.8,position.y)*(${snowFrom('spot')}))*(.75+.5*position.y);${sink}ray=p-cameraPosition;vec4 v=viewMatrix*vec4(p,1.);depth=-v.z;gl_Position=projectionMatrix*v;}`,
  fragmentShader:`${common}varying vec3 paint;
void main(){gl_FragColor=vec4(shade(paint,facet()),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 haze();
}`});
 const treeTints=[0x2c1838,0x3a1d44,0x24203f,0x4a2450,0x1e2636].map(h=>new T.Color(h));
 // Share of the forest drawn per graphics level (LOW, MEDIUM, HIGH).
 const share=[.3,.6,1];
 let level=typeof graphics==='object'?graphics.level:graphicsLevel;

 const tiles=new Map(),root=new T.Group();scene.add(root);
 const probe={y:0,flag:0,d:0,city:0};
 function build(i,j){
  const n=N+1,pos=new Float32Array(n*n*3),flags=new Uint8Array(n*n),open=new Float32Array(n*n);let wet=false;
  for(let b=0;b<n;b++)for(let a=0;a<n;a++){
   const gx=i*N+a,gz=j*N+b,k=b*n+a;
   const x=gx*STEP+(hash(gx,gz*7+3)-.5)*STEP*.55,z=gz*STEP+(hash(gx*5+1,gz)-.5)*STEP*.55;
   ground(x,z,probe);pos[k*3]=x;pos[k*3+1]=probe.y;pos[k*3+2]=z;flags[k]=probe.flag;wet||=probe.y<water.position.y;
   // Where trees may grow: clear of the road, above the shore, below the
   // tree line and outside the cities.
   open[k]=probe.d>52&&!probe.flag&&probe.y>-4&&probe.y<200&&probe.city<.3?1:0
  }
  const index=[],trees=[],y=k=>pos[k*3+1];
  for(let b=0;b<N;b++)for(let a=0;a<N;a++){
   const k=b*n+a,q=[k,k+1,k+n+1,k+n],flip=hash(i*N+a+999,j*N+b)>.5;
   for(const t of flip?[[0,3,1],[1,3,2]]:[[0,3,2],[0,2,1]]){
    const v=t.map(m=>q[m]),f=v.map(m=>flags[m]);
    if(f.includes(1)&&f.includes(2))continue;
    if(v.every(m=>y(m)<-9.5))continue;
    index.push(...v)
   }
   // Up to three trees a cell in the forest patches, on gentle slopes only.
   const patch=noise((i*N+a)/9,(j*N+b)/9),hs=q.map(y),rise=Math.max(...hs)-Math.min(...hs);
   if(rise>STEP*.85||!q.every(m=>open[m]))continue;
   for(let t=0;t<3;t++){
    if(hash(i*N+a+t*7919,j*N+b-t*104729)>smooth(.42,.72,patch)*.9)continue;
    const u=hash(i*N+a+t*31,j*N+b+57),w=hash(i*N+a-t*13,j*N+b+91);
    // Use the rendered triangle for all three coordinates. Bilinear
    // interpolation can leave a root suspended over a concave facet.
    const t2=flip?max(0,u+w-1):min(u,w),t0=1-u-w+t2,t1=u-t2,t3=w-t2;
    const px=pos[3*k]*t0+pos[3*q[1]]*t1+pos[3*q[2]]*t2+pos[3*q[3]]*t3;
    const pz=pos[3*k+2]*t0+pos[3*q[1]+2]*t1+pos[3*q[2]+2]*t2+pos[3*q[3]+2]*t3;
    const py=hs[0]*t0+hs[1]*t1+hs[2]*t2+hs[3]*t3-.6;
    // Random order, so a lower level draws an even share of the trees.
    trees.push([hash(i*N+a+t,j*N+b+t*3),px,py,pz,(9+9*hash(i*N+a*3+t,j*N+b*5))*(1-.4*smooth(120,200,py)),treeTints[floor(hash(i*N+a+t*5,j*N+b*3)*5)]])
   }
  }
  const tile=new T.Group();
  tile.userData.x=(i+.5)*TILE;tile.userData.z=(j+.5)*TILE;
  // Where the sea shows: graphics.js mirrors it only while such a tile is in view.
  tile.userData.wet=wet&&new T.Sphere(V(i*TILE+TILE/2,water.position.y,j*TILE+TILE/2),TILE*.72);
  if(index.length){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(index);g.computeBoundingSphere();
   g.boundingSphere.radius*=1.2;tile.add(new T.Mesh(g,landMat))
  }
  if(trees.length){
   trees.sort((m,o)=>m[0]-o[0]);
   const g=new T.InstancedBufferGeometry(),spot=new Float32Array(trees.length*4),tint=new Float32Array(trees.length*3);
   trees.forEach(([,x,y,z,h,c],o)=>{spot.set([x,y,z,h],o*4);c.toArray(tint,o*3)});
   // Its own copy of the cone: disposing a tile must not free a shared buffer.
   g.setAttribute('position',new T.Float32BufferAttribute(conifer,3));
   g.setAttribute('spot',new T.InstancedBufferAttribute(spot,4));g.setAttribute('tint',new T.InstancedBufferAttribute(tint,3));
   g.userData.trees=trees.length;g.instanceCount=Math.round(trees.length*share[level]);
   // Include the full canopy and the maximum horizon sink for visible trees.
   const bounds=new T.Box3(),point=V();
   for(const [,x,y,z,h] of trees){
    bounds.expandByPoint(point.set(x-h*.37,y,z-h*.37));
    bounds.expandByPoint(point.set(x+h*.37,y+h,z+h*.37))
   }
   g.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
   tile.userData.forest=g;
   const box=bounds.getSize(point);
   g.userData.halfHeight=box.y*.5;
   g.userData.mid=g.boundingSphere.center.y;
   g.userData.reach=Math.hypot(box.x,box.z)*.5;
   tile.add(new T.Mesh(g,treeMat))
  }
  root.add(tile);tiles.set(i+','+j,tile)
 }
 function drop(key,tile){
  root.remove(tile);tile.traverse(o=>{if(o.isMesh)o.geometry.dispose()});tiles.delete(key)
 }
 // Builds the missing tiles round p, nearest first: all of them with `all`
 // or after a jump (a restart), else at most `budget` this frame. Far tiles
 // are released.
 const seen=V(1e9,0,0);
 function frame(p,all=false,budget=2){
  if(seen.distanceTo(p)>150)all=true;seen.copy(p);
  const ci=floor(p.x/TILE),cj=floor(p.z/TILE),reach=Math.ceil(RANGE/TILE)+1,want=[];
  for(const [key,tile] of tiles){
   const {x,z}=tile.userData;
   if(Math.hypot(x-p.x,z-p.z)>RANGE+TILE*1.2)drop(key,tile)
  }
  for(let j=cj-reach;j<=cj+reach;j++)for(let i=ci-reach;i<=ci+reach;i++){
   const r=max(0,abs((i+.5)*TILE-p.x)-TILE/2)**2+max(0,abs((j+.5)*TILE-p.z)-TILE/2)**2;
   if(r<RANGE*RANGE&&!tiles.has(i+','+j))want.push([r,i,j])
  }
  want.sort((a,b)=>a[0]-b[0]);
  for(const [,i,j] of all?want:want.slice(0,budget))build(i,j)
  // Keep the entire forest at the original density. A tight conservative
  // sphere lets Three skip only off-screen trees. Account for the shader's
  // horizon dip at both distance extremes, also for the sea mirror (same xz).
  for(const {userData:{forest:g}} of tiles.values())if(g){
   const sphere=g.boundingSphere,{reach,mid,halfHeight}=g.userData;
   const d=Math.hypot(p.x-sphere.center.x,p.z-sphere.center.z);
   const near=.0004*max(0,d-reach-1000)**2,far=.0004*max(0,d+reach-1000)**2;
   sphere.center.y=mid-(near+far)*.5;
   sphere.radius=Math.hypot(reach,halfHeight+(far-near)*.5)+.1
  }
 }
 function setLevel(lv){
  level=lv;
  for(const {userData:{forest:g}} of tiles.values())if(g)g.instanceCount=Math.round(g.userData.trees*share[lv])
 }
 // Whether the camera sees sea close by: a tile with sea in view that comes
 // within 50 m. Far sea alone hides behind the hills and towers.
 const view=new T.Frustum(),viewMatrix=new T.Matrix4();
 function seesWater(cam){
  view.setFromProjectionMatrix(viewMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  for(const {userData:{wet}} of tiles.values())if(wet&&wet.distanceToPoint(cam.position)<50&&view.intersectsSphere(wet))return true;
  return false
 }
 return {frame,level:setLevel,ground,nearest,seesWater,tiles,root,landMat,treeMat}
})();
