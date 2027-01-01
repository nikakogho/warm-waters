// A real-input infiltration from the overlook. Never moves the player or enemies directly.
// The route proves a quiet opening, not an undetected clear of the entire garrison.
export function controls(g,h=1/30){
 const {player:p,input:i}=g;
 const tick=()=>g.step(h*.5,h);
 function wait(t,until){for(let j=0;j<Math.ceil(t/h);j++){tick();if(until?.())return true}return false}
 function look(x,z,pitch=0){
  const a=p.yaw-Math.atan2(p.pos.x-x,p.pos.z-z),k=.0022*(g.settings.sensitivity??1);
  i.look(Math.atan2(Math.sin(a),Math.cos(a))/k,(p.pitch-pitch)/k*(g.settings.invertY?-1:1))
 }
 function walk(x,z,r=.28){
  const distance=()=>Math.hypot(x-p.pos.x,z-p.pos.z);
  look(x,z);tick();i.set('forward',true);
  const ok=wait(2+distance()/1.8,()=>{if(distance()<=r)return true;look(x,z)});
  i.set('forward',false);wait(.16);
  if(!ok)throw Error('blocked going to '+x+','+z)
 }
 function use(q){
  look(q.pos.x,q.pos.z);wait(.2);
  const prompt=p.promptText;i.set('interact',true);wait(1.8);i.set('interact',false);wait(.2);
  if(p.lastInteract?.id!==q.id)throw Error('could not use '+q.id+' ('+prompt+')')
 }
 return {wait,look,walk,use}
}
export function attempt(g,{delay=0,h=1/30,standing=false}={}){
 const {player:p,input:i,ai,stats,bus}=g,m=g.world.markers,{wait,walk,use}=controls(g,h);
 const render=g.render,start=g.time,rescues=p._.move.rescues.length,events=[],off=[],out=[];
 // The shared city also staffs street posts that are not in the mission's own list (city/posts.js).
 const living=()=>ai.enemies.filter(e=>e.alive),garrison=()=>g.mission.enemies.every(q=>living().some(e=>e.id===q.id)),guards=living().length;
 const pos=()=>p.pos.toArray().map(n=>+n.toFixed(2));
 for(const key of ['ai:sighting','alert','captive:freed','alarm:disabled'])off.push(bus.on(key,e=>events.push([+(g.time-start).toFixed(1),key,e.enemyId||e.level||e.id,pos()])));
 try{
  if(g.mission.id!=='baths'||!ai.isReal||!p.isReal||p.godMode||p.pos.distanceTo(m.playerSpawn.pos)>1||!garrison())throw Error('start a fresh Baths run with damage enabled');
  g.render=()=>{};
  wait(.3+delay);walk(-120.6,17.6,.85);i.tap('interact');wait(.15);
  if(p.mode!=='zip'||!wait(18,()=>p.mode==='walk'))throw Error('missed cable '+p.promptText);
  if(!standing)i.tap('crouch');wait(.32);
  walk(-36.5,-31.5);walk(-37.5,-30.5);walk(-37.6,-22.6);walk(-39.1,-22.6);
  walk(-42,-28.9);walk(-43.8,-29);use(m.cages.find(c=>c.id==='c2'));
  walk(-39,-36.8);use(m.alarms.find(a=>a.id==='alarmNorth'));wait(2);
  if(!events.some(e=>e[1]==='captive:freed'&&e[2]==='c2')||!ai.alarmDisabled('alarmNorth'))throw Error('objectives missing');
  const cage=m.cages.find(c=>c.id==='c2');
  if(!g.nav.path(cage.pos,m.extraction.pos)?.length)throw Error('no escape path for Zaira');
  if(!garrison()||living().length!==guards||!p.alive||p.godMode||p._.move.rescues.length!==rescues||stats.kills||stats.detected||stats.alarms||events.some(e=>e[1]==='ai:sighting'))throw Error('compromised');
  out.push('ok   rescued Zaira and cut north alarm unseen, '+living().length+' live guards, '+(g.time-start).toFixed(1)+'s')
 }catch(e){
  // Shot dead after a sighting, the bot stops wherever it is. That is a run that was seen, not a blocked route.
  const shot=!p.alive&&events.some(e=>e[1]==='ai:sighting')&&e.message!=='compromised';
  out.push('FAIL '+(shot?'compromised, shot: ':'')+e.message+' at '+pos()+' '+JSON.stringify(events.slice(0,6)))}
 finally{g.render=render;i.clear();for(const fn of off)fn()}
 return out[0]
}

// Patrol timing is stochastic. Require one actual success and preserve failures for inspection.
// Use run(g,{delays:[0,5,15,30],all:true}) to report every start, or {delay:30} for a single trial.
export function run(g,{delay,delays=delay==null?[0,5,15]:[delay],all=false,...opts}={}){
 const results=[],difficulty=g.difficultyId;
 for(const seconds of delays){
  if(results.length){g.startMission(difficulty,{skipIntro:true});g.step(.1)}
  const result=attempt(g,{delay:seconds,...opts});
  results.push({seconds,result});
  if(result.startsWith('ok')&&!all)break;
  if(result.startsWith('FAIL')&&!result.startsWith('FAIL compromised'))break;
 }
 const successes=results.filter(r=>r.result.startsWith('ok')).length;
 const feasible=successes>0&&results.every(r=>r.result.startsWith('ok')||r.result.startsWith('FAIL compromised'));
 return [(feasible?'ok   ':'FAIL ')+successes+'/'+results.length+' unseen. '+results.map(r=>r.seconds+'s '+r.result).join(' | ')]
}
