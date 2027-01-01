// CC0 Poly Haven, James Ray Cock. See docs/changes/asset-buildings.md.
// These are opaque, sealed factory lights on the outside of the annex wall.
import {Matrix4,InstancedMesh} from 'three';

async function loadWindow(){
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const {scene}=await new GLTFLoader().loadAsync('assets/architecture/workshop-window.glb');
 return scene.children[0]
}
export function installWorkshopWindows(g,load=loadWindow){
 const u=g.world?.uptown;
 if(!u?.survey||load===loadWindow&&typeof document==='undefined')return {};
 const slots=[];
 function add(t,x,z){
  if(!t.station)return;
  const pos=t.at(x+.008,z,1.1);
  slots.push({pos,matrix:new Matrix4().makeRotationY(t.yaw+Math.PI/2).setPosition(pos)})
 }
 for(const t of u.bases||[]){add(t,-43,-22);add(t,-43,-27)}
 for(const t of u.prisons||[])add(t,-23.5,-17);
 if(!slots.length)return {};
 let pending=false,mesh,delay=0,last=0;
 async function build(){
  pending=true;
  try{
   const source=await load();
   mesh=new InstancedMesh(source.geometry,source.material,slots.length);
   mesh.name='Workshop windows';mesh.receiveShadow=true;mesh.visible=false;
   g.scene.add(mesh);delay=0
  }catch(e){console.warn('Workshop windows unavailable',e.message)}
 }
 return {update(dt){
  if((delay-=dt)>0)return;
  delay=.25;
  let mask=0;
  for(let i=0;i<slots.length;i++){
   const d=slots[i].pos.distanceToSquared(g.player.pos);
   if(!pending&&d<115**2)build();
   if(d<65**2)mask|=1<<i
  }
  if(!mesh||mask===last)return;
  last=mask;mesh.visible=!!mask;mesh.count=0;
  if(!mask)return;
  for(let i=0;i<slots.length;i++)if(mask&(1<<i))mesh.setMatrixAt(mesh.count++,slots[i].matrix);
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()
 }}
}
