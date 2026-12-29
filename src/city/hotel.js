import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {along} from './survey-sites.js';
import {L} from '../world/textures.js';

// Fictional guesthouse in a gap between the surveyed avenue shells. All
// mission coordinates share a flat lobby floor, raised just over the grass.
export function hotelSite(u){
 const road=u.roads[0],[x,z]=along(road,1905,23),[a,b]=along(road,1905);
 const yaw=Math.atan2(a-x,b-z),c=Math.cos(yaw),s=Math.sin(yaw);
 const y=u.ground(x,z)+.145;
 function at(i,j,h=0){return new T.Vector3(x+i*c+j*s,y+h,z-i*s+j*c)}
 function inside(X,Z,pad=0){
  return Math.abs((X-x)*c-(Z-z)*s)<=12.12+pad&&Math.abs((X-x)*s+(Z-z)*c)<=7.12+pad
 }
 const guards=[at(-4,2),at(2,-3),at(4,4),at(9,0),at(7,-4)];
 const patrols=[[],[at(2,-3),at(2,-5),at(5,-5)],[at(5,4),at(-5,4)],[],[at(7,-4),at(10,-4)]];
 return {x,y,z,yaw,id:'hotel',district:'rustaveli',at,inside,guards,patrols,
  records:at(-4,-5.8,1),breaker:at(-11.7,2.2,1),phone:at(9,7.32,1),drop:at(-6,7.38,1)}
}

export function buildHotel(B,C,u,scene){
 const h=u.hotel=hotelSite(u),nav=u.navWhere;
 u.navWhere=(x,z)=>nav(x,z)||h.inside(x,z,1);
 const curb=h.at(0,9);
 u.hotelResume=(x,z)=>h.inside(x,z,.65)?[curb.x,curb.z]:null;
 const cream=0xf6dfb4,green=0x5e897d,wood=0xa3724f;
 const box=(x,y,z,w,t,d,layer=L.plaster,col=cream)=>B.box(x,y,z,w,t,d,layer,col,{skip:''});
 function solid(x,y,z,w,t,d,layer,col,surface='plaster'){
  const q=h.at(x,z,y);
  C.box(surface,q.x,q.y,q.z,w,t,d,h.yaw);
  box(x,y,z,w,t,d,layer,col)
 }
 B.at(h.x,h.y,h.z,h.yaw,()=>{
  solid(0,-.45,0,24.25,.45,14.3,L.pavers,0xeee6d1,'stone');
  solid(0,3.9,0,24.25,9.9,14.25,L.plaster,cream);
  for(const i of [-12,12])solid(i,0,0,.22,3.9,14,L.plaster,green);
  solid(0,0,-7,24,3.9,.22,L.plaster,green);
  for(const [a,b] of [[-12,-11.1],[-8.9,-1.65],[1.65,12]])solid((a+b)/2,0,7,b-a,3.9,.22);
  solid(0,2.86,7,24,1.04,.22);
  // Linen corridor, records office, reception and restaurant.
  solid(-8,0,1.9,.2,3.9,10.2,L.plaster,green);
  solid(-4.55,0,-1,6.9,3.9,.2);
  solid(-1.1,0,-2.65,.2,3.9,3.3);
  solid(-4,0,-6,3,.89,1,L.woodTrim,wood,'wood');
  solid(-4.8,0,.8,4.8,1.14,.8,L.woodTrim,wood,'wood');
  solid(5.9,0,-2.05,.25,3.9,4.6);
  solid(9,0,-1.55,3,1.13,.95,L.woodTrim,wood,'wood');
  solid(8.9,0,2.4,2.9,.8,1,L.cloth,0xb24b43,'wood');
  for(const x of [-5.7,5.7])solid(x,0,5.62,.44,3.9,.44,L.ashlar,cream);
  decorate(B,h,box);
 });
 details(scene,h);
 return h
}
function decorate(B,h,box){
 const brass=0xf7c474,teal=0x316458,walnut=0x976246,ivory=0xffe4ba,ink=0x302c2a;
 const wood=(x,y,z,w,t,d,col=walnut)=>box(x,y,z,w,t,d,L.woodTrim,col);
 const metal=(x,y,z,w,t,d,col=brass)=>box(x,y,z,w,t,d,L.metal,col);
 const window=(x,y,z,w,t,mat=L.window)=>B.box(x,y,z,w,t,.1,mat,0xb2d7dc,{uvw:true,skip:''});
 // Cornice and projecting balconies with turned balusters.
 for(const y of [3.78,7.05,10.26,13.53]){
  box(0,y,0,24.7,.22,14.7,L.ashlar,ivory);
  box(0,y+.22,0,24.42,.12,14.42,L.ashlar,ivory)
 }
 for(const side of [-1,1]){
  for(const i of [-3,0,3])for(const y of [4.55,7.8,11.03]){
   B.at(side*12.13,0,i,side*Math.PI/2,()=>window(0,y,.03,1.56,1.95));
  }
  for(const y of [4.6,7.87,11.07])for(let i=-10.5;i<11;i+=3){
   window(i,y,7.15*side,1.6,2.18,L.galleryWin);
   if(side<0)continue;
   box(i,y+2.18,7.18,1.94,.17,.24,L.ashlar,ivory);
   for(const a of [-1,1])wood(i+.9*a,y,7.21,.14,2.19,.16,teal)
  }
 }
 B.with(1,()=>{
  for(const y of [4.46,7.72])for(const x of [-7.5,0,7.5]){
   box(x,y,7.57,5.65,.15,1,L.ashlar,ivory);
   for(let j=-8;j<=8;j++)metal(x+.34*j,y+.15,8.02,.036,.9,.04,ink);
   for(const n of [.24,.88,1.05])metal(x,y+n,8.02,5.56,.045,.05,ink);
   for(const j of [-1,1])metal(x+j*2.76,y+1.05,7.56,.05,.045,.97,ink)
  }
  for(const x of [-7.5,-3.55,3.55,6.75,10.25]){
   window(x,.42,7.14,1.94,2.25,L.galleryWin);
   window(x,.42,6.85,1.94,2.25,L.galleryWin);
   box(x,.34,7.16,2.14,.12,.35,L.ashlar,ivory)
  }
  for(const [x,w] of [[0,3.32],[-10,2.23]]){
   for(const j of [-1,1])wood(x+j*w*.5,0,7.09,.17,2.89,.32,teal);
   wood(x,2.82,7.09,w+.21,.17,.32,teal)
  }
  for(let i=-8;i<=8;i++){
   const col=i%2?0x9b3342:0xffdeae;
   box(i*.33,3.25,8.3,.33,.09,2.4,L.cloth,col);
   box(i*.33,3.02,9.46,.33,.24,.085,L.cloth,col)
  }
  for(const x of [-2.53,2.53]){
   B.lathe(x,0,8.5,[[.34,0],[.34,.1],[.28,.14],[.42,.64],[.46,.67],[.46,.75],[0,.75]],16,L.terracotta,0xc57b5a);
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a);
    B.kind='cutout';
    B.card([x-.12*c,.7,8.5-.12*s],[x+.12*c,.7,8.5+.12*s],[x+.64*c,1.36,8.5+.64*s],[x-.25*c,1.6,8.5-.25*s],L.ivy,0xa7d48e);
    B.kind='opaque'
   }
  }
  // Service cabinetry, exterior phone and mailbox.
  metal(-11.73,.69,2.2,.32,.81,.67,0x597578);
  metal(-11.55,.86,2.2,.07,.34,.19,ink);
  metal(-11.48,1.1,2.2,.09,.075,.25,0xff3832);
  metal(-6,.77,7.25,.83,.68,.32,teal);
  metal(-6,1.22,7.42,.54,.055,.03,ink);
  metal(9,.84,7.23,.62,.81,.24,0xa5352a);
  metal(9,1.62,7.39,.86,.08,.6,0x963121);
  for(const y of [1,1.45])metal(8.82,y,7.45,.125,.12,.19,ink);
  metal(8.82,1.04,7.5,.07,.42,.07,ink);
  for(let i=0;i<12;i++)metal(9.02+i%3*.074,1.05+Math.floor(i/3)*.08,7.36,.055,.055,.04);
  // Reception. Key cubbies, pigeonholes and a brass bell.
  for(const [x,z,w] of [[-4.8,.8,4.93],[-4,-6,3.13],[9,-1.55,3.14]]){
   const y=z===-6?.89:1.14;
   wood(x,y,z,w,.07,1.14);metal(x,y-.1,z+.51,w,.04,.03)
  }
  for(let i=-3;i<=3;i++)wood(-4.8+.64*i,.05,1.22,.1,1,.08);
  wood(-4.6,1.17,-.83,3.7,1.6,.18,0x553f34);
  for(let i=0;i<=4;i++)wood(-4.6,1.17+i*.39,-.7,3.7,.05,.26);
  for(let i=0;i<=8;i++)wood(-6.43+i*.46,1.17,-.7,.043,1.61,.22);
  for(let i=0;i<32;i++)if(i%5!==1)metal(-6.2+i%8*.46,1.24+Math.floor(i/8)*.39,-.69,.062,.17,.05);
  B.lathe(-3.4,1.21,1,[[.12,0],[.12,.04],[.1,.1],[.05,.13],[.02,.14],[.025,.18],[0,.18]],14,L.metal,brass);
  // Writing desk with a brass reading lamp, ink pot, loose files and pens.
  B.lathe(-3.02,.96,-6.13,[[.16,0],[.16,.025],[.08,.05],[.024,.08],[.021,.49],[.072,.52],[0,.54]],16,L.metal,brass);
  B.lathe(-3.02,1.34,-6.13,[[.21,0],[.21,.04],[.18,.11],[.12,.15],[0,.16]],16,L.metal,0x27745a);
  B.cyl(-2.76,.96,-5.8,.057,.135,12,L.metal,brass);
  for(let j=0;j<3;j++)B.cyl(-2.79+j*.028,1.09,-5.8,.009,.054+j*.014,6,L.paint,j===1?0x4c72ae:ink);
  for(let j=0;j<5;j++){
   const x=-2.8+j*.012,z=-6.45+j*.02;
   B.box(x,.96+j*.042,z,.43,.037,.31,L.plaster,ivory,{ry:j*.09});
   B.box(x,.997+j*.042,z,.46,.005,.33,L.cloth,j%2?teal:0xc39562,{ry:j*.09})
  }
  // Padded settee, service linen and fitted shelves.
  box(8.9,.66,2.8,2.9,.56,.26,L.cloth,0xa13c37);
  for(const i of [-1,0,1])box(8.9+i*.82,.78,2.26,.79,.12,.81,L.cloth,0xb94948);
  for(const x of [7.55,10.25])wood(x,.79,2.41,.2,.18,1);
  for(const x of [-6.7,4.3,9.7]){
   wood(x,.05,-6.63,1.65,2.4,.5);
   for(let i=0;i<6;i++){
    wood(x,.08+i*.39,-6.33,1.62,.31,.11,0xa3755d);
    metal(x,.21+i*.39,-6.26,.28,.04,.06)
   }
  }
  // The linen partition ends at z = -3.2. Keep its moulding out of the records doorway.
  for(const y of [.04,1.04,3.58]){
   wood(-7.85,y,1.85,.095,.12,10.1);
   for(const x of [-11.85,11.85])wood(x,y,0,.095,.12,13.8)
  }
  for(const [x,z,w,d] of [[0,4,3.4,5.5],[-4,-3.5,4,2.7],[-10,.5,2,11]]){
   box(x,.005,z,w,.012,d,L.carpet,0xb96353);
   for(const i of [-1,1])box(x+i*(w/2-.11),.018,z,.04,.004,d,L.cloth,brass)
  }
  for(const x of [-4,1,8])for(const z of [-3.6,3.1]){
   B.cyl(x,3.25,z,.035,.67,8,L.metal,brass);
   B.lathe(x,2.96,z,[[.45,0],[.47,.06],[.28,.22],[.08,.33],[0,.36]],16,L.metal,0xe0b67b)
  }
 })
}

function details(scene,h){
 h.power=()=>{};h.collect=()=>{};
 if(typeof document==='undefined'||!scene)return;
 // Keep the survey skyline in the ordinary static chunks. Beyond the
 // block the lettering, register and light pools need no draw calls.
 const group=new T.Group(),lod=new T.LOD();
 lod.position.set(h.x,h.y,h.z);lod.rotation.y=h.yaw;
 lod.addLevel(group,0);lod.addLevel(new T.Group(),115,.1);scene.add(lod);
 // Shared hotel directory atlas, one draw across all the labels.
 const canvas=document.createElement('canvas');
 canvas.width=512;canvas.height=512;
 const ctx=canvas.getContext('2d');
 const xyz=[],uv=[],idx=[];
 function lettering(i,label){
  ctx.fillStyle=i===1?'#773a32':'#173631';ctx.fillRect(0,i*64,512,64);
  ctx.strokeStyle='#c7a567';ctx.lineWidth=2;ctx.strokeRect(5,i*64+5,502,54);
  ctx.font='bold 32px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#ffedbc';ctx.fillText(label,256,i*64+32,482);
 }
 function plaque(x,y,z,w,d,label,i,ry=0){
  lettering(i,label);
  const a=xyz.length/3;
  for(const [s,t] of [[0,0],[1,0],[1,1],[0,1]]){
   xyz.push(x+(s-.5)*w*Math.cos(ry),y+(t-.5)*d,z-(s-.5)*w*Math.sin(ry));uv.push(s,1-(i+1-t)/8)
  }
  idx.push(a,a+1,a+2,a,a+2,a+3)
 }
 plaque(0,3.65,7.45,5.53,.6,'სასტუმრო ლილე     ·     HOTEL LILE',0);
 plaque(-10,3.21,7.27,2.47,.33,'პერსონალი      /      STAFF',1);
 plaque(-4.6,3.04,-.76,3.01,.45,'RECEPTION    ·    მიღება',2);
 plaque(-4,2.36,-6.86,3,.42,'არქივი     /     АРХИВ',3);
 plaque(-6,1.69,7.21,1.46,.24,'ფოსტა   ·   POST',4);
 plaque(9,1.95,7.21,1.7,.28,'ტელეფონი    ·    09',5);
 plaque(-11.83,1.77,2.2,1.31,.23,'220 V     ⚡     220 V',6,Math.PI/2);
 plaque(-11.8,2.01,-4.85,2.24,.36,'არქივი     ·     ARCHIVE    →',7,Math.PI/2);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
 group.add(new T.Mesh(geo,new T.MeshBasicMaterial({map:tex})));
 const book=new T.Group();book.position.set(-4,.965,-5.81);book.rotation.y=-.27;group.add(book);
 for(const [y,w,t,d,col] of [[0,.54,.014,.36,0x7b2927],[.014,.51,.065,.34,0xffedbf],[.08,.54,.02,.36,0x942f26],[.101,.24,.002,.12,0xffe3a4]]){
  const leaf=new T.Mesh(new T.BoxGeometry(w,t,d),new T.MeshStandardMaterial({color:col}));
  leaf.position.y=y+t*.5;book.add(leaf)
 }
 const slip=new T.Mesh(new T.BoxGeometry(.19,.005,.31),new T.MeshStandardMaterial({color:0xf1dba5}));
 slip.position.set(-.12,.106,.063);slip.rotation.y=.16;book.add(slip);
 const lamps=new T.Group();group.add(lamps);
 const bulbs=new T.InstancedMesh(new T.SphereGeometry(.25,12,8),new T.MeshBasicMaterial({color:new T.Color(3,2,1)}),6);
 const pools=new T.InstancedMesh(new T.PlaneGeometry(7,6).rotateX(-Math.PI/2),new T.ShaderMaterial({
  vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 st;void main(){float f=1.-smoothstep(.0,.5,length(st-.5));gl_FragColor=vec4(.9,.53,.18,f*.22);}',
  depthWrite:false,transparent:true,blending:T.AdditiveBlending
 }),6);
 let n=0;
 for(const x of [-4,1,8])for(const z of [-3.6,3.1]){
  bulbs.setMatrixAt(n,new T.Matrix4().makeTranslation(x,3,z));
  pools.setMatrixAt(n++,new T.Matrix4().makeTranslation(x,.028,z))
 }
 lamps.add(bulbs,pools);
 h.power=on=>lamps.visible=!!on;
 // The requisitioned platform gets its mattress back when the detail
 // leaves. Reuse the solid base, the lamp and the hotel's distance cull.
 const linen=[];
 function layer(x,y,z,w,t,d,color,r=0){
  const geo=r?new RoundedBoxGeometry(w,t,d,2,r):new T.BoxGeometry(w,t,d).toNonIndexed();
  const colors=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3);
  const c=new T.Color(color);
  for(let i=0;i<colors.count;i++)colors.setXYZ(i,c.r,c.g,c.b);
  geo.setAttribute('color',colors);linen.push(geo.translate(x,y,z))
 }
 layer(-4.37,1.035,-6,2.14,.15,1.04,0xefe4c5,.06);
 layer(-4.02,1.14,-6,1.45,.07,1.21,0x1b655c,.012);
 layer(-4.71,1.176,-6,.15,.015,1.215,0xf2dfb2,.007);
 for(const x of [-4.59,-3.52,-3.45])layer(x,1.175,-6,.026,.003,1.211,0xebac65);
 for(const z of [-6.59,-5.41]){
  layer(-4.02,.975,z,1.45,.38,.03,0x1b655c);
  for(const x of [-4.59,-3.52,-3.45])layer(x,.98,z,.026,.39,.032,0xebac65)
 }
 layer(-5.13,1.18,-6,.48,.18,.72,0xfff2d9,.09);
 const bed=new T.Mesh(mergeGeometries(linen),new T.MeshStandardMaterial({roughness:1,vertexColors:true}));
 group.add(bed);bed.visible=false;
 h.room=open=>{
  bed.visible=open;book.visible=!open;
  lettering(3,open?'ოთახი 01    /    ROOM 01':'არქივი     /     АРХИВ');
  lettering(7,open?'ოთახი 01    ·    ROOM 01    →':'არქივი     ·     ARCHIVE    →');
  tex.needsUpdate=true
 };
 h.collect=taken=>slip.visible=!taken
}
