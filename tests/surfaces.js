// The same frame with and without contact shadows. Check the pixels as well as
// the textures: a depth buffer that never resolves can look like an empty sky.
soraTest('contact shadows darken nearby surfaces on HIGH only',({check})=>{
 const was=graphics.chosen,{tune,post}=graphics,u=post.uniforms,strength=tune.contact,gl=renderer.getContext();
 try{
  graphics.choose(2);draw();
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  const picture=amount=>{
   tune.contact=amount;graphics.render();
   const a=new Uint8Array(4*w*h);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a
  };
  const full=picture(strength),plain=picture(0);
  let dark=0;
  for(let i=0;i<full.length;i+=4)if(plain[i+1]-full[i+1]>3)dark++;
  check(dark>w*h*.0005,'only '+dark+' pixels shaded');
  check(u.depth.value.isDepthTexture&&u.contact.value.image.width===(w>>1),'missing depth or half-size shadow texture');
  tune.contact=strength;
  for(const q of [1,0]){
   graphics.choose(q);
   if(q===1){
    const {calls,triangles}=frameCost();
    check(calls<=350&&triangles<=8e5,'MEDIUM: '+calls+' calls, '+triangles+' triangles')
   }else draw();
   check(!u.depth.value&&!u.contact.value&&!u.shade.value,'contact shadows left at level '+q)
  }
  check(renderer.info.programs.every(p=>!p.diagnostics||p.diagnostics.runnable),'shader failed to compile');
  check(gl.getError()===gl.NO_ERROR,'WebGL error switching levels')
 }finally{tune.contact=strength;graphics.choose(was);reset()}
});

soraTest('cloud cover softens the sun on the starting straight',({check})=>{
 if(!sunset||practice||world.round)return;
 const was=graphics.chosen,gl=renderer.getContext();
 try{
  graphics.choose(1);draw();
  const w=gl.drawingBufferWidth,h=floor(gl.drawingBufferHeight/5),pixels=new Uint8Array(w*h*4);
  const roadLight=cover=>{
   skyNow.shape[3]=cover;graphics.render();
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   let sum=0;
   for(let i=0;i<pixels.length;i+=4)sum+=pixels[i]+pixels[i+1]+pixels[i+2];
   return sum/(w*h*3)
  };
  const clear=roadLight(0),overcast=roadLight(1);
  check(clear>overcast+1,'road brightness '+clear+' under clear skies, '+overcast+' under clouds')
 }finally{graphics.choose(was);reset();draw()}
});

soraTest('road paint follows the width of the asphalt',({check})=>{
 stream(run.s);
 let paint=0,road=0;
 for(const part of parts)for(const o of part.children)if(o.material===pavement){
  const {halfWidth,uv}=o.geometry.attributes;
  for(let i=0;i<halfWidth.count;i+=3){
   const width=halfWidth.getX(i);
   if(width<0)paint++;else road++;
   for(let j=i;j<i+3;j++){
    const s=uv.getY(j)*14,w=halfWidth.getX(j);
    if(!(w*width>0&&abs(abs(w)-half(s))<=.001))throw Error('wrong width at '+s)
   }
  }
 }
 check(road&&paint,'missing surface or paint')
});
