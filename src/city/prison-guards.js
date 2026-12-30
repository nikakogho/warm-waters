// Street posts, never mission enemies. Two high watches cover the main gate
// and rear wall. Time the west patrol for a gap along the service entrance.
import {yawTo} from '../ai/types.js';
import {halt} from '../ai/move.js';

const PLACE=185,LEAVE=225,REPORT=3.5;
export function prisonDetail(s,presence=1){
 const men=[];
 function add(role,x,z,toX,toZ,type='rifleman',walk=true){
  const tower=type==='sniper',pos=s.at(x,z,tower?5:0),look=s.at(toX,toZ);
  men.push({id:'prison-'+s.id+'-'+role,type,pos,yaw:yawTo(pos,look),patrol:walk?[pos,look]:[]})
 }
 add('front',26,25,4,20,'sniper',false);
 add('rear',-26,-25,12,-24,'sniper',false);
 add('gate',3,27,2,35,'rifleman',false);
 add('service',-22,-17,-22,19);
 add('yard',18,6,-11,6);
 add('north',20,-24,-20,-24);
 add('hall',10,-12,-13,-12);
 if(presence>1.25)add('heavy',21,0,21,20,'heavy');
 return men
}

const alive=e=>!!e?.alive&&!e.yielded;
const able=e=>alive(e)&&!e.held&&!e.disarmed&&!e.asleep;
export function prisonGuards(g,sites,over,raise,muted=()=>false){
 const {ai,player:p}=g,placed=new Map(),saved=new Map(),reports=new Map(),called=new Set();
 const bySite=new Map(sites.map(s=>[s.id,s]));
 const roster=sites.flatMap(s=>{
  s.men=prisonDetail(s,g.difficulty?.presence);
  return s.men.map(m=>({...m,site:s}))
 });
 const byId=new Map(roster.map(m=>[m.id,m]));
 let first=true,poll=0,active=false;
 const near=s=>(p.pos.x-s.x)**2+(p.pos.z-s.z)**2<100**2;
 function record(e){
  if(!alive(e))saved.set(e.id,{hp:0,fatal:e.state==='dead'});
  else if(e.health<e.maxHealth||e.type==='heavy')saved.set(e.id,{hp:e.health,armor:e.armor});
  else saved.delete(e.id)
 }
 function man(id){
  const enemy=placed.get(id);
  return {alive:alive(enemy),enemy:enemy||null,fallen:enemy?!alive(enemy):saved.get(id)?.hp===0}
 }
 const fatal=s=>s.men.some(m=>saved.get(m.id)?.fatal===true);
 const cleared=s=>s.men.every(m=>man(m.id).fallen);
 const alerted=s=>called.has(s)||reports.has(s)||s.men.some(m=>{
  const e=placed.get(m.id);return able(e)&&(e.state==='combat'||e.state==='alarm')
 });
 function restricted(id,pos){
  const s=bySite.get(id);
  return !!(active&&s&&!over(s)&&Math.abs(pos.y-s.y)<14&&s.inside(pos.x,pos.z))
 }
 function challenge(s,pos){
  if(!active||over(s))return;
  // Ringing the yard bell supplies a search location, not a sighting.
  let best=Infinity,who;
  for(const m of s.men){
   const e=placed.get(m.id);
   if(!able(e)||e.state==='combat'||e.type==='sniper')continue;
   const d=e.pos.distanceToSquared(pos);
   if(d<best){best=d;who=e}
  }
  if(who)ai.challengePost(who.id,pos)
 }
 function call(s,e){
  reports.set(s,{e,left:REPORT});
  g.ui?.toast?.('Prison guard calling for help','warn')
 }
 g.bus.on('ai:sighting',({enemyId})=>{
  const s=byId.get(enemyId)?.site,e=placed.get(enemyId);
  if(active&&s&&able(e)&&!over(s)&&!muted(s)&&!called.has(s)&&!reports.has(s))call(s,e)
 });
 function radio(dt){
  for(const [s,q] of reports){
   if(!active||over(s)||muted(s)){reports.delete(s);continue}
   if(!able(q.e)){
    reports.delete(s);
    const next=s.men.find(m=>{const e=placed.get(m.id);return able(e)&&e.sees>0});
    if(next)call(s,placed.get(next.id));
    continue
   }
   if((q.left-=dt)>0)continue;
   reports.delete(s);called.add(s);raise(s)
  }
 }
 for(const key of ['enemy:killed','enemy:surrender','enemy:freed','enemy:slip']){
  g.bus.on(key,({enemy})=>{
   if(!enemy||placed.get(enemy.id)!==enemy)return;
   record(enemy);g.city.requestSave?.()
  })
 }
 function stream(){
  const day=g.city.armyDay;
  for(const s of called)if(!near(s)&&ai.alert==='calm')called.delete(s);
  for(const m of roster){
   const s=m.site,id=m.id,off=!active||over(s);
   let e=placed.get(id);
   if(e&&!ai.enemies.includes(e)){placed.delete(id);e=null}
   const d=(e?.pos||m.pos).distanceToSquared(p.pos);
   if(e){
    record(e);
    if(!alive(e)){
     if(!e.yielded&&d>LEAVE**2&&ai.retirePost?.(e))placed.delete(id);
     continue
    }
    if((off?d>30**2:d>LEAVE**2)&&(d>270**2||day?.unseen(e.pos,2,270))&&ai.withdrawPost(e))placed.delete(id);
    continue
   }
   if(off||saved.get(id)?.hp===0||d>PLACE**2||d<(first?1.5:30)**2||
      !first&&d<165**2&&!day?.unseen(m.pos,2,165))continue;
   e=ai.placePost(m);if(!e)continue;
   e.prisonGuard=s.id;
   if(m.type==='sniper'){
    e.home.copy(m.pos);e.pos.copy(m.pos);e.gy=m.pos.y;
    e.eye.copy(m.pos);e.eye.y+=1.64
   }
   const q=saved.get(id);
   if(q){e.health=Math.min(e.maxHealth,q.hp);if(q.armor!=null)e.armor=Math.min(e.armor,q.armor)}
   placed.set(id,e)
  }
  if(active)first=false
 }
 function update(dt,on=true){
  const changed=on!==active;active=on;
  if(changed||(poll-=dt)<=0){stream();poll=.45}
  radio(dt);
  // A sniper ordinarily relocates after three shots. Keep his sight,
  // firing and surrender decisions, but never path him off the tower.
  for(const e of placed.values())if(e.type==='sniper'&&alive(e)&&!e.held){
   if(e.path||e.waiting)halt(ai.debug,e);
   if(e.pos.distanceToSquared(e.home)>.01){e.pos.copy(e.home);e.gy=e.pos.y}
  }
 }
 function snapshot(){
  for(const e of placed.values())record(e);
  return Object.fromEntries(saved)
 }
 function restore(data){
  placed.clear();reports.clear();called.clear();saved.clear();first=true;poll=0;active=false;
  for(const [id,q] of Object.entries(data||{})){
   if(byId.has(id)&&Number.isFinite(q?.hp)&&q.hp>=0)saved.set(id,{hp:q.hp,fatal:q.hp===0&&q.fatal===true,
    armor:Number.isFinite(q.armor)&&q.armor>=0?q.armor:undefined})
  }
 }
 return {roster,placed,man,cleared,fatal,alerted,restricted,challenge,update,snapshot,restore}
}
