import {remainingHealth} from './troop-carrier.js';
import {doubleWatch} from './double-watch.js';
import {postDistrict} from './territories.js';
import {surveyPosts} from './survey-posts.js';
import {reliefContact} from './relief-contact.js';
import {Vector3} from 'three';

// Posts stay on the shoulders. A patrol visits the second point, then comes
// back to its partner. Yaw zero faces north, positive pi/2 faces west.
export const stations=[
 ['square',-321,-280,-1.5],
 ['square-foot',-326,-292,1.5,-364,-292],
 ['camera',-292,-353,2.3],
 ['camera-foot',-308,-356,0,-308,-319],
 ['parliament',-308,-407,-1.6],
 ['parliament-foot',-308,-418,0,-308,-446],
 ['park',-308,-517,-1.8],
 ['park-foot',-292,-510,Math.PI,-292,-476],
 ['hill',-411,-309,-1.6],
 ['hill-foot',-399,-317,Math.PI,-399,-267]
];
// Duty alternates after dark. Patrols each walk their own pavement, never
// teleport across a busy road or abandon an investigation to change shifts.
const relief=[[-353,-280],[-292,-324],[-308,-382],[-308,-485],[-411,-276]];
export function installPosts(g){
 const {ai,bus,world,player}=g;
 const point=(x,z)=>new Vector3(x,world.groundAt(x,z),z);
 const survey=world.uptown?.survey?surveyPosts(world.uptown.roads):null;
 const roster=(survey?.stations||stations).map(([name,x,z,yaw,u,v],i)=>{
  const pos=point(x,z);
  const beat=[u?point(u,v):point(...relief[i/2]),pos];
  return {id:'post-'+name,district:postDistrict(name),pos,yaw,type:name==='parliament'?'heavy':'rifleman',patrol:i%2?beat:[],relief:i%2?[]:beat}
 });
 // Campaign saves and district handovers reset the garrison. Keep a separate
 // roll here so these soldiers never enter a story checkpoint or respawn as
 // reinforcements stripped of their patrol routes and street recognition.
 let saved={},pending=[],timer=0;
 const placed=new Map(),waits={};
 let serial=0,stock=8,losses=0,interval=0,turnaround=0;
 // Mission guards stay owned by Last Dispatch. Only transport and supply
 // are shared, so completing the operation never creates a permanent post.
 const avenue=()=>g.city.chapters?.avenue;
 const owner=s=>s.fort?g.city.forts:avenue();
 let source,combined,field,local;
 function assignments(){
  const a=avenue();
  const extra=g.city.forts?.assignments;
  if(extra!==field){field=extra;source=null;local=extra?.length?roster.concat(extra):roster}
  if(!a?.running)return local||roster;
  if(source!==a.sites){
   source=a.sites;
   combined=source.flatMap((site,i)=>site.guards.map(s=>({...s,order:'dispatch-'+i,district:'rustaveli',drop:site.guards[0].pos}))).concat(local||roster)
  }
  return combined
 }
 const soldier=s=>s.order?ai.enemies.find(e=>e.id===s.id):placed.get(s.id);
 const absent=s=>(s.order?owner(s).health(s.id):saved[s.id]?.hp)===0;
 const station=s=>s.order||s.id.slice(5).replace(/-foot$/,'');
 const labels={square:'Freedom Square',camera:'Rustaveli',parliament:'Parliament',park:'Vera Park',hill:'Mtatsminda'};
 const entry=id=>id&&assignments().find(s=>s.id===id);
 const label=s=>s.fort?g.city.forts.sites.find(q=>q.id===s.fort)?.label||s.fort:s.order?'Last Dispatch':labels[station(s)];
 const relieved=s=>s.fort?g.city.forts.has(s.fort):!s.order&&(g.city.war?.active?!g.city.war.holds(s.pos,s.district):g.city.territories?.liberated(s.district));
 // new men come as long as the army has a reserve in that district (war.js)
 const cutOff=s=>!!g.city.war?.active&&!g.city.war.works('reserve',s.district);
 const watch=doubleWatch(g,{entry,assignments,station,soldier,absent,relieved,label});
 const transport=()=>g.city.life?.transport;
 const contact=reliefContact(g);
 function delivery(){
  const t=transport(),s=entry(t?.manifest?.[0]?.id);
  if(!s||t.truck.captured||t.destroyed)return null;
  const {x,z}=t.truck.mesh.position,drop=t.drop||s.drop||s.pos;
  return {x,z,dropX:drop.x,dropZ:drop.z,label:label(s)+' · Replacement truck',district:s.district,count:t.manifest.length,id:serial}
 }
 function notify(event,info){
  bus.emit('city:'+event,info);g.city.requestSave?.()
 }
 // A lost rider is already debited from stock when the truck departed.
 // Keep the missing post vacant. Do not mark the surviving truck destroyed.
 bus.on('city:riderDown',({id,truck})=>{
  const t=transport();
  if(!t||truck!==t.truck)return;
  losses++;watch.lost([{id}]);
  if(!t.manifest.length)turnaround=30
 });
 function supply(dt){
  const t=transport();
  if(!t||t.truck.captured)return;
  if(t.destroyed){
   if(t.manifest.length){
    const lost=t.manifest.map(q=>({...q}));
    losses+=lost.length;t.cancel();
    const destination=watch.lost(lost);
    notify('reliefLost',{serial,lost});
    g.ui?.toast?.('Replacement truck destroyed · '+lost.length+' aboard'+(destination?' · '+destination:''),'warn')
   }
   return
  }
  if(t.manifest.length){
   contact.update(dt);
   const q=t.manifest[0],s=entry(q.id);
   if(!s||relieved(s)||s.type!==q.type||soldier(s)){
    stock=Math.min(8,stock+t.manifest.length);t.cancel();turnaround=30;g.city.requestSave?.();return
   }
   if(!t.arrived||(interval-=dt)>0)return;
   const e=s.fort&&g.city.forts.unload?g.city.forts.unload(s,t.truck):ai.deployPost(s,t.truck);
   if(!e)return;
   if(q.wounds)e.health=Math.max(1,Math.round(e.health*remainingHealth(q)));
   if(s.order){if(s.fort)e.fortGuard=s.fort;else e.dispatchGuard=true;owner(s).casualty(s.id,e.health)}
   else placed.set(s.id,e);
   const scout=contact.scout(e);
   g.player.seatedTags?.leave(t.truck,q,e.actor);
   t.release(q.id);interval=scout?3.4:1.2;
   if(!t.manifest.length)turnaround=30;
   notify('reliefLanded',{serial,id:s.id,type:s.type,pos:e.pos.clone(),scout});
   return
  }
  if(turnaround>0){turnaround=Math.max(0,turnaround-dt);return}
  if(g.city.forts?.offline?.('depot')||t.truck.driverOut||!stock||g.mission.id!=='stairs'||!g.story?.roaming||g.city.occupation?.wanted)return;
  const list=assignments();
  for(const s of list){
   const e=soldier(s);
   if((e?e.alive||e.yielded:!absent(s))||relieved(s)||cutOff(s))continue;
   // Road and station geometry are immutable through this city's lifetime.
   // All guards on one mission site use the same roadhead, including
   // the two assignments just beyond the avenue's northern turnaround.
   s.serviceable??=t.canReach(s.drop||s.pos);
   if(!s.serviceable)continue;
   if(player.pos.distanceToSquared(s.pos)<125**2){waits[s.id]=0;continue}
   waits[s.id]=(waits[s.id]||0)+dt;
   if(waits[s.id]<40||player.pos.distanceToSquared(t.truck.mesh.position)<85**2)continue;
   const party=[];
   for(const seat of list){
    if(party.length>=(g.city.forts?.offline?.('barracks')?1:2)||party.length>=stock)break;
    if(station(seat)!==station(s))continue;
    const prior=soldier(seat);
    if(player.pos.distanceToSquared(seat.pos)<125**2||
       (prior?!ai.retirePost(prior):!absent(seat)))continue;
    if(seat.order)owner(seat).casualty(seat.id,0);
    else{placed.delete(seat.id);saved[seat.id]={hp:0}}
    party.push({id:seat.id,type:seat.type})
   }
   if(!party.length||!t.dispatch(s.drop||s.pos,party))continue;
   serial++;stock-=party.length;interval=0;
   for(const q of party)waits[q.id]=0;
   notify('reliefSent',{serial,manifest:party.map(q=>({...q})),district:s.district});
   break
  }
 }
 function snapshot(){
  const men={...saved};
  for(const [id,e] of placed){
   const report=contact.report(e);
   men[id]={hp:e.alive?e.health:0,tagged:e.alive&&e.tagged,armor:e.armor,...(report?{report}:{}),
    at:e.alive&&(e.state==='return'||report)?(e.egress?.at||e.pos).toArray():undefined}
  }
  return {men,serial,stock,losses,...(watch.snapshot()?{vacancy:watch.snapshot()}:{}),turnaround,waits:{...waits},survey:!!survey,
   ...(transport()?.manifest.length?{contact:contact.snapshot(),interval:Math.max(0,interval)}:{})}
 }
 function reset(){
  watch.reset();saved=snapshot().men;placed.clear();timer=0;
  pending=roster.filter(s=>saved[s.id]?.hp!==0).map(s=>({s,wait:false}))
 }
 bus.on('reset',reset);
 bus.on('city:brandish',({observer,pos})=>ai.challengePost(observer,pos));
 bus.on('enemy:killed',({enemy})=>{if(enemy?.streetPost)g.city.requestSave?.()});
 const sight=new Vector3();
 function rotate(){
  const hour=g.city.weather?.hour;
  if(!Number.isFinite(hour)||g.city.occupation?.wanted||g.city.occupation?.inspection?.active)return;
  for(const [i,s] of roster.entries()){
   const e=placed.get(s.id);
   if(!e?.alive)continue;
   // A patrol in sight, identified with binoculars or still responding
   // finishes its shift. Offscreen relief must never count as a kill.
   if(relieved(s)){
    if(!e.tagged&&player.pos.distanceToSquared(e.pos)>110**2&&
       !g.physics.lineOfSight(player.eye(),sight.copy(e.pos).setY(e.pos.y+1.65))&&ai.withdrawPost(e)){
     placed.delete(s.id);
     bus.emit('city:postWithdrawn',{id:e.id,district:s.district})
    }
    continue
   }
   if(watch.owns(e))continue;
   const offset=Math.floor(i/2)*.2;
   const night=hour>=19+offset||hour<5+offset;
   if(night===!!e.nightWatch)continue;
   if(ai.rotatePost(e,night?s.relief:s.patrol)){
    e.nightWatch=night;
    bus.emit('city:shift',{id:e.id,night})
   }
  }
 }
 function update(dt){
  if(dt<=0)return;
  if(transport()?.manifest.length)supply(dt);
  if((timer-=dt)>0)return;
  timer=1;
  if(pending.length)pending=pending.filter(entry=>{
   const {s}=entry;
   if(relieved(s))return false;
   const f=saved[s.id]?.at;
   const point=Array.isArray(f)&&f.length===3&&f.every(Number.isFinite)?new Vector3(...f):null;
   const at=point&&point.distanceTo(s.pos)<90?point:null;
   // A returning guard can be a whole block away from his post. Check
   // the place where he'll appear, including when waiting for cover.
   const spawn=at||s.pos,d=player.pos.distanceTo(spawn);
   if(d<15){entry.wait=true;return true}
   if(entry.wait&&d<150&&g.physics.lineOfSight(player.eye(),spawn.clone().setY(spawn.y+1.6)))return true;
   const e=ai.placePost(s,at);
   if(!e)return true;
   placed.set(s.id,e);
   const q=saved[s.id];
   if(q?.report)contact.resume(e,q.report);
   if(Number.isFinite(q?.hp)&&q.hp>0)e.health=Math.min(e.maxHealth,q.hp);
   if(Number.isFinite(q?.armor))e.armor=Math.max(0,Math.min(e.armor,q.armor));
   if(q?.tagged){e.tagged=true;player.tagged.push(e);e.actor.highlight?.(true)}
   return false
  });
  watch.update();rotate();
  if(!transport()?.manifest.length)supply(1)
 }
 return {update,snapshot,delivery,approaches:survey?.approaches,restore(s){
  watch.restore(s?.vacancy);placed.clear();saved={...s?.men};
  turnaround=Math.max(0,Math.min(30,Number(s?.turnaround)||0));
  interval=Math.min(3.4,Math.max(0,Number(s?.interval)||0));
  contact.restore(s?.survey===!!survey?s.contact:null);
  serial=Number.isSafeInteger(s?.serial)?s.serial:0;
  losses=Number.isSafeInteger(s?.losses)?s.losses:0;
  stock=Number.isInteger(s?.stock)?Math.max(0,Math.min(8,s.stock)):8;
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   const key='dispatch-'+i+'-'+j;
   waits[key]=Math.max(0,Math.min(40,Number(s?.waits?.[key])||0))
  }
  for(const q of roster){
   waits[q.id]=Math.max(0,Math.min(40,Number(s?.waits?.[q.id])||0));
   if(s?.survey!==!!survey&&saved[q.id]?.at)saved[q.id]={...saved[q.id],at:undefined,report:undefined}
  }
  reset()
 }}
}
