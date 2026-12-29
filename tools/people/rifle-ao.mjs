// Run node tools/people/rifle-ao.mjs after rebuilding rifleman.bin in mesh.mjs.
// Bake short-range contact under pockets, webbing and helmet in bind pose.
// The loader already supports the color stream on other Rocketbox bodies.
import {BufferAttribute,BufferGeometry,DoubleSide,Ray,Vector3} from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const samples=64,axis=new Vector3(0,1,0),side=new Vector3(1,0,0);
const hemi=Array.from({length:samples},(_,i)=>{
 const t=(i+.5)/samples,a=i*2.39996322973;
 return [Math.sqrt(t)*Math.cos(a),Math.sqrt(t)*Math.sin(a),Math.sqrt(1-t)]
});
function shade(pos,norm,index){
 const geo=new BufferGeometry();
 geo.setAttribute('position',new BufferAttribute(pos,3));
 geo.setIndex(new BufferAttribute(index,1));
 // Preserve the original vertex and triangle ordering for skinning and saves.
 const tree=new MeshBVH(geo,{indirect:true});
 const p=new Vector3(),n=new Vector3(),u=new Vector3(),v=new Vector3(),r=new Ray();
 const colors=Buffer.alloc(norm.length,255);
 for(let i=0;i<pos.length/3;i++){
  p.fromArray(pos,3*i);n.fromArray(norm,4*i).normalize();
  if(n.lengthSq()<.5)continue;
  u.crossVectors(n,Math.abs(n.y)<.95?axis:side).normalize();
  v.crossVectors(n,u);
  const face=p.y>1.48,radius=face?.062:.093;
  r.origin.copy(p).addScaledVector(n,face?.0012:.002);
  let occlusion=0;
  for(const [x,y,z] of hemi){
   r.direction.copy(n).multiplyScalar(z).addScaledVector(u,x).addScaledVector(v,y);
   const hit=tree.raycastFirst(r,DoubleSide,.0005,radius);
   if(hit)occlusion+=1-hit.distance/radius
  }
  // Soft floor preserves readability in low light. No creases baked from
  // distant limbs which would move independently during animation.
  const a=Math.min(.56,occlusion/samples*.94);
  colors[4*i]=Math.round(255*(1-a));
  colors[4*i+1]=Math.round(255*(1-a*.98));
  colors[4*i+2]=Math.round(255*(1-a*.93))
 }
 return colors
}
export function sections(data){
 const h=data.readUInt32LE(0),meta=JSON.parse(data.toString('utf8',4,4+h));
 let at=4+h;
 const take=n=>{const q=data.subarray(at,at+n);at+=Math.ceil(n/4)*4;return q};
 const levels=meta.lods.map(({verts:n,tris:t})=>{
  const geometry=take(n*32),color=meta.color?take(n*4):null,index=take(t*6);
  return {geometry,color,index,n}
 });
 if(at!==data.length)throw Error('Unknown soldier mesh format');
 return {meta,levels}
}
export function bake(data){
 const {meta,levels}=sections(data);
 const h=Buffer.from(JSON.stringify({...meta,color:true})),prefix=Buffer.alloc(4+Math.ceil(h.length/4)*4,32);
 prefix.writeUInt32LE(prefix.length-4);h.copy(prefix,4);
 const parts=[prefix];
 for(const {geometry,index,n} of levels){
  const color=shade(new Float32Array(geometry.buffer,geometry.byteOffset,n*3),
   new Int8Array(geometry.buffer,geometry.byteOffset+12*n,n*4),
   new Uint16Array(index.buffer,index.byteOffset,index.length/2));
  parts.push(geometry,color,index,Buffer.alloc((4-index.length%4)%4))
 }
 return Buffer.concat(parts)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const file=new URL('../../assets/people/rifleman.bin',import.meta.url);
 const original=readFileSync(file),next=bake(original);
 console.log('Soldier appearance bytes',original.length,'→',next.length);
 writeFileSync(file,next)
}
