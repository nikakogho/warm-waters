// Checkpoints. request() at a story beat; the save happens once things are calm. One snapshot in memory (death screen) and on disk (Continue).
// Story state comes from story.snapshot()/restore(). Weapons, player, ai and world are read here through their public properties;
// any of them (or a part of the player or weapons) may add snapshot()/restore(s) for state of its own, see extras().
import {DIFFICULTY} from '../core/difficulty.js';
const KEY='warm-water-checkpoint-1',V=1,MISSION='abanotubani',KEEP=new Set(['ammo','medkit','intel','alarm','cage']),CALM=/^(post|patrol|return)$/,POST_GAP=10;
const copy=s=>JSON.parse(JSON.stringify(s)),num=Number.isFinite,vec=a=>Array.isArray(a)&&a.length===3&&a.every(num);
export function createCheckpoints(ctx,story){const{bus,THREE}=ctx,V3=a=>new THREE.Vector3(...a),M=()=>ctx.world.markers,a=new THREE.Vector3();let mem=null,shelf=null,want=null,t=0,calmT=0;
 const spawnOf=id=>M().enemySpawns?.find(s=>s.id===id),post=e=>!e.reinf&&spawnOf(e.id)?.pos||e.home||e.pos;
 function extras(){const P=ctx.player,W=ctx.weapons,L=[['weapons',W],['ai',ctx.ai],['player',P],['world',ctx.world]];for(const k in P._||{})L.push(['player.'+k,P._[k]]);for(const k of['ball','traps','fx'])L.push(['weapons.'+k,W[k]]);return L}
 // ---- is this a good moment? Nobody alert, nothing in the air, feet on the ground, and no soldier's post right in front of us (they return to their posts on a restore)
 function quiet(){const P=ctx.player,W=ctx.weapons,ai=ctx.ai;if(ctx.state!=='playing'||story.phase==='scout'||!P.alive||P.mode!=='walk'||!P.grounded||P.healing>0||W.throwing)return false;
  if(ai.alert!=='calm'||ai.grenades?.length||W.ball?.live?.length||W.ball?.fires?.length)return false;
  const eye=P.eye();for(const e of ai.enemies){if(!e.alive)continue;if(!CALM.test(e.state)||e.awareness>.2)return false;a.copy(post(e));a.y+=1.6;if(a.distanceTo(eye)<POST_GAP&&ctx.physics.lineOfSight(a,eye))return false}return true}
 // ---- capture
 function snapshot(why=''){const P=ctx.player,W=ctx.weapons,ai=ctx.ai,A=ai.debug,s={v:V,mission:MISSION,why,difficulty:ctx.difficultyId||'rebel'};
  s.player={pos:P.pos.toArray(),yaw:P.yaw,pitch:P.pitch,health:P.health,medkits:P.medkits,rocks:P.rocks,crouched:!!P.crouched};
  s.weapons={current:W.current?.id,slots:W.slots.map(w=>({id:w.id,mag:w.mag,reserve:w.reserve})),stock:{...W.throwables}};
  s.enemies=ai.enemies.filter(e=>e.alive).map(e=>({id:e.id,type:e.type,health:e.health,tagged:!!e.tagged,radioed:!!e.radioed,reinf:!!e.reinf,pos:post(e).toArray(),yaw:e.postYaw??e.yaw}));
  s.raised=!!ai.alarmRaised;s.waves=(A?.pending||[]).map(w=>({count:w.count,t:Math.max(0,w.t-A.t)}));
  s.alarmsCut=(M().alarms||[]).filter(x=>ai.alarmDisabled(x.id)).map(x=>x.id);s.barrels=[...W.ball?.gone||[]];s.used=[...P._?.interact?.used||[]].filter(k=>KEEP.has(k.split(':')[0]));
  s.stats={...ctx.stats};delete s.stats.startTime;s.story=story.snapshot();s.extra={};for(const[k,o]of extras())if(typeof o?.snapshot==='function')try{s.extra[k]=o.snapshot()}catch(e){console.error('checkpoint',k,e)}
  return copy(s)}
 // ---- check: wrong version, another map or damaged data is no save at all
 function valid(s){try{return!!s&&s.v===V&&s.mission===MISSION&&Object.hasOwn(DIFFICULTY,s.difficulty)&&vec(s.player.pos)&&ctx.world.bounds.containsPoint(V3(s.player.pos))&&['yaw','pitch','health','medkits','rocks'].every(k=>num(s.player[k]))&&s.player.health>0
   &&s.weapons.slots.every(w=>num(w.mag)&&num(w.reserve))&&Object.values(s.weapons.stock).every(num)&&s.enemies.every(e=>num(e.health)&&vec(e.pos)&&(e.reinf||!!spawnOf(e.id)))
   &&s.waves.every(w=>num(w.t)&&num(w.count))&&[s.alarmsCut,s.barrels,s.used].every(Array.isArray)&&!!s.stats&&story.valid(s.story)}catch{return false}}
 function read(){let s=null;try{s=JSON.parse(localStorage.getItem(KEY))}catch{/* unreadable */}return valid(s)?s:valid(shelf)?shelf:null}
 function save(why){const s=snapshot(why);if(!valid(s)){console.warn('checkpoint: not saved, state looks wrong');return null}mem=s;shelf=null;try{localStorage.setItem(KEY,JSON.stringify(s))}catch{shelf=s}want=null;ctx.ui.toast?.('Checkpoint saved','good');bus.emit('checkpoint',{why});return s}
 // ---- restore, after a full reset. emitTo() reaches one system only: no sounds, toasts, dialogue or counting
 function apply(s){const P=ctx.player,W=ctx.weapons,ai=ctx.ai,A=ai.debug,w=ctx.world,p=s.player;
  P.teleport(V3(p.pos),p.yaw);P.pitch=p.pitch;P.health=Math.min(P.maxHealth,p.health);P.lowHealth=P.health<=25;P.medkits=p.medkits;P.rocks=p.rocks;P._?.move?.setCrouch?.(p.crouched);
  for(const q of s.weapons.slots){const o=W.slots.find(o=>o.id===q.id);if(o){o.mag=q.mag;o.reserve=q.reserve}}for(const k in s.weapons.stock)if(k in W.throwables)W.throwables[k]=s.weapons.stock[k];if(s.weapons.current!==W.current?.id)W.select(s.weapons.current);
  ai.enemies.forEach((e,i)=>{const q=s.enemies.find(q=>q.id===e.id&&q.type===e.type);if(!q)return;e.health=Math.min(e.maxHealth,q.health);e.radioed=q.radioed;e.reinf=q.reinf;if(q.tagged){e.tagged=true;P.tagged.push(e);e.actor?.highlight?.(true)}});
  if(A){A.raised=s.raised;for(const q of s.waves)A.pending.push({t:A.t+q.t,count:q.count})}
  for(const id of s.alarmsCut){w.setAlarmDisabled?.(id);bus.emitTo('ai','alarm:disabled',{id})}
  for(const id of s.barrels){W.ball?.gone?.add(id);w.removeExplosive?.(id)}
  for(const k of s.used){P._?.interact?.used?.add(k);const i=k.indexOf(':'),kind=k.slice(0,i),id=k.slice(i+1);if(['ammo','medkit','intel'].includes(kind))bus.emitTo('world','pickup',{kind,id})}
  Object.assign(ctx.stats,s.stats);ctx.stats.startTime=ctx.time-(s.stats.time||0);story.restore(s.story);
  if(story.canRaiseFlag){bus.emitTo('player','outpost:cleared');if(ctx.audio)ctx.audio.cleared=true}
  const by=new Map(extras());for(const k in s.extra||{})try{by.get(k)?.restore?.(copy(s.extra[k]))}catch(e){console.error('checkpoint',k,e)}}
 return{key:KEY,snapshot,valid,save,quiet,get memory(){return mem},get pending(){return want},read,
  request(why){want=why;calmT=0},
  // Whole restore: the garrison is spawned from the survivors only. False = nothing usable, the caller starts afresh.
  resume(from){if(!valid(from))return false;const s=copy(from),m=M(),all=m.enemySpawns;
   m.enemySpawns=s.enemies.map(e=>e.reinf?{id:e.id,type:e.type,pos:V3(e.pos),yaw:e.yaw,patrol:[]}:spawnOf(e.id));
   try{ctx.reset()}finally{m.enemySpawns=all}
   try{apply(s)}catch(e){console.error('checkpoint: restore failed',e);return false}mem=s;return true},
  reset(){mem=null;want=null;t=calmT=0},
  clear(){mem=shelf=want=null;try{localStorage.removeItem(KEY)}catch{/* fine */}},
  update(dt){if(!want||(t+=dt)<.25)return;const d=t;t=0;calmT=quiet()?calmT+d:0;if(calmT>=1)save(want)}}}
