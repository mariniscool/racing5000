'use strict';
const T=THREE,$=s=>document.getElementById(s),{PI,sin,cos,abs,min,max,sqrt,exp,floor}=Math;
document.title='Sora — '+world.name;$('route').textContent=$('worldName').textContent=world.name;
$('loader').textContent=world.name.toUpperCase()+'　 /　LOADING …';
const V=(...a)=>new T.Vector3(...a),clamp=(n,a=0,b=1)=>max(a,min(b,n)),mix=(a,b,t)=>a+(b-a)*t;
let seed=7251;
function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.08,2100);
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});if(!renderer.capabilities.isWebGL2)throw Error('No WebGL 2')}
catch(e){$('loader').remove();$('notice').innerHTML='WebGL unavailable<small>Open this file in a browser with hardware acceleration.</small>';throw e}
document.body.prepend(renderer.domElement);
// Above LOW a frame is computed in half floats; LOW does without.
const topLevel=['EXT_color_buffer_float','EXT_color_buffer_half_float'].some(e=>renderer.extensions.has(e))?2:0;
graphicsLevel=min(graphicsLevel,topLevel);
// Render size cap per graphics level: LOW keeps the original 1600 px and
// 1.5x density, MEDIUM allows 1920 px, HIGH native up to 2560 px and 2x.
function screenRatio(){
 const [density,width]=[[1.5,1600],[1.5,1920],[2,2560]][typeof graphics==='object'?graphics.level:graphicsLevel];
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
