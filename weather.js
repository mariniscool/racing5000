'use strict';
// A shower where the world has rain. It wraps in world space so it sweeps
// past the lens in corners. Rear wheel spray uses the same draw and clock.
const showerFX=(()=>{
 const drops=1800,spray=340,points=new Float32Array((drops+spray)*6);
 for(let i=0;i<drops+spray;i++){
  const u=(i*.61803399)%1,v=(i*.75487766)%1,w=(i*.56984029)%1;
  points.set([u,v,w,u,v,w],6*i)
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(points,3));
 geo.setAttribute('particle',new T.Float32BufferAttribute(Array.from({length:points.length/3},(_,i)=>i),1));
 const u={clock:skyTime,amount:{value:0},speed:{value:0},rear:{value:body.matrixWorld}};
 const rain=new T.LineSegments(geo,new T.ShaderMaterial({
  uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`#include <air>
   attribute float particle;uniform float clock,amount,speed;
   uniform mat4 rear;
   varying vec4 tint;
   // Drops catch the light of the sky and of the lamps they fall past.
   vec3 shine(vec3 p){return .35*(skyLight+groundLight)+.05*sunTint+.09*glowLight(p-cameraPosition,vec3(0.,1.,0.));}
   void main(){
    float end=mod(particle,2.);
    vec3 p;
    if(particle<${2*drops}.){
     vec3 box=vec3(42.,18.,42.);
     vec3 q=position*box+clock*vec3(2.,-19.,0.);
     p=cameraPosition+mod(q-cameraPosition+box*.5,box)-box*.5;
     float d=distance(p,cameraPosition);
     tint=vec4(shine(p),amount*.58*smoothstep(2.,6.,d)*(1.-smoothstep(14.,21.,d))*(1.-end));
     p+=vec3(-.082,.65,0.)*end;
    }else{
     float age=fract(position.z+clock*4.);
     float side=sign(position.x-.5);
     float t=age+end*.092;
     vec3 local=vec3(1.03*side+(position.y-.5)*t*1.8,.09+t*(1.-t)*abs(position.x-.5)*4.,1.62+t*speed*6.);
     p=(rear*vec4(local,1.)).xyz;
     tint=vec4(shine(p),amount*speed*.72*(1.-age)*(1.-end));
    }
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`varying vec4 tint;void main(){gl_FragColor=tint;
#include <colorspace_fragment>
}`
 }));
 rain.visible=false;rain.frustumCulled=false;rain.renderOrder=2;scene.add(rain);
 function frame(s,d){
  let wet=0;for(const [a,b] of world.rain)wet+=smoothstep(a-20,a+90,s)*(1-smoothstep(b-90,b+20,s));
  u.amount.value=graphics.level?motionLevel*wet:0;
  u.speed.value=d.air||d.y>.2?0:clamp((d.speed-8)/42);
  rain.visible=u.amount.value>0;
  geo.setDrawRange(0,2*(drops+(u.speed.value?spray:0)))
 }
 return {rain,frame}
})();
