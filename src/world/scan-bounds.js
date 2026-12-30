// The ordinary aggregate sphere covers the empty space between instances.
// Cache tighter bounds while packing costly scans so each sun cascade can
// skip a whole batch without uploading a different instance list per pass.
import {Matrix4,Sphere} from 'three';
const matrix=new Matrix4(),batches=new WeakMap();

export function packScanBounds(mesh,padding){
 const geo=mesh.geometry,count=mesh.count;
 if(!mesh.castShadow||count<2||count*(geo.index||geo.attributes.position).count<15000){
  batches.delete(mesh);
  mesh.computeBoundingSphere();
 }else{
  const parts=batches.get(mesh)||[];
  if(!geo.boundingSphere)geo.computeBoundingSphere();
  const union=mesh.boundingSphere??=new Sphere();
  union.makeEmpty();
  // Match InstancedMesh.computeBoundingSphere, retaining the transformed
  // spheres rather than repeating the same matrix work during rendering.
  for(let i=0;i<count;i++){
   mesh.getMatrixAt(i,matrix);
   const sphere=parts[i]??=new Sphere();
   sphere.copy(geo.boundingSphere).applyMatrix4(matrix);
   union.union(sphere);
   sphere.radius+=padding;
  }
  parts.length=count;
  batches.set(mesh,parts);
 }
 mesh.boundingSphere.radius+=padding;
}

// Only the scan packer registers batches. They are in world space, and
// the caller bypasses this test for any non-identity parent transform.
export function scanIntersects(frustum,mesh){
 const parts=batches.get(mesh);
 if(!parts||parts.length!==mesh.count)return true;
 for(const sphere of parts)if(frustum.intersectsSphere(sphere))return true;
 return false;
}
