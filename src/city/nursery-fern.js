// Fern 02 A, Rob Tuytel and Rico Cilliers, Poly Haven CC0.
// Source and rebuild steps in docs/changes/asset-plants.md.
import {InstancedMesh,Matrix4,MeshLambertMaterial,DoubleSide,Color} from 'three';

// Tight to the damp join at the foot of the nursery wall, away from the
// opening (x -17..-15) and the ladder landing at z 32.22.
const plants=[
 [-18.53,30.51,.76,.38,0xdad6a4],
 [-18.11,30.68,1.28,2.1,0xe5efca],
 [-17.69,30.57,.95,4.6,0xfff5cf],
 [-17.42,30.48,.62,.9,0xcee4a0],
 [-14.53,30.55,.87,3.1,0xe2efac],
 [-14.18,30.61,1.12,1.34,0xfff2cb],
 [-13.78,30.45,.54,5.77,0xe4eca0]
];

async function loadFern(){
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const {scene}=await new GLTFLoader().loadAsync('assets/nature/nursery-fern.glb');
 return ['near','mid','far'].map(k=>scene.getObjectByName(k))
}

export function installNurseryFern(g,load=loadFern){
 const site=g.world.uptown?.prisons?.find(s=>s.id==='vera');
 if(!site||g.simOnly||load===loadFern&&typeof document==='undefined')return {};
 const center=site.at(-16,31);
 let ready,mesh,parts,delay=0;
 async function build(){
  try{
   parts=await load();
   const map=parts[0].material.map;
   map.anisotropy=Math.min(4,g.renderer.capabilities.getMaxAnisotropy());
   const mat=new MeshLambertMaterial({map,alphaTest:.32,side:DoubleSide});
   mesh=new InstancedMesh(parts[0].geometry,mat,plants.length);
   mesh.name='Nursery ferns';mesh.visible=false;mesh.receiveShadow=true;
   for(const [i,[x,z,r,yaw,tint]] of plants.entries()){
    mesh.setMatrixAt(i,new Matrix4().makeRotationY(site.yaw+yaw).multiply(new Matrix4().makeScale(r,r*1.12,r)).setPosition(site.at(x,z,.011)));
    mesh.setColorAt(i,new Color(tint))
   }
   mesh.computeBoundingSphere();mesh.boundingSphere.expandByPoint(site.at(-16,31.25,.45));
   g.scene.add(mesh);delay=0
  }catch(e){console.warn('Nursery fern unavailable',e.message)}
 }
 return {get mesh(){return mesh},get ready(){return ready},update(dt){
  if((delay-=dt)>0)return;
  delay=.2;
  const d=center.distanceToSquared(g.player.pos);
  if(!ready&&d<48**2)ready=build();
  if(!mesh)return;
  mesh.visible=d<16**2;
  if(mesh.visible)mesh.geometry=parts[d<5**2?0:d<10**2?1:2].geometry
 }}
}
