// Preserve the stable convoy slots used by the dispatch and traffic loops.
// Once taken, the garage owns all physics, rendering and damage for this hull.
// Some cheap proximity queries use mesh.position even outside the draw radius.
export function retire(a){
 a.captured=true;a.speed=a.limit=a.stop=0;
 a.detonate=null;a.fire=0;
 a.mesh.visible=false;
 a.mesh.position.set(1e6,-1e4,1e6);
 a.lamps?.reset()
}

export function installCapture(g,traffic,transport,withdraw,patrols){
 const pair=traffic.slice(0,2);
 const eligible=a=>{
  if(!pair.includes(a)||a.captured||a.wreck||a.detonate||a.fire>0||a.crew?.driverOutside||!a.crew?.empty)return false;
  if(a.i===1&&(transport.manifest.length||g.city.seizures?.truckBusy))return false;
  return !!g.world.uptown?.survey&&!!g.story.roaming&&!g.city.chapters?.running&&
   !g.city.boxing?.active&&!g.metro?.active
 };
 // Only the supply pair changes permanent ownership. Local patrols
 // surrender a single slot until that group finishes its current run.
 function temporary(a){
  if(!a?.extra||!a.army||!a.driverOut||!a.crew?.empty||a.crew.away||a.crew.driverOutside||
     a.fire>0||a.detonate||!(Math.abs(a.speed)<=.2)||!(a.max>0&&a.health>=a.max*.3)||
     !patrols?.available(a))return false;
  // Nearby forces can prevent a surrender, not lock an abandoned cab.
  // They still witness the seizure, track the plate and engage normally.
  return !!g.player.alive&&g.player.mode==='walk'
 }
 function takeTemporary(a,k){
  if(!k?.m?.temporary||!temporary(a)||k.id!=='patrol-ride-'+(a.army==='apc'?'apc':'shuttle')||
     !g.vehicles.cars.includes(k)||g.vehicles.cars.some(v=>v!==k&&v.m?.temporary))return false;
  const pos=a.mesh.position.clone();
  patrols.take(a);
  g.bus.emit('vehicle:seized',{id:k.id,from:a.id,kind:k.m.paint,pos,car:k});
  g.city.requestSave?.();
  return true
 }
 const canTake=a=>a?.extra?!!g.city.hijack?.temporary?.(a):eligible(a)&&!!g.city.hijack?.seizable(a);
 function bind(){
  const h=g.city?.hijack;
  if(h)h.eligible=eligible
 }
 g.bus.on('reset',bind);
 g.bus.on('vehicle:seized',({from,car})=>{
  const a=pair.find(v=>v.id===from);
  if(!a||a.captured||!car||g.city.hijack?.seized(from)!==car)return;
  retire(a);withdraw(a);
  g.city.requestSave?.()
 });
 function restriction(a){
  if(a.fire>0||a.detonate)return 'Unsafe hull';
  if(Math.abs(a.speed)>.2)return 'Wait for a full stop';
  if(a.prisoners||a.berth||a.held)return 'Transport on duty';
  if(a.crew?.away)return 'Secure the crew';
  if(a.extra&&g.city.hijack?.patrolInUse)return 'Leave the last patrol ride out of sight';
  return a.extra?'Ignition locked':'Cab empty'
 }
 return {eligible,canTake,bind,temporary,takeTemporary,restriction}
}
