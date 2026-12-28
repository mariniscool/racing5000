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

// Look straight down on a black panel so only the water picks up the sky.
soraTest('rain beads catch light on polished panels and clear when dry',({check})=>{
 if(world.id!=='test')return;
 const room=new T.Scene(),eye=new T.OrthographicCamera(-.4,.4,.4,-.4,.1,4),panel=new T.PlaneGeometry(1,1).rotateX(-PI/2);
 panel.setAttribute('color',new T.BufferAttribute(new Float32Array(12),3));
 room.add(new T.Mesh(panel,teal));eye.position.y=2;eye.up.set(0,0,-1);eye.lookAt(0,0,0);
 const target=new T.WebGLRenderTarget(128,128),data=new Uint8Array(128*128*4),state=air.airState.value,was=state.w;
 const sample=wet=>{
  state.w=wet;renderer.render(room,eye);renderer.readRenderTargetPixels(target,0,0,128,128,data);return data.slice()
 };
 try{
  renderer.setRenderTarget(target);paintCar(0);
  const dry=sample(0),rain=sample(1);
  check(rain.some((v,i)=>v>dry[i]+20),'no bright drops');
  check(sample(0).every((v,i)=>v===dry[i]),'drops stay on dry paint');
  paintCar(0,'matte');const matte=sample(0);
  check(sample(1).every((v,i)=>v===matte[i]),'glossy drops on matte paint')
 }finally{
  state.w=was;renderer.setRenderTarget(null);target.dispose();panel.dispose();dress()
 }
});

soraTest('two pools of tail light fan out and brighten under braking',({check})=>{
 if(world.id!=='test')return;
 const room=new T.Scene(),eye=new T.OrthographicCamera(-2.5,2.5,2,-2,.1,10);
 const target=new T.WebGLRenderTarget(101,81),pixels=new Uint8Array(101*81*4);
 const brakes=roadUniforms.brakes.value,was=brakes.w,dusk=night.value;
 room.add(new T.Mesh(tailGlow.geometry,tailGlow.material));eye.position.z=2;
 const sample=(x,y)=>pixels[4*(101*y+Math.round(50+20*x))];
 function light(power){
  brakes.w=power;renderer.setRenderTarget(target);renderer.render(room,eye);
  renderer.readRenderTargetPixels(target,0,0,101,81,pixels);
  return sample(brakes.x,52)
 }
 try{
  night.value=1;
  const dim=light(.42),bright=light(1);
  check(dim>0&&bright>2*dim,'brake light strength');
  check(sample(-brakes.x,52)>40&&sample(0,52)<bright*.4,'tail lights run together');
  check(sample(brakes.x,30)<bright*.5&&!sample(brakes.x,80),'light ahead of the lamps or no falloff');
  check(!light(0),'light remains after a crash')
 }finally{
  renderer.setRenderTarget(null);target.dispose();brakes.w=was;night.value=dusk
 }
});
