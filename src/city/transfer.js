// Shared wallet, inventory, casualties, mission receipts and clock. Only spatial
// data belongs to a layout. Never load old traffic coordinates into a new road.
export function transferLayout(s){
 if(!s?.checkpoint?.player||s.activities?.active)throw Error('Unsafe layout transfer');
 const cp=s.checkpoint,world=cp.extra.world,old=s.otherLayout||{};
 const cars=world.vehicles||[],life=s.life||{};
 const archive={cars,life,hijack:s.hijack,cameraOff:s.occupation?.cameraOff};
 const damage=new Map(cars.map(v=>[v.id,v]));
 world.vehicles=(old.cars||[]).map(v=>{
  const q=damage.get(v.id);
  return q?{...q,at:v.at,rot:v.rot,repark:v.repark,layout:v.layout}:v
 });
 // Cars in Old Town retain their location on the first transfer too.
 for(const v of cars){
  if(world.vehicles.some(c=>c.id===v.id))continue;
  if(v.at?.[2]>-170)world.vehicles.push(v);
  else world.vehicles.push({id:v.id,health:v.health,fire:v.fire,by:v.by,tyres:v.tyres,motor:v.motor,glass:v.glass,...(v.lamps?{lamps:v.lamps}:{}),repark:true})
 }
 const nextLife={...old.life,sent:life.sent,turretOff:life.turretOff,alert:0};
 // The same cargo cannot arrive a second time at a stale layout-specific stop.
 delete nextLife.transport;
 const posts=s.posts&&{...s.posts},passengers=life.transport?.manifest;
 if(Number.isInteger(posts?.stock)&&Array.isArray(passengers)&&passengers.length<=2&&
    life.traffic?.some(a=>a.id==='boulevard-truck'&&!a.captured&&a.health>0)){
  const ids=new Set(passengers.filter(q=>typeof q?.id==='string'&&(q.id.startsWith('post-')&&posts.men?.[q.id]?.hp===0||
    /^fort-(?:[a-z]+-[0-4]|barracks-[5-7])$/.test(q.id)&&s.forts?.[q.id.split('-')[1]]?.guards?.[q.id.slice(-1)]?.hp===0)).map(q=>q.id));
  posts.stock=Math.min(8,posts.stock+ids.size)
 }
 const prior=old.life?.traffic||[];
 nextLife.traffic=life.traffic?.map(a=>{
  const car=prior.find(v=>v.id===a.id);
  // Ownership is shared. Only the road position belongs to this layout.
  const next={...car,id:a.id,health:a.health,fire:a.fire};
  if(a.lamps)next.lamps=a.lamps;else delete next.lamps;
  delete next.captured;delete next.crew;
  if(a.captured===true)next.captured=true;
  if(a.crew){
   // A dismounted investigator cannot follow an old road into a new city.
   // Return only a living, attached crew member to an empty seat.
   const {away,...crew}=a.crew;
   // A surrendered inspector owns a street post in Full-scale. Archive
   // him like the driver. Neither materializes on Compact streets.
   if(away?.released&&away.custody)crew.away=away;
   else if(!next.captured&&a.health>0&&!away?.released&&[1,2].includes(away?.hp)){
    if(!crew.driver)crew.driver=away.hp;
    else if(!crew.second)crew.second=away.hp;
    crew.wait=0
   }
   next.crew=crew
  }
  return next
 });
 cp.player={...cp.player,pos:[-405,8.75,-179],yaw:.72,pitch:0,crouched:false};
 return {...s,posts,hijack:old.hijack,survey:!s.survey,otherLayout:archive,life:nextLife,
  occupation:{...s.occupation,cameraOff:!!old.cameraOff},time:Date.now()}
}
