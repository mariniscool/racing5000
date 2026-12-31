'use strict';
// The scenes of the career (story.js), over the world as it stands. Nobody shows their face:
// who speaks is just out of sight, behind a car, in it or beside the picture, and only their
// hand is there (hands.js); or they call. Their words stand on the ink below, and the camera
// stands or glides beside the cars. The opening plays in the hall of the garage (showroom.js),
// dark and closed at first. Any key or click goes on, Escape skips the whole scene.
const scenes=(()=>{
 const panel=$('scene'),face=$('sceneFace'),photo=$('scenePhoto'),box=$('sceneBox'),hue=c=>'#'+c.toString(16).padStart(6,'0');
 let lines=null,at=0,then=null,clockNow=0,shot='',since=0,last=0,typed=0,due=false,guests=null,cars=null,inside=false,arm=null,rise=0,chapter=null,beat=[],spoken=0;
 // Where the camera is, from the player's car: metres on along the road, to the right and
 // up, for the eye and for what it looks at, its angle, and how the eye glides (m/s). With a
 // fifth value all of that is from the car of who speaks, the way it faces; where their arm
 // shows, that is the place of the arm, the way its palm looks and how it leans.
 const views={
  grid:[[8.6,3.1,.85],[-1.5,-3,.95],38,[-.22,-.1,.02]],
  car:[[5.2,2.9,.62],[0,-1.5,.62],34,[-.2,-.05,.03]],
  both:[[11,3.4,1.1],[0,.9,.8],40,[-.2,0,.02]],
  them:[[8.2,6.6,.8],[0,2.1,.85],37,[-.1,-.1,.02]],
  meet:[[-10,1.5,1.5],[0,3.6,1],42,[.3,0,-.03]],
  behind:[[4.1,1.2,1.3],[-1.5,-.45,1.53],15.5,[-.05,-.03,.008],[-1.5,-.82,1.47,-PI/2-1,.1]],
  window:[[5,-3.2,1.1],[.7,-.65,1.17],24,[-.06,0,.005],[0,0,0,PI/2-.75,.5]],
  // Over the windscreen of an open car, which hides who sits there.
  screen:[[5.8,-1.1,.96],[-.2,-.45,1.16],21,[-.06,0,.004],[-.25,-.42,1.02,PI/2-.8,.12]],
  // Somebody comes driving; the grid from its first car on; the road ahead from above.
  arrive:[[13.5,.4,.62],[-7,2.9,.95],38,[-.12,.03,.01]],
  line:[[33,2.6,1.05],[17,2,.75],40,[-.5,-.12,.03]],
  high:[[-11,3.6,5.4],[16,-.6,.4],42,[.35,-.05,-.05]],
  // Across from each other, as RIKO wants it: over the player's roof, close to his car, and over his.
  far:[[-7.4,1.5,1.62],[20,1.1,.75],25,[.12,-.02,0]],
  his:[[6.4,-2.5,.6],[0,.5,.72],33,[-.12,.05,.02],[]],
  over:[[-7,1.7,1.5],[16,-.4,.7],27,[.1,-.02,0],[]],
  // All six before the sun comes up.
  six:[[17,.9,3.3],[-7,.7,.9],43,[.5,0,.16]],
  // The last ride: the gate over all of them, the five on either side of the road, the lamps of the gate,
  // and two of the same car, one of them of light. At its end the ring with the sun, who came up for it with
  // her hand before it, and all six.
  gate:[[-17,5,2.7],[70,-1.6,10.5],46,[.7,0,.04]],
  guard:[[43,2.3,1.5],[8,2.3,1.5],33,[-.4,0,.03]],
  lamps:[[57,2.3,3.2],[104,10.5,10.6],50,[.5,0,.02]],
  light:[[10.4,2.3,1.15],[0,-.2,.72],41,[-.25,0,.01]],
  sun:[[-12.5,3.6,1.9],[60,2.4,8],44,[.5,0,.05]],
  halo:[[-6.2,.05,1.12],[3,.1,1.58],12,[.05,0,0],[.5,.15,1.27,PI/2-1.3,.05]],
  dawn:[[-33,4.2,4.9],[52,2.2,.4],36,[-.14,0,.07]]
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
 // Hands on one another, each from its own side: the team, on the photo that all of them have, and who is back.
 const team=(list,text)=>{
  return paper(CARD,'#fff6e8')+'<svg x="6" y="6" width="160" height="78" viewBox="0 0 160 78"><rect width="160" height="78" fill="#f0609a"/><path d="M0 0H160V30L0 52Z" fill="#ffa564"/><path d="M0 60L160 40V78H0Z" fill="#7a3a8c"/>'+
   list.map(([who,a,out=9])=>`<g transform="translate(${80+out*cos(a*PI/180)} ${41-out*sin(a*PI/180)}) rotate(${-a-90}) scale(.104) translate(-700 -376)">${hand(who,'flat')}</g>`).join('')+'</svg>'+words(86,98.5,12,text,'#28345e','text-anchor="middle"')
 };
 // NOOR's photo of that morning: the way up to the gate behind the observatory, in fresh snow. A spot of it is
 // x aside of the middle, deep times as far as the edge of the picture.
 const tracks=()=>{
  const at=(x,deep)=>[80+(x-80)/deep,31+61/deep].map(v=>v.toFixed(1)),shape=(points,fill)=>`<path d="M${points.map(p=>p.join(' ')).join('L')}Z" fill="${fill}"/>`;
  const rut=x=>[shape([at(x,1),at(x+7,1),at(x+7,14),at(x,14)],'#8f86c8'),...[1,1.3,1.7,2.2,2.9,3.8,5].map(d=>shape([at(x,d),at(x+7,d),at(x+7,d*1.06),at(x,d*1.06)],'#6a5fa8'))].join('');
  const step=(k,d)=>{const [x,y]=at(80+(k%2?6:-6),d);return `<g transform="translate(${x} ${y}) scale(${(1/d).toFixed(3)})" fill="#4c4088"><ellipse rx="3.1" ry="4.2" cy="-5"/><ellipse rx="2.3" ry="2.4" cy="1.6"/></g>`};
  return paper(CARD,'#fff6e8')+'<svg x="6" y="6" width="160" height="92" viewBox="0 0 160 92"><defs><linearGradient id="dawn" x2="0" y2="1"><stop stop-color="#4a3a8c"/><stop offset="1" stop-color="#ff9a86"/></linearGradient></defs><rect width="160" height="34" fill="url(#dawn)"/><path d="M0 34L14 20L26 27L44 9L60 26L72 19L88 30L104 16L122 28L140 12L160 24V40H0Z" fill="#6a5aa8"/><path d="M44 9L52 17.500L46 16L41 20L37 16Z M140 12L148 17L141 17L135 20L133 17Z M104 16L110 20L104 20L100 22L99 20Z" fill="#fff"/>'+
   '<path d="M0 31Q40 29 80 31T160 30V92H0Z" fill="#e4e2fa"/><path d="M0 31Q30 30 58 32Q30 46 0 58Z M160 30Q130 31 102 32Q136 50 160 66Z" fill="#c9c4ee"/>'+
   '<path d="M112 29V22A9 9 0 0 1 130 22V29Z" fill="#fff6e8"/><path d="M120 13.200L122.500 13.200L124 21H118.500Z" fill="#4a3a8c"/>'+
   [8,30,112,134].map(rut).join('')+[1.06,1.3,1.62,2.03,2.55,3.2,4.1,5.4,7.4].map((d,k)=>step(k,d)).join('')+
   '<path d="M73 32V19.500H75V22H85V19.500H87V32H85V24H75V32Z" fill="#170c26"/></svg>'
 };
 const things={
  // Seven of them, and the sixth letter: for the player, with the cord of the team on it.
  seven:()=>team([['riko',219,8],['noor',168],['yuna',116],['vega',65],['dash',14],['milo',322,8],['you',270,5]],'TEAM SORA'),
  cord:()=>{const cord=(w,c,more='stroke-linecap="round"',ends=true)=>`<g fill="none" stroke="${c}" stroke-width="${w}" ${more}><ellipse cx="76" cy="47" rx="54" ry="31"/>${ends?'<path d="M77 78Q66 88 50 90M80 78Q92 90 108 93"/>':''}</g>`;
   return paper(CARD,'#fff6e8')+'<path d="M141 7H165V37H141Z" fill="#f0609a"/><path d="M144 34V24A9 9 0 0 1 162 24V34Z" fill="#ffd070"/>'+words(75,60,36,'YOU','#28345e','text-anchor="middle"')+
    cord(12,'#170c26')+cord(7.5,'#54e0d0')+cord(7.5,'#2a8f98','stroke-dasharray="2.4 5.6"',false)+'<circle cx="79" cy="78" r="8" fill="#170c26"/><circle cx="79" cy="78" r="5.600" fill="#54e0d0"/><path d="M75 76.500Q79 80.500 83 76.500" fill="none" stroke="#2a8f98" stroke-width="2"/>'},
  photo:()=>team([['riko',212],['noor',158,8],['vega',96],['dash',28],['milo',334,8],['yuna',268,5]],'TEAM SORA'),
  four:()=>team([['milo',334,8],['dash',28],['vega',96],['you',268,5]],'ROOM FOR MORE'),
  tracks,
  note:()=>paper(CARD,'#fff3d6')+[30,52,74,96].map(y=>`<path d="M8 ${y}H164" stroke="#7fa8c4" stroke-width=".9" opacity=".6"/>`).join('')+story.note.map((t,i)=>words(i<story.note.length-1?13:118,27.5+22*i,12.6,t,'#28345e')).join(''),
  piece:()=>career.piece(chapter)
 };
 // The phone of the player, 71 by 144: who calls, or the picture that somebody sent, which also shows large beside it.
 const phone=(who,picture)=>{
  const {name,color}=story.people[who],c=hue(color);
  return '<g transform="scale(.911)"><rect class="rim" style="stroke-width:7" x="-1" y="-1" width="80" height="160" rx="11"/><rect x="-1"y="-1" width="80" height="160" rx="11" fill="#170c26"/><svg x="4" y="4" width="70" height="150" viewBox="0 0 70 150"><defs><linearGradient id="call" x2="0" y2="1"><stop stop-color="'+c+'"/><stop offset="1" stop-color="#170c26"/></linearGradient></defs><rect width="70" height="150" rx="7" fill="url(#call)"/>'+
   (picture?`<image href="${picture}" x="4" y="74" width="62" height="46" preserveAspectRatio="xMidYMid slice"/>`:`<g transform="translate(20 66) scale(.037)">${hand(who,story.people[who].sign)}</g>`)+
   words(35,18,14,name,'#170c26','text-anchor="middle"')+(picture?'':'<g class="waves" fill="#fff6e8">'+[8,14,22,12,26,16,24,10,15].map((h,i)=>`<rect x="${12+5.3*i}" y="${134-h/2}" width="2.8" height="${h}"/>`).join('')+'</g>')+'</svg></g>'
 };
 const pictureOf=name=>cupPictures[name]||secretPictures[name]||'';
 // The whole picture of a line: call and message are on the phone of the player.
 const drawn=(who,gesture,thing)=>gesture==='call'?hand('you','phone',phone(who)):gesture==='message'?hand('you','phone',phone(who,pictureOf(thing))):hand(who,gesture,things[thing]?.());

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
  const {userData:u}=arm,gesture=lines?.[at]?.[1],up=gesture!=='sink'&&views[shot]?.[4]?.length?1:0;
  u.up=reduceMotion?up:mix(u.up,up,min(1,dt*(up?6:1.5)));u.glad=mix(u.glad,+(gesture==='hail'),min(1,dt*(gesture==='hail'?9:2.4)))
 }
 // Who comes on foot stands at the car of the player.
 const other=()=>chapter?.walks?run:guests?.[0].d||rivals.field[0]?.d;
 function drawArm(){
  const place=views[shot]?.[4],d=other();arm.visible=!!(d&&place?.length);if(!arm.visible)return;
  const [on,side,high,turned,lean]=place,{up,glad}=arm.userData,swing=reduceMotion?0:glad*sin(clockNow*13)*.34+(1-glad)*sin(clockNow*1.7)*.04;
  arm.position.copy(at_(d.s+on,d.offset+side,high+(shot==='behind'?rise:0)-.75*(1-up)));arm.rotation.set(lean<0?-.12:0,turned-heading(d.s),swing+lean);
  // Against the sun it is dark.
  arm.material.color.setScalar(shot==='halo'?.16:1)
 }

 // ---- Someone's car beside the player's, for a scene after a ride without it. How each of them comes: for t from 0
 // to 1 how many metres are still to go, and how far their car is turned. MILO comes too fast and has to back up, DASH
 // slides in, VEGA turns round once; NOOR stood there all the time, and RIKO keeps his distance.
 const ease=t=>t*t*(3-2*t),manners={
  milo:[2.5,t=>t<.66?3.4-52*(1-t/.66)**2.3:3.4*(1-ease((t-.66)/.34)),()=>0],
  dash:[2.1,t=>-46*(1-t)**2.1,t=>-1.45*sin(PI*min(1,1.06*t)**1.5)],
  vega:[2.4,t=>-30*(1-t)**1.9,t=>2*PI*(ease(clamp(t*1.12))-1)],
  noor:[1.5,()=>0,()=>0],riko:[2,t=>-60*(1-t)**2.4,()=>0]
 };
 // list: who, metres on from the player's car and to the right, and how long after the rest they come, if they do
 // so for the shot of all `six`. comes: whether the first is seen to arrive. far: they stand across the road, turned round.
 function visit(list,comes,far){
  guests=list.map(([who,on,right,wait,turn=0,manner=who])=>({who,wait,far,turn,manner,from:wait>=0?1e9:comes&&!reduceMotion?0:-1e9,on:far?26:on,color:story.people[who].color,pose:stance(),
   d:Object.assign(createDrive(rivals.duels[who].car),{offset:aside(run.s+on,run.offset+side_*(far?3.6:right))})}));
  cars=fleet(guests.map(g=>g.d.car),()=>guests);scene.add(cars.root);cars.reset();clearTyres();come(0);graphics.compile(cars.root)
 }
 function come(dt){
  for(const g of guests){
   const [seconds,left,turned]=manners[g.manner],{d,pose}=g,t=clamp((clockNow-g.from)/seconds),was=d.speed,s=run.s+g.on+(g.far?0:clockNow<g.from?-400:left(t));
   if(g.wait>=0&&shot==='six'&&g.from===1e9)g.from=reduceMotion?-1e9:clockNow+g.wait;
   d.speed=dt&&abs(s-d.s)<9?max(0,s-d.s)/dt:0;d.accel=dt?(d.speed-was)/dt:0;d.s=s;pose.yaw=g.far?PI:turned(t)+g.turn;d.drifting=t<1&&abs(sin(pose.yaw/2))>.07;
   g.braking=t>.4&&t<1;pose.wheel=clamp(-.9*sin(pose.yaw),-.55,.55);pose.pitch=mix(pose.pitch,clamp(d.accel*.0012,-.035,.035),min(1,9*dt));
   // Her lamps go on.
   g.dark=g.who==='noor'&&t<1&&(t<.5||t>.6&&t<.72)
  }
  cars.tick(dt,run.time+clockNow+2.19*outro)
 }
 // How high the roof of a car is, beside its aerial, and where an elbow leans out of its window.
 const crown=id=>{const {position:p}=carShape(rivalCar[id].body).attributes;let y=0;for(let i=0;i<p.count;i++)if(abs(p.getX(i))>.3)y=max(y,p.getY(i));return y};
 const elbows={hatch:[-.1,-.7,.94],coupe:[-.25,-.7,.8],rally:[-.1,-.68,1],hyper:[-.1,-.56,.86]};
 // Where the others stop, for the last picture of the five chapters.
 const rest=[['milo',-5.4,2.3,.2],['dash',-6.6,6.9,1],['vega',-13,4.6,1.7],['noor',-7.6,-1.9,2.9]];
 // How far to the side a car can stand: there is a rail 7.5 m from the middle, or further where the road is wide.
 const aside=(s,l)=>clamp(l,-5.7-out(s,-1),5.7+out(s,1));
 // All five at once: on either side of the road before the gate, and coming up to the sun one after the other.
 const teams={gate:[['milo',12,7.9,,-.42],['dash',12,-3.3,,.42],['vega',19,7.9,,-.42],['noor',19,-3.3,,.42],['riko',26,7.9,,-.42]],
  sun:[['milo',-5.4,2.3,.1],['dash',-6.6,6.9,.8],['vega',-13,4.6,1.5],['noor',-9.6,-2.1,2.2,0,'riko'],['riko',2.5,5,2.9]]};
 // Plays a scene and calls done. who: whose car stands there too, or team: all of them; from: the chapter it is in.
 function play(list,{who=null,team=null,indoors=false,from=null}={},done=()=>{}){
  if(!list?.length||practice){done();return}
  lines=list;at=-1;then=done;shot='';clockNow=0;inside=indoors;chapter=from;last=performance.now();
  const shows=name=>list.some(l=>l[3]===name);
  if(inside)opening.enter();else if(team)visit(teams[team],false,false);else if(who)visit([[who,2.5,5],...shows('six')?rest:[]],shows('arrive'),shows('far'));
  if(!inside&&chapter&&list.some(l=>views[l[3]]?.[4]?.length))reach(chapter.id);
  // The arm comes over the roof or out of the window, wherever that is.
  const car=arm&&rivals.duels[chapter.id].car;rise=arm?crown(car)-crown('hatch'):0;
  views.window[4].splice(0,3,...elbows[car]||[0,0,0]);
  document.body.dataset.scene='';panel.classList.toggle('still',reduceMotion);
  if(!panel.open)panel.showModal();panel.focus();
  next();wake()
 }
 function next(){
  if(!lines)return;
  // First the whole line, then the next one.
  if(at>=0&&typed<1){typed=1;hush();reveal();return}
  if(++at>=lines.length){finish();return}
  const phones=['call','message'],[who,gesture,text,to,thing,more]=lines[at],p=story.people[who],was=lines[at-1]||[],calls=phones.includes(gesture),sent=gesture==='message'?pictureOf(thing):'',rings=calls&&!phones.includes(was[1]);
  if(to&&to!==shot){shot=to;since=clockNow;if(inside)opening.shot(to)}
  panel.className=(p?'talk':'tell')+(p&&!gesture?' bare':'')+(calls?' calls':'')+(text?'':' mute')+(thing&&!calls?' holds':'')+(reduceMotion?' still':'');
  if(p)panel.style.setProperty('--who',hue(p.color));
  if(who!==was[0]||gesture!==was[1]||thing!==was[4]){
   const art=p?drawn(who,gesture,thing):'',old=face.firstChild;
   // A hand that has nothing to say goes down.
   if(!art&&old&&!reduceMotion)old.animate([{transform:'none'},{transform:'translate(20%,75%) rotate(12deg)'}],{duration:240,easing:'cubic-bezier(.5,0,.9,.4)',fill:'forwards'}).onfinish=()=>{if(face.firstChild===old)face.replaceChildren()};
   else face.innerHTML=art;
   if(art&&!reduceMotion)face.animate([{transform:calls?'translateY(60vh)':'translate(34vw,9vh) rotate(9deg)'},{transform:'none'}],{duration:320,easing:'cubic-bezier(.2,1.25,.4,1)'})
  }
  if(sent)photo.src=sent;else photo.removeAttribute('src');
  if(sent&&!reduceMotion)photo.animate([{transform:'translateY(90vh) rotate(8deg)'},{transform:'rotate(-3deg)'}],{duration:420,easing:'cubic-bezier(.2,1.2,.4,1)'});
  $('sceneName').textContent=p?.name||'';$('sceneText').textContent=text;
  $('sceneLive').textContent=(p?.name?p.name+': ':'')+(text||(thing==='piece'?chapter.piece:thing==='note'?story.note.join(' '):''));
  beat=p?beats(who,text):[];spoken=rings?-.4:0;typed=beat.length&&!reduceMotion?0:1;reveal();
  hush();if(rings)buzz();if(gesture!=='message')speak(who,text,calls&&'phone',rings?.4:0);
  if(thing==='piece'&&was[4]!=='piece')jukebox.sting('piece');
  if(more==='siren'&&was[5]!==more)wail();
  if(more>0){world.gate?.cue(more);chime(more)}
 }
 // A siren a few streets away, that comes and goes.
 function wail(){
  if(!audio||muted)return;
  const t=audio.currentTime,o=audio.createOscillator(),far=audio.createBiquadFilter(),gain=audio.createGain();
  o.type='sawtooth';far.type='lowpass';far.frequency.value=950;gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.022,t+1.6);gain.gain.linearRampToValueAtTime(0,t+7);
  o.frequency.setValueAtTime(560,t);for(let i=1;i<9;i++)o.frequency.linearRampToValueAtTime(i%2?1080:560,t+.9*i);
  o.connect(far).connect(gain).connect(fxBus);o.start(t);o.stop(t+7.1)
 }
 // ---- How they talk: no words, but a short sound with every other letter, as high as their voice is and
 // with the mouth they have (`voice` in story.js). Each is made here once: a string of pulses that rings
 // in three hollows. When a letter comes, in seconds, with a breath after a comma and a full stop:
 const beats=(who,text)=>{let t=0;const pace=story.people[who].voice?.[3]||32;return [...text].map((c,i)=>{const at=t;t+=1/pace+(text[i+1]===' '&&{',':.09,'.':.22,'!':.18,'?':.24,'…':.3}[c]||0);return at})};
 const voices={};let line=null;
 function voice(who){
  const [hz,long,mouth]=story.people[who].voice,rate=audio.sampleRate,n=Math.ceil(long*rate),b=audio.createBuffer(1,n,rate),d=b.getChannelData(0);
  const hollows=mouth.map((f,i)=>{const r=Math.exp(-PI*(75+45*i)/rate);return [2*r*cos(2*PI*f/rate),-r*r,[1,.62,.3][i]*(1-r),0,0]});
  let phase=0,was=0,power=0;
  for(let i=0;i<n;i++){
   const x=i/n;phase=(phase+hz*(1.09-.15*x)/rate)%1;
   const flow=phase<.46?sin(PI*phase/.46)**2:0,push=(flow-was)*rate/hz/6+.12*flow;was=flow;let v=0;
   for(const q of hollows){const y=q[2]*push+q[0]*q[3]+q[1]*q[4];q[4]=q[3];q[3]=y;v+=y}
   d[i]=v*min(1,i/rate/.003)*exp(-2.6*x*x)*min(1,(1-x)*6);power+=d[i]**2
  }
  // All equally loud.
  const k=.2/sqrt(power/n);for(let i=0;i<n;i++)d[i]=clamp(d[i]*k,-.95,.95);
  return b
 }
 const hush=()=>{if(!line)return;const t=audio.currentTime;line.out.gain.setTargetAtTime(0,t,.012);for(const n of line.sounds)n.stop(t+.07);line=null};
 // far: over the 'phone' or the 'radio', after `wait` seconds.
 function speak(who,text,far='',wait=0){
  hush();if(!story.people[who]?.voice||!text||!audio||muted)return;
  const out=audio.createGain(),from=audio.currentTime+.02+wait,sounds=[];out.gain.value=far==='radio'?.6:.37;
  if(far){const low=audio.createBiquadFilter(),high=audio.createBiquadFilter();low.type='highpass';low.frequency.value=520;high.type='lowpass';high.frequency.value=2900;out.connect(low).connect(high).connect(far==='radio'?fxBus:audio.destination)}
  else out.connect(audio.destination);
  voices[who]||=voice(who);let k=0,loud=false;
  beats(who,text).forEach((t,i)=>{
   if(!/[\p{L}\d]/u.test(text[i])){k=0;return}
   // Who shouts a word goes up, and so does the end of a question.
   if(!k)loud=/^\p{Lu}{2}/u.test(text.slice(i));if(k++%2)return;
   const n=audio.createBufferSource(),gain=audio.createGain();n.buffer=voices[who];gain.gain.value=loud?1.25:1;
   n.playbackRate.value=(loud?1.15:1)*(text.endsWith('?')?1+.2*clamp((i-text.length+9)/9):1)*(.97+.06*Math.random());n.connect(gain).connect(out);n.start(from+t);sounds.push(n)
  });
  line={out,sounds}
 }
 // A lamp of the gate comes on: each a step up the tune of YUNA, and with the sixth the gate opens.
 function chime(n){
  if(!audio||muted)return;
  const t=audio.currentTime,key=[57,62,64,66,69,74][n-1];[[0,.07,2.4],[12,.035,1.6],[19,.016,.9]].forEach(([up,much,long])=>note(key+up,long,much,t,fxBus));
  if(n===6)[50,57,62,66,69,74,78,81].forEach((key,i)=>note(key,3.4,.034,t+.7+.13*i,fxBus))
 }
 // Their phone hums twice before anybody speaks.
 function buzz(){
  if(!audio||muted)return;
  const t=audio.currentTime,o=audio.createOscillator(),low=audio.createBiquadFilter(),gain=audio.createGain();o.type='square';o.frequency.value=152;low.type='lowpass';low.frequency.value=620;gain.gain.value=0;
  for(const at of [0,.2]){gain.gain.setTargetAtTime(.075,t+at,.008);gain.gain.setTargetAtTime(0,t+at+.13,.012)}
  o.connect(low).connect(gain).connect(audio.destination);o.start(t);o.stop(t+.45)
 }
 // The words run in from the left as they are spoken.
 function reveal(){const t=$('sceneText'),all=t.textContent,k=Math.round(typed*all.length);if(typed>=1)t.replaceChildren(all);else{const rest=document.createElement('span');rest.textContent=all.slice(k);rest.className='unsaid';t.replaceChildren(all.slice(0,k),rest)}}
 function finish(){
  if(!lines)return;
  lines=null;hush();if(inside)opening.leave();inside=false;
  if(cars){cars.root.removeFromParent();if(audio)cars.sound(audio.currentTime,false);clearTyres()}
  arm?.removeFromParent();guests=cars=arm=null;
  delete document.body.dataset.scene;if(panel.open)panel.close();face.replaceChildren();photo.removeAttribute('src');
  const done=then;then=null;done();if(!lines&&!career.open)window.draw()
 }
 // Its own frames, as the game draws none while it waits.
 function wake(){if(!due&&lines){due=true;requestAnimationFrame(frame)}}
 function frame(now){
  due=false;if(!lines)return;
  advance(min(.05,max(0,(now-last)/1000)));last=now;if(!lines)return;
  window.draw();if(inside)volume();if(cars&&audio)cars.sound(audio.currentTime,guests.some(g=>g.d.speed>1));wake()
 }
 function advance(dt){
  clockNow+=dt;if(inside)opening.tick(dt);if(arm)moveArm(dt);if(guests)come(dt);
  // A line without anybody or a word goes on by itself: a car that comes.
  if(!lines[at][0]&&!lines[at][2]&&clockNow-since>(reduceMotion?0:2.7)){next();return}
  if(typed<1){spoken+=dt;const k=beat.findIndex(t=>t>spoken);typed=k<0?1:k/beat.length;reveal()}
 }
 // After dark two lamps light the picture (graphics.js): a warm one beside the camera, and one
 // beyond the cars in the colour of who is there.
 const lamps=[{p:V(),r:1,g:.8,b:.6,power:0},{p:V(),r:1,g:1,b:1,power:0}];
 // The eye of a scene outside, instead of the one behind the car.
 function aim(s){
  const [eye,look,fov,glide,place]=views[shot]||views.grid,t=reduceMotion?0:min(14,clockNow-since),from=place&&other(),o=from?from.offset:run.offset,[key,rim]=lamps;
  // The way it faces, its right side, which is left in a mirrored world, and how much higher or lower that car is.
  const way=from&&guests?.[0].far?-1:1,right=way*side_,up=shot==='behind'?rise:0,spot=([on,side,high],k=0)=>at_(s+way*(on+glide[0]*k),o+right*(side+glide[1]*k),high+up+glide[2]*k);
  if(from)s=from.s;
  key.p.copy(at_(s+way*eye[0]*.8,o+right*eye[1]-1.6*side_,2.8));key.power=2.5+5.5*night.value;
  rim.p.copy(at_(run.s-4.6,run.offset+6.4*side_,3));rim.power=11*night.value;if(chapter)Object.assign(rim,new T.Color(story.people[chapter.id].color));
  // Police that isn't in the picture yet: red and blue by turns from behind, slowly.
  if(lines?.[at]?.[5]==='siren'&&!reduceMotion){const beat=sin(clockNow*4.2);rim.p.copy(at_(run.s-9,run.offset+4*Math.sign(beat),1.7));rim.power=26*abs(beat);Object.assign(rim,beat>0?{r:1,g:.03,b:.06}:{r:.05,g:.16,b:1})}
  if(cars)cars.draw();if(arm)drawArm();
  camera.position.copy(spot(eye,t));camera.lookAt(spot(look));camera.fov=fov*(camera.aspect<1.5?1.12:1)
 }
 const at_=(s,l,h)=>window.at(s,l,h),side_=world.mirrored?-1:1;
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
 return {play,hand,phone,speak,views,things:Object.keys(things),next,skip:finish,advance,aim,draw:()=>opening.draw(),get on(){return !!lines&&!inside},get indoors(){return !!lines&&inside},get lamps(){return lamps},get playing(){return !!lines},get clock(){return clockNow},get line(){return lines?.[at]},get guests(){return guests||[]}}
})();
