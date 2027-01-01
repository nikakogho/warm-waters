// Milionna, Soda Machine USSR Second, CC BY 4.0. See docs/changes/gutemnasc.md.
import {Group} from 'three';

async function loadSoda(){
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const {scene}=await new GLTFLoader().loadAsync('assets/street/soda-machine.glb');
 const mesh=scene.getObjectByName('SodaMachine');
 mesh.material.emissiveMap=mesh.material.map;
 mesh.material.emissive.setScalar(.16);
 return mesh;
}

// Station geometry and collision are ready before the local textures decode.
export function addSodaMachine(parent,x,y,z,yaw=0,load=loadSoda){
 const holder=new Group();
 holder.name='Metro soda machine';
 holder.position.set(x,y,z);
 holder.rotation.y=yaw;
 parent.add(holder);
 if(typeof document!=='undefined'||load!==loadSoda)
  load().then(mesh=>holder.add(mesh)).catch(err=>console.warn('Metro soda machine unavailable',err));
 return holder;
}
