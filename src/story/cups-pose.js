import * as THREE from 'three';
import {B} from '../actors/bones.js';
import {CLIPS,BODY,I,rh,lh} from '../actors/poses.js';
// Each chapter has its own runtime. Both versions use the original reach, grip and stance.
const sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
export const KNIFE={wind:.85,lunge:.34,open:1.35,cuts:5,limit:80,dmg:12},ORDER=4,ALIVE_FLOOR=14;
// how she stands with the knife: 0..1 each, set by the fight below
export const K={reach:0,close:0,back:0,thrust:0,held:0,shake:0,push:0};
CLIPS.cupsKnife={dur:4,loop:1,mask:BODY,in:.25,out:.35,fn(P,t){const j=Math.sin(t*23)*.008+Math.sin(t*31)*.006,b=K.back,u=K.thrust,h=K.held,m=(a,b,k)=>a+(b-a)*k;let x=m(.21,.32,b),y=m(-.04,.11,b),z=m(-.32,-.21,b);x=m(x,.10,u);y=m(y,.055,u);z=m(z,-.52,u);x=m(x,.04+.10*K.push,h);y=m(y,.17,h);z=m(z,-.42,h);const r=K.reach;
 rh(P,m(x+j,.24,r),m(y+j,-.015,r),m(z,-.52,r),m(.05+.36*b+.72*u-.16*h,.16,r),-.16,m(.85,.14+.71*K.close,r),-.2);lh(P,m(-.25,-.11,h),m(-.21,.02,h)-j,m(-.19,-.34,h),m(.5,-.6,h),.08,.14+.31*h,.16);
 P[I.sx]=-.10-.26*u+.10*b-.12*h;P[I.sy]=-.18*b+.30*u;P[I.hy]=-.05-.04*u;P[I.hz]=-.10*u;P[I.shrug]=.05;P[I.jaw]=.06+.05*Math.sin(t*5);P[I.hdx]=.02;
 if(r){P[I.sx]=m(P[I.sx],-.53,r);P[I.hz]=-.16*r;P[I.hy]=m(P[I.hy],-.01,r);P[I.hdx]=-.20*r}
}};
CLIPS.cupsSpent={dur:5,loop:1,mask:BODY,in:.5,out:.5,fn(P,t){const b=Math.sin(t*3.1);rh(P,.07,-.05+.006*b,-.21,.9,-.2,.55,.1);lh(P,-.05,-.08+.006*b,-.22,-.9,-.2,.55,-.1);P[I.sx]=-.10+.035*b;P[I.hdx]=-.10;P[I.shrug]=.04+.02*b;P[I.hy]=-.03;P[I.jaw]=.05}};
CLIPS.cupsStrike={dur:.95,mask:BODY,in:.1,out:.25,fn(P,t){const u=sm(t/.38),v=sm((t-.42)/.14);P[I.wr]=0;rh(P,.24-.16*v,-.05+.50*u-.52*v,-.12-.32*v+.08*u*(1-v),1.6,-.2,.95,-.4);P[I.sx]=.10*u-.34*v;P[I.sy]=-.35*u+.60*v}};
 // A right fist curls toward -X around a line from little finger to thumb.
 // The knife model's origin is the blade heel, 75 mm ahead of the handle centre.
 // Orient the blade in the moving hand frame, then align the handle to the palm.
 const gripQ=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.38,0,.12)),
  handMatrix=new THREE.Matrix4(),handle=new THREE.Vector3(),scale=new THREE.Vector3();
export function gripKnife(nan,k,pickup,progress){
 nan.bone(B.handR,handMatrix).decompose(k.position,k.quaternion,scale);
   k.quaternion.multiply(gripQ);if(pickup)k.quaternion.slerp(pickup,1-progress);
   k.position.set(-.034,-.078,0).applyMatrix4(handMatrix).sub(handle.set(0,.001,.075).applyQuaternion(k.quaternion))
}
