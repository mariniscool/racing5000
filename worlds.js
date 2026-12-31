'use strict';
// A world is one object: its route, its rules and what stands along the road.
// Its file calls addWorld(id,{...}) and index.html loads that file before it
// picks the world of this page: ?world=<id>, or Sunset Pass. Only name, length
// and bends are required; world-test.js is the shortest example, world-sunset.js
// a full one.
//
// World files share one global scope with everything else, so wrap each in
// (()=>{ ... })(). They load before three's scene exists: make materials and
// textures in setup() and use the helpers of scenery.js and road.js (at, box,
// shape, quad, strip, flare, rnd, dr ...) only inside functions. What they
// build is lit and textured by itself; materials.js lists the surfaces.
//
// Places are whole metres s along the road (even ones, except pads, ramps and
// the bus jump), l metres to the side (right is positive) and h metres above it.
// The sea lies at y -8.

// Skies for a world's `light`. Take one and change what differs:
// {...skies.noon,haze:[.002,200]}. ?light=<name> shows any world in one of these.
// A place in the sky is [azimuth, elevation] in radians: azimuth 0 is straight
// ahead along the route (-z) and positive is to the right, so 2.4 is behind you.
// Strengths may go above 1; what is brighter than white blooms.
//  exposure  how bright the picture gets
//  sun       azimuth and elevation of the disc, its colour and brightness
//  light     where light and shadows come from, colour and strength. Keep it .35
//            or higher: from lower down everything stands in shadow
//  sky       colours at the horizon, above it, overhead, and of the ground below
//  glow      the light round the sun: colour, strength, how tight it is
//  ambient   light from the sky, light from the ground, strength
//  haze      density (.0016 is a clear day) and the height it thins over
//  clouds    lit side, shaded side, cover from 0 to 1
//  peaks     mountains painted beyond the land: size, foot, lit side, snow
//  moon      azimuth, elevation, brightness; stars and aurora: 0 to 1
//  lamps     how far street lamps, headlights and windows are on, 0 to 1
//  lift, gamma, gain, saturation   the colour correction, per channel
//  stripes   the speedometer's three stripes, from the outside in
const skies={
 morning:{exposure:1.05,sun:[.62,.2,0xffe2b0,9],light:[.85,.42,0xffca90,3.5],
  sky:[0xffdcb4,0xa9cbe0,0x4a86c6,0x7c7a66],glow:[0xffb870,.55,2.6],ambient:[0xb4cdf0,0x97826c,1.35],
  haze:[.0027,70],clouds:[0xfff0dc,0xa9a6c4,.42],peaks:[.55,0xc9c4cc,0xeed6c4,0xfff1e2],moon:[-.3,.24,0],stars:0,aurora:0,lamps:.12,
  lift:[.012,.008,0],gamma:[1.02,1,.98],gain:[1.03,1,.95],saturation:1.06,
  stripes:[0xffd58a,0xff9a8c,0x7fb0f2]},
 // The sun just over the horizon.
 sunrise:{exposure:1.05,sun:[.27,.035,0xffd9a0,11],light:[.5,.36,0xffb070,3.6],
  sky:[0xffb27c,0xf09a86,0x5a7cc0,0x7c6a5c],glow:[0xff9a50,.8,3],ambient:[0xb4cdf0,0x97826c,1.35],
  haze:[.0022,100],clouds:[0xfff0dc,0xa9a6c4,.42],peaks:[.55,0xb08a9c,0xe8b49c,0xffe0c8],moon:[-.3,.24,0],stars:0,aurora:0,lamps:.3,
  lift:[.012,.008,0],gamma:[1.02,1,.98],gain:[1.03,1,.95],saturation:1.06,
  stripes:[0xffcf8a,0xff8a94,0x9a8cf0]},
 // Morning mist between the trees, with the sun behind it: thick below, gone some 60 m up.
 mist:{exposure:1.05,sun:[.5,.3,0xfff0cc,7],light:[.6,.5,0xffe6b4,3.4],
  sky:[0xe4ead8,0xbcd6d8,0x7fb0cc,0x74826a],glow:[0xfff0c0,.55,1.9],ambient:[0xc2dcdc,0x8a9a74,1.5],
  haze:[.0042,26],clouds:[0xffffff,0xc4d2d2,.2],peaks:[.55,0xb4c8c4,0xd0dcd0,0xf0f4ec],moon:[-.3,.24,0],stars:0,aurora:0,lamps:.3,
  lift:[.01,.014,.01],gamma:[1.02,1.02,1],gain:[1,1.01,.98],saturation:1.04,
  stripes:[0xf4e6cf,0xa9d0d8,0x6f9cc4]},
 noon:{exposure:1,sun:[2.2,.95,0xfff6e2,12],light:[2.2,.85,0xfff0d6,4.1],
  sky:[0xbfe0f2,0x62abe6,0x1c5fb8,0x8b9278],glow:[0xfff2d4,.2,2.4],ambient:[0xb5d6ff,0x9c957c,1.55],
  haze:[.0015,220],clouds:[0xffffff,0xa9bfdc,.52],peaks:[.55,0x9dbdd6,0xc2d4de,0xe9f1f6],moon:[-.3,.24,0],stars:0,aurora:0,lamps:0,
  lift:[0,0,0],gamma:[1,1,1],gain:[1.01,1,.985],saturation:1.1,
  stripes:[0xffe79a,0x74c8ff,0x3f82ea]},
 // Late in the afternoon: long shadows and a golden light.
 afternoon:{exposure:1.04,sun:[.37,.2,0xffdc98,11],light:[.72,.44,0xffc070,4.1],
  sky:[0xffd498,0xdcc0a8,0x4a86c8,0x86744e],glow:[0xffc868,.65,2.7],ambient:[0xb8c4e8,0xa08460,1.5],
  haze:[.0018,170],clouds:[0xffe8bc,0xb494a4,.46],peaks:[.7,0xb898a8,0xe8c094,0xfae0bc],moon:[-.3,.24,0],stars:0,aurora:0,lamps:.15,
  lift:[.012,.004,.006],gamma:[1.02,1,.98],gain:[1.03,1.01,.95],saturation:1.08,
  stripes:[0xffdc8c,0xffa878,0x5c9cec]},
 // Sand in the air, with a pale disc of a sun in it.
 sandstorm:{exposure:1,sun:[2.2,.8,0xffd9a0,1.5],light:[2.2,.8,0xffc888,2],
  sky:[0xe6b87c,0xd8a266,0xb88250,0x9c6f45],glow:[0xffd898,.35,1.8],ambient:[0xf0c492,0xb48a58,1.7],
  haze:[.0052,500],clouds:[0xd8a468,0xb88050,0],peaks:[-1,0xc08850,0xd09a60,0xe0b080],moon:[-.3,.24,0],stars:0,aurora:0,lamps:.6,
  lift:[.014,.006,0],gamma:[1.02,1,.98],gain:[1.03,1,.94],saturation:1.02,
  stripes:[0xffc878,0xf08a5a,0xb86a8c]},
 sunset:{exposure:1.05,sun:[.37,.118,0xffc070,10],light:[.72,.4,0xff9a58,3.7],
  sky:[0xff8a6a,0xc94a78,0x3a2266,0x4a2c44],glow:[0xffa040,.75,3.4],ambient:[0xb4a6ea,0x94646a,1.75],
  haze:[.0022,140],clouds:[0xffa878,0x7a3f74,.44],peaks:[.95,0xa84a78,0xe08478,0xf6b8a0],moon:[-.3,.24,.35],stars:.25,aurora:0,lamps:.35,
  lift:[.012,0,.02],gamma:[1.02,1,.98],gain:[1.03,1,.96],saturation:1.06,
  stripes:[0xffa564,0xf0609a,0x9a70ec]},
 night:{exposure:1.15,sun:[.37,-.16,0xff9a58,0],light:[-.75,.62,0x9fbcff,.95],
  sky:[0x2c4272,0x14224c,0x070c22,0x0c1220],glow:[0x4a5a9a,.12,2],ambient:[0x6f8cd0,0x2e3450,.62],
  haze:[.0024,120],clouds:[0x42558c,0x131b3a,.36],peaks:[.95,0x263a66,0x4a66a4,0x9fb6e6],moon:[-.3,.3,1],stars:1,aurora:0,lamps:1,
  lift:[0,.004,.016],gamma:[.99,1,1.03],gain:[.97,.99,1.05],saturation:1.13,
  stripes:[0xff7ecb,0xa878ff,0x5aa2ff]}
};
const plainWorld={
 name:'',             // on screen, in the title and on the leaderboard
 length:0,            // start to finish, a multiple of 4
 // The road turns `turn` radians (right is positive) over `length` metres:
 // [start, length, turn]. Together they stay within 1.4 of straight ahead
 // (-z), as the land looks up the road by its z. A fourth number banks the
 // road into the bend, in radians at its middle, up to .2: a banked bend pushes
 // the car out less, so it can be sharper. Steering alone holds a bend up to
 // 24 m/s over the root of 49*turn/length, a bit more when banked (bendPace in
 // drive.js): above .12 the coupé at its top speed has to drift, or it hits the wall.
 // Above .7 the inside is too tight for the default side(), 43 m wide.
 bends:[],
 // The road's y at s, from -45 to length + 660, climbing up to .2 a metre. Unless
 // hills is false, climbs slow the car down and descents speed it up.
 height:()=>0,hills:true,
 // Metres of asphalt: 9 to 18, a number or s => metres that changes by .1 or less
 // from one metre to the next. From 11 m up there are two lanes each way, below
 // that one, and no slower cars. Exactly 14 m from 90 m before the bus jump to
 // 260 m after.
 width:14,
 // (s, side) => metres of soft gravel between the asphalt and the edge, 0 to 3,
 // changing as slowly as the width, and none at crossings. Wheels on it slow
 // the car down, but cost no time penalty. A builder finds the edge with
 // out(s, side): the metres it lies further out than on a 14 m road, so what
 // stood at 9.5 m comes to 9.5+out(s,side).
 shoulder:()=>0,
 sectors:null,        // [start, name] for split times and practice; one by default
 district:null,       // s => the name on the HUD; the sector's by default
 // [from, to, height of the hill on top, its fall per metre to the right]. A
 // negative fall goes to the left. On the other side the mountain runs on, so
 // let it fall to the sea. No bank at the mouths, nor at crossings and signs.
 // A fifth value, -1 or 1, opens the tunnel on that side: from 16 m inside each
 // mouth there are pillars 16 m apart with the view between them. side() draws
 // the ground out there as beside the open road. It has to fall away on that
 // side and so has land(): the default ones rise. At least 64 m long.
 tunnels:[],
 flanks:true,         // rock beside the portals, and mountains that follow a road that runs askew
 // Zebra crossings with a pedestrian who walks to `side` (-1: from the right
 // kerb to the left) in one go, whatever the car does, and sets out when the car
 // is `lead` metres away: on a 14 m road about 215 from the right and 395 from
 // the left, more on a wider one, or they aren't in the car's lane by then. Leave
 // room to steer round them. Practice uses one place of each group.
 // For a large junction, span reserves that many metres each way for build()
 // to supply the cross street and markings. The main asphalt remains.
 crossings:[],        // {at:[s, ...], side, lead}
 // On straight road, 11 m wide or more (one width of 12.5 m or more along a ramp,
 // for a truck in the lane beside it), clear of crossings, tunnels, signs and oncoming cars, as [s, lane]:
 // 1.65 is the inner lane, 4.7 the outer. A ramp's s is its lip. The bus jump is a
 // lip in the inner lane, 450 m or more after a crossing, with no ramp in the
 // outer lane for the bus to come by (traffic.js).
 pads:[],ramps:[],busJump:null,
 // seed: the plan of slower cars, above 0. bus: its paint. oncoming: where the
 // car is when one sets out 215 m ahead, in order; they meet some 180 m on,
 // on straight road. Groups of places, [[400,1200],[2100]]: practice picks one
 // of each group and the ranked ride takes the first.
 traffic:{seed:7,bus:0,oncoming:[]},
 signs:[],            // gantries: [s, [name, its s], [name, its s]]
 // Stretches [from, to]. streets: a town, with more to hear and to look at.
 // rain: showers and a wet road that mirrors every light. snow: snowfall and
 // snow on the land, and powder that the wind drives over the road.
 // sand: the wind carries sand over the road and through the air. mist: banks of it hang
 // over the land and drift across the road. thunder: lightning, where it rains. These
 // take a third number, how much of it there is: 1 by default (of snow only how much powder
 // blows). As each fades in and out, let two that touch overlap by some 70 m.
 // A fourth number gives the distance over which rain or thunder builds from zero.
 // wet: a road that shines without rain, in the damp of the clouds.
 // The mirror fades from wet asphalt (0) to water (1) on elevated roads.
 waterMirror:()=>0,streets:[],rain:[],wet:[],snow:[],sand:[],mist:[],thunder:[],
 // Roads to secret places beside the route, from one place on it to another: secrets.js.
 secrets:[],
 // A coloured light besides the lamp at s, such as a neon sign, that shines on
 // what stands round it: (s, side) => [colour, l, h], or null.
 neon:()=>null,
 leaves:()=>false,    // s => whether leaves fall
 litter:[],           // where they lie on the road, stretches like those of rain, in up to five colours of tints.leaf
 surf:()=>0,          // s => how much sea there is to hear, 0 to 1
 wind:1,               // the waves of the sea: 1 has white horses, under .6 it lies calm
 clouds:0,             // instead of water a sea of clouds: how high they stand, from y -8 up. No road lower than that
 // What else there is to hear, by the name of a recording in sounds.js. Along a stretch:
 // {play, from, to, level}. Louder toward a place: {play, at:[s,l], reach, level}, silent
 // `reach` metres away. Once, as the car comes within `lead` metres of a place: {play, at, lead, level}.
 // Level is 1 by default. Rain, storm, sea and gulls come by themselves (ambience.js).
 sounds:[],
 rail:()=>true,       // (s, side) => true for a guard rail, 'wall' for a low stone wall
 lamp:(s,side)=>side<0, // (s, side) => whether a lamp may stand there, every 32 m
 medals:null,         // centiseconds: [bronze, silver, gold, SORA]
 drift:null,          // the same for the points of a drift run (drift.js)
 query:null,          // the link that opens it; ?world=<id> by default
 // Name of its records in localStorage, letters and digits only; its id by
 // default. A new road or other traffic needs a new name: old times no longer
 // compare, and this leaderboard starts empty.
 board:null,
 label:null,          // short name on the leaderboard's tabs; its name by default
 mirrored:false,      // left for right: the picture is turned over, and so are the steering keys
 round:null,          // the round of a cup this page drives (cups.js)
 stage:34,            // where the cars stand in the story once a ride is over (scenes.js), metres past the finish
 hidden:false,        // left out of the choice of maps, and of the leaderboard's tabs except on its own page
 after:null,          // the step of the career that opens this road (story.js); until it is done the map shows locked
 // Instanced props like props.js, each with the `surface` it is made of
 // (materials.js), and palettes by kind (scenery.js).
 props:{},tints:{},
 setup(){},           // once, when the scene and the road exist
 // Once, with the first section: big things to see from afar, each built in its own
 // landmark(name, make) (scenery.js). `sights` says from where each has to show,
 // as [name, from, its s]; tests/sights.js looks.
 landmarks(){},sights:[],
 // Every 2 m of road, in sections that come and go; rnd() repeats per section.
 build(s){},          // what stands at s or spans the road
 // One side of the open road (d is -1 or 1), and of a tunnel where it opens to a
 // view. By default a grass slope, which meets the default land.
 side(s,d){strip(s,s+2,d*(9.5+out(s,d)),d*43,.23,colorsAt(s).slope,5,undefined,d*(9.5+out(s+2,d)))},
 detail(){},          // (start, tools) places a section's instanced props (detailItems in scenery.js)
 // The height of the land at x, z (terrain.js), from its nearest road point
 // p={s,d,side,z}: metres d from the road, z the road distance at the same z.
 // y is the road's height there and M ridged noise, 0 to 1. It has to stay
 // below what side() draws; within 31 m of the road it always does.
 land:({d},y,M)=>y+(d<43?.137*(d-8)-2.5:2.3+(d-43)*.12)+110*M*terrain.smooth(43,600,d),
 forest:()=>true,     // (s, side) => whether the land has trees there
 // The moments of the day along the way, on every graphics level: from where, over
 // how many metres, and which of the `skies` above. The first counts from the
 // start. One is over before the next begins. On open road a change takes 400 m
 // or more; a leap, as from night to noon, belongs inside a closed tunnel. From sun
 // to sun the shadows turn along; between sun and moon there are none for a while.
 light:[[0,0,skies.noon]],
 colors:{
  road:0x9a9a9e,                                 // tints the asphalt
  line:[0xf2f0e6,0xf2f0e6,0xd0cec6],             // centre, edges, lane dashes
  zebra:0xf4f2ea,
  verge:[0x77777c,0x55565a,0x8a8a8e],            // kerb, shoulder, the two lowered at a crossing
  gravel:[0x867965,0x817460],                    // the soft shoulder, by turns
  wall:[0xa39c90,0x989185,0xc4bdb0],             // a wall's stones, by turns, and its coping
  rail:[0xaab0b4,0xb4b9be,0x4a4e55,0xffbd66],    // beam, its top edge, posts, reflectors
  lamp:[0x34373d,0x30333a,0xfff0c4,0xffb070],    // post, arm, bulb, glow
  bend:[0x26282e,0xffbd5a,0xff5d19],             // arrow boards: board, arrow, glow
  // Road, wall, lower band, upper band, ribs, ceiling, its sides, beams.
  tunnel:[0xe8b890,0x8a8680,0x55524f,0xa8a49c,0x4a4744,0x55524f,0x6e6a66,0x3c3a38],
  tunnelLight:[0xffe6ac,0xff9f5a,0xffb878,0xf0a878,0xffd791], // lamps, their glow, side strip, foot strip, wall lamps
  portal:[0x6a6660,0x74706a,0xb0aca4,0xa09c94,0xffc28a],      // rock, its wings, lintel, posts, light
  slope:0x4f6a44,                                // the default side()'s slopes
  sea:[0x06364a,0x2fb3ac],                       // deep, and over a shallow bottom
  // The land: pairs that each facet picks a shade between.
  land:{soil:[0x3e5a3a,0x55704a],rock:[0x6a6660,0x85807a],peak:[0x7e7a78,0x96918e],snow:[0xe8ecf2,0xf8fafc],shore:0xb09a78,drawn:0},
  trees:[0x2f5433,0x3d6338,0x2a4c36,0x4c6b38,0x33583f]
 },
 // Areas with other colours, like `light`: [from, over how many metres, colours].
 // What an area doesn't name is as in `colors`. A builder that uses them itself
 // asks for colorsAt(s) (road.js).
 areas:[]
};
const worlds={__proto__:null};
function addWorld(id,w){
 const {traffic,colors}=plainWorld,paint=(base,own)=>({...base,...own,land:{...base.land,...own?.land}});
 w={...plainWorld,id,query:'?world='+id,board:id,label:w.name,...w,traffic:{...traffic,...w.traffic},colors:paint(colors,w.colors)};
 w.areas=w.areas.map(([from,over,own])=>[from,over,paint(w.colors,own)]);
 // A record's line, sectors and daily goal are kept under its name plus -line and so on.
 if(!/^\w+$/.test(w.board))throw Error(id+': letters and digits only in board');
 w.sectors??=[[0,w.name]];
 w.district??=s=>w.sectors.findLast(([start])=>s>=start)[1];
 worlds[id]=w
}
// The world a page's query asks for. Sunset Pass without one, or with one that
// doesn't exist: old links with ?kort or ?lang lead there too.
// A round of a cup (cups.js) brings its own, and so does a step of the career.
const locked=w=>!!w.after&&!story.done(w.after),asked=w=>w&&!locked(w)?w:worlds.sunset;
const pickWorld=query=>story.pick(query)||cups.pick(query)||asked(worlds[query.get('world')]);
