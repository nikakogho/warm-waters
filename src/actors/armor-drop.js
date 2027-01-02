// Pooled rigid-body drop physics for detached heavy armor pieces (chest plate, Altyn helmet)
// and dropped sidearms. Integrates gravity, spin, floor/wall bounces and metallic clatter audio.
import * as THREE from 'three';

const MAX=28,GRAV=9.8,MAX_AGE=45;
const v1=new THREE.Vector3(),v2=new THREE.Vector3(),q1=new THREE.Quaternion(),down=new THREE.Vector3(0,-1,0);

export function createArmorDrops(ctx){
 const list=[];
 function removeAt(i){
  const it=list[i];
  it.mesh?.removeFromParent?.();
  list.splice(i,1)
 }
 function drop(mesh,{vel,angVel,radius=.14,sound='impact_metal',pitch=1}={}){
  if(!mesh)return null;
  if(list.length>=MAX)removeAt(0);
  if(mesh.parent!==ctx.scene)ctx.scene?.add?.(mesh);
  mesh.visible=true;
  const it={
   mesh,
   vel:vel?vel.clone():new THREE.Vector3((Math.random()-.5)*1.8,1.8,(Math.random()-.5)*1.8),
   ang:angVel?angVel.clone():new THREE.Vector3((Math.random()-.5)*11,(Math.random()-.5)*9,(Math.random()-.5)*11),
   radius,sound,pitch,age:0,bounces:0,rest:false
  };
  list.push(it);
  return it
 }
 function update(dt){
  if(!(dt>0))return;
  const hdt=Math.min(dt,.05);
  for(let i=list.length-1;i>=0;i--){
   const it=list[i];
   it.age+=hdt;
   if(it.age>MAX_AGE){removeAt(i);continue}
   if(it.rest)continue;
   const m=it.mesh,v=it.vel;
   v.y-=GRAV*hdt;
   const step=v.length()*hdt;
   let hit=null;
   if(step>1e-5&&ctx.physics?.raycast){
    v1.copy(v).divideScalar(v.length());
    hit=ctx.physics.raycast(m.position,v1,step+it.radius);
   }
   if(hit){
    m.position.copy(hit.point).addScaledVector(hit.normal,it.radius);
    const vn=v.dot(hit.normal);
    if(vn<0){
     // Reflect normal velocity with metallic bounce and damp tangential slide.
     v.addScaledVector(hit.normal,-vn*1.36);
     v.multiplyScalar(.62);
     it.ang.multiplyScalar(.55);
     if(it.bounces<2&&Math.abs(vn)>.9){
      it.bounces++;
      ctx.audio?.playAt?.(it.sound,m.position,{volume:Math.min(.85,.28+Math.abs(vn)*.12),pitch:it.pitch*(.92+Math.random()*.16)})
     }
    }
    if(hit.normal.y>.5&&v.lengthSq()<.18){
     v.set(0,0,0);it.ang.set(0,0,0);it.rest=true
    }
   }else{
    m.position.addScaledVector(v,hdt);
    // Safety floor snap if spawned just under a surface.
    if(ctx.physics?.raycast){
     const g=ctx.physics.raycast(v2.set(m.position.x,m.position.y+.4,m.position.z),down,.4+it.radius);
     if(g&&g.normal.y>.5&&m.position.y<g.point.y+it.radius){
      m.position.y=g.point.y+it.radius;
      if(v.y<0)v.y=Math.abs(v.y)*.34;
      v.x*=.62;v.z*=.62;it.ang.multiplyScalar(.55);
      if(v.lengthSq()<.18){v.set(0,0,0);it.ang.set(0,0,0);it.rest=true}
     }
    }
   }
   const w=it.ang.length();
   if(w>.01){
    q1.setFromAxisAngle(v1.copy(it.ang).divideScalar(w),w*hdt);
    m.quaternion.premultiply(q1).normalize()
   }
   if(it.age>4.5)it.rest=true
  }
 }
 function reset(){
  while(list.length)removeAt(list.length-1)
 }
 return {drop,update,reset,get active(){return list}}
}
