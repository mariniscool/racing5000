'use strict';
// What people carved and built in Red Canyon: the kings, the city in its walls, the
// market, the oasis and the ruins in the sand. Models draw with the pen of
// props-azure.js; what stands across the road has x to its left and its front at the
// player.
const ruins=(()=>{
const {dice}=azure;
const sand=[0xf0c698,0xe4b282,0xf8d8b0,0xd8a070],shade=0xa86848,gold=0xe8b84c,dark=0x3a221c,fire=0xffa640,teal=0x2f9a98;
const cloths=[0xc8322c,0x1f8f94,0xe8a02c,0xf2e4c8,0x7a3f8a,0xd8582c];
// A skin round rings of [y, half width, half depth, x, z], n corners each; folds(j, i)
// makes corners stand out.
function loft(p,rings,n,col,made=surface.sandstone,folds=()=>1){
 const at=(i,j)=>{const [y,w,d,x=0,z=0]=rings[i],a=2*PI*((j%n)+.5)/n,f=folds(j%n,i);return [x+w*f*sin(a),y,z-d*f*cos(a)]};
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++)p.face(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j),typeof col==='function'?col(i,j):col,made)
}
// A limb from a to b, r thick at the one end and q at the other.
function limb(p,a,b,r,q,col,made=surface.sandstone){
 const d=V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),u=V(d.y,-d.x,.01).cross(d).normalize(),v=d.clone().cross(u);
 const at=(o,r,j)=>{const c=r*cos(j*PI/3),s=r*sin(j*PI/3);return [o[0]+u.x*c+v.x*s,o[1]+u.y*c+v.y*s,o[2]+u.z*c+v.z*s]};
 for(let j=0;j<6;j++)p.face(at(a,r,j),at(a,r,j+1),at(b,q,j+1),at(b,q,j),col,made)
}
// The head of a king on its neck at y, some 9 m high with the crown; it looks at -z.
function bust(p,y,c=sand){
 loft(p,[[y-.6,1.7,1.7],[y+1,1.7,1.7,0,-.1],[y+1.6,2.1,2.3,0,-.3],[y+3.4,2.45,2.7,0,-.2],[y+5.2,2.45,2.7],[y+6.4,2.1,2.3]],10,(i,j)=>c[(i+j)%2]);
 p.box(0,y+4.35,-2.75,3.7,.5,.8,c[3],surface.sandstone);p.box(0,y+3.5,-3.05,.62,1.7,.9,c[2],surface.sandstone,0,-.18);p.box(0,y+2.1,-2.75,1.5,.26,.4,shade,surface.sandstone);
 for(const d of [-1,1]){p.box(d*1.02,y+3.75,-2.62,.95,.5,.3,dark,surface.sandstone);p.box(d*1.35,y+2.9,-2.4,.9,.9,.5,c[2],surface.sandstone);p.box(d*2.5,y+3.4,.1,.4,1.5,1,c[3],surface.sandstone);loft(p,[[y+5.6,.5,1.9,d*2.55,.7],[y+2,.75,1.8,d*2.75,1],[y-1.8,.9,1.2,d*2.6,.6]],6,c[3])}
 // The beard in braids, and the crown.
 for(let i=-2;i<3;i++)loft(p,[[y+1.9,.42,.5,i*.72,-2.3],[y-.4+.35*abs(i),.36,.42,i*.6,-2.7],[y-2.3+.8*abs(i),.1,.12,i*.45,-2.8]],5,c[(i+4)%2+2]);
 loft(p,[[y+5.3,2.75,3],[y+5.5,2.95,3.2],[y+6.7,2.9,3.15],[y+6.9,2.6,2.9]],12,gold,surface.plain);
 for(let j=0;j<12;j++){const a=2*PI*j/12,h=j%3?1.3:2.4;p.put('cone',2.75*sin(a),y+6.8+h/2,-3*cos(a),.55,h,.55,gold,surface.plain)}
 p.put('dot',0,y+6.1,-3.3,.5,.62,.3,0x46e0d8,lit)
}
// A king of stone, some 43 m high with his plinth, who leans on his sword.
function king(p,k){
 const c=k%2?[sand[1],sand[0],sand[3],sand[2]]:sand;
 for(const [y,h,w,d] of [[1,14,17,14],[8.4,1.2,18.4,15.4],[9.8,1.8,14.6,11.6]])p.box(0,y,0,w,h,d,sand[3],surface.sandstone);
 for(let i=0;i<5;i++)p.box((i-2)*3,3.5,-7.15,1.9,4.6,.5,[shade,sand[2]][i%2],surface.sandstone);
 const folds=j=>1+(j%2?.07:-.05);
 loft(p,[[10.5,6.1,4.9],[13,5.5,4.4],[19,4.9,3.9],[25,4.2,3.3]],18,(i,j)=>c[j%3],surface.sandstone,folds);
 for(const d of [-1,1])p.box(d*2,11.5,-4.9,2.1,1.5,2.6,c[3],surface.sandstone);
 loft(p,[[24.6,4.5,3.6],[24.9,4.7,3.8],[26.2,4.6,3.7],[26.4,4.3,3.4]],14,gold,surface.plain);
 loft(p,[[26.2,4.2,3.2],[29.5,5,3.5],[32.6,5.7,3.4],[34.2,4.6,2.9],[35,2,2]],12,(i,j)=>c[(i+j)%3]);
 // The cloak, open in front, and plates on the shoulders.
 const cloak=[[33.8,5.5,1.8],[26,6.3,3.4],[17,7,4.4],[10.8,7.9,5.4]];for(let i=0;i<3;i++)for(let j=0;j<8;j++){const at=(i,j)=>{const [y,w,d]=cloak[i],a=PI*(j/8*1.24-.12),f=j%2?1.05:.95;return [w*f*cos(a),y,d*f*sin(a)+.3]};p.face(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j),[c[3],shade][j%2],surface.sandstone)}
 for(const d of [-1,1]){
  for(let i=0;i<3;i++)p.put('bud',d*(5.4+.5*i),33.6-1.15*i,0,2.5-.25*i,1.1,2.7-.2*i,i?c[i]:gold,i?surface.sandstone:surface.plain,i);
  limb(p,[d*6,32,-.2],[d*6.5,26.4,-1.6],1.65,1.35,c[1]);limb(p,[d*6.5,26.6,-1.5],[d*.9,25.3,-5.6],1.4,.95,c[0]);limb(p,[d*4.2,26.1,-3],[d*2,25.6,-4.8],1.5,1.25,gold,surface.plain);p.put('bud',d*.7,25.4,-5.8,1.15,1.1,1.1,c[2],surface.sandstone)
 }
 // The sword stands before him.
 p.box(0,26.4,-5.9,.8,3.6,.8,shade,surface.sandstone);p.put('bud',0,28.6,-5.9,.9,.9,.9,gold,surface.plain);p.box(0,24.3,-5.9,6.2,.9,1.1,gold,surface.plain);loft(p,[[24,1.05,.42,0,-5.9],[13,.95,.36,0,-5.9],[10.4,.1,.1,0,-5.9]],4,(i,j)=>[0xb8a898,0xd8c8b4][j%2],surface.plain);
 bust(p,35)
}
// A bowl of fire on a pillar, and its flames, which dance in the shader of the world.
function brazier(p){p.put('post',0,.4,0,.62,.8,.62,sand[3],surface.sandstone);p.put('post',0,1.8,0,.32,2.4,.32,sand[1],surface.sandstone);p.put('cone',0,3.1,0,1,1.1,1,0x5a3a2a,surface.plain,0,PI);p.put('drum',0,3.6,0,1.02,.16,1.02,gold)}
const flame=p=>azure.fire(p,0,1.25);
// A front carved in the cliff, w wide and h high; tone(y) is the colour of the rock at
// that height. k picks its kind: 0 a tomb of kings with a round temple on top, 1 a
// palace with galleries, 2 a front with stairs up to heaven.
function front(p,k,w,h,tone){
 const v=k%3,a=h*(v===1?.36:.52),n=v===1?7:6,col=sand[2],trim=sand[0],deep=1.7;
 // The rock it is carved from, in its own layers, with a frame round the front.
 for(let y=-14;y<h+5;y+=3.1){const over=y>h-1,g=2.4*dice(floor(y),k);p.box(0,y+1.55,6+(over?-1.6:0),w+7+g,3.15,10+(over?3.2:0),tone(y+1.5),surface.sandstone);if(!over)for(const d of [-1,1])p.box(d*(w/2+2.6+g/4),y+1.55,-.5,3.6+g/2,3.15,4.4+g*.6,tone(y+1.5),surface.sandstone)}
 for(let i=0;i<4;i++)p.box(0,.25+.45*i,-4.6+.8*i,w*.74-1.2*i,.5,1.6,trim,surface.sandstone);
 p.box(0,.9,-.2,w,1.8,3.8,sand[3],surface.sandstone);
 const pillar=(x,y,h,r,z)=>{p.put('drum',x,y+.3,z,r*1.45,.6,r*1.45,trim,surface.sandstone);p.put('tube',x,y+h/2,z,r,h,r,col,surface.sandstone);p.put('cone',x,y+h-.6,z,r*1.7,1.5,r*1.7,trim,surface.sandstone,0,PI);p.box(x,y+h+.1,z,r*3.2,.5,r*3.2,trim,surface.sandstone)};
 const beam=(y,h,w,z=-1.3)=>{p.box(0,y+h/2,z+1.2,w,h,2.6,trim,surface.sandstone);p.box(0,y+h+.2,z+1,w+1,.45,3.6,col,surface.sandstone);for(let x=-w/2+1;x<w/2;x+=1.9)p.box(x,y+h*.5,z-.2,.8,h*.55,.3,sand[3],surface.sandstone)};
 // A door or window, dark at its edge with light deep inside.
 const door=(x,y,w,h,light=fire)=>{p.box(x,y+h/2,.86,w+1,h+.6,.5,col,surface.sandstone);p.box(x,y+h/2,.56,w,h,.2,dark,surface.plain);p.box(x,y+h*.44,.44,w*.72,h*.84,.1,light,lit);p.box(x,y+h+.7,.5,w+1.8,.5,1,trim,surface.sandstone)};
 for(let i=0;i<n;i++)pillar((i/(n-1)-.5)*w*.86,1.8,a-3,.82,-deep);
 door(0,1.8,w*.14,a*.62);for(const d of [-1,1])for(let i=1;i<=(n>6?2:1);i++)door(d*w*(n>6?.215*i-.072:.26),2.6,1.7,a*.34,0xff9a48);
 beam(a-.6,1.7,w*.96);
 if(v===0){
  // Half gables with a round temple between them.
  const y=a+1.6,t=h-a-2,r=w*.13;for(const d of [-1,1]){for(const x of [.25,.44])pillar(d*w*x,y,t*.42,.55,-1.1);p.box(d*w*.345,y+t*.52,-.2,w*.27,1.2,2.6,trim,surface.sandstone);for(const z of [-1.6])p.face([d*w*.2,y+t*.6,z],[d*w*.49,y+t*.6,z],[d*w*.2,y+t*.86,z],[d*w*.2,y+t*.86,z],col,surface.sandstone);p.face([d*w*.49,y+t*.6,-1.6],[d*w*.49,y+t*.6,1],[d*w*.2,y+t*.86,1],[d*w*.2,y+t*.86,-1.6],trim,surface.sandstone);door(d*w*.345,y+.4,1.5,t*.28,0xff9a48)}
  p.put('drum',0,y+t*.24,-.4,r*.74,t*.48,r*.74,col,surface.sandstone);for(let i=0;i<5;i++){const b=PI*(i/4);pillar(-r*cos(b),y,t*.44,.45,-.4-r*sin(b))}p.put('drum',0,y+t*.54,-.4,r*1.25,t*.08,r*1.25,trim,surface.sandstone);p.put('cone',0,y+t*.75,-.4,r*1.25,t*.36,r*1.25,col,surface.sandstone);p.put('ball',0,y+t*.99,-.4,.9,1.3,.9,gold)
 }else if(v===1){
  // Two galleries of lit arches.
  for(const f of [0,1]){const y=a+1.6+f*(h-a-3)/2,t=(h-a-3)/2-1.5;for(let i=0;i<8;i++)pillar((i/7-.5)*w*.9,y,t-.6,.42,-1.2);for(let i=0;i<7;i++){const x=(i-3)*w*.9/7;door(x,y+.3,w*.055,t*.6,dice(i,k+f)<.7?0xffa850:0x6a3a24)}beam(y+t-.2,1,w*.95)}
 }else{
  for(let i=0;i<5;i++)for(const d of [-1,1]){const y=a+1.6+i*(h-a-3)/5,x=w*(.47-.085*i);p.box(d*x/2,y+(h-a-3)/10,.6-.1*i,x,(h-a-3)/5,2.2,i%2?col:trim,surface.sandstone)}
  for(const [x,y,f] of [[0,.3,1.5],[-w*.2,.12,1],[w*.2,.12,1]])door(x,a+2+y*(h-a),1.5*f,3*f,0xffb860);p.put('ball',0,h-.4,-.4,1.2,1.2,1.2,0x46e0d8,lit)
 }
}
// Houses of clay on a ledge, one on the other, with ladders and lights.
function pueblo(p,k){
 const list=[[0,0,9],[-8,1,7],[8.4,-.6,7.4],[1,5,7.4],[-6.4,5.4,5.6],[7,4.6,5.4],[2.4,9.6,5]];
 list.forEach(([x,y,w],i)=>{
  if(dice(k,i)<.12&&i>3)return;const h=5.2,c=[0xe0a878,0xd29262,0xecc094][floor(3*dice(k,i+9))],z=(i>2?3:0)+(i===6?3:0)+1.4*dice(k,i+3);
  p.box(x,y+h/2-(i<3?2:0),z+4,w,h+(i<3?4:0),8,c,surface.plaster);p.box(x,y+h+.1,z+4,w+.3,.5,8.3,0xc88456,surface.plaster);for(let j=-1;j<2;j++)p.box(x+j*w*.3,y+h-.7,z-.25,.24,.24,.9,0x6a4830,surface.wood);
  const door=dice(k,i+20)<.5;p.box(x-w*.2,y+(door?1.4:2.6),z-.05,1.2,door?2.6:1.3,.2,0x33201a);p.box(x-w*.2,y+(door?1.3:2.6),z-.12,.8,door?2.1:.9,.14,0xffb055,lit);if(dice(k,i+30)<.75)p.box(x+w*.25,y+2.8,z-.08,1,1.1,.2,0xffc070,lit);
  if(i===0||i===4)for(const e of [-.35,.35])p.box(x+w*.32+e,y+2.8,z-.9,.12,6.6,.12,0x7a5a3a,surface.wood,0,.16);if(i===0||i===4)for(let j=0;j<7;j++)p.box(x+w*.32,y+.4+j*.8,z-1.25+.13*j,.7,.1,.1,0x7a5a3a,surface.wood);
  if(dice(k,i+40)<.4)p.awning(x+w*.1,y+h-1.2,z,w*.5,cloths[(k+i)%6],2)
 })
}
// A sail of cloth across the street between two walls, w metres to each side.
function canopy(p,k,w,y){
 const col=cloths[k%6],n=8,tilt=3*(dice(k,1)-.5),at=(i,z)=>{const t=i/n*2-1;return [t*w,y+tilt*t-2.6*(1-t*t)-.4*abs(z),z*(1-.24*(1-t*t))]};
 for(let i=0;i<n;i++)for(const [a,b] of [[-3.4,0],[0,3.4]])p.face(at(i,a),at(i+1,a),at(i+1,b),at(i,b),i%2?col:cloths[(k*2+3)%6===k%6?3:(k*2+3)%6],surface.plain);
 for(const i of [2,4,6]){const [x,h]=at(i,-3.2);p.box(x,h-.7,-2.6,.06,1.2,.06,dark);p.put('drum',x,h-1.5,-2.6,.36,.55,.36,0xffc060,lit)}
}
// A bridge for walkers from wall to wall, on an arch.
function footbridge(p,w,k){
 const n=12,col=sand[k%4],arc=x=>-1.2-7*(abs(x)/w)**2.2;
 for(let i=0;i<n;i++){const a=(i/n*2-1)*w,b=((i+1)/n*2-1)*w;for(const z of [-2.2,2.2])p.face([a,arc(a),z],[b,arc(b),z],[b,.2,z],[a,.2,z],i%2?col:sand[(k+1)%4],surface.sandstone);p.face([a,arc(a),-2.2],[b,arc(b),-2.2],[b,arc(b),2.2],[a,arc(a),2.2],shade,surface.sandstone)}
 p.box(0,.3,0,2*w,.4,5,sand[2],surface.sandstone);for(const z of [-2.2,2.2]){p.box(0,1.5,z,2*w,.25,.5,sand[0],surface.sandstone);for(let x=-w+1;x<w;x+=2)p.box(x,.9,z,.35,1.1,.35,sand[1],surface.sandstone)}
}
// A stall of the market: carpets, jars or fruit under an awning. Its front is at z=0.
function stall(p,k){
 const col=cloths[k%6];for(const x of [-2.2,2.2])for(const z of [-.4,2.2])p.box(x,1.5,z,.14,3,.14,0x7a5a3a,surface.wood);
 p.awning(0,3.5,2.3,5,col,3);p.box(0,.5,.8,4.2,1,1.5,0x8a6242,surface.wood);
 for(let i=0;i<9;i++){const x=-1.8+.45*i;k%3?p.put('dot',x,1.12+.1*(i%2),.5+.5*dice(k,i),.24,.24,.24,[0xf2942c,0xd8402c,0xf2d04a,0x7faa3a][(k+floor(i/3))%4]):p.put('ball',x*.95,1.4,.8,.22,.42,.22,[teal,0xc06a3c,0xe8d8b8][i%3])}
 for(const d of [-1,1])p.box(d*1.3,1.7,2.35,1.7,2.6,.08,cloths[(k+(d>0?2:4))%6]),p.box(d*1.3,1.7,2.28,.9,1.8,.06,cloths[(k+1+(d>0?2:0))%6]);
 p.put('ball',-2.9,.55,.2,.5,.7,.5,0xb8643c);p.put('drum',2.95,.45,.3,.55,.9,.55,0xa87a4a,surface.wood)
}
// A tent of the nomads, open in front.
function tent(p,k){
 const c=[cloths[k%6],0xf2e4c8],w=5,h=3.9,d=6.4,n=8;
 for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,at=(t,z)=>{const x=(t*2-1)*w;return [x,h*(1-abs(t*2-1)**1.5)+(abs(t*2-1)>.98?0:.5),z]};for(const [z,e] of [[-.6,d/2],[d/2,d+.4]])p.face(at(a,z),at(b,z),at(b,e),at(a,e),c[i%2],surface.plain);p.face([at(a,d)[0],0,d],[at(b,d)[0],0,d],at(b,d),at(a,d),0x7a3a2c,surface.plain)}
 p.box(0,.12,2.4,7,.12,5.4,cloths[(k+1)%6]);p.box(0,.2,2.4,4.6,.08,3.6,cloths[(k+3)%6]);for(const x of [-2.6,2.6])p.put('bud',x,.45,3.6,.9,.4,.6,cloths[(k+2)%6]);
 p.put('stem',0,2.4,-.4,.1,4.8,.1,0x7a5a3a,surface.wood);p.put('drum',0,3.2,-.7,.26,.4,.26,0xffc060,lit);p.put('dot',0,4.9,-.4,.24,.36,.24,gold)
}
// A camel; k=1 lies down.
function camel(p,k){
 const c=[0xc89a62,0xb88850][k%2],lies=k===1,y=lies?-1.25:0,f=surface.leaf;
 p.put('ball',0,2.15+y,0,1.25,.68,.62,c);p.put('bud',0,2.85+y,0,.62,.72,.46,c);p.put('bud',0,2.55+y,0,.8,.5,.72,cloths[k%6]);
 limb(p,[1.05,2.2+y,0],[1.75,1.95+y,0],.34,.24,c,f);limb(p,[1.7,1.9+y,0],[2.1,3.2+y,0],.25,.17,c,f);p.put('bud',2.35,3.3+y,0,.46,.22,.2,c);for(const z of [-.13,.13])p.put('dot',2.1,3.55+y,z,.06,.13,.06,c);
 if(lies)for(const x of [-.8,.8])for(const z of [-.5,.5])p.box(x,.2,z,1,.3,.24,c);else for(const x of [-.75,.75])for(const z of [-.32,.32]){p.box(x,1.25,z,.24,1.1,.24,c);p.box(x,.4,z,.16,.85,.16,c);p.box(x+.04,.05,z,.28,.14,.24,0x8a6238)}
 limb(p,[-1.2,2.2+y,0],[-1.45,1.3+y,0],.08,.05,0x8a6238,f)
}
// An obelisk with signs that glow, and a pillar that broke.
function obelisk(p,k){p.box(0,.6,0,4.4,2.4,4.4,sand[3],surface.sandstone);loft(p,[[1.6,2.1,2.1],[17,1.45,1.45],[19.4,.05,.05]],4,(i,j)=>i?gold:sand[(j+k)%2],surface.sandstone);for(let i=0;i<6;i++)p.box(0,3.6+2.1*i,-1.42+.045*i,.9-.3*(i%2),.8+.4*dice(k,i),.12,0xffb860,lit)}
function pillar(p,k){const h=[13,7,4.5,13][k%4];p.box(0,.2,0,4,1.6,4,sand[3],surface.sandstone);loft(p,[[.9,1.55,1.55],[h,1.35,1.35]],12,(i,j)=>sand[j%2],surface.sandstone);if(h>9){p.put('cone',0,h+.5,0,2.3,2,2.3,sand[0],surface.sandstone,0,PI);p.box(0,h+1.6,0,4.4,.7,4.4,sand[2],surface.sandstone)}else{for(let i=0;i<5;i++)p.put('bud',.9*cos(i*1.3),h,.9*sin(i*1.3),.7,.5+.7*dice(k,i),.7,sand[i%4],surface.sandstone,i);p.put('drum',4.2,.7,1.5,1.35,3.4,1.35,sand[1],surface.sandstone,.6,PI/2)}}
// The hand of a fallen king, that reaches out of the sand; some 5 m high.
function hand(p){
 loft(p,[[-2,1.5,1.1],[.6,1.4,1],[1.8,1.8,.95],[3.2,1.95,.8]],8,(i,j)=>sand[(i+j)%2]);loft(p,[[-.3,1.6,1.2],[.5,1.6,1.2]],10,gold,surface.plain);
 [[-1.35,2.2],[-.45,2.7],[.45,2.5],[1.3,1.9]].forEach(([x,h],i)=>{limb(p,[x,3,0],[x*1.12,3+h*.55,-.25],.46,.42,sand[i%2]);limb(p,[x*1.12,3+h*.55,-.25],[x*1.15,3+h,-1-.2*i],.42,.28,sand[(i+1)%2])});
 limb(p,[1.6,1.4,0],[2.7,2.7,-.5],.55,.45,sand[0]);limb(p,[2.7,2.7,-.5],[2.9,3.8,-1],.45,.3,sand[1])
}
// A temple of steps, some 60 m wide and 44 high, with fire at the corners and a stair
// up its front.
function ziggurat(p){
 for(let i=0;i<5;i++){const w=60-10.6*i,h=8,y=i*h;p.box(0,y+h/2-(i?0:3),30,w,h+(i?0:6),w,[sand[1],sand[3]][i%2],surface.sandstone);p.box(0,y+h-.5,30,w+1.2,1,w+1.2,sand[2],surface.sandstone);for(let x=-w/2+2.5;x<w/2;x+=4.4)if(abs(x)>5)p.box(x,y+h*.45,30-w/2-.05,1.7,h*.55,.5,dice(x,i)<.45?0xff9a40:shade,dice(x,i)<.45?lit:surface.sandstone)}
 for(let i=0;i<32;i++)p.box(0,i*1.25+.6,-1.4+i*.83,7.4,1.3,2.2,i%2?sand[0]:sand[2],surface.sandstone);for(const d of [-1,1])for(let i=0;i<8;i++)p.box(d*4.6,i*5+3,-1+i*3.32,1.6,5.4,4.6,sand[3],surface.sandstone);
 p.box(0,45,30,13,10,13,sand[0],surface.sandstone);p.box(0,50.4,30,15,1.2,15,gold,surface.plain);p.box(0,44,23.4,4.4,7.4,.4,0xffb458,lit);for(const d of [-1,1]){p.put('tube',d*4.4,45,22,.9,9.6,.9,sand[2],surface.sandstone)}p.put('cone',0,54,30,6,6.4,6,sand[2],surface.sandstone);p.put('ball',0,58,30,1.5,1.5,1.5,0x46e0d8,lit)
}
return {loft,bust,king,brazier,flame,front,pueblo,canopy,footbridge,stall,tent,camel,obelisk,pillar,hand,ziggurat,cloths}
})();
