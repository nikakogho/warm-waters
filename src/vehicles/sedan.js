import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function sedan(color){
 const parts=[];
 function add(geo,x,y,z,c,roll=0){
  geo.rotateZ(roll).translate(x,y,z);
  const a=new Float32Array(geo.attributes.position.count*3),rgb=new T.Color(c);
  for(let i=0;i<a.length;i+=3)rgb.toArray(a,i);
  geo.setAttribute('color',new T.BufferAttribute(a,3));parts.push(geo)
 }
 const box=(x,y,z,w,h,d,c)=>add(new T.BoxGeometry(w,h,d),x,y,z,c);
 const dark=0x242426,trim=0x909796;
 box(0,.49,0,1.71,.26,4.36,dark);
 box(0,.73,0,1.77,.44,4.28,color);
 const cab=new T.BoxGeometry(1.67,.56,2.56),p=cab.attributes.position;
 for(let i=0;i<p.count;i++)if(p.getY(i)>0){p.setX(i,p.getX(i)*.89);p.setZ(i,p.getZ(i)*.68)}
 cab.computeVertexNormals();add(cab,0,1.19,-.14,0x35434a);
 box(0,1.484,-.14,1.54,.08,1.82,color);
 for(const s of [-1,1]){
  box(0,.46,2.18*s,1.8,.14,.1,trim);
  box(0,.58,2.16*s,.51,.13,.036,0xe4ddc9);
  box(s*.81,1.19,-.15,.084,.58,.088,dark);
  box(s*.92,1.05,.83,.18,.09,.1,color);
  box(s*.89,.66,0,.018,.05,4,trim);
  box(s*.62,.795,2.146,.45,.18,.04,0xfbecbb);
  box(s*.62,.798,-2.146,.47,.166,.04,0x9f251d);
  for(const z of [-1.37,1.37]){
   add(new T.CylinderGeometry(.326,.326,.186,18),s*.827,.326,z,dark,Math.PI/2);
   add(new T.CylinderGeometry(.182,.182,.198,16),s*.83,.326,z,trim,Math.PI/2)
  }
 }
 for(let i=0;i<4;i++)box(0,.701+i*.051,2.154,.714,.024,.028,dark);
 const merged=mergeGeometries(parts);parts.forEach(p=>p.dispose());return merged
}
