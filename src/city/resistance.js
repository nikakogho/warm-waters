import {hearCourier} from './courier-look.js';
import {crossfire} from './crossfire.js';
import {roadTrap} from './ambush.js';
import {Vector3} from 'three';
import {districtAt} from './occupation.js';
import {postDistrict} from './territories.js';

// Two dispatch bags, six neighbourhoods. A bag has to cross one edge at a
// time. It never needs a character rig or an AI path request on that trip.
const names={baths:'Abanotubani',stairs:'Sololaki',liberty:'Freedom Square',rustaveli:'Rustaveli',vera:'Vera Park',mast:'Mtatsminda'};
const districts=Object.keys(names);
const roads={baths:['stairs'],stairs:['baths','liberty'],liberty:['stairs','rustaveli','mast'],rustaveli:['liberty','vera'],vera:['rustaveli'],mast:['liberty']};
const paths={};
for(const start of districts){
 const queue=[start],at=paths[start]={[start]:{next:start,d:0}};
 for(const id of queue)for(const dest of roads[id])if(!at[dest]){
  at[dest]={next:id===start?dest:at[id].next,d:at[id].d+1};
  queue.push(dest)
 }
}
const valid=id=>Object.hasOwn(names,id);
const clipped=(n,max,fallback=0)=>Number.isFinite(n)?Math.max(0,Math.min(max,n)):fallback;
const STOCK_LIMIT=3;
const units=(n,fallback=0)=>Math.floor(clipped(n,STOCK_LIMIT,fallback));
const fresh=()=>[{at:'liberty',to:null,note:false,kit:true,rest:16},{at:'stairs',to:null,note:false,kit:true,rest:10}];
const HOLD=25,JAM=45;
export function installResistance(g){
 const {city:c,bus,player:p}=g;
 const survey=!!g.world.uptown?.survey;
 const active=()=>g.mission.id==='stairs'&&g.story?.roaming&&!c.chapters?.inside&&!g.metro?.active;
 const district=pos=>districtAt(pos,survey);
 const blocks={};
 let bags,serial,hold,second,contactIn,local,prisonIn,watch;
 const seen={};
 // Luka used to carry messages in his bassoon case. The first use of a
 // fresh strip can leave him a repairable frame. The original courier stays
 // on the block to take delivery. An abort never leaves a second kit.
 let pickup;
 const luka=()=>survey&&c.progression?.claimed?.('baths:rescue:c1');
 const waiting=b=>pickup&&bags[pickup.bag]===b;
 function finish(recovered,line){
  const {id,bag}=pickup;
  pickup=null;trap.salvage(null);
  if(recovered){bags[bag].kit=true;bags[bag].patched=true}
  announce('salvage',id,line)
 }
 function collect(){
  if(!pickup)return;
  const q=pickup;
  if(!q.left){if(!trap.active)pickup=null;return}
  const t=c.life?.transport?.truck,point=t?.road?.pts[q.index];
  if(!point||q.serial!==serial||!luka()){pickup=null;return}
  if(pressure(q.id)||t.wreck||--q.left<=0)return finish(false,'Luka left the case. Too risky.');
  // Check once per crew tick, only for the brief roadside handoff.
  const close=pos=>pos&&point.distanceToSquared(pos)<18**2;
  const escort=c.life.traffic?.[0];
  if(!t.captured&&close(t.mesh.position)||!escort?.captured&&close(escort?.mesh.position)||
     g.ai?.enemies?.some(e=>e.alive&&!e.held&&!e.yielded&&!e.asleep&&close(e.pos)))q.clear=0;
  else if(++q.clear===4)finish(true,'Luka got the frame back. One more use in it.')
 }
 bus.on('explosion',({pos,radius})=>{
  if(!pickup?.left||!pos)return;
  const point=c.life?.transport?.truck?.road?.pts[pickup.index];
  if(point&&point.distanceToSquared(pos)<radius**2)finish(false,'Blast ruined the frame. Luka got clear.')
 });
 const announce=(kind,id,line,pos)=>{
  if(kind==='abort')pickup=null;
  if(kind==='snag'&&pickup){
   if(c.life.transport.truck.wreck)pickup=null;
   else{pickup.left=45;trap.salvage(pickup.index);line+=' Give Luka a clear lane.'}
  }
  bus.emit('city:resistance',{kind,district:id,pos,text:names[id]+' · '+line,seconds:kind==='jam'?JAM:kind==='halt'?HOLD:undefined});
  c.requestSave?.()
 };
 const support=crossfire(g);
 const trap=roadTrap(g,district,announce);
 const pressure=id=>blocks[id].pressure;
 const delivery=()=>c.posts?.delivery?.();
 const sites=()=>c.forts?.sites||[];
 const jammed=id=>valid(id)&&blocks[id].jam>0;
 const target=id=>!c.forts?.offline?.('radio')&&sites().find(s=>s.district===id&&!s.captured&&!s.sabotaged&&!s.muted);
 const safe=id=>c.territories?.liberated?.(id)||sites().some(s=>s.district===id&&s.captured);
 const operative=id=>bags.find(b=>b.at===id&&!b.to);
 const report=id=>{
  if(!valid(id))return null;
  const a=blocks[id];
  return {district:id,tools:a.tools,intel:a.intel,pressure:a.pressure,crews:bags.filter(b=>!b.to&&b.at===id).length,jammed:a.jam>0}
 };
 // A cache supplies the local stores. The normal crew still needs intel,
 // a usable target and a lull in the search before spending anything.
 const canSupply=id=>survey&&active()&&valid(id)&&blocks[id].tools<STOCK_LIMIT;
 function supply(id){
  if(!canSupply(id))return false;
  blocks[id].tools++;return true
 }
 function signal(id,intel=1,tools=0){
  if(!active()||!valid(id))return;
  const a=blocks[id];a.intel=units(a.intel+intel);a.tools=units(a.tools+tools)
 }
 // A print run yields two copies. If the local cell already knows the
 // schedule, send remaining copies to the closest cells with capacity.
 const canPrint=()=>districts.reduce((n,id)=>n+STOCK_LIMIT-blocks[id].intel,0)>=2;
 bus.on('city:press',({choice,district:id})=>{
  if(choice!=='schedule'||!valid(id)||!canPrint())return;
  let left=2;
  for(const key of districts.slice().sort((a,b)=>paths[id][a].d-paths[id][b].d)){
   const n=Math.min(left,STOCK_LIMIT-blocks[key].intel);
   signal(key,n);left-=n;
   if(!left)break
  }
 });
 bus.on('city:fortSabotaged',e=>signal(e.district,1,1));
 bus.on('city:fortCaptured',e=>{
  signal(e.district,1,2);
  if(e.id==='prison')for(const id of districts)signal(id)
 });
 bus.on('city:control',e=>{if(e.state==='liberated')signal(e.id,0,2)});
 bus.on('city:relay',e=>signal(['liberty','rustaveli','vera','mast'][e.station],2));
 bus.on('enemy:questioned',()=>signal(district(p.pos),2));
 bus.on('enemy:killed',({enemy})=>{
  if(enemy?.id?.startsWith('post-'))signal(postDistrict(enemy.id))
 });
 bus.on('city:shift',e=>{
  // A changing watch reveals the timetable to neighbours. Only a single
  // report per post, irrespective of the number of men on that beat.
  if(e.id?.startsWith('post-')&&!e.id.endsWith('-foot'))signal(postDistrict(e.id))
 });
 bus.on('city:postWithdrawn',e=>signal(e.district,0,1));
 bus.on('city:reliefSent',e=>signal(e.district));
 bus.on('city:parcelRescued',e=>signal(e.district,0,1));
 bus.on('city:papersHeard',e=>signal(e.district));
 bus.on('city:truckWitness',({district:id,serial:n})=>{
  if(!active()||!valid(id)||!Number.isSafeInteger(n)||seen[id]===n||delivery()?.id!==n)return;
  seen[id]=n;signal(id)
 });
 bus.on('city:reliefLanded',e=>{
  if(!active())return;
  const id=postDistrict(e.id)||district(e.pos);
  blocks[id].pressure=Math.max(blocks[id].pressure,35)
 });
 bus.on('city:convoyDown',({pos})=>{if(pos)signal(district(pos),1,2)});
 bus.on('city:heat',({level,district:id})=>{
  if(!active()||!valid(id)||level<3)return;
  const a=blocks[id],raided=level>=4&&a.pressure<80;
  a.pressure=Math.max(a.pressure,level*24);
  if(raided&&(a.tools||a.jam)){
   a.tools=Math.max(0,a.tools-1);a.jam=0;
   announce('search',id,'House searches. Our radio team went quiet.')
  }
 });
 // Contacts reuse a visible local from the pedestrian pool. No new actor or
 // path. A search, frightened contact or departing courier cancels the offer.
 const point=new Vector3();
 // The same examiners can still hear a civilian just released. Use the
 // walker's existing post-stop pause, ending early as soon as they separate.
 function detained(w){
  if(w.held)return true;
  if(!w.inspectors)return false;
  const pos=w.actors[0]?.root.position;
  if(w.cool>0&&g.time<w.inspectors.until&&pos&&g.ai.enemies.some(e=>e.alive&&!e.yielded&&!e.tied&&
    w.inspectors.ids.includes(e.id)&&e.pos.distanceToSquared(pos)<9))return true;
  w.inspectors=null;
  return false
 }
 function available(){
  return local&&!detained(local)&&!local.fear&&!local.shaken&&local.actors[0]?.root.visible&&p.mode==='walk'&&g.weapons?.holstered&&
   g.ai?.alert==='calm'&&!c.occupation?.wanted&&active()&&contactIn<=0&&!!operative(local.district)
 }
 function offers(){
  p.addInteractable?.({kind:'talk',id:'street-contact',text:'Pass patrol sightings to a courier',once:false,
   radius:2.2,hold:.45,low:true,pos:point,enabled:available,onUse(){
    if(!available())return;
    const id=local.district;
    signal(id,2);contactIn=90;
    hearCourier(local);
    const stocked=operative(id)?.kit||blocks[id].tools>0;
    const lead=!stocked&&c.caches?.markSupply?.(id);
    const line=lead?'I marked a cache on your map. Leave the kit for us at '+lead+'.':
      !target(id)?'I’ll pass this on at the next stop.':stocked?'I have the radio. Give me a minute.':'I need a battery. I’ll send word.';
    g.ui?.subtitle?.('Courier',line,4);
    c.requestSave?.()
   }})
 }
 bus.on('reset',offers);
 function meet(){
  local=null;
  if(contactIn>0||!survey||!g.weapons?.holstered||!c.life?.walkers)return;
  const id=district(p.pos);
  if(!operative(id)||blocks[id].pressure||blocks[id].intel>=3)return;
  let best=3**2;
  for(const w of c.life.walkers){
   if(w.district!==id||w.fear||w.shaken||!w.actors?.length)continue;
   const root=w.actors[0].root,d=root.position.distanceToSquared(p.pos);
   if(d<best&&root.visible&&!detained(w)){best=d;local=w;point.copy(root.position)}
  }
 }
 function use(b,a){
  b.kit=false;b.rest=22;
  a.intel--;a.cool=180
 }
 // A request raises the priority of one route. Couriers still finish
 // their current edge and spend real kits, leads and district cooldowns.
 let order,preferred;
 function canRequest(d){
  const t=c.life?.transport;
  return survey&&active()&&g.state==='playing'&&p.alive&&p.binoculars&&!p.tagTarget&&p.mode==='walk'&&
   !c.funicular?.active&&!c.chapters?.kitchen?.running&&Number.isSafeInteger(d?.id)&&
   serial!==d.id&&order?.id!==d.id&&d.count>0&&t?.eta>12&&!t.arrived&&!t.destroyed&&
   !t.truck.captured&&!t.truck.driverOut&&!t.truck.wreck&&t.manifest?.length>0
 }
 function request(id){
  const d=delivery();
  if(d?.id!==id||!canRequest(d))return;
  order={id,left:60};
  g.ui?.toast?.('Request sent · Couriers will watch the route for 60 s');
  c.requestSave?.()
 }
 function direct(load){
  preferred=null;
  if(!survey||!order?.left||order.id!==load?.id||serial===load.id)return;
  const t=c.life.transport,r=t.truck.road;
  if(t.eta<=12||t.truck.driverOut)return;
  // One district hop costs twenty seconds. Look at the actual route,
  // stopping short of the last approach where an intercept is impossible.
  const lead=Math.min(20,t.eta-12)*Math.max(0,t.truck.speed||0);
  const ahead=r?.pts[Math.round((t.truck.s+lead)/r.step)%r.pts.length];
  const id=district(ahead||load),q=blocks[id];
  if(q.cool||q.pressure)return;
  // Don't redirect a second runner just because the first one is travelling.
  if(bags[order.bag]?.to)return;
  const bag=bags.find(b=>!b.to&&b.kit&&b.at===id)||
   bags.find(b=>!b.to&&b.kit&&!blocks[b.at].pressure);
  if(bag){order.bag=bags.indexOf(bag);preferred={bag,id}}
 }
 function work(b,load){
  const id=b.at,a=blocks[id];
  if(b.to){
   if(--b.rest<=0){
    b.at=b.to;b.to=null;b.rest=12
   }
   return
  }
  if(waiting(b)){if(b.rest>0)b.rest--;return}
  if(!a.pressure&&!b.kit&&a.tools){a.tools--;b.kit=true;delete b.patched}
  // A street contact can be useful even after the local installation falls.
  // Move a spare lead in the bag, one copy only. A different cell with the
  // equipment can act on it after delivery.
  const localLoad=load&&serial!==load.id&&(load.district===id||district(load)===id);
  const localSite=target(id);
  if(!a.pressure){
   if(b.note&&!a.intel&&!a.cool&&(localSite||localLoad)){b.note=false;a.intel++}
   else if(!b.note&&a.intel&&!localLoad&&(!localSite||a.intel>1)){
    b.note=true;a.intel--
   }
  }
  const truck=c.life?.transport?.truck;
  if(!a.pressure&&!a.cool&&b.kit&&a.intel){
   // A timetable is a reason to watch the road, not proof that a truck is
   // there. Wait up to 20 s for a second source while the wheels keep moving.
   // A physical trap needs a local sighting of this very assignment.
   if(load&&load.id!==serial&&district(load)===id&&truck&&!truck.driverOut&&c.life.transport.eta>12){
    if(survey&&seen[id]!==load.id){
     if(!watch)watch={id,serial:load.id,left:20};
     if(watch.left>0&&c.life.transport.eta>18)return
    }
    if(!survey||a.intel>=2){
     serial=load.id;watch=null;pickup=null;
     const physical=survey&&seen[id]===serial&&trap.start(load,id);
     if(physical&&luka()&&!b.patched){
      pickup={bag:bags.indexOf(b),serial,id,index:trap.snapshot().index,left:0,clear:0}
     }
     use(b,a);
     if(survey)a.intel--;
     if(physical)return;
     hold=HOLD;
     truck.stop=Math.max(truck.stop||0,hold);
     announce('halt',id,'False orders. Relief truck marked on M for '+HOLD+' s.');return
    }
   }
   const fort=preferred?.bag===b?null:localSite;
   if(fort&&(!load||load.district!==id)&&b.rest<=0){
    a.jam=JAM;use(b,a);
    announce('jam',id,fort.label+' radio jammed for '+JAM+' s.');return
   }
  }
  if(b.rest>0){b.rest--;return}
  if(preferred?.bag===b&&preferred.id===id)return;
  // Each chooses for itself. A bag en route makes a second trip to the
  // same place less attractive. Search pressure costs both time and stock.
  let best=0,goal;
  for(const dest of districts){
   if(dest===id)continue;
   const q=blocks[dest],route=paths[id][dest];
   const busy=bags.some(other=>other!==b&&(other.to||other.at)===dest);
   const opportunity=load&&serial!==load.id&&(load.district===dest||district(load)===dest);
   const live=target(dest);
   let value=b.kit?(q.cool?0:opportunity?12:live?3+q.intel*3:0):q.tools?8+q.tools:0;
   if(b.note&&!q.intel&&!q.cool&&(opportunity||live)){
    // A runner without a radio seeks a partner who has one.
    if(!b.kit&&operative(dest)?.kit)value+=13;
    else if(b.kit)value+=4
   }
   if(preferred?.bag===b&&preferred.id===dest)value+=16;
   value-=route.d*1.5+(busy?5:0)+(q.pressure?10:0)+(blocks[route.next].pressure?4:0);
   if(value>best){best=value;goal=dest}
  }
  if(goal){
   b.to=paths[id][goal].next;b.rest=20+(a.pressure?18:0)
  }else b.rest=8
 }
 function tick(){
  const load=delivery();
  if(watch){
   if(load?.id!==watch.serial||district(load)!==watch.id)watch=null;
   else if(watch.left>0)watch.left--
  }
  if(trap.active&&load?.id!==serial)trap.restore(null,serial);
  // Freed clerks pass along a fresh schedule. Send to the most poorly
  // informed crew with a live target, one district per delivery.
  if(c.forts?.has?.('prison')&&--prisonIn<=0){
   prisonIn=105;
   let best=-1,choice;
   for(const id of districts){
    const a=blocks[id];
    if(a.pressure||a.intel>=3||!target(id)&&load?.district!==id)continue;
    const score=(load?.district===id?8:0)+(operative(id)?.kit?2:0)+3-a.intel;
    if(score>best){best=score;choice=id}
   }
   if(choice)signal(choice)
  }
  if(hold>0){
   if(load?.id!==serial)hold=0;
   else if(--hold>0){
    const truck=c.life?.transport?.truck;
    if(truck)truck.stop=Math.max(truck.stop||0,hold)
   }
  }
  contactIn=Math.max(0,contactIn-1);
  for(const id of districts){
   const a=blocks[id];
   for(const key of ['pressure','jam','cool'])if(a[key]>0)a[key]--;
   if(!a.pressure&&a.tools<2&&safe(id)&&--a.refill<=0){
    a.refill=120;a.tools++
   }
  }
  collect();
  direct(load);
  for(const b of bags)work(b,load);
  meet()
 }
 function locations(){
  const out=trap.active?[trap.marker()]:[];
  if(pickup?.left){
   const q=pickup,pos=c.life.transport.truck.road.pts[q.index];
   out.push({x:pos.x,z:pos.z,id:'trap-'+q.serial,district:q.id,label:'Luka’s case',
    summary:'Keep the lane clear for four seconds. Avoid blasts · '+q.left+' s left'})
  }
  if(hold>0){
   const q=delivery();
   if(q?.id===serial)out.push({x:q.x,z:q.z,id:'halt-'+serial,district:district(q),label:'Relief truck',summary:'False stop order · '+hold+' s left · '+q.count+' aboard'})
  }
  for(const s of sites())if(!s.captured&&!s.sabotaged&&jammed(s.district)){
   out.push({id:'jam-'+s.id,district:s.district,x:s.x,z:s.z,label:s.label,summary:'Radio jammed · '+blocks[s.district].jam+' s left'})
  }
  return out
 }
 function update(dt){
  if(!(dt>0))return;
  if(order?.left)order.left=Math.max(0,order.left-dt);
  support.update(dt,active());
  if(trap.active)trap.update(dt,pressure,active());
  if(!active()){
   // The real truck is still moving upstairs. Never reissue an expired stop
   // when the player leaves the shelter or a train.
   pickup=null;trap.salvage(null);local=null;hold=Math.max(0,hold-dt);return
  }
  if(local){
   if(!available())local=null;
   else point.copy(local.actors[0].root.position)
  }
  second+=dt;
  if(second<1)return;
  // Fixed-step budget. The renderer normally supplies < 1/30 s.
  let budget=5;
  while(second>=1&&budget--){second--;tick()}
  second%=1;
  trap.salvage(pickup?.left?pickup.index:null);
  if(c.pin?.incident!==undefined){
   const q=locations().find(l=>l.id===c.pin.incident);
   if(!q){c.pin=null;c.footpath=null}
   else{c.pin.x=q.x;c.pin.z=q.z;if(q.id.startsWith('trap-'))c.pin.label=q.label}
  }
 }
 function snapshot(){
  return {pickup:pickup?{...pickup}:undefined,order:order?{...order}:undefined,watch:watch?{...watch}:undefined,trap:trap.snapshot(),seen:{...seen},bags:bags.map(b=>({...b})),blocks:Object.fromEntries(districts.map(id=>[id,{...blocks[id]}])),serial,hold,second,contactIn,prisonIn}
 }
 function restore(s){
  support.reset();
  local=null;serial=Number.isSafeInteger(s?.serial)?s.serial:null;
  hold=clipped(s?.hold,HOLD);second=clipped(s?.second,1);contactIn=clipped(s?.contactIn,90);prisonIn=clipped(s?.prisonIn,105,105);
  bags=fresh().map((init,i)=>{
   const b=s?.bags?.[i];
   if(!valid(b?.at))return init;
   return {at:b.at,to:roads[b.at].includes(b.to)?b.to:null,kit:b.kit===true,...(b.patched===true?{patched:true}:{}),note:b.note===true,rest:clipped(b.rest,40)}
  });
  for(const id of districts){
   if(Number.isSafeInteger(s?.seen?.[id]))seen[id]=s.seen[id];else delete seen[id];
   const a=s?.blocks?.[id];
   blocks[id]={intel:units(a?.intel),tools:units(a?.tools,id==='stairs'?1:0),
    pressure:clipped(a?.pressure,120),cool:clipped(a?.cool,180),jam:clipped(a?.jam,JAM),refill:clipped(a?.refill,120,90)}
  }
  preferred=null;
  order=Number.isSafeInteger(s?.order?.id)?{id:s.order.id,left:clipped(s.order.left,60)}:null;
  if(order&&[0,1].includes(s.order.bag))order.bag=s.order.bag;
  const w=s?.watch;
  watch=valid(w?.id)&&Number.isSafeInteger(w.serial)&&w.serial!==serial?
   {id:w.id,serial:w.serial,left:clipped(w.left,20)}:null;
  trap.restore(s?.trap,serial);
  pickup=null;
  const q=s?.pickup,b=bags[q?.bag],point=c.life?.transport?.truck?.road?.pts?.[q?.index];
  if(q&&luka()&&Number.isSafeInteger(serial)&&q.serial===serial&&[0,1].includes(q.bag)&&
     b.at===q.id&&!b.to&&!b.kit&&!b.patched&&Number.isInteger(q.index)&&point&&district(point)===q.id&&
     Number.isInteger(q.left)&&q.left>=0&&q.left<=45&&Number.isInteger(q.clear)&&q.clear>=0&&q.clear<4&&
     (q.left?!trap.active:trap.active&&trap.snapshot().index===q.index))pickup={...q}
  if(pickup?.left)trap.salvage(pickup.index)
 }
 restore();
 return {support,get spikes(){return trap.active},update,report,jammed,request,canRequest,canSupply,supply,canPrint,snapshot,restore,get locations(){return locations()}}
}
