// The occupation as one sees it from a car: checkpoints that close the lane, parked carriers and trucks, soldiers on foot, flags
// and notices. The same places when a district is free: the arm on the ground, a tea stand in the guard hut, neighbours and
// the resistance. State comes from territories.js only, so liberation, saving and loading need nothing of their own here.
// What moves on the road is in army-traffic.js, the places are planned in army-sites.js.
import * as T from 'three';
import {districtAt} from './occupation.js';
import {drawn,LANE,LEG} from './army-sites.js';
import {armyKit,ARM} from './army-kit.js';

const PLACE=215,LEAVE=245,MEN=8,ALL=16,DRAW=300;   // metres; at most eight of these soldiers near him, sixteen in all
const CALM=11,ASK=42,AGAIN=900;            // m/s that opens the arm, metres before it, seconds until a post is manned again
const both=[-1,1],V=(x,y,z)=>new T.Vector3(x,y,z);

export function installArmyPresence(g){
 const u=g.world.uptown,plan=u?.army;
 if(!u?.survey||!plan||!g.ai?.placePost||typeof document==='undefined')return {};
 const {player:p,bus,ai,physics}=g,H=g.world.groundAt;
 const lamps=(u.streetLamps||[]).map(([x,y,z],i)=>({x,y,z,yaw:u.streetLamps[i].yaw,flag:i%2===0,district:districtAt({x,z},true)}));
 const kit=armyKit(g.scene,{gates:plan.gates,lamps:lamps.length});
 const M=new T.Matrix4(),R=new T.Matrix4(),E=new T.Euler(0,0,0,'YXZ'),eye=V(),to=V();
 const pose=(x,y,z,ry,s=1,rz=0)=>new T.Matrix4().makeRotationFromEuler(E.set(0,ry,rz)).scale(to.set(s,s,s)).setPosition(x,y,z);
 const gates=plan.gates.map(q=>({...q,free:undefined,arms:both.map(e=>{const a=q.at(0,e*7.8),l=q.at(-e*7,e*9.1);return {e,...a,open:0,broken:0,yaw:q.yaw+(e>0?0:Math.PI),lie:{...l}}}),
  still:{at:pose(q.x,Math.max(q.at(0,9.9).y,q.at(0,-9.9).y),q.z,q.yaw),hut:pose(q.hut.x,q.hut.y,q.hut.z,q.yaw),
   signs:both.map(e=>{const s=q.at(-e*60,e*10.15);return pose(s.x,s.y,s.z,q.yaw+(e>0?Math.PI:0))}),
   flags:both.map(e=>{const s=q.at(0,e*LEG);return pose(s.x,s.y+7.55,s.z,q.yaw+(e>0?0:Math.PI)+.35,.8)})}}));
 for(const l of lamps){l.cloth=pose(l.x+Math.sin(l.yaw)*.1,l.y-.75,l.z+Math.cos(l.yaw)*.1,l.yaw-Math.PI/2,.64);const a=l.yaw+Math.PI/4;l.sheet=pose(l.x+Math.sin(a)*.2,l.y-2.55,l.z+Math.cos(a)*.2,a)}
 const vehicles=plan.vehicles.map(q=>({...q,free:undefined}));
 // men on duty: two at every checkpoint, two on every beat
 const men=new Map(),roster=[];
 for(const q of gates)for(const m of q.guards)roster.push({id:m.id,type:'rifleman',district:q.district,gate:q,pos:V(m.x,m.y,m.z),yaw:m.yaw,patrol:[]});
 for(const b of plan.beats){
  const dx=b.b.x-b.a.x,dz=b.b.z-b.a.z,l=Math.hypot(dx,dz);
  for(const i of [0,1]){
   const k=i?.7:-.7,a=V(b.a.x+dz/l*k+dx/l*i*1.4,0,b.a.z-dx/l*k+dz/l*i*1.4),c=V(b.b.x+dz/l*k-dx/l*(1-i)*1.4,0,b.b.z-dx/l*k-dz/l*(1-i)*1.4);
   a.y=H(a.x,a.z);c.y=H(c.x,c.z);roster.push({id:b.id+'-'+i,type:'rifleman',district:b.district,beat:b,pos:a,yaw:Math.atan2(-dx,-dz),patrol:[c,a]})
  }
 }
 // a place goes with its district, or already with the outpost next to it (war.js)
 const free=q=>g.city.war?.active?!g.city.war.holds(q.pos||q,q.district):!!g.city.territories?.liberated(q.district);
 const roam=()=>g.mission.id==='stairs'&&!!g.story?.roaming;
 const see=(x,y,z)=>physics.lineOfSight(eye.copy(p.eye()),to.set(x,y,z));
 // not in his picture: too far, behind him, or behind a house
 function unseen(q,r=8,far=DRAW){
  const dx=q.x-p.pos.x,dz=q.z-p.pos.z,d=Math.hypot(dx,dz);
  if(d>far)return true;if(d<r+6)return false;
  const v=g.camera.getWorldDirection(to);if((dx*v.x+dz*v.z)/d<-.2)return true;
  return !see(q.x,q.y+1.2,q.z)&&!see(q.x,q.y+3,q.z)
 }
 let clock=0,slow=0,fast=0,fresh=true,dirty=true,lx=1e9,lz=1e9,told=-99,wind=0,cast=[],scene=null,walk=null;
 const placed=new Map();

 // ---- the things that stand
 function turn(q,on){
  q.free=on;dirty=true;
  if(q.guards){
   for(const s of q.occupied)s.visible=!on;for(const s of q.free_)s.visible=on;
   for(const a of q.arms){a.open=on?1:0;a.broken=0}
  }else if(q.shown){for(const s of q.shown)s.visible=!on}
 }
 // a solid is there exactly as long as its model is drawn
 function harden(){const e=g.camera.getWorldPosition(to);for(const q of things)for(const s of q.parts||[])physics.setPart(s.id,drawn(s,plan.scan,e.x,e.y,e.z))}
 for(const q of gates)q.free_=plan.gates.find(k=>k.id===q.id).free;
 const things=[...gates,...vehicles,...lamps];
 function settle(all){
  let looks=14;
  for(const q of things){
   const on=free(q);if(q.free===on)continue;
   if(!all&&q.free!==undefined){if(looks--<=0)return;if(!unseen(q,q.guards?12:q.shown?6:1,q.guards||q.shown?DRAW:q.flag?192:82))continue}
   turn(q,on)
  }
 }
 function draw(){
  if(!dirty&&Math.hypot(p.pos.x-lx,p.pos.z-lz)<14)return;
  dirty=false;lx=p.pos.x;lz=p.pos.z;
  const l={frame:[],hut:[],arm:[],pole:[],boardRu:[],boardGe:[],sign:[],order:[],poster:[],hutRu:[],hutGe:[],ru:[],ge:[]},near=(q,r)=>Math.hypot(q.x-lx,q.z-lz)<r;
  for(const q of gates){
   if(!near(q,DRAW+80))continue;
   l.frame.push(q.still.at);l.hut.push(q.still.hut);(q.free?l.boardGe:l.boardRu).push(q.still.at);(q.free?l.hutGe:l.hutRu).push(q.still.hut);(q.free?l.ge:l.ru).push(...q.still.flags);
   if(!q.free){l.pole.push(...q.still.signs);l.sign.push(...q.still.signs)}
   // down across the lane, up, or thrown on the kerb
   for(const a of q.arms)l.arm.push(q.free||a.broken>0?pose(a.lie.x,a.lie.y+.12,a.lie.z,q.yaw+Math.PI/2+.1*a.e):pose(a.x,a.y+1.17,a.z,a.yaw,1,a.open*1.36))
  }
  for(const q of lamps)if(near(q,190)){if(q.flag)(q.free?l.ge:l.ru).push(q.cloth);else if(near(q,80))(q.free?l.poster:l.order).push(q.sheet)}
  kit.fill(l)
 }

 // ---- the men
 function record(s,e){men.set(s.id,{hp:e.alive&&!e.yielded?e.health:0,at:men.get(s.id)?.hp===0?men.get(s.id).at:clock})}
 // reserve teams (ai/index.js, transport-response.js) belong to no post: in a free district they leave like the others
 function relieveReserves(){
  if(!g.city.war?.active||!ai.withdrawReserve)return;
  for(const e of [...ai.enemies]){
   if(!/^(watch|avenue)-/.test(e.id)||!e.alive||e.pos.distanceTo(p.pos)<=25)continue;
   const d=districtAt(e.pos,true);if(d&&g.city.war.free(d)&&unseen(e.pos,2))ai.withdrawReserve(e)
  }
 }
 function stream(){
  relieveReserves();
  // Only one ordinary foot detail at a time. Keep checkpoint slots independent.
  const wait=[];let here=0,feet=0;
  for(const s of roster){
   let e=placed.get(s.id);
   if(e&&!ai.enemies.includes(e)){placed.delete(s.id);e=null}
   if(e){
    const d=e.pos.distanceTo(p.pos),off=free(s),near=d<=LEAVE;
    // one who may not leave yet, because of an alarm far behind, does not keep the next checkpoint empty
    record(s,e);if(near){here++;if(s.beat)feet++}if(!e.alive||e.yielded)continue;
    if((off?d>25&&unseen(e.pos,2):d>LEAVE)&&(off||d>PLACE+60||!see(e.pos.x,e.pos.y+1.6,e.pos.z))&&ai.withdrawPost(e)){placed.delete(s.id);if(near){here--;if(s.beat)feet--}}
    continue
   }
   if(free(s))continue;
   const m=men.get(s.id);if(m?.hp===0){if(clock-m.at<AGAIN||s.pos.distanceToSquared(p.pos)<LEAVE**2)continue;men.delete(s.id)}
   const d=s.pos.distanceTo(p.pos);if(d<PLACE)wait.push({s,d:d-(s.gate?90:0),at:d})
  }
  // nobody is relieved during an alarm (ai.withdrawPost), so then only checkpoints are manned, and only up to a limit
  if(here>=MEN||placed.size>=ALL||g.city.occupation?.wanted)return;const calm=ai.alert==='calm';
  wait.sort((a,b)=>a.d-b.d);
  for(const {s,at} of wait){
   if(here>=MEN||placed.size>=ALL)return;if(!s.gate&&(!calm||feet>=2||g.city.life?.alerted))continue;
   // on loading he finds them there; later they come out of sight, or so far off that they are a speck
   if(at<(fresh?18:30)||!fresh&&at<165&&see(s.pos.x,s.pos.y+1.6,s.pos.z))continue;
   const e=ai.placePost(s);if(!e)continue;
   const m=men.get(s.id);if(m?.hp>0)e.health=Math.min(e.maxHealth,m.hp);
   placed.set(s.id,e);here++;if(s.beat)feet++
  }
 }
 const guard=(q,a)=>q.guards.map(m=>placed.get(m.id)).concat(q.post?ai.enemies.filter(e=>e.id==='post-'+q.post||e.id==='post-'+q.post+'-foot'):[])
  .filter(e=>e?.alive&&e.state==='post'&&!e.yielded&&!e.held&&!e.asleep&&!e.disarmed&&Math.hypot(e.pos.x-a.x,e.pos.z-a.z)<24).sort((b,c)=>b.pos.distanceToSquared(a)-c.pos.distanceToSquared(a))[0];

 // ---- the arms. Down until somebody drives up. A calm driver is waved through; who does not slow down goes through the arm
 // and is reported by the soldier who saw it, with the report the inspections already make (occupation.js).
 const relaxed=()=>!!g.city.chapters?.running||!!g.city.activities?.summary?.()||!roam();
 function barrier(dt){
  const car=g.vehicles?.mine,body=car?.body;
  for(const q of gates){
   if(q.free)continue;
   const far=Math.hypot(q.x-p.pos.x,q.z-p.pos.z)>DRAW;
   if(far){for(const a of q.arms){if(a.broken||a.open)dirty=true;a.broken=a.open=0;a.side=undefined}continue}
   for(const a of q.arms){
    if(a.broken>0){if((a.broken-=dt)<=0&&!unseen(q))a.broken=2;if(a.broken<=0){a.broken=0;a.open=1;dirty=true}continue}
    let want=!guard(q,q)||relaxed();
    // traffic, both the army's and everybody's
    for(const b of g.city.life.traffic){
     if(want||b.away||b.captured)continue;
     const x=b.mesh.position.x-q.x,z=b.mesh.position.z-q.z;if(Math.abs(x)>34||Math.abs(z)>34)continue;
     const m=x*q.dx+z*q.dz,o=-x*q.dz+z*q.dx;
     if(o*a.e>-1.5&&Math.abs(o)<9&&(Math.abs(m)<b.half+2.5||m*a.e<0&&Math.abs(m)<30&&(b.dir.x*q.dx+b.dir.z*q.dz)*a.e>0))want=true
    }
    if(body){
     const x=body.pos.x-q.x,z=body.pos.z-q.z,m=(x*q.dx+z*q.dz)*a.e,o=(-x*q.dz+z*q.dx)*a.e,speed=Math.hypot(body.vel.x,body.vel.z);
     const mine=o>-.4&&o<LANE+2&&Math.abs(m)<70,towards=(body.vel.x*q.dx+body.vel.z*q.dz)*a.e;
     if(mine){
      const order=g.city.occupation?.inspection?.active,wanted=g.city.occupation?.wanted,near=Math.abs(m)<ASK;
      if(!wanted&&!order&&near&&speed<CALM&&(towards>-.5||m>0)){
       if(!want&&!a.passed&&towards>.5){a.passed=true;const e=guard(q,a);if(e){e.turnYaw=Math.atan2(e.pos.x-body.pos.x,e.pos.z-body.pos.z);e.turnT=2;e.actor?.play?.('salute')}}
       want=true
      }else if(!wanted&&!order&&!want&&m<-14&&towards>CALM&&clock-told>25){told=clock;guard(q,a)?.actor?.play?.('point');g.ui?.toast?.('Checkpoint · Slow down, the guard lifts the barrier','warn')}
      // from the side the arm stops, or from behind, over its line
      const now=Math.sign(m)||1;
      if(a.side!==undefined&&a.side!==now&&o<LANE&&a.open<.55&&speed>1.5){
       a.broken=70;dirty=true;const at=V(a.x,a.y+1,a.z);
       bus.emit('noise',{pos:at,radius:16,kind:'metal'});g.audio?.playAt?.('impact_metal',at,{volume:.9});
       const e=guard(q,a);
       if(e&&!wanted&&!order)g.city.occupation?.ranBarrier?.(e,body.pos)
      }
      a.side=now
     }else{a.side=undefined;a.passed=false}
    }else{a.side=undefined;a.passed=false}
    const next=want?Math.min(1,a.open+dt*1.7):Math.max(0,a.open-dt*.9);
    if(next!==a.open){a.open=next;dirty=true}
   }
  }
 }

 // ---- free districts: a few people at the old checkpoint, and two of the resistance on the pavement
 const drop=o=>{for(const a of o?.cast||[])a.actor.dispose();return null};
 function person(type,variant,x,z,yaw,pose_){
  const actor=g.actors.spawn(type,{variant,id:'free-'+type+variant});actor.root.position.set(x,H(x,z),z);actor.root.rotation.y=yaw;
  if(type==='civilian')actor.setWeaponVisible?.(false);actor.play?.(pose_);return {actor,type,pose:pose_,variant}
 }
 // actors look along -Z
 const facing=(x,z,X,Z)=>Math.atan2(x-X,z-Z);
 function people(){
  const dist=q=>Math.hypot(q.x-p.pos.x,q.z-p.pos.z);
  if(scene&&(!scene.q.free||dist(scene.q)>165))scene=drop(scene);
  if(!scene){
   const q=gates.filter(q=>q.free&&dist(q)<150).sort((a,b)=>dist(a)-dist(b))[0];
   if(q&&(fresh||dist(q)>85||unseen(q,14))){
    const t=q.at(5.1,8.95),spot=(m,o)=>q.at(m,o),out=[['rebel',0,1.1,8.2,q.at(-20,3),'idle'],['rebel',1,-3.2,-9.6,q.at(18,-3),'idle'],['civilian',2,4.1,9.9,t,'talk'],['civilian',4,6.5,8.6,t,'idle'],['civilian',5,3.4,-9.5,q.at(-6,-9),'wave']];
    scene={q,cast:out.map(([type,v,m,o,at,k])=>{const s=spot(m,o);return person(type,v,s.x,s.z,facing(s.x,s.z,at.x,at.z),k)})}
   }
  }
  if(walk&&(!free(walk.b)||dist(walk.b)>150))walk=drop(walk);
  if(!walk){
   const b=plan.beats.filter(b=>free(b)&&dist(b)<130).sort((a,b)=>dist(a)-dist(b)).find(b=>fresh?dist(b)>12:dist(b)>85||unseen({...b,y:H(b.x,b.z)},22));
   if(b)walk={b,s:0,dir:1,cast:[person('rebel',2,b.a.x,b.a.z,0,'idle'),person('rebel',1,b.a.x,b.a.z,0,'idle')]}
  }
 }
 function stroll(dt){
  if(!walk)return;const {a,b}=walk.b,dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l;
  walk.rest=Math.max(0,(walk.rest||0)-dt);
  if(!walk.rest){walk.s+=dt*1.2*walk.dir;if(walk.s>l||walk.s<0){walk.s=Math.max(0,Math.min(l,walk.s));walk.dir*=-1;walk.rest=5}}
  walk.cast.forEach(({actor},i)=>{
   const k=i?.55:-.55,x=a.x+ux*walk.s+uz*k,z=a.z+uz*walk.s-ux*k,r=actor.root;r.position.set(x,H(x,z),z);
   const d=Math.atan2(-ux*walk.dir,-uz*walk.dir)-r.rotation.y,e=Math.atan2(Math.sin(d),Math.cos(d));r.rotation.y+=Math.max(-4*dt,Math.min(4*dt,e));actor.setMove(walk.rest?0:1.2)
  })
 }
 const panic=({pos,suppressed})=>{if(!scene||!pos||suppressed||scene.cast[0].actor.root.position.distanceToSquared(pos)>55**2)return;scene.calm=9;for(const a of scene.cast)a.actor.play?.(a.type==='civilian'?'panic':'aim')};
 bus.on('shot',panic);bus.on('explosion',panic);

 function start(){placed.clear();fresh=true;slow=0;scene=drop(scene);walk=drop(walk);for(const q of gates)for(const a of q.arms){a.open=q.free?1:0;a.broken=0;a.side=undefined}settle(true);harden();dirty=true}
 bus.on('reset',start);
 bus.on('city:control',()=>{slow=0});
 bus.on('enemy:killed',({enemy})=>{const s=enemy&&roster.find(s=>s.id===enemy.id);if(s)men.set(s.id,{hp:0,at:clock})});
 settle(true);harden();draw();
 return {
  update(dt){
   if(!(dt>0)||g.state!=='playing')return;
   clock+=dt;kit.wind(dt);
   if((fast-=dt)<=0){const t=.05-fast;fast=.05;barrier(Math.min(t,.2))}
   stroll(dt);if(scene?.calm&&(scene.calm-=dt)<=0){scene.calm=0;for(const a of scene.cast)a.actor.play?.(a.pose)}
   if((slow-=dt)<=0){
    slow=.4;settle(false);harden();
    if(roam()&&!g.metro?.active){stream();people();fresh=false}
   }
   draw()
  },
  gates,vehicles,roster,placed,
  // for the tests: everything a driver could see, whether he does or not
  things(){
   const out=[];
   for(const q of gates)out.push({id:q.id,kind:q.free?'freeplaces':'places',x:q.x,y:q.y,z:q.z,h:5.4,range:170});
   for(const q of vehicles)if(!q.free)out.push({id:q.id,kind:'parked',x:q.x,y:q.y,z:q.z,h:q.kind==='apc'?2.6:3.4,range:130});
   for(const [i,q] of lamps.entries())if(q.flag)out.push({id:'flag'+i,kind:q.free?'freeflags':'flags',x:q.x+Math.sin(q.yaw),y:q.y,z:q.z+Math.cos(q.yaw),h:-1.2,range:90});
   for(const o of [scene,walk])for(const [i,a] of (o?.cast||[]).entries())out.push({id:(o.q||o.b).id+i,kind:a.type==='rebel'?'rebels':'neighbours',...a.actor.root.position,h:1.3,range:110});
   return out
  },
  // casualties only; who was where on his beat is not worth a save
  snapshot(){for(const s of roster){const e=placed.get(s.id);if(e)record(s,e)}return {men:Object.fromEntries([...men].map(([k,m])=>[k,{hp:m.hp,ago:Math.round(clock-m.at)}]))}},
  restore(s){men.clear();for(const [k,m] of Object.entries(s?.men||{}))if(Number.isFinite(m?.hp))men.set(k,{hp:Math.max(0,m.hp),at:clock-Math.max(0,Number(m.ago)||0)});start()}
 }
}
