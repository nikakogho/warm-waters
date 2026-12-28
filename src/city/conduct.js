// Store only facts the player caused. Never retain actor references or transforms
// in the checkpoint. A chapter retry restores the previous immutable array.
export function watchConduct(bus,record){
 const guard=(event,kind)=>bus.on(event,({enemy,pos,by,witnesses,lethal})=>{
  if(!enemy?.id||enemy.script||by&&by!=='player')return;
  if(enemy.reinf&&!enemy.streetPost&&kind!=='harm')return;
  const action=kind==='harm'?(witnesses?.length?(lethal?'execution':'injury'):'unseen'):kind;
  record({kind:action,id:enemy.id,post:!!enemy.streetPost},pos)
 });
 guard('enemy:questioned','question');
 guard('enemy:released','release');
 guard('enemy:prisonerHurt','harm');
 for(const [event,kind] of [['friendly:wounded','wound'],['friendly:aid','aid']])
  bus.on(event,({id,pos})=>{if(id)record({kind,id},pos)})
}

export function trackTripConduct(g){
 watchConduct(g.bus,entry=>{
  if(g.state!=='playing')return;
  const previous=g.stats.conduct||[];
  if(previous.length<96&&!previous.some(e=>e.kind===entry.kind&&e.id===entry.id))
   g.stats.conduct=[...previous,entry]
 })
}
