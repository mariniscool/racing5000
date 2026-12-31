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
//  find, found      the secret place it asks for, and what is said there
//  mirrored         the road turned over, as in the cups
//  car              the only car that will do, where the story asks for it
//  asks             what it takes in a few words, where that isn't clear from its kind
//  teams            how all five stand there before and after it (`teams` in scenes.js)
//  crowd, empty     people with their phones up along the drift zones, or nobody at all; a number
//                   for `empty`: nobody from that metre on
//  pays             once, on top of what the ride itself pays (money.js)
//  before, after    scenes: a list of [who, gesture, words, shot, thing, 'siren']. who is null for
//                   what nobody says, `you` for the hands of the player. A gesture is one of
//                   hands.js, or '' where a hand adds nothing to the words; `hail` and `sink` are the arm behind the car, `call` and `message`
//                   the phone. A shot (scenes.js) stays until the next one. thing: what the hand
//                   holds (`things` in scenes.js), or the picture of a message. A line of
//                   nobody without words goes on by itself: somebody comes driving. With
//                   'siren' the light of police behind the car falls on it, with a number that
//                   many lamps of the gate burn (`seal` in props-sky.js)
//  radio            what is said on the way: [share of the road, words, words when the
//                   player doesn't lead, who when it isn't the one of the chapter]
//  lost             what is said at the start of the next try, such lines in turn
const story=(()=>{
 // Nobody shows their face: `wear` has the colours of what hands.js draws, each lit, in shade
 // and where it shines, and `sign` is the gesture that stands for them. All who were in the
 // team still wear the same cord round their wrist. `voice`: nobody says a word out loud, they make
 // a short sound with every other letter (scenes.js): how high (Hz), how long (s), where their
 // mouth rings (Hz), and how many letters a second they talk.
 const cord='54e0d0 2a8f98',people={
  milo:{name:'MILO',voice:[285,.052,[720,1450,2900],31],sign:'cross',color:0x2f7df0,wear:{sleeve:'2f7df0 1c4db0 6aa6ff',stripe:'ffa564 c8603c',band:'f0609a a83a78',cuff:'fff6e8 c9b6cc',glove:'ffeed2 d2ab9c fffaf0',pad:'2f7df0 1c4db0 6aa6ff',strap:'2f7df0 1c4db0 6aa6ff',hole:'f0b184 c67a5c',skin:'f0b184 c67a5c',nail:'ffd8bc dd9f82 fff0e4',cord,patch:'ffd9b0 d79a78'}},
  dash:{name:'DASH',voice:[158,.058,[620,1180,2500],28],sign:'salute',color:0xf6b21c,wear:{sleeve:'f6b21c c06a1c ffdc6e',cuff:'f7e6cc c49c86',glove:'6b3f34 40222a a4685a',strap:'4a2a2a 2c161e 7a4a44',hole:'c9875e 95553f',skin:'c9875e 95553f',nail:'e8b08c b87858 f8d8c0',cord,watch:'d9dbe8 8f8aa8 ffffff',face:'fff6e8 c9bcd0'}},
  vega:{name:'VEGA',voice:[232,.062,[560,1750,2900],26],sign:'peace',color:0x7a4de8,wear:{sleeve:'7a4de8 4a2a9c b394ff',cuff:'f272a8 a83a78',glove:'33284a 1e1630 66568a',strap:'f272a8 a83a78 ffb0d0',hole:'8f5a44 5f3630',skin:'8f5a44 5f3630',nail:'ff7ab8 c04488 ffd0e6',cord,patch:'ffd23f c8902c'}},
  noor:{name:'NOOR',voice:[196,.07,[420,980,2400],20],sign:'up',color:0xf2ede4,wear:{sleeve:'f2ede4 b9a9c4 ffffff',stripe:'e0483c 962840',band:'3a6fd0 24458c',cuff:'f2ede4 b9a9c4',glove:'fffaf2 c3b2ca ffffff',strap:'e0483c 962840 ff8a70',pad:'c9c2d4 9486a6 e8e2f0',cord}},
  riko:{name:'RIKO',voice:[92,.078,[480,900,2250],21],sign:'stop',color:0xe0283c,wear:{sleeve:'e0283c 8e1838 ff6a68',stripe:'fff6e8 c9b6cc',band:'e0283c 8e1838',glove:'3a3148 221a30 6f6288',strap:'221a30 170f22 4c4262',pad:'5a4e70 3a3048 9286aa',skin:'e8b890 b87c64',nail:'f8dcc4 cc9c80 fff0e4',cord}},
  yuna:{name:'YUNA',voice:[262,.078,[520,1250,2700],23],sign:'wave',color:0x54e0d0,wear:{sleeve:'fff2dc d0b2b8 ffffff',cuff:'fff2dc d0b2b8',skin:'f3c39a c98a6a',nail:'ffe0c8 dca488 fff4ea',cord}},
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
     [null,'','','arrive'],
     ['milo','hail','That engine! I heard it all the way from the harbour! YUNA!','behind'],
     ['milo','sink','…Oh. You\'re not Yuna.','behind'],
     ['milo','point','That\'s her car, though. And it STARTED! I knew it would!','both'],
     ['milo','','I climb in through the window every month and charge the battery. For two years now.','them'],
     ['milo','cross','Just in case.','them'],
     ['milo','thumb','I\'m Milo! We race on Sunrise Pass tomorrow. Come! She\'d want to get out.','both']]},
   {id:'party',kind:'race',road:'sunrise',level:1,goal:3,heat:4,crew:['ren','aiko','lou','kai','milo'],pays:5000,title:'THE LOCALS',about:'Finish in the top three on Sunrise Pass',
    before:[
     ['milo','wave','You came! Meet the locals. They\'re really nice. Except on the road.','line'],
     ['milo','hold','There were six of us once. Team Sora. Yuna was the fastest.','car','photo'],
     ['milo','three','Top three, and I\'ll tell you what happened to her.','grid']],
    after:[
     ['milo','hail','You drive like you\'re arguing with the road. I love it!','behind'],
     ['milo','up','So. One night she went to find Sky Road. It\'s above the clouds, and it isn\'t on any map.','them'],
     ['milo','','In the morning her car was back in the garage. Engine still warm. No Yuna.','both'],
     ['milo','limp','After that the others stopped talking. To me, and to each other.','them'],
     ['milo','fist','Race me! Just us, all the way up Sunset Pass. Win, and I\'ll show you something.','both']],
    lost:[['milo','thumb','They do that to everybody the first time. Again?']],
    radio:[[.02,'GO GO GO!'],[.36,'Look at you! You\'re DOING it!','They\'re not THAT fast! Go!'],[.72,'I TOLD them you were good!','There\'s still time! Loads of time!']]},
   {id:'milo',kind:'duel',road:'sunset',look:'day',heat:1,pays:8000,title:'JUST US',about:'Beat MILO to the top of Snow Peak',
    before:[
     ['milo','hail','Yuna taught me every jump on this road!','window'],
     ['milo','fist','I take all of them. ALWAYS. Try to keep up!','both']],
    after:[
     ['milo','hail','Nobody\'s passed me up here since HER!','behind'],
     ['milo','pinky','Okay. A deal\'s a deal. This was in my mailbox, the morning after. No name on it.','them'],
     ['milo','hold','','both','piece'],
     ['milo','hold','It\'s a piece of a map. I think the others each got one too. Nobody says so.','both','piece'],
     ['milo','cross','People don\'t send half a sentence if they\'re not coming back.','them'],
     ['milo','point','Start with Dash. He\'s easy to find. Just follow the sirens!','both']],
    lost:[['milo','little','Ha! THIS close! Again? Please say again!']],
    radio:[[.02,'Here we goooo!','Here we goooo!'],[.2,'Hey! Wait for me!','See that? EVERY jump!'],[.42,'You\'re doing the thing she did!','Mist! I love the mist!'],[.62,'How are you so FAST?','You can still catch me, you know!'],[.84,'No no no, almost there!','I can see the top!']]}]},
  {id:'dash',title:'TEN MINUTES',car:'COUPÉ',piece:'FOR THE FASTEST.',steps:[
   {id:'sirens',kind:'chase',road:'tokyo',look:'firstlight',level:1,heat:1,pays:5000,title:'FOLLOW THE SIRENS',about:'Shake off the police all the way through Tokyo',
    before:[
     ['dash','call','So you\'re the one who woke up Yuna\'s car. Who are you?','high'],
     ['dash','call','Never mind. The police would like to know that too.','car',null,'siren'],
     ['dash','call','House rule: nobody brakes. See you at the other end.','meet',null,'siren']],
    after:[
     [null,'','','arrive'],
     ['dash','hail','There you are! Did they follow you? No? Shame.','behind'],
     ['dash','salute','I\'m Dash. Sorry about the police. They\'re sort of mine.','both'],
     ['dash','','So her car still runs. That\'s Milo\'s work, isn\'t it?','them'],
     ['dash','thumb','Good kid. Bring him along tomorrow. I\'ll bring tyres.','both']],
    lost:[['dash','call','Happens to me every week. Again?']],
    radio:[[.02,'There they are. Wave.'],[.35,'I once lost them by parking.'],[.68,'You\'re good at this. That\'s a bit worrying.'],[.9,'Nearly out. Pity.']]},
   {id:'rule',kind:'race',road:'sunrise',look:'evening',level:2,goal:3,heat:2,crew:['ren','tess','kai','milo','dash'],pays:6000,title:'THE HOUSE RULE',about:'Finish in the top three on Sunrise Pass, into the night',
    before:[
     ['milo','wave','DASH! You came! You actually CAME!','line'],
     ['dash','salute','Hey, kid. Two years. You got loud.','grid'],
     ['dash','','House rule. Nobody brakes.','car'],
     ['milo','point','That\'s not a rule. That\'s just YOU.','grid']],
    after:[
     ['dash','watch','She called me that night. "Give me ten minutes without police."','both'],
     ['dash','','I gave her forty.','them'],
     ['dash','','She didn\'t say what for. I didn\'t ask. I always ask.','them'],
     ['milo','limp','You could\'ve told me.','both'],
     ['dash','','Yeah, kid. I could\'ve.','them']],
    lost:[['dash','','Somebody braked. I\'m not saying who.']],
    radio:[[.02,'No brakes!'],[.34,'Look at that. Milo, are you seeing this?','You lifted. I heard that.'],[.7,'She\'d have liked you.','Plenty of road left. Use all of it.']]},
   {id:'rude',kind:'chase',road:'sunset',look:'rain',level:1,goal:2,heat:3,pays:7000,title:'RUDE',about:'Push two police cars off the road with your nitro, and get away',
    before:[
     ['dash','call','They\'ve parked in front of my house. All of them. Rude.','high'],
     ['dash','call','Go and make some noise for me? Use your nitro. They hate nitro.','car'],
     ['dash','call','Two of them off the road will do. I\'m not greedy.','meet',null,'siren']],
    after:[
     ['dash','hail','I live right there! I heard ALL of it from my kitchen!','behind'],
     ['dash','','That\'s what I did for her that night. Be loud, and go the wrong way.','both'],
     ['dash','point','Tokyo. Tonight. You and me. It\'s going to pour. Can\'t wait.','them']],
    lost:[['dash','call','They\'re back. One of them is using my garden hose.'],['dash','call','Still here. They\'ve ordered pizza. To MY house.']],
    radio:[[.02,'Oh, they\'re leaving. After you.'],[.32,'I\'m making tea. Take your time.'],[.64,'Is that you I hear? Lovely.'],[.88,'Kettle\'s on. Come home.']]},
   {id:'dash',kind:'duel',road:'tokyo',look:'squall',heat:1,pays:10000,title:'NO BRAKES',about:'Beat DASH through the storm over Tokyo',
    before:[
     ['dash','hail','Look at that rain! Everybody else goes home!','window'],
     ['dash','thumb','If you see brake lights, they\'re not mine.','both']],
    after:[
     ['dash','hail','You took the gap! SHE always took the gap!','behind'],
     ['dash','little','Okay, okay. This was in my mailbox. Two years ago.','them'],
     ['dash','hold','','both','piece'],
     ['dash','hold','"For the fastest." I thought that was me. I bought a LOT of tyres.','both','piece'],
     ['milo','call','You got one TOO? You never SAID!','them'],
     ['dash','','You never asked.','them'],
     ['dash','point','Vega\'s next. She won\'t talk to you. She\'ll perform.','both']],
    lost:[['dash','thumb','You braked. I saw it. It\'s fine. Again?']],
    radio:[[.02,'No brakes!','No brakes!'],[.2,'Oh, you\'re one of THOSE.','That light was green. Greenish.'],[.42,'I can\'t see a thing. It\'s great.','Can you see anything? Me neither.'],[.62,'Okay. NOW I\'m enjoying this.','Careful, this is where I usually crash.'],[.84,'Leave me some road!','Hear that? No sirens. Weird.']]}]},
  {id:'vega',title:'NOBODY WATCHING',car:'ROADSTER',piece:'IT OPENS',steps:[
   {id:'eyes',kind:'drift',road:'sunrise',goal:1,crowd:true,pays:6000,title:'ALL EYES',about:'Drift your way to BRONZE on Sunrise Pass',
    before:[
     [null,'','','arrive'],
     ['vega','hail','So YOU\'RE the one with Yuna\'s car! Darling! Show me!','screen'],
     ['vega','peace','Two thousand phones on this road today. If nobody sees it, it never happened.','both'],
     ['vega','','Slide. Everywhere. Make them gasp.','both']],
    after:[
     ['vega','hail','They LOVED you! Somebody dropped a phone in the sea!','behind'],
     ['vega','ring','Tomorrow, Tokyo. A bigger crowd. Wear something shiny.','them']],
    lost:[['vega','','Polite applause. The worst kind. Again!']],
    radio:[[.02,'And… lights!'],[.32,'Wider! They came to SEE it!'],[.62,'That one\'s going on a poster.'],[.88,'Big finish, darling. BIG.']]},
   {id:'house',kind:'drift',road:'tokyo',goal:2,crowd:true,pays:7000,title:'FULL HOUSE',about:'Drift your way to SILVER in Tokyo',
    before:[
     ['vega','peace','Sold out. And I don\'t even sell tickets.','both'],
     ['milo','call','She\'s doing the voice! She only does the voice when she\'s nervous!','both'],
     ['vega','up','I can HEAR you, Milo.','them']],
    after:[
     ['vega','open','Now THAT was a show.','both'],
     ['vega','','You know, Yuna told me about that road. Above the clouds. Nobody there.','them'],
     ['vega','','I said a road nobody can see is worth nothing.','them'],
     ['vega','','She laughed. The next night she went.','both']],
    lost:[['vega','','Half of them went for noodles. Again!']],
    radio:[[.02,'Good evening, Tokyo!'],[.32,'Look at all those little screens!'],[.62,'Nobody\'s blinking. Don\'t you blink either.'],[.88,'Leave them wanting more!']]},
   {id:'picture',kind:'race',road:'sunset',look:'day',level:2,goal:3,heat:5,crew:['ren','kai','milo','dash','vega'],pays:8000,title:'FOR THE PICTURE',about:'Finish in the top three on Sunset Pass',
    before:[
     ['milo','wave','Dash! Vega! We\'re FOUR! That\'s nearly six!','line'],
     ['vega','peace','I\'m only here for the picture.','grid'],
     ['dash','thumb','She\'s here for us.','grid']],
    after:[
     ['vega','hold','There. Four hands. I left some room.','both','four'],
     ['vega','','That last stretch, though. It was beautiful. And nobody filmed it. I checked.','them'],
     ['vega','','I can\'t stop thinking about it.','them'],
     ['vega','up','Tonight, Sunrise Pass. No crowd, no phones. I want to know something.','both']],
    lost:[['vega','','Lovely picture. You\'re not in it. Again?']],
    radio:[[.02,'Smile, everybody!'],[.4,'You look good out there.','I can\'t see you from up here!'],[.8,'Fine. You can stand in the middle.','They\'re setting up the camera!']]},
   {id:'vega',kind:'duel',road:'sunrise',look:'evening',empty:true,heat:1,pays:12000,title:'NO PHONES',about:'Beat VEGA over Sunrise Pass, into the night',
    before:[
     ['vega','hail','Listen! …Nothing. Not one person!','screen'],
     ['vega','peace','If I win, nobody will ever know. Horrible. Shall we?','both']],
    after:[
     ['vega','','That was the best run of my life. And nobody saw it.','them'],
     ['vega','','…Oh. Is that what she meant?','them'],
     ['vega','hold','','both','piece'],
     ['vega','hold','"It opens." I always thought it was about a show.','both','piece'],
     ['milo','call','You\'re not doing the voice anymore!','them'],
     ['vega','ring','Go and find Noor. She won\'t tell you a thing. She\'ll show you.','both']],
    lost:[['vega','peace','Nobody saw that either. Lucky you. Again?']],
    radio:[[.02,'No lights. No music.','No lights. No music.'],[.2,'Did you SEE that? No. Nobody did.','I just did a perfect bend. For NOBODY.'],[.42,'It\'s so quiet. And so pretty.','Look at that sky. I never look at the sky.'],[.62,'Oh, you\'re good. I\'d clap, but I\'m driving.','I\'m slower sideways. I don\'t care!'],[.84,'Don\'t you DARE let me win!','Is this what she did? All alone?']]}]},
  {id:'noor',title:'FOOTPRINTS',car:'RALLY CAR',piece:'WHEN ALL FIVE',steps:[
   {id:'there',kind:'secret',road:'sunset',find:'crystal',pays:7000,title:'THERE.',about:'Something glitters in the cliffs before the harbour. Drive in, then on to the finish',
    before:[
     ['noor','message','There.','high','crystal'],
     ['milo','call','She TEXTED you? From her that\'s a HUG!','car']],
    after:[
     [null,'','','arrive'],
     ['noor','up','You looked.','both'],
     ['noor','','Everyone drives past it. Every day.','them'],
     ['noor','point','Next.','both']],
    lost:[['noor','message','Look again.']],found:'Yes.'},
   {id:'lower',kind:'secret',road:'tokyo',find:'platform',pays:7000,title:'LOWER.',about:'A green glow beyond the first jump. Drive in, then on to the finish',
    before:[
     ['noor','message','Lower.','high','platform'],
     ['dash','call','She once sent me a photo of a door. I\'m still looking for that door.','car']],
    after:[
     ['noor','','Yuna sat down there for an hour. Then she asked: is there more?','both'],
     ['noor','','I said no.','them'],
     ['noor','up','There was one more.','them']],
    lost:[['noor','message','Lower than that.']],found:'Quiet, isn\'t it.'},
   {id:'storm',kind:'race',road:'sunset',look:'rain',level:2,goal:2,heat:4,crew:['tess','milo','dash','vega','noor'],pays:9000,title:'GOOD EVENING',about:'Finish in the top two on Sunset Pass, in the rain',
    before:[
     ['noor','up','Rain.','line'],
     ['vega','open','She means: good evening everyone, how lovely to see you after two years.','grid'],
     ['noor','','That.','grid']],
    after:[
     ['noor','','That morning there was fresh snow on Snow Peak.','both'],
     ['noor','hold','','both','tracks'],
     ['noor','hold','Tyre tracks up. Tyre tracks down. And footprints. Only up.','both','tracks'],
     ['milo','limp','You KNEW? Two YEARS, Noor!','both'],
     ['noor','','Nobody asked.','them']],
    lost:[['noor','up','Again.']],
    radio:[[.3,'Hm.','Late.'],[.7,'Good.','Later.']]},
   {id:'noor',kind:'duel',road:'sunrise',look:'dawn',heat:1,pays:14000,title:'LIGHTS OFF',about:'Beat NOOR over Sunrise Pass, out of the night',
    before:[
     ['noor','hail','I drive with my lights off.','window'],
     ['noor','','I know where the road is.','both']],
    after:[
     ['noor','up','You drove well.','both'],
     ['dash','call','THREE words? I\'m framing that!','them'],
     ['noor','hold','','both','piece'],
     ['noor','hold','I told nobody. That was the mistake.','both','piece'],
     ['noor','point','There\'s a gate behind the observatory. Two cars went up that night. One braked.','them'],
     ['noor','','Ask Riko.','both']],
    lost:[['noor','','Again.']],
    radio:[[.02,'…','…'],[.2,'Hm.','Here.'],[.42,'Good line.','Mind the camel.'],[.62,'You see it now.','You look at the lights. Look at the road.'],[.84,'Go.','Sun\'s up.']]}]},
  {id:'riko',title:'THE SIGN',car:'HYPERCAR',piece:'COME TOGETHER.',steps:[
   {id:'no',kind:'chase',road:'sunset',look:'day',level:2,heat:2,pays:9000,title:'NO.',about:'Shake off the police all the way to Snow Peak',
    before:[
     ['riko','call','No.','grid'],
     ['milo','call','He hung up! I didn\'t even SAY anything yet!','car'],
     ['riko','call','They followed you here. Lose them. Then maybe.','meet',null,'siren']],
    after:[
     ['riko','stop','That\'s close enough.','far'],
     ['riko','','You got her car running again. You looked after it.','his'],
     ['riko','','I put that sheet on her, you know.','over'],
     ['riko','fist','One race. Then you leave me alone.','his']],
    lost:[['riko','call','No.']],
    radio:[[.02,'Oh, I know that one. He never gets tired.','','dash'],[.4,'Shall I call them for you? I\'ve got their number.','','dash'],[.8,'Riko\'s watching. He\'s pretending he isn\'t.','','dash']]},
   {id:'five',kind:'race',road:'tokyo',look:'firstlight',mirrored:true,level:3,goal:3,heat:3,crew:['milo','dash','vega','noor','riko'],pays:12000,title:'ALL FIVE',about:'Finish in the top three against the whole team, in a mirrored Tokyo',
    before:[
     ['milo','wave','All FIVE of us on one grid! I\'m NOT crying!','line'],
     ['vega','peace','Somebody film this! …No. Don\'t.','grid'],
     ['noor','up','Good.','grid'],
     ['riko','stop','One race.','grid'],
     ['dash','salute','He missed us.','grid']],
    after:[
     ['riko','','I was there. I drove up behind her.','them'],
     ['riko','open','At the gate she opened her window. "Come with me," she said.','them'],
     ['riko','','And I braked.','both'],
     ['riko','fist','I haven\'t braked since.','both'],
     ['riko','point','Snow Peak, tonight. Be there before the sun is.','them']],
    lost:[['riko','stop','Too slow. Come back.']],
    radio:[[.02,'FIVE! We\'re FIVE!','','milo'],[.34,'Riko, darling, are you smiling?','','vega'],[.42,'No.','','riko'],[.5,'He is.','','noor']]},
   {id:'riko',kind:'duel',road:'sunset',look:'rain',heat:1,pays:20000,title:'BEFORE THE SUN',about:'Beat RIKO to the top of Snow Peak, before the sun comes up',
    before:[
     ['riko','hail','I won\'t wait for you.','window'],
     ['riko','','She waited for me. A whole minute.','both']],
    after:[
     ['riko','','I stood at that gate all night. At dawn she drove back down to me.','both'],
     ['riko','open','She gave me her key. "For someone who wants to know what\'s up there."','them'],
     ['riko','','And five envelopes. I took them round before anybody was awake.','them'],
     ['milo','call','YOU were the MAILMAN?','them'],
     ['riko','','Then she walked back up. I took her car home and put a sign on the door.','them'],
     ['riko','point','Everybody asked about the garage. You asked about the car.','both'],
     ['riko','hold','','both','piece'],
     ['riko','hold','"Come together." I couldn\'t show them. I was the one who braked.','both','piece'],
     ['riko','bare','I never took this off, though.','them'],
     ['vega','call','So. Are we five?','both'],
     ['noor','call','Yes.','both'],
     ['milo','call','YES! I mean. Yes.','both'],
     [null,'','They were all there before the sun was.','six']],
    lost:[['riko','stop','She was faster. Again.']],
    radio:[[.02,'…','Keep up.'],[.2,'Hm.','You brake like I did.'],[.42,'Is that all? No. It isn\'t.','I know this road better than my own hands.'],[.62,'You drive like you want to know.','You still have to WANT it.'],[.84,'Go on, then. GO!','The sun\'s coming. Hurry.']]}]}];
 // The last ride, once the map is whole. YUNA comes on foot (`walks`); `teams` in scenes.js says how the five stand.
 const last={id:'yuna',title:'SKY ROAD',car:'COUPÉ',walks:true,steps:[
   {id:'sky',kind:'duel',road:'sky',car:'coupe',heat:1,pays:50000,teams:['gate','sun'],empty:8700,title:'DON\'T BRAKE',asks:'CATCH THE LIGHT',about:'Over the clouds in Yuna\'s coupé, and into the sun before her light is there',
    before:[
     [null,'','','gate'],
     ['milo','limp','It\'s SHUT? But we brought ALL the pieces!','guard'],
     ['noor','','Read it again.','guard'],
     ['riko','open','"When all five come together." She never meant the paper.','guard'],
     ['milo','up','So… HERE! Milo! I\'m HERE!','lamps',null,1],
     ['dash','salute','Dash. Present, officer.','lamps',null,2],
     ['vega','peace','Vega, darling. Who else.','lamps',null,3],
     ['noor','up','Noor.','lamps',null,4],
     ['riko','calm','Riko. I\'m here.','lamps',null,5],
     ['milo','point','There\'s still one lamp out!','lamps'],
     ['riko','','That one\'s hers. Start her car.','lamps',null,6],
     [null,'','','lamps'],
     ['vega','','Is that… her?','light'],
     ['noor','','Her last ride. The road remembers.','light'],
     ['riko','open','Go with her. I should have.','both']],
    after:[
     [null,'','','sun'],
     ['yuna','hail','You took your time.','behind'],
     ['yuna','','I came up for one sunrise. Then I stayed for the next one.','both'],
     [null,'','','six'],
     ['milo','fist','YUNA! Two YEARS! You could\'ve WRITTEN!','six'],
     ['yuna','thumb','I did. Five letters.','both'],
     ['noor','','Short letters.','both'],
     ['yuna','open','If I\'d come down, you\'d all have followed me again. I wanted you to find each other.','both'],
     ['dash','watch','You said TEN MINUTES.','them'],
     ['yuna','ring','I said AT LEAST ten.','them'],
     ['riko','','I braked.','grid'],
     ['yuna','open','I know. And you\'re here.','grid'],
     ['vega','peace','Nobody filmed any of this. Best morning of my life.','them'],
     ['yuna','','Keep the car. She likes the sunset road.','both'],
     ['yuna','hold','','both','cord'],
     ['yuna','hold','And this one\'s yours. Team Sora is seven now.','both','cord'],
     ['yuna','hold','','both','seven'],
     [null,'','Nobody braked.','dawn']],
    lost:[['riko','calm','She waited a whole minute for me. She\'ll wait for you.'],['milo','fist','She does that! She ALWAYS does that! Again!']],
    radio:[[.02,'We\'re ABOVE the CLOUDS!','','milo'],[.14,'It hums. Do you hear the bridge hum?','','noor'],[.33,'There\'s a whole HARBOUR up here!','','milo'],[.47,'No police for nine kilometres. I feel sick.','','dash'],[.55,'Are those… our HANDS?','','vega'],[.72,'Six mills. One each. Of course she did.','','vega'],[.86,'She\'s right there. Don\'t brake.','','riko']]}]};
 chapters.forEach((c,i)=>{c.number=i+1});last.number=chapters.length+1;for(const c of [...chapters,last])c.steps.forEach((s,n)=>Object.assign(s,{chapter:c,number:n+1}));
 const steps=[...chapters,last].flatMap(c=>c.steps),find=id=>steps.find(s=>s.id===id);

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
  const {about,...look}=cups.looks[step.road]?.[step.look]||{},road=worlds[step.road];
  // At VEGA's shows there are people all along the road (crowd in drift.js), at her duel nobody.
  const sounds=step.empty?road.sounds.filter(o=>!['crowd','fireworks'].includes(o.play)||step.empty!==true&&(o.at?.[0]??o.from)<step.empty):step.crowd?[...road.sounds,{play:'crowd',from:-60,to:1e5,level:.4}]:road.sounds;
  return {...road,...look,sounds,mirrored:!!step.mirrored,episode:step}
 }
 return {people,note,chapters,last,steps,find,done,next,open,pick,win:id=>mark('done',id),see:id=>mark('seen',id),seen:id=>read().seen.includes(id),
  retry(){if(memory)write(read())},get saved(){return !memory}}
})();
