'use strict';
// The land round the route: mountains behind the ridge, hills beyond the
// woods, city ground, a mountain over each tunnel and, on the sea side, the
// sea floor with far islands. A height field in 256 m tiles of 16 m facets,
// built round the camera (all of them at load, then a few per frame). Heights
// follow the distance to the road and the world's own land(). Within 31 m of the road
// the land stays under the road's own strips, except over the tunnels, where
// it covers them (the portals hide the seam). Far tiles sink below the horizon
// and their haze thins with height, so the peaks stand out
// of the fog. Forests ride on each tile as one instanced draw (forest.js), fewer
// trees of them below HIGH. Visual only: it never touches the simulation.
const terrain=(()=>{
 const TILE=384,N=24,STEP=TILE/N,RANGE=1900,first=-45,last=centers.length-1;
 const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
 const ramp=(s,a,b,r)=>smooth(a-r,a+r,s)*(1-smooth(b-r,b+r,s));
 // Integer hash noise, so the world's rnd() sequence never moves.
 const hash=(x,z)=>{let h=Math.imul(x|0,374761393)+Math.imul(z|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296};
 function noise(x,z){
  const i=floor(x),j=floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);
  return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b)
 }
 // A piece of mountainside worn down by water (tools/backdrop.py) that repeats every CRAG
 // metres: here its height round the mean, and in the shader below its slopes and gullies.
 const CRAG=1600,worn=Uint8Array.from(atob(backdrop.heights),c=>c.charCodeAt(0));
 const crag=(x,z)=>{
  const u=x/CRAG*256,v=z/CRAG*256,i=floor(u),j=floor(v),h=(a,b)=>worn[(j+b&255)*256+(i+a&255)]-128;
  return mix(mix(h(0,0),h(1,0),u-i),mix(h(0,1),h(1,1),u-i),v-j)
 };
 // Ridged noise, 0..1: sharp crests, finer detail along them, and above `foot` spurs and gullies.
 function ridges(x,z,f=1/820,foot=.3){
  let sum=0,amp=1,norm=0,w=1,g=f;
  for(let o=0;o<5;o++){let n=1-abs(2*noise(x*g+o*31.7,z*g-o*17.3)-1);n*=n*w;w=clamp(n*1.7);sum+=n*amp;norm+=amp;amp*=.5;g*=2.03}
  sum/=norm;
  return sum+.0015*crag(x,z)*smooth(foot,foot+.25,sum)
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
 // How far the mountain over a tunnel rises at s above its 13 m at the mouths. Over
 // an open one it climbs from the lintel, l metres toward the view, to the other
 // side.
 const bulk=([a,b,h=48],s)=>h*smooth(a+10,a+70,s)*(1-smooth(b-70,b-10,s));
 const brow=(t,s,l)=>8.6+4.4*clamp((9-l)/9)+bulk(t,s)*sqrt(clamp((9-l)/40));
 // Height at x,z and how the land meets the road: 0 open, 1 under the road
 // strips, 2 over a tunnel. Triangles that mix 1 and 2 are left out.
 function ground(x,z,out){
  const p=nearest(x,z),{s,d,side,z:sz}=p,yr=mix(centers[s].y,centers[Math.round(sz)].y,smooth(40,220,d));
  let y=world.land(p,yr,ridges(x,z),x,z),flag=0,inside=false;
  // Mountains over the tunnels: extra height over the middle of each, and how
  // fast it falls to the right, or to the left when negative. Over an open one
  // the land keeps to the side without the view, and near the road it follows the
  // road below the crag.
  for(const t of tunnelRanges){
   const [a,b,,fall=.5,open]=t,q=world.flanks?mix(s,sz,smooth(40,220,d)):sz,rise=bulk(t,q);
   if(side===open)continue;
   inside||=s>a+6&&s<b-6;
   if(d<31){if(s>a+6&&s<b-6){y=open?yr+brow(t,q,-d)-6*(1-smooth(16,31,d)):max(y,yr+13+rise);flag=2}}
   else y+=ramp(q,a,b,25)*max(0,yr+13+rise-max(0,side*fall)*(d-31)-y)
  }
  // Under the road, and as much lower where a banked one falls away.
  // The way into a secret place needs as much room, but under a mountain.
  if((d<31||d<46&&!inside&&forks.some(f=>f.side===side&&s>f.from+30&&s<f.leave+140))&&!flag){y=min(y,yr-3-max(0,side*tilts[s]*9.5));flag=1}
  out.y=y;out.flag=flag;out.d=d;out.forest=world.forest(sz,side,d);
  return out
 }

 // Colours are written as sRGB and used as linear light, like the rest of the scene.
 const lin=h=>{const c=new T.Color(h);return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`};
 // What pick(colours) gives, as GLSL that passes from one area's to the next's; the
 // shares come from areasAt, by the z of the place w.
 const areas=world.areas,paints=[world.colors,...areas.map(a=>a[2])];
 const ofArea=pick=>paints.map(pick).reduce((code,own,i,all)=>own===all[i-1]?code:`mix(${code},${own},area${i})`);
 const either=k=>ofArea(({land:{[k]:[a,b]}})=>`mix(${lin(a)},${lin(b)},r)`);
 const areasAt=w=>areas.map(([from,over],i)=>`float area${i+1}=smoothstep(${(-centers[from].z).toFixed(1)},${(1-centers[from+over].z).toFixed(1)},-${w}.z);`).join('');
 // Shared GLSL: sink beyond 1.5 km, flat facet normals and the haze of the sky,
 // fully closed before the tiles end.
 const sink=`p.y-=pow(max(0.,distance(p.xz,cameraPosition.xz)-1.5e3),2.)*2e-3;`;
 // Along the world's snow (the route runs toward -z) it lies down to the shore,
 // past the finish too when it lasts until there, and behind the start when it begins there.
 const before=(s,w)=>`smoothstep(${(centers[s].z-250).toFixed(1)},${(centers[s].z+150).toFixed(1)},${w}.z)`;
 const snowOn=w=>{
  const parts=world.snow.map(([a,b])=>(a>first?`(1.-${before(a,w)})`:'1.')+(b<total?'*'+before(b,w):''));
  return parts.length>1?`min(1.,${parts.join('+')})`:parts[0]||'0.'
 };
 const common=`#include <air>
#include <surface>
varying vec3 world,ray;
vec3 facet(){vec3 n=flatNormal(world);return n.y<0.?-n:n;}
void finish(vec3 c){
 float far=length(ray);
 // Tops stand out of the haze, and land beyond the last tile is all sky.
 ${world.clouds?'c=clouded(c,ray);':''}c=mix(c,airColor(normalize(vec3(ray.x,max(ray.y,.012*far),ray.z))),max(hazeAmount(ray*.75),smoothstep(${RANGE-480}.,${RANGE-60}.,far)));
 gl_FragColor=vec4(c,1.);
}`;
 const landMat=new T.ShaderMaterial({fog:false,uniforms:{crags:horizon.pictures.crags},
  vertexShader:`varying vec3 world,ray,lean;
void main(){vec3 p=position;world=p;lean=normal;${sink}ray=p-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`${common}
varying vec3 lean;uniform sampler2D crags;
${surfCode}
void main(){
 ${areasAt('world')}
 // Drawn land has flat facets, meadows and beds of stone; the rest is as rugged as a photograph.
 float drawn=${ofArea(({land})=>(land.drawn||0).toFixed(1))};
 vec3 n=normalize(mix(normalize(lean),facet(),drawn)),own=n;vec2 spot;float far=length(ray),near=1./(1.+.004*far);
 // The spurs and gullies of the land, finer than its points, and smaller ones down to a metre.
 // spur: 1 on a crest, 0 in a hollow. brook: where water runs down.
 vec4 wide=texture2D(crags,world.xz/${CRAG}.),fine=texture2D(crags,world.zx/389.+.31);
 float rugged=smoothstep(.03,.22,1.-n.y)*(1.-drawn),spur=mix(.5,wide.b*.55+fine.b*.45,rugged),brook=max(wide.a,fine.a*.85);
 n=normalize(n+vec3(wide.r-.5+.8*(fine.g-.5),0.,wide.g-.5+.8*(fine.r-.5))*mix(.15,1.7,rugged)*(1.-drawn));
 // r varies from facet to facet but is smooth in the normal, so it stays steady across one.
 float r=mix(clamp(fine.b*.7+wide.b*.3,0.,1.),.5+.5*sin(n.x*29.+n.z*23.),drawn),steep=1.-n.y;
 // Rock breaks through where it is steep, along its own bumps. Where drawn land is steeper still
 // hardly any grass is left between them, or it lies on a wall like a check.
 vec4 stone=surfaceAt(drawn>.5?26:1,world*.55,own,spot),turf=surfaceAt(2,world,vec3(0.,1.,0.),spot);
 // Layers follow the hillside across facet edges. Let snow settle in
 // gullies, leaving the steep ledges exposed.
 float fold=texture2D(cloudField,world.xz/460.).r-.5;
 float bed=(world.y+.16*(1.-drawn)*world.x)*.31+fold*6.+1.4*(stone.b-1.);
 float strata=(.08*sin(bed)+.05*sin(bed*2.7))*(1.+.7*drawn)*(1.-smoothstep(.55,2.,fwidth(bed)));
 float h=world.y+22.*(r-.5)*drawn+68.*fold+14.*(stone.b-1.)-46.*(spur-.5)*rugged,snowy=${snowOn('world')};
 vec3 bent=n,wild=mix(1.,turf.b,1./(1.+.01*far))*heath(world.xz,bent),c=${either('soil')}*mix(wild,turf.b*meadow(world.xz),drawn);vec4 skin=turf;n=normalize(mix(bent,n,drawn));
 float bare=smoothstep(.2+.06*drawn,.4+.04*drawn,steep+mix(.16,.22-.2*smoothstep(.28,.4,steep),drawn)*(stone.b-1.)+(.3*(spur-.5)-.12*(brook-.45))*rugged),pale=smoothstep(150.,230.,h)*(1.-smoothstep(.55,.75,steep)),
  white=smoothstep(mix(265.,-6.,snowy),mix(300.,8.,snowy),h)*(1.-smoothstep(.45,.62,steep+.25*(1.-stone.b)));
 vec3 cliff=mix(${either('rock')},${either('peak')},pale)*stone.b*(1.+strata+.46*fold)*mix(1.,mix(.6,1.25,spur)*(1.+.25*smoothstep(.5,.8,brook)),rugged);
 c=mix(c,cliff,mix(bare,1.,pale));
 c=mix(c,${either('snow')},white);
 // Wet sand along the water, foam where the waves reach.
 float beach=1.-smoothstep(-7.4,-5.2,world.y+.5*(turf.b-1.));
 float wash=world.y+7.78-.18*sin(surfPhase(world.xz))+.12*(turf.b-1.);
 c=mix(c,${ofArea(c=>lin(c.land.shore))}*(.85+.15*turf.b)*mix(.48,1.,smoothstep(.02,.85,wash)),beach);
 c=mix(c,vec3(.85),beach*(1.-smoothstep(.04,.23,abs(wash)))*.8);
 n=normalize(n+vec3(0.,.45*(1.-max(bare,pale)),0.));
 n=bumped(n,bare+pale>.5?stone:skin,(1.-white)*(1.-beach)*near*1.2);
 if(white>.01){vec3 blown=n;c*=mix(vec3(1.),drifts(world.xz,length(ray),blown),white);n=normalize(mix(n,blown,white));}
 finish(c*lightOn(ray,n));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
 // What grows on the land, as pictures of whole trees (forest.js): spruces, white ones in the
 // snow, and broad trees where a colour of the world is a leaf's rather than a needle's.
 const growth={green:[1,2].map(k=>forest.kind(wild.spruce,k)),white:[forest.kind(wild.white,1)],broad:[1,2].map(k=>forest.kind(wild.crown,k)),drawn:[1,2].map(k=>forest.kind(wild.fir,k))};
 // Share of the forest drawn per graphics level (LOW, MEDIUM, HIGH).
 const share=[.35,.7,1];
 let level=typeof graphics==='object'?graphics.level:graphicsLevel;

 const tiles=new Map(),root=new T.Group();scene.add(root);
 // The crag over an open tunnel, too steep for the height field: from the lintel up
 // and over the top, down to under the land on the other side, and a wall behind
 // the road. One mesh from end to end, so it stands there from afar as well.
 const crags=[];
 for(const t of tunnelRanges)if(t[4]){
  const [a,b,,fall=.5,d]=t,pos=[],index=[],n=9;
  for(let s=a,k=0;k<=Math.ceil((b-a)/8);s=min(s+8,b),k++){
   const rough=(i,j)=>s>a&&s<b&&i>2&&i<7?hash(s,i*31+j)-.5:0;
   [[-8.6,-30],[-9.4,7],[8.42,5.2],[8.2,8.4],[3.2],[-7.8],[-18.8],[-31],[-38]].forEach(([l,y],i)=>{
    l+=(i<4?.4:2.4)*rough(i,0);
    y??=brow(t,s,l)-(i<7?0:i<8?.5:10+max(0,-d*fall)*7);
    pos.push(...at(s,d*(i<2?l-out(s,-d):i<4?l+out(s,d):l),y+1.5*rough(i,7)).toArray())
   });
   for(let i=0;k&&i<n-1;i++)if(i!==1){
    const q=[k*n-n+i,k*n-n+i+1,k*n+i+1,k*n+i],order=hash(s,i)>.5?[0,1,2,0,2,3]:[0,1,3,1,2,3];
    index.push(...(d<0?order:order.reverse()).map(m=>q[m]))
   }
  }
  // Both ends closed, just inside the portals and leaning back, but for the road.
  for(const [s,to] of [[a,1],[b,-1]]){
   const k=pos.length/3;
   [[-8.6,-30,-3],[-9.4,7,1],[8.2,6.7],[3.2],[-7.8],[-18.8],[-31],[-38,3]].forEach(([l,y,n=3],i)=>
    pos.push(...at(s+n*to,d*(i<2?l-out(s,-d):i<3?l+out(s,d):l),y??brow(t,s,l)-.3).toArray()));
   for(const [p,q] of [[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]])index.push(...(d*to<0?[k+1,k+q,k+p]:[k+1,k+p,k+q]))
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals();
  g.computeBoundingSphere();g.boundingSphere.radius*=1.2;
  const crag=new T.Mesh(g,landMat);crag.castShadow=true;crag.userData={from:a,to:b,row:n};crags.push(crag);root.add(crag)
 }
 const probe={y:0,flag:0,d:0,forest:true};
 function build(i,j){
  const n=N+1,pos=new Float32Array(n*n*3),lean=new Float32Array(n*n*3),flags=new Uint8Array(n*n),open=new Float32Array(n*n);let wet=false;
  for(let b=0;b<n;b++)for(let a=0;a<n;a++){
   const gx=i*N+a,gz=j*N+b,k=b*n+a;
   const x=gx*STEP+(hash(gx,gz*7+3)-.5)*STEP*.55,z=gz*STEP+(hash(gx*5+1,gz)-.5)*STEP*.55;
   ground(x,z,probe);pos[k*3]=x;pos[k*3+1]=probe.y;pos[k*3+2]=z;flags[k]=probe.flag;wet||=probe.y<water.position.y;
   // Where trees may grow: clear of the road, above the shore, below the
   // tree line and where the world has them.
   open[k]=probe.d>52&&!probe.flag&&probe.y>-4&&probe.y<200&&probe.forest?1:0
  }
  // Round slopes: the normal at every point, from the land on both sides of it, also
  // where that belongs to the next tile.
  const high=(a,b)=>{if(a>=0&&b>=0&&a<n&&b<n)return pos[(b*n+a)*3+1];const gx=i*N+a,gz=j*N+b;return ground(gx*STEP+(hash(gx,gz*7+3)-.5)*STEP*.55,gz*STEP+(hash(gx*5+1,gz)-.5)*STEP*.55,probe).y};
  for(let b=0;b<n;b++)for(let a=0;a<n;a++){
   const x=high(a-1,b)-high(a+1,b),z=high(a,b-1)-high(a,b+1),l=Math.hypot(x,2*STEP,z);lean.set([x/l,2*STEP/l,z/l],(b*n+a)*3)
  }
  // The sea reads its depth from a map that wraps round the world: 1 at the
  // surface and above, 0 at 24 m deep.
  for(let b=0;b<N;b++)for(let a=0;a<N;a++){
   const u=(i*N+a)&255,v=(j*N+b)&255;seaFloor.image.data[v*256+u]=255*clamp(1+(pos[(b*n+a)*3+1]-water.position.y)/24)
  }
  seaFloor.needsUpdate=true;
  const index=[],trees=[],y=k=>pos[k*3+1];
  for(let b=0;b<N;b++)for(let a=0,s=along(pos[3*b*n+2]),white=snowy(floor(s)),{land:{drawn},trees:hues}=colorsAt(s),tints=hues.map(c=>new T.Color(c));a<N;a++){
   const k=b*n+a,q=[k,k+1,k+n+1,k+n],flip=hash(i*N+a+999,j*N+b)>.5;
   for(const t of flip?[[0,3,1],[1,3,2]]:[[0,3,2],[0,2,1]]){
    const v=t.map(m=>q[m]),f=v.map(m=>flags[m]);
    if(f.includes(1)&&f.includes(2))continue;
    if(v.every(m=>y(m)<-9.5))continue;
    index.push(...v)
   }
   // Up to six trees a cell in the forest patches, three on drawn land, on gentle slopes only.
   const patch=noise((i*N+a)/9,(j*N+b)/9),hs=q.map(y),rise=Math.max(...hs)-Math.min(...hs);
   if(rise>STEP*.85||!q.every(m=>open[m]))continue;
   for(let t=0;t<(drawn?3:6);t++){
    if(hash(i*N+a+t*7919,j*N+b-t*104729)>(drawn?smooth(.42,.72,patch)*.9:smooth(.3,.5,patch)*(t<3?.9:.75)))continue;
    const u=hash(i*N+a+t*31,j*N+b+57),w=hash(i*N+a-t*13,j*N+b+91);
    // Use the rendered triangle for all three coordinates. Bilinear
    // interpolation can leave a root suspended over a concave facet.
    const t2=flip?max(0,u+w-1):min(u,w),t0=1-u-w+t2,t1=u-t2,t3=w-t2;
    const px=pos[3*k]*t0+pos[3*q[1]]*t1+pos[3*q[2]]*t2+pos[3*q[3]]*t3;
    const pz=pos[3*k+2]*t0+pos[3*q[1]+2]*t1+pos[3*q[2]+2]*t2+pos[3*q[3]+2]*t3;
    const py=hs[0]*t0+hs[1]*t1+hs[2]*t2+hs[3]*t3-.6;
    // Random order, so a lower level draws an even share of the trees.
    const tint=tints[floor(hash(i*N+a+t*5,j*N+b*3)*tints.length)],luck=hash(i*N+a+t*11,j*N+b*7),all=growth[white?'white':drawn?'drawn':tint.r>tint.g*.95?'broad':'green'],{row,high,mean}=all[floor(luck*all.length)];
    trees.push([hash(i*N+a+t,j*N+b+t*3),[px,py,pz,(9+9*hash(i*N+a*3+t,j*N+b*5))*(1-.4*smooth(120,200,py))/high,row,luck*40,white?tint.clone().setScalar(1):new T.Color(tint.r/mean.r,tint.g/mean.g,tint.b/mean.b)]])
   }
  }
  const tile=new T.Group();
  tile.userData.x=(i+.5)*TILE;tile.userData.z=(j+.5)*TILE;
  // Where the sea shows: graphics.js mirrors it only while such a tile is in view.
  tile.userData.wet=wet&&!world.clouds&&new T.Sphere(V(i*TILE+TILE/2,water.position.y,j*TILE+TILE/2),TILE*.72);
  if(index.length){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(lean,3));g.setIndex(index);g.computeBoundingSphere();
   g.boundingSphere.radius*=1.2;
   const land=new T.Mesh(g,landMat);land.castShadow=true;tile.add(land)
  }
  if(trees.length){
   trees.sort((m,o)=>m[0]-o[0]);
   const wood=forest.far(trees.map(t=>t[1])),g=wood.geometry;
   g.userData.trees=trees.length;g.instanceCount=Math.round(trees.length*share[level]);
   // Include the full canopy and the maximum horizon sink for visible trees.
   const bounds=new T.Box3(),point=V();
   for(const [,[x,y,z,k]] of trees){
    bounds.expandByPoint(point.set(x-k*4,y,z-k*4));
    bounds.expandByPoint(point.set(x+k*4,y+k*12,z+k*4))
   }
   g.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
   tile.userData.forest=g;
   const box=bounds.getSize(point);
   g.userData.halfHeight=box.y*.5;
   g.userData.mid=g.boundingSphere.center.y;
   g.userData.reach=Math.hypot(box.x,box.z)*.5;
   tile.add(wood)
  }
  root.add(tile);tiles.set(i+','+j,tile)
 }
 // The height of the land as it is drawn at x, z: on its facets, where the relief is smooth.
 const corners=new Map();
 function facet(x,z){
  const corner=(a,b)=>{const key=a+','+b;let c=corners.get(key);if(!c){const u=a*STEP+(hash(a,b*7+3)-.5)*STEP*.55,w=b*STEP+(hash(a*5+1,b)-.5)*STEP*.55;corners.set(key,c=[u,ground(u,w,probe).y,w])}return c},i=floor(x/STEP),j=floor(z/STEP);
  for(let b=j-1;b<=j+1;b++)for(let a=i-1;a<=i+1;a++){
   const q=[corner(a,b),corner(a+1,b),corner(a+1,b+1),corner(a,b+1)];
   for(const t of hash(a+999,b)>.5?[[0,3,1],[1,3,2]]:[[0,3,2],[0,2,1]]){
    const [A,B,C]=t.map(m=>q[m]),e=(B[0]-A[0])*(C[2]-A[2])-(C[0]-A[0])*(B[2]-A[2]),u=((x-A[0])*(C[2]-A[2])-(C[0]-A[0])*(z-A[2]))/e,v=((B[0]-A[0])*(z-A[2])-(x-A[0])*(B[2]-A[2]))/e;
    if(u>=0&&v>=0&&u+v<=1)return A[1]+u*(B[1]-A[1])+v*(C[1]-A[1])
   }
  }
  return ground(x,z,probe).y
 }
 function drop(key,tile){
  root.remove(tile);tile.traverse(o=>{if(o.isMesh)o.geometry.dispose()});tiles.delete(key)
 }
 // Builds the missing tiles round p, nearest first: all of them with `all`
 // or after a jump (a restart), else at most `budget` this frame. Far tiles
 // are released, a little later than they come: but after a jump at once, so that a
 // restart draws no more than a fresh page.
 const seen=V(1e9,0,0);
 function frame(p,all=false,budget=1){
  if(seen.distanceTo(p)>150)all=true;seen.copy(p);
  const ci=floor(p.x/TILE),cj=floor(p.z/TILE),reach=Math.ceil(RANGE/TILE)+1,want=[];
  const near=(i,j)=>max(0,abs((i+.5)*TILE-p.x)-TILE/2)**2+max(0,abs((j+.5)*TILE-p.z)-TILE/2)**2;
  for(const [key,tile] of tiles){
   const {x,z}=tile.userData;
   if(all?near(...key.split(',').map(Number))>=RANGE*RANGE:Math.hypot(x-p.x,z-p.z)>RANGE+TILE*1.2)drop(key,tile)
  }
  for(let j=cj-reach;j<=cj+reach;j++)for(let i=ci-reach;i<=ci+reach;i++){
   const r=near(i,j);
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
   const near=.002*max(0,d-reach-1500)**2,far=.002*max(0,d+reach-1500)**2;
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
 return {crags,smooth,ramp,ridges,bulk,brow,frame,level:setLevel,ground,facet,nearest,seesWater,tiles,root,landMat}
})();
