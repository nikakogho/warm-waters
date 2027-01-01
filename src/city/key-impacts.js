import {Raycaster} from 'three';
import {HULL} from '../vehicles/tune.js';

// Resolve against the nearest actual drawn surface. A ray probe is not
// damage: only a matching projectile impact consumes the receipt.
export function keyImpacts(g,cars,hit){
 const S=g.vehicles,W=g.weapons,receipts=new WeakMap(),ray=new Raycaster();
 const old=S?.raycast,fire=W?.enemyFire;
 let enemy=false,weapon;
 if(!old)return ()=>{};
 function trace(origin,dir,max){
  let result=old.call(S,origin,dir,max);
  ray.ray.origin.copy(origin);ray.ray.direction.copy(dir).normalize();
  ray.far=result?.distance??max;ray.near=.001;
  for(const car of cars){
   const m=car.mesh;
   if(!car.active||!m.visible||ray.ray.distanceSqToPoint(m.position)>10||
      origin.distanceToSquared(m.position)>(ray.far+4)**2)continue;
   m.updateWorldMatrix(true,true);
   hits:for(const h of ray.intersectObject(m,true)){
    let seat;
    for(let obj=h.object;obj;obj=obj.parent){
     if(!obj.visible||obj.userData.keyGlass||obj.userData.inactive)continue hits;
     seat=seat||obj.userData.keySeat;if(obj===m)break
    }
    if(!h.face)continue;
    receipts.set(h.point,{car,seat,by:enemy?'enemy':'player'});
    ray.far=h.distance;
    result={distance:h.distance,point:h.point,surface:'metal',normal:h.face.normal.clone().transformDirection(h.object.matrixWorld)};
    break
   }
  }
  return result
 }
 S.raycast=trace;
 function shoot(...args){enemy=true;try{return fire.apply(this,args)}finally{enemy=false}}
 if(fire)W.enemyFire=shoot;
 const off=[
  g.bus.on('shot',e=>{if(e.by==='player')weapon=e.weapon}),
  g.bus.on('impact',({point})=>{
   const q=receipts.get(point);if(!q)return;
   receipts.delete(point);
   hit(q.car,HULL.bullet[q.by==='enemy'?'enemy':weapon]||9,q.by,q.seat)
  }),
  g.bus.on('explosion',({pos,radius=6,by='player'})=>{
   for(const a of cars){
    if(!a.active||a.wreck||a.mesh.position.distanceToSquared(pos)>(radius+3)**2)continue;
    const point=a.at(0,0,.8),v=a.tmp.subVectors(pos,a.mesh.position);
    const d=Math.hypot(Math.max(0,Math.abs(v.dot(a.dir))-a.half),
     Math.max(0,Math.abs(v.x*a.dir.z-v.z*a.dir.x)-a.width),Math.max(0,v.y-1.6,-v.y));
    if(d<radius&&(d<1||g.physics.lineOfSight(pos,point)))hit(a,255*(1-d/radius),by)
   }
  })
 ];
 return ()=>{for(const f of off)f();if(S.raycast===trace)S.raycast=old;if(fire&&W.enemyFire===shoot)W.enemyFire=fire}
}
