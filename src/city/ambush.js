import {clearSight} from './street-sight.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// A courier leaves one folding trap on the army route. Only a tyre crossing
// the deployed strip can score a hit. The map marker itself never deals damage.
const LIFE=65,REACH=4.6,OPEN=.53;
const gap=(s,u,length)=>(s-u+length)%length;
const v=new T.Vector3();
function hardware(){
 const yellow=0xf7ad15,iron=0x333339;
 function batch(parts){
  const all=[];
  const add=(g,color,x,y,z,angle=0)=>{
   g.rotateY(angle).translate(x,y,z);
   const rgb=new T.Color(color),a=new Float32Array(g.attributes.position.count*3);
   for(let i=0;i<a.length;i+=3)rgb.toArray(a,i);
   g.setAttribute('color',new T.BufferAttribute(a,3));all.push(g)
  };
  const box=(w,h,d,...args)=>add(new T.BoxGeometry(w,h,d),...args);
  parts(add,box);
  const geo=mergeGeometries(all);
  for(const g of all)g.dispose();
  return geo
 }
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.67});
 const group=new T.Group();group.name='Resistance · road trap';
 const base=new T.Mesh(batch((_,box)=>{
  box(.54,.21,.64,iron,-2.56,.115,0);
  box(.55,.055,.65,yellow,-2.56,.22,0);
  box(.14,.07,.67,iron,-2.56,.23,0);
  for(const z of [-.24,.24])box(.045,.09,.06,0xff4733,-2.285,.12,z)
 }),material);
 const rack=new T.Mesh(batch((add,box)=>{
  for(let i=0;i<16;i++){
   const x=(i+.5)*REACH/16;
   for(const s of [-1,1])box(.47,.045,.054,i%2?iron:yellow,x,.06+s*.007,0,s*.85);
   add(new T.ConeGeometry(.05,.165,5),0xbabcd0,x,.145,0)
  }
 }),material);
 rack.position.x=-REACH/2;group.add(base,rack);return {group,rack}
}

export function roadTrap(g,district,announce){
 const life=()=>g.city.life,carrier=()=>life()?.transport;
 let plan=null,kit=null,spent=null;
 const player=g.player;
 function hide(){
  if(kit)kit.group.visible=false;
  plan=spent=null
 }
 function close(reason){
  const {pos,id}=plan;hide();
  if(reason)announce('abort',id,reason,pos)
 }
 function location(truck,index){
  const {pts,step}=truck.road,pos=pts[index],dir=pts[(index+1)%pts.length].clone().sub(pos);
  dir.y=0;dir.normalize();
  return {index,pos,dir,arc:index*step}
 }
 function place(truck,index,seconds,open,serial){
  spent=null;
  const site=location(truck,index);
  plan={...site,seconds,open,serial,id:district(site.pos),passengers:carrier().manifest};
  if(kit)kit.group.visible=false;
  show()
 }
 // A folded case can remain after the hit. It is never an armed plan.
 function salvage(index){
  if(plan)return;
  if(index==null){if(spent)hide();return}
  if(spent?.index!==index)spent={...location(carrier().truck,index),open:0};
  show(spent)
 }
 function show(site=plan){
  const {pos,dir,open}=site;
  if(!g.scene||pos.distanceToSquared(player.pos)>140**2){
   if(kit)kit.group.visible=false;
   return
  }
  if(!kit){kit=hardware();g.scene.add(kit.group)}
  const {group,rack}=kit;
  if(!group.visible||group.userData.index!==site.index){
   group.visible=true;group.userData.index=site.index;
   group.position.copy(pos);
   // The road is crowned and the hillside approach climbs across the lane.
   const ground=(d)=>g.world.groundAt(pos.x+dir.z*d,pos.z-dir.x*d);
   const a=ground(-2.5),b=ground(2.5);
   group.position.y=Math.max(pos.y,(a+b)*.5)+.018;
   group.rotation.set(0,Math.atan2(dir.x,dir.z),Math.atan2(b-a,5),'YXZ')
  }
  rack.visible=open>0;rack.scale.x=Math.min(1,open/OPEN)
 }
 function start(load,id){
  const t=carrier(),truck=t?.truck,r=truck?.road;
  if(plan||!r||!life().damageTraffic||!Number.isFinite(t.stop)||truck.captured||truck.wreck)return false;
  const runway=Math.min(220,gap(t.stop,truck.s,r.length)-38);
  // Scan only on a dispatch. No sites on blind bends, near a pedestrian
  // crossing or within arm's reach of the player at setup.
  for(let ahead=runway;ahead>=78;ahead-=10){
   const i=Math.round((truck.s+ahead)/r.step)%r.pts.length;
   const p=r.pts[i];
   if(p.v<9||district(p)!==id||player.pos.distanceToSquared(p)<48**2)continue;
   if(life().crossings?.some(w=>Math.hypot(p.x-w.x-w.dx*w.span*.5,p.z-w.z-w.dz*w.span*.5)<12))continue;
   place(truck,i,LIFE,0,load.id);
   announce('ambush',id,'Spikes ahead of the relief truck. Keep the patrol away.',p);
   return true
  }
  return false
 }
 function crossing(pos,size){
  const {pos:q,dir}=plan,x=pos.x-q.x,z=pos.z-q.z;
  return Math.abs(pos.y-q.y)<2&&Math.abs(x*dir.x+z*dir.z)<size&&Math.abs(x*dir.z-z*dir.x)<REACH/2+1
 }
 function threatened(){
  const {pos}=plan;
  for(const e of g.ai?.enemies||[]){
   if(!e.alive||e.yielded||e.held||e.asleep||!e.eye||e.pos.distanceToSquared(pos)>14**2)continue;
   // A sentry must face the case, or be searching for the contact.
   if((e.state==='combat'||e.state==='search'||
    (e.pos.x-pos.x)*Math.sin(e.yaw)+(e.pos.z-pos.z)*Math.cos(e.yaw)>0)&&
     clearSight(g,e.eye,v.copy(pos).setY(pos.y+.18)))return true
  }
  return false
 }
 function update(dt,pressure,enabled){
  if(!plan)return;
  const t=carrier(),truck=t?.truck;
  if(!enabled||!t?.manifest.length||t.manifest!==plan.passengers||truck.captured||truck.wreck||truck.driverOut||t.arrived)return hide();
  const {pos,dir,arc,id}=plan;
  const ahead=gap(arc,truck.s,truck.road.length);
  if((plan.seconds-=dt)<=0||ahead>235)return close('The relief truck slipped past.');
  if(pressure(id))return close('Patrols closed in. We pulled the spikes.');
  const escort=life().traffic[0];
  // A watchful gunner can spot the folded case from a slowing carrier.
  // A dead gunner, a blind bend or a fast drive-by leaves the gap open.
  if(escort?.dir&&!escort.captured&&!escort.wreck&&!escort.gunnerOut&&escort.speed<7&&
     escort.mesh.position.distanceToSquared(pos)<16**2&&(plan.scan=(plan.scan||0)-dt)<=0){
   plan.scan=.3;
   const eye=escort.mesh.position,dx=pos.x-eye.x-dir.z*2.56,dz=pos.z-eye.z+dir.x*2.56;
   if(dx*escort.dir.x+dz*escort.dir.z>2&&Math.abs(dx*escort.dir.z-dz*escort.dir.x)<5&&
      clearSight(g,v.copy(eye).setY(eye.y+2.3),new T.Vector3(eye.x+dx,pos.y+.2,eye.z+dz)))
    return close('The gunner spotted the case. We pulled back.')
  }
  if(ahead<=17){
   if(!plan.open&&threatened())return close('A sentry saw us. We pulled back.');
   if(escort&&!escort.captured&&!escort.wreck&&crossing(escort.mesh.position,4)){
    if(!plan.open&&ahead>10)return; // wait for the escort to pass
    return close('The carrier swept the lane.')
   }
   if(life().traffic.some(a=>a.i>=2&&crossing(a.mesh.position,4))||
      (g.vehicles?.mine&&crossing(g.vehicles.mine.body.pos,4))||crossing(player.pos,2))
    return close('Someone in the way. We pulled the spikes.');
   plan.open=Math.min(OPEN,plan.open+dt);
   const p=truck.mesh.position,x=p.x-pos.x,z=p.z-pos.z;
   // Check the forward axle against the actual unfolded width. The truck
   // can still pass in the other lane while going around a wreck.
   const fore=x*dir.x+z*dir.z+2,side=x*dir.z-z*dir.x;
   if(plan.open===OPEN&&fore>=-.35&&fore<=1.8&&Math.abs(p.y-pos.y)<1&&Math.abs(side)<=REACH/2+1&&truck.speed>.2){
    hide();
    life().damageTraffic(truck,48,'resistance');
    if(!truck.wreck)truck.stop=Math.max(15,truck.stop||0);
    if(p.distanceToSquared(player.pos)<150**2)g.weapons?.fx?.impact?.(pos.clone(),v.set(0,1,0),'metal');
    announce('snag',id,truck.wreck?'The transport went up.':'Spikes caught the truck. Move while it’s stopped.',pos);
    return
   }
  }
  show()
 }
 g.bus.on('explosion',({pos,radius})=>{
  if(plan&&pos&&pos.distanceToSquared(plan.pos)<radius**2)close('Blast took out the spikes.')
 });
 function restore(s,serial){
  hide();
  const truck=carrier()?.truck;
  if(truck?.road&&s&&s.serial===serial&&Number.isInteger(s.index)&&truck.road.pts[s.index]&&
     Number.isFinite(s.seconds)&&s.seconds>0&&s.seconds<=LIFE&&Number.isFinite(s.open)&&s.open>=0&&s.open<=OPEN)
   place(truck,s.index,s.seconds,s.open,serial)
 }
 return {start,update,restore,salvage,
  get active(){return !!plan},
  marker(){
   if(!plan)return null;
   const {pos,id,serial}=plan;
   return {x:pos.x,z:pos.z,id:'trap-'+serial,district:id,label:'Road spikes',summary:'Keep the lane clear · Patrols can intervene'}
  },
  snapshot(){
   if(!plan)return;
   const {index,serial,seconds,open}=plan;
   return {index,serial,seconds,open}
  }}
}
