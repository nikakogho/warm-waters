import * as THREE from 'three';
import {MeshBVH} from 'three-mesh-bvh';
// Static world collision. World passes collider meshes; userData.surface tags them (stone,brick,wood,metal,dirt,grass,water,glass,plaster).
const v1=new THREE.Vector3(),v2=new THREE.Vector3(),seg=new THREE.Line3(),box=new THREE.Box3(),ray=new THREE.Ray();
export class Physics{
 build(meshes){const pos=[],surf=[];this.surfaces=[];this.parts=new Map();this.partOf=new Map();
  for(const m of meshes){m.updateWorldMatrix(true,false);const g=m.geometry,p=g.attributes.position,ix=g.index,n=ix?ix.count:p.count;
   const mats=[];if(m.isInstancedMesh){const t=new THREE.Matrix4();for(let i=0;i<m.count;i++){m.getMatrixAt(i,t);mats.push(m.matrixWorld.clone().multiply(t))}}else mats.push(m.matrixWorld);
   let s=this.surfaces.indexOf(m.userData.surface||'stone');if(s<0)s=this.surfaces.push(m.userData.surface||'stone')-1;const part=m.userData.part,first=surf.length;
   for(const M of mats){for(let i=0;i<n;i++){v1.fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(M);pos.push(v1.x,v1.y,v1.z)}for(let i=0;i<n/3;i++)surf.push(s)}if(part){this.parts.set(part,{first,n:surf.length-first,keep:Float32Array.from(pos.slice(first*9)),on:true});for(let i=first;i<surf.length;i++)this.partOf.set(i,part)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pos),3));
  this.surf=surf;this.bvh=new MeshBVH(g,{indirect:true});this.geometry=g}
 raycast(o,d,max=500){ray.origin.copy(o);ray.direction.copy(d).normalize();const h=this.bvh.raycastFirst(ray,THREE.DoubleSide,0,max);
  const train=this.lineTrain?.raycast(o,ray.direction,h?.distance??max);if(train)return train;
  if(!h)return null;const n=h.face.normal.clone();if(n.dot(ray.direction)>0)n.negate();return{point:h.point.clone(),normal:n,distance:h.distance,surface:this.surfaces[this.surf[h.faceIndex]],part:this.partOf.get(h.faceIndex)}}
 // Named parts (window panes) can be switched off: their triangles move far away, the tree stays as it is.
 setPart(id,on){const p=this.parts.get(id);if(!p||p.on===on)return;p.on=on;const a=this.geometry.attributes.position.array;for(let i=0;i<p.keep.length;i++)a[p.first*9+i]=on?p.keep[i]:i%3===1?-9999:p.keep[i]*0}
 // like raycast, for things that fly through glass: breaks panes on the way (world sets onGlass) and reports what lies behind
 // power: damage it does (weapons/defs.js); onThrough: loose things without colliders on the way (world/breakables.js)
 shot(o,d,max=500,power=12){let h=null;for(let i=0;i<7;i++){h=this.raycast(o,d,max);if(!h?.part||i===6||!this.onGlass?.(h.part,h.point,power,d))break}this.onThrough?.(o,d,h?h.distance:max,power);return h}
 raycastAll(o,d,max=500){ray.origin.copy(o);ray.direction.copy(d).normalize();return this.bvh.raycast(ray,THREE.DoubleSide,0,max).sort((a,b)=>a.distance-b.distance)}
 lineOfSight(a,b){v2.subVectors(b,a);const l=v2.length();if(l<.01)return true;if(this.lineTrain?.occludes(a,b))return false;ray.origin.copy(a);ray.direction.copy(v2).divideScalar(l);const h=this.bvh.raycastFirst(ray,THREE.DoubleSide,0,l-.05);if(!h)return true;if(!this.clear(h.faceIndex))return false;return !this.bvh.raycast(ray,THREE.DoubleSide,0,l-.05).some(q=>!this.clear(q.faceIndex))} // sight passes window glass
 clear(i){const p=this.partOf.get(i);return p!==undefined&&!p.includes('#door')} // a part one can see through: panes, not door leaves
 groundAt(x,z,fromY=300){return this.raycast(new THREE.Vector3(x,fromY,z),new THREE.Vector3(0,-1,0),600)}
 // pos = feet. Mutates pos and vel. Caller applies gravity. Returns {grounded,normal,surface,hitWall}
 moveCapsule(pos,vel,r,h,dt,step=.45){const steps=Math.min(8,Math.max(1,Math.ceil(vel.length()*dt/(r*.5))));let res={grounded:false,normal:null,hitWall:false};
  for(let s=0;s<steps;s++){const bx=pos.x,by=pos.y,bz=pos.z;pos.addScaledVector(vel,dt/steps);const q=this.depenetrate(pos,r,h);
   if(q.wall&&step&&vel.y<=.1){ // try step up
    const sp=v1.set(bx+vel.x*dt/steps,by+step,bz+vel.z*dt/steps).clone(),u=this.depenetrate(sp,r,h);
    if(!u.wall&&!u.ceil){const g=this.raycast(sp.clone().setY(sp.y+r),new THREE.Vector3(0,-1,0),step+r+.1);if(g&&g.normal.y>.6&&g.point.y>by+.02&&g.point.y<=by+step+.02){pos.set(sp.x,g.point.y,sp.z);q.wall=null;q.ground=g.normal}}}
   if(q.ground){res.grounded=true;res.normal=q.ground;if(vel.y<0)vel.y=0}if(q.ceil&&vel.y>0)vel.y=0;
   if(q.wall){res.hitWall=true;const d=vel.dot(q.wall);if(d<0)vel.addScaledVector(q.wall,-d)}}
  return res}
 depenetrate(pos,r,h){const out={ground:null,wall:null,ceil:null};
  for(let it=0;it<4;it++){let hit=false;seg.start.set(pos.x,pos.y+r,pos.z);seg.end.set(pos.x,pos.y+Math.max(h-r,r+.01),pos.z);const sx=seg.start.x,sy=seg.start.y,sz=seg.start.z;
   box.makeEmpty().expandByPoint(seg.start).expandByPoint(seg.end);box.min.addScalar(-r);box.max.addScalar(r);
   this.bvh.shapecast({intersectsBounds:b=>b.intersectsBox(box),intersectsTriangle:t=>{const d=t.closestPointToSegment(seg,v1,v2);if(d<r-1e-4){const n=v2.clone().sub(v1);if(n.lengthSq()<1e-10)t.getNormal(n);n.normalize();const k=r-d;hit=true;seg.start.addScaledVector(n,k);seg.end.addScaledVector(n,k);
     if(n.y>.64)out.ground=n;else if(n.y<-.5)out.ceil=n;else{n.y=0;out.wall=n.normalize()}}}});
   pos.x+=seg.start.x-sx;pos.y+=seg.start.y-sy;pos.z+=seg.start.z-sz;if(!hit)break}
  return out}}
