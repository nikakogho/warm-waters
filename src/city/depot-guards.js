// The men of the depots (depot-plan.js). They are ordinary street posts of the AI; what they do while it is quiet is a duty of the
// daily round (routine-men.js). They exist only near the player, come and go out of his sight, and who has fallen stays gone.
import {Vector3} from 'three';
import {heads} from './depot-plan.js';
const PLACE=185,LEAVE=215,SEAT=.43,ARMED=30,ALL=13;   // metres; men of all depots at once, the nearest place first

export function depotGuards(g,sites,over){
 const {player:p,ai}=g,placed=new Map(),hp=new Map(),bodies=new Map(),routine=()=>g.city.armyRoutine;
 const roster=sites.flatMap(s=>s.men.map((m,i)=>({...m,i,site:s,type:m.type||'rifleman',patrol:m.route})));
 const byId=new Map(roster.map(m=>[m.id,m]));
 const wanted=m=>m.i<heads(m.site.kind,g.difficulty?.presence??1);
 const ahead=new Vector3();
 function record(m,e){
  if(!e.alive||e.yielded){hp.set(m.id,0);bodies.set(m.id,e);return}
  // An untied guard can get up again. A stale zero would erase him on the next visit.
  bodies.delete(m.id);
  if(e.health<e.maxHealth)hp.set(m.id,e.health);else hp.delete(m.id)
 }
 // his own task: papers, a cigarette, sleep on the edge of a bunk. A patrol walks its route without one
 function dress(m,e){
  e.depotGuard=m.site.id;const R=routine()?.men;
  ahead.set(m.pos.x-Math.sin(m.yaw)*3,m.pos.y,m.pos.z-Math.cos(m.yaw)*3);
  if(m.sleep){                                // sits on his bunk: that is off the walking grid
   e.pos.copy(m.pos);e.gy=m.pos.y;e.home.copy(m.pos);e.eye.copy(m.pos).setY(m.pos.y+1.1);e.asleep=e.bunk=true;e.chatCd=1e9;e.duty=()=>{}
  }
  if(m.route.length||!R||!m.clip&&!m.sleep)return;
  R.tell(e,{to:e.pos,look:ahead.clone(),speed:1.3,clip:m.sleep?'rtSleep':m.clip,sit:m.sleep?SEAT:0,hold:m.hold});e.duty=R.duty
 }
 function bare(e){const R=routine();if(!R?.men)return;if(e.dressed)R.men.strip(e);R.kit?.hold(e.actor,null)}
 function stream(fresh){
  const day=g.city.armyDay,far=s=>(s.x-p.pos.x)**2+(s.z-p.pos.z)**2;let n=0;for(const e of placed.values())if(e.alive&&!e.yielded)n++;
  for(const m of [...roster].sort((a,b)=>far(a.site)-far(b.site))){
   let e=placed.get(m.id);
   if(e&&!ai.enemies.includes(e)){placed.delete(m.id);bodies.delete(m.id);e=null}
   const off=over(m.site),d=(e?.pos||m.pos).distanceTo(p.pos);
   if(e){
    record(m,e);if(!e.alive||e.yielded)continue;
    if((off?d>25:d>LEAVE)&&(d>250||day.unseen(e.pos,2,250))){const duty=e.duty;bare(e);if(ai.withdrawPost(e))placed.delete(m.id);else e.duty=duty}
    continue
   }
   if(n>=ALL||off||!wanted(m)||hp.get(m.id)===0||d>PLACE)continue;
   // A checkpoint may be just behind the wall. On its initial load,
   // restore nearby posts too, without spawning a man inside the player.
   if(d<(fresh?1.5:30)||!fresh&&d<165&&!day.unseen(m.pos,2,165))continue;
   e=ai.placePost({id:m.id,type:m.type,pos:m.pos,yaw:m.yaw,patrol:m.patrol});if(!e)continue;
   if(hp.get(m.id)>0)e.health=Math.min(e.maxHealth,hp.get(m.id));
   placed.set(m.id,e);dress(m,e);n++
  }
 }
 g.bus.on('enemy:killed',({enemy})=>{const m=enemy&&byId.get(enemy.id);if(m)record(m,enemy)});
 return {
  roster,placed,hp,stream,
  tick(){
   const R=routine()?.men;
   for(const e of placed.values()){
    if(e.bunk&&!e.asleep){e.bunk=false;if(e.dressed)R?.strip(e);
     // somebody woke him: on his feet beside the bunk, not on top of it
     const x=e.pos.x-Math.sin(e.postYaw??e.yaw)*.75,z=e.pos.z-Math.cos(e.postYaw??e.yaw)*.75,y=g.world.groundAt(x,z);if(Number.isFinite(y)){e.pos.set(x,y,z);e.gy=y;e.home.copy(e.pos)}
    }
    R?.tick(e)
   }
  },
  // the man with the keys: standing, down, or (after loading) not there at all any more
  man(id){const e=placed.get(id);return {alive:!!e?.alive&&!e.yielded,enemy:e||bodies.get(id)||null,fallen:hp.get(id)===0}},
  // Trespass: a weapon in the hand near the place, or standing between their crates. Sight and light are perception's business
  restricted(id,q){
   const s=sites.find(s=>s.id===id);if(!s||over(s)||Math.abs(q.y-s.y)>14||(q.x-s.x)**2+(q.z-s.z)**2>ARMED**2)return false;
   const armed=g.weapons?.holstered===false&&!g.weapons.hidden&&p.mode==='walk'&&!p.binoculars&&!p.handsBusy;
   return armed||s.inside(q.x,q.z)
  },
  clear(){placed.clear();bodies.clear()},
  snapshot(){for(const [id,e] of placed)record(byId.get(id),e);return Object.fromEntries([...hp].map(([k,v])=>[k,v>0?Math.max(1,Math.round(v)):0]))},
  restore(s){hp.clear();for(const [k,v] of Object.entries(s||{}))if(byId.has(k)&&Number.isFinite(v))hp.set(k,Math.max(0,v))}
 }
}
