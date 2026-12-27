// Small props that exist only during cutscenes. Each returns an Object3D with its origin on the ground, front toward -z.
import * as THREE from 'three';
import {builder} from './landmarks.js';
const mat=()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.75,metalness:.05}),WOOD=[.30,.17,.09],WOOD2=[.40,.25,.13],IRON=[.10,.11,.12],TIN=[.42,.45,.47],BREAD=[.62,.36,.13],GREEN=[.13,.22,.17];
const fin=(B,m=mat())=>{const o=B.build(m);o.castShadow=o.receiveShadow=true;return o};
export function loudspeaker(){const B=builder();B.cyl(WOOD,0,0,0,.075,.06,4.3,8);B.box(IRON,0,3.5,0,.5,.05,.05);
 for(const s of[-1,1])B.add(new THREE.CylinderGeometry(.30,.045,.46,18,1,true),GREEN,s*.27,3.92,-.18,-Math.PI/2-.12,-s*.45,0).add(new THREE.CylinderGeometry(.06,.06,.2,10),IRON,s*.2,3.96,.10,-Math.PI/2,0,0);
 B.box(IRON,0,1.45,-.09,.2,.28,.1);B.bar(IRON,[.05,1.7,-.06],[.05,3.8,-.05],.012,.012,4);const m=mat();m.side=THREE.DoubleSide;return fin(B,m)}
export function bucket(){const B=builder();B.cyl(TIN,0,0,0,.17,.135,.40,16);B.cyl(TIN,0,.40,0,.14,.14,.012,16);return fin(B)}
export function crate(){const B=builder();B.box(WOOD2,0,0,0,.56,.40,.42);for(const y of[.03,.19,.34])for(const z of[-.215,.215])B.box(WOOD,0,y,z,.58,.05,.012);return fin(B)}
export function valve(){const B=builder();B.cyl([.28,.14,.08],0,0,0,.09,.09,1.05,12).add(new THREE.SphereGeometry(.13,12,8),[.28,.14,.08],0,1.05,0);B.bar([.28,.14,.08],[0,.32,.0],[0,.32,1.6],.07,.07,10);B.bar(IRON,[0,1.05,0],[0,1.05,-.24],.022);const o=new THREE.Group();o.add(fin(B));
 const W=builder(),R=[.55,.09,.05];W.add(new THREE.TorusGeometry(.21,.022,8,24),R);for(let i=0;i<5;i++){const a=i*Math.PI*.4;W.bar(R,[0,0,0],[Math.cos(a)*.2,Math.sin(a)*.2,0],.014,.014,5)}W.add(new THREE.CylinderGeometry(.04,.04,.05,10),R,0,0,0,Math.PI/2);
 const w=fin(W);w.position.set(0,1.05,-.25);o.add(w);o.userData.wheel=w;return o}
export function supra(){const B=builder(),y=.78;for(const s of[-.68,.68])B.box(WOOD2,s,0,0,.5,.72,.52);B.box([.16,.30,.33],0,.72,0,2.05,.055,.82);for(const s of[-.5,.5])for(const z of[-.2,.2])B.box([.12,.24,.27],s,.776,z,.72,.008,.3); // a painted door
 for(const[x,z,r]of[[-.55,.02,.3],[-.35,.12,.9],[.62,-.1,1.4]])B.add(new THREE.SphereGeometry(.17,14,8),BREAD,x,y+.03,z,0,r,0,1.5,.3,.62); // shoti
 B.add(new THREE.LatheGeometry([[0,0],[.075,0],[.115,.09],[.105,.18],[.045,.25],[.04,.31],[.062,.34]].map(a=>new THREE.Vector2(...a)),18),[.42,.17,.08],.18,y,.05);B.add(new THREE.TorusGeometry(.055,.011,6,12,3.4),[.42,.17,.08],.27,y+.2,.05,0,0,-1.6);
 const C=[[.75,.72,.66],[.12,.30,.46],[.55,.12,.08],[.72,.56,.2],[.3,.42,.25]];[[-.85,-.22],[-.1,-.25],[.36,-.27],[.85,.2],[-.05,.27]].forEach(([x,z],i)=>B.cyl(C[i],x,y,z,.032,.04,.085-.02*(i%2),12));
 B.add(new THREE.CylinderGeometry(.16,.11,.045,18),[.70,.66,.58],-.12,y+.02,.0);for(let i=0;i<7;i++)B.add(new THREE.SphereGeometry(.036,8,6),i%3?[.62,.08,.05]:[.25,.42,.12],-.12+Math.cos(i*2.4)*.07,y+.06,Math.sin(i*2.4)*.07);return fin(B)}
export function cup(){const B=builder();B.cyl([.55,.12,.08],0,-.04,0,.032,.04,.08,14);B.cyl([.10,.01,.01],0,.036,0,.034,.034,.006,14);return fin(B)} // red clay, held; origin in the middle
export function headlights(){const o=new THREE.Group(),B=builder();for(let i=0;i<3;i++){B.box([.10,.12,.10],0,.6,i*11,2.3,1.9,2);B.box([.13,.15,.12],0,.9,3.6+i*11,2.4,1.9,5);B.box(IRON,0,.3,2+i*11,2.1,.5,7)}o.add(fin(B));
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.12,'#fff');r.addColorStop(.3,'rgba(255,236,190,.35)');r.addColorStop(1,'rgba(255,220,160,0)');g.fillStyle=r;g.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);
 for(let i=0;i<3;i++)for(const s of[-.8,.8]){const p=new THREE.Sprite(new THREE.SpriteMaterial({map:t,color:new THREE.Color(5,4.4,3.2),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));p.scale.setScalar(3.4);p.position.set(s,1.1,-1.15+i*11);o.add(p)}return o}
