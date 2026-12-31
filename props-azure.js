'use strict';
// What Azure City and its harbour are built from (world-sunrise.js puts it in
// place). Every model draws with a pen in metres, in a frame of its own: x runs
// along the street, y up and z away from it, with the front at z=0.
const azure=(()=>{
// Fixed dice: 0 to 1.
const dice=(a,b=0)=>{const x=sin(a*12.99+b*78.23)*4375.5;return x-floor(x)};
const pick=(list,a,b)=>list[floor(dice(a,b)*list.length)];
let forms;
const form=name=>(forms??={
 dome:new T.SphereGeometry(1,20,7,0,PI*2,0,PI/2).toNonIndexed(),ball:new T.IcosahedronGeometry(1,1),bud:new T.IcosahedronGeometry(1,0),dot:new T.OctahedronGeometry(1),stem:new T.CylinderGeometry(1,1,1,4,1,true).toNonIndexed(),
 tube:new T.CylinderGeometry(1,1,1,16,1,true).toNonIndexed(),drum:new T.CylinderGeometry(1,1,1,16).toNonIndexed(),post:new T.CylinderGeometry(1,1,1,6).toNonIndexed(),
 cone:new T.ConeGeometry(1,1,12).toNonIndexed(),cap:new T.SphereGeometry(1,12,4,0,PI*2,0,PI/2).toNonIndexed()
})[name];
// The frame of something at s, l metres to the side: its front looks at the road.
const stand=(s,l,y=0,turned=0,k=1)=>{
 const a=angles[floor(s)]+(l<0?PI:0)+turned,c=k*cos(a),n=k*sin(a),o=at(s,l,y);
 return new T.Matrix4().set(n,0,c,o.x,0,k,0,o.y,-c,0,n,o.z,0,0,0,1)
};
// Outlines are lists of [x, z].
const oblong=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
const oval=(x,z,a,b,n=20)=>Array.from({length:n},(_,i)=>[x+a*cos(2*PI*i/n),z+b*sin(2*PI*i/n)]);
const rounded=(x0,z0,x1,z1,r,n=4)=>[[x1-r,z0+r,-1],[x1-r,z1-r,0],[x0+r,z1-r,1],[x0+r,z0+r,2]].flatMap(([x,z,k])=>Array.from({length:n+1},(_,i)=>{const a=(k+i/n)*PI/2;return [x+r*cos(a),z+r*sin(a)]}));
// An outline g metres further out all round.
function grown(line,g){
 const n=line.length,way=i=>{const [a,b]=[line[(i+n)%n],line[(i+1)%n]],w=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[1]-a[1])/w,(a[0]-b[0])/w]};
 return line.map(([x,z],i)=>{const [a,b]=[way(i-1),way(i)],k=g/(1+a[0]*b[0]+a[1]*b[1]);return [x+k*(a[0]+b[0]),z+k*(a[1]+b[1])]})
}
// The points, faces and parts of a sculpture, unpacked when first asked for.
const unpacked={};
const sculpture=name=>{
 if(!unpacked[name]){const [size,...packed]=sculptures[name],[points,faces,parts]=packed.map(s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)));unpacked[name]={size,points:Float32Array.from(new Uint16Array(points.buffer),q=>(q/32767.5-1)*size),faces:new Uint16Array(faces.buffer),parts}}
 return unpacked[name]
};
// Draws in the frame m, into the buffers of scenery.js. `cell` shifts the
// windows, so no two fronts light up alike.
function pen(m,cell=0){
 const q=(x,y,z)=>V(x,y,z).applyMatrix4(m),v=V(),turn=new T.Euler(),spin=new T.Quaternion(),place=new T.Matrix4(),pos=V(),size=V();
 // A ready form, w by h by d, with its middle at x, y, z.
 function put(name,x,y,z,w,h,d,col,made=surface.plain,ry=0,rx=0,rz=0){
  const p=(name==='box'?cube:form(name)).attributes.position,c=new T.Color(col);
  if(made.cell!==undefined&&(name==='bud'||name==='ball')){foliage(place.compose(pos.set(x,y,z),spin.setFromEuler(turn.set(rx,ry,rz,'YXZ')),size.set(1,1,1)).premultiply(m),w,h,d,col,made,x*3.1+y*1.7+z);return}
  place.compose(pos.set(x,y,z),spin.setFromEuler(turn.set(rx,ry,rz,'YXZ')),size.set(w,h,d)).premultiply(m);
  bulk=bulkOf(name==='box'?cube:form(name),w,h,d);for(let i=0;i<p.count;i++)emit(made,v.fromBufferAttribute(p,i).applyMatrix4(place),c);bulk=1/0
 }
 const box=(...a)=>put('box',...a);
 // A figure of sculptures.js, its feet h up: a colour for each of its parts, and what they are made of.
 function sculpt(name,cols,made=surface.smooth,h=0){
  const {size,points,faces,parts}=sculpture(name),tints=cols.map(c=>new T.Color(c)),flip=m.determinant()<0;bulk=size*m.getMaxScaleOnAxis();
  for(let i=0;i<faces.length;i++){const k=parts[floor(i/3)],j=3*faces[flip&&i%3?i%3===1?i+1:i-1:i];emit(made[k]??made,v.set(points[j],points[j+1]+h,points[j+2]).applyMatrix4(m),tints[k])}
  bulk=1/0
 }
 // A rock of sculptures.js in the sea at y=0: two colours in layers, dark where the tide wets it, and
 // grass on what is flat above `green`.
 function crag(name,cols,green=1e9,grass=0x7f9a4c,cover=surface.grass){
  const {size,points,faces}=sculpture(name),[a,b,wet,turf]=[...cols,0x443c34,grass].map(c=>new T.Color(c)),flip=m.determinant()<0,t=[V(),V(),V()],c=new T.Color(),u=V(),w=V();bulk=size*m.getMaxScaleOnAxis();
  for(let i=0;i<faces.length;i+=3){
   for(const j of [0,1,2]){const n=3*faces[i+(flip&&j?3-j:j)];t[j].set(points[n],points[n+1],points[n+2])}
   const up=u.subVectors(t[1],t[0]).cross(w.subVectors(t[2],t[0])).normalize().y*(flip?-1:1),y=(t[0].y+t[1].y+t[2].y)/3,flat=up>.6&&y>green;
   for(const v of t){if(flat)c.copy(turf).multiplyScalar(.9+.2*dice(floor(v.x),floor(v.z)));else c.copy(a).lerp(b,.5+.5*sin(v.y*.55+.12*v.x)).lerp(wet,.75*clamp(1-(v.y-.6)/1.6));emit(flat?cover:surface.rock,v.applyMatrix4(m),c)}
  }
  bulk=1/0
 }
 const face=(a,b,c,d,col,made=surface.plaster)=>quad(made,q(...a),q(...b),q(...c),q(...d),col);
 // A wall with windows, w by h metres each with the wall round it.
 function wall([x0,z0],[x1,z1],y0,y1,col,w=2.6,h=3.8,from=0,to){
  const c=new T.Color(col),u=(cell+from)*2.6,u1=u+(to??Math.hypot(x1-x0,z1-z0))*2.6/w,t=(y1-y0)*3.8/h,p=[[x0,y0,z0,u,0],[x1,y0,z1,u1,0],[x1,y1,z1,u1,t],[x0,y1,z0,u,t]];
  for(const i of [0,1,2,2,3,0])emit(facade,q(...p[i].slice(0,3)),c,p[i][3],p[i][4])
 }
 // An opening from a to b [x, z], as walls() goes round, with what is behind it, seen with depth:
 // col is glazed(k, colour), id tells two alike apart.
 function opening(col,id,a,b,y0,y1){
  const u=8*(id%99+1),c=[[a,y0,u+7.99,0],[b,y0,u+.01,0],[b,y1,u+.01,4],[a,y1,u+7.99,4]];for(const k of [0,1,2,2,3,0]){const [[x,z],y,s,t]=c[k];emit(facade,q(x,y,z),col,s,t)}
 }
 // Walls round an outline; on a curve the windows run on.
 function walls(line,y0,y1,col,w,h){
  let run=0;line.forEach((a,i)=>{const b=line[(i+1)%line.length],long=Math.hypot(b[0]-a[0],b[1]-a[1]);if(long>.01)wall(a,b,y0,y1,col,w,h,line.length>8?run/2.6:0,long);run+=long})
 }
 // A flat top, and a ledge round an outline: h high, g metres out.
 const lid=(line,y,col,made=surface.plaster)=>{for(let i=1;i<line.length-1;i++){const c=new T.Color(col);for(const [x,z] of [line[0],line[i],line[i+1]])emit(made,q(x,y,z),c)}};
 function ledge(line,y,h,g,col,made=surface.plaster,under=true){
  const wide=grown(line,g),n=line.length;
  for(let i=0;i<n;i++){
   const j=(i+1)%n,[a,b,c,d]=[line[i],line[j],wide[j],wide[i]];if(Math.hypot(d[0]-c[0],d[1]-c[1])<.01)continue;
   face([d[0],y,d[1]],[c[0],y,c[1]],[c[0],y+h,c[1]],[d[0],y+h,d[1]],col,made);
   if(made===lit)continue;
   face([d[0],y+h,d[1]],[c[0],y+h,c[1]],[b[0],y+h,b[1]],[a[0],y+h,a[1]],col,made);
   if(under)face([d[0],y,d[1]],[c[0],y,c[1]],[b[0],y,b[1]],[a[0],y,a[1]],col,made)
  }
 }
 // A sloping roof between two outlines.
 const slope=(a,y,b,h,col,made=surface.roof)=>a.forEach(([x,z],i)=>{const j=(i+1)%a.length;face([x,y,z],[a[j][0],y,a[j][1]],[b[j][0],h,b[j][1]],[b[i][0],h,b[i][1]],col,made)});
 // A balcony from x0 to x1 on the front at z, and a striped awning.
 function balcony(x0,x1,y,z,col,rail=col,out=1.25){
  const c=(x0+x1)/2,w=x1-x0;box(c,y,z-out/2,w,.2,out,col,surface.plaster);
  for(const [a,b] of [[[x0,z],[x0,z-out]],[[x0,z-out],[x1,z-out]],[[x1,z-out],[x1,z]]])face([a[0],y+.1,a[1]],[b[0],y+.1,b[1]],[b[0],y+1,b[1]],[a[0],y+1,a[1]],rail);
  box(c,y+1.04,z-out,w+.1,.1,.16,col)
 }
 function awning(x,y,z,w,col,out=2.1){
  const n=max(4,2*Math.round(w/1.3)+1);
  for(let i=0;i<n;i++){
   const a=x-w/2+w*i/n,b=a+w/n,c=i%2?0xfff8ea:col;
   face([a,y,z],[b,y,z],[b,y-.95,z-out],[a,y-.95,z-out],c,surface.plain);face([a,y-.95,z-out],[b,y-.95,z-out],[b,y-1.3,z-out],[a,y-1.3,z-out],c,surface.plain)
  }
 }
 return {m,q,put,box,sculpt,crag,face,wall,walls,opening,lid,ledge,slope,balcony,awning}
}
// The names of the hotels in lit letters: one picture for all of them.
const names=['HOTEL AZUR','MIRAMAR','GRAND HOTEL','RIVIERA','SPLENDIDE','BELLE VUE','CASINO','LE PALAIS'];
let letters;
function sign(p,name,x,y,z,w){
 if(!letters){
  letters=signMaterial(turned(texture(1024,1024,c=>{
   c.textAlign='center';c.textBaseline='middle';
   names.forEach((n,i)=>{c.font='900 104px Georgia, serif';c.fillStyle='#ffe9b8';c.fillText(n.split('').join(' '),512,64+128*i,1000)})
  })),2.4);letters.alphaTest=.35;letters.name='letters'
 }
 const i=names.indexOf(name),c=new T.Color(0xffffff),h=w/8,at=[[x-w/2,y,1,1],[x+w/2,y,0,1],[x+w/2,y+h,0,0],[x-w/2,y+h,1,0]];
 for(const k of [0,1,2,2,3,0]){const [a,b,u,t]=at[k];emit(letters,p.q(a,b,z),c,u,1-(i+t)/8)}
 // What it stands on.
 for(let k=-2;k<3;k++)p.box(x+k*w/5,y-.2,z+.3,.14,h+.4,.14,0x4a4c55)
}
const white=0xfff6e8,slate=0x5b7086,verdigris=0x74b3a0,gold=0xe8b84c;
// A corner dome on its drum, with a lantern.
function cupola(p,x,y,z,r,col=verdigris){
 p.put('tube',x,y+1.2,z,r,2.4,r,white,surface.plaster);p.put('drum',x,y+2.5,z,r+.35,.4,r+.35,white,surface.plaster);
 p.put('dome',x,y+2.7,z,r,r*1.15,r,col,surface.roof);
 p.put('tube',x,y+2.7+r*1.15+.5,z,r*.2,1.5,r*.2,white,surface.plaster);p.put('cone',x,y+2.7+r*1.15+2.1,z,r*.27,1.9,r*.27,col);p.put('ball',x,y+2.7+r*1.15+3.2,z,.22,.22,.22,gold)
}
// A palace hotel of a century ago: a front in three parts with balconies and
// awnings, a slate roof with dormers and domes on the corners. w is a multiple of 2.6.
function palace(p,{w=46.8,d=17,floors=5,col=0xf6e3c4,roof=slate,cloth=0x2f8fa8,name}){
 const g=5.2,H=g+3.8*floors,line=oblong(-w/2,0,w/2,d),end=7.8,mid=w>40?13:7.8,parts=[[-w/2-.4,-w/2+end,.9],[-mid/2,mid/2,1.5],[w/2-end,w/2+.4,.9]];
 p.walls(line,-3,0,0xcbb796);p.walls(line,0,g,0xe9d6b6,5.2,5.6);p.walls(line,g,H,col);
 for(let x=-w/2;x<=w/2+.1;x+=5.2)p.box(x,g/2,-.2,.75,g,.5,white,surface.plaster);
 for(const [a,b,out] of parts){
  const part=oblong(a,-out,b,4),top=H+(out>1?3.8:0);
  p.walls(part,0,g,0xe9d6b6,5.2,5.6);p.walls(part,g,top,col);
  p.ledge(part,top,.7,.7,white);p.lid(grown(part,.7),top+.7,0xd9cbb2);p.ledge(part,g-.3,.5,.35,white)
 }
 p.ledge(line,g-.3,.5,.35,white);p.ledge(line,H,.8,.8,white);p.ledge(line,H-.35,.12,.42,0xffd08a,lit);
 // Awnings below, balconies above: right across on the first and the last floor.
 for(let x=-w/2+2.6;x<w/2;x+=5.2)if(abs(x)>mid/2)p.awning(x,4.3,abs(x)>w/2-end?-.9:0,4.2,cloth);
 for(let f=1;f<=floors;f++){
  const y=g+3.8*(f-1)+.35;
  for(const d of [-1,1]){
   const a=mid/2+.3,b=w/2-end-.3;
   if(f===1||f===floors)p.balcony(min(d*a,d*b),max(d*a,d*b),y,0,white);
   else for(let x=a+1;x<b-1.5;x+=2.6)p.balcony(d*x+(d<0?-2:0)+.1,d*x+(d<0?0:2)-.1,y,0,white,0x3f4a55,.8);
   p.balcony(d*(w/2-end/2-.2)-2.4,d*(w/2-end/2-.2)+2.4,y,-.9,white,f%2?white:0x3f4a55,1)
  }
  if(f>1)p.balcony(-mid/2+1.3,mid/2-1.3,y,-1.5,white)
 }
 // The entrance, with lights under its roof.
 p.box(0,4.2,-3.4,8,.4,4.4,white,surface.plaster);p.box(0,3.96,-3.4,7.4,.08,3.9,0xffe2a8,lit);for(const x of [-3.7,3.7])p.put('post',x,2,-5.2,.16,4,.16,gold);
 // The roof, its dormers, and the domes on the corners.
 const low=grown(line,-.3),high=grown(line,-2.8);
 p.slope(low,H+.8,high,H+5.2,roof);p.lid(high,H+5.2,0x8c98a4,surface.plain);p.ledge(high,H+5.1,.35,.25,white);
 for(let x=-w/2+end+2.6;x<w/2-end;x+=5.2)if(abs(x)>mid/2){p.box(x,H+2.5,.9,1.9,2.6,2.2,white,surface.plaster);p.box(x,H+2.5,-.22,1.1,1.7,.1,0x2c3a48);p.box(x,H+3.95,.9,2.3,.35,2.6,roof,surface.roof)}
 const top=H+4.5,m=oblong(-mid/2,-1.5,mid/2,4);p.slope(m,top,grown(m,-2),top+4.4,roof);p.lid(grown(m,-2),top+4.4,0x8c98a4,surface.plain);
 for(const d of [-1,1])cupola(p,d*(w/2-end/2+.1),H+.5,1.6,3.1);
 if(name)sign(p,name,0,top+4.8,.6,15);
 p.box(0,top+9,3,.12,6,.12,white)
}
// A white hotel of the thirties: round corners, a band for every floor and a fin
// that glows in the dark.
function deco(p,{w=41.6,d=16,floors=7,col=0xfdf3e4,accent=0xf08a6c,glow=0xff8d6a,name}){
 const g=5,H=g+3.8*floors,line=rounded(-w/2,0,w/2,d,5.2),x=-w*.24;
 p.walls(line,-3,0,0xd8c8ac);p.walls(line,0,g,new T.Color(accent).lerp(new T.Color(white),.55),5.2,5.4);p.walls(line,g,H,col);
 for(let f=0;f<floors;f++){
  const y=g+3.8*f;p.ledge(line,y,.28,1.5,white);
  if(f)p.ledge(grown(line,1.4),y+.28,.75,.1,f%2?white:0xf6e9d6,surface.plaster,false)
 }
 p.ledge(line,H,1.1,.6,white);p.lid(line,H+.5,0xd9cbb2);p.ledge(line,H-.3,.14,.5,glow,lit);
 for(let i=-3;i<4;i++)if(abs(i*5.2-x)>4)p.awning(i*5.2,4.4,0,4.2,accent,2.4);
 // The fin and the terrace on the roof.
 p.box(x,(H+7)/2,-1.2,3.4,H+7,3.4,accent,surface.plaster);for(const s of [-1,1])p.box(x+s*1.1,(H+5)/2+2,-2.95,.22,H+3,.14,glow,lit);
 for(let i=0;i<3;i++)p.box(x,H+7.3+i*.9,-1.2,2.6-i*.8,.9,2.6-i*.8,white,surface.plaster);
 const back=rounded(-w*.1,4,w*.4,d-3,3);p.walls(back,H+.5,H+4.3,col);p.ledge(back,H+4.3,.4,1.6,white);p.lid(back,H+4.7,0xd9cbb2);
 for(let i=0;i<4;i++){p.put('cone',-w*.02+i*5,H+3.1,1.6,1.5,.7,1.5,i%2?white:accent);p.put('post',-w*.02+i*5,H+1.7,1.6,.05,2.6,.05,white)}
 if(name)sign(p,name,w*.14,H+5,3,17)
}
// Flats in the colours of the coast, with shutters and a tiled roof.
function flats(p,{w=31.2,d=14,floors=5,col=0xf0b48c,shut=0x3f8f8a,roof=0xc8693f,shops=true}){
 const g=shops?4.6:1.2,H=g+3.8*floors,line=oblong(-w/2,0,w/2,d);
 p.walls(line,-4,0,0xc9b596);p.walls(line,0,g,0xeadcc2,shops?5.2:2.6,shops?5:3.8);p.walls(line,g,H,col);
 p.ledge(line,g-.2,.35,.25,white);
 for(let i=0;i<w/2.6;i++){
  const x=-w/2+1.3+2.6*i;
  for(let f=0;f<floors;f++){
   const y=g+3.8*f+2;for(const s of [-1,1]){const a=x+s*1.12-.18;p.face([a,y-1.15,-.06],[a+.36,y-1.15,-.06],[a+.36,y+1.15,-.06],[a,y+1.15,-.06],shut,surface.plain)}
   if((i+f)%(shops?3:9)===0)p.balcony(x-1.15,x+1.15,y-1.6,0,white,0x3f4a55,.9)
  }
  if(shops&&i%2)p.awning(x-1.3,3.9,0,4,i%4===1?shut:0xe07a5a)
 }
 const edge=grown(line,1);p.slope(edge,H,oblong(-w/2+d/2,d/2-.1,w/2-d/2,d/2+.1),H+4.4,roof);p.ledge(line,H-.2,.3,1,0xe8d8be);
 for(const x of [-w*.3,w*.22])p.box(x,H+3.4,d*.4,1.2,2.6,1,0xe8d8be,surface.plaster)
}
// A slender tower with a white edge to every floor, round or with round corners,
// and a crown of light.
function tower(p,{w=24,d=20,h=70,col=0xb9d3dc,round=false,glow=0xffd9a0}){
 const n=Math.round((h-6)/3.8),H=6+3.8*n,line=round?oval(0,d/2,w/2,d/2,18):rounded(-w/2,0,w/2,d,4,2);
 p.walls(line,-6,6,0xd9d2c4,5.2,6);p.walls(line,6,H,glazed(4,col));
 for(let i=0;i<=n;i++)p.ledge(line,6+3.8*i-.2,.42,i%6?.7:1.5,white);
 const top=grown(line,-2.4);p.lid(grown(line,.6),H+.2,0xcfd3d4);p.walls(top,H,H+5,glazed(4,col));p.ledge(top,H+5,.5,.9,white);p.lid(top,H+5.4,0xcfd3d4);p.ledge(top,H+4.5,.3,.2,glow,lit);
 p.put('post',0,H+10,d/2,.18,10,.18,white)
}
// The sail: the tallest hotel, seen from the whole coast. Its sides curve to a
// point and a mast of light runs up the edge toward the sea.
function sail(p,w=54,d=26,h=132){
 const n=33,at=i=>{const t=i/n,r=sqrt(max(0,1-t**1.7));return Array.from({length:14},(_,k)=>{const u=k/13,x=-w/2+(w*r)*u;return [x,-7*sin(PI*u)*r]}).concat([[-w/2+w*r,d*r*.6+2],[-w/2,d*r*.6+2]])},y=i=>8+(h-8)*i/n;
 p.walls(at(0),-6,8,0xe6ddcd,5.2,7);
 for(let i=0;i<n;i++){
  const a=at(i),b=at(i+1);let run=0;
  for(let k=0;k<15;k++){
   // Between two floors the front leans in: windows keep their places.
   const c=glazed(4,0x9cc4d8),u=[run,run+w/13/2.6].map(x=>(x+3)*2.6),g=[[a[k],y(i),u[0],3.8*i],[a[k+1],y(i),u[1],3.8*i],[b[k+1],y(i+1),u[1],3.8*i+3.8],[b[k],y(i+1),u[0],3.8*i+3.8]];
   for(const j of [0,1,2,2,3,0]){const [[x,z],h,s,t]=g[j];emit(facade,p.q(x,h,z),c,s,t)}
   run+=w/13/2.6
  }
  p.ledge(a,y(i)-.2,.4,i%8?.6:1.4,white)
 }
 p.box(-w/2-1.6,h/2+6,2,2.4,h+24,5,white,surface.plaster);p.box(-w/2-1.6,h/2+8,-.7,.5,h+16,.3,0xbfeaff,lit);
 for(let i=0;i<6;i++)p.box(-w/2-1.6,h*(.2+.16*i),2,3.4,.5,6,white,surface.plaster)
}
// The casino: a hall with a great dome between two towers, with steps in front.
function casino(p){
 const col=0xf7e4c2,hall=oblong(-34,0,34,30),front=oblong(-13,-3,13,8);
 for(let i=0;i<5;i++)p.box(0,.2+.4*i,-9+1.1*i,30-1.6*i,.4,8,0xeadfca,surface.plaster);
 p.walls(hall,-3,0,0xcbb796);p.walls(hall,0,9,col,5.2,10);p.walls(hall,9,13.6,col,2.6,4.8);p.ledge(hall,8.6,.6,.5,white);p.ledge(hall,13.6,1,1,white);p.ledge(hall,13.2,.14,.6,0xffc878,lit);p.lid(hall,14.4,0xd9cbb2);
 for(let x=-34;x<=34;x+=5.2)if(abs(x)>13)p.box(x,6.8,-.3,1,13.6,.7,white,surface.plaster);
 // The middle: columns, a gable and the dome.
 p.walls(front,2,16,col,5.2,12);p.ledge(front,16,1.1,1.1,white);p.face([-14,17.1,-4],[14,17.1,-4],[0,21.5,-4],[0,21.5,-4],white);p.slope(oblong(-14,-4,14,8),17.1,oblong(-.1,-4,.1,8),21.5,verdigris);
 for(let i=0;i<6;i++){p.put('post',-11.5+4.6*i,8.6,-4.6,.62,13,.62,white,surface.plaster);p.box(-11.5+4.6*i,15.4,-4.6,1.7,.7,1.7,white,surface.plaster)}
 p.box(0,16.2,-4.4,28,1.1,2.6,white,surface.plaster);p.box(0,2.6,-3.2,24,.2,.2,0xffc878,lit);
 p.put('tube',0,20,17,11.5,12,11.5,col,surface.plaster);p.put('tube',0,21,17,11.7,4,11.7,0x31404e);
 for(let i=0;i<16;i++){const a=PI*i/8;p.box(11.9*cos(a),21,17+11.9*sin(a),1.6,5.4,1.6,white,surface.plaster,-a)}
 p.put('drum',0,25.6,17,12.9,1.2,12.9,white,surface.plaster);p.put('tube',0,24.8,17,12.4,.16,12.4,0xffc878,lit);p.put('dome',0,26.2,17,11.6,12.5,11.6,verdigris,surface.roof);
 p.put('tube',0,40,17,2,3.6,2,white,surface.plaster);p.put('cone',0,43.4,17,2.6,3.6,2.6,verdigris);p.put('ball',0,45.9,17,.6,.6,.6,gold);
 for(const s of [-1,1]){
  const t=oblong(s*29-5,-2.4,s*29+5,7.6);p.walls(t,0,24,col,3.33,6);for(const y of [9,16.6,24])p.ledge(t,y,.8,.8,white);p.lid(grown(t,.8),24.8,0xd9cbb2);p.ledge(t,23.6,.14,.5,0xffc878,lit);
  cupola(p,s*29,24.6,2.6,4.6)
 }
 sign(p,'CASINO',0,18.2,-4.6,13)
}
// Round the fountain before it.
function fountain(p){
 p.put('tube',0,.5,0,8,1,8,white,surface.plaster);p.put('drum',0,.45,0,7.6,.5,7.6,0x3fb4c4);p.put('drum',0,1.6,0,1,3,1,white,surface.plaster);p.put('drum',0,3.2,0,3,.35,3,white,surface.plaster);p.put('drum',0,4.4,0,.5,2.4,.5,white,surface.plaster);p.put('drum',0,5.4,0,1.5,.3,1.5,white,surface.plaster);
 for(let i=0;i<14;i++){const a=2*PI*i/14,r=5.2;let last=null;for(let k=0;k<=5;k++){const t=k/5,x=r*(1-t),y=.8+5.4*t*(2-t)*1.1;const now=[x*cos(a),y,x*sin(a)];if(last)p.face(last,now,[now[0]-.16*sin(a),now[1]+.02,now[2]+.16*cos(a)],[last[0]-.16*sin(a),last[1]+.02,last[2]+.16*cos(a)],0xd8f4fa,lit);last=now}}
}
// A villa for the hills.
function villa(p,k){
 const col=pick([0xfff2dc,0xf6d6b4,0xf3c09a,0xfae6c8],k),roof=pick([0xc8693f,0xb95a38,0xd07a4c],k,1),w=11+5*dice(k,2),d=9;
 p.walls(oblong(-w/2,0,w/2,d),-5,6.6,col,2.6,3.3);p.slope(oblong(-w/2-.7,-.7,w/2+.7,d+.7),6.6,oblong(-w/2+d/2,d/2-.1,w/2-d/2,d/2+.1),9.2,roof);
 p.walls(oblong(w/2-1,2,w/2+5,d+2),-5,3.4,col,2.6,3.4);p.slope(oblong(w/2-1.5,1.4,w/2+5.6,d+2.6),3.4,oblong(w/2,5,w/2+2,7),4.8,roof);
 p.box(-1,.1,-3,w+4,.4,6,0xe6d6ba,surface.plaster);p.box(-2,.36,-3.4,6,.1,2.8,0x36b7c8)
}
// Models that stand in many places are drawn once.
// A date palm: a leaning, ringed trunk and fronds of single leaflets.
function palm(p,k){
 const h=8.6,bend=x=>.8*(x/h)**2;
 for(let i=0;i<6;i++){
  const a=i/6*h,b=(i+1)/6*h,r=x=>.34-.12*x/h+(x<.5?.12:0);
  for(let j=0;j<7;j++){const u=2*PI*j/7,v=2*PI*(j+1)/7,at=(y,t,g=0)=>[bend(y)+(r(y)+g)*cos(t),y,(r(y)+g)*sin(t)];p.face(at(a,u,.03),at(a,v,.03),at(b,v),at(b,u),i%2?0x9a7650:0x866442,surface.wood)}
 }
 p.put('bud',bend(h),h-.1,0,.55,.7,.55,0xa8803c,surface.tuft);
 for(let i=0;i<16;i++){
  // Upper fronds rise first, lower ones hang.
  const a=i*2.4+dice(k,i),up=1.15-1.5*(i/16),long=3.7+.8*dice(k,i+20),col=[0x4f8a3a,0x5f9a44,0x3f7a36,0x6aa04a][i%4],n=5,c=cos(a),d=sin(a);
  const rib=t=>[long*t*(cos(up)*.75+.25),long*(t*sin(up)*.95-t*t*(.55+.35*cos(up)))];
  // The leaflets sweep forward and hang from the rib, longest in the middle.
  const row=[-1,1].map(s=>Array.from({length:n+1},(_,j)=>{
   const [x,y]=rib(j/n),w=1.15*sin(PI*(.1+.86*j/n))**.7,f=(x,y,z)=>p.q(bend(h)+x*c-z*d,h+.15+y,x*d+z*c);
   return [f(x,y,0),f(x+.3*w,y-.5*w,s*w)]
  }));
  row.forEach((r,s)=>{
   const tint=new T.Color(col).multiplyScalar(s?1:.86);
   for(let j=0;j<n;j++){const [[r0,o0],[r1,o1]]=[r[j],r[j+1]];for(const v of [r0,r1,o1])emit(surface.rib,v,tint);for(const v of [r0,o1,o0])emit(surface.edge,v,tint)}
  })
 }
}
// Fires, one on each of the frames, some 2.5 m high in it: pictures that turn to the camera. The noise
// of the clouds drives the flames up, and now and then a spark flies off.
let blazing;
function fires(places){
 blazing??=new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`varying vec3 at,ray;
void main(){
 vec3 foot=instanceMatrix[3].xyz,to=normalize(vec3(cameraPosition.x-foot.x,1e-5,cameraPosition.z-foot.z)),side=vec3(to.z,0.,-to.x);
 at=vec3(position.x*2.,position.y+.5,fract(foot.x*.37+foot.z*.23));
 vec3 p=foot+(side*position.x*2.6+vec3(0.,4.2*at.y-.25,0.)+to*.3)*length(instanceMatrix[1].xyz);ray=p-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,
  fragmentShader:`#include <air>
varying vec3 at,ray;
void main(){
 float t=airState.z+at.z*60.,y=at.y/.72;vec2 p=vec2(at.x*1.3,y);
 float slow=texture2D(cloudField,vec2(p.x*.09+at.z,p.y*.1-t*.13)).r-.5,fast=texture2D(cloudField,vec2(p.x*.24-at.z,p.y*.2-t*.36)).r-.5,fine=texture2D(cloudField,vec2(p.x*.6+at.z,p.y*.38-t*.62)).r-.5;
 p.x+=(slow*2.6+fast*1.3)*y*(1.3-.4*y);
 // Tongues: a tall one in the middle, lower ones beside it.
 float tongue=.55+.45*cos(p.x*5.2+slow*5.+t*.7),wide=.62*smoothstep(-.06,.16,y)*pow(max(0.,1.-y),.6)+.001,heat=(1.-abs(p.x)/wide)*1.5-y*(1.15-.55*tongue)+fast*2.6*smoothstep(0.,.5,y)+fine*1.5+.12;
 float body=smoothstep(0.,.32,heat)*smoothstep(-.01,.05,y)*step(y,1.);
 vec3 c=mix(vec3(.75,.05,.004),vec3(1.,.3,.03),smoothstep(.05,.5,heat));c=mix(c,vec3(1.,.72,.24),smoothstep(.4,1.,heat));c=mix(c,vec3(1.,.93,.66),smoothstep(.95,1.6,heat));
 c*=(1.1+1.9*smoothstep(.1,1.2,heat))*body;
 vec2 g=vec2(at.x*5.+.8*sin(t*1.3+at.y*5.),at.y*7.-t*1.9),cell=floor(g);float luck=fract(sin(dot(cell,vec2(12.99,78.23)))*4375.5);
 float spark=step(.88,luck)*smoothstep(.13,.03,length((fract(g)-.5-.5*vec2(luck-.94,0.))*vec2(1.,.6)))*(1.-at.y)*smoothstep(1.,.4,abs(at.x))*smoothstep(.1,.3,at.y);
 c+=vec3(3.,1.1,.25)*spark;gl_FragColor=vec4(haze(c,ray)*min(1.,body+spark),min(1.,.82*body+spark));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
 const o=new T.InstancedMesh(new T.PlaneGeometry(1,1),blazing,places.length);places.forEach((m,i)=>o.setMatrixAt(i,m));o.computeBoundingSphere();o.boundingSphere.radius+=5;group.add(o)
}
// A motor yacht, bow toward -z, 1 m of k to the metre: the waterline is y=0.
function hull(p,long,wide,high,col,made=surface.plain){
 const rows=[[-.5,.02,1.25],[-.38,.5,1.14],[-.2,.86,1.05],[.1,1,1],[.42,.94,1],[.5,.86,1]].map(([z,w,h])=>[z*long,w*wide/2,h*high]);
 for(let i=0;i<5;i++){
  const [z,w,h]=rows[i],[z2,w2,h2]=rows[i+1];
  for(const s of [-1,1]){p.face([s*w*.55,-.6,z*.94],[s*w2*.55,-.6,z2*.94],[s*w2*.93,h2*.5,z2],[s*w*.93,h*.5,z],col,made);p.face([s*w*.93,h*.5,z],[s*w2*.93,h2*.5,z2],[s*w2,h2,z2],[s*w,h,z],col,made)}
  p.face([-w,h-.1,z],[w,h-.1,z],[w2,h2-.1,z2],[-w2,h2-.1,z2],0xcfa574,surface.wood)
 }
 const [z,w,h]=rows[5];p.face([-w,h,z],[w,h,z],[w*.55,-.6,z*.94],[-w*.55,-.6,z*.94],col,made)
}
function yacht(p,k){
 const long=19,wide=5,hi=2.1,trim=pick([0x20406a,0x2c3440,0x7a2f2c],k);
 hull(p,long,wide,hi,0xfbfaf6);p.box(0,.75,.5,wide*1.012,.34,long*.8,trim);
 const deck=(y,a,b,w,h,lean)=>{const at=(z,y,x)=>[x,y,z],W=w/2;p.face(at(a,y,-W),at(a,y,W),at(a+lean,y+h,W*.92),at(a+lean,y+h,-W*.92),0x1f2e3c);p.face(at(b,y,-W),at(b,y,W),at(b,y+h,W*.92),at(b,y+h,-W*.92),0xf6f3ec);
  for(const s of [-1,1])p.face(at(a,y,s*W),at(b,y,s*W),at(b,y+h,s*W*.92),at(a+lean,y+h,s*W*.92),0xfbfaf6),p.face(at(a+lean*.5+.5,y+h*.45,s*W*.97),at(b-1,y+h*.45,s*W*.97),at(b-1,y+h*.82,s*W*.95),at(a+lean*.8+.5,y+h*.82,s*W*.95),0x1f2e3c);
  p.box(0,y+h+.08,(a+lean+b)/2-.1,w*1.02,.18,b-a-lean+1.4,0xfbfaf6)};
 deck(hi-.1,-4.6,6,3.9,2.1,1.6);deck(hi+2.1,-2,4.6,3.2,1.8,1.5);p.box(0,hi+5.2,2.4,3.4,.16,2.6,0xfbfaf6);for(const s of [-1,1])p.box(s*1.4,hi+4.6,3,.14,1.2,.5,0xfbfaf6);p.put('post',0,hi+6.4,2.8,.05,2.4,.05,0xd8dcdf);
 for(const [y,z,w,d] of [[1.86,1.4,3.84,7],[3.8,2,3.1,4]])p.box(0,hi+y,z,w,.09,d,0xffdf9e,lit)
}
function sloop(p,k){
 hull(p,12,3.4,1.3,pick([0xfbfaf6,0x25446e,0xf4efe4],k));p.box(0,1.6,.4,1.9,.7,4.6,0xfbfaf6);p.box(0,1.66,.4,1.94,.3,3.6,0x1f2e3c);
 p.put('post',0,8.6,-.8,.09,15,.09,0xe8e4da);p.put('post',0,2.9,1.9,.07,5.4,.07,0xe8e4da,surface.plain,0,PI/2);p.put('post',0,3.1,1.9,.2,4.8,.2,pick([0x2f6f9f,0xe07a5a,0xf4efe4],k,1),surface.plain,0,PI/2);
 p.face([0,16,-.8],[.05,16,-.8],[.05,1.3,-5.8],[0,1.3,-5.8],0xe8e4da);p.face([0,16,-.8],[.05,16,-.8],[.05,1.3,5.8],[0,1.3,5.8],0xe8e4da)
}
// A parasol with two beds for the beach, or over a table for the terraces.
function parasol(p,k,table){
 const a=pick([0x2f8fc0,0xe8705a,0xf2b84c],k),n=8;
 p.put('post',0,1.2,0,.04,2.4,.04,white);
 for(let i=0;i<n;i++){const [u,v]=[i,i+1].map(j=>2*PI*j/n),c=i%2?0xfffaf0:a;p.face([0,2.75,0],[0,2.75,0],[1.55*cos(v),2.15,1.55*sin(v)],[1.55*cos(u),2.15,1.55*sin(u)],c,surface.plain);p.face([1.55*cos(u),2.15,1.55*sin(u)],[1.55*cos(v),2.15,1.55*sin(v)],[1.57*cos(v),1.95,1.57*sin(v)],[1.57*cos(u),1.95,1.57*sin(u)],c,surface.plain)}
 if(table){
  p.put('drum',0,.74,0,.52,.035,.52,0xf4efe4,surface.smooth);p.put('drum',0,.02,0,.24,.04,.24,0x3a444e,surface.smooth);
  // Chairs of bent wood: a round seat, a hoop for a back and four legs.
  for(const t of [0,2.2,4.1]){
   const c=cos(t),n=sin(t),q=(x,y,z)=>[c*(x+.86)-n*z,y,n*(x+.86)+c*z],bar=(u,v,w,col)=>{const [x,y,z]=u,[e,f,g]=v;p.face(q(x,y,z-w),q(x,y,z+w),q(e,f,g+w),q(e,f,g-w),col,surface.wood);p.face(q(x-w,y,z),q(x+w,y,z),q(e+w,f,g),q(e-w,f,g),col,surface.wood)},wood=0x9a6a40;bulk=.5;
   for(const x of [-.17,.17])for(const z of [-.17,.17])bar([x*1.15,0,z*1.15],[x,.44,z],.018,wood);
   for(let i=0;i<8;i++){const e=i*PI/4,f=e+PI/4;p.face(q(0,.46,0),q(.22*cos(e),.46,.22*sin(e)),q(.22*cos(f),.46,.22*sin(f)),q(.22*cos(f),.46,.22*sin(f)),a,surface.smooth)}
   const hoop=i=>[.2+.06*sin(PI*i/6),.46+.46*sin(PI*i/6),-.2*cos(PI*i/6)];for(let i=0;i<6;i++)bar(hoop(i),hoop(i+1),.018,wood);for(const z of [-.07,.07])bar([.21,.46,z],[.255,.88,z],.012,wood);bulk=1/0
  }
 }
 else for(const s of [-1,1]){p.box(s*1.1,.32,-.2,.66,.09,1.5,0xfffaf0);p.face([s*1.1-.33,.36,.55],[s*1.1+.33,.36,.55],[s*1.1+.33,.86,1.1],[s*1.1-.33,.86,1.1],0xfffaf0,surface.plain);p.box(s*1.1,.16,-.2,.5,.24,1.3,0xc9a072)}
}
// A stone tub with a clipped tree or flowers.
function tub(p){
 p.box(0,.4,0,1.5,.8,1.5,0xe9dcc4,surface.plaster);p.box(0,.82,0,1.66,.12,1.66,white,surface.plaster);
 p.put('post',0,1.4,0,.07,1.2,.07,0x7a5a3c);p.put('ball',0,2.5,0,.85,.85,.85,0x3f7a3a,surface.tuft)
}
// A slim cypress and a round tree beside it.
function cypress(p){
 p.put('bud',0,4.6,0,1.15,5.2,1.15,0x3f6a3a,surface.cypress);p.put('stem',2.6,1.2,.8,.16,2.8,.16,0x7a5a3c,surface.wood);p.put('bud',2.6,3.4,.8,1.9,1.6,1.9,0x6a8f4a,surface.aspen)
}
function bench(p){
 for(const x of [-.8,.8])p.box(x,.22,0,.12,.44,.5,0x3a444e);for(let i=0;i<3;i++)p.box(0,.47,-.18+.18*i,2,.06,.14,0x2f7fb0,surface.wood);for(let i=0;i<2;i++)p.box(0,.7+.2*i,.27+.03*i,2,.14,.05,0x2f7fb0,surface.wood)
}
// A round column through rings [x, y, z, half width, half depth], a colour for each stretch.
function column(p,rings,cols,n=4,made=surface.plain){
 for(let i=0;i<rings.length-1;i++){
  const [a,b]=[rings[i],rings[i+1]],f=([x,y,z,w,d],j)=>[x+w*cos(2*PI*(j+.5)/n),y,z+d*sin(2*PI*(j+.5)/n)];bulk=2*max(a[3],b[3],.3*abs(a[1]-b[1]));
  for(let j=0;j<n;j++)p.face(f(a,j),f(a,j+1),f(b,j+1),f(b,j),Array.isArray(cols)?cols[i]:cols,made)
 }
 bulk=1/0
}
// Someone taking a walk to -z, k tells who (sculptures.js); nobody where the career wants the road empty. The legs stay left and right of the middle
// and below .9 m: walkers() in world-tokyo.js swings them.
const skins=[0xf0c8a4,0xc98e64,0x8a5a3c],hairs=[0x3a2a20,0x8a5a30,0x20202a,0xd8b070];
function person(p,k,who,fine=''){
 if(world.episode?.empty===true)return;
 const top=pick([0xe4dccc,0x2f7fa8,0xd8604a,0xe0a840,0x3f7f62,0x5e4a80,0x2c3648,0x9a4450],k,1);
 p.sculpt((who||pick(['man','coat','hoodie','dress','suit','man','coat'],k,5))+fine,[pick(skins,k),pick(hairs,k,3),top,pick([0x34506e,0xb8a684,0xe4dccc,0x33383f],k,2),pick([0x2a2630,0xe4dccc,0x6a4430],k,9),pick([0xe8705a,0x2a3a5c,0x3f8f6a,0xe8b04a,0x7a4a30],k,10)])
}
// The same for one in a crowd, with half the triangles.
const passer=(p,k,who)=>person(p,k,who,2);
// Bulbs and pennants on a line between two lamps, w metres apart and y up.
function garland(p,w,y){
 const n=14,line=i=>{const t=i/n*2-1;return [t*w/2,y-1.1*(1-t*t)]};
 for(let i=0;i<n;i++){
  const [a,b]=line(i),[c,d]=line(i+1);p.face([a,b,0],[c,d,0],[c,d+.05,0],[a,b+.05,0],0x3a3f48,surface.plain);
  const x=(a+c)/2,h=(b+d)/2;p.face([x-.32,h,.02],[x+.32,h,.02],[x,h-.72,.02],[x,h-.72,.02],[0xe8705a,0xfff8ea,0x2fa8b0,0xf2b84c][i%4],surface.plain);p.put('bud',a,b-.06,0,.14,.14,.14,0xffd890,lit)
 }
}
// Fireworks over the middle of the frame m: they only show after dark. Each of the
// bursts climbs, opens and falls with the ride's clock.
function fireworks(m,phase=0){
 if(world.episode?.empty)return;
 const bursts=12,sparks=190,at=[],seed=[];
 for(let i=0;i<bursts;i++)for(let j=0;j<sparks;j++){
  const h=2*(j+.5)/sparks-1,a=j*2.39996,r=sqrt(1-h*h);at.push(r*cos(a),h,r*sin(a));seed.push(i,dice(j,i))
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('seed',new T.Float32BufferAttribute(seed,2));
 const o=new T.Points(g,new T.ShaderMaterial({...added,uniforms:{clock:animate.clock,phase:{value:phase},scale:{value:m.getMaxScaleOnAxis()}},
  vertexShader:`attribute vec2 seed;uniform float clock,phase,scale;uniform vec4 airDark;varying vec4 spark;
float dice(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*4375.5);}
void main(){
 float turn=(clock+phase)*.27+seed.x*.41+.35,round=floor(turn),t=fract(turn);vec2 id=vec2(seed.x,round);
 vec3 mid=vec3((dice(id)-.5)*420.,120.+90.*dice(id+3.),(dice(id+5.)-.5)*130.),p;
 float size=52.+42.*dice(id+7.),pick=dice(id+9.)*4.,open=clamp((t-.2)/.8,0.,1.);
 vec3 hue=pick<1.?vec3(1.,.55,.22):pick<2.?vec3(1.,.3,.45):pick<3.?vec3(.3,.85,1.):vec3(.75,.55,1.);
 if(t<.2){p=vec3(mid.x,mid.y*(1.-pow(1.-t/.2,2.))-seed.y*7.,mid.z);spark=vec4(vec3(1.,.8,.5),.5*step(seed.y,.3));}
 else{
  p=mid+position*size*(1.-exp(-4.5*open))*(.86+.14*seed.y);p.y-=34.*open*open;
  spark=vec4(mix(hue*2.4,vec3(1.,.75,.4),smoothstep(.3,.9,open)*.5),pow(1.-open,1.4)*(1.-.6*step(.5,fract(seed.y*31.+t*24.))*smoothstep(.35,.6,open)));
 }
 spark.a*=smoothstep(.3,.7,airDark.z);
 vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=spark.a>.004?projectionMatrix*v:vec4(2.,2.,2.,1.);gl_PointSize=clamp(2400.*scale*scale/-v.z,1.+scale,1.+11.*scale);
}`,
  fragmentShader:`varying vec4 spark;
void main(){
 float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(spark.rgb*2.2,spark.a*max(0.,1.-r*r));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`}));
 o.applyMatrix4(m);g.boundingSphere=new T.Sphere(V(0,130,0),340);group.add(o)
}
// The white village. A house of lime and blue wood: k picks its roof (a terrace, a dome, a vault
// or tiles), its shutters and its flowers. The ground is y=0 before it and may fall to y=low.
// `street` gives the front that you drive past a doorstep, balconies and a lantern.
const lime=[0xfffaf0,0xfbf2e2,0xfff5e6,0xf6ecdc],sea=0x2f74b0,terracotta=0xb8643c;
// What sticks out of the walls of a house w by d: side 0 is the front, then round it as walls() goes,
// u metres along from the middle of that side, y up and o out.
function trimming(p,w,d){
 const on=(side,u,y,o)=>[[u,y,-o],[w/2+o,y,d/2+u],[-u,y,d+o],[-w/2-o,y,d/2-u]][side],flat=v=>[v[0],v[2]];
 function slab(side,a,b,y0,y1,o0,o1,col,made=surface.plaster){
  const f=(u,y,o)=>on(side,u,y,o);bulk=max(b-a,y1-y0);
  p.face(f(a,y0,o1),f(b,y0,o1),f(b,y1,o1),f(a,y1,o1),col,made);if(o1-o0>.08){p.face(f(a,y1,o1),f(b,y1,o1),f(b,y1,o0),f(a,y1,o0),col,made);p.face(f(a,y0,o0),f(b,y0,o0),f(b,y0,o1),f(a,y0,o1),col,made)}
  if(o1-o0>.02)for(const u of [a,b])p.face(f(u,y0,o1),f(u,y0,o0),f(u,y1,o0),f(u,y1,o1),col,made);bulk=1/0
 }
 const glass=(side,a,b,y0,y1,col,id,o=.02)=>p.opening(col,id,flat(on(side,a,0,o)),flat(on(side,b,0,o)),y0,y1);
 // An iron rail round three sides of a balcony.
 function rail(side,a,b,y,out,col){
  slab(side,a,b,y+.96,y+1.02,out-.05,out,col,surface.plain);bulk=.6;
  const n=Math.round((b-a)/.16),m=Math.round(out/.16),bar=(u,o)=>{const e=.018;p.face(on(side,u-e,y,o),on(side,u+e,y,o),on(side,u+e,y+.97,o),on(side,u-e,y+.97,o),col,surface.plain)},cross=(u,o)=>{const e=.018;p.face(on(side,u,y,o-e),on(side,u,y,o+e),on(side,u,y+.97,o+e),on(side,u,y+.97,o-e),col,surface.plain)};
  for(let i=0;i<=n;i++)bar(a+(b-a)*i/n,out-.02);for(const u of [a,b])for(let i=0;i<m;i++)cross(u,out*i/m);
  for(const u of [a,b])p.face(on(side,u,y+.96,0),on(side,u,y+.96,out),on(side,u,y+1.02,out),on(side,u,y+1.02,0),col,surface.plain);bulk=1/0
 }
 return {on,slab,glass,rail}
}
function cottage(p,k,{w=9,d=9,h=6,low=-4,col,street}={}){
 const wall=col??pick(lime,k),wood=pick([sea,0x3f8fa8,0x2f5f9a,0x5f8f6a],k,1),kind=dice(k,2),line=oblong(-w/2,0,w/2,d),stone=new T.Color(wall).lerp(new T.Color(0xb9a88c),.45),pane=glazed(col&&k%2?23:24,wall),{on,slab,glass,rail}=trimming(p,w,d);let id=k*7;
 for(let i=0;i<4;i++){const [a,b]=[line[i],line[(i+1)%4]];p.face([a[0],low,a[1]],[b[0],low,b[1]],[b[0],h,b[1]],[a[0],h,a[1]],wall)}
 // A foot of stone, or a band of blue as they paint it on the islands.
 for(const side of [0,1,3]){const e=(side%2?d:w)/2;slab(side,-e,e,low,dice(k,12)<.35?.75:.45,0,.05,dice(k,12)<.35?wood:stone,dice(k,12)<.35?surface.plaster:surface.ashlar)}
 const window_=(side,x,y,tall)=>{
  const a=x-.46,b=x+.46,y0=y-(tall?1.05:.68),y1=y+.68;glass(side,a,b,y0,y1,pane,id++);slab(side,a-.12,b+.12,y0-.11,y0,0,street?.15:.02,stone);
  for(const s of [-1,1]){const u=s<0?a-.48:b+.03;slab(side,u,u+.45,y0,y1,0,street?.06:.02,wood,surface.slats)}
 };
 const door=x=>{
  slab(0,x-.6,x+.6,0,2.05,0,.03,wood,surface.wood);const n=6,y=2.05,o=.12,ring=(r,i)=>[x+r*cos(PI*i/n),y+r*sin(PI*i/n)];bulk=1;
  for(let i=0;i<n;i++){const [a,b,c,e]=[ring(.6,i),ring(.6,i+1),ring(.82,i+1),ring(.82,i)];p.face(on(0,...a,o),on(0,...b,o),on(0,...c,o),on(0,...e,o),stone);p.face(on(0,...e,o),on(0,...c,o),on(0,...c,0),on(0,...e,0),stone);p.face(on(0,...a,0),on(0,...b,0),on(0,...b,o),on(0,...a,o),stone);p.face(on(0,x,y,.03),on(0,...a,.03),on(0,...b,.03),on(0,...b,.03),wood,surface.wood)}
  bulk=1/0;for(const s of [-1,1])slab(0,x+s*.71-.11,x+s*.71+.11,0,y,0,o,stone);
  for(const s of [-1,1]){slab(0,x+s*.29-.2,x+s*.29+.2,1.15,1.8,.03,.06,wood,surface.wood);slab(0,x+s*.29-.2,x+s*.29+.2,.25,.95,.03,.06,wood,surface.wood)}
  p.put('ball',x+.42,1.02,-.09,.05,.05,.05,gold);for(let i=0;i<2;i++)slab(0,x-1.1+.2*i,x+1.1-.2*i,-.3,.02+.13*i,0,.85-.35*i,stone,surface.ashlar)
  if(street){p.box(x+1.12,2.25,-.2,.16,.26,.16,0xffd890,lit);p.box(x+1.12,2.42,-.2,.22,.06,.22,0x2c3440);p.box(x+1.12,2.5,-.1,.03,.03,.22,0x2c3440)}
 };
 for(let y=h-1.7,floor_=0;y>low+1.5;y-=3,floor_++)for(let side=0;side<4;side++){
  if(y<1&&side!==2||street&&side===2)continue;const long=side%2?d:w,n=max(1,floor(long/3.4)),ground=side===0&&y<2.4;
  for(let i=0;i<n;i++){
   const x=(i-(n-1)/2)*3;if(ground&&i===(n>>1)){door(x);continue}
   const out=side===0&&!ground&&street&&dice(k,i+y*3)<.42;if(!out&&dice(k,side*7+i+y)>=.86)continue;
   window_(side,x,y,out);
   if(out){slab(0,x-1.15,x+1.15,y-1.2,y-1.05,0,1,stone);rail(0,x-1.12,x+1.12,y-1.05,.96,0x2f3a48);for(let j=0;j<3;j++)p.put('bud',x-.8+.8*j,y-.5,-.98,.42,.3,.24,pick([0xe0457a,0xf27a4a,0xfff0f4,0xd8408a],k,i+j),surface.petals)}
   else if(side===0&&dice(k,x*3+y)<.5){slab(0,x-.55,x+.55,y-.92,y-.7,.02,.3,terracotta);p.put('bud',x,y-.62,-.2,.56,.24,.24,pick([0xe0457a,0xf27a4a,0xfff0f4],k,x+y),surface.petals)}
  }
 }
 if(kind<.42){
  p.ledge(line,h-.1,.75,.14,wall);p.lid(line,h+.1,0xe9dcc4);
  if(kind<.22){for(const x of [-w*.35,w*.35])for(const z of [d*.3,d*.8])p.box(x,h+1.4,z,.14,2.7,.14,0x8a6a48);for(let i=0;i<6;i++)p.box(0,h+2.8,d*(.26+.115*i),w*.86,.1,.16,0x8a6a48);p.put('bud',w*.2,h+2.9,d*.5,w*.24,.4,d*.2,0xd8408a,surface.petals)}
 }else if(kind<.58){p.ledge(line,h-.1,.5,.14,wall);p.lid(line,h+.1,wall);p.put('dome',0,h+.1,d/2,w*.34,w*.34,w*.34,dice(k,3)<.5?sea:wall,surface.carved)}
 else if(kind<.72){for(let i=0;i<7;i++){const a=PI*i/7,b=PI*(i+1)/7,r=w/2,x=[r*cos(a),r*cos(b)],y=[h+r*.6*sin(a),h+r*.6*sin(b)];p.face([x[0],y[0],0],[x[1],y[1],0],[x[1],y[1],d],[x[0],y[0],d],wall);for(const z of [0,d])p.face([0,h,z],[x[0],y[0],z],[x[1],y[1],z],[0,h,z],wall)}}
 else{const tile=pick([0xc8693f,0xb95a38,0xd07a4c],k,4),edge=grown(line,.55);p.ledge(line,h-.22,.16,.3,stone);p.ledge(edge,h-.06,.12,.02,tile);p.lid(edge,h-.06,stone);p.slope(edge,h+.06,oblong(-w/2+d/2.4,d/2-.05,w/2-d/2.4,d/2+.05),h+2.5,tile);p.box(0,h+2.5,d/2,w-d/1.2+.3,.2,.34,tile,surface.roof)}
 // Bougainvillea: up a corner in a thin stem of leaves, wide in flower at the top.
 if(dice(k,5)<.4){const e=dice(k,6)<.5?-1:1,x=w/2-.5;p.box(e*x,1.4,-.1,.14,2.8,.12,0x6a5238,surface.wood);for(let i=0;i<13;i++){const u=(i+dice(k,i+9))/13,v=(i*.618+dice(k,9))%1,y=1.7+3.1*u;p.put('bud',e*(x+.3-(.7+2.7*u)*v),y,-.16,.36+.2*u,.32+.16*u,.3,i%4===3?0x5a8f3f:dice(k,8)<.7?[0xd8408a,0xc03078,0xe8609a][i%3]:[0xf08a3c,0xf2a04c,0xe8703a][i%3],i%4===3?surface.tuft:surface.petals)}}
 if(dice(k,7)<.4){p.box(w*.3,h+1.3,d*.7,.7,2.6,.7,wall,surface.plaster);p.box(w*.3,h+2.65,d*.7,.9,.12,.9,stone,surface.plaster);p.put('cap',w*.3,h+2.7,d*.7,.34,.3,.34,terracotta)}
}
// A jar of baked clay with flowers or a small olive tree.
function pot(p,k){
 column(p,[[0,0,0,.2,.2],[0,.1,0,.27,.27],[0,.22,0,.325,.325],[0,.34,0,.34,.34],[0,.46,0,.315,.315],[0,.55,0,.27,.27],[0,.6,0,.275,.275],[0,.605,0,.335,.335],[0,.68,0,.34,.34],[0,.68,0,.28,.28]],[0xa85a34,0xb0603a,terracotta,0xc06a42,0xbc663e,0xa85a34,0x8a4a2c,0xc87a50,0xc87a50],12,surface.carved);
 if(k%3)p.put('bud',0,.95,0,.44,.34,.44,[0,0xe0457a,0xf2f0ea][k%3],surface.petals);
 else{p.put('stem',0,1.2,0,.04,1.2,.04,0x7a5a3c,surface.wood);p.put('bud',0,2,0,.6,.55,.6,0x8a9a5c,surface.aspen)}
}
// Its church: a nave, a blue dome on a drum with windows, and an open bell tower.
function church(p,low=-6){
 const wall=lime[0];p.box(0,(9+low)/2,11,13,9-low,20,wall,surface.plaster);p.ledge(oblong(-6.5,1,6.5,21),8.8,.6,.3,wall);p.slope(oblong(-6.5,1,6.5,9),9.3,oblong(-.1,1,.1,9),12.6,wall,surface.plaster);p.face([-6.5,9.3,1],[6.5,9.3,1],[0,12.6,1],[0,12.6,1],wall);
 for(const s of [-1,1])p.box(s*8,(5.5+low)/2,14,4,5.5-low,10,wall,surface.plaster),p.put('cap',s*8,5.5,14,2.6,2.2,2.6,sea,surface.plaster);
 p.put('tube',0,11,14.6,5.4,4.4,5.4,wall,surface.plaster);for(let i=0;i<8;i++){const a=PI*(i+.5)/4;p.box(5.4*cos(a),11.2,14.6+5.4*sin(a),.3,2.2,1,0x2b3a4a,surface.plain,-a)}p.put('drum',0,13.3,14.6,5.9,.5,5.9,wall,surface.plaster);p.put('dome',0,13.5,14.6,5.5,5.6,5.5,sea,surface.plaster);
 const cross=(x,y,z,k)=>{p.box(x,y+k*.9,z,.16*k,1.8*k,.16*k,gold);p.box(x,y+k*1.2,z,k,.16*k,.16*k,gold)};cross(0,19,14.6,1.1);
 p.box(0,2.4,.9,2.4,4.8,.3,sea);p.put('cap',0,4.8,.95,1.2,1.2,.2,sea);for(let i=0;i<4;i++)p.box(0,.15+.25*i,-1.6+.6*i,7-i*.8,.3,1.2,0xefe4d0,surface.plaster);
 // The tower: two open storeys with bells.
 p.box(-10.5,(12+low)/2,3,4.6,12-low,4.6,wall,surface.plaster);p.ledge(oblong(-12.8,.7,-8.2,5.3),12,.5,.4,wall);
 for(const [y,w] of [[12.4,4.2],[17.4,3.2]]){for(const x of [-1,1])for(const z of [-1,1])p.box(-10.5+x*w*.4,y+2,3+z*w*.4,w*.22,4,w*.22,wall,surface.plaster);p.box(-10.5,y+4.4,3,w*1.12,.8,w*1.12,wall,surface.plaster);p.put('cone',-10.5,y+2.8,3,w*.2,1.3,w*.2,gold)}
 p.put('cap',-10.5,22.2,3,1.9,2.3,1.9,sea,surface.plaster);cross(-10.5,24.4,3,.9)
}
// A windmill, and its sails round the origin.
function mill(p){
 p.put('drum',0,.5,0,4.6,11,4.6,lime[0],surface.plaster);p.put('drum',0,6,0,4.9,.4,4.9,lime[1],surface.plaster);p.put('cone',0,8,0,5.1,3.8,5.1,0xb08a58,surface.wood);p.box(0,1.6,-4.6,1.3,2.6,.3,sea);p.box(0,4.3,-4.55,.9,1,.3,0x2b3a4a);p.put('stem',0,5.2,-5,.2,2.4,.2,0x7a5a3c,surface.wood,0,PI/2)
}
function sails(p){
 for(let i=0;i<8;i++){const a=PI*i/4,c=cos(a),n=sin(a),at=(r,w)=>[r*c-w*n,r*n+w*c,.02*w];p.face(at(0,-.07),at(6.4,-.07),at(6.4,.07),at(0,.07),0x7a5a3c,surface.wood);p.face(at(1.6,.05),at(6.2,.05),at(6.2,1.9),at(6.2,1.9),0xfffaf0,surface.plain)}
}
// A fishing boat in bright paint.
function skiff(p,k){
 hull(p,7,2.5,1.1,pick([0x2f74b0,0xd8543a,0xf4efe4,0x3f9a7a,0xf2b84c],k));p.box(0,1.03,.1,2.42,.14,5.4,0xfffaf0);p.box(0,1.7,1.4,1.3,1.2,1.5,0xfffaf0);p.box(0,2.36,1.4,1.6,.12,1.9,pick([0x2f74b0,0xd8543a,0xf2b84c],k,1));p.put('stem',0,2.6,-.8,.05,3.4,.05,0x7a5a3c)
}
// A stone pine: a bare leaning trunk under a wide flat crown.
function pine(p,k){
 const h=8+3*dice(k,1),x=.9*(dice(k,2)-.5);p.put('stem',x*.6,h*.42,0,.3,h*.86,.3,0x8a5a3c,surface.wood,0,0);
 for(let i=0;i<4;i++){const a=i*1.57+k,c=cos(a),n=sin(a);p.face([x*.6-.16*n,h*.66,.16*c],[x*.6+.16*n,h*.66,-.16*c],[x+1.9*c+.1*n,h-.2,1.9*n-.1*c],[x+1.9*c-.1*n,h-.2,1.9*n+.1*c],0x7a4e34,surface.wood)}
 for(let i=0;i<6;i++){const a=i*1.26+k,r=i?2.3+.5*dice(k,i):0;p.put('bud',x+r*cos(a),h+(i?-.25+.4*dice(k,i+7):.55),r*sin(a),2.1+.5*dice(k,i+3),.95,2.1+.5*dice(k,i+4),[0x4c7f3a,0x5a8f42,0x3f7034][i%3],surface.pine)}
}
// Bougainvillea over the edge of a wall, x along it.
function drape(p,k){
 for(let i=0;i<15;i++){const x=4.4*dice(k,i)-2.2,y=(1-(x/2.6)**2)*2.8*dice(k,i+20),r=.5+.3*dice(k,i+40);p.put('bud',x,.2-y,-.12,r,r*.85,.32,i%4?[0xd8408a,0xf08a3c,0xc03078][k%3]:0x5a8f3f,i%4?surface.petals:surface.tuft)}
}
// A lemon tree.
function lemon(p,k){
 p.put('stem',0,.7,0,.13,1.6,.13,0x7a5a3c,surface.wood);p.put('bud',0,2.2,0,1.35,1.2,1.35,0x4a8a3c,surface.tuft);p.put('bud',.5,2.7,.3,.9,.8,.9,0x5a9a44,surface.tuft);
 for(let i=0;i<5;i++){const a=i*2.4,y=1.6+1.5*dice(k,i),r=1.38*sqrt(max(.1,1-((y-2.3)/1.4)**2));p.put('ball',r*cos(a),y,r*sin(a),.13,.16,.13,0xffc21e,surface.smooth)}
}
// A tall ship under sail, bow toward -z, its waterline at y=0.
function clipper(p){
 hull(p,40,9,4.4,0x4a2f22,surface.wood);p.box(0,3.1,1,9.05,.7,33,0xf4e8d0);p.box(0,5.2,14,8,2.2,9,0x5a3a2a,surface.wood);p.box(0,6.4,14,8.4,.3,9.4,0xf4e8d0);p.put('stem',0,6.4,-24,.22,14,.22,0x6a4a30,surface.wood,0,-PI/2+.32);
 [[-10,31],[2,36],[13,27]].forEach(([z,h],i)=>{
  p.put('post',0,h/2+3,z,.34,h,.34,0x6a4a30,surface.wood);
  for(let j=0;j<4;j++){
   // Square sails, full of wind.
   const y=6.5+j*(h-6)/4,t=(h-6)/4-.7,w=7.6-1.35*j-(i===2?.8:0),n=4;p.box(0,y+t,z-.3,2*w*.94,.26,.26,0x6a4a30,surface.wood);
   for(let c=0;c<n;c++){const f=(c,u)=>{const x=(2*c/n-1);return [x*w*(1-.08*u),y+t*u,z-.5-1.9*(1-x*x*.6)*sin(PI*(.12+.76*u))]};p.face(f(c,0),f(c+1,0),f(c+1,.5),f(c,.5),0xfff4de,surface.plain);p.face(f(c,.5),f(c+1,.5),f(c+1,1),f(c,1),0xf6e8cc,surface.plain)}
  }
  p.face([0,h+3,z],[0,h+4.4,z],[0,h+3.7,z+4],[0,h+3.7,z+4],[0xd8543a,0x2f9aa8,0xf2b84c][i],surface.plain)
 });
 for(let i=0;i<3;i++)p.face([0,30-6*i,-10.4-i],[0,7.5+i,-29+4.4*i],[.4,8+i,-14-i*1.5],[.4,8+i,-14-i*1.5],0xfff4de,surface.plain)
}
// Arches of stone below a road from a to b. foot(s) is the height of the ground.
function arches(a,b,foot,col=0xd2ba94){
 const n=Math.round((b-a)/22),long=(b-a)/n,r=(long-3.6)/2,top=-1.7,spring=top-.9-r,m=12,c=(a+b)/2;
 const w=s=>9.3+out(s,1);
 for(let i=0;i<n;i++){
  const s0=a+i*long,mid=s0+long/2,ring=j=>{const t=PI*j/m;return [mid-r*cos(t),spring+r*sin(t)]};
  for(let j=0;j<m;j++){
   const [s,y]=ring(j),[e,z]=ring(j+1);
   for(const d of [-1,1]){quad(surface.ashlar,at(s,d*w(s),y),at(e,d*w(e),z),at(e,d*w(e),top),at(s,d*w(s),top),col);const [u,v]=[1.07,.55];quad(surface.ashlar,at(s,d*(w(s)+.12),y),at(e,d*(w(e)+.12),z),at(mid+(e-mid)*u,d*(w(e)+.12),z+v*sin(PI*(j+1)/m)),at(mid+(s-mid)*u,d*(w(s)+.12),y+v*sin(PI*j/m)),0xe6d3b0)}
   quad(surface.ashlar,at(s,-w(s),y),at(s,w(s),y),at(e,w(e),z),at(e,-w(e),z),0xb8a07c)
  }
  // The piers, wider at the foot.
  for(const [s,k] of i<n-1?[[s0,i]]:[[s0,i],[b,n]]){
   if(!k||k===n)continue;const low=foot(s)-3,h=spring-low;
   box(s,0,low+h/2,2*w(s),h,3.6,col,surface.ashlar);box(s,0,spring,2*w(s)+.7,.6,4.2,0xe6d3b0,surface.concrete);box(s,0,low+min(6,h*.2),2*w(s)+1.6,min(12,h*.4),5.2,0xc8b08a,surface.ashlar);if(h>16)box(s,0,low+h*.55,2*w(s)+.6,.5,4.1,0xe6d3b0,surface.concrete)
  }
 }
}
// The lighthouse on the cape: a white tower with red bands on a round base, a
// gallery, the lamp behind glass, and the keeper's house with its walled garden.
const lampAt=52;
function lighthouse(p){
 const red=0xc23a2c,stone=0xd9ccb4;
 p.put('drum',0,-3,0,12,8,12,stone,surface.rock);p.put('drum',0,1.2,0,12.5,.5,12.5,white,surface.plaster);p.put('drum',0,3.4,0,7.4,4.4,7.4,white,surface.plaster);p.put('drum',0,5.8,0,7.9,.5,7.9,red,surface.plaster);
 const r=y=>5.4-2.1*(y-6)/40;
 for(let i=0;i<10;i++){const y=6+4*i,n=16,a=r(y),b=r(y+4);for(let j=0;j<n;j++){const u=2*PI*j/n,v=2*PI*(j+1)/n;p.face([a*cos(u),y,a*sin(u)],[a*cos(v),y,a*sin(v)],[b*cos(v),y+4,b*sin(v)],[b*cos(u),y+4,b*sin(u)],i%4<2?white:red)}}
 for(let i=0;i<4;i++){const a=-PI/2+(i%2?.5:-.3),y=12+9*i;p.box((r(y)+.02)*cos(a),y,(r(y)+.02)*sin(a),1.1,2,.5,0x2c3a48,surface.plain,-a-PI/2);p.box((r(y)+.1)*cos(a),y+1.2,(r(y)+.1)*sin(a),1.5,.3,.7,white,surface.plaster,-a-PI/2)}
 // The gallery with its rail, the lamp room and the roof.
 p.put('drum',0,46.4,0,3.9,.8,3.9,white,surface.plaster);p.put('drum',0,47.1,0,5.2,.5,5.2,white,surface.plaster);for(const h of [47.9,48.5])p.put('tube',0,h,0,5.1,.09,5.1,0x34404c);for(let i=0;i<16;i++)p.put('stem',5.1*cos(i*PI/8),47.9,5.1*sin(i*PI/8),.05,1.3,.05,0x34404c);
 p.put('drum',0,48.3,0,2.9,2,2.9,red,surface.plaster);p.put('drum',0,lampAt-.6,0,1.7,3,1.7,0xffe9b0,lit);for(let i=0;i<8;i++)p.put('stem',2.7*cos(i*PI/4),lampAt-.6,2.7*sin(i*PI/4),.11,3.4,.11,0x34404c);
 p.put('drum',0,lampAt+1.2,0,3.3,.4,3.3,white,surface.plaster);p.put('dome',0,lampAt+1.4,0,3,2.6,3,red);p.put('ball',0,lampAt+4.3,0,.45,.45,.45,gold);p.put('stem',0,lampAt+6,0,.07,3.4,.07,0x34404c);
 // The house, a cypress or two and the wall round it all.
 p.walls(oblong(15,-5,29,4),-4,5,0xfff4e0,2.8,4.4);p.slope(oblong(14.3,-5.7,29.7,4.7),5,oblong(19,-.6,25,-.4),8.4,0xc8693f);p.walls(oblong(9,-3,15,3),-4,3.6,0xfff4e0,3,3.6);p.lid(oblong(8.8,-3.2,15.2,3.2),3.7,0xc8693f,surface.roof);p.box(26,7.6,1.5,1.2,3,1.2,white,surface.plaster);
 for(const [x,z] of [[33,6],[36,1],[34,-5],[-15,8]])p.put('bud',x,3.4,z,1.2,5,1.2,0x3f6a3a,surface.tuft);
 for(const [a,b] of [[[-17,-13],[40,-13]],[[40,-13],[40,13]],[[-17,-13],[-17,13]]])p.box((a[0]+b[0])/2,-.6,(a[1]+b[1])/2,abs(b[0]-a[0])+.8,4,abs(b[1]-a[1])+.8,0xe9dcc4,surface.rock);
}
// Its two beams, to turn round the lamp: brightest in the middle and fading out.
function beams(long=420){
 const at=[],hue=[],n=12;
 for(const d of [-1,1])for(const up of [0,1])for(let i=0;i<n;i++)for(const s of [-1,1]){
  const p=(t,side)=>{const w=side*(1.4+t*long*.055);return [d*t*long,up?w:0,up?0:w]},c=(t,side)=>side?[0,0,0]:[1,.82,.52].map(x=>x*.42*(1-t)**1.8);
  for(const [t,side] of [[i/n,0],[(i+1)/n,0],[(i+1)/n,s],[(i+1)/n,s],[i/n,s],[i/n,0]]){at.push(...p(t,side));hue.push(...c(t,side))}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('color',new T.Float32BufferAttribute(hue,3));g.boundingSphere=new T.Sphere(V(),long);
 return g
}
// An old fort: walls with battlements between round towers, a keep and a flag.
function fort(p,w=64,d=40){
 const col=0xd8b98c,dark=0xbf9d74,low=-20;
 const wall=(x0,z0,x1,z1,h)=>{const long=Math.hypot(x1-x0,z1-z0),a=Math.atan2(-(z1-z0),x1-x0),n=Math.round(long/3.2);p.box((x0+x1)/2,(h+low)/2,(z0+z1)/2,long,h-low,2.6,col,surface.rock,a);p.box((x0+x1)/2,h-1.6,(z0+z1)/2,long,.5,3.2,dark,surface.rock,a);for(let i=0;i<n;i+=2){const t=(i+.5)/n;p.box(mix(x0,x1,t),h+.8,mix(z0,z1,t),long/n,1.6,2.6,col,surface.rock,a)}};
 wall(-w/2,0,w/2,0,11);wall(w/2,0,w/2,d,11);wall(w/2,d,-w/2,d,13);wall(-w/2,d,-w/2,0,11);
 const round=(x,z,r,h)=>{p.put('tube',x,(h+low)/2,z,r,h-low,r,col,surface.rock);p.put('drum',x,h-1.2,z,r+.7,1,r+.7,dark,surface.rock);for(let i=0;i<10;i++){const a=2*PI*i/10;p.box(x+(r+.2)*cos(a),h+.4,z+(r+.2)*sin(a),1.5,2.2,1.3,col,surface.rock,-a+PI/2)}p.lid(oval(x,z,r,r,12),h-.6,dark,surface.rock);p.box(x,h-6,z-r-.02,.9,2.6,.3,0xffca7a,lit)};
 for(const [x,z] of [[-w/2,0],[w/2,0],[w/2,d],[-w/2,d]])round(x,z,5.5,16);
 p.box(6,6,d*.6,20,40,16,col,surface.rock);p.slope(oblong(-5,d*.6-9,17,d*.6+9),26,oblong(-1,d*.6-.2,13,d*.6+.2),32,0xb95a38);for(let i=0;i<4;i++)p.box(-1+4.6*i,20,d*.6-8.1,1.2,3,.3,0xffca7a,lit);
 round(-15,d*.62,4.4,30);p.put('stem',-15,37,d*.62,.16,16,.16,white);for(let i=0;i<5;i++)p.face([-15+1.5*i,41+.25*sin(i),d*.62],[-13.5+1.5*i,41+.25*sin(i+1),d*.62],[-13.5+1.5*i,44.6+.25*sin(i+1),d*.62],[-15+1.5*i,44.6+.25*sin(i),d*.62],i%2?white:0x2f8fa8,surface.plain);
 for(let i=0;i<7;i++)p.box(-w/2+8+i*8,5.4,-1.4,.9,2.6,.3,0xffca7a,lit)
}
// A hot-air balloon in broad stripes, lit from inside: k picks the colours.
function balloon(p,k){
 const [a,b]=[[0xf2703f,0xffd27a],[0x2f9aa8,0xfff0cc],[0xd8406a,0xffc27a],[0x5a62b8,0xffb86a],[0xf2a83a,0xe0563a]][k%5],n=32,rows=14;
 const line=t=>{const y=17*t,r=t<.42?2+7.2*sin(t/.42*PI/2)**1.15:9.2*sqrt(max(0,1-((t-.42)/.58)**2.3));return [r,y+3]};
 for(let i=0;i<rows;i++){
  const [r,y]=line(i/rows),[r2,y2]=line((i+1)/rows),f=(r,y,j)=>{const w=r*(1+.045*sin(PI*(j%4)/4)),a=2*PI*j/n;return [w*cos(a),y,w*sin(a)]};
  // Eight gores that bulge between their ropes, and a band round the widest part.
  bulk=9;for(let j=0;j<n;j++)p.face(f(r2,y2,j),f(r2,y2,j+1),f(r,y,j+1),f(r,y,j),i===7||i===8?((j>>2)%2?b:a):(j>>2)%2?a:b,surface.sheer)
 }
 bulk=1/0;
 p.box(0,-.6,0,2.2,1.7,2.2,0x8a5a34,surface.wood);p.box(0,.35,0,2.5,.25,2.5,0x5a3a24);for(const x of [-1,1])for(const z of [-1,1])p.put('stem',x*1.35,1.7,z*1.35,.05,3,.05,0x3a3028);p.put('bud',0,2.3,0,.5,1,.5,0xffe7a0,lit)
}
// Feather flags beside the road, a frame for each: poles that stand, and cloth that
// waves, with slanted bands in two sets of colours.
function flags(places){
 plant(p=>{p.put('stem',0,2.6,0,.05,5.4,.05,0xe8e4da);p.box(0,.12,0,.5,.24,.5,0x3a3444)},places);
 for(const k of [0,1])plant(p=>{
  const n=9,bands=[[0x2a2140,0xe8604c,0xe8604c,0xfff6e8,0x2fa8b0,0xfff6e8,0xe8604c,0xe8604c,0xf2b84c],[0x2a2140,0x2fa8b0,0x2fa8b0,0xfff6e8,0xf2b84c,0xfff6e8,0x2fa8b0,0x2fa8b0,0xe8604c]][k];
  const f=(i,j)=>{const t=i/n,w=1.3*min(1,.62+t*1.1)*sqrt(max(0,1-max(0,(t-.6)/.4)**2));return [w*j/3,1.1+4.3*t+.24*w*(j/3)*(1-t),0]};
  for(let i=0;i<n;i++)for(let j=0;j<3;j++)p.face(f(i,j),f(i,j+1),f(i+1,j+1),f(i+1,j),bands[i],surface.plain)
 },places.filter((_,i)=>i%2===k),{k,key:'cloth',code:'transformed.z+=position.x*.16*sin(t*5.-position.x*3.2+position.y*1.3);'})
}
// Long pennants on striped poles beside the road, a frame for each, their tips to +x.
function pennants(places){
 plant(p=>{p.put('post',0,3,0,.055,6,.055,0xf6efe0,surface.smooth);p.put('ball',0,6.05,0,.1,.1,.1,gold,surface.smooth);for(const j of [0,1,2])p.put('drum',0,.55+.5*j,0,.13,.24,.13,j%2?0xffffff:0xe8412e,surface.smooth)},places);
 for(const k of [0,1])plant(p=>{
  const n=14,cols=[[0x179ba8,0xfff6e8],[0xff6633,0xfff6e8]][k],f=(i,j)=>{const t=i/n;return [3.7*t,5.75-.25*t-(1.35*(1-t)+.1)*j/3,.22*t*sin(5*t)]};
  for(let i=0;i<n;i++)for(let j=0;j<3;j++)p.face(f(i,j),f(i,j+1),f(i+1,j+1),f(i+1,j),cols[+(j===1)],surface.smooth)
 },places.filter((_,i)=>i%2===k),{k,key:'pennant',code:'transformed.z+=position.x*.13*sin(t*6.-position.x*2.4+position.y*.8);transformed.y-=position.x*.05*(1.+sin(t*1.7));'})
}
// The great wheel, its hub at the origin, turning in the plane of x and y.
const wheelSize=38;
function wheel(p){
 const R=wheelSize,n=30,ring=(r,z,w,col,made)=>{for(let i=0;i<60;i++){const [a,b]=[i,i+1].map(j=>2*PI*j/60),f=(t,k)=>[k*cos(t),k*sin(t),z];p.face(f(a,r-w),f(b,r-w),f(b,r+w),f(a,r+w),Array.isArray(col)?col[i%col.length]:col,made)}};
 for(const s of [-1,1]){ring(R,s*1.5,.28,0xf7f4ee);ring(R*.86,s*1.3,.18,0xf7f4ee);ring(R+.1,s*1.72,.17,[0xff8d6a,0xffd48a,0x7fe0e8],lit)}
 for(let i=0;i<n;i++){
  const a=2*PI*i/n,c=cos(a),d=sin(a);
  for(const s of [-1,1])p.box(R*.5*c,R*.5*d,s*(.9+.3),R,.11,.11,0xf7f4ee,surface.plain,0,0,a);
  p.box(R*c,R*d,0,.2,.2,3,0xf7f4ee);p.box(R*.86*c,R*.86*d,0,.14,.14,2.6,0xf7f4ee);
  // Round cabins, so they stay upright by themselves.
  p.put('ball',(R+2)*c,(R+2)*d,0,1.55,1.55,1.5,[0xf7f4ee,0xf08a6c,0x5fb7b4][i%3]);p.put('ball',(R+2)*c,(R+2)*d,0,1.4,1.4,1.7,0xa8d4de);
  if(i%2)p.box(R*.62*c,R*.62*d,1.45,R*.42,.12,.08,i%4===1?0xffd48a:0x7fe0e8,lit,0,0,a)
 }
 p.put('drum',0,0,0,2.2,4.4,2.2,0xf08a6c,surface.plain,0,PI/2)
}
// Its legs, from the ground at y=0.
function wheelLegs(p){
 const h=wheelSize+7;for(const s of [-1,1])for(const x of [-1,1]){const long=Math.hypot(h,17);p.box(x*8.5,h/2,s*4,1.1,long,1.1,0xf7f4ee,surface.plain,0,0,x*Math.atan(17/h))}
 for(const s of [-1,1])p.box(0,.9,s*4,24,1.8,3,white,surface.plaster);p.box(0,2.3,-7,26,.4,6,0xe07a5a);for(let i=0;i<9;i++)p.awning(-12+3*i,3.8,-6,2.6,i%2?0x2f8fa8:0xe07a5a,2);p.box(0,1.9,-5,26,3.8,2.4,white,surface.plaster)
}
// The meshes of a model that is drawn many times: one per material.
const cast=(make,k=0)=>{
 const were=buffers;buffers=new Map();make(pen(new T.Matrix4(),k),k);
 const list=[...buffers].map(([m,b])=>[m,sorted(b,m)]);
 buffers=were;return list
};
// Its own copies of the materials: one that draws both plain and instanced
// meshes changes shader programs every frame.
const own=new Map();
function many(m,key='',code=''){
 const id=key+(m===solid?'solid':'lit');
 if(!own.has(id)){
  const base=lasting.get(m);
  own.set(id,moving(Object.assign(base.clone(),{onBeforeCompile:base.onBeforeCompile,customProgramCacheKey:base.customProgramCacheKey}),'many'+key,code))
 }
 return own.get(id)
}
// Puts a model at each of the places, a matrix each, in the landmark being built.
// `code` moves it (see moving() in scenery.js), then without a shadow, which would
// stand still; `reach` is how far; detail leaves it out on LOW, and `small` out of the mirrors. A `tree`
// is drawn in full up close only, in a colour of `tints` each (forest.js). Not for models with a facade.
function plant(make,places,{k=0,key,code,detail,small=detail,reach=0,tree,tints}={}){
 if(!places.length)return;
 if(tree)forest.plant(make,places,{k,tints,detail});
 for(const [m,g] of cast(make,k)){
  if(tree&&m===solid)continue;
  const o=new T.InstancedMesh(g,many(m,key,code),places.length);
  places.forEach((p,i)=>o.setMatrixAt(i,p));
  o.castShadow=m!==lit&&!code;if(small)o.layers.set(SMALL);o.userData={detail,grown:max(...places.map(p=>p.getMaxScaleOnAxis()))};o.computeBoundingSphere();o.boundingSphere.radius+=reach;group.add(o)
 }
}
return {dice,pick,pen,sculpture,stand,grown,oblong,oval,rounded,palace,deco,flats,tower,sail,casino,fountain,villa,palm,yacht,sloop,parasol,tub,cypress,bench,column,person,passer,garland,fireworks,cottage,pot,trimming,church,mill,sails,skiff,pine,drape,lemon,clipper,arches,lighthouse,lampAt,beams,fort,balloon,fires,flags,pennants,wheel,wheelLegs,wheelSize,plant,cast}
})();
