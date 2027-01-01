import {showroomOrder} from './showroom-order.js';
import {modernScan} from '../vehicles/modern.js';
import {saveCars,restoreCars} from './garage.js';

// Both cars are real garage bodies from the outset. Paint isn't ownership.
// Compact keeps the visit archived, including these two full-scale poses.
const boundary=-14.5,price=530;
export function showroomExit(site,from,to){
 const [m,o]=site.local(from),[n,r]=site.local(to);
 if(!(o<boundary&&r>=boundary))return false;
 const t=(boundary-o)/(r-o);
 return Math.abs(m+(n-m)*t)<=2.5&&Math.abs(from.y+(to.y-from.y)*t-site.fleet.y)<2
}

export function showroomCars(g,site,s){
 const {vehicles:v,player:p,bus,city}=g;
 const order=showroomOrder(g,site,s);
 const goblinAvailable=()=>!!modernScan('goblin');
 const save=()=>city.requestSave?.();
 const active=()=>!g.replayId&&g.story?.roaming&&!city.chapters?.running&&!g.metro?.active;
 const locked={deny:'Buy the blue coupé at the counter'};
 const shut={deny:'Open the fleet bay · Ticket 38 or emergency release'};
 const take={text:'Steal Granit saloon',hold:1.3};
 const closed={deny:'Delivery 38 · Return in free roam'};
 const spec=(key,label,streetBody,color)=>({
  id:'showroom-'+key,paint:'sedan',streetBody,label,color,pos:site[key].clone(),yaw:site.yaw+Math.PI,
  showroomLocked:()=>key==='fleet'?!s.escaped:!s.sold,
  entry(){
   if(key==='demo')return s.sold?null:locked;
   if(s.escaped)return null;
   if(!active())return closed;
   if(!s.service&&!s.alarm)return shut;
   return s.stolen?null:take
  }
 });
 const fleet=v.adopt(spec('fleet','Granit saloon','executive',0x174332));
 const demo=v.adopt(spec('demo','Blue coupé','coupe',0x396794));
 const cars=[fleet,demo],prior=site.fleet.clone();
 let tracking=false,doors=[];
 const off=bus.on('vehicle:enter',({id})=>{
  if(id!==fleet.id||v.mine!==fleet||s.escaped)return;
  tracking=true;prior.copy(fleet.body.pos);
  if(s.stolen)return;
  s.stolen=true;
  bus.emit('city:showroomTheft',{id,car:fleet});
  save()
 });
 function update(dt){
  if(!(dt>0)||s.escaped)return;
  if(!s.stolen||v.mine!==fleet||fleet.wreck){tracking=false;return}
  const pos=fleet.body.pos;
  if(tracking&&(s.service||s.alarm)&&showroomExit(site,prior,pos)){
   s.escaped=true;
   bus.emit('city:showroomEscape',{id:fleet.id,car:fleet});
   save()
  }
  prior.copy(pos);tracking=true
 }
 // A wreck inside the locked stock cannot be retrieved via Giorgi's
 // remote bay. Charge the ordinary rebuild price right beside the wreck.
 function repairs(){
  for(const remove of doors)remove();
  doors=[];
  for(const k of cars){
   const ready=()=>k.wreck&&k.fire<=0&&k.m.showroomLocked()&&active()&&!v.mine&&p.mode==='walk'&&!p.carrying;
   const remove=p.addInteractable?.({kind:'vehicle',id:'rebuild-'+k.id,pos:k.door,radius:2.5,hold:1.5,once:false,
    text:'Rebuild '+k.m.label+' in its bay · ₾'+price,enabled:ready,onUse(){
     if(!ready()||p.pos.distanceToSquared(k.door)>2.6**2)return;
     const at=k.m.pos;
     if(v.cars.some(q=>q!==k&&q.body.pos.distanceToSquared(at)<4.6**2)||p.pos.distanceToSquared(at)<1.22**2)
      return g.ui.toast('Clear the delivery bay first','warn');
     if(!city.progression.spend(price))return g.ui.toast('Rebuild costs ₾'+price,'warn');
     v.adopt(k.m);tracking=false;save()
    }});
   if(remove)doors.push(remove)
  }
 }
 const reset=bus.on('reset',()=>{tracking=false;repairs()});
 function snapshot(){
  order.snapshot();
  const [fleet,demo]=saveCars(cars,g.world.uptown?.layoutVersion);
  return s.cars={fleet,demo}
 }
 function restore(){
  order.restore();tracking=false;
  restoreCars(cars,[s.cars?.fleet,s.cars?.demo],g.world.bounds,g.world.uptown)
 }
 restore();repairs();
 return {fleet,demo,snapshot,restore,update,get goblin(){return order.goblin},goblinAvailable,
  goblinReady:order.goblinReady,deliverGoblin:()=>goblinAvailable()&&order.deliverGoblin(),dispose(){
  off();reset();for(const remove of doors)remove()
 }}
}
