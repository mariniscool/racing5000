// The far versions of landmarks (landmark() and sift() in scenery.js, LASTING in sky.js).
soraTest('a beacon of 60 m stands out of the haze at 800 m, and nothing ends abruptly',({check})=>{
 // The haze of the shaders themselves, for a ray from the driver's eye.
 const target=new T.WebGLRenderTarget(1,1,{type:T.FloatType}),view=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1),out=new Float32Array(4);
 const probe=lasting=>new T.ShaderMaterial({uniforms:{ray:{value:V()}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:(lasting?'#define LASTING\n':'')+'#include <air>\nuniform vec3 ray;void main(){gl_FragColor=vec4(hazeAmount(ray));}'});
 const own=probe(true),plain=probe(false),quad=new T.Mesh(new T.PlaneGeometry(2,2),own);quad.frustumCulled=false;view.add(quad);
 const haze=(m,far,high)=>{quad.material=m;m.uniforms.ray.value.set(0,high,-far);renderer.setRenderTarget(target);renderer.render(view,lens);renderer.readRenderTargetPixels(target,0,0,1,1,out);renderer.setRenderTarget(null);return out[0]};
 try{
  moments.forEach(({from,over,sky:own2},i)=>{
   setSky(from+over+1);
   // In a sandstorm and in mist nobody sees that far.
   if(own2.shape[1]<.003){const h=haze(own,800,30);check(h<.5,'moment '+i+' hides '+(100*h).toFixed(0)+'% of it')}
   check(haze(own,100,2)===haze(plain,100,2)&&haze(own,800,2)<=haze(plain,800,2),'moment '+i+': close by the haze is another');
   check(haze(own,2050,300)===1,'moment '+i+': something shows where the picture ends')
  })
 }finally{target.dispose();own.dispose();plain.dispose();quad.geometry.dispose();reset();draw()}
});
soraTest('landmarks get their detail unseen',({check})=>{
 if(practice||!world.sights.length)return;
 const was=graphics.chosen,gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
 const see=()=>{graphics.render();const a=new Uint8Array(4*w*h);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a};
 const sifted=landmarks.flatMap(g=>g.children).filter(o=>o.geometry.userData.small?.length),range=o=>o.geometry.drawRange.count;
 // The same view with other parts of the landmarks: the share of pixels that change.
 const change=(counts,much)=>{
  const a=see();sifted.forEach((o,i)=>{o.geometry.setDrawRange(0,counts[i]);o.visible=counts[i]>0});
  const b=see();let off=0;for(let i=0;i<a.length;i+=4)off+=abs(a[i]-b[i])+abs(a[i+1]-b[i+1])+abs(a[i+2]-b[i+2])>much;
  return off/w/h
 };
 try{
  graphics.choose(1);let spared=0;
  for(const s of new Set(world.sights.map(([,s])=>s))){
   run.s=s;draw();const whole=sifted.map(o=>{const {big,small}=o.geometry.userData;return 3*(big+small.length)});
   spared+=whole.reduce((n,all,i)=>n+all-range(sifted[i]),0);
   const off=change(whole,60);check(off<.002,'from '+s+' the far version differs in '+(100*off).toFixed(2)+'% of the picture')
  }
  check(!sifted.length||spared>0,'the far version is as heavy');
  // What shows since 60 m ago must not catch the eye now.
  for(let s=100;s<total;s+=500){
   run.s=s-60;draw();const before=sifted.map(range);
   run.s=s;draw();const off=change(before,24);check(off<1e-4,'at '+s+' '+Math.round(off*w*h)+' pixels pop up')
  }
 }finally{graphics.choose(was);reset();draw()}
});
