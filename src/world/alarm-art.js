// The garrison's alarms: the post in the street, the cabinet of the district yards, the small unit on a bunker wall.
// alarmUnit(kind) {group, finish(mats), glow(k), smash(on)}: +z is the side people stand on, y 0 the ground.
//   glow(k)     strength of the red lamp; at 0 every light on it is out (wire cut)
//   smash(on)   the wreck in place of the whole one
// Shapes exist once per kind. Hit boxes elsewhere rely on: post .5 x .7 x .22 round 0, 1.35, -.42; wall .34 x .5 x .16 round 0, 1.35, 0; yard .72 x 1.55 x .46 round z 0.
import * as THREE from 'three';
import {L} from './textures.js';
import {Batch} from './batch.js';
const LENS=[0,4.5,-.55];
const RED=0xa8301f,DARK=0x2a2c28,STEEL=0x8c9084,POLE=0x65705c,HORN=0x9a9d8c,YELLOW=0xe2b02c;
const GLASS=[[.088,-.11],[.092,-.03],[.086,.045],[.062,.1],[.028,.126],[0,.131]];
// a lathe lying down: prof [[radius, distance along dir]], normals as in Batch.lathe
function turn(b,[x,y,z],dir,prof,n,layer,color,ao){
 const D=new THREE.Vector3(...dir).normalize(),U=new THREE.Vector3(0,1,0);if(Math.abs(D.y)>.9)U.set(1,0,0);U.cross(D).normalize();const V=new THREE.Vector3().crossVectors(U,D);
 const N=prof.map((p,i)=>{const a=prof[Math.max(0,i-1)],c=prof[Math.min(prof.length-1,i+1)],u=c[1]-a[1],v=a[0]-c[0],l=Math.hypot(u,v)||1;return [u/l,v/l]});
 const mix=(c,s,r,d)=>[(U.x*c+V.x*s)*r+D.x*d,(U.y*c+V.y*s)*r+D.y*d,(U.z*c+V.z*s)*r+D.z*d],at=q=>[x+q[0],y+q[1],z+q[2]];
 for(let k=0;k<n;k++){const t=k/n*Math.PI*2,w=(k+1)/n*Math.PI*2,c0=Math.cos(t),s0=Math.sin(t),c1=Math.cos(w),s1=Math.sin(w);
  for(let i=0;i<prof.length-1;i++){const [r0,d0]=prof[i],[r1,d1]=prof[i+1],m=N[i],o=N[i+1];
   b.quad(at(mix(c1,s1,r0,d0)),at(mix(c0,s0,r0,d0)),at(mix(c0,s0,r1,d1)),at(mix(c1,s1,r1,d1)),layer,color,{ln:true,nrm:[mix(c1,s1,...m),mix(c0,s0,...m),mix(c0,s0,...o),mix(c1,s1,...o)],ao:ao?[ao[i],ao[i],ao[i+1],ao[i+1]]:null,u0:0,v0:0})}}
}
const wire=(b,pts,r,color)=>{for(let i=1;i<pts.length;i++)b.beam(pts[i-1],pts[i],r,r,L.cloth,color)};
function horn(b,x,y,z,dir){
 turn(b,[x,y,z],dir,[[0,.07],[.07,.07],[.086,.088],[.086,.2],[.062,.216],[.05,.235]],14,L.metal,DARK);
 turn(b,[x,y,z],dir,[[.05,.235],[.056,.32],[.078,.4],[.118,.475],[.178,.545],[.246,.598],[.298,.624],[.313,.638],[.306,.652]],20,L.cloth,HORN);
 turn(b,[x,y,z],dir,[[.306,.652],[.288,.636],[.232,.598],[.166,.545],[.106,.475],[.066,.4],[.044,.32]],20,L.cloth,0x7d8072,[1,.95,.8,.58,.38,.22,.12]);
 turn(b,[x,y,z],dir,[[.03,.4],[.06,.47],[.076,.535],[.066,.578],[.036,.6],[0,.607]],12,L.metal,0x55584d,[.3,.45,.7,.9,1,1]);
}
function beacon(b,x,y,z){ // y: middle of the glass
 b.lathe(x,y-.2,z,[[.05,0],[.115,.02],[.12,.05],[.12,.075],[.1,.092],[.088,.092]],16,L.metal,DARK);
 const R=.118,rib=[[R,-.115],[R,.03],[.094,.105],[.05,.15],[0,.163]];
 for(let k=0;k<4;k++){const a=k*Math.PI/2+.4,c=Math.cos(a),s=Math.sin(a);for(let i=1;i<rib.length;i++)b.beam([x+c*rib[i-1][0],y+rib[i-1][1],z+s*rib[i-1][0]],[x+c*rib[i][0],y+rib[i][1],z+s*rib[i][0]],.009,.009,L.metal,STEEL)}
 for(let k=0;k<12;k++){const a=k/12*Math.PI*2,q=(k+1)/12*Math.PI*2;b.beam([x+Math.cos(a)*R,y+.01,z+Math.sin(a)*R],[x+Math.cos(q)*R,y+.01,z+Math.sin(q)*R],.008,.008,L.metal,STEEL)}
}
// red push button on a yellow plate
function button(b,x,y,z){
 b.box(x,y-.085,z+.004,.17,.17,.008,L.cloth,YELLOW,{skip:'k'});
 turn(b,[x,y,z+.008],[0,0,1],[[.062,0],[.062,.022],[.05,.028],[.036,.028]],16,L.metal,DARK);
 turn(b,[x,y,z+.03],[0,0,1],[[.024,0],[.03,.012],[.046,.016],[.049,.026],[.042,.037],[.022,.044],[0,.046]],16,L.cloth,0xd0200f);
}
// rain hood, falling forward; bent: one front corner is knocked up
function hood(b,x,y,zf,w,h,d,bent=0,k=0x86281b){
 const l=x-w/2,r=x+w/2,zb=zf-d,o=.025,A=[l-o,y+h+.012,zf+.06],B=[r+o,y+h+.012+bent,zf+.06-bent*.5],C=[r+o,y+h+.075,zb],D=[l-o,y+h+.075,zb],down=p=>[p[0],p[1]-.02,p[2]],[a,q,c,e]=[A,B,C,D].map(down);
 b.quad(A,B,C,D,L.metal,k);b.quad(a,q,B,A,L.metal,k);b.quad(e,c,q,a,L.metal,0x4a1812);b.quad(q,c,C,B,L.metal,k);b.quad(e,a,A,D,L.metal,k);b.quad(c,e,D,C,L.metal,k)
}
// a steel case with a rain hood and a hinged door; its front is at zf
function casing(b,x,y,zf,w,h,d){
 const l=x-w/2,r=x+w/2;
 b.box(x,y,zf-d/2,w,h,d,L.metal,RED,{skip:''});
 hood(b,x,y,zf,w,h,d);
 b.box(x,y+.022,zf+.002,w-.034,h-.044,.004,L.metal,0x3a120d,{skip:'k'});
 b.box(x,y+.03,zf+.011,w-.05,h-.06,.018,L.metal,0xb63a27,{skip:'k'});
 for(const v of [.16,.84])b.cyl(l+.018,y+h*v-.035,zf+.02,.011,.07,8,L.metal,STEEL);
 turn(b,[r-.06,y+h*.5,zf+.02],[0,0,1],[[.026,0],[.026,.008],[.013,.012],[.013,.03],[0,.03]],12,L.metal,STEEL);
 b.box(r-.06,y+h*.5-.075,zf+.052,.02,.09,.012,L.metal,STEEL,{skip:''});
}
function mast(b){
 const z=-.55;
 b.box(0,0,z,.32,.028,.32,L.metal,DARK);
 for(const u of [-.12,.12])for(const v of [-.12,.12])b.cyl(u,.028,z+v,.017,.022,6,L.metal,STEEL);
 b.lathe(0,0,z,[[.105,.028],[.082,.06],[.082,1.95],[.064,2.0],[.06,4.3]],14,L.metal,POLE,{ao:[.5,.75,1,1,1]});
 for(const [y,c] of [[2.46,0xd8d2c0],[2.6,RED],[2.74,0xd8d2c0]])b.lathe(0,y,z,[[.0635,0],[.0632,.14]],14,L.cloth,c);
 // two straps hold the cabinet
 for(const y of [1.12,1.55]){b.lathe(0,y,z,[[.087,0],[.09,.004],[.09,.036],[.087,.04]],14,L.metal,STEEL);b.box(0,y,-.515,.22,.04,.03,L.metal,STEEL)}
 // cables: out of the case, along the pole, up to the horns; the signal pair hangs in a loop on the left
 for(const x of [-.14,0,.14])b.cyl(x,.965,-.42,.018,.036,8,L.metal,DARK);
 b.cyl(.14,.03,-.42,.012,.94,8,L.metal,STEEL);b.cyl(.052,1.72,z+.075,.012,2.0,8,L.metal,STEEL);
 for(const y of [2.15,2.95,3.5])b.box(.045,y,z+.068,.06,.018,.04,L.metal,DARK,{skip:''});
 for(const [c,k] of [[0xc02010,0],[0x202020,.022]])wire(b,Array.from({length:9},(_,i)=>{const t=i/8;return [-.14-.03*Math.sin(t*Math.PI)-k*(1-t),.97-.34*Math.sin(t*Math.PI)+(t*.18),-.42-t*.075]}),.011,c);
 // horns, one each way, a little down
 b.lathe(0,3.8,z,[[.066,0],[.082,.005],[.082,.195],[.066,.2]],14,L.metal,DARK);
 for(const s of [-1,1]){horn(b,0,3.9,z,[s,-.1,0]);b.beam([s*.05,3.84,z-.095],[s*.2,3.84,z-.095],.022,.03,L.metal,STEEL);b.beam([s*.05,3.84,z+.095],[s*.2,3.84,z+.095],.022,.03,L.metal,STEEL);wire(b,[[.052*s,3.72,z+.06],[.1*s,3.68,z+.07],[.15*s,3.74,z+.05],[.15*s,3.81,z]],.011,DARK)}
 beacon(b,0,LENS[1],z);
}
const dots=(b,x,y,z)=>{for(const [u,c] of [[0,0x174a24],[.05,0xa07018]]){turn(b,[x+u,y,z],[0,0,1],[[.02,0],[.02,.01],[.014,.012]],10,L.metal,STEEL);turn(b,[x+u,y,z+.002],[0,0,1],[[.013,0],[.013,.012],[.007,.018],[0,.019]],10,L.cloth,c)}};
function vents(b,x,y,f){for(let i=0;i<6;i++)b.quad([x-.2,y+i*.055,f],[x+.2,y+i*.055,f],[x+.2,y+.035+i*.055,f-.015],[x-.2,y+.035+i*.055,f-.015],L.metal,0x7c2418,{ao:[1,1,.45,.45]})}
// ---- the wreck
// a flat box anywhere: corner p, unit directions u (width) and v (height), thickness along u x v
function slab(b,p,u,v,w,h,t,layer,color){
 const U=new THREE.Vector3(...u).normalize(),N=U.clone().cross(new THREE.Vector3(...v)).normalize(),Q=N.clone().cross(U),at=(i,j,k)=>[0,1,2].map(n=>p[n]+U.getComponent(n)*i*w+Q.getComponent(n)*j*h+N.getComponent(n)*k*t);
 const q=(...c)=>b.quad(...c.map(c=>at(...c)),layer,color);
 q([0,0,1],[1,0,1],[1,1,1],[0,1,1]);q([1,0,0],[0,0,0],[0,1,0],[1,1,0]);q([1,0,1],[1,0,0],[1,1,0],[1,1,1]);q([0,0,0],[0,0,1],[0,1,1],[0,1,0]);q([0,1,1],[1,1,1],[1,1,0],[0,1,0]);q([0,0,0],[1,0,0],[1,0,1],[0,0,1]);
 return {at:(i,j,k)=>at(i,j,k),n:N.toArray()}
}
// torn metal: a dark slit with bright lips, along u on a face with normal n
const gash=(b,p,n,u,len,r)=>{const N=new THREE.Vector3(...n).normalize(),U=new THREE.Vector3(...u),V=N.clone().cross(U).normalize();U.crossVectors(V,N);
 const at=(i,j,k)=>[0,1,2].map(q=>p[q]+U.getComponent(q)*i+V.getComponent(q)*j+N.getComponent(q)*k);
 for(const [w,k,l,c] of [[r*1.9,.002,L.metal,0xb9bab2],[r,.0032,L.cloth,0x060505]]){const m=w===r?len*.88:len;b.quad(at(-m,0,k),at(m*.1,-w,k),at(m,0,k),at(-m*.15,w,k),l,c)}};
const lead=(b,p,q,sag,color,out=0)=>wire(b,Array.from({length:8},(_,i)=>{const t=i/7,k=Math.sin(t*Math.PI);return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t-sag*k,p[2]+(q[2]-p[2])*t+out*k]}),.009,color);
// the case stands open and burnt out, its door hangs from the lower hinge, the button from its wires
function burst(b,x,y,zf,w,h,d){
 const l=x-w/2,r=x+w/2,t=.018,in_=.15,zi=zf-in_,s=Math.min(1,w/.5),SOOT=0x1a1512,CHAR=0x4c1c14;
 b.box(x,y,zi-(d-in_)/2,w,h,d-in_,L.metal,RED,{skip:''});b.box(x,y+t,zi+.002,w-2*t,h-2*t,.004,L.metal,SOOT,{skip:'k'});
 for(const X of [l+t/2,r-t/2]){b.box(X,y,zi+in_/2,t,h,in_,L.metal,X<x?RED:CHAR,{skip:''});b.box(X+(X<x?1:-1)*(t/2+.001),y+t,zi+in_/2,.002,h-2*t,in_-.004,L.metal,SOOT,{skip:''})}
 b.box(x,y,zi+in_/2,w-2*t,t,in_,L.metal,CHAR,{skip:''});b.box(x,y+h-t,zi+in_/2,w-2*t,t,in_,L.metal,SOOT,{skip:''});
 hood(b,x,y,zf,w,h,d,.05*s,0x54201a);
 // what is left inside: a split board, two relays, a row of terminals
 const m=y+h*.55;
 slab(b,[x-.15*s,m-.1*s,zi+.012],[1,.1,.05],[-.1,1,.1],.17*s,.24*s,.006,L.metal,0x2c5238);slab(b,[x+.05*s,m-.13*s,zi+.03],[1,-.38,.3],[.38,1,.15],.12*s,.17*s,.006,L.metal,0x264631);
 for(const [u,v,c] of [[-.09,.02,0x8d8f86],[-.03,.05,0x23241f]])b.box(x+u*s,m+v*s,zi+.035,.05*s,.06*s,.035,L.metal,c,{skip:''});
 for(let i=0;i<6;i++)b.box(x+(-.13+i*.045)*s,y+h*.2,zi+.018,.034*s,.035*s,.03,L.metal,i%3===1?0x8a6a2a:0xa3a498,{skip:''});
 // door
 const D=slab(b,[l+.005,y-.035,zf+.012],[-.42,-.13,.9],[-.06,1,.09],w-.05,h-.06,.014,L.metal,0xa63422),back=D.n.map(v=>-v);
 for(const [i,j,q,t] of [[.6,.6,.013,.4],[.46,.42,.010,-.7],[.72,.3,.008,1.1]]){const u=[-.42*Math.cos(t),Math.sin(t),.9*Math.cos(t)];gash(b,D.at(i,j,1),D.n,u,.085,q);gash(b,D.at(i,j,0),back,u,.085,q)}
 b.cyl(l+.012,y+h*.1,zf+.012,.011,.07,8,L.metal,STEEL);
 // loose wires, and the button on two of them
 const T=(i,z=.03)=>[x+(-.13+i*.045)*s,y+h*.2,zi+z],B=[x+.09*s,h>1?y+h*.2-.2:y-.12,zf+.045];
 lead(b,T(4),[B[0]-.02,B[1]+.05,B[2]],.05,0xb82015,.05);lead(b,T(5),[B[0]+.02,B[1]+.05,B[2]],.03,0x1c1c1c,.06);
 lead(b,T(0),[x-.14*s,y-.09,zf+.02],.0,0xc79a22,.07);lead(b,T(1),[x-.05*s,y+h*.12,zf+.07],.1,0x2a56a0,.03);lead(b,T(2),[x-.02*s,y-.05,zf+.05],.02,0xb82015,.05);
 lead(b,[x-.06*s,m+.1*s,zi+.04],[x+.12*s,m+.04*s,zf+.03],.09,0x1c1c1c);
 button(b,...B);
 gash(b,[r+.0005,y+h*.45,zi-(d-in_)*.4],[1,0,0],[0,1,.4],.07,.009)
}
// ---- the three kinds: what stands, whole front, wreck, where the lights and the sign are
const KIND={
 post:{lens:LENS,led:[-.155,1.2,-.284],plate:[0,1.42,-.288,.3],base:mast,
  whole:b=>{casing(b,0,1,-.31,.5,.7,.22);button(b,0,1.2,-.288);dots(b,-.155,1.2,-.288)},wreck:b=>burst(b,0,1,-.31,.5,.7,.22)},
 yard:{lens:[0,1.735,0],plate:[0,1.415,.254,.3],base:b=>{b.box(0,-.27,0,.66,.35,.4,L.concrete,0x9a968a);beacon(b,0,1.735,0)},
  whole:b=>{casing(b,0,.08,.23,.72,1.42,.46);turn(b,[0,1.26,.25],[0,0,1],[[.098,0],[.098,.02],[.086,.032],[.074,.032],[.074,.008]],18,L.metal,STEEL);button(b,0,.98,.25);vents(b,0,.3,.266)},
  wreck:b=>burst(b,0,.08,.23,.72,1.42,.46)},
 wall:{led:[-.12,1.24,.106],plate:[0,1.42,.102,.22],base:b=>{b.cyl(0,0,0,.026,1.1,10,L.metal,STEEL);b.box(0,0,0,.14,.015,.14,L.metal,DARK)},
  whole:b=>{casing(b,0,1.1,.08,.34,.5,.16);button(b,0,1.24,.102);dots(b,-.12,1.24,.102)},wreck:b=>burst(b,0,1.1,.08,.34,.5,.16)}};
const made=new WeakMap();
function shapes(kind,mats){
 let all=made.get(mats);if(!all)made.set(mats,all={});
 return all[kind]??=['whole','wreck'].map(k=>{const b=new Batch({chunk:0,name:'alarm-'+k}),K=KIND[kind];K.base(b);K[k](b);return b.build(null,mats)})
}
let glass=null,ledShape=null,ledPaint=null;
export function alarmUnit(kind){
 const K=KIND[kind],group=new THREE.Group(),near=new THREE.LOD(),small=new THREE.Group(),states=[new THREE.Group(),new THREE.Group()];
 group.name='alarm';group.add(...states,near);near.addLevel(small,0);near.addLevel(new THREE.Object3D(),45);states[1].visible=false;
 let lamp=null,led=null,plate=alarmPlate(K.plate[3],K.plate[3]*.375),broken=false,k0=.8;
 if(K.lens){glass??=new THREE.LatheGeometry(GLASS.map(p=>new THREE.Vector2(...p)),18);lamp=new THREE.Mesh(glass,new THREE.MeshStandardMaterial({color:0x661510,emissive:0xff2410,emissiveIntensity:k0,roughness:.4}));lamp.name='alarm-lamp';lamp.position.set(...K.lens);group.add(lamp)}
 if(K.led){ledShape??=new THREE.SphereGeometry(.0165,10,8);ledPaint??=new THREE.MeshBasicMaterial({color:0x48ff74});led=new THREE.Mesh(ledShape,ledPaint);led.name='alarm-led';led.position.set(...K.led);small.add(led)}
 if(plate){plate.position.set(...K.plate.slice(0,3));small.add(plate)}
 const sync=()=>{states[0].visible=!broken;states[1].visible=broken;if(plate)plate.visible=!broken;const k=broken?0:k0;if(lamp)lamp.material.emissiveIntensity=k;if(led)led.visible=k>0};
 return{group,get broken(){return broken},get lit(){return (lamp?.material.emissiveIntensity||0)+(led?.visible?1:0)},
  finish(mats){shapes(kind,mats).forEach((l,i)=>{for(const q of l){const m=q.clone();m.matrixAutoUpdate=true;states[i].add(m)}});return this},
  glow(k){if(k!==k0){k0=k;sync()}},smash(on=true){if(on!==broken){broken=on;sync()}}}
}
let paint=null;
function alarmPlate(w,h){
 if(typeof document==='undefined')return null;
 if(!paint){const c=document.createElement('canvas');c.width=512;c.height=192;const g=c.getContext('2d');
  g.fillStyle='#e9e3d0';g.fillRect(0,0,512,192);g.fillStyle='#a5231a';g.fillRect(10,10,492,172);g.fillStyle='#f0ead8';g.textAlign='center';g.textBaseline='middle';
  g.font='bold 82px Arial, sans-serif';g.fillText('ТРЕВОГА',256,76);g.font='bold 32px Arial, sans-serif';g.fillText('НАЖАТЬ КНОПКУ',256,146);
  // chips at the rim and screws, the same on every plate
  g.fillStyle='#5b3324';for(const [x,y,r] of [[14,30,9],[40,184,8],[330,188,7],[504,120,10],[470,8,6]]){g.beginPath();g.ellipse(x,y,r,r*.6,x,0,7);g.fill()}
  for(const [x,y] of [[26,26],[486,26],[26,166],[486,166]]){g.fillStyle='#8d8f88';g.beginPath();g.arc(x,y,8,0,7);g.fill();g.strokeStyle='#3c3d39';g.lineWidth=2;g.beginPath();g.moveTo(x-5,y-4);g.lineTo(x+5,y+4);g.stroke()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;paint=new THREE.MeshStandardMaterial({map:t,roughness:.42})}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),paint);m.name='alarm-plate';m.receiveShadow=true;return m
}
