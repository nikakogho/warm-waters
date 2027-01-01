// One checkpoint call borrows a solo patrol. It follows the reported lane,
// not the player through alleys. Only clear, fresh contact extends the chase.
export function gatePursuit(g,traffic,solos,supply,enter,gone,optic,mouth){
 const p=g.player,u=g.world.uptown;
 let call=null,unit=null,wait=0,lost=0,age=0,burst=0,fire=0,radio=0;
 function release(){
  if(unit){
   const a=unit.members[0];a.chasing=false;
   a.head.rotation.y=0;unit.passed=true
  }
  call=unit=null;optic?.reset()
 }
 function authorized(q){
  return g.mission.id==='stairs'&&g.story?.roaming&&!g.metro?.active&&!g.replayId&&
   !g.city.territories?.liberated(q.district)&&!g.city.resistance?.jammed?.(q.district)
 }
 g.bus.on('city:checkpointReport',({gate,side,plate})=>{
  const q=u.army.gates?.find(q=>q.id===gate);
  if(!q||!supply||!authorized(q)||plate!==g.city.occupation?.trackedPlate)return;
  // A second post can update the plate, never produce a second pursuer.
  call={q,side,plate};lost=age=0;
  if(!unit){
   const war=g.city.war;
   wait=g.city.forts?.offline?.('radio')||war?.active&&!war.works('tower',q.district)?10:0
  }
 });
 function lane(road,q,side){
  const {pts}=road,n=pts.length;
  let at=-1,best=16*16;
  for(let i=0;i<n;i++){
   const a=pts[i],dx=a.x-q.x,dz=a.z-q.z,d=dx*dx+dz*dz;
   if(d>=best)continue;
   const b=pts[(i+1)%n];
   if(((b.x-a.x)*q.dx+(b.z-a.z)*q.dz)*side<road.step*.45)continue;
   at=i;best=d
  }
  return at
 }
 function assign({q,side}){
  // Take a real car with a real driver if that lane is already patrolled.
  for(const o of solos){
   const a=o.members[0];
   if(o.state!=='out'||a.away||a.driverOut||a.wreck||a.captured||a.crew?.away||a.held||a.stop>0)continue;
   const i=lane(a.road,q,side);
   if(i>=0&&(i*a.road.step-a.s+a.road.length)%a.road.length<275)return o
  }
  // The cross-town road is already fitted to both lanes at every post.
  // Enter from cover, in the reported direction and clear of live traffic.
  const o=solos.find(o=>o.state==='away');
  if(!o)return;
  const {step,pts}=supply,n=pts.length;
  // A gate beside a turnaround can have no cover behind it. In that
  // case intercept from ahead instead of appearing in the rear mirror.
  for(const direction of [side,-side]){
   const at=lane(supply,q,direction);
   if(at<0)continue;
   for(let back=78;back<=360;back+=6){
    const i=(at-Math.round(back/step)+n)%n,x=pts[i];
    if(x.v<8||!gone(x,288))continue;
    if(traffic.some(a=>!a.away&&!a.captured&&a.mesh.position.distanceToSquared(x)<400)||
     g.vehicles.cars.some(a=>a.body.pos.distanceToSquared(x)<196))continue;
    enter(o,{road:supply,i,back:0,n});o.district=q.district;return o
   }
  }
 }
 function update(dt){
  if(!call)return;
  age+=dt;
  if(!authorized(call.q)||!g.city.occupation?.wanted||!p.alive||age>48||
     (p.tankSeat?'tank':g.vehicles.mine?.id)!==call.plate)return release();
  if(!unit){
   if((wait-=dt)>0)return;
   unit=assign(call);
   if(!unit)return release();
   const a=unit.members[0];a.chasing=true;lost=0;fire=.95;burst=radio=0;
   g.ui?.toast?.('Armoured patrol dispatched · Break sight or change vehicles','warn')
  }
  const a=unit.members[0],hull=a.mesh;
  if(a.wreck||a.away||a.captured||a.crew?.empty||a.crew?.away)return release();
  const target=optic.update(dt,!a.gunnerOut,hull.position,p,g.physics,g.city.steam);
  lost=optic.visible?0:lost+dt;
  if(lost>21||hull.position.distanceToSquared(p.pos)>450**2)return release();
  // The same optic and muzzle as the boulevard carrier, with a short
  // warning before its first burst. No firing through smoke or cover.
  const t=a.head,angle=target?Math.atan2(target.x-hull.position.x,target.z-hull.position.z)-hull.rotation.y:0;
  const delta=angle-t.rotation.y,error=Math.atan2(Math.sin(delta),Math.cos(delta));
  t.rotation.y+=Math.max(-2.5*dt,Math.min(error,2.5*dt));
  radio-=dt;
  if(!target||!optic.visible||Math.abs(error)>.22||p.hidden||(fire-=dt)>0)return;
  const from=t.localToWorld(mouth.clone()),eye=p.eye().clone();
  if(g.city.steam?.blocks?.(from,eye)||!g.physics.lineOfSight(from,eye)){fire=.25;return}
  if(radio<=0){radio=2.5;g.bus.emit('ai:sighting',{id:a.id,target:p.pos.toArray()})}
  const dir=eye.sub(from);
  dir.x+=Math.random()*1.6-.8;dir.y+=Math.random()-.85;dir.z+=Math.random()*1.6-.8;
  g.weapons.enemyFire(from,dir.normalize(),{type:'lmg',damage:12,enemy:{id:a.id,pos:hull.position}});
  burst=(burst+1)%3;fire=burst?.14:1.8
 }
 return {update,reset:release,hold:o=>o===unit}
}
