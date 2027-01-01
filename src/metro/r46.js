// Adapted from Alex Murias' R46. See docs/changes/metro-fittings.md.
import {DoubleSide,Float32BufferAttribute,Mesh,MeshBasicMaterial,MeshStandardMaterial} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

async function read(){
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 return (await new GLTFLoader().loadAsync('assets/street/r46.glb')).scene;
}

// The passenger service opens the eight +Z leaves. For the work train,
// merge them with the fixed side to avoid sixteen extra draws per coach.
export async function loadR46(sliding=false,load=read){
 const scene=await load(), parts={}, source=new Set(),inputs=new Set(),groups={};
 scene.updateMatrixWorld(true);
 let map;
 scene.traverse(o=>{
  if(!o.isMesh)return;
  map=o.material.map;source.add(o.material);
  const geo=o.geometry.clone();inputs.add(o.geometry);
  for(const [name,a] of Object.entries(geo.attributes)){
   const data=new Float32Array(a.count*a.itemSize);
   for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)data[i*a.itemSize+j]=a.getComponent(i,j);
   geo.setAttribute(name,new Float32BufferAttribute(data,a.itemSize));
  }
  geo.applyMatrix4(o.matrixWorld);
  const key=sliding?o.name:/^(left|right)/.test(o.name)?'doors':o.name.startsWith('glass')?'glass':o.name;
  (groups[key]??=[]).push(geo);
 });
 for(const m of [...source,...inputs])m.dispose();
 const geometries=[],materials=[];
 for(const [name,list] of Object.entries(groups)){
  const g=list.length===1?list[0]:mergeGeometries(list);
  if(list.length>1)for(const q of list)q.dispose();
  const m=name.startsWith('glass')?new MeshBasicMaterial({side:DoubleSide,color:0x6fa2ad,transparent:true,opacity:.3,depthWrite:false}):
   new MeshStandardMaterial({side:DoubleSide,map,metalness:.23,roughness:.55,emissiveMap:map,emissive:0x616161});
  g.computeBoundingBox();g.computeBoundingSphere();
  geometries.push(g);materials.push(m);
  parts[name]=new Mesh(g,m);parts[name].name=name;
 }
 let released=false;
 parts.dispose=()=>{
  if(released)return;
  released=true;
  for(const item of [...geometries,...materials])item.dispose();
  map.dispose();map.image?.close?.();
 };
 return parts;
}

