import {Vector3} from 'three';
import {clearSight} from './street-sight.js';

// The support shot needs actual hard cover beside the road. Trace once
// from the escort to a facade, never from the player's eye or a map pin.
function lookout(g,point,eye){
 const dir=new Vector3();
 for(let i=0;i<12;i++){
  const angle=i*2.39996;
  dir.set(point.x+24*Math.cos(angle),point.y+5,point.z+24*Math.sin(angle)).sub(eye);
  const hit=g.physics.raycast(eye,dir,dir.length()+9);
  if(!hit||hit.distance<11||Math.abs(hit.normal.y)>.25||hit.point.y-point.y<2.8||
     hit.point.distanceToSquared(point)>40**2||hit.surface==='leaf')continue;
  const origin=hit.point.clone().addScaledVector(hit.normal,.35);
  if(clearSight(g,origin,eye))return origin
 }
}

export function crossfire(g){
 let contact;
 const reset=()=>{
  const old=contact;contact=null;
  if(old?.shots)g.bus.emit('resistance:withdraw',{pos:old.origin})
 };
 const escort=()=>g.city.life?.traffic?.[0];
 const ready=a=>a&&!a.wreck&&!a.captured&&!a.gunnerOut&&g.city.life.turretReady;
 const cupola=a=>a.mesh.position.clone().setY(a.mesh.position.y+2.4);
 function trace(a,b,reply){
  const fx=g.weapons?.fx,d=b.clone().sub(a).normalize();
  fx?.tracer(a,b,{speed:190,len:6,width:.023,color:reply?[9,3,.7]:[8,6,2]});
  fx?.worldFlash(a,d,1.2);
  fx?.impact(b,d.negate(),reply?'stone':'metal');
  g.audio?.playAt?.(reply?'shot_lmg':'shot_ak',a,{volume:.85})
 }
 g.bus.on('city:resistance',({kind,pos})=>{
  if(kind!=='snag'||!pos||!g.physics?.raycast||pos.distanceToSquared(g.player.pos)>120**2)return;
  const a=escort();
  if(!ready(a)||a.mesh.position.distanceToSquared(pos)>52**2||g.city.life.transport.truck.wreck)return;
  const origin=lookout(g,pos,cupola(a));
  if(origin)contact={origin,age:0,next:.7,shots:0}
 });
 g.bus.on('resistance:reply',({pos,target})=>{
  if(!contact?.shots||target.distanceToSquared(contact.origin)>.25)return;
  reset();trace(pos,target,true);
  g.ui?.toast('Return fire · Our lookout took cover','warn')
 });
 function update(dt,active){
  const c=contact;
  if(!c)return;
  const a=escort();
  if(!active||!ready(a)||(c.age+=dt)>4.3||c.origin.distanceToSquared(a.mesh.position)>72**2)return reset();
  if(c.age<c.next||c.shots>=4)return;
  const target=cupola(a);
  if(!clearSight(g,c.origin,target))return reset();
  c.next=c.age+1.08;c.shots++;
  trace(c.origin,target,false);
  if(c.shots===1)g.ui?.toast('Resistance covering fire · Move now','good');
  g.bus.emit('resistance:shot',{pos:c.origin.clone(),target});
  g.city.life.damageTraffic(a,7,'resistance',true)
 }
 // The existing turret motor owns the turn rate. No target lock through smoke.
 function reply(muzzle){
  const c=contact;
  if(!c?.shots||c.age<1.65||!ready(escort()))return;
  if(!clearSight(g,cupola(escort()),c.origin)||!clearSight(g,muzzle,c.origin))return reset();
  g.bus.emit('resistance:reply',{pos:muzzle,target:c.origin.clone()})
 }
 return {update,reset,reply,get target(){return contact?.shots?contact.origin:null}}
}
