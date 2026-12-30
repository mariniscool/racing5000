'use strict';
// The scenes of the career (story.js), over the world as it stands. Nobody shows their face:
// who speaks is just out of sight, behind a car, in it or beside the picture, and only their
// hand is there (hands.js); or they call. Their words stand on the ink below, and the camera
// stands or glides beside the cars. The opening plays in the hall of the garage (showroom.js),
// dark and closed at first. Any key or click goes on, Escape skips the whole scene.
const scenes=(()=>{
 const panel=$('scene'),face=$('sceneFace'),box=$('sceneBox'),hue=c=>'#'+c.toString(16).padStart(6,'0');
 let lines=null,at=0,then=null,clockNow=0,shot='',since=0,last=0,typed=0,due=false,guest=null,parked=null,inside=false,arm=null,chapter=null;
 // Where the camera is, from the player's car: metres on along the road, to the right and
 // up, for the eye and for what it looks at, its angle, and how the eye glides (m/s). Where
 // the arm of who speaks shows, all of that is from their car, and last comes the place of
 // the arm, the way its palm looks and how it leans.
 const views={
  grid:[[8.6,3.1,.85],[-1.5,-3,.95],38,[-.22,-.1,.02]],
  car:[[5.2,2.9,.62],[0,-1.5,.62],34,[-.2,-.05,.03]],
  both:[[11,3.4,1.1],[0,.9,.8],40,[-.2,0,.02]],
  them:[[8.2,6.6,.8],[0,2.1,.85],37,[-.1,-.1,.02]],
  meet:[[-10,1.5,1.5],[0,3.6,1],42,[.3,0,-.03]],
  behind:[[4.1,1.2,1.4],[-2.4,-.9,1.88],23,[-.05,-.03,.01],[-1.5,-.8,1.44,-PI/2-1,.1]],
  window:[[5,-3.2,1.1],[.7,-.65,1.17],24,[-.06,0,.005],[.12,-.9,.99,PI/2-.75,.5]]
 };

 // ---- What is drawn: a hand of hands.js in the colours of who it belongs to, and under its
 // fingers what it holds, in millimetres: a card of 172 by 104, or the phone of the player.
 function hand(who,gesture,thing=''){
  const d=hands[who]?.[gesture],wear=story.people[who]?.wear;if(!d)return '';
  return `<svg width="${d.w}" height="${d.h}" viewBox="0 0 ${d.w} ${d.h}" class="${gesture}" aria-hidden="true"><path class="rim" d="${d.edge}"/>`+(d.at?`<g transform="matrix(${d.at.slice(0,6)})">${thing}</g>`:'')+
   Object.entries(d.parts).map(([part,shapes])=>{const tints=part==='thing'?['','170c2638']:(wear[part]||'').split(' ');return shapes.map((p,i)=>p&&tints[i]?`<path fill="#${tints[i]}" d="${p}"/>`:'').join('')}).join('')+`<path fill="#170c26" d="${d.ink}"/></svg>`
 }
 const words=(x,y,size,text,fill,more='')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${more}>${text}</text>`;
 const paper=(d,fill)=>`<path class="rim" style="stroke-width:8" d="${d}"/><path d="${d}" fill="${fill}" stroke="#170c26" stroke-width="2.6" stroke-linejoin="round"/>`;
 const CARD='M0 0H172V104H0Z';
 // Six hands on one another, each from its own side: the team, on the photo that all of them have.
 const team=()=>{
  const list=[['riko',212,9],['noor',158,8],['vega',96,9],['dash',28,9],['milo',334,8],['yuna',268,5]];
  return paper(CARD,'#fff6e8')+'<svg x="6" y="6" width="160" height="78" viewBox="0 0 160 78"><rect width="160" height="78" fill="#f0609a"/><path d="M0 0H160V30L0 52Z" fill="#ffa564"/><path d="M0 60L160 40V78H0Z" fill="#7a3a8c"/>'+
   list.map(([who,a,out])=>`<g transform="translate(${80+out*cos(a*PI/180)} ${41-out*sin(a*PI/180)}) rotate(${-a-90}) scale(.104) translate(-700 -376)">${hand(who,'flat')}</g>`).join('')+'</svg>'+words(86,98.5,12,'TEAM SORA','#28345e','text-anchor="middle"')
 };
 const things={
  photo:team,
  note:()=>paper(CARD,'#fff3d6')+[30,52,74,96].map(y=>`<path d="M8 ${y}H164" stroke="#7fa8c4" stroke-width=".9" opacity=".6"/>`).join('')+story.note.map((t,i)=>words(i<story.note.length-1?13:118,27.5+22*i,12.6,t,'#28345e')).join(''),
  piece:()=>career.piece(chapter)
 };
 // The phone of the player, 78 by 158: who calls, or the picture that somebody sent.
 const phone=(who,picture)=>{
  const {name,color}=story.people[who],c=hue(color);
  return '<rect class="rim" style="stroke-width:7" x="-1" y="-1" width="80" height="160" rx="11"/><rect x="-1"y="-1" width="80" height="160" rx="11" fill="#170c26"/><svg x="4" y="4" width="70" height="150" viewBox="0 0 70 150"><defs><linearGradient id="call" x2="0" y2="1"><stop stop-color="'+c+'"/><stop offset="1" stop-color="#170c26"/></linearGradient></defs><rect width="70" height="150" rx="7" fill="url(#call)"/>'+
   (picture?`<image href="${picture}" x="4" y="74" width="62" height="46" preserveAspectRatio="xMidYMid slice"/>`:`<g transform="translate(20 66) scale(.037)">${hand(who,story.people[who].sign)}</g>`)+
   words(35,18,14,name,'#170c26','text-anchor="middle"')+(picture?'':'<g class="waves" fill="#fff6e8">'+[8,14,22,12,26,16,24,10,15].map((h,i)=>`<rect x="${12+5.3*i}" y="${134-h/2}" width="2.8" height="${h}"/>`).join('')+'</g>')+'</svg>'
 };
 // The whole picture of a line: call and message are on the phone of the player.
 const drawn=(who,gesture,thing)=>gesture==='call'?hand('you','phone',phone(who)):gesture==='message'?hand('you','phone',phone(who,cupPictures[thing]||secretPictures[thing]||'')):hand(who,gesture,things[thing]?.());

 // ---- The arm of who speaks in the world (sculptures.js): over the roof from behind their car, or
 // out of its window. It waves for `hail` and goes down for `sink`.
 const PARTS=['thing','sleeve','stripe','band','cuff','skin','glove','pad','hole','nail','cord','strap','watch','face','patch'];
 function reach(who){
  const name='arm'+who[0].toUpperCase()+who.slice(1),wear=story.people[who].wear;if(!sculptures[name])return;
  const {points,faces,parts}=azure.sculpture(name),whole=new T.BufferGeometry(),tints=PARTS.map(p=>new T.Color('#'+(wear[p]||'888888').slice(0,6))),c=new Float32Array(3*faces.length);
  whole.setAttribute('position',new T.BufferAttribute(points,3));whole.setIndex([...faces]);whole.computeVertexNormals();
  faces.forEach((_,i)=>tints[parts[floor(i/3)]].toArray(c,3*i));
  arm=new T.Mesh(whole.toNonIndexed().setAttribute('color',new T.BufferAttribute(c,3)),new T.MeshStandardMaterial({vertexColors:true,roughness:.8}));
  arm.castShadow=true;arm.visible=false;arm.frustumCulled=false;arm.rotation.order='YXZ';Object.assign(arm.userData,{up:0,glad:0});scene.add(arm);graphics.compile(arm)
 }
 function moveArm(dt){
  const {userData:u}=arm,gesture=lines?.[at]?.[1],up=gesture==='sink'?0:1;
  u.up=reduceMotion?up:mix(u.up,up,min(1,dt*(up?8:1.5)));u.glad=mix(u.glad,+(gesture==='hail'),min(1,dt*(gesture==='hail'?9:2.4)))
 }
 const other=()=>parked?.d||rivals.field[0]?.d;
 function drawArm(){
  const place=views[shot]?.[4],d=other();arm.visible=!!(d&&place);if(!arm.visible)return;
  const [on,side,high,turned,lean]=place,{up,glad}=arm.userData,swing=reduceMotion?0:glad*sin(clockNow*13)*.34+(1-glad)*sin(clockNow*1.7)*.04;
  arm.position.copy(at_(d.s+on,d.offset+side,high-.75*(1-up)));arm.rotation.set(lean<0?-.12:0,turned-heading(d.s),swing+lean)
 }
 // Someone's car beside the player's, for a scene after a ride without it.
 function visit(who){
  const c=garage.find(c=>c.id===rivals.duels[who]?.car);if(!c)return;
  parked={color:story.people[who].color,pose:stance(),braking:false,d:Object.assign(createDrive(c.id),{s:run.s+2.5,offset:run.offset+5})};
  guest=rivalCars(1,c,()=>[parked]);scene.add(guest.root);guest.reset();graphics.compile(guest.root)
 }
 // Plays a scene and calls done. who: whose car stands there too; from: the chapter it is in.
 function play(list,{who=null,indoors=false,from=null}={},done=()=>{}){
  if(!list?.length||practice){done();return}
  lines=list;at=-1;then=done;shot='';clockNow=0;inside=indoors;chapter=from;last=performance.now();
  if(inside)opening.enter();else if(who)visit(who);
  if(!inside&&chapter&&list.some(([, , ,to])=>to==='behind'||to==='window'))reach(chapter.id);
  document.body.dataset.scene='';panel.classList.toggle('still',reduceMotion);
  if(!panel.open)panel.showModal();panel.focus();
  next();wake()
 }
 function next(){
  if(!lines)return;
  // First the whole line, then the next one.
  if(at>=0&&typed<1){typed=1;reveal();return}
  if(++at>=lines.length){finish();return}
  const [who,gesture,text,to,thing]=lines[at],p=story.people[who],was=lines[at-1]||[],calls=gesture==='call'||gesture==='message';
  if(to&&to!==shot){shot=to;since=clockNow;if(inside)opening.shot(to)}
  panel.className=(p?'talk':'tell')+(text?'':' mute')+(thing&&!calls?' holds':'')+(reduceMotion?' still':'');
  if(p)panel.style.setProperty('--who',hue(p.color));
  if(who!==was[0]||gesture!==was[1]||thing!==was[4]){
   face.innerHTML=p?drawn(who,gesture,thing):'';
   if(face.firstChild&&!reduceMotion)face.animate([{transform:calls?'translateY(60vh)':'translate(34vw,9vh) rotate(9deg)'},{transform:'none'}],{duration:320,easing:'cubic-bezier(.2,1.25,.4,1)'})
  }
  $('sceneName').textContent=p?.name||'';$('sceneText').textContent=text;
  $('sceneLive').textContent=(p?.name?p.name+': ':'')+(text||(thing==='piece'?chapter.piece:thing==='note'?story.note.join(' '):''));
  typed=p&&text&&!reduceMotion?0:1;reveal();
  if(thing==='piece'&&was[4]!=='piece')jukebox.sting('piece')
 }
 // The words run in from the left as they are spoken.
 function reveal(){const t=$('sceneText'),all=t.textContent,k=Math.round(typed*all.length);if(typed>=1)t.replaceChildren(all);else{const rest=document.createElement('span');rest.textContent=all.slice(k);rest.className='unsaid';t.replaceChildren(all.slice(0,k),rest)}}
 function finish(){
  if(!lines)return;
  lines=null;if(inside)opening.leave();inside=false;
  guest?.root.removeFromParent();arm?.removeFromParent();guest=parked=arm=null;
  delete document.body.dataset.scene;if(panel.open)panel.close();face.replaceChildren();
  const done=then;then=null;done();if(!lines&&!career.open)window.draw()
 }
 // Its own frames, as the game draws none while it waits.
 function wake(){if(!due&&lines){due=true;requestAnimationFrame(frame)}}
 function frame(now){
  due=false;if(!lines)return;
  advance(min(.05,max(0,(now-last)/1000)));last=now;window.draw();if(inside)volume();wake()
 }
 function advance(dt){
  clockNow+=dt;if(inside)opening.tick(dt);if(arm)moveArm(dt);
  if(typed<1){typed=min(1,typed+dt*42/max(1,lines[at][2].length));reveal()}
 }
 // After dark two lamps light the picture (graphics.js): a warm one beside the camera, and one
 // beyond the cars in the colour of who is there.
 const lamps=[{p:V(),r:1,g:.8,b:.6,power:0},{p:V(),r:1,g:1,b:1,power:0}];
 // The eye of a scene outside, instead of the one behind the car.
 function aim(s){
  const [eye,look,fov,glide,place]=views[shot]||views.grid,t=reduceMotion?0:min(14,clockNow-since),from=place&&other(),o=from?from.offset:run.offset,[key,rim]=lamps;
  if(from)s=from.s;
  key.p.copy(at_(s+eye[0]*.8,o+eye[1]-1.6,2.8));key.power=8*night.value;
  rim.p.copy(at_(run.s-4.6,run.offset+6.4,3));rim.power=11*night.value;if(chapter)Object.assign(rim,new T.Color(story.people[chapter.id].color));
  if(guest)guest.draw();if(arm)drawArm();
  camera.position.copy(at_(s+eye[0]+glide[0]*t,o+eye[1]+glide[1]*t,eye[2]+glide[2]*t));
  camera.lookAt(at_(s+look[0],o+look[1],look[2]));camera.fov=fov*(camera.aspect<1.5?1.12:1)
 }
 const at_=(s,l,h)=>window.at(s,l,h);
 panel.oncancel=e=>{e.preventDefault();finish()};
 panel.addEventListener('click',e=>{sound();if(e.target.closest('#sceneSkip'))finish();else next()});
 panel.addEventListener('keydown',e=>{if(e.repeat||['Tab','Escape'].includes(e.key)||e.target.id==='sceneSkip'&&['Enter',' '].includes(e.key))return;if(e.key==='m'||e.key==='M'){$('mute').click();return}e.preventDefault();sound();next()});

 // ---- The opening: the hall, closed for two years, and a coupé under a sheet.
 const opening=(()=>{
  let made=null,door=0,doorTo=0,off=0,offTo=0,lampsUp=0;
  const eyes={dark:[-.35,1.25,6.6,.1,1.1,-4,46,[0,0,-.1]],door:[-.35,1.2,6,.1,1.15,-4,46,[0,0,-.14]],sheet:[-3.3,1.05,4.9,.1,.62,0,36,[.12,.01,-.05]],car:[2.9,.95,4.4,.15,.55,.2,36,[-.1,0,0]],start:[.9,.55,4.6,0,.55,0,34,[-.12,.04,.02]]};
  // Morning light from the sea, straight through the door; before it opens only its cracks.
  const sky=k=>flatSky({...skies.sunset,exposure:1.05,sun:[.1,.12,0xffd08a,10],light:[.1,.34,0xffc890,.05+4.2*k],ambient:[0x8c90d0,0x6a4a60,.2+.75*k],haze:[.0011,160],clouds:[0xffb088,0x8a4a7a,.4],peaks:[.5,0x8a4a7c,0xc46a80,0xe0a0a0],lamps:1,stripes:[0xffa564,0xf0609a,0x9a70ec]});
  function build(){
   made={root:new T.Group(),doors:[]};
   // A door of slats in each opening of the hall; the middle one goes up.
   for(const x of [-6.1,0,6.1]){
    const g=new T.Group();showroom.draw3d(()=>{const {box}=azure.pen(showroom.frameAt(0,0,0));for(let i=0;i<15;i++)box(x,.16+.31*i,-7.15,6.4,.3,.07,i%2?0x4d4660:0x443d56);box(x,.04,-7.13,6.4,.08,.12,0x26202f)},true,g);
    made.doors.push(g);made.root.add(g)
   }
   // Crates, and dust on the turntable.
   showroom.draw3d(()=>{
    const {box}=azure.pen(showroom.frameAt(0,0,0)),wood=0x9a6e48;
    for(const [x,y,z,w,h,d] of [[-5.6,.45,-4.6,1.3,.9,1],[-5.3,1.2,-4.7,.8,.6,.8],[5.4,.4,-4.9,1.1,.8,1.2],[6.4,.55,-3.4,1,1.1,1]]){box(x,y,z,w,h,d,wood,surface.wood);for(const e of [-.42,.42])box(x+e*w,y,z,.07,h+.02,d+.04,0x7a5236,surface.wood)}
   },true,made.root);
   made.sheet=sheet();made.root.add(made.sheet.mesh);
   // Dust in the light.
   const n=260,p=new Float32Array(3*n);for(let i=0;i<n;i++){p[3*i]=(azure.dice(i,1)-.5)*7;p[3*i+1]=.2+2.9*azure.dice(i,2);p[3*i+2]=-6+11*azure.dice(i,3)}
   made.dust=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(p,3)),new T.PointsMaterial({color:0xffd9a8,size:.022,transparent:true,opacity:0,map:spriteTex,depthWrite:false,blending:T.AdditiveBlending}));made.root.add(made.dust)
  }
  // A cloth over the car: as high as what is under it, with folds down to the floor. `off`
  // is how far it has been pulled away, from the nose over the tail.
  function sheet(){
   const NX=70,NZ=130,W=3.1,L=6.4,top=new Float32Array((NX+1)*(NZ+1)),geo=new T.PlaneGeometry(W,L,NX,NZ).rotateX(-PI/2);
   const cell=(x,z)=>[clamp((x/W+.5))*NX,clamp((z/L+.5))*NZ];
   // The highest point of the car over each cell, a little wider than it is.
   {const {position:q}=carShape(rivalCar.coupe.body).attributes,{track,axles,radius}=model.shape.fit;
    const put=(x,y,z)=>{const [i,j]=cell(x,z);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const k=clamp(Math.round(j)+b,0,NZ)*(NX+1)+clamp(Math.round(i)+a,0,NX);top[k]=max(top[k],y)}};
    for(let i=0;i<q.count;i++)put(q.getX(i),q.getY(i),q.getZ(i));
    for(const s of [-1,1])for(const z of axles)for(let a=0;a<12;a++)put(s*track,radius+radius*sin(a),z+radius*cos(a));
    // Pulled tight between the high points: a hollow is filled from both sides.
    for(let pass=0;pass<34;pass++)for(let j=1;j<NZ;j++)for(let i=1;i<NX;i++){const k=j*(NX+1)+i;if(top[k]>.01||pass>6)top[k]=max(top[k],.5*(top[k-1]+top[k+1])-.004,.5*(top[k-NX-1]+top[k+NX+1])-.004)}}
   const at=(x,z)=>{const [u,v]=cell(x,z),i=min(NX-1,floor(u)),j=min(NZ-1,floor(v)),a=u-i,b=v-j,k=j*(NX+1)+i;return mix(mix(top[k],top[k+1],a),mix(top[k+NX+1],top[k+NX+2],a),b)};
   const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xd9d0c4,roughness:.95,side:T.DoubleSide}));mesh.castShadow=true;
   const p=geo.attributes.position,home=p.array.slice();
   function set(off){
    // The front edge runs back over the car; what is gathered behind it hangs in folds.
    const from=mix(-L/2,L/2+1.2,off);mesh.visible=off<.999;if(!mesh.visible)return;
    for(let i=0;i<p.count;i++){
     const x0=home[3*i],z0=home[3*i+2],z=max(z0,from+(z0-from)*.16),bunch=clamp((from+1.1-z)/1.1)*(off>0?1:0);
     const h=at(x0*.985,min(z,L/2)),fold=sin(x0*5.2+sin(z*2.1)*1.4)*.5+sin(z*7.3+x0*2.4)*.32+sin(x0*13+z*4)*.18,low=clamp(1-h/.5);
     const y=max(.012,h+.028+.012*fold*(1-low)+low*.03*fold+bunch*(.12+.1*fold)-clamp((z-L/2)/1.2)*.6*h);
     p.setXYZ(i,x0*(1+.05*low*fold),y,z+.06*low*fold+off*.5*bunch)
    }
    p.needsUpdate=true;geo.computeVertexNormals()
   }
   return {mesh,set}
  }
  function enter(){
   showroom.borrow(true);if(!made)build();showroom.hall.add(made.root);door=doorTo=off=offTo=lampsUp=0;showroom.shown.turn=2.75;
   made.sheet.mesh.rotation.y=showroom.shown.turn;made.sheet.set(0)
  }
  function shotTo(name){
   if(name==='door'&&!doorTo){doorTo=1;rumble()}
   if(name==='sheet'){doorTo=1;if(reduceMotion)door=1}
   if(name==='car'||name==='start'){doorTo=door=1;if(!offTo){offTo=1;swish()}}
   if(name==='start'){lampsUp=1;showroom.rev()}
  }
  function tick(dt){
   door=reduceMotion?doorTo:min(doorTo,door+dt/3.1);
   const was=off;off=reduceMotion?offTo:min(offTo,off+dt/1.5);if(off!==was)made.sheet.set(off*off*(3-2*off))
  }
  function draw(){
   const open=door*door*(3-2*door),[x,y,z,ax,ay,az,fov,g]=eyes[shot]||eyes.dark,t=reduceMotion?0:min(12,clockNow-since);
   made.doors[1].position.y=4.55*open;
   made.dust.material.opacity=.5*open;made.dust.position.set(.15*sin(clockNow*.2),.08*sin(clockNow*.31),0);
   showroom.look({sky:sky(open),lamps:.035+.1*open+.35*lampsUp,view:[x+g[0]*t,y+g[1]*t,z+g[2]*t,ax,ay,az,fov],shine:lampsUp,clock:clockNow})
  }
  // The rattle of the door and the cloth, made here.
  function hush(from,to,seconds,amp,type='bandpass'){
   if(!audio||muted)return null;
   const t=audio.currentTime,n=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();n.buffer=fxNoise;n.loop=true;f.type=type;f.Q.value=.6;f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+seconds);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+.1*seconds);g.gain.setValueAtTime(amp,t+.8*seconds);g.gain.linearRampToValueAtTime(0,t+seconds);n.connect(f).connect(g).connect(audio.destination);n.start(t);n.stop(t+seconds+.05);return g
  }
  function rumble(){const g=hush(160,240,3.1,.5);if(!g)return;const t=audio.currentTime;for(let i=0;i<30;i++){const o=audio.createOscillator(),k=audio.createGain(),u=t+.1*i;o.type='square';o.frequency.value=74+6*(i%3);k.gain.setValueAtTime(.045,u);k.gain.exponentialRampToValueAtTime(.0001,u+.06);o.connect(k).connect(audio.destination);o.start(u);o.stop(u+.07)}}
  const swish=()=>hush(700,2600,1.3,.22);
  return {enter,leave(){made.root.removeFromParent();showroom.borrow(false)},shot:shotTo,tick,draw}
 })();
 return {play,hand,phone,views,things:Object.keys(things),next,skip:finish,advance,aim,draw:()=>opening.draw(),get on(){return !!lines&&!inside},get indoors(){return !!lines&&inside},get lamps(){return lamps},get playing(){return !!lines},get clock(){return clockNow},get line(){return lines?.[at]}}
})();
