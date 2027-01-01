// Alex Murias, CC BY 4.0. See docs/changes/metro-fittings.md.
import {Group} from 'three';

async function readLine(){
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const {scene}=await new GLTFLoader().loadAsync('assets/street/line-fittings.glb');
 return scene;
}

const stations=[-60,-26,-6,8,25,50];
function release(source){
 const wall=source.getObjectByName('wall'),signal=source.getObjectByName('signal');
 wall.geometry.dispose();signal.geometry.dispose();
 for(const m of new Set([wall.material,signal.material])){
  m.map.dispose();m.map.image?.close?.();m.dispose();
 }
}

export function lineFittings(g,l,load=readLine){
 let delay=0,request,source,group;
 function attach(scene){
  const wall=scene.getObjectByName('wall'),signal=scene.getObjectByName('signal');
  for(const m of new Set([wall.material,signal.material])){
   m.emissiveMap=m.map;m.emissive.setScalar(.15);
  }
  group=new Group();group.name='Under the Line public address';
  function copy(asset,x,y,z,yaw){
   const q=asset.clone();
   // glTF quantization supplies the local origin adjustment on each node.
   q.rotation.y=yaw;q.position.applyQuaternion(q.quaternion).add(l.at(x,z,y));
   q.receiveShadow=true;q.userData.x=x;
   q.visible=Math.abs(g.player.pos.x-l.x-x)<31;group.add(q);
  }
  for(const x of stations)copy(wall,x,4.46,7,0);
  for(const side of [-1,1])copy(signal,side*75,.002,side*1.78,side<0?Math.PI:0);
  g.scene.add(group);
 }
 function dispose(){
  request=null;delay=0;
  if(group){group.removeFromParent();group=null}
  if(source){release(source);source=null}
 }
 function update(dt){
  if(!l||g.simOnly||load===readLine&&typeof document==='undefined'||(delay-=dt)>0)return;
  delay=.18;
  const p=g.player.pos,x=p.x-l.x,y=p.y-l.y,z=p.z-l.z;
  const r=request?5:0;
  if(Math.abs(x)>83+r||Math.abs(z)>13+r||y>7+r||y< -3-r){
   if(request)dispose();
   return;
  }
  if(!request){
   const task=load().then(mesh=>{
    if(request!==task){release(mesh);return}
    attach(mesh);source=mesh;delay=0;
   }).catch(e=>console.warn('Line equipment unavailable',e.message));
   request=task;
  }
  if(group)for(const q of group.children)q.visible=Math.abs(x-q.userData.x)<31;
 }
 return {update,dispose,get ready(){return request},get group(){return group}};
}
