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
function loft(p,rings,n,col,made=surface.carved,folds=()=>1){
 const at=(i,j)=>{const [y,w,d,x=0,z=0]=rings[i],a=2*PI*((j%n)+.5)/n,f=folds(j%n,i);return [x+w*f*sin(a),y,z-d*f*cos(a)]};
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++)p.face(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j),typeof col==='function'?col(i,j):col,made)
}
// The head of a king with his chin at y, some 8 m high with the crown; it looks at -z.
const bust=(p,y,c=[sand[1],gold])=>p.sculpt('bust',c,surface.carved,y);
// A king of stone, some 43 m high with his plinth, who leans on his sword (sculptures.js).
function king(p,k){
 const c=k%2?sand[1]:sand[0];
 for(const [y,h,w,d] of [[1,14,17,14],[8.4,1.2,18.4,15.4],[9.8,1.8,14.6,12.6]])p.box(0,y,0,w,h,d,sand[3],h>9?surface.ashlar:surface.concrete);
 // Tall panels in relief on the three sides that show, between a foot and a band.
 for(let i=0;i<5;i++)p.box((i-2)*3,3.5,-7.15,1.9,4.6,.5,[shade,sand[1]][i%2],surface.concrete);
 for(const d of [-1,1]){for(let i=0;i<4;i++)p.box(d*8.6,3.5,(i-1.5)*3.1,.5,4.6,1.9,[shade,sand[1]][i%2],surface.concrete);for(const [y,h] of [[.7,.9],[6.6,.5]])p.box(d*8.7,y,0,.6,h,13.4,sand[1],surface.concrete)}
 p.sculpt('king',[c,gold,0xc8bcb0,[0xb87858,0xc89068][k%2]],[surface.carved,surface.smooth,surface.smooth,surface.carved],10.6);bust(p,35.2,[c,gold])
}
// A bowl for a fire on a pillar.
function brazier(p){p.put('post',0,.4,0,.62,.8,.62,sand[3],surface.carved);p.put('post',0,1.8,0,.32,2.4,.32,sand[1],surface.carved);p.put('cone',0,3.1,0,1,1.1,1,0x5a3a2a,surface.plain,0,PI);p.put('drum',0,3.6,0,1.02,.16,1.02,gold)}
// A front carved in the cliff, w wide and h high; tone(y) is the colour of the rock at
// that height. k picks its kind: 0 a tomb of kings with a round temple on top, 1 a
// palace with galleries, 2 a front with stairs up to heaven.
function front(p,k,w,h,tone){
 const v=k%3,a=h*(v===1?.36:.52),n=v===1?7:6,deep=1.7,cut=surface.concrete,round=surface.carved,
  hue=c=>new T.Color(tone(h*.4)).lerp(new T.Color(c),.62),col=hue(sand[2]),trim=hue(sand[0]),foot=hue(sand[3]);
 // The rock it is carved from, in its own layers, with a frame round the front.
 for(let y=-14;y<h+5;y+=3.1){const over=y>h-1,g=2.4*dice(floor(y),k);p.box(0,y+1.55,6+(over?-1.6:0),w+7+g,3.15,10+(over?3.2:0),tone(y+1.5),surface.sandstone);if(!over)for(const d of [-1,1])p.box(d*(w/2+2.6+g/4),y+1.55,-.5,3.6+g/2,3.15,4.4+g*.6,tone(y+1.5),surface.sandstone)}
 for(let i=0;i<4;i++)p.box(0,.25+.45*i,-4.6+.8*i,w*.74-1.2*i,.5,1.6,trim,cut);
 p.box(0,.9,-.2,w,1.8,3.8,foot,cut);
 const pillar=(x,y,h,r,z)=>{p.put('drum',x,y+.3,z,r*1.45,.6,r*1.45,trim,round);p.put('tube',x,y+h/2,z,r,h,r,col,round);p.put('cone',x,y+h-.6,z,r*1.7,1.5,r*1.7,trim,round,0,PI);p.box(x,y+h+.1,z,r*3.2,.5,r*3.2,trim,cut)};
 const beam=(y,h,w,z=-1.3)=>{p.box(0,y+h/2,z+1.2,w,h,2.6,trim,cut);p.box(0,y+h+.2,z+1,w+1,.45,3.6,col,cut);for(let x=-w/2+1;x<w/2;x+=1.9)p.box(x,y+h*.5,z-.2,.8,h*.55,.3,foot,cut)};
 // A door or window, with a fire deep inside.
 const door=(x,y,w,h)=>{p.box(x,y+h/2,.86,w+1,h+.6,.5,col,cut);p.opening(glazed(22,hue(sand[1])),abs(floor(x*7+y)),[x-w/2,.55],[x+w/2,.55],y,y+h);for(const d of [-1,1])p.box(x+d*(w/2+.18),y+h/2,.42,.36,h,.5,trim,cut);p.box(x,y+h+.7,.5,w+1.8,.5,1,trim,cut)};
 for(let i=0;i<n;i++)pillar((i/(n-1)-.5)*w*.86,1.8,a-3,.82,-deep);
 door(0,1.8,w*.14,a*.62);for(const d of [-1,1])for(let i=1;i<=(n>6?2:1);i++)door(d*w*(n>6?.215*i-.072:.26),2.6,1.7,a*.34);
 beam(a-.6,1.7,w*.96);
 if(v===0){
  // Half gables with a round temple between them.
  const y=a+1.6,t=h-a-2,r=w*.13;for(const d of [-1,1]){for(const x of [.25,.44])pillar(d*w*x,y,t*.42,.55,-1.1);p.box(d*w*.345,y+t*.52,-.2,w*.27,1.2,2.6,trim,cut);for(const z of [-1.6])p.face([d*w*.2,y+t*.6,z],[d*w*.49,y+t*.6,z],[d*w*.2,y+t*.86,z],[d*w*.2,y+t*.86,z],col,cut);p.face([d*w*.49,y+t*.6,-1.6],[d*w*.49,y+t*.6,1],[d*w*.2,y+t*.86,1],[d*w*.2,y+t*.86,-1.6],trim,cut);door(d*w*.345,y+.4,1.5,t*.28)}
  p.put('drum',0,y+t*.24,-.4,r*.74,t*.48,r*.74,col,round);for(let i=0;i<5;i++){const b=PI*(i/4);pillar(-r*cos(b),y,t*.44,.45,-.4-r*sin(b))}p.put('drum',0,y+t*.54,-.4,r*1.25,t*.08,r*1.25,trim,round);p.put('cone',0,y+t*.75,-.4,r*1.25,t*.36,r*1.25,col,round);p.put('ball',0,y+t*.99,-.4,.9,1.3,.9,gold)
 }else if(v===1){
  // Two galleries of lit arches.
  for(const f of [0,1]){const y=a+1.6+f*(h-a-3)/2,t=(h-a-3)/2-1.5;for(let i=0;i<8;i++)pillar((i/7-.5)*w*.9,y,t-.6,.42,-1.2);for(let i=0;i<7;i++){const x=(i-3)*w*.9/7;door(x,y+.3,w*.055,t*.6)}beam(y+t-.2,1,w*.95)}
 }else{
  for(let i=0;i<5;i++)for(const d of [-1,1]){const y=a+1.6+i*(h-a-3)/5,x=w*(.47-.085*i);p.box(d*x/2,y+(h-a-3)/10,.6-.1*i,x,(h-a-3)/5,2.2,i%2?col:trim,cut)}
  for(const [x,y,f] of [[0,.3,1.5],[-w*.2,.12,1],[w*.2,.12,1]])door(x,a+2+y*(h-a),1.5*f,3*f);p.put('ball',0,h-.4,-.4,1.2,1.2,1.2,0x46e0d8,lit)
 }
}
// Houses of clay on a ledge, one on the other, with ladders, rugs over the walls and lights.
function pueblo(p,k){
 const list=[[0,0,9],[-8,1,7],[8.4,-.6,7.4],[1,5,7.4],[-6.4,5.4,5.6],[7,4.6,5.4],[2.4,9.6,5]],timber=0x6a4830,wood=surface.wood,clay=surface.plaster;
 list.forEach(([x,y,w],i)=>{
  if(dice(k,i)<.12&&i>3)return;
  const h=5.2,d=8,low=i<3?-4:-.4,luck=j=>dice(k*7+i,j),c=new T.Color([0xe0a878,0xd29262,0xecc094][floor(3*luck(1))]),foot=c.clone().multiplyScalar(.72),trim=[teal,0xf0dcc0,0xc8482c][floor(3*luck(2))];
  const q=azure.pen(p.m.clone().multiply(new T.Matrix4().makeTranslation(x,y,(i>2?3:0)+(i===6?3:0)+1.4*dice(k,i+3)))),top=azure.oblong(-w/2,0,w/2,d),{on,slab,glass}=azure.trimming(q,w,d);
  // The walls lean back a little as they rise, and rain has darkened their foot.
  const lean=y=>azure.grown(top,.09*(h-y)),band=(a,b,col)=>{const [l,u]=[lean(a),lean(b)];for(const n of [0,1,3]){const m=(n+1)%4;q.face([l[n][0],a,l[n][1]],[l[m][0],a,l[m][1]],[u[m][0],b,u[m][1]],[u[n][0],b,u[n][1]],col,clay)}};
  band(low,.7,foot);band(.7,h,c);q.ledge(top,h-.12,.5,.16,c,clay);q.lid(azure.grown(top,.16),h+.16,0xc88456);q.ledge(azure.grown(top,-.3),h+.1,.34,.3,c,clay);
  const beams=max(3,Math.round(w/1.5));for(let j=0;j<beams;j++)q.box((j-(beams-1)/2)*w*.9/beams,h-.75,-.25,.2,.2,.8,timber,wood);
  // A door with a painted edge and a cloth in it, or a window; then a second window under its beam.
  const u=-w*.2,e=.05*h,door=luck(3)<.55,window_=(x,y)=>{glass(0,x-.5,x+.5,y-.5,y+.6,glazed(25,c),7*k+i+floor(9*x+y),.09*(h-y)+.05);slab(0,x-.75,x+.75,y+.6,y+.8,0,.09*(h-y)+.16,timber,wood);slab(0,x-.6,x+.6,y-.6,y-.5,0,.09*(h-y)+.2,foot)};
  if(door){
   const o=.09*h+.03;glass(0,u-.6,u+.6,0,2.3,glazed(22,c),7*k+i,o);for(const s of [-1,1])slab(0,u+s*.7-.12,u+s*.7+.12,0,2.3,0,o+.06,trim);slab(0,u-.95,u+.95,2.3,2.55,0,o+.1,timber,wood);
   if(luck(4)<.6)for(let j=0;j<4;j++){const a=u-.55+.16*j;q.face(on(0,a,.35+.1*j,o+.04),on(0,a+.16,.42+.1*j,o+.09),on(0,a+.16,2.3,o+.09),on(0,a,2.3,o+.04),j%2?cloths[(k+i)%6]:0xe8dcc0,surface.smooth)}
   for(const s of [-1,1])if(luck(5+s)<.6)q.put('ball',u+s*1.15,1.75,-o-.06,.1,.5,.1,0xb0281a,surface.smooth)
  }else window_(u,2.6);
  if(luck(8)<.8)window_(w*.24,2.8);
  if(luck(9)<.4){const x=w*(luck(10)-.5)*.5,l=1.7+.8*luck(11);for(let j=0;j<5;j++)slab(0,x-.7,x+.7,h+.3-l*(j+1)/5,h+.3-l*j/5,.3,.36,j%2?0xf0e4cc:cloths[(k+2*i)%6],surface.smooth)}
  if(i===0||i===4){for(const e of [-.35,.35])q.box(w*.32+e,2.8,-.9,.12,6.6,.12,0x7a5a3a,wood,0,.16);for(let j=0;j<7;j++)q.box(w*.32,.4+j*.8,-1.25+.13*j,.7,.1,.1,0x7a5a3a,wood)}
  else if(luck(12)<.45)q.awning(w*.1,h-1.2,0,w*.5,cloths[(k+i)%6],2);
  if(i<3){for(let j=0;j<3;j++)azure.pot(azure.pen(q.m.clone().multiply(new T.Matrix4().makeTranslation(w*(luck(j+14)-.5),0,-1.1-.9*luck(j+18)))),floor(3*luck(j+22)));if(i===2){q.put('dome',-w*.1,0,-2.4,1.1,1.25,1.1,foot,surface.carved);q.put('dome',-w*.1,0,-3.1,.42,.6,.42,0x2a1810)}}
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
 for(let i=0;i<n;i++){const a=(i/n*2-1)*w,b=((i+1)/n*2-1)*w;for(const z of [-2.2,2.2])p.face([a,arc(a),z],[b,arc(b),z],[b,.2,z],[a,.2,z],i%2?col:sand[(k+1)%4],surface.ashlar);p.face([a,arc(a),-2.2],[b,arc(b),-2.2],[b,arc(b),2.2],[a,arc(a),2.2],shade,surface.ashlar)}
 p.box(0,.3,0,2*w,.4,5,sand[2],surface.ashlar);for(const z of [-2.2,2.2]){p.box(0,1.5,z,2*w,.25,.5,sand[0],surface.ashlar);for(let x=-w+1;x<w;x+=2)p.box(x,.9,z,.35,1.1,.35,sand[1],surface.ashlar)}
}
// A stall of the market: carpets, jars or fruit under an awning. Its front is at z=0.
function stall(p,k){
 const col=cloths[k%6];for(const x of [-2.2,2.2])for(const z of [-.4,2.2])p.box(x,1.5,z,.14,3,.14,0x7a5a3a,surface.wood);
 p.awning(0,3.5,2.3,5,col,3);p.box(0,.5,.8,4.2,1,1.5,0x8a6242,surface.wood);
 for(let i=0;i<9;i++){const x=-1.8+.45*i;k%3?0:p.put('ball',x*.95,1.4,.8,.22,.42,.22,[teal,0xc06a3c,0xe8d8b8][i%3],surface.smooth)}
 // Fruit in heaps, in four baskets.
 if(k%3)for(let b=0;b<4;b++){const x=-1.65+1.1*b,col=[0xf2942c,0xd8402c,0xf2d04a,0x7faa3a][(k+b)%4];p.put('drum',x,1.08,.75,.46,.2,.46,0xa87a4a,surface.wood);for(let i=0;i<7;i++){const a=i*2.4,r=i<5?.27:.09;p.put('bud',x+r*cos(a),i<5?1.24:1.4,.75+r*sin(a),.16,.15,.16,new T.Color(col).multiplyScalar(.85+.3*dice(i,b+k)),surface.smooth)}}
 // Rugs behind it, with a border and a diamond.
 for(const d of [-1,1]){const x=d*1.05,c=cloths[(k+(d>0?2:4))%6],e=cloths[(k+1+(d>0?2:0))%6];p.box(x,1.7,2.35,1.9,2.6,.06,c,surface.smooth);p.box(x,1.7,2.31,1.5,2.2,.03,0xe8dcc0,surface.smooth);p.box(x,1.7,2.28,1.34,2.04,.03,e,surface.smooth);for(const y of [1.15,1.7,2.25])p.box(x,y,2.255,.44,.44,.02,y===1.7?c:0xe8dcc0,surface.smooth,0,0,PI/4)}
 p.put('ball',-2.9,.55,.2,.42,.58,.42,0xb8643c,surface.smooth);p.put('drum',-2.9,1.1,.2,.2,.14,.2,0xb8643c,surface.smooth);p.put('drum',2.95,.45,.3,.55,.9,.55,0xa87a4a,surface.wood)
}
// A tent of the nomads, open in front: striped cloth that sags between its poles.
function tent(p,k){
 const c=[cloths[k%6],0xe8dcc0],w=5.4,d=6.6,n=18,m=7,at=(i,j)=>{const x=i/n*2-1,z=j/m;return [x*w,.25+(4.1-.9*z*z)*(1-abs(x)**1.35)*(1-.12*sin(9.42*abs(x)))+.35*(z<.15?1-z/.15:0),z*d-.7]};
 for(let i=0;i<n;i++)for(let j=0;j<m;j++)p.face(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),c[(i>>1)%2],surface.smooth);
 for(let i=0;i<n;i++){const [a,b]=[at(i,m),at(i+1,m)];p.face([a[0],0,a[2]],[b[0],0,b[2]],b,a,0x7a3a2c)}
 for(const s of [-1,1])for(const z of [0,3,6]){const [x,y,e]=at(s<0?1:n-1,min(m,z));p.box(s*(w+.9),.35,e,.05,.05,2.2,0xb89a70,surface.plain,PI/2,.32*s)}
 p.box(0,.12,2.4,7,.12,5.4,cloths[(k+1)%6]);p.box(0,.2,2.4,4.6,.08,3.6,cloths[(k+3)%6]);for(const x of [-2.6,2.6])p.put('ball',x,.45,3.6,.9,.32,.6,cloths[(k+2)%6],surface.smooth);
 for(const [x,h] of [[0,4.7],[-2.9,3],[2.9,3]])p.put('post',x,h/2,-.5,.09,h,.09,0x7a5a3a,surface.wood);p.put('drum',0,3.2,-.75,.26,.4,.26,0xffc060,lit);p.put('ball',0,4.85,-.5,.2,.26,.2,gold,surface.smooth)
}
// A camel; k=1 lies down.
const camel=(p,k)=>p.sculpt(k===1?'lying':'camel',[[0xc89a62,0xb88850][k%2],0x7a5836,cloths[k%6],0xe8dcc0,0x201810]);
// An obelisk with signs that glow, and a pillar that broke.
function obelisk(p,k){p.box(0,.6,0,4.4,2.4,4.4,sand[3],surface.carved);loft(p,[[1.6,2.1,2.1],[17,1.45,1.45],[19.4,.05,.05]],4,(i,j)=>i?gold:sand[(j+k)%2],surface.carved);for(let i=0;i<6;i++)p.box(0,3.6+2.1*i,-1.42+.045*i,.9-.3*(i%2),.8+.4*dice(k,i),.12,0xffb860,lit)}
function pillar(p,k){const h=[13,7,4.5,13][k%4];p.box(0,.2,0,4,1.6,4,sand[3],surface.carved);loft(p,[[.9,1.55,1.55],[h,1.35,1.35]],12,(i,j)=>sand[j%2],surface.carved);if(h>9){p.put('cone',0,h+.5,0,2.3,2,2.3,sand[0],surface.carved,0,PI);p.box(0,h+1.6,0,4.4,.7,4.4,sand[2],surface.carved)}else{for(let i=0;i<5;i++)p.put('bud',.9*cos(i*1.3),h,.9*sin(i*1.3),.7,.5+.7*dice(k,i),.7,sand[i%4],surface.carved,i);p.put('drum',4.2,.7,1.5,1.35,3.4,1.35,sand[1],surface.carved,.6,PI/2)}}
// The hand of a fallen king, that reaches out of the sand; some 5 m high.
const hand=p=>p.sculpt('hand',[sand[0],gold],surface.carved);
// A temple of steps, some 60 m wide and 44 high, with fire at the corners and a stair
// up its front.
function ziggurat(p){
 for(let i=0;i<5;i++){const w=60-10.6*i,h=8,y=i*h;p.box(0,y+h/2-(i?0:3),30,w,h+(i?0:6),w,[sand[1],sand[3]][i%2],surface.ashlar);p.box(0,y+h-.5,30,w+1.2,1,w+1.2,sand[2],surface.ashlar);for(let x=-w/2+2.5;x<w/2;x+=4.4)if(abs(x)>5)p.box(x,y+h*.45,30-w/2-.05,1.7,h*.55,.5,dice(x,i)<.45?0xff9a40:shade,dice(x,i)<.45?lit:surface.ashlar)}
 for(let i=0;i<32;i++)p.box(0,i*1.25+.6,-1.4+i*.83,7.4,1.3,2.2,i%2?sand[0]:sand[2],surface.ashlar);for(const d of [-1,1])for(let i=0;i<8;i++)p.box(d*4.6,i*5+3,-1+i*3.32,1.6,5.4,4.6,sand[3],surface.ashlar);
 p.box(0,45,30,13,10,13,sand[0],surface.ashlar);p.box(0,50.4,30,15,1.2,15,gold,surface.plain);p.box(0,44,23.4,4.4,7.4,.4,0xffb458,lit);for(const d of [-1,1]){p.put('tube',d*4.4,45,22,.9,9.6,.9,sand[2],surface.ashlar)}p.put('cone',0,54,30,6,6.4,6,sand[2],surface.ashlar);p.put('ball',0,58,30,1.5,1.5,1.5,0x46e0d8,lit)
}
return {loft,bust,king,brazier,front,pueblo,canopy,footbridge,stall,tent,camel,obelisk,pillar,hand,ziggurat,cloths}
})();
