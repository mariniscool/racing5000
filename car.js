'use strict';
// The player's car. car-coupe.js holds the shape of its parts, this file gives
// them materials, lights and shadows. Local +Z points toward the rear.
const car=new T.Group(),body=new T.Group(),wheels=[],tail=[];
scene.add(car);car.add(body);
function mesh(geo,mat,parent=body,x=0,y=0,z=0){
let o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o}
const basic=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide});
// Every part carries its own colours, already darkened where little light
// comes. The paint is grey there, so one colour repaints the whole car.
const skin=(color,roughness,metalness,more)=>new T.MeshPhysicalMaterial({color,roughness,metalness,vertexColors:true,...more});
const teal=skin(0x189b9a,.4,.25,{clearcoat:1,clearcoatRoughness:.04}),dark=skin(0xffffff,.3,0,{clearcoat:1,clearcoatRoughness:.08}),
 rubber=skin(0xffffff,.85,0),metal=skin(0xffffff,.3,.85),rim=skin(0xffffff,.32,.8),
 glass=skin(0x10131f,.03,0,{transparent:true,opacity:.5,depthWrite:false,envMapIntensity:1.6}),
 lens=skin(0xffffff,.03,0,{transparent:true,opacity:.12,depthWrite:false,envMapIntensity:2}),
 red=new T.MeshBasicMaterial({color:0xff114c,vertexColors:true}),white=new T.MeshBasicMaterial({color:0xffefc6,vertexColors:true});
function paintCar(color){teal.color.set(color)}
{
 // Positions in tenths of a millimetre, unit normals, sRGB colours. Lamps get
 // a gain per channel, above 1 where they bloom above LOW.
 function part({position,normal,color,index},gain=[1,1,1]){
  const read=(data,type)=>new type(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer),g=new T.BufferGeometry();
  const linear=(v,i)=>gain[i%3]*(v<11?v/3294.6:((v/255+.055)/1.055)**2.4);
  for(const [name,data,convert] of [['position',read(position,Int16Array),v=>v/1e4],['normal',read(normal,Int16Array),v=>v/32767],['color',read(color,Uint8Array),linear]])
   g.setAttribute(name,new T.BufferAttribute(Float32Array.from(data,convert),3));
  return g.setIndex(new T.BufferAttribute(read(index,Uint16Array),1))
 }
 const {paint,gloss,matte,metal:trim,glass:windows,lens:covers,lamp,stop}=coupe.body,{tyre,rim:barrel,spokes:arms,brake}=coupe.wheel;
 for(const [p,m,gain] of [[paint,teal],[gloss,dark],[matte,rubber],[trim,metal],[stop,red,[1.3,.5,.5]],[lamp,white,[2,2,2]],[covers,lens],[windows,glass]])mesh(part(p,gain),m);
 const [tyreGeo,rimGeo,armGeo,brakeGeo]=[tyre,barrel,arms,brake].map(p=>part(p)),blurGeo=new T.CircleGeometry(.25,32).rotateY(PI/2);
 const [x,y,z]=coupe.tail;
 for(const d of [-1,1]){
  // The glow is drawn half a metre toward the eye, or the curved bumper cuts it off.
  const glow=flare(body,V(d*x,y,z+.03),.95,0xff1146,.76);tail.push(glow);
  glow.material.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;','gl_Position = projectionMatrix * vec4(mvPosition.xyz*(1.+.5/min(mvPosition.z,-1.)),1.);')};
  for(const z of [-1.4,1.37]){
   const wheel=new T.Group(),side=new T.Group(),spokes=new T.Group();wheel.position.set(d*.9,.36,z);car.add(wheel);
   // One wheel, mirrored for the left. The spokes have their own group: above
   // LOW, play.js blurs them into a translucent disc at speed, where they
   // would strobe.
   side.scale.x=d;wheel.add(side);side.add(spokes);
   mesh(tyreGeo,rubber,side);mesh(rimGeo,rim,side);mesh(armGeo,rim,spokes);
   const blur=mesh(blurGeo,new T.MeshLambertMaterial({color:0x8a6a4c,transparent:true,depthWrite:false}),side,.1);blur.visible=false;
   // The brake doesn't spin: it turns back as far as the wheel turns.
   mesh(brakeGeo,rim,side).updateMatrixWorld=function(force){this.rotation.x=-wheel.rotation.x;T.Object3D.prototype.updateMatrixWorld.call(this,force)};
   wheel.userData={x:d*.9,z,spokes,blur};wheels.push(wheel)
  }
 }
}
const plate=signTex('SORA','#ffe7b5','#26182d');plate.vertexColors=false;
mesh(new T.PlaneGeometry(.44,.135),plate,body,0,coupe.plate[0],coupe.plate[1]+.004).rotation.x=-coupe.plate[2];
// Soft grounded shadow under the rocker panels and rear bumper.
const shadow=mesh(new T.PlaneGeometry(3.8,7.2),new T.MeshBasicMaterial({map:spriteTex,color:0x130a25,transparent:true,opacity:.99,depthWrite:false}),car,0,.045,0);
shadow.rotation.x=-PI/2;
const tailGlow=[-1,1].map(()=>{let glow=mesh(new T.PlaneGeometry(1.38,2.77),new T.MeshBasicMaterial({map:spriteTex,transparent:true,color:0xff1349,depthWrite:false,blending:T.AdditiveBlending}),car);glow.rotation.x=-PI/2;return glow});
const footprint=texture(128,256,c=>{
 c.filter='blur(8px)';c.fillStyle='#fff';c.fillRect(17,19,94,218)
});
const low=mesh(new T.PlaneGeometry(2.74,5.08),new T.MeshBasicMaterial({map:footprint,color:0x13091b,transparent:true,opacity:.81,depthWrite:false}),car,0,.055,0);low.rotation.x=-PI/2;
const lightMap=mesh(new T.PlaneGeometry(12,21),new T.MeshBasicMaterial({map:spriteTex,color:0xffceac,blending:T.AdditiveBlending,transparent:true,opacity:.52,depthWrite:false}),car,0,.092,-7.8);lightMap.rotation.x=-PI/2;
