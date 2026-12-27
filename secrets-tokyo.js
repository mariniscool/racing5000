'use strict';
// Tokyo's side streets leave the pavement through a gap between buildings.
(()=>{
const {pen,stand,dice,oblong}=azure;
const teal=0x54fcdc,amber=0xffac31,rose=0xff8299,ink=0x17152b;
function street(id,name,hint,from,to,side,glow,sound,hall){
 const garden=hall===pond;
 const tunnel={glow,tint:0x516080,made:surface.plaster,ring:den.passage(undefined,6.6,12,0)};
 const tokens=garden?['BLOSSOM',rose,[0,2.4,-1.2]]:hall===parking?['WHEEL',amber,[-1,1.4,2.2]]:['TICKET',teal,[-1.3,-2.35,.15]];
 return {id,tokens,name,hint,from,to,side,open:true,view:72,half:6,hall:[216,460],
  bends:[[0,152,.25],[160,142,-.42],[302,98,.17]],home:[400,590],
  level:[168,266,440,596,garden?5:-9],sound,
  sky:{...skies.night,ambient:[glow,0x787da6,1.12],haze:[.009,180],sky:[0x201836,0x182338,0x090f22,0x121429]},
  dust:garden?[rose,.7,.083,2]:[glow,.18,.036,1],
  signal:p=>[[p.door,p.side*p.x(p.door),4,glow,12,200]],
  lamps:p=>Array.from({length:16},(_,i)=>[p.start+16*i,i%2?6:-6,3,glow,9,90]),
  site:alley,beside:alley,
  mouth:p=>[['entry',p.sill,p.start,()=>{
   den.light([]);den.way(p.sill,p.start,tunnel);
   const q=pen(stand(p.sill,0,0,-PI/2));
   for(const d of [-1,1]){
    q.box(d*8,3,1,2.1,8,2,ink);q.box(d*7,3,-.08,.22,6,.22,glow,lit)
   }
   q.box(0,7.8,1,18,3,2,ink);q.box(0,6.4,-.08,14,.18,.22,glow,lit);
   if(garden){
    q.slope(oblong(-11,-1,11,7),8.9,oblong(-9,2,9,4),12,ink);
    for(const x of [-8,-6,6,8])q.put('post',x,7.5,-.42,.5,1.35,.5,rose,lit);
    for(const d of [-1,1])metro.blossom(pen(stand(p.sill-6,d*9,.25,d,1.5)),2+d)
   }else{
    q.box(0,14,5,18,10,10,0x353048);
    for(let i=0;i<3;i++){
     q.box(0,10+i*3,-.15,17,1.8,.26,ink);
     for(let j=-5;j<=5;j++)if(dice(i,j)>.7)q.box(1.48*j,10+i*3,-.31,1.22,1.56,.12,0xffcb8b,lit)
    }
    if(hall===parking)for(let i=-6;i<=6;i++)q.box(i,7.25,-.2,.53,.9,.13,amber,lit,0,0,.4);
    else for(const x of [-5,0,5])q.put('tube',x,7.8,-.25,.84,.21,.84,teal,lit,0,PI/2)
   }
  }]],
  make:p=>[['hall',p.start,p.end,hall],['return',p.end,p.to,()=>{
   den.light([]);den.way(p.end,p.to,{...tunnel,dark:s=>.65*p.dark(s)})
  }]]
 }
}
function alley(s,d,p){
 const edge=t=>p.fork.gap(s)?half(t):9.5+out(t,d);
 const lane=t=>clamp(p.x(t)+7.1,edge(t),36);
 const f=(t,l,y)=>at(t,d*l,y);
 const band=(a,b,y,col,m)=>quad(m,f(s,a(s),y),f(s,b(s),y),f(s+2,b(s+2),y),f(s+2,a(s+2),y),col);
 band(edge,lane,-.01,0x54516d,surface.asphalt);
 band(lane,()=>36,.22,0x625772,surface.plaster);
 // Reflectors follow the outside curb into the colour of the door.
 if(s>=p.gap[0]&&s<p.door&&s%6===0)band(lane,t=>lane(t)+.32,.24,p.tokens[1],lit);
 quad(surface.plaster,f(s,lane(s),-.02),f(s,lane(s),.22),f(s+2,lane(s+2),.22),f(s+2,lane(s+2),-.02),0x55435b)
}
// The hall closes against both tunnel mouths. Keep the floor a step below
// the lane, so the platforms, rails and pond can each have their own height.
function room({start,end},width,height,col,glow){
 const tube=den.passage(undefined,6.6,12,0);
 const outline=()=>Array.from({length:13},(_,i)=>[width*clamp((i-6)/3,-1,1),height*min(1,i/3,(12-i)/3)]);
 den.light(Array.from({length:16},(_,i)=>[start+i*16,i%2?7:-7,4,glow,22,1.3]));
 den.skin(start,end,4,outline,()=>col,surface.plaster,.75);
 for(const s of [start,end])den.mend(tube(s,0).map(a=>at(s,...a)),outline().map(a=>at(s,...a)),col,surface.plaster,.75);
 den.lane(start,end,{edge:glow,low:-1.6,col:0x575870});
 for(let s=start;s<end;s+=4)strip(s,s+4,-width,width,-1.55,ink,-1.55,surface.plaster)
}
function platform(p){
 room(p,19,10,0x354956,teal);
 const board=signTex('LAST TRAIN','#122431','#9ffff3');
 for(let s=p.start,i=0;s<p.end;s+=4,i++){
  for(const d of [-1,1]){
   const q=pen(stand(s+2,d*7));
   q.box(0,.15,1.4,4.3,.65,4.2,0x787585);
   q.box(0,.49,3,4.2,.06,.36,0xeab847);
   for(const z of [5.1,6.65])q.box(0,-.8,z,4.4,.16,.18,0x868998);
   if(i%3===0){
    q.box(0,5,1.3,.75,10,.75,0x406061);
    q.box(0,3,1.3,.81,.39,.81,teal,lit);
    q.box(0,9.5,-3,.5,1,9,0x424558);
    if(i%9)q.box(1,8.7,-2.8,3,.16,.35,0xc0fff6,lit);
    if(i%9===3)azure.bench(pen(stand(s+4,d*8.6,.5)))
   }
   if(d<0&&i>4&&i<54){
    // A stranded train, windows boarded up, a few emergency lights still on.
    q.box(0,1.35,5.9,3.98,3.8,3.4,0x88868b);
    q.box(0,1,4.15,3.98,.33,.13,0x984334);
    q.box(0,2.1,4.14,3.42,1.32,.1,i%13?ink:0xf97c4a,i%13?solid:lit);
    if(i%3===1)q.box(0,2.1,4,3.6,.27,.12,0x7d5e43,surface.wood,0,0,.32)
   }else if(i%4===0)for(let j=0;j<4;j++)q.box(j-1.6,.66,1.8*dice(i,j),.6,.4,.7,0x746b65,surface.wood,j)
  }
  if(i%15===5){
   quad(board,at(s,-4,5.3),at(s,4,5.3),at(s,4,7),at(s,-4,7),0xffffff);
   for(const d of [-1,1])box(s,d*3,8.5,.1,3,.1,ink)
  }
 }
}
function pond(p){
 room(p,29,25,0x1e2844,rose);
 den.flood(p.start,p.end,()=>29,-.94,den.mere(0x07404b,0x49878f),4);
 for(let s=p.start,i=0;s<p.end;s+=8,i++)for(const d of [-1,1]){
  const q=pen(stand(s+3,d*7));
  q.box(0,.5,0,.35,3,.35,0xcd3127);
  for(const y of [.6,1.3])q.box(0,y,0,8.3,.16,.18,0xec4337);
  q.box(0,1.85,0,.54,.67,.54,0xffd690,lit);
  q.put('cone',0,2.36,0,.78,.5,.78,ink);
  const x=14+dice(i,d)*7;
  q.put('ball',0,-1,x-7,6,2.8,5.8,0x32594e,surface.leaf);
  if(i%3===1)metro.blossom(pen(stand(s+3,d*x,1.2,i,1.85)),i);
  else for(let j=0;j<3;j++)q.put('bud',j*2-2,1.5,x-8,2,2+dice(i,j)*3,2,0x536069,surface.rock);
  if(i%9===4){
   q.put('drum',0,4,.9,.42,11,.42,0xba2819);
   q.box(0,7,-3.6,.5,.6,11,0xd53519);q.box(0,9,-3.6,.8,.9,12,0xbd301e);
   q.box(0,9.55,-3.6,1,.28,13,ink)
  }
 }
}
function parking(p){
 room(p,22,6,0x726f76,amber);
 const board=signTex('B2   P','#222134','#ffc352');
 for(let s=p.start,i=0;s<p.end;s+=4,i++){
  strip(s,s+4,-22,22,-.07,0x484753,-.07,surface.plaster);
  for(const d of [-1,1]){
   const q=pen(stand(s+2,d*8));
   q.box(1.95,0,4,.14,.04,8,0xffe6bd);
   if(i%3===0){
    q.box(0,3,0,1.3,6,1.3,0x969093);
    for(let j=0;j<5;j++)q.box(0,.5+j*.43,0,1.34,.44,1.34,j%2?ink:amber,j%2?solid:lit);
    q.box(0,5.6,-2,.67,.8,13,0x65657b);
    q.box(0,5.12,-4,.56,.14,4,0xffedc3,lit);
    quad(board,at(s+1.3,d*8-1,2.8),at(s+1.3,d*8+1,2.8),at(s+1.3,d*8+1,4),at(s+1.3,d*8-1,4),0xffffff)
   }else if(dice(s,d)>.23){
    const c=[0xc82c38,0xcbd6de,0x273683,0x439190][floor(dice(i,d)*4)];
    q.box(0,.65,3,2,1,4.6,c);q.box(0,1.4,3.4,1.8,.65,2.6,ink);q.box(0,1.74,3.4,1.8,.12,2.6,c);
    for(const x of [-.8,.8]){
     q.box(x,.83,.68,.39,.17,.1,0xff5036,lit);
     for(const z of [1.6,4.4])q.put('post',x,.34,z,.36,.48,.36,ink,surface.plain,0,0,PI/2)
    }
   }
  }
 }
}
worlds.tokyo.secrets=[
 street('platform','ABANDONED METRO','A green glow beyond the first jump',980,1632,-1,teal,['wind',.42],platform),
 street('pond','HIDDEN GARDEN','Pink light behind the market stalls',2460,3104,1,rose,['cicadas',.45],pond),
 street('parking','UNDERGROUND GARAGE','Amber lights past the arcade crossing',8040,8672,-1,amber,['city',.38],parking)
]
})();
