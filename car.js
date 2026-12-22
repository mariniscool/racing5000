'use strict';
// The coupé is lofted from transverse sections. Local +Z points toward the rear.
const car=new T.Group(),body=new T.Group(),wheels=[],tail=[];
scene.add(car);car.add(body);
function mesh(geo,mat,parent=body,x=0,y=0,z=0){
let o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o}
const basic=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide}),paint=color=>new T.MeshPhongMaterial({color,side:T.DoubleSide,shininess:45,specular:0x976786,flatShading:true});
// A lightweight panoramic reflection for the bodywork, with a bright horizon.
const panorama=texture(512,256,c=>{
 const tint=c.createLinearGradient(0,0,0,256);
 for(const [t,col] of [[0,'#4e4369'],[.36,'#ff848c'],[.46,'#ffdfb4'],[.53,'#262442'],[1,'#694455']])tint.addColorStop(t,col);
 c.fillStyle=tint;c.fillRect(0,0,512,256);
 for(let i=0;i<512;i+=12){c.fillStyle='#271930';c.fillRect(i,104+sin(i*.1)*15,14,38)}
 c.fillStyle='#ffdcbd';for(let i=0;i<512;i+=64)c.fillRect(i,69,4,50);
});
panorama.mapping=T.EquirectangularReflectionMapping;
const teal=paint(0x189b9a),light=paint(0x44cfc0),dark=paint(0x105468),rubber=paint(0x100e20),metal=paint(0x563e60),rim=paint(0xff7546),glass=paint(0x181b39),red=basic(0xff114c),pink=basic(0xff9892),white=basic(0xffefc6);
for(let m of [teal,light,dark,glass,metal,rim]){
 m.envMap=panorama;m.combine=T.MixOperation;m.reflectivity=m===glass?.46:.16;
}
function block(x,y,z,w,h,d,m,parent=body){return mesh(new T.BoxGeometry(w,h,d),m,parent,x,y,z)}
function panel(m,...p){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p.flat(),3));g.setIndex([0,1,2,2,3,0]);g.computeVertexNormals();return mesh(g,m)}
const rings=[[-2.24,.81,.62],[-2.06,.99,.73],[-1.42,1.04,.84],[-.92,.98,.85],[.16,.975,.86],[1.24,1.075,.94],[1.92,1.04,.94],[2.13,.955,.835]];
function section([z,w,h],d){return [[0,.16,z],[d*w*.91,.16,z],[d*w,.36,z],[d*w,.65,z],[d*w*.94,h-.05,z],[d*w*.73,h,z],[0,h+.026,z]]}
for(let d of [-1,1]){
for(let j=1;j<rings.length;j++){
let a=section(rings[j-1],d),b=section(rings[j],d);
for(let k=0;k<6;k++)panel([rubber,dark,teal,teal,light,teal][k],a[k],a[k+1],b[k+1],b[k])}
let r=section(rings.at(-1),d);
for(let k=1;k<6;k++)panel([rubber,dark,teal,glass,teal,teal][k],r[k-1],r[k],[0,r[k][1],2.13],[0,r[k-1][1],2.13]);
panel(glass,[d*.88,.843,-1.02],[d*.678,1.346,-.35],[d*.665,1.34,.62],[d*.891,.932,1.48]);
panel(teal,[d*.89,.92,1.49],[d*.665,1.35,.61],[d*.63,1.35,.41],[d*.695,.949,1.51]);
block(d*.79,1.1,.29,.04,.47,.074,rubber).rotation.z=d*.43;
block(d*1.03,.96,-.66,.25,.12,.19,teal);
block(d*.99,.235,0,.13,.14,2.13,rubber);
block(d*1.05,.306,0,.025,.025,1.98,light);
block(d*.64,.963,1.8,.068,.25,.19,rubber);
block(d*.997,1.108,1.84,.052,.129,.4,dark);
block(d*.656,.684,2.143,.585,.16,.028,rubber);
for(let i=0;i<3;i++){
let a=d*(.458+i*.184);
block(a,.693,2.163,.165,.086,.026,red).rotation.z=d*.08;
block(a,.721,2.18,.163,.019,.01,pink)}
block(d*.917,.698,2.06,.11,.08,.23,red).rotation.y=-d*.41;
tail.push(flare(body,V(d*.68,.69,2.224),.95,0xff1146,.76));
block(d*.783,.35,2.143,.21,.03,.024,red);
block(d*.65,.604,-2.208,.48,.12,.075,white);
for(let j=0;j<2;j++){
let xx=d*(.599+j*.185);
for(let [rr,m,z] of [[.094,metal,2.18],[.075,rubber,2.19]]){
let pipe=mesh(new T.CylinderGeometry(rr,rr,.15,18),m,body,xx,.23,z);pipe.rotation.x=PI/2}}
for(let z of [-1.4,1.37]){
let wheel=new T.Group();wheel.position.set(d*.948,.36,z);car.add(wheel);wheel.userData={x:d*.948,z};wheels.push(wheel);
for(let [r,w,m] of [[.363,.294,rubber],[.274,.303,rim],[.235,.31,rubber],[.083,.34,metal]]){
let part=mesh(new T.CylinderGeometry(r,r,w,26),m,wheel);part.rotation.z=PI/2}
// The spokes have their own group: above LOW, play.js blurs them into a
// translucent disc at speed, where seven spokes would strobe.
const spokes=new T.Group(),blur=mesh(new T.CylinderGeometry(.25,.25,.01,26),new T.MeshLambertMaterial({color:rim.color,transparent:true,depthWrite:false}),wheel,d*.162);
blur.rotation.z=PI/2;blur.visible=false;wheel.add(spokes);Object.assign(wheel.userData,{spokes,blur});
for(let j=0;j<7;j++){
let a=j*PI*2/7;
block(d*.164,.147*sin(a),.147*cos(a),.034,.046,.2,rim,spokes).rotation.x=-a+.18}
let arch=mesh(new T.TorusGeometry(.396,.037,5,24,PI),dark,body,d*1.045,.355,z);arch.rotation.y=PI/2}
}
panel(glass,[-.89,.83,-1.03],[.89,.83,-1.03],[.68,1.346,-.35],[-.68,1.346,-.35]);
panel(glass,[-.67,1.344,.59],[.67,1.344,.59],[.76,.94,1.51],[-.76,.94,1.51]);
panel(metal,[-.66,1.335,.63],[.66,1.335,.63],[.68,1.265,.79],[-.68,1.265,.79]);
for(let i=1;i<6;i++)block(0,1.335-i*.059,.63+i*.135,1.32,.006,.009,metal);
block(0,1.35,.125,1.37,.048,1.004,teal);
block(0,1.089,1.845,2.035,.069,.327,teal);
block(0,1.075,2.01,2.03,.033,.02,rubber);
block(0,.581,2.143,1.79,.038,.018,dark);
block(0,.337,2.154,1.7,.035,.021,dark);
block(0,.812,2.125,.34,.018,.036,red);
for(let d of [-1,1]){
 block(.31*d,.447,2.142,.038,.114,.032,dark);
 block(.935*d,.47,2.143,.053,.204,.024,dark);
 block(.495*d,.226,2.174,.05,.106,.036,teal);
}
block(0,.69,2.15,.84,.127,.03,rubber);
block(0,.705,2.17,.72,.016,.018,red);
block(0,.188,2.134,1.81,.133,.071,rubber);
for(let j=-3;j<=3;j++)block(j*.145,.178,2.19,.029,.135,.188,metal);
for(let d of [-1,1]){
 block(.985*d,.675,.47,.046,.039,.22,dark);
 block(.994*d,.696,.47,.026,.008,.18,light);
 block(.997*d,.50,.699,.026,.43,.018,dark).rotation.x=.17;
 block(1.015*d,.419,-.71,.045,.155,.195,rubber);
 for(let j=0;j<3;j++)block(1.039*d,.375+j*.047,-.704,.012,.013,.13,teal);
}
const plate=signTex('SORA','#ffe7b5','#26182d');plate.vertexColors=false;
mesh(new T.PlaneGeometry(.436,.135),plate,body,0,.443,2.148);
// Soft grounded shadow under the rocker panels and rear bumper.
const shadow=mesh(new T.PlaneGeometry(3.8,7.2),new T.MeshBasicMaterial({map:spriteTex,color:0x130a25,transparent:true,opacity:.99,depthWrite:false}),car,0,.045,0);
shadow.rotation.x=-PI/2;
const tailGlow=[-1,1].map(()=>{let glow=mesh(new T.PlaneGeometry(1.38,2.77),new T.MeshBasicMaterial({map:spriteTex,transparent:true,color:0xff1349,depthWrite:false,blending:T.AdditiveBlending}),car);glow.rotation.x=-PI/2;return glow});
const footprint=texture(128,256,c=>{
 c.filter='blur(8px)';c.fillStyle='#fff';c.fillRect(17,19,94,218)
});
const low=mesh(new T.PlaneGeometry(2.74,5.08),new T.MeshBasicMaterial({map:footprint,color:0x13091b,transparent:true,opacity:.81,depthWrite:false}),car,0,.055,0);low.rotation.x=-PI/2;
const lightMap=mesh(new T.PlaneGeometry(12,21),new T.MeshBasicMaterial({map:spriteTex,color:0xffceac,blending:T.AdditiveBlending,transparent:true,opacity:.52,depthWrite:false}),car,0,.092,-7.8);lightMap.rotation.x=-PI/2;
// Merge rigid surfaces per material, keeping wheel pivots and moving lights separate.
function batchRigid(parent){
 const sets=new Map();
 for(let part of parent.children.slice()){
   if(!part.isMesh||part.material.map||part.material.transparent)continue;
   let m=part.material;
   if(!sets.has(m))sets.set(m,{position:[],normal:[]});
   let pool=sets.get(m);
   part.updateMatrix();
   let g=part.geometry.index?part.geometry.toNonIndexed():part.geometry;
   g.applyMatrix4(part.matrix);
   for(let attr of ['position','normal'])pool[attr].push(...g.attributes[attr].array);
   parent.remove(part);g.dispose();
   if(g!==part.geometry)part.geometry.dispose()
 }
 for(let [m,pool] of sets){
   let g=new T.BufferGeometry();
   for(let name in pool)g.setAttribute(name,new T.Float32BufferAttribute(pool[name],3));
   parent.add(new T.Mesh(g,m))
 }
}
batchRigid(body);wheels.forEach(w=>{batchRigid(w);batchRigid(w.userData.spokes)});
