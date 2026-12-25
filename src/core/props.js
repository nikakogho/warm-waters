// Scanned objects (assets/props/<id>.glb + .lod1/.lod2). await ctx.props.load(id) -> {parts:[{name,lods:[geometry,geometry,geometry],material}], size:Box3}
// Geometry is baked to metres with the origin at the model's own base. Multi-piece scans (grass, stones, shrubs, moss sets) keep one entry per piece: pick by part name prefix.
// Build InstancedMesh/BatchedMesh from the parts; materials are MeshStandardMaterial and shared per id. Returns null when missing.
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {Box3} from 'three';
export function createProps(renderer){const L=new GLTFLoader(),cache=new Map(),aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const read=async f=>{const g=await L.loadAsync('assets/props/'+f);g.scene.updateMatrixWorld(true);const o=[];g.scene.traverse(m=>{if(m.isMesh){const q=m.geometry.clone().applyMatrix4(m.matrixWorld);o.push({name:(m.parent&&m.parent.type==='Group'&&m.parent.name)||m.name,mat:m.material,geo:q})}});return o};
 const load=id=>{if(!cache.has(id))cache.set(id,(async()=>{try{const[a,b,c]=await Promise.all([read(id+'.glb'),read(id+'.lod1.glb'),read(id+'.lod2.glb')]);const size=new Box3();
   const parts=a.map((p,i)=>{p.geo.computeBoundingBox();size.union(p.geo.boundingBox);for(const k of ['map','normalMap','roughnessMap'])if(p.mat[k])p.mat[k].anisotropy=aniso;if(p.mat.transparent||p.mat.alphaTest>0){p.mat.transparent=false;p.mat.alphaTest=.4;p.mat.side=2}return{name:p.name,material:p.mat,lods:[p.geo,(b[i]||p).geo,(c[i]||b[i]||p).geo]}});return{id,parts,size}}catch(e){console.warn('prop',id,e.message);return null}})());return cache.get(id)};
 return{load,loadAll:ids=>Promise.all(ids.map(load))}}
