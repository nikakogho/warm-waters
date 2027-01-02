// Shared occupation posts: the AI owns combat, perception and surrender.
// Each site supplies its roster, access rules and local response.
import {startSearch} from '../ai/calm.js';
import {halt} from '../ai/move.js';

const PLACE=185,LEAVE=225,REPORT=3.5;
const responders=new Set(['post','return','patrol','search','investigate','suspicious']);
const alive=e=>!!e?.alive&&!e.yielded;
const able=e=>alive(e)&&!e.held&&!e.disarmed&&!e.asleep;
export function siteGuards(g,sites,over,raise,muted,policy){
 const {ai,player:p}=g,placed=new Map(),saved=new Map(),reports=new Map(),called=new Set(),noticed=new Set();
 const bySite=new Map(sites.map(s=>[s.id,s]));
 const roster=sites.flatMap(s=>{
  s.men=policy.detail(s,g.difficulty?.presence);
  return s.men.map(m=>({...m,site:s}))
 });
 const byId=new Map(roster.map(m=>[m.id,m]));
 let first=true,poll=0,active=false,watch=0;
 const near=s=>(p.pos.x-s.x)**2+(p.pos.z-s.z)**2<100**2;
 function record(e){
  if(!alive(e)){
   const row={hp:0,fatal:e.state==='dead'};
   if(policy.fallen)policy.fallen(e,row);
   saved.set(e.id,row)
  }
  else if(e.health<e.maxHealth||e.type==='heavy')saved.set(e.id,{hp:e.health,armor:e.armor});
  else saved.delete(e.id)
 }
 function man(id){
  const enemy=placed.get(id);
  const result={alive:alive(enemy),enemy:enemy||null,fallen:enemy?!alive(enemy):saved.get(id)?.hp===0};
  if(policy.position)result.at=policy.position(enemy,saved.get(id),byId.get(id));
  return result
 }
 const fatal=s=>s.men.some(m=>saved.get(m.id)?.fatal===true);
 const cleared=s=>s.men.every(m=>man(m.id).fallen);
 const alerted=s=>called.has(s)||noticed.has(s)||reports.has(s)||s.men.some(m=>{
  const e=placed.get(m.id);return able(e)&&(e.state==='combat'||e.state==='alarm')
 });
 function restricted(id,pos){
  const s=bySite.get(id);
  return !!(active&&s&&!over(s)&&Math.abs(pos.y-s.y)<14&&s.inside(pos.x,pos.z)&&!policy.permitted?.(s,pos))
 }
 function challenge(s,pos,count=1){
  if(!active||over(s)||!Number.isInteger(count)||count<=0)return;
  // Only dispatch this yard's available infantry. The regular street
  // challenge mobilises every post within earshot, even on the next job.
  const squad=[];
  for(const m of s.men){
   const e=placed.get(m.id);
   if(able(e)&&!m.holdFlank&&e.type!=='sniper'&&!e.aid&&(!policy.responds||policy.responds(e))&&responders.has(e.state))squad.push(e)
  }
  if(!squad.length)return;
  squad.sort((a,b)=>a.pos.distanceToSquared(pos)-b.pos.distanceToSquared(pos));
  squad.length=Math.min(squad.length,count);
  startSearch(ai.debug,pos,squad);
  squad[0].curious=true;squad[0].stim.copy(pos)
 }
 function call(s,e,runner=null){
  reports.set(s,{e,left:REPORT,runner});
  g.bus.emit('city:radioStart',{enemyId:e.id,enemy:e,label:s.label||s.id,duration:REPORT});
  g.ui?.toast?.(policy.message(runner),'warn')
 }
 g.bus.on('ai:sighting',({enemyId})=>{
  const s=byId.get(enemyId)?.site,e=placed.get(enemyId);
  if(active&&s&&able(e)&&!over(s)&&!muted(s)&&!called.has(s)&&(!reports.has(s)||reports.get(s).runner))call(s,e)
 });
 function radio(dt){
  for(const [s,q] of reports){
   if(!active||over(s)||muted(s)){reports.delete(s);g.bus.emit('city:radioCancel',{enemyId:q.e.id,reason:'muted'});continue}
   if(!able(q.e)){
    reports.delete(s);
    g.bus.emit('city:radioCancel',{enemyId:q.e.id,reason:'interrupted'});
    const next=s.men.find(m=>{const e=placed.get(m.id);return able(e)&&e.sees>0});
    if(next)call(s,placed.get(next.id));
    continue
   }
   if((q.left-=dt)>0)continue;
   reports.delete(s);
   g.bus.emit('city:radioEnd',{enemyId:q.e.id});
   if(q.runner){
    // An escape report is local. It can never identify the player, so
    // leave the radio available for an actual subsequent sighting.
    noticed.add(s);challenge(s,q.runner,2);raise(s,q.runner)
   }else{called.add(s);raise(s)}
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
  for(const s of noticed)if(!near(s)&&ai.alert==='calm')noticed.delete(s);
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
    else if(active&&off)policy.withdraw?.(s,e);
    continue
   }
   if(off||saved.get(id)?.hp===0||d>PLACE**2||d<(first?1.5:30)**2||
      !first&&d<165**2&&!day?.unseen(m.pos,2,165))continue;
   e=ai.placePost(m);if(!e)continue;
   policy.assign(m,e);
   if(m.type==='sniper'||m.mount){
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
  if(policy.watch&&active&&(watch-=dt)<=0){
   watch=.32;
   for(const s of sites)if(!over(s)&&!noticed.has(s)&&!called.has(s)&&!reports.has(s)&&!muted(s)&&near(s))
    policy.watch(s,placed,able,call)
  }
  // A sniper ordinarily relocates after three shots. Keep his sight,
  // firing and surrender decisions, but never path him off the tower.
  for(const e of placed.values())if((e.type==='sniper'||e.baseMount)&&alive(e)&&!e.held){
   if(e.path||e.waiting)halt(ai.debug,e);
   if(e.pos.distanceToSquared(e.home)>.01){e.pos.copy(e.home);e.gy=e.pos.y}
  }
 }
 function snapshot(){
  for(const e of placed.values())record(e);
  return Object.fromEntries(saved)
 }
 function restore(data){
  placed.clear();reports.clear();called.clear();noticed.clear();saved.clear();first=true;poll=0;active=false;watch=0;
  for(const [id,q] of Object.entries(data||{})){
   if(!byId.has(id)||!Number.isFinite(q?.hp)||q.hp<0)continue;
   const row={hp:q.hp,fatal:q.hp===0&&q.fatal===true,
    armor:Number.isFinite(q.armor)&&q.armor>=0?q.armor:undefined};
   if(policy.restore)policy.restore(byId.get(id),row,q);
   saved.set(id,row)
  }
 }
 return {roster,placed,man,cleared,fatal,alerted,restricted,challenge,update,snapshot,restore}
}
