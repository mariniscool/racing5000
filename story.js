'use strict';
// The career: who is who, what is said, what each step asks and what it pays. Five drivers
// were Yuna's team, each has a piece of the map to the road she drove one night, and each
// chapter ends in a duel for it. This file also keeps how far the player is, in this
// browser only. It has no DOM or WebGL and loads before the page picks its world; career.js
// drives the steps, scenes.js plays the scenes. Nobody ever shows their face, only a hand.
//
// A step:
//  id               its name in what is stored and in ?career=<id>: never change one
//  kind             ride, race, chase, drift, secret (a time trial with a find in it), duel
//  road, look       where, and by which other light and weather of the cups (cups.js)
//  level, goal      how hard, and what it takes: the place in a race, takedowns in a chase,
//                   the medal of a drift run (1 is BRONZE)
//  heat             which race it is; always the same, so another try is a fair one
//  crew             who else drives: names of `people`, in the order of `drivers` (rivals.js)
//  car              the only car that will do, where the story asks for it
//  pays             once, on top of what the ride itself pays (money.js)
//  before, after, lost  scenes: a list of [who, gesture, words, shot, thing]. who is null for
//                   what nobody says, `you` for the hands of the player. A gesture is one of
//                   hands.js; `hail` and `sink` are the arm behind the car, `call` and `message`
//                   the phone. A shot (scenes.js) stays until the next one. thing: what the hand
//                   holds, note, photo or piece, or the picture of a message
//  radio            what the other says on the way: [share of the road, words when the
//                   player leads, words when they don't]
const story=(()=>{
 // Nobody shows their face: `wear` has the colours of what hands.js draws, each lit, in shade
 // and where it shines, and `sign` is the gesture that stands for them. All who were in the
 // team still wear the same cord round their wrist.
 const cord='54e0d0 2a8f98',people={
  milo:{name:'MILO',sign:'cross',color:0x2f7df0,wear:{sleeve:'2f7df0 1c4db0 6aa6ff',stripe:'ffa564 c8603c',band:'f0609a a83a78',cuff:'fff6e8 c9b6cc',glove:'ffeed2 d2ab9c fffaf0',pad:'2f7df0 1c4db0 6aa6ff',strap:'2f7df0 1c4db0 6aa6ff',hole:'f0b184 c67a5c',skin:'f0b184 c67a5c',nail:'ffd8bc dd9f82 fff0e4',cord,patch:'ffd9b0 d79a78'}},
  dash:{name:'DASH',sign:'salute',color:0xf6b21c,wear:{sleeve:'f6b21c c06a1c ffdc6e',cuff:'f7e6cc c49c86',glove:'6b3f34 40222a a4685a',strap:'4a2a2a 2c161e 7a4a44',hole:'c9875e 95553f',skin:'c9875e 95553f',nail:'e8b08c b87858 f8d8c0',cord,watch:'d9dbe8 8f8aa8 ffffff',face:'fff6e8 c9bcd0'}},
  vega:{name:'VEGA',sign:'peace',color:0x7a4de8,wear:{sleeve:'7a4de8 4a2a9c b394ff',cuff:'f272a8 a83a78',glove:'33284a 1e1630 66568a',strap:'f272a8 a83a78 ffb0d0',hole:'8f5a44 5f3630',skin:'8f5a44 5f3630',nail:'ff7ab8 c04488 ffd0e6',cord,patch:'ffd23f c8902c'}},
  noor:{name:'NOOR',sign:'up',color:0xf2ede4,wear:{sleeve:'f2ede4 b9a9c4 ffffff',stripe:'e0483c 962840',band:'3a6fd0 24458c',cuff:'f2ede4 b9a9c4',glove:'fffaf2 c3b2ca ffffff',strap:'e0483c 962840 ff8a70',pad:'c9c2d4 9486a6 e8e2f0',cord}},
  riko:{name:'RIKO',sign:'stop',color:0xe0283c,wear:{sleeve:'e0283c 8e1838 ff6a68',stripe:'fff6e8 c9b6cc',band:'e0283c 8e1838',glove:'3a3148 221a30 6f6288',strap:'221a30 170f22 4c4262',pad:'5a4e70 3a3048 9286aa',skin:'e8b890 b87c64',nail:'f8dcc4 cc9c80 fff0e4',cord}},
  yuna:{name:'YUNA',sign:'wave',color:0x54e0d0,wear:{sleeve:'fff2dc d0b2b8 ffffff',cuff:'fff2dc d0b2b8',skin:'f3c39a c98a6a',nail:'ffe0c8 dca488 fff4ea',cord}},
  // The hands of who plays.
  you:{name:'',color:0x2f8088,wear:{sleeve:'3c4470 232848 6a74a8',cuff:'fff2dc d0b2b8',glove:'2f8088 1c4c60 6ec4c4',strap:'ffa564 c8603c',skin:'1e2a48 141c34'}},
  ren:{name:'REN',color:0x1f8f9c},aiko:{name:'AIKO',color:0xf272a8},lou:{name:'LOU',color:0x5fd6ac},kai:{name:'KAI',color:0xf58220},tess:{name:'TESS',color:0xb9c0c8}
 };
 // What Yuna left on the seat of her car.
 const note=['She likes the sunset road.','Take her out.','— Y.'];
 const chapters=[
  {id:'milo',title:'JUST IN CASE',car:'HATCHBACK',piece:'THE ROAD IS NOT',steps:[
   {id:'wake',kind:'ride',road:'sunset',car:'coupe',pays:4000,title:'TAKE HER OUT',goal:0,about:'Drive the old coupé over Sunset Pass, all the way to the end',
    before:[
     [null,'','A garage by the sea. The sign said: FOR SALE, CAR INCLUDED.','dark'],
     [null,'','Nobody had opened this door in two years.','door'],
     [null,'','Under a sheet stood a coupé.','sheet'],
     [null,'','On the seat lay a photo and a note.','car'],
     ['you','hold','Six hands. No names.','car','photo'],
     ['you','hold','','car','note'],
     [null,'','She started at once.','start']],
    after:[
     ['milo','hail','That engine! I heard it all the way from the harbour! YUNA!','behind'],
     ['milo','sink','…Oh. You\'re not Yuna.','behind'],
     ['milo','point','That\'s her car, though. How did you get it to start?','both'],
     ['milo','open','Okay. That was me. I charged the battery. Every month, for two years.','them'],
     ['milo','cross','Just in case.','them'],
     ['milo','thumb','I\'m Milo! We race on Sunrise Pass tomorrow. Come! She\'d want to get out.','both']]},
   {id:'party',kind:'race',road:'sunrise',level:1,goal:3,heat:4,crew:['ren','aiko','lou','kai','milo'],pays:5000,title:'THE LOCALS',about:'Finish in the top three on Sunrise Pass',
    before:[
     ['milo','wave','You came! Meet the locals. They\'re really nice. Except on the road.','grid'],
     ['milo','hold','There were six of us once. Team Sora. Yuna was the fastest.','car','photo'],
     ['milo','three','Top three, and I\'ll tell you what happened to her.','grid']],
    after:[
     ['milo','hail','You drive like you\'re arguing with the road. I love it!','behind'],
     ['milo','up','So. One night she went to find Sky Road. It\'s above the clouds, and it isn\'t on any map.','them'],
     ['milo','open','In the morning her car was back in the garage. Engine still warm. No Yuna.','both'],
     ['milo','limp','After that the others stopped talking. To me, and to each other.','them'],
     ['milo','fist','Race me! Just us, all the way up Sunset Pass. Win, and I\'ll show you something.','both']],
    lost:[['milo','thumb','They do that to everybody the first time. Again?','meet']]},
   {id:'milo',kind:'duel',road:'sunset',look:'day',heat:1,pays:8000,title:'JUST US',about:'Beat MILO to the top of Snow Peak',
    before:[
     ['milo','hail','Yuna taught me every jump on this road!','window'],
     ['milo','fist','I take all of them. ALWAYS. Try to keep up!','both']],
    after:[
     ['milo','flat','Nobody\'s passed me up here since her.','behind'],
     ['milo','pinky','Okay. A deal\'s a deal. This came in the mail, the morning after. No name on it.','them'],
     ['milo','hold','','both','piece'],
     ['milo','hold','It\'s a piece of a map. I think the others each got one too. Nobody says so.','both','piece'],
     ['milo','cross','People don\'t send half a sentence if they\'re not coming back.','them'],
     ['milo','point','Start with Dash. He\'s easy to find. Just follow the sirens!','both']],
    lost:[['milo','little','Ha! THIS close! Again? Please say again!','meet']],
    radio:[[.02,'Here we goooo!','Here we goooo!'],[.2,'Hey! Wait for me!','See that? EVERY jump!'],[.42,'You\'re doing the thing she did!','Mist! I love the mist!'],[.62,'How are you so FAST in that old thing?','You can still catch me, you know!'],[.84,'No no no, almost there!','I can see the top!']]}]},
  {id:'dash',title:'TEN MINUTES',car:'COUPÉ',piece:'FOR THE FASTEST.',steps:[]},
  {id:'vega',title:'NOBODY WATCHING',car:'ROADSTER',piece:'IT OPENS',steps:[]},
  {id:'noor',title:'FOOTPRINTS',car:'RALLY CAR',piece:'WHEN ALL FIVE',steps:[]},
  {id:'riko',title:'THE SIGN',car:'HYPERCAR',piece:'COME TOGETHER.',steps:[]}];
 chapters.forEach((c,i)=>{c.number=i+1;c.steps.forEach((s,n)=>Object.assign(s,{chapter:c,number:n+1}))});
 const steps=chapters.flatMap(c=>c.steps),find=id=>steps.find(s=>s.id===id);

 // What is kept: the ids of the steps that are done, and of those whose first scene was seen.
 const KEY='sora-career';
 let memory=null;
 const list=a=>Array.isArray(a)?[...new Set(a.filter(x=>typeof x==='string'))]:[];
 const clean=s=>{s=s&&typeof s==='object'&&!Array.isArray(s)?s:{};return {...s,done:list(s.done),seen:list(s.seen)}};
 // What this page couldn't store and what another tab did both count.
 function read(){
  let kept=null;try{kept=JSON.parse(localStorage.getItem(KEY))}catch{}
  const s=clean(kept);return memory?{...memory,...s,done:list([...s.done,...memory.done]),seen:list([...s.seen,...memory.seen])}:s
 }
 function write(s){try{localStorage.setItem(KEY,JSON.stringify(s));memory=null}catch{memory=s}}
 // Adds to `done` or `seen`; false if it was there before.
 const mark=(kind,id)=>{const s=read();if(s[kind].includes(id))return false;s[kind].push(id);write(s);return true};
 const done=id=>read().done.includes(id);
 // The first step that isn't done; undefined when all are.
 const next=()=>{const {done}=read();return steps.find(s=>!done.includes(s.id))};
 const open=s=>!!s&&(done(s.id)||s===next());
 // The world of the step in ?career=<id>, if the player has come that far.
 function pick(query){
  const step=find(query.get('career'));if(!step||query.get('practice')||!open(step))return null;
  const {about,...look}=cups.looks[step.road][step.look]||{};
  return {...worlds[step.road],...look,mirrored:!!step.mirrored,episode:step}
 }
 return {people,note,chapters,steps,find,done,next,open,pick,win:id=>mark('done',id),see:id=>mark('seen',id),seen:id=>read().seen.includes(id),
  retry(){if(memory)write(read())},get saved(){return !memory}}
})();
