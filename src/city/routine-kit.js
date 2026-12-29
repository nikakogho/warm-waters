// What a soldier has in his hands when he is not holding a rifle, and how he holds it. The clips join the library of the actors
// (poses.js); every one of them hangs the rifle on his back, so nothing floats while he reads papers or eats. Props are pooled
// meshes that follow a hand after the rig has posed, like the shopping bags of the walkers.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {B} from '../actors/bones.js';
import {I,CLIPS,ss,bump,relaxed,rh,lh} from '../actors/poses.js';
import {rot} from '../actors/vmath.js';
import {marketBag} from './groceries.js';
import {shoti} from './goods-bread.js';

// ---- poses
const ALL=Object.values(I),{sin,cos,PI,max,abs}=Math;
const sling=(P,a)=>{P[I.wr]=P[I.wl]=0;if(a.armed&&a.hold!=='pistol'){P[I.wx]=.10;P[I.wy]=-.17;P[I.wz]=.235;P[I.wrx]=1.16;P[I.wry]=PI/2;P[I.wrz]=0}};
const chat=(P,t,a,k=1)=>{P[I.jaw]=k*max(0,.10*sin(t*11+sin(t*3)*2))*(.6+.4*sin(t*2.3));P[I.hdx]+=k*.04*sin(t*2.6);P[I.hdz]=k*.04*sin(t*1.9)};
// free arms, everything else as the body stands or sits
const calm=(P,a)=>{const sx=P[I.sx],hx=P[I.hdx],y=P[I.hy],z=P[I.hz],r=P[I.hrx],f=[P[I.fr],P[I.fl],P[I.frx],P[I.fry],P[I.frz],P[I.frp],P[I.flx],P[I.fly],P[I.flz],P[I.flp]];
 if(!a.sitting)relaxed(P,a);else{rh(P,.17,-.235,-.27,.9,-.15,.3,.2);lh(P,-.17,-.235,-.27,-.9,-.15,.3,-.2);P[I.sx]=sx;P[I.hdx]=hx;P[I.hy]=y;P[I.hz]=z;P[I.hrx]=r;[P[I.fr],P[I.fl],P[I.frx],P[I.fry],P[I.frz],P[I.frp],P[I.flx],P[I.fly],P[I.flz],P[I.flp]]=f}
 sling(P,a)};
// moving: hips and spine stay what the walk makes of them
const walking=(P,a)=>{sling(P,a);if(a.gait<.5&&!a.sitting){P[I.rx]=.246;P[I.ry]=-.31;P[I.rz]=-.065;P[I.lx]=-.246;P[I.ly]=-.31;P[I.lz]=-.05}};
const clip=(fn,o={})=>({dur:8,loop:1,mask:ALL,in:.45,out:.35,fnFree:true,fn,...o});
const folded=P=>{rh(P,-.045,-.10,-.215,1.35,-.1,.5,.5);lh(P,.075,-.145,-.20,-1.35,-.1,.5,-.5)};
const lean=P=>{P[I.hrx]=.10;P[I.hz]=.10;P[I.sx]=.02;P[I.hdx]-=.07;P[I.hy]-=.012};
const mouth=(P,k,el=-.15)=>{const m=(i,v)=>{P[i]+=(v-P[i])*k};m(I.rx,.075);m(I.ry,.235);m(I.rz,-.245);m(I.rroll,1.9);m(I.rflex,-.25);m(I.rcurl,.35);m(I.rel,el)};
Object.assign(CLIPS,{
 rtStand:clip((P,t,a)=>calm(P,a)),
 rtTalk:clip((P,t,a)=>{calm(P,a);chat(P,t,a);const g=.5+.5*sin(t*1.1+a.seed*9);P[I.rx]+=(.20-P[I.rx])*g;P[I.ry]+=(-.12+.05*sin(t*2.7)-P[I.ry])*g;P[I.rz]+=(-.30-P[I.rz])*g;P[I.rroll]+=(1.3-P[I.rroll])*g}),
 rtSmoke:clip((P,t,a)=>{calm(P,a);const u=(t+a.seed*7)%7,k=bump(u,1,1.7,2.9,3.7);rh(P,.20,-.17,-.24,1.2,-.1,.35,0);mouth(P,k);lh(P,-.20,-.25,.015,-.9,.3,.5,.5);P[I.hdx]+=.10*bump(u,3.3,3.9,4.8,5.6)}),
 rtSmokeLean:clip((P,t,a)=>{calm(P,a);lean(P);const u=(t+a.seed*7)%8,k=bump(u,1,1.7,2.9,3.7);rh(P,.20,-.17,-.24,1.2,-.1,.35,0);mouth(P,k);lh(P,.02,-.17,-.20,-1.35,-.1,.5,-.4);P[I.hdx]+=.10*bump(u,3.3,3.9,4.8,5.6)}),
 rtLean:clip((P,t,a)=>{calm(P,a);lean(P);folded(P);P[I.hdy]=.35*sin(t*.4+a.seed*6)}),
 rtFold:clip((P,t,a)=>{calm(P,a);folded(P);P[I.hdy]+=.25*sin(t*.33+a.seed*6)}),
 rtPhone:clip((P,t,a)=>{calm(P,a);chat(P,t*.8,a,sin(t*.5)>-.2?1:0);rh(P,.115,.20,-.115,2.1,-.3,.5,-.45);lh(P,-.19,-.2,-.18+.03*sin(t),-1.2,0,.35,0);P[I.hdz]=-.12;P[I.hdx]-=.08}),
 rtRead:clip((P,t,a)=>{calm(P,a);const up=bump(t%6,3.6,4.1,5.1,5.6);rh(P,.095,-.045,-.285,1.15,-.35,.55,.15);lh(P,-.095,-.045,-.285,-1.15,-.35,.55,-.15);P[I.hdx]=-.42+.44*up;P[I.sx]=-.05}),
 rtTake:clip((P,t,a)=>{calm(P,a);rh(P,.10,-.05,-.43,1.5,-.1,.25,0);P[I.sx]=-.10;chat(P,t,a,.5)}),
 rtGive:clip((P,t,a)=>{calm(P,a);rh(P,.09,-.06,-.42,1.5,-.1,.5,0);P[I.sx]=-.07;P[I.hdx]=-.03}),
 // the bag held open in front of him; without one, the coat
 rtOpen:clip((P,t,a)=>{calm(P,a);rh(P,.14,-.16,-.27,1.1,-.1,.5,.2);lh(P,-.14,-.16,-.27,-1.1,-.1,.5,-.2);P[I.hdx]=-.16;P[I.hdy]=0}),
 rtSearch:clip((P,t,a)=>{calm(P,a);rh(P,.10+.03*sin(t*2.6),-.24+.03*sin(t*3.7),-.45,.9,-.3,.4,0);lh(P,-.15,-.12,-.30,-1.2,-.1,.4,0);P[I.sx]=-.24;P[I.hdx]=-.24}),
 rtPocket:clip((P,t,a)=>{calm(P,a);rh(P,.035,-.05,-.185,.5,.2,.45,.35);P[I.hdx]=-.22}),
 rtRadio:clip((P,t,a)=>{calm(P,a);chat(P,t,a);lh(P,-.115,.12,-.175,-1.9,-.2,.6,.35);P[I.hdz]=.10;P[I.hdy]=.12}),
 rtCarry:clip((P,t,a)=>{walking(P,a);rh(P,.215,-.215,-.30,.25,.25,.35,.3);lh(P,-.215,-.215,-.30,-.25,.25,.35,-.3);P[I.sx]=max(P[I.sx],-.02)+.06}),
 rtSling:clip((P,t,a)=>walking(P,a)),
 rtHug:clip((P,t,a)=>{walking(P,a);lh(P,-.09,-.10,-.245,-1.2,-.1,.55,-.35);}),
 rtBite:clip((P,t,a)=>{walking(P,a);rh(P,.17,-.12,-.28,1.3,-.1,.6,0);mouth(P,bump(t%6,1,1.6,2.1,2.7));lh(P,-.09,-.10,-.245,-1.2,-.1,.55,-.35)}),
 rtEat:clip((P,t,a)=>{calm(P,a);const u=(t+a.seed*4)%4,k=bump(u,1.1,1.9,2.4,3.1);lh(P,-.075,-.115,-.275,-1.3,-.1,.62,-.1);rh(P,.05,-.03,-.29,1.2,-.5,.6,-.15);mouth(P,k);P[I.sx]-=.10;P[I.hdx]=-.22+.16*k;P[I.jaw]=.05*max(0,sin(t*7))*(u<1||u>3?1:0)}),
 rtPlay:clip((P,t,a)=>{calm(P,a);const u=(t+a.seed*9)%9,k=bump(u,2,2.6,3.6,4.3);P[I.sx]=-.36-.10*k;P[I.hdx]=-.12;rh(P,.16-.10*k,-.25+.05*k,-.27-.24*k,1.1,-.3,.45,.1);lh(P,-.17,-.24,-.26,-1,-.15,.3,-.2);if(u>5)chat(P,t,a,.8)}),
 rtSleep:clip((P,t,a)=>{calm(P,a);const b=.02*sin(t*.9);P[I.hrx]=.20;P[I.hz]+=.02;P[I.sx]=.02+b;P[I.hdx]=-.44+b;P[I.hdz]=.16;P[I.hdy]=0;P[I.lid]=1;P[I.shrug]=.02+b*.6;folded(P);P[I.frz]=-.62;P[I.flz]=-.56}),
 rtFlowers:clip((P,t,a)=>{walking(P,a);rh(P,.09,-.10,-.265,1.3,-.1,.6,.1)})
});

// ---- things
const paint=(geo,color)=>{const g=geo.index?geo.toNonIndexed():geo,c=new T.Color(color),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g};
const box=(x,y,z,w,h,d,c,rx=0,ry=0,rz=0)=>paint(new T.BoxGeometry(w,h,d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z),c);
const can=(x,y,z,r,h,c,r1=r,n=12)=>paint(new T.CylinderGeometry(r1,r,h,n).translate(x,y,z),c);
const plain=g=>{const q=g.index?g.toNonIndexed():g;q.deleteAttribute('uv');return q};
const join=l=>mergeGeometries(l.map(plain));
const loaf=(n,x,y,z,ry,rx=0)=>plain(shoti(n,false).rotateX(rx).rotateY(ry).translate(x,y,z));
function crate(w,h,d,c,slats=4){
 const l=[box(0,h/2,0,w-.03,h-.02,d-.03,0x4a3a26)];
 for(let i=0;i<slats;i++){const y=(i+.5)*h/slats,t=h/slats-.018,k=new T.Color(c).multiplyScalar(.88+.2*((i*7)%3)/2).getHex();for(const e of [-1,1])l.push(box(0,y,e*d/2,w,t,.016,k),box(e*w/2,y,0,.016,t,d,k))}
 for(let i=0;i<slats;i++)l.push(box(0,h,(i+.5-slats/2)*d/slats,w,.016,d/slats-.014,c));
 for(const x of [-1,1])for(const z of [-1,1])l.push(box(x*(w/2-.03),h/2,z*(d/2+.012),.05,h,.014,0x7d5c36));
 return join(l)
}
function boardGeo(){
 const l=[box(0,.012,0,.56,.024,.42,0x7b4526),box(0,.034,0,.012,.02,.42,0x4d2a17)];
 for(const e of [-1,1])l.push(box(e*.274,.034,0,.012,.022,.42,0x5a311b),box(0,.034,e*.204,.56,.022,.012,0x5a311b));
 for(let i=0;i<12;i++)for(const e of [-1,1]){const x=(i-5.5)*.044+(i<6?-.006:.006),g=new T.BufferGeometry();const a=[x-.018,.0255,e*.196,x+.018,.0255,e*.196,x,.0255,e*.05];g.setAttribute('position',new T.Float32BufferAttribute(e>0?a:[a[3],a[4],a[5],a[0],a[1],a[2],a[6],a[7],a[8]],3));g.computeVertexNormals();l.push(paint(g,i%2?0xe8d3a4:0x2d3634))}
 for(const [i,e,n] of [[0,1,3],[2,-1,2],[4,1,2],[7,-1,4],[9,1,3],[11,-1,2],[5,-1,1]])for(let k=0;k<n;k++)l.push(can((i-5.5)*.044+(i<6?-.006:.006),.031,e*(.178-k*.034),.0155,.011,(i+(e>0?1:0))%2?0xf0e6cf:0x1f1b1a));
 l.push(box(.12,.031,.01,.013,.013,.013,0xfff6e4,0,.4),box(.09,.031,-.02,.013,.013,.013,0xfff6e4,0,1.1));
 return join(l)
}
function bouquet(){
 const l=[paint(new T.ConeGeometry(.075,.26,10,1,true).rotateX(PI).translate(0,.02,0),0xe6dcc6)];
 for(let i=0;i<11;i++){const a=i*2.4,r=.018*Math.sqrt(i)*1.25;l.push(paint(new T.IcosahedronGeometry(.027,0).translate(cos(a)*r,.175+.02*cos(i*1.7)-r*.3,sin(a)*r),[0xb8322c,0xd4574b,0xf0e7da,0xd9a23b][i%4]));if(i%2)l.push(paint(new T.ConeGeometry(.012,.09,4).rotateZ(cos(a)*.6).rotateX(sin(a)*.6).translate(cos(a)*(r+.03),.15,sin(a)*(r+.03)),0x4b6b2f))}
 return join(l)
}
const KINDS={
 // at: hand = turns with the hand, hang = hangs from it, mid = between both hands. off and rot are metres and radians there
 papers:{at:'mid',off:[0,.03,-.055],rot:[.62,0,0],far:45,make:()=>join([box(0,0,.0,.15,.105,.006,0x5b1f22),box(0,0,-.005,.142,.098,.006,0xf0e9d8),box(-.036,.004,-.009,.045,.055,.002,0xa98f78),...[0,1,2,3].map(i=>box(.035,.03-i*.017,-.009,.055,.003,.002,0x57534c))].map(g=>g.rotateY(PI)))},
 slip:{at:'hand',off:[-.02,-.125,-.02],rot:[0,0,0],far:40,make:()=>join([box(0,0,0,.012,.12,.085,0x5b1f22)])},
 smoke:{at:'hand',off:[-.012,-.155,-.018],rot:[1.35,0,0],far:26,make:()=>join([can(0,.01,0,.0045,.055,0xf4f0e6,undefined,6),can(0,-.028,0,.0047,.022,0xc98b46,undefined,6),can(0,.04,0,.0048,.007,0xff5a22,undefined,6)])},
 phone:{at:'hand',off:[-.03,-.085,-.004],rot:[.1,0,0],far:40,make:()=>join([box(0,0,0,.011,.145,.07,0x17181b),box(-.006,0,0,.002,.13,.062,0x31424d)])},
 tin:{at:'hang',off:[.035,.01,-.075],rot:[-.2,0,0],far:45,make:()=>join([can(0,0,0,.046,.075,0xa9a79c),can(0,-.002,0,.0466,.045,0x5f6b45),can(0,.036,0,.041,.004,0x7a4a2b)])},
 spoon:{at:'hand',off:[-.012,-.13,-.03],rot:[1.2,0,0],far:24,make:()=>join([box(0,.02,0,.008,.13,.006,0xb9bcbe),box(0,.095,0,.03,.038,.009,0xb9bcbe)])},
 bread:{at:'hang',off:[.10,.045,-.03],rot:[0,.35,.12],far:70,make:()=>join([loaf(2,0,0,0,PI/2,.2),loaf(5,.03,.05,.02,PI/2+.1,.2),box(.01,.03,.02,.13,.12,.22,0xd9c9a6)])},
 piece:{at:'hand',off:[-.015,-.12,-.02],rot:[0,0,0],far:40,make:()=>join([can(0,0,0,.032,.11,0xc98a45,.02,7)])},
 bag:{at:'hang',off:[.004,-.071,-.006],rot:[0,0,0],far:80,make:()=>plain(marketBag(0x6b6f58))},
 bottle:{at:'hang',off:[.03,-.02,-.05],rot:[0,0,0],far:60,make:()=>join([can(0,0,0,.039,.2,0x23301f),can(0,.125,0,.036,.05,0x23301f,.014),can(0,.185,0,.0135,.08,0x23301f),can(0,.215,0,.016,.035,0x7b2430),can(0,-.01,0,.0396,.09,0xeadfc4)])},
 pack:{at:'hand',off:[-.02,-.105,-.02],rot:[0,0,0],far:26,make:()=>join([box(0,0,0,.024,.086,.056,0xf1ece0),box(0,.022,0,.0245,.04,.0565,0xa8282a)])},
 box:{at:'mid',off:[0,.055,-.045],rot:[0,0,0],far:130,make:()=>join([box(0,0,0,.40,.27,.30,0xa98256),box(0,.136,0,.401,.002,.05,0xcfb27f),box(0,.02,.151,.13,.09,.002,0xe5ddcb),box(0,.02,-.151,.13,.09,.002,0xe5ddcb),box(0,-.02,0,.402,.006,.302,0x8b6a44)])},
 flowers:{at:'hang',off:[.05,.05,-.075],rot:[-.3,0,.12],far:70,make:bouquet},
 // standing things
 crate:{far:140,make:()=>crate(.56,.43,.42,0xa17b48)},
 table:{far:140,make:()=>crate(.62,.52,.48,0x8f6d42,5)},
 board:{far:70,make:boardGeo}
};

export function routineKit(g){
 const pool={},geo={},mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide}),t=new Float32Array(4),all=new Set(),eye=new T.Vector3();
 mat.name='routine props';
 function mesh(kind){
  const m=(pool[kind]??=[]).pop()??new T.Mesh(geo[kind]??=KINDS[kind].make(),mat);
  m.name='routine '+kind;m.kind=kind;m.visible=true;m.castShadow=kind.length>2&&KINDS[kind].far>60;m.receiveShadow=true;m.rotation.set(0,0,0);m.scale.setScalar(1);all.add(m);return m
 }
 function back(m){if(!all.delete(m))return;m.removeFromParent();pool[m.kind].push(m)}
 function follow(a,d){
  const {X,Q}=a.rig,s=a.scale;
  for(const slot in a.kitProps){
   const m=a.kitProps[slot],k=KINDS[m.kind];m.visible=d<k.far;if(!m.visible)continue;
   if(k.at==='mid'){
    const r=B.handR*3,l=B.handL*3;m.position.set((X[r]+X[l])/2+k.off[0],(X[r+1]+X[l+1])/2+k.off[1],(X[r+2]+X[l+2])/2+k.off[2]).multiplyScalar(s);m.rotation.set(...k.rot)
   }else{
    const h=slot==='L'?B.handL:B.handR,e=slot==='L'?-1:1,o=k.off;
    if(k.at==='hang'){m.position.set(X[h*3]+o[0]*-e,X[h*3+1]+o[1],X[h*3+2]+o[2]).multiplyScalar(s);m.rotation.set(k.rot[0],k.rot[1]*e,k.rot[2]*e)}
    else{rot(t,0,Q,h*4,o[0]*e,o[1],o[2]);m.position.set(X[h*3]+t[0],X[h*3+1]+t[1],X[h*3+2]+t[2]).multiplyScalar(s);m.quaternion.set(Q[h*4],Q[h*4+1],Q[h*4+2],Q[h*4+3]);m.rotateX(k.rot[0]);m.rotateZ(k.rot[2]*e)}
   }
  }
 }
 // want: {R:'smoke',L:'tin',M:'box'}; what he already holds stays
 function hold(a,want){
  if(!a?.root)return;const have=a.kitProps??={};
  for(const s in have)if(have[s].kind!==want?.[s]){back(have[s]);delete have[s]}
  for(const s in want||{})if(want[s]&&!have[s]){const m=mesh(want[s]);m.visible=false;a.root.add(m);have[s]=m}
  a.afterPose=a.rig&&Object.keys(have).length?follow:null
 }
 // a thing that stands in the street until its scene is cleared away
 function put(kind,x,y,z,yaw=0){const m=mesh(kind);m.position.set(x,y,z);m.rotation.set(0,yaw,0);g.scene.add(m);m.updateMatrixWorld();return m}
 // what he was carrying falls at his feet
 function drop(a,slot){
  const m=a?.kitProps?.[slot];if(!m||m.kind!=='box'&&m.kind!=='bag'&&m.kind!=='bread')return null;
  const p=a.root.position,y=a.root.rotation.y;return put(m.kind,p.x-Math.sin(y)*.45,p.y+(m.kind==='box'?.136:m.kind==='bag'?.42:.03),p.z-Math.cos(y)*.45,y)
 }
 g.bus.on('reset',()=>{for(const m of [...all])back(m)});
 return {hold,put,back,drop,get out(){return all.size},
  update(){g.camera?.getWorldPosition?.(eye);for(const m of all)if(m.parent===g.scene)m.visible=m.position.distanceToSquared(eye)<KINDS[m.kind].far**2}}
}
