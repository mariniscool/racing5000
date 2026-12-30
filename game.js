'use strict';
const T=THREE,$=s=>document.getElementById(s),{PI,sin,cos,abs,min,max,sqrt,exp,floor}=Math;
document.title='Sora — '+world.name;$('route').textContent=world.name;
$('loader').textContent=world.round?world.round.cup.name+' · ROUND '+(world.round.index+1):world.episode&&!practice?world.episode.title:world.name;
// A mirrored world is drawn as ever and turned over on the page (index.html), which goes for
// letters too: their pictures are turned beforehand, so they read as they should.
if(world.mirrored)document.body.dataset.mirrored='';
const turned=map=>{if(world.mirrored){map.wrapS=THREE.RepeatWrapping;map.repeat.x=-1}return map};
// Was a click beside this window? Its right edge leans with the slab.
const beside=(dialog,e)=>{if(e.target!==dialog)return false;const r=dialog.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right-(e.clientY-r.top)*Math.tan(11*Math.PI/180)||e.clientY<r.top||e.clientY>r.bottom};
const V=(...a)=>new T.Vector3(...a),clamp=(n,a=0,b=1)=>max(a,min(b,n)),mix=(a,b,t)=>a+(b-a)*t;
let seed=7251;
function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.3,2100);
// Small things stand in layer 1, which only this camera sees: the mirrors in sea, wet road
// and car do without them.
const SMALL=1;camera.layers.enable(SMALL);
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});if(!renderer.capabilities.isWebGL2)throw Error('No WebGL 2')}
catch(e){$('loader').remove();$('notice').innerHTML='WebGL unavailable<small>Open this file in a browser with hardware acceleration.</small>';throw e}
document.body.prepend(renderer.domElement);
// Above LOW a frame is computed in half floats; LOW does without.
const topLevel=['EXT_color_buffer_float','EXT_color_buffer_half_float'].some(e=>renderer.extensions.has(e))?2:0;
graphicsLevel=min(graphicsLevel,topLevel);
// Render size cap per graphics level: LOW keeps the original 1600 px and
// 1.5x density, MEDIUM allows 1920 px, HIGH native up to 2560 px and 2x.
function screenRatio(q=typeof graphics==='object'?graphics.level:graphicsLevel){
 const [density,width]=[[1.5,1600],[1.5,1920],[2,2560]][q];
 return min(devicePixelRatio,density,width/innerWidth)
}
function resize(){camera.aspect=innerWidth/innerHeight;renderer.setPixelRatio(screenRatio());renderer.setSize(innerWidth,innerHeight);camera.updateProjectionMatrix()}
onresize=()=>{resize();draw()};resize();
function texture(w,h,draw){let el=document.createElement('canvas');el.width=w;el.height=h;draw(el.getContext('2d'));let t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const spriteTex=texture(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.21,'#ffffff6a');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)});
// Light added to what is behind it. It leaves alpha alone: that says where a
// mirror saw something solid (graphics.js).
const added={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor};
function flare(parent,p,r,col,opacity=1){let f=new T.Sprite(new T.SpriteMaterial({map:spriteTex,color:col,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));f.position.copy(p);f.scale.setScalar(r);parent.add(f);return f}
