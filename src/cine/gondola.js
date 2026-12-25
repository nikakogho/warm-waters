// The Rike-Narikala cable car, stopped since the occupation: cables, pylons and two parked cabins (real alignment).
import * as THREE from 'three';
import {builder} from './landmarks.js';
export function gondola(){const B=builder(),S=[.42,.44,.46],pts=[[-5.9,26,-426.4],[-18.8,34,-407.2],[-48.5,46,-362.5],[-289.9,86,-6.6],[-302.5,78,11.8]];
 const at=(i,t,sag,o)=>{const a=pts[i],b=pts[i+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]),nx=-(b[2]-a[2])/L,nz=(b[0]-a[0])/L;return[a[0]+(b[0]-a[0])*t+nx*o,a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),a[2]+(b[2]-a[2])*t+nz*o]};
 for(const o of[-2.6,2.6])for(let i=0;i<4;i++){const n=i===2?24:2,s=i===2?11:0;for(let k=0;k<n;k++)B.bar([.12,.12,.13],at(i,k/n,s,o),at(i,(k+1)/n,s,o),.05,.05,3)}
 for(const[t,o]of[[.36,2.6],[.62,-2.6],[.83,2.6]]){const p=at(2,t,11,o),r=Math.atan2(pts[3][0]-pts[2][0],pts[3][2]-pts[2][2]);B.push(p[0],p[1]-5,p[2],r);B.box([.12,.12,.13],0,2.7,0,.18,2.3,.18);B.box([.62,.16,.09],0,0,0,2,.75,2.4);B.box([.20,.26,.30],0,.75,0,1.9,1.3,2.3);B.box([.75,.73,.70],0,2.05,0,2.1,.5,2.5);B.pop()}
 for(const[x,y,z,b]of[[-48.5,46,-362.5,2],[-289.9,86,-6.6,66]]){B.bar(S,[x,b,z],[x,y,z],.9,.55,8);B.bar(S,[x-2.8,y,z-2],[x+2.8,y,z+2],.3)}
 const m=B.build(new THREE.MeshLambertMaterial({vertexColors:true}));m.name='gondola';m.castShadow=false;return m}
