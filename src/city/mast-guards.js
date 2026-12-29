import mastMission from '../missions/mast.js';
import {yawTo} from '../ai/types.js';
import {companions} from './war-force.js';

export function mastPosts(mast){
 return mastMission.enemies.map(({id,type,at,look,patrol})=>{
  const pos=mast.at(...at);
  return {id:'mast-'+id,type,pos,yaw:yawTo(pos,mast.at(...look)),patrol:(patrol||[]).map(q=>mast.at(...q))}
 })
}

// The military holds the work yards, not the station or the whole ridge.
// Holding a weapon is not a prerequisite for trespassing on either post.
export function installMastGuards(g){
 const {ai,player:p,bus}=g,mast=g.world.uptown.mast;
 const specs=mastPosts(mast),more=companions(g,specs),tower=mast.at(0,11),approach=mast.at(20,49),fair=mast.at(-289,22);
 const near=(v,c,r)=>(v.x-c.x)**2+(v.z-c.z)**2<r*r;
 const zones=[{pos:tower,r:53,label:'Tower yard'},{pos:approach,r:29,label:'Service yard'},{pos:fair,r:55,label:'Wheel enclosure'}];
 const restricted=v=>near(v,tower,zones[0].r)||near(v,approach,zones[1].r)||near(v,fair,zones[2].r);
 let roster={},poll=0,nearby=false;
 function record(e){
  roster[e.id]={hp:e.yielded?-1:e.alive?e.health:0,armor:e.armor,tagged:e.alive&&e.tagged}
 }
 for(const event of ['enemy:killed','enemy:surrender','enemy:freed','enemy:slip']){
  bus.on(event,({enemy})=>{
   if(!enemy?.mastGuard)return;
   record(enemy);g.city.requestSave?.()
  })
 }
 // The call sends reserve patrols from across the yard towards the last
 // sighting. challengePost brings a 24 m group, so avoid overlapping groups.
 function signal(pos,alarm=pos){
  const reserve=ai.enemies.filter(e=>e.mastGuard&&e.alive&&!e.held&&!e.yielded&&
   /^(post|patrol|return|suspicious|investigate)$/.test(e.state)&&near(e.pos,alarm,85));
  reserve.sort((a,b)=>b.pos.distanceToSquared(pos)-a.pos.distanceToSquared(pos));
  if(!reserve.length)return;
  const leader=reserve[0],other=reserve.find(e=>!near(e.pos,leader.pos,48));
  ai.challengePost(leader.id,pos);
  if(other)ai.challengePost(other.id,pos)
 }
 function spawn(s,m){
  const e=ai.placePost(s);
  if(!e)return;
  e.mastGuard=true;
  if(m?.hp>0)e.health=Math.min(e.health,m.hp);
  if(Number.isFinite(m?.armor))e.armor=Math.min(e.armor,Math.max(0,m.armor));
  if(m?.tagged){e.tagged=true;p.tagged.push(e);e.actor.highlight?.(true)}
 }
 return {
  specs,restricted,signal,zones,
  reset(){poll=0;nearby=false},
  snapshot(){
   for(const e of ai.enemies)if(e.mastGuard)record(e);
   return {...roster}
  },
  restore(saved){roster={...saved};poll=0},
  update(dt,running,done){
   if((poll-=dt)>0)return;
   poll=.6;
   // A quiet extraction leaves survivors on duty. Reuse the same roster
   // before the chapter, during the climb and on every subsequent visit.
   if(!running&&!done&&!(g.story.roaming&&g.mission.id==='stairs'))return;
   // gone with the rest of the army once Mtatsminda is free
   if(done&&g.city.war?.active&&g.city.war.free('mast')){
    for(const e of [...ai.enemies])if(e.mastGuard&&e.alive&&e.pos.distanceToSquared(p.pos)>95**2&&!g.physics.lineOfSight(p.eye(),e.eye)&&ai.withdrawPost(e))record(e);
    return
   }
   if(!nearby&&!near(p.pos,tower,250)&&!near(p.pos,fair,250))return;
   nearby=false;
   for(const s of [...specs,...more(done?1:g.city.war?.force?.('mast'))]){
    const d=s.pos.distanceToSquared(p.pos);
    const e=ai.enemies.find(a=>a.id===s.id);
    if(e){
     if(d>220**2&&e.alive&&!e.tagged&&e.pos.distanceToSquared(p.pos)>200**2&&
        (d>350**2||!g.physics.lineOfSight(p.eye(),e.eye))&&ai.withdrawPost(e))record(e);
     else if(e.alive)nearby=true;
     continue
    }
    const m=roster[s.id];
    if(d<175**2&&!(m?.hp<=0)){spawn(s,m);nearby=true}
   }
  }
 }
}
