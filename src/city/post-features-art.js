// What the things of post-features.js look like. Each has parts that are switched with its state: base (always), set, off, spent,
// after (the post is free). One part may move: the pot in his hands, the radio, the barrel. All print is one canvas.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';
import {CLOTH,GAP,SPOTS} from './post-features.js';

const IRON=0x3a423c,CREAM=0xe9e1ca,POST=0x6a5238,WOOD=0x8d7350,RED=0xb23426,TEAL=0x1d5a4c,GREEN=0x59604a,BLACK=0x17191a,GOLD=0xf0c14a,LEAF=0x6f9e58;
const ARMY=[0x5f6547,0x6b6a4e,0x555c48],HOME=[0xe9e1ca,0x9c3f36,0xd9c7a0],BLOOM=[0xd2452f,0xf0c14a,0xe9e1ca];
const NEAR=150,BIRDS=9;                      // m drawn
const both=[-1,1],ease=t=>t*t*(3-2*t),clamp=x=>Math.max(0,Math.min(1,x));

// ---- the print: [x,y,w,h] on a square of 1024
const CELL={birds:[0,0,512,150],alarm:[512,0,512,256],meal:[0,150,512,256],list:[512,256,384,512],marked:[0,406,384,512],
 phone:[512,768,512,96],home:[512,864,512,96],mail:[0,918,512,106],card:[896,256,128,170],card2:[896,426,128,170],clock:[384,406,128,128]};
let shared=null;
function print(){
 if(shared)return shared;
 const c=document.createElement('canvas');c.width=c.height=1024;const p=c.getContext('2d');
 const rect=(k,x,y,w,h)=>{p.fillStyle=k;p.fillRect(x,y,w,h)};
 const text=(s,x,y,size,color,w,align='center')=>{p.fillStyle=color;p.textAlign=align;p.textBaseline='middle';p.font='bold '+size+'px "Noto Sans Georgian","Noto Sans",sans-serif';p.fillText(s,x,y,w)};
 const sign=(key,bg,edge)=>{const [x,y,w,h]=CELL[key];rect(bg,x,y,w,h);p.strokeStyle=edge;p.lineWidth=7;p.strokeRect(x+9,y+9,w-18,h-18);return [x+w/2,y,w]};
 {const [x,y,w]=sign('birds','#d9c7a0','#5b4630');text('ГОЛУБИ ВЗВОДА',x,y+54,54,'#3a2a1c',w-50);text('НЕ ВЫПУСКАТЬ',x,y+108,38,'#8f2a20',w-60)}
 {const [x,y,w]=sign('alarm','#f0c14a','#23211e');text('СИГНАЛИЗАЦИЯ',x,y+62,58,'#23211e',w-50);text('КАМНЯМИ',x,y+132,52,'#8f2a20',w-60);text('НЕ КИДАТЬ',x,y+194,52,'#8f2a20',w-60)}
 {const [x,y,w]=sign('meal','#e9e1ca','#4b5a3c');text('ГОРЯЧАЯ ЕДА',x,y+52,54,'#3a4a2c',w-50);text('1–3 · 7–9',x,y+122,60,'#23211e',w-60);text('13–15 · 19–21',x,y+194,60,'#23211e',w-60)}
 for(const key of ['list','marked']){
  const [x,y,w,h]=CELL[key];rect('#e9e1ca',x,y,w,h);text('ПРОВЕРИТЬ',x+w/2,y+48,50,'#8f2a20',w-40);text('МАШИНЫ',x+w/2,y+98,44,'#23211e',w-40);
  const cars=['ВАЗ · красный','ВАЗ · белый','ГАЗ · серый','ВАЗ · синий','ВАЗ · зелёный'];
  cars.forEach((s,i)=>{const b=y+162+i*66;text(s,x+76,b,34,'#23211e',w-100,'left');p.strokeStyle='#23211e';p.lineWidth=5;p.strokeRect(x+28,b-15,30,30);if(i<2){p.beginPath();p.moveTo(x+31,b);p.lineTo(x+41,b+10);p.lineTo(x+60,b-18);p.stroke()}});
  if(key==='marked'){p.strokeStyle='#c8202a';p.lineWidth=11;p.beginPath();p.ellipse(x+w/2,y+162+4*66,w/2-14,33,-.03,0,7);p.stroke()}
 }
 {const [x,y,w]=sign('phone','#8f2a20','#f3dcb4');text('ТЕЛЕФОН · ПОСТ 217',x,y+50,44,'#fff4dd',w-50)}
 {const [x,y,w]=sign('home','#1d5a4c','#f0c14a');text('ტელეფონი · უფასოა',x,y+50,44,'#fff4dd',w-50)}
 {const [x,y,w]=sign('mail','#274a78','#f4f4f0');text('ПОЛЕВАЯ ПОЧТА',x,y+55,52,'#f4f4f0',w-50)}
 for(const [key,sky,hill] of [['card','#8fb8c9','#4f7a43'],['card2','#e2b35a','#9c3f36']]){const [x,y,w,h]=CELL[key];rect('#f6f3ea',x,y,w,h);rect(sky,x+9,y+9,w-18,h-60);p.fillStyle=hill;p.beginPath();p.moveTo(x+9,y+h-51);p.lineTo(x+w*.4,y+44);p.lineTo(x+w*.66,y+h*.5);p.lineTo(x+w*.8,y+62);p.lineTo(x+w-9,y+h-51);p.fill();rect('#8d8678',x+18,y+h-38,w-40,5);rect('#8d8678',x+18,y+h-24,w-62,5)}
 {const [x,y,w]=CELL.clock;rect('#f6f3ea',x,y,w,w);p.fillStyle='#23211e';for(let i=0;i<12;i++){const a=i*Math.PI/6,l=i%3?6:13;p.save();p.translate(x+64,y+64);p.rotate(a);p.fillRect(i%3?-2:-4,-57,i%3?4:8,l);p.restore()}}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
 return shared=new T.MeshStandardMaterial({map:t,roughness:.86,side:T.DoubleSide,name:'post feature prints'})
}
function sheet(key,w,h,round){
 const [a,b,c,d]=CELL[key],o=round?new T.CircleGeometry(w/2,28):new T.PlaneGeometry(w,h),uv=o.attributes.uv;
 for(let k=0;k<uv.count;k++)uv.setXY(k,(a+2+uv.getX(k)*(c-4))/1024,1-(b+2+(1-uv.getY(k))*(d-4))/1024);
 return o
}
// a pool of it on the ground
function pool(p,r,k){
 const geo=new T.CircleGeometry(r,24).rotateX(-Math.PI/2),n=geo.attributes.position.count,c=new Float32Array(n*3);c.fill(k,0,3);geo.setAttribute('color',new T.BufferAttribute(c,3));
 const o=new T.Mesh(geo,GLOW());o.position.copy(p);o.raycast=()=>{};o.renderOrder=18;return o
}
const GLOW=()=>new T.MeshBasicMaterial({color:0xffe2a8,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false,toneMapped:false});
// a cone of light, open at both ends, that fades towards the far one
function beam(from,to,r0,r1,k){
 const d=to.clone().sub(from),l=d.length(),geo=new T.CylinderGeometry(r1,r0,l,28,1,true).translate(0,l/2,0);
 const o=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false,toneMapped:false,
  uniforms:{tint:{value:new T.Color(0xffe2a8)},k:{value:k},l:{value:l}},
  vertexShader:'uniform float l;varying float h;varying vec3 n,e;void main(){h=position.y/l;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader:'uniform vec3 tint;uniform float k;varying float h;varying vec3 n,e;void main(){float a=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(tint*k*a*a*(1.-h)*(1.-h),1.);}'}));
 o.position.copy(from);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());o.raycast=()=>{};o.renderOrder=19;return o
}

export function drawFeatures(g,list){
 const views=new Map(),v=new T.Vector3(),w=new T.Vector3();
 for(const q of list){
  const {site:s}=q,group=new T.Group(),parts={},f=s.flip?-1:1,view={group,parts,key:''};group.name='post feature '+q.id;
  const part=key=>{if(!parts[key]){parts[key]=new T.Group();group.add(parts[key])}return parts[key]};
  const pen=(key,fn)=>{const b=new Batch({chunk:0,name:'post-'+q.id+'-'+key});fn(b);for(const o of b.build(part(key),g.world.materials))o.raycast=()=>{}};
  // boxes and rods in the metres of the lot; a mirrored lot mirrors the turns too
  const kit=b=>[(m,y,n,w,h,d,layer,c,o={})=>b.box(m*f,y,n,w,h,d,layer,c,{skip:'',...o,ry:(o.ry||0)*f}),
   (a,c,r,col,layer=L.metal)=>b.beam([a[0]*f,a[1],a[2]],[c[0]*f,c[1],c[2]],r,r,layer,col),
   (m,y,n,r,h,col,layer=L.metal,o)=>b.cyl(m*f,y,n,r,h,11,layer,col,o)];
  const lot=(b,fn)=>b.at(s.x,0,s.z,s.yaw,()=>fn(...kit(b)));
  const draw=(key,fn)=>pen(key,b=>lot(b,(...k)=>fn(...k,b)));
  // things that move are built round their own origin
  const loose=(key,fn)=>pen(key,b=>fn(...kit(b),b));
  const y=(m,n)=>s.P(m,n).y;
  // print on a board: turn 0 faces the street, in the lot's own (unmirrored) sense
  const panel=(key,cell,m,h,n,w,k,turn=0,round=false)=>{const o=new T.Mesh(sheet(cell,w,k,round),print()),p=s.P(m,n);o.position.set(p.x,h,p.z);o.rotation.y=s.yaw+turn*f;o.receiveShadow=true;o.raycast=()=>{};part(key).add(o);return o};
  const flowers=(box,m,h,n,k=.3,seed=0)=>{for(let i=0;i<9;i++){const a=i*2.4+seed,r=k*.5*Math.sqrt(i/9);box(m+Math.cos(a)*r,h-.01,n+Math.sin(a)*r,k*.42,k*(.42-.3*(r/k)),k*.34,L.paint,i%2?LEAF:0x5b8a49,{ry:a})}
   for(let i=0;i<8;i++){const a=i*2.4+seed+.7,r=k*.62*Math.sqrt((i+.3)/8),t=h+k*(.44-.34*(r/k)),x=m+Math.cos(a)*r,z=n+Math.sin(a)*r,c=BLOOM[(i+seed)%3];for(const e of [0,.785])box(x,t,z,k*.25,k*.08,k*.25,L.paint,c,{ry:a+e});box(x,t+k*.08,z,k*.1,k*.04,k*.1,L.paint,0xe2b35a,{ry:a})}};
  const table=(box,m,n,w,d,h,c)=>{const g=y(m,n);box(m,g+h,n,w,.05,d,L.planks,c);for(const i of both)for(const j of both)box(m+i*(w/2-.07),g-.1,n+j*(d/2-.07),.06,h+.1,.06,L.woodTrim,POST);return g+h+.05};

  if(q.kind==='line'){
   const ends=[3.35,.05],top=c=>y(c.m,c.n)+c.lo+c.h;
   draw('base',(box,rod)=>{
    for(const n of ends){box(5.5,y(5.5,n)-.1,n,.09,1.95,.09,L.woodTrim,POST);box(5.5,y(5.5,n)+1.72,n,.5,.06,.06,L.woodTrim,POST)}
    let o=[5.5,y(5.5,ends[0])+1.75,ends[0]];for(const c of CLOTH){const k=[5.5,top(c)+.02,c.n];rod(o,k,.016,CREAM,L.paint);o=k}rod(o,[5.5,y(5.5,ends[1])+1.75,ends[1]],.016,CREAM,L.paint)
   });
   const hang=(key,tint,stripe)=>draw(key,(box,rod,cyl,b)=>CLOTH.forEach((c,i)=>{
    const at=y(c.m,c.n)+c.lo;
    // one cloth in soft folds: it dips between the pegs, swings out below and hangs a little uneven
    const X=12,Y=5,pt=(a,v)=>{const u=a/X,w=1-v/Y,n=c.n+(u-.5)*c.w*(1-.05*w),out=(.035+.05*w)*Math.sin(u*9.4+i*1.9)+.02*w*Math.sin(u*21+i);
     return [(c.m+out)*f,at+c.h*(v/Y)-(v===Y?.05*Math.sin(Math.PI*u):0)+(v===0?.03*Math.sin(u*5+i*2.3):0),n]};
    for(let a=0;a<X;a++)for(let v=0;v<Y;v++){
     const col=stripe?(a>>1)%2?stripe[i]:tint[i]:v===1?0x3a3f2c:tint[i],k=[pt(a,v),pt(a+1,v),pt(a+1,v+1),pt(a,v+1)];
     b.quad(...k,L.cloth,col);b.quad(k[1],k[0],k[3],k[2],L.cloth,col)
    }
    for(const e of both)box(c.m,at+c.h-.03,c.n+e*c.w*.4,.05,.09,.025,L.woodTrim,0xb08a5a)
   }));
   hang('army',ARMY);hang('after',HOME,[0x3f7f8c,0xe2b35a,0x7a2f25])
  }

  if(q.kind==='cans'){
   const a=GAP.m-GAP.w/2,c=GAP.m+GAP.w/2,h=q.at.y,n=GAP.n,TIN=[0xb9b4a4,0x9a5a3c,0x7f8f86];
   draw('set',(box,rod,cyl)=>{
    rod([a,h+.1,n],[GAP.m,h,n],.012,CREAM,L.paint);rod([GAP.m,h,n],[c,h+.1,n],.012,CREAM,L.paint);
    for(let i=0;i<6;i++){const m=a+.2+i*.245,t=h+.1*Math.abs(m-GAP.m)/(GAP.w/2);cyl(m,t-.17-(i%2)*.03,n,.043,.12,TIN[i%3]);box(m,t-.05-(i%2)*.03,n,.008,.06+(i%2)*.03,.008,L.paint,CREAM)}
   });
   draw('off',(box,rod,cyl)=>{rod([a,h+.1,n],[a+.05,h-.75,n-.3],.012,CREAM,L.paint);for(let i=0;i<5;i++)cyl(a+.1+i*.16,y(a,n-.42)+.01,n-.42-(i%2)*.1,.043,.12,TIN[i%3])});
   draw('after',(box,rod,cyl)=>{for(let i=0;i<5;i++){const m=a+.2+i*.3;cyl(m,h-.14,n,.055,.13,TIN[i%3]);for(let k=0;k<4;k++)box(m+(k%2?.03:-.03),h-.02+(k%3)*.05,n+(k>1?.03:-.03),.075,.075,.075,L.paint,BLOOM[(i+k)%3]);box(m,h-.02,n,.09,.06,.09,L.paint,LEAF)}})
  }

  if(q.kind==='fuse'){
   const e=q.at,v=q.face,ry=Math.atan2(v.x,v.z),roof=s.P(1.2,-.75,2.72),wall=e.clone().addScaledVector(v,.06).setY(e.y+1.5);
   const box=(b,x,h,z,w,k,d,layer,c,o)=>b.at(e.x,0,e.z,ry,()=>b.box(x,e.y+h,z,w,k,d,layer,c,{skip:'',...o}));
   pen('base',b=>{
    box(b,0,-.26,.07,.42,.58,.14,L.metal,0x59665f);box(b,0,.36,.09,.5,.04,.2,L.corrugated,0x7c8478);
    b.beam([e.x+v.x*.06,e.y+.3,e.z+v.z*.06],wall.toArray(),.03,.03,L.paint,BLACK);
    // the army's cable, sagging over to the roof of the container
    let o=wall;for(let i=1;i<=10;i++){const t=i/10,k=wall.clone().lerp(roof,t);k.y-=.55*Math.sin(t*Math.PI);b.beam(o.toArray(),k.toArray(),.032,.032,L.paint,BLACK);o=k}
    b.at(roof.x,0,roof.z,s.yaw,()=>{b.box(0,roof.y-.1,0,.07,.5,.07,L.metal,IRON,{skip:''});b.box(0,roof.y+.38,.06,.5,.3,.16,L.metal,IRON,{skip:''})})
   });
   const face=(key,lit)=>pen(key,b=>{
    box(b,.07,lit?.02:-.16,.16,.06,.18,.06,L.paint,RED);box(b,-.1,.16,.145,.07,.07,.02,L.paint,lit?0x59e07a:0x3a2320,{em:lit?.9:0});box(b,0,-.2,.143,.3,.07,.01,L.paint,CREAM);
    b.at(roof.x,0,roof.z,s.yaw,()=>b.box(0,roof.y+.41,.145,.44,.24,.02,L.paint,lit?0xffe9b8:0x55564f,{em:lit?.95:0,skip:''}))
   });
   face('set',true);face('off',false);
   pen('after',b=>{for(let i=0;i<3;i++)box(b,-.5,-.12+i*.17,.02,.34,.12,.02,L.paint,i%2?TEAL:CREAM);box(b,0,.72,.16,.2,.16,.2,L.glass,0xffd58a,{em:.95})})
  }

  if(q.kind==='birds'){
   const [m,n]=SPOTS.birds.at,h=y(m,n)+.72,cage=(box,rod,wood,roof)=>{
    for(const i of both)for(const j of both)box(m+i*.62,h-.9,n+j*.36,.07,1.62,.07,L.woodTrim,POST);
    box(m,h,n,1.36,.06,.82,L.planks,wood);box(m,h+.66,n,1.36,.05,.82,L.planks,wood);box(m,h+.71,n+.02,1.56,.05,1,L.corrugated,roof);
    box(m+.02,h+.06,n+.38,1.24,.6,.03,L.planks,wood);                                     // boards towards the yard
    for(const e of both)for(let i=0;i<6;i++)rod([m+e*.65,h+.05,n-.33+i*.13],[m+e*.65,h+.67,n-.33+i*.13],.013,0xb9b4a4);
    rod([m-.5,h+.3,n+.1],[m+.5,h+.3,n+.1],.035,WOOD,L.woodTrim)};
   draw('base',(box,rod)=>{cage(box,rod,0x9a8258,0x7c8478);box(m,h-.55,n-.37,.9,.3,.03,L.planks,WOOD)});
   panel('base','birds',m,h-.4,n-.392,.88,.26,Math.PI);
   const bars=(box,rod,at,open)=>{for(let i=0;i<=8;i++){const u=i*.075;open?rod([at-u*.35,h+.06,n-.39-u*.94],[at-u*.35,h+.66,n-.39-u*.94],.013,0xb9b4a4):rod([at+u,h+.06,n-.39],[at+u,h+.66,n-.39],.013,0xb9b4a4)}
    const end=open?[at-.21,n-.39-.564]:[at+.6,n-.39];for(const k of [.07,.36,.65])rod([at,h+k,n-.39],[end[0],h+k,end[1]],.02,IRON)};
   draw('set',(box,rod)=>{bars(box,rod,m-.62,false);bars(box,rod,m+.02,false);box(m,h+.3,n-.42,.06,.1,.05,L.metal,0xc9a24a)});
   draw('off',(box,rod)=>{bars(box,rod,m-.62,true);bars(box,rod,m+.02,false)});
   draw('after',(box,rod)=>{cage(box,rod,0x8fb0ae,RED);box(m,h+.76,n,.7,.42,.5,L.planks,CREAM);box(m,h+1.18,n,.9,.05,.7,L.corrugated,RED);box(m,h+.84,n-.255,.18,.24,.01,L.paint,0x23211e);box(m,h-.55,n-.37,.9,.3,.03,L.planks,WOOD);flowers(box,m-.8,h-.72,n-.2,.34,1)});
   // The birds: one body and one wing, both instanced. They sit in the cage, fly over the container and peck about on the pavement
   const tint=(o,c)=>{const k=new T.Color(c),a=new Float32Array(o.attributes.position.count*3);for(let i=0;i<a.length;i+=3)k.toArray(a,i);return o.setAttribute('color',new T.BufferAttribute(a,3))};
   const geo=mergeGeometries([tint(new T.SphereGeometry(.075,9,7).scale(1,.92,1.75).rotateX(-.2),0x8b98a3),tint(new T.SphereGeometry(.043,8,6).translate(0,.105,.115),0x46606a),tint(new T.CylinderGeometry(.03,.05,.09,7).rotateX(.5).translate(0,.06,.095),0x5c7a6d),
    tint(new T.BoxGeometry(.016,.014,.035).translate(0,.1,.165),0x2b2724),tint(new T.BoxGeometry(.07,.014,.13).translate(0,-.005,-.17),0x4a5560),tint(new T.BoxGeometry(.012,.07,.012).translate(.025,-.095,.01),0xc0563c),tint(new T.BoxGeometry(.012,.07,.012).translate(-.025,-.095,.01),0xc0563c)]);
   const wing=mergeGeometries([tint(new T.PlaneGeometry(.13,.15).rotateX(-Math.PI/2).translate(.065,0,0),0x87939d),tint(new T.PlaneGeometry(.13,.12).rotateX(-Math.PI/2).translate(.195,0,-.015),0x59656f)]),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide});
   const flock=new T.InstancedMesh(geo,mat,BIRDS),wings=new T.InstancedMesh(wing,mat,BIRDS*2);
   for(const o of [flock,wings]){o.frustumCulled=false;o.raycast=()=>{};o.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(o)}
   const M=new T.Matrix4(),W=new T.Matrix4(),R=new T.Matrix4(),E=new T.Euler(),Q=new T.Quaternion(),S=new T.Vector3(1.15,1.15,1.15),A=new T.Vector3(),C=new T.Vector3(),FOLD=new T.Vector3(.27,1,.95);
   const home=i=>s.P(m-.5+(i%5)*.25,n+(i<5?.1:-.2)).setY(h+(i<5?.42:.18)),down=i=>{const [a,b]=SPOTS.birds.face,k=i*2.4,o=s.P(a+Math.cos(k)*(.5+.22*i),b-1.5+Math.sin(k)*(.4+.17*i));o.y+=.14;return o};
   view.move=(t,taken)=>{
    const out=q.state==='off'?q.air:0;
    for(let i=0;i<BIRDS;i++){
     const go=clamp((out-.15*i)/4.2),back=clamp((out-39-.12*i)/4),k=ease(go)*(1-ease(back)),fly=go>0&&go<1||back>0&&back<1;
     A.copy(home(i));C.copy(down(i));if(taken){A.copy(s.P(m-.7+i*.17,n-.1+(i%3)*.12)).setY(h+.89);if(i===4)A.copy(s.P(m,n)).setY(h+1.36)}
     let yaw=Math.atan2(C.x-A.x,C.z-A.z)+(back>0?Math.PI:0);
     v.copy(A).lerp(C,k);v.y+=Math.sin(Math.PI*k)*(4.4+.35*i);
     if(!fly){yaw=i*1.7+.4*Math.sin(t*.5+i);if(go===1&&!back){v.x+=.25*Math.sin(t*.4+i*2);v.z+=.25*Math.cos(t*.33+i)}}
     const peck=!fly&&go===1&&Math.sin(t*2.2+i*1.9)>.2?.5:0;
     Q.setFromEuler(E.set(peck,yaw,0,'YXZ'));M.compose(v,Q,S);flock.setMatrixAt(i,M);
     for(const e of both){const a=fly?Math.sin(t*19+i)*1:-1.2;W.makeRotationZ(a);if(!fly)W.scale(FOLD);R.makeRotationY(e>0?0:Math.PI);W.premultiply(R);W.setPosition(e*(fly?.045:.062),.045,fly?0:-.03);W.premultiply(M);wings.setMatrixAt(i*2+(e>0?1:0),W)}
    }
    flock.instanceMatrix.needsUpdate=wings.instanceMatrix.needsUpdate=true
   }
  }

  if(q.kind==='radio'){
   loose('thing',(box,rod,cyl)=>{
    box(0,0,0,.44,.25,.13,L.paint,0x7a2f25);box(0,.02,.067,.4,.21,.01,L.paint,CREAM);box(-.09,.05,.074,.18,.14,.01,L.paint,0x23211e);for(let i=0;i<5;i++)box(-.09,.06+i*.026,.081,.16,.008,.004,L.metal,0xb9b4a4);
    box(.11,.14,.075,.15,.06,.01,L.paint,0xffd58a,{em:.7});for(const e of [.06,.15])box(e,.065,.082,.04,.04,.025,L.metal,0xb9b4a4);
    rod([-.19,.25,0],[-.19,.31,0],.018,0xb9b4a4);rod([.19,.25,0],[.19,.31,0],.018,0xb9b4a4);rod([-.19,.31,0],[.19,.31,0],.022,0x23211e);rod([.17,.25,-.04],[.34,.75,-.06],.009,0xd9d5c8)});
   const [m,n]=SPOTS.radio.at,h=q.shelf.y;
   draw('base',(box)=>box(m,h-.004,n,.56,.012,.3,L.cloth,0x6d7358));
   draw('after',(box)=>{for(let i=0;i<6;i++)box(m-.45+i*.18,h-.002,n,.18,.016,.36,L.cloth,i%2?0x9c3f36:CREAM);flowers(box,m+.62,h,n,.24,2);box(m-.55,h,n,.09,.12,.09,L.glass,0x8a3b2a)})
  }

  if(q.kind==='horn'){
   const [m,n]=SPOTS.horn.at,h=y(m,n),c=q.car,[a]=SPOTS.horn.foot;
   draw('base',(box)=>{for(const e of both)box(m+e*.4,h-.1,n-.04,.06,1.2,.06,L.metal,IRON);box(m,h+.68,n-.02,1.08,.56,.03,L.metal,IRON)});
   panel('base','alarm',m,h+.96,n+.002,1.02,.5);panel('base','alarm',m,h+.96,n-.042,1.02,.5,Math.PI);
   pen('blink',b=>b.at(c.x,c.y,c.z,c.yaw,()=>{for(const i of both)for(const j of both)b.box(i*1.05,1.32,j*3.5,.26,.2,.26,L.glass,0xffa020,{em:1,skip:''})}));
   draw('after',(box,rod,cyl)=>{
    const t=table(box,a+1.4,n-1.1,1.7,.7,.62,0xa58258);for(let i=0;i<4;i++){const k=a+.8+i*.4;cyl(k,t,n-1.1,.13,.26,[0x9aa5ad,0x3f7f8c][i%2]);flowers(box,k,t+.24,n-1.1,.27,i)}
    for(const e of both)rod([a+1.4+e*.95,h,n-1.45],[a+1.4+e*.95,h+2.05,n-1.45],.05,POST,L.woodTrim);
    for(let i=0;i<8;i++)rod([a+.51+i*.254,h+2.05,n-1.5],[a+.51+i*.254,h+1.8,n-.55],.252,i%2?CREAM:0x9c3f36,L.cloth)});
   view.blink=true
  }

  if(q.kind==='lamp'){
   const [m,n]=SPOTS.lamp.at,h=y(m,n),top=h+2.72,o=s.P(m,n).setY(top);
   draw('base',(box,rod,cyl)=>{for(let i=0;i<3;i++){const a=i*2.09+.5;rod([m,h+.75,n],[m+Math.cos(a)*.6,h-.03,n+Math.sin(a)*.6],.045,BLACK)}rod([m,h+.3,n],[m,top-.22,n],.055,0x9aa5ad);rod([m,h+1.1,n],[m-.34,h+1.02,n-.1],.03,BLACK);box(m-.36,h+.98,n-.11,.1,.05,.05,L.paint,RED);
    box(m,h+1.28,n,.2,.3,.16,L.metal,IRON);rod([m,h+.6,n+.05],[m-.4,h+.02,n+.6],.022,BLACK,L.paint);rod([m-.4,h+.02,n+.6],[5.1,y(5.1,n+1)+.03,n+1],.022,BLACK,L.paint)});
   const head=(key,to)=>{
    const d=to.clone().sub(o).normalize(),turn=Math.atan2(d.x,d.z),tilt=Math.asin(-d.y);
    pen(key,b=>{const at=(z,r,l,c,layer=L.metal,k={})=>{const p=o.clone().addScaledVector(d,z),q2=o.clone().addScaledVector(d,z+l);b.beam(p.toArray(),q2.toArray(),r,r,layer,c,{caps:true,...k})};
     at(-.34,.3,.2,BLACK);at(-.16,.38,.4,0x23262a);at(.24,.31,.012,0xfff0c4,L.paint,{em:1});
     b.at(o.x,o.y,o.z,turn,()=>{for(const e of both)b.box(e*.225,-.24,0,.035,.4,.07,L.metal,0x9aa5ad,{skip:''});b.box(0,-.26,0,.49,.035,.07,L.metal,0x9aa5ad,{skip:''});
      const c=Math.cos(tilt),k=Math.sin(tilt);for(const e of both)b.quad([e*.2,-.19*c-.25*k,.25*c-.19*k],[e*.36,-.2*c-.5*k,.5*c-.2*k],[e*.36,.2*c-.5*k,.5*c+.2*k],[e*.2,.19*c-.25*k,.25*c+.19*k],L.metal,BLACK),b.quad([e*.36,-.2*c-.5*k,.5*c-.2*k],[e*.2,-.19*c-.25*k,.25*c-.19*k],[e*.2,.19*c-.25*k,.25*c+.19*k],[e*.36,.2*c-.5*k,.5*c+.2*k],L.metal,BLACK)})});
    const ray=beam(o.clone().addScaledVector(d,.3),to,.17,Math.min(2.3,.17+o.distanceTo(to)*.24),.4);part(key+'-dark').add(ray);if(key!=='after')part(key+'-dark').add(pool(to.clone().setY(to.y+.08),2.1,.16))
   };
   head('set',s.P(2.2,-4.9));head('off',s.P(-.2,.4));head('after',s.flag.clone().setY(s.flag.y+.5))
  }

  if(q.kind==='meal'){
   const [m,n]=SPOTS.meal.at,[pm,pn]=SPOTS.meal.pot,h=y(m,n);
   loose('thing',(box,rod,cyl)=>{cyl(0,0,0,.19,.42,GREEN);cyl(0,.42,0,.165,.05,0x7f867c);box(0,.47,0,.1,.04,.04,L.metal,BLACK);for(const e of both){box(e*.2,.3,0,.04,.12,.06,L.metal,IRON);box(e*.215,.34,0,.05,.03,.14,L.metal,BLACK)}for(const k of [.06,.33])cyl(0,k,0,.196,.025,IRON)});
   view.places={set:s.P(pm,pn),off:s.P(m+.35,n,.67)};
   let t;draw('base',(box,rod,cyl)=>{t=table(box,m,n,1.5,.7,.62,0xa58258);for(let i=0;i<3;i++)cyl(m-.55+i*.2,t,n+.05*(i%2),.085,.05,0xb9b4a4);
    for(const e of both)box(m-1.35+e*.42,h-.1,n+.02,.06,1.75,.06,L.woodTrim,POST);box(m-1.35,h+1.05,n+.05,1.12,.58,.03,L.planks,WOOD);box(pm,y(pm,pn)-.05,pn,.5,.05,.5,L.planks,WOOD)});
   panel('base','meal',m-1.35,h+1.34,n+.072,1.06,.53);panel('base','meal',m-1.35,h+1.34,n+.028,1.06,.53,Math.PI);
   draw('after',(box,rod,cyl)=>{const a=m+.1,t=table(box,a,n,1.9,.8,.64,0xa58258);for(let i=0;i<6;i++)box(a-.78+i*.31,t,n,.31,.008,.82,L.cloth,i%2?0x9c3f36:CREAM);cyl(a-.1,t,n,.24,.3,0x9a5a3c);cyl(a-.1,t+.3,n,.22,.02,0xc9803a,L.paint);for(let i=0;i<4;i++){cyl(a-.75+(i%2)*.24,t,n-.18+(i>1?.32:0),.09,.06,CREAM,L.paint)}for(let i=0;i<3;i++)box(a+.5,t+.01+i*.05,n,.34-.05*i,.06,.16,L.paint,0xc9954f,{ry:.3*i});flowers(box,a+.77,t,n+.2,.24,1)})
  }

  if(q.kind==='ring'){
   const [m,n]=SPOTS.ring.at,h=y(m,n),shell=(c)=>(box,rod)=>{
    box(m,h-.2,n-.14,.12,2.5,.12,L.metal,IRON);box(m,h+.92,n,.62,1.12,.07,L.metal,c);for(const e of both)box(m+e*.33,h+.92,n+.17,.05,1.12,.4,L.metal,c);box(m,h+2.04,n+.13,.78,.07,.56,L.metal,c);
    box(m,h+1.04,n+.12,.34,.56,.16,L.metal,0x23262a);box(m,h+1.42,n+.205,.22,.11,.01,L.paint,CREAM);for(let i=0;i<9;i++)box(m-.06+(i%3)*.06,h+1.16+(i/3|0)*.065,n+.206,.042,.042,.014,L.metal,0xb9b4a4);
    box(m-.22,h+1.16,n+.2,.055,.28,.07,L.paint,BLACK);rod([m-.22,h+1.16,n+.2],[m-.05,h+.98,n+.24],.014,0xb9b4a4);rod([m-.05,h+.98,n+.24],[m+.08,h+1.1,n+.2],.014,0xb9b4a4);box(m,h+2.11,n+.36,.86,.2,.04,L.metal,c);box(m,h+2.11,n-.1,.86,.2,.04,L.metal,c)};
   draw('army',shell(0x7a2f25));draw('after',(box,rod)=>{shell(TEAL)(box,rod);flowers(box,m+.62,h,n+.05,.36,1);flowers(box,m-.62,h,n+.05,.36,2)});
   panel('army','phone',m,h+2.21,n+.385,.82,.17);panel('army','phone',m,h+2.21,n-.125,.82,.17,Math.PI);panel('after','home',m,h+2.21,n+.385,.82,.17);panel('after','home',m,h+2.21,n-.125,.82,.17,Math.PI)
  }

  if(q.kind==='list'){
   const [m,n]=SPOTS.list.at,h=y(m,n),c=q.car;
   draw('army',(box)=>{for(const e of both)box(m-.05,h-.15,n+e*.3,.07,1.95,.07,L.woodTrim,POST);box(m-.02,h+.85,n,.04,.92,.7,L.planks,WOOD);box(m+.04,h+1.8,n,.34,.04,.86,L.corrugated,0x7c8478);box(m+.03,h+.88,n+.36,.03,.16,.03,L.paint,RED)});
   panel('set','list',m+.004,h+1.32,n,.6,.8,Math.PI/2);panel('off','marked',m+.004,h+1.32,n,.6,.8,Math.PI/2);
   // the slip under the wiper of that car
   pen('off',b=>b.at(c.x,c.y??q.look.y,c.z,c.yaw,()=>{for(const e of both)b.box(e*.12,1.345,e*.75,.36,.03,.26,L.paint,GOLD,{skip:''})}));
   draw('after',(box,rod,cyl)=>{const a=m,k=n+3.2,t=table(box,a,k,1.8,.7,.68,0xa58258);for(let i=0;i<10;i++)box(a-.72+(i%5)*.35,t,k-.16+(i>4?.32:0),.24,.03+.012*(i%3),.17,L.paint,[TEAL,0x7a2f25,CREAM][i%3],{ry:.1*(i%4)-.15});cyl(a+.8,t,k-.2,.05,.12,0x9a5a3c)})
  }

  if(q.kind==='barrel'){
   const [m,n]=SPOTS.barrel.at,h=y(m,n);
   const hoops=(cyl,z,at,b)=>{b.lathe(0,z,at,[[0,.02],[.27,.02],[.29,0],[.29,.84],[.27,.82],[0,.82]],16,L.metalWorn,0x4d6b52);for(const k of [.05,.27,.55,.77])cyl(0,z+k,at,.303,.035,IRON);cyl(.13,z+.82,at+.1,.035,.02,0xb9b4a4)};
   loose('thing',(box,rod,cyl,b)=>hoops(cyl,-.42,0,b));
   draw('set',(box)=>{box(m-.36,h-.03,n-.2,.2,.15,.12,L.woodTrim,0xc08a4a,{ry:.1});box(m-.36,h-.03,n+.2,.2,.15,.12,L.woodTrim,0xc08a4a,{ry:-.1});box(m-.36,h+.08,n,.05,.03,.55,L.paint,RED)});
   draw('spent',(box)=>{box(m-.05,h,n-.45,.2,.1,.12,L.woodTrim,0xc08a4a,{ry:1.1});box(m+.2,h,n+.5,.2,.1,.12,L.woodTrim,0xc08a4a,{ry:.5})});
   draw('after',(box,rod,cyl)=>{const a=6.7,k=1.2,t=y(a,k);cyl(a,t-.05,k,.3,.8,0x4d6b52,L.metalWorn);box(a,t+.75,k,.86,.06,.62,L.planks,0x7a4a2a);box(a,t+.81,k,.03,.02,.6,L.paint,0x3a2320);for(let i=0;i<6;i++)for(const e of both)box(a+e*(.07+i*.062),t+.811,k+e*.16*(i%2?1:-1),.03,.004,.22,L.paint,i%2?CREAM:0x9c3f36);
    for(let i=0;i<9;i++)cyl(a-.34+(i%5)*.15,t+.815,k-.24+(i>4?.46:0),.028,.018,i%2?0xf4f4f0:0x23211e,L.paint);for(const e of both){box(a+e*.8,t+.4,k,.38,.05,.38,L.planks,0xa58258);for(const i of both)for(const j of both)box(a+e*.8+i*.14,t-.08,k+j*.14,.05,.5,.05,L.woodTrim,POST)}});
   const axis=s.P(0,1).sub(s.P(0,0)).setY(0).normalize(),dir=q.end.clone().sub(q.at).setY(0),l=q.at.distanceTo(q.end),lay=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis),spin=new T.Quaternion(),turn=new T.Vector3().crossVectors(new T.Vector3(0,1,0),dir.normalize());
   view.move=()=>{const o=parts.thing,k=q.state==='set'?0:q.run/l,[ex,en]=SPOTS.barrel.end,p=s.P(m+(ex-m)*k,n+(en-n)*k,.29);o.position.copy(p);o.quaternion.copy(spin.setFromAxisAngle(turn,(q.state==='set'?0:q.run)/.29)).multiply(lay)}
  }

  if(q.kind==='smoke'){
   const [m,n]=SPOTS.smoke.at,h=y(m,n),heap=(tint,k,em=0)=>(box,rod,cyl)=>{for(let i=0;i<240;i++){const a=i*2.4,r=1.02*Math.sqrt((i+.5)/240),z=.52*k*(1-r*r*.92),v=(i*7%11)/11;box(m+Math.cos(a)*r,h-.03+z,n+Math.sin(a)*r*.8,.15+.05*v,.012+.05*v*(1-r),.1+.04*v,L.paint,tint[i%tint.length],{ry:a*1.7+v,em:em&&i%tint.length===3?em:0})}for(let j=0;j<4;j++){const r=[.86,.62,.4,.18],y=a=>.52*k*(1-a*a*.92)-.03;cyl(m,h+(j?y(r[j-1])-.02:-.06),n,r[j]*.98,j?y(r[j])-y(r[j-1])+.02:y(r[0])+.03,tint[j%2],L.paint,{r1:(r[j+1]??.05)})}};
   const rake=(box,rod)=>{const a=m+1.15,z=n+.25;rod([a,h+.02,z],[a+.35,h+1.55,z+.1],.03,0xa58258,L.woodTrim);rod([a-.25,h+.05,z-.06],[a+.25,h+.05,z+.04],.03,IRON);for(let i=0;i<7;i++)rod([a-.24+i*.08,h+.05,z-.06+i*.015],[a-.25+i*.08,h-.02,z-.14+i*.015],.012,IRON)};
   draw('base',(box,rod)=>rake(box,rod));draw('set',heap([0x8a5a2a,0xb0782e,0x9c4a26,0xc9973f],1));draw('off',heap([0x3a2a1c,0x5a3a20,0x2a2320,0xe0481a],.85,.3));draw('spent',heap([0x3a3633,0x57524c,0x2a2725,0x6b655d],.35));
   draw('after',(box,rod,cyl)=>{heap([0x5a4030,0x4a3626,0x5a4030,0x4a3626],.4)(box,rod,cyl);for(let i=0;i<5;i++)flowers(box,m+Math.cos(i*1.26)*.55,h+.14,n+Math.sin(i*1.26)*.45,.34,i);
    // the rose arch over what used to be the way in
    const A=[1.2,3.4],z=-4.15,g=Math.max(y(A[0],z),y(A[1],z));for(const a of A)for(const e of both)rod([a,g-.2,z+e*.2],[a,g+1.95,z+e*.2],.05,CREAM,L.woodTrim);let o=null;for(let i=0;i<=8;i++){const t=i/8*Math.PI,k=[2.3-Math.cos(t)*1.1,g+1.95+Math.sin(t)*.62,z];if(o)for(const e of both)rod([o[0],o[1],z+e*.2],[k[0],k[1],z+e*.2],.05,CREAM,L.woodTrim);flowers(box,k[0],k[1]-.02,z,.32,i);o=k}for(const a of A)for(let i=0;i<4;i++)flowers(box,a,g+.2+i*.45,z,.3,i)});
   // smoke rolls from the heap along the lane, past the gap. Loaded late: the vapour knows the map, and the tests have none
   import('../cine/vapour.js').then(({vapour})=>{
    const at=(a,b,k)=>s.P(a,b,k),d=s.P(-1,0).sub(s.P(0,0)),drift=k=>[d.x*k,d.z*k];
    view.cloud=vapour([{p:at(m,n,.4),n:34,rise:2.7,size:1.5,life:5.5,drift:drift(3.6),spread:.9,alpha:.8},{p:at(2.4,-4.6,.1),n:30,rise:2.4,size:1.9,life:5,drift:drift(1.4),spread:2.2,alpha:.78}],{near:.05,lit:.2,color:[.5,.49,.47]});
    view.cloud.mesh.visible=false;group.add(view.cloud.mesh)
   }).catch(e=>console.warn('post smoke',e));
   view.move=()=>{const c=view.cloud;if(!c)return;const k=q.state==='off'?Math.min(1,q.air/3,(37-q.air)/5):0;c.mesh.visible=k>0;if(k>0){c.u.amount.value=k;c.u.time.value=q.air}}
  }

  if(q.kind==='clock'){
   const [m,n]=SPOTS.clock.at,h=y(m,n),z=h+3.05,turn=1.9;
   draw('base',(box,rod,cyl)=>{cyl(m,h-.2,n,.13,.5,IRON);cyl(m,h+.3,n,.06,2.45,IRON);cyl(m,h+2.62,n,.11,.08,0xc9a24a);
    const c=Math.cos(turn),k=Math.sin(turn);box(m,z-.36,n,.78,.74,.2,L.metal,IRON,{ry:turn});box(m,z+.38,n,.88,.07,.3,L.metal,0xc9a24a,{ry:turn});box(m,h+1.02,n,.24,.34,.24,L.metal,0x7a2f25,{ry:turn});rod([m+k*.12,h+1.2,n+c*.12],[m+k*.26,h+1.2,n+c*.26],.03,0xc9a24a);box(m+k*.28,h+1.14,n+c*.28,.05,.14,.05,L.metal,0xc9a24a,{ry:turn})});
   view.hands=[];
   for(const e of [0,1]){const k=turn+e*Math.PI,x=Math.sin(k),c=Math.cos(k);panel('base','clock',m+x*.112,z,n+c*.112,.68,.68,k,true);
    for(const [i,l,b] of [[0,.17,.045],[1,.27,.028]]){const o=new T.Mesh(new T.PlaneGeometry(b,l+.05).translate(0,l/2-.02,0),new T.MeshStandardMaterial({color:0x17191a,side:T.DoubleSide})),p=s.P(m+x*(.12+i*.004),n+c*(.12+i*.004));o.position.set(p.x,z,p.z);o.rotation.set(0,s.yaw+k*f,0);o.raycast=()=>{};part('base').add(o);view.hands.push([o,i])}}
   draw('after',(box,rod)=>{for(const e of both){rod([m,h+2.4,n],[m+e*.42,h+2.4,n],.03,0xc9a24a);flowers(box,m+e*.42,h+2.05,n,.32,e+1)}flowers(box,m,h+.02,n+.4,.4,1);flowers(box,m+.45,h+.02,n,.36,2)});
   view.move=()=>{
    const wrong=q.state==='off'?8:0,o=(g.city.weather?.hour??12)+wrong;q.dial=(q.dial??o)+Math.max(-.35,Math.min(.35,o-(q.dial??o)));if(Math.abs(o-q.dial)>12)q.dial=o;
    for(const [k,i] of view.hands)k.rotation.z=-(i?q.dial%1:q.dial/12)*Math.PI*2
   }
  }

  if(q.kind==='mail'){
   const [m,n]=SPOTS.mail.at,h=y(m,n),box0=(c)=>(box,rod)=>{box(m,h-.2,n,.1,1.25,.1,L.woodTrim,POST);box(m,h+1.02,n,.62,.44,.42,L.metal,c);box(m,h+1.46,n,.7,.05,.5,L.metal,c);box(m,h+1.34,n+.213,.36,.035,.012,L.paint,BLACK)};
   draw('army',box0(0x274a78));panel('army','mail',m,h+1.15,n+.216,.56,.13);
   const flag=(key,up)=>draw(key,(box)=>{const a=m+.33;up?(box(a,h+1.2,n+.1,.03,.56,.05,L.metal,0xc9a24a),box(a,h+1.58,n-.02,.03,.18,.28,L.paint,RED)):(box(a,h+1.18,n-.1,.03,.05,.5,L.metal,0xc9a24a),box(a,h+1.12,n-.36,.03,.17,.16,L.paint,RED))});
   flag('set',false);flag('off',true);
   draw('after',(box,rod)=>{box0(TEAL)(box,rod);const a=m+2.3,k=y(a,n);box(a,k-.2,n,.08,1.95,.08,L.woodTrim,POST);rod([m,h+1.5,n],[a,k+1.62,n],.014,CREAM,L.paint);flowers(box,m,h+1.51,n,.26,1)});
   for(let i=0;i<5;i++){const k=(i+.8)/5.6,b=y(m+2.3,n);panel('after',i%2?'card':'card2',m+2.3*k,h+1.5+(b+.12-h)*k-.13,n+.01,.2,.26,.05*(i-2))}
  }

  group.matrixAutoUpdate=false;g.scene.add(group);views.set(q,view)
 }
 let clock=0;
 return (q,taken,dt=0)=>{
  const o=views.get(q),near=Math.hypot(g.player.pos.x-q.site.x,g.player.pos.z-q.site.z)<NEAR;if(near)clock+=dt/8;
  const dark=q.kind==='lamp'&&(g.city.weather?.daylight??1)<.35,key=near+q.state+taken+dark+!!q.blink;
  if(near){
   o.move?.(clock,taken);
   const k=o.parts.thing;
   if(k&&(q.kind==='meal'||q.kind==='radio')){
    const e=q.kind==='meal'?q.carry:q.state==='back'?q.man:null,held=q.state==='held';
    if(e){const a=e.yaw;k.position.set(e.pos.x-Math.sin(a)*.42,e.pos.y+(q.kind==='meal'?.83:.98),e.pos.z-Math.cos(a)*.42);k.rotation.set(0,a+Math.PI,0)}
    else if(held){const c=g.camera;w.set(-.34,-.36,-.62).applyQuaternion(c.quaternion);k.position.copy(c.position).add(w);k.quaternion.copy(c.quaternion);k.rotateY(.5)}
    else if(q.kind==='meal'){k.position.copy(o.places[q.state==='off'?'off':'set']);k.rotation.set(0,q.site.yaw,0)}
    else{k.position.copy(q.at);k.rotation.set(0,q.site.yaw+(q.state==='set'?Math.PI-.35:q.at.x%3),0)}
   }
  }
  if(key===o.key)return;o.key=key;o.group.visible=near;
  const P=o.parts,show=(k,on)=>{if(P[k])P[k].visible=on},state=q.state;
  show('army',!taken);show('after',taken);show('thing',!taken||q.kind==='radio');
  show('set',(state==='set'||q.kind==='mail'&&state==='spent')&&!(taken&&q.kind!=='fuse'));
  const off=q.kind==='fuse'||q.kind==='cans'||q.kind==='birds'||q.kind==='lamp'||q.kind==='list'||q.kind==='mail'?state!=='set':state==='off';
  show('off',off&&!(taken&&q.kind!=='fuse'));show('spent',(state==='spent'||state==='roll')&&!taken);
  show('set-dark',dark&&state==='set'&&!taken);show('off-dark',dark&&state==='off'&&!taken);show('after-dark',dark&&taken);
  show('blink',!!q.blink&&!taken);
  if(taken&&['birds','horn','meal'].includes(q.kind))show('base',false)
 }
}
