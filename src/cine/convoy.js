import * as THREE from 'three';
import {fleetGeometry} from '../vehicles/fleet.js';
import {armyMaterial,lamps,truck as armyTruck,parkedScan} from '../vehicles/army.js';
const mat=()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.75,metalness:.05});
export function headlights(){const o=new THREE.Group(),m=mat(),truck=armyTruck()?.far??fleetGeometry('truck'),escort=parkedScan('army_btr')?.parts[0].lods[2]??fleetGeometry('apc'),paint=[armyMaterial('truck')??m,armyMaterial('apc')??m];
 for(let i=0;i<3;i++){
  const mesh=new THREE.Mesh(i===1?escort:truck,paint[i===1?1:0]);
  mesh.position.set(0,0,2+i*11);mesh.rotation.y=Math.PI;
  mesh.castShadow=mesh.receiveShadow=true;o.add(mesh);
 }
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.12,'#fff');r.addColorStop(.3,'rgba(255,236,190,.35)');r.addColorStop(1,'rgba(255,220,160,0)');g.fillStyle=r;g.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);
 for(let i=0;i<3;i++)for(const s of[-1,1]){const l=lamps(i===1?'apc':'shuttle')?.find(q=>q.role==='head'&&q.x*s>0);const p=new THREE.Sprite(new THREE.SpriteMaterial({map:t,color:new THREE.Color(2.4,2.1,1.65),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));p.scale.setScalar(1.18);p.position.set(l?l.x:s*.8,l?l.y:i===1?1.37:1.45,(l?2-l.z-.06:i===1?-1.12:-1.37)+i*11);o.add(p)}return o}
