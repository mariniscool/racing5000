// A black panel lets us measure just the reflection of one coloured lamp.
soraTest('a lamp crosses glossy paint and leaves matte paint alone',({check})=>{
 if(world.id!=='test')return;
 const lamps=air.lampAt.value,hues=air.lampHue.value,positions=lamps.slice(),colours=hues.slice();
 const room=new T.Scene(),eye=new T.PerspectiveCamera(45,1,.1,10),panel=new T.PlaneGeometry(1,1);
 const target=new T.WebGLRenderTarget(3,3),pixel=new Uint8Array(4);
 panel.setAttribute('color',new T.BufferAttribute(new Float32Array(12),3));
 room.add(new T.Mesh(panel,teal));eye.position.z=3;
 const sample=x=>{
  lamps.set([x,0,0,5,0,0,0,0]);hues.set([0,1,0]);
  renderer.setRenderTarget(target);renderer.render(room,eye);
  renderer.readRenderTargetPixels(target,1,1,1,1,pixel);return pixel[1]
 };
 try{
  paintCar(0,'gloss');const peak=sample(0);
  check(peak>sample(4)+100,'no highlight in line with the lamp');
  paintCar(0,'matte');check(sample(0)<peak*.2,'matte shines like gloss')
 }finally{
  renderer.setRenderTarget(null);target.dispose();panel.dispose();lamps.set(positions);hues.set(colours);dress()
 }
});
