import {armed,pressure,surrenderOrders} from './surrender-orders.js';
import {Vector3,SkinnedMesh,DetachedBindMode,Matrix4,Euler} from 'three';
import {TYPES,yawTo,d2,d3,rnd} from './types.js';
import {move,halt,go} from './move.js';
import {sendRunner,startSearch} from './calm.js';
import {concealed} from './perception.js';
import {B} from '../actors/bones.js';
import {BARKS} from '../story/voices/barks.js';
// Giving up. A man who has surrendered is out of the fight (alive=false, yielded=true, state 'surrender' or, once tied, 'tied'), so nothing that counts or commands
// soldiers sees him; he can still be shot. He lies in A.bodies like a dead man, but whoever finds him cuts him loose. Forgotten and untied he runs for an alarm.
// Mission options: surrender:0..2 (0 or false = never, 1 = normal), and the same per enemy: {id,type,at,surrender:0}. Events: enemy:surrender, enemy:disarmed, enemy:tied, enemy:freed, enemy:slip.
const WILL={rifleman:1,sniper:.7,officer:.15,heavy:0},ALONE=45,down=new Vector3(0,-1,0),a=new Vector3(),b=new Vector3(),m4=new Matrix4();
const pick=(k)=>{const L=Object.keys(BARKS).filter(q=>q.replace(/\d+$/,'')===k);return BARKS[L[Math.random()*L.length|0]]};
export function surrender(A){const{ctx}=A,{bus}=ctx;let later=[],guns=new Map(),noted=false;const refused=new Set(),falling=new Map();
 const speak=(k,e,wait=0)=>later.push({t:A.t+wait,k,e});
 // the voice system shows the subtitle itself; without it the line goes through the story's subtitles
 function say({k,e}){const L=pick(k),pos=e?.pos;if(!L||e&&d3(e.pos,A.P.pos)>38)return;if(ctx.voice?.say)ctx.voice.say(L,pos?{pos,enemy:e}:{});else ctx.story?.say?.(L.who==='tako'?'Tako':L.who==='officer'?'Officer':'Soldier',L.en,{priority:3,ttl:L.who==='tako'?12:3,channel:L.who==='tako'?'self':'bark'})}
 const count=()=>{ctx.stats.spared=A.enemies.filter(e=>e.yielded).length},entry=e=>A.bodies.findIndex(q=>q.enemy===e),unlist=e=>{const i=entry(e);if(i>=0){const by=A.bodies[i].by;if(by)by.freeing=null;A.bodies.splice(i,1)}};
 const will=e=>{const m=ctx.mission?.surrender,k=m===false?0:m??1;return refused.has(e.id)?0:k*(e.surrender??WILL[e.type]??1)};
 const orders=surrenderOrders(A,will,unlist);
 // ---- his gun on the ground: the actor's own body mesh with every bone folded away except the gun
 function layGun(e,at){const r=e.actor.rig;if(!r.gun)return null;const pal=new e.actor.pal.constructor(),g=new SkinnedMesh(e.actor.geo(1),e.actor.mesh.material),M=pal.boneMatrices;M.fill(0);m4.makeRotationFromEuler(new Euler(0,0,1.5));for(const i of[B.weapon,B.mag])m4.toArray(M,i*16);pal.dirty=true;
  g.bindMode=DetachedBindMode;g.bind(pal,new Matrix4());g.boundingSphere=e.actor.mesh.boundingSphere.clone();g.boundingSphere.center.set(0,0,0);g.boundingBox=e.actor.mesh.boundingBox;g.name='dropped-gun';g.castShadow=g.receiveShadow=true;g.renderOrder=1;g.raycast=()=>{};g.scale.copy(e.actor.mesh.scale);
  g.rotation.y=e.yaw+.7;if(at)g.position.copy(at);else{b.set(e.pos.x-Math.sin(e.yaw)*.5+Math.cos(e.yaw)*.35,e.pos.y+.9,e.pos.z-Math.cos(e.yaw)*.5-Math.sin(e.yaw)*.35);a.copy(e.pos).setY(e.pos.y+.9);if(!ctx.physics.lineOfSight(a,b))b.copy(a);const h=ctx.physics.raycast(b,down,2.5);g.position.copy(h&&h.normal.y>.5?h.point:e.pos)}g.position.y+=.035;ctx.scene.add(g);guns.set(e,g);return g}
 const dropMesh=e=>{const g=guns.get(e);if(!g)return false;guns.delete(e);falling.delete(e);g.removeFromParent();g.skeleton.dispose();return true};
 bus.on('city:reserveRetired',({enemy})=>{dropMesh(enemy);refused.delete(enemy.id)});
 bus.on('gun:taken',({enemy})=>dropMesh(enemy));
 function rearm(e){dropMesh(e);bus.emit('enemy:rearmed',{enemy:e});e.disarmed=false;e.actor.setWeaponVisible(true)}
 const prompt=e=>{e.offTie?.();e.offTie=ctx.player.addInteractable?.({kind:'tie',id:e.id,pos:e.pos,radius:2.1,hold:1.5,once:false,text:'Tie his hands',enabled:()=>e.yielded&&!e.tied&&!ctx.player.carrying&&!ctx.player._?.combat?.target,onUse:()=>tie(e)})};
 // he is back on his feet and in the garrison's count again
 function rise(e){orders.bound.delete(e);e.offTie?.();e.offTie=null;unlist(e);e.yielded=e.tied=false;e.alive=true;A.alive++;e.aloneT=0;e.stagger=0;e.actor.play('idle');count()}
 function tie(e,quiet){if(!e.yielded||e.tied||e.released)return;orders.bound.add(e);e.tied=true;e.state='tied';e.offTie?.();e.offTie=null;halt(A,e);e.speed=0;e.actor.setMove?.(0,0,false);e.actor.play('bound');if(quiet)return;bus.emit('enemy:tied',{enemy:e,pos:e.pos.clone()});ctx.ui?.toast?.('Secured  ·  [Y] Question   [U] Release','good');if(Math.random()<.6)speak('tied',e,.8)}
 function prisonerState(e,q){
  e.asked=!!q.asked;e.prisonerHurt=!!q.prisonerHurt;
  if(q.released){unlist(e);e.offTie?.();e.offTie=null;e.released=true;e.state='released'}
  else if(q.tied)tie(e,true)
 }
 const G={get refuse(){return refused.size>0},tie,will,later:()=>later,
  // The vehicle owns this slot and restores its soldier through placePost.
  // Rebuild custody without replaying the surrender or dropping another gun.
  restorePrisoner(e,state){
   if(!state||!e?.streetPost||!e.alive||!A.enemies.includes(e))return false;
   G.yield(e,{quiet:true,gun:false});prisonerState(e,state);return true
  },
  dropPrimaryGun(e,{quiet=false,gun=null}={}){
   if(e.primaryLost||e.disarmed)return null;
   e.primaryLost=true;
   const mesh=gun===false?null:layGun(e,gun);
   e.actor.setWeaponVisible(false);
   if(mesh){
    const pos=mesh.position.clone();
    bus.emit('enemy:disarmed',{enemy:e,mesh,pos,quiet});
    if(!quiet&&Math.abs(e.pos.y-pos.y)<1.4){
     const height=Math.max(.15,e.pos.y+1.1-pos.y);
     mesh.position.y+=height;
     falling.set(e,{mesh,at:A.t,ground:pos.y,height})
    }
   }
   return mesh
  },
  yield(e,{quiet=false,gun=null}={}){if(!e.alive)return;halt(A,e);if(e.held)e.held=false;e.alive=false;e.yielded=true;e.tied=false;A.alive--;e.state='surrender';e.st=0;e.token=e.burst=e.sees=e.awareness=0;e.spot=e.claim=e.chat=e.alarm=e.role=null;e.crouch=e.canShoot=e.asleep=false;e.open=0;e.shoutT=-1;e.aloneT=0;A.glint?.off(e);
   e.graceUntil=!quiet&&ctx.input?.down('fire')?A.t+.45:0;
   e.giveT=0;e.orderedUntil=0;
   e.actor.highlight?.(false);e.tagged=false;e.actor.aimAt?.(null);e.actor.setMove?.(0,0,false);e.actor.play('surrender');
   if(e.sidearm){e.actor.dropSidearm?.();e.sidearm=null}
   if(!e.disarmed){
    if(!e.primaryLost)G.dropPrimaryGun(e,{quiet,gun});
    else e.actor.setWeaponVisible(false);
    e.disarmed=true
   }
   A.bodies.push({pos:e.pos.clone(),found:false,enemy:e,carried:false,by:null,where:concealed(A,e.pos),get hidden(){return!!this.where}});prompt(e);count();if(quiet)return;
   bus.emit('enemy:surrender',{enemy:e,pos:e.pos.clone(),robbed:!!e.robbed});speak(e.robbed>A.t?'robbed':'surrender',e,.25);
   const near=A.enemies.filter(q=>q.alive&&q.state==='combat'&&d3(q.pos,e.pos)<30&&A.los(q.eye,e.eye)),boss=near.find(q=>q.type==='officer');if(boss)speak('rebuke',boss,2.4);else if(near.length){speak('friend',e,3);for(const q of near)q.urged=A.t+12}
   A.checkCleared()},
  // Has he had enough? At least two reasons, one of them pressing; each man has his own measure (nerve), so it is no dice game to wait out.
  consider(e,dt){const w=will(e);if(!w||!A.P.active||A.P.grapple||e.open>A.t){e.giveT=0;return}e.nerve??=Math.random();const P=ctx.player,W=ctx.weapons.current,d=d3(e.pos,A.P.pos);let aimed=false;
   if(d<15&&e.sees>0&&W&&armed(ctx)){a.copy(e.pos);a.y+=1.15;b.copy(A.P.eye);a.sub(b).normalize();aimed=a.x*-Math.sin(P.yaw)*Math.cos(P.pitch)+a.y*Math.sin(P.pitch)+a.z*-Math.cos(P.yaw)*Math.cos(P.pitch)>Math.cos(.05+.55/Math.max(d,1))}
   if(e.disarmed){if(aimed)G.yield(e);return}
   const hurt=e.health<e.maxHealth*.5,robbed=e.robbed>A.t,spent=e.reload>0||e.mag===0;
   let alone=true,leader=false;
   for(const q of A.enemies){
    if(q===e||!q.alive||q.state!=='combat'||d3(q.pos,e.pos)>=30||A.apart(q.pos,e.pos))continue;
    alone=false;
    if(q.type==='officer'&&A.los(e.eye,q.eye)){leader=true;break}
   }
   const ordered=e.orderedUntil>A.t&&ctx.weapons.aiming;
   const urge=pressure({hurt,robbed,alone,aimed,ordered,spent,urged:e.urged>A.t,leader});
   if(urge*w<=e.nerve){e.giveT=0;return}
   e.giveT=(e.giveT||0)+dt;if(e.giveT>.45)G.yield(e)},
  // every frame for a man who has given up
  tick(e,dt){if(e.released)return orders.retreat(e,dt);const q=A.bodies[entry(e)];if(q?.by&&(!q.by.alive||q.by.freeing!==q||q.by.state!=='search')){if(q.by.freeing===q)q.by.freeing=null;q.by=null;q.found=false}if(e.tied)return;
   if(e.cabStep!=null){
    const age=A.t-e.cabStep;
    e.crouch=!!e.path&&age<.16;
    if(!e.path||age>1){halt(A,e);e.cabStep=null}
   }
   e.stagger-=dt;const d=d3(e.pos,A.P.pos);if(e.cabStep==null)e.speedWant=0;e.faceYaw=d<25?yawTo(e.pos,A.P.pos):null;if(d<70)move(A,e,dt);if(q)q.pos.copy(e.pos);
   e.pt-=dt;if(e.pt>0)return;e.pt=.5;const P=ctx.player;a.copy(e.pos).sub(A.P.pos).setY(0).normalize();const watched=d<7||d<32&&a.x*-Math.sin(P.yaw)+a.z*-Math.cos(P.yaw)>.35&&A.los(A.P.eye,e.eye);e.aloneT=watched?0:(e.aloneT||0)+.5;if(e.aloneT>ALONE)G.slip(e)},
  // only while the fight is still open: with the post cleared, or no alarm left to ring, he stays where he is
  slip(e){const n=A.alive>0&&!A.raised&&A.liveAlarm(e);if(!n){e.aloneT=0;return false}rise(e);if(guns.has(e))rearm(e);sendRunner(A,e,n.al);bus.emit('enemy:slip',{enemy:e,pos:e.pos.clone()});speak('slip',e,.2);return true},
  // a friend has found him: he calls the others, goes over and frees him (THINK is skipped meanwhile)
  found(e,q){A.bark(e,'body',true);const who=[e];for(const o of A.enemies)if(o!==e&&o.alive&&!o.asleep&&!/combat|alarm/.test(o.state)&&d3(o.pos,e.pos)<38&&!A.apart(o.pos,e.pos))who.push(o);bus.emit('enemy:body',{enemy:e,body:q.enemy,pos:q.pos,tied:true});startSearch(A,q.pos,who);e.freeing=q;q.by=e;e.freeT=0},
  free(e,dt){const q=e.freeing,m=q.enemy;if(!m.yielded){e.freeing=null;return}if(e.rate>0){halt(A,e);e.faceYaw=yawTo(e.pos,e.mem.pos);return}
   if(d2(e.pos,m.pos)<1.35){if(e.path)halt(A,e);e.faceYaw=yawTo(e.pos,m.pos);if(!e.freeT)e.actor.play('valve');e.freeT+=dt;if(e.freeT>(m.tied?3:1.2)){e.freeing=null;rise(m);rearm(m);m.wary=true;m.mem.pos.copy(m.pos);bus.emit('enemy:freed',{enemy:m,by:e});speak('freed',e);startSearch(A,m.pos,[e,m])}return}
   e.faceYaw=null;if(e.arrived&&!e.waiting){if(e.st>12||e.noPath){e.freeing=null;q.by=null;return}go(A,e,m.pos,TYPES[e.type].run*.8)}},
  // Only guards who could see what happened stop trusting her. Do not
  // label collateral blast or burning damage as a deliberate execution.
  shot(e,i){
   const weapon=i.weapon?.id??i.weapon;
   if((i.by??'player')!=='player'||/^(rock|explosion|molotov|fire|vehicle)$/.test(weapon))return;
   const lethal=i.lethal??(e.health<=0),escalated=!!e.prisonerHurt&&lethal;
   if(e.prisonerHurt&&!escalated||e.prisonerKilled)return;
   e.prisonerHurt=true;e.prisonerKilled=lethal;refused.add(e.id);
   const witnesses=[];
   for(const q of A.enemies){
    if(!q.alive||q.asleep||q.script||d3(q.pos,e.pos)>35||A.apart(q.pos,e.pos))continue;
    const dx=e.pos.x-q.pos.x,dz=e.pos.z-q.pos.z;
    if(-dx*Math.sin(q.yaw)-dz*Math.cos(q.yaw)<.2*Math.hypot(dx,dz)||!A.los(q.eye,e.eye))continue;
    refused.add(q.id);witnesses.push(q.id)
   }
   bus.emit('enemy:prisonerHurt',{enemy:e,pos:e.pos.clone(),witnesses,lethal,escalated});
   if(noted)return;noted=true;ctx.stats.shotSurrendered=true;speak('handsUp',null,2.2)
  },
  gone(e){orders.bound.delete(e);e.offTie?.();e.offTie=null;unlist(e);e.yielded=e.tied=false;count()},
  update(){
   orders.update();
   for(const [e,{mesh,at,height,ground}] of falling){
    const h=height-4.905*(A.t-at)**2;
    mesh.position.y=ground+Math.max(0,h);
    if(h<=0)falling.delete(e)
   }
   if(!later.length)return;for(let i=later.length-1;i>=0;i--)if(A.t>=later[i].t){const l=later.splice(i,1)[0];if(!l.e||l.e.alive||l.e.yielded)say(l)}},
  reset(){for(const e of[...guns.keys()])dropMesh(e);later=[];noted=false;refused.clear();orders.reset()},
  snapshot:()=>({refused:[...refused],noted,men:A.enemies.filter(e=>e.yielded&&!e.streetPost).map(e=>({id:e.id,type:e.type,reinf:!!e.reinf,health:e.health,pos:e.pos.toArray(),yaw:e.yaw,tied:!!e.tied,asked:!!e.asked,released:!!e.released,prisonerHurt:!!e.prisonerHurt,
    gun:guns.has(e)?guns.get(e).position.toArray().map((v,i)=>i===1&&falling.has(e)?falling.get(e).ground:v):null}))}),
  restore(s){if(!s)return;for(const id of s.refused||[])refused.add(id);noted=!!s.noted;for(const q of s.men||[]){if(!TYPES[q.type])continue;const w=ctx.world.markers.enemySpawns.find(x=>x.id===q.id),e=A.make({id:q.id,type:q.type,yaw:q.yaw,patrol:[],...w?.loot&&{loot:w.loot}},new Vector3(...q.pos),q.reinf);e.health=q.health;e.yaw=q.yaw;G.yield(e,{quiet:true,gun:q.gun?new Vector3(...q.gun).setY(q.gun[1]-.035):false});prisonerState(e,q)}count()}};
 return G}
