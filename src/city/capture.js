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

export function installCapture(g,traffic,transport,withdraw){
 const pair=traffic.slice(0,2);
 const eligible=a=>{
  if(!pair.includes(a)||a.captured||a.wreck||a.detonate||a.fire>0||a.crew?.driverOutside||!a.crew?.empty)return false;
  if(a.i===1&&(transport.manifest.length||g.city.seizures?.truckBusy))return false;
  return !!g.world.uptown?.survey&&!!g.story.roaming&&!g.city.chapters?.running&&
   !g.city.boxing?.active&&!g.metro?.active
 };
 const canTake=a=>eligible(a)&&!!g.city.hijack?.seizable(a);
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
 return {eligible,canTake,bind}
}
