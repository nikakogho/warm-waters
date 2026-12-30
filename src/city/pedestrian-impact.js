// Avoidance is intentionally wider than contact. Use the same car-local
// height and extents as the driver collision code, once per visible overlap.
import {RAM} from '../vehicles/tune.js';
const contacts=new WeakMap();
export function pedestrianImpact(g,actor){
 const {vehicles,player}=g,car=vehicles?.mine,root=actor.root;
 if(!car||car.wreck||player.mode!=='drive'||vehicles.driver?.post||!root.visible){
  contacts.delete(actor);return
 }
 const b=car.body,p=root.position;
 if(!vehicles.inside?.(p,car,.15)){contacts.delete(actor);return}
 if(contacts.get(actor)===car)return;
 contacts.set(actor,car);
 if(!(b.speed>=RAM.kill)||!b.vel)return;
 const closing=(p.x-b.pos.x)*b.vel.x+(p.z-b.pos.z)*b.vel.z;
 if(closing<=0)return;
 const point=p.clone();point.y+=1.1;
 g.bus.emit('city:pedestrianImpact',{by:'player',car,point})
}
export function forgetContact(actor){contacts.delete(actor)}
