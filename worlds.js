'use strict';
// A world is one object: its route, its rules and what stands along the road.
// Its file calls addWorld(id,{...}) and index.html loads that file before it
// picks the world of this page: ?world=<id>, with ?lang and ?kort for Sunset
// Pass. Only name, length and bends are required; world-test.js is the
// shortest example, world-sunset.js a full one.
//
// World files share one global scope with everything else, so wrap each in
// (()=>{ ... })(). They load before three's scene exists: make materials and
// textures in setup() and use the helpers of game.js and road.js (at, box,
// shape, quad, strip, flare, rnd, dr ...) only inside functions.
//
// Places are whole metres s along the road (even ones, except pads, ramps and
// the bus jump), l metres to the side (right is positive) and h metres above it.
// The sea lies at y -8.
const plainWorld={
 name:'',             // on screen, in the title and on the leaderboard
 length:0,            // start to finish, a multiple of 4
 // The road turns `turn` radians (right is positive) over `length` metres:
 // [start, length, turn]. Together they stay within 1.4 of straight ahead
 // (-z), as the land looks up the road by its z. A fourth number banks the
 // road into the bend, in radians at its middle, up to .2: a banked bend pushes
 // the car out less, so it can be sharper. By steering in, the car holds its
 // top speed where 49*turn/length stays below .55, or .85 with .2 of bank.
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
 // [from, to, height of the hill on top, its fall per metre to the right]. No
 // bank at the mouths, nor at crossings and signs.
 tunnels:[],
 // Zebra crossings with a pedestrian who walks to `side` (-1: from the right
 // kerb to the left) and sets out when the car is `lead` metres away: on a 14 m
 // road about 170 from the right and 310 from the left, more on a wider one, or
 // they aren't in the car's lane in time. Practice uses one place of each group.
 crossings:[],        // {at:[s, ...], side, lead}
 // On straight road, 11 m wide or more (one width of 12.5 m or more along a ramp,
 // for a truck in the lane beside it), clear of crossings, tunnels, signs and oncoming cars, as [s, lane]:
 // 1.65 is the inner lane, 4.7 the outer. A ramp's s is its lip. The bus jump is a
 // lip in the inner lane, 450 m or more after a crossing, with no ramp in the
 // outer lane for the bus to come by (traffic.js).
 pads:[],ramps:[],busJump:null,
 // seed: the plan of slower cars, above 0. bus: its paint. oncoming: where the
 // car is when one sets out 215 m ahead, in order; they meet some 160 m on,
 // on straight road. Groups of places, [[400,1200],[2100]]: practice picks one
 // of each group and the ranked ride takes the first.
 traffic:{seed:7,bus:0,oncoming:[]},
 signs:[],            // gantries: [s, [name, its s], [name, its s]]
 // Stretches [from, to]. streets: shop neon glows on the road, and the
 // light round the car takes road[1] of `light`. rain: showers, and a wet road as night falls that mirrors lamps on
 // both sides. snow: snowfall and snow on the land.
 streets:[],rain:[],snow:[],
 neon:false,          // whether that wet road mirrors neon too: Light City's posts and shops
 dusk:null,aurora:null, // [from, metres until full]; never by default
 leaves:()=>false,    // s => whether leaves fall
 surf:()=>0,          // s => how much sea there is to hear, 0 to 1
 rail:()=>true,       // (s, side) => true for a guard rail, 'wall' for a low stone wall
 lamp:(s,side)=>side<0, // (s, side) => whether a lamp may stand there, every 32 m
 medals:null,         // centiseconds: [bronze, silver, gold, SORA]
 query:null,          // the link that opens it; ?world=<id> by default
 // Name of its records in localStorage, letters and digits only; its id by
 // default. A new road or other traffic needs a new name: old times no longer
 // compare, and this leaderboard starts empty.
 board:null,
 label:null,          // short name on the leaderboard's tabs; its name by default
 hidden:false,        // left out of the leaderboard's tabs, except on its own page
 next:['?lang','Sunset Pass · 11.0 km　⇄'], // the link to another ride
 props:{},tints:{},   // instanced props like props.js, and palettes by kind (game.js)
 setup(){},           // once, when the scene and the road exist
 // Every 2 m of road, in sections that come and go; rnd() repeats per section.
 build(s){},          // what stands at s or spans the road
 // One side of the open road (d is -1 or 1), not in tunnels. By default a grass
 // slope, which meets the default land.
 side(s,d){strip(s,s+2,d*(9.5+out(s,d)),d*43,.2,world.colors.slope,5,undefined,d*(9.5+out(s+2,d)))},
 detail(){},          // (start, tools) places a section's instanced props (detailItems in game.js)
 // The height of the land at x, z (terrain.js), from its nearest road point
 // p={s,d,side,z}: metres d from the road, z the road distance at the same z.
 // y is the road's height there and M ridged noise, 0 to 1. It has to stay
 // below what side() draws; within 31 m of the road it always does.
 land:({d},y,M)=>y+(d<43?.137*(d-8)-2.5:2.3+(d-43)*.12)+110*M*terrain.smooth(43,600,d),
 forest:()=>true,     // (s, side) => whether the land has trees there
 // Light per graphics look, LOW and above. The sky's own colours and the haze
 // in the distance are still Sunset Pass's, until overhaul package 3.
 // fog: colour by day, by night, density. sun: colour, strength, less in
 // tunnels, less at night. hemi: sky colour, ground colour, strength, less in
 // tunnels, less at night. road, the light round the car: colour, colour in
 // streets, strength, more in tunnels, share lost at night.
 light:[
  {exposure:1,sky:0,fog:[0x9a86a0,0x3a3a5a,.0042],sun:[0xffe2c8,2.15,1.7,.93],hemi:[0xf4f0ff,0xb0a8b0,1.63,.48,.25],
   road:[0xffd8a8,0xffd8a8,22,59,.13],flash:1},
  {exposure:1.05,sky:1.3,fog:[0x8c7486,0x3c3c5c,.0042],sun:[0xffd2ac,3.3,2.7,1.3],hemi:[0xf0e8f4,0xa89ca4,2.1,.75,.4],
   road:[0xffcf98,0xffcf98,24,34,.05],flash:.35}
 ],
 colors:{
  road:0x9a9a9e,                                 // tints the asphalt
  line:[0xf2f0e6,0xf2f0e6,0xd0cec6],             // centre, edges, lane dashes
  zebra:0xf4f2ea,
  verge:[0x77777c,0x55565a,0x8a8a8e],            // kerb, shoulder, the two lowered at a crossing
  gravel:[0x8a7c68,0x7d705e],                    // the soft shoulder, by turns
  wall:[0xa39c90,0x989185,0xc4bdb0],             // a wall's stones, by turns, and its coping
  rail:[0x6c7178,0xb4b9be,0x4a4e55,0xffbd66],    // beam, its top edge, posts, reflectors
  lamp:[0x34373d,0x30333a,0xfff0c4,0xffb070],    // post, arm, bulb, glow
  bend:[0x26282e,0xffbd5a,0xff5d19],             // arrow boards: board, arrow, glow
  // Road, wall, lower band, upper band, ribs, ceiling, its sides, beams.
  tunnel:[0xe8b890,0x8a8680,0x55524f,0xa8a49c,0x4a4744,0x55524f,0x6e6a66,0x3c3a38],
  tunnelLight:[0xffe6ac,0xff9f5a,0xffb878,0xf0a878,0xffd791], // lamps, their glow, side strip, foot strip, wall lamps
  portal:[0x6a6660,0x74706a,0xb0aca4,0xa09c94,0xffc28a],      // rock, its wings, lintel, posts, light
  slope:0x4f6a44,                                // the default side()'s slopes
  // The land: pairs that each facet picks a shade between.
  land:{soil:[0x3e5a3a,0x55704a],rock:[0x6a6660,0x85807a],peak:[0x7e7a78,0x96918e],snow:[0xe8ecf2,0xf8fafc],shore:0xb09a78},
  trees:[0x24402a,0x2e4c30,0x1f3a2c,0x3a5432,0x264436]
 }
};
const worlds={__proto__:null};
function addWorld(id,w){
 const {traffic,colors}=plainWorld;
 w={...plainWorld,id,query:'?world='+id,board:id,label:w.name,...w,
  traffic:{...traffic,...w.traffic},colors:{...colors,...w.colors,land:{...colors.land,...w.colors?.land}}};
 // A record's line, sectors and daily goal are kept under its name plus -line and so on.
 if(!/^\w+$/.test(w.board))throw Error(id+': letters and digits only in board');
 w.sectors??=[[0,w.name]];
 w.district??=s=>w.sectors.findLast(([start])=>s>=start)[1];
 worlds[id]=w
}
// The world a page's query asks for. An unknown one gives the long ride.
const pickWorld=query=>worlds[query.get('world')]||worlds[query.has('kort')?'sunset-short':'sunset'];
