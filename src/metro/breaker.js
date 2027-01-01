// Platform shelter, with the door folded back to clear the passage.
// Power Box 01 by Rico Cilliers and Yann Kervran, Poly Haven CC0.
import {LOD,Object3D} from 'three';

async function readBox(){
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const model=await new GLTFLoader().loadAsync('assets/street/metro-breaker.glb');
 return model.scene;
}

export async function addBreaker(scene,s,load=readBox){
 if(!scene||!s?.at||load===readBox&&typeof document==='undefined')return;
 try{
  const model=await load();
  const lod=new LOD();
  lod.name='Shelter breaker panel';
  lod.position.copy(s.at(-10.4,19.99,1.46));
  lod.rotation.y=(s.yaw||0)+Math.PI;
  model.traverse(o=>{if(o.isMesh)o.receiveShadow=true});
  lod.addLevel(model,0);
  lod.addLevel(new Object3D(),15,.05);
  scene.add(lod);
  return lod;
 }catch(e){console.warn('Shelter breaker unavailable',e.message)}
}
