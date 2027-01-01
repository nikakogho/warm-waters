// WW_PACKAGED=1 node tools/gpu.mjs tools/test-relay-west.mjs
// Stage Stairs free roam and the start on the public pavement. Use a
// standard crossbow, real patrols and normal movement/interaction thereafter.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';

async function exercise(){
 const g=window.__game,{city:c,input:i,player:p,weapons:w}=g;
 const {wait,walk}=(await import('/src/player/tests/ghost.js')).controls(g);
 const s=g.world.uptown.subsurface.relay,r=c.relay,V=g.THREE.Vector3;
 const draw=g.render,start=g.time,steps=[],events=[],round=n=>+n.toFixed(2);
 const check=(ok,why)=>{if(!ok)throw Error(why)},time=()=>round(g.time-start);
 const pos=q=>q.toArray().map(round),men=()=>g.ai.enemies.filter(e=>e.relayGuard===s.id&&e.alive);
 const posts=()=>men().map(e=>[e.id,e.state,pos(e.pos),round(e.awareness),g.physics.lineOfSight(p.eye(),e.eye)]);
 function log(stage,extra={}){
  steps.push({stage,t:time(),at:pos(p.pos),hp:p.health,alert:g.ai.alert,prompt:p.promptText,...extra})
 }
 async function shot(name){
  for(let j=0;j<4;j++)draw(1/30);
  await new Promise(r=>setTimeout(r,170));await window.relayShot(name)
 }
 function aim(q){
  const d=q.clone().sub(p.eye());
  p.yaw=Math.atan2(-d.x,-d.z);p.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
 }
 function go(x,z,r=.23){
  walk(x,z,r);check(p.alive&&p.mode==='walk'&&p.grounded,'Interrupted at '+[x,z])
 }
 const room=(x,z)=>go(s.x+x,s.z+z,.16);
 async function use(name,hold){
  aim(s[name]);wait(.17);log(name,{guards:posts()});await shot(name);
  const q=p._.interact.current,id=s.id+'-'+name;
  check(q?.id===id&&!q.deny&&q.hold===hold,'No prompt for '+name);
  const last=p.lastInteract;
  i.set('interact',true);wait(hold+.28,()=>p.lastInteract!==last);i.clear();wait(.16);
  check(p.lastInteract!==last&&p.lastInteract?.id===id,'Failed E at '+name)
 }
 // Check a visible firing lane before aiming. Never fire through a wall or
 // freeze a moving guard. A survivor may spot the player and call for help.
 function cover(x,z,seconds){
  aim(s.at(x,z,1.28));wait(.14);
  function visible(){
   const eye=p.eye();
   return men().find(e=>{
    const d=e.eye.clone().sub(eye).normalize();
    return -Math.sin(p.yaw)*d.x-Math.cos(p.yaw)*d.z>.48&&g.physics.lineOfSight(eye,e.eye)
   })
  }
  if(!wait(seconds,()=>!!visible()))return;
  const e=visible(),prev=e.eye.clone();
  const target=()=>{
   const t=p.eye().distanceTo(e.eye)/62;
   const lead=e.eye.clone().sub(prev).multiplyScalar(30*t).clampLength(0,.65);
   prev.copy(e.eye);
   return e.eye.clone().add(lead).setY(e.eye.y-.03+3.5*Math.max(0,t-25/62)**2)
  };
  i.set('aim',true);wait(.42,()=>{aim(target())});
  if(!e.alive||!g.physics.lineOfSight(p.eye(),e.eye)){i.clear();return}
  log('bolt',{guard:e.id,range:round(p.pos.distanceTo(e.pos)),mag:w.current.mag});
  g.scene.updateMatrixWorld(true);i.set('fire',true);wait(.1,()=>{aim(target())});i.clear();
  wait(.45);if(!w.current.mag)i.tap('reload');
  wait(2.7,()=>w.current.mag&&!w.reloading);wait(.32);
  check(p.alive,'Fell covering '+e.id)
 }
 const known=()=>['liberty','rustaveli'].flatMap(d=>c.war.list(d).filter(t=>c.war.known(t.id)).map(t=>t.id));
 try{
  for(let j=0;j<5;j++)g.step(1/30);g.render=()=>{};
  for(const stage of ['roof','scout','power','radios','out'])g.story.advance(stage);
  wait(.7);g.story.hush();
  const top=g.world.groundAt(-909,-825);
  p.teleport(new V(-909,top+.06,-825),Math.PI);
  if(!w.holstered)i.tap('holster');
  wait(1.3);
  check(p.alive&&g.ai.isReal&&!p.godMode&&g.story.roaming&&w.holstered,'Bad start');
  const rescues=p._.move.rescues.length;
  function observe(e){
   if(!e?.pos)return;
   const y=g.world.uptown.ground(e.pos.x,e.pos.z);
   return {id:e.id,at:pos(e.pos),surface:Number.isFinite(y)?round(y):null,home:e.home&&pos(e.home),
    los:g.physics.lineOfSight(e.eye,p.eye())}
  }
  const traffic=()=>g.ai.enemies.filter(e=>e.alive&&!e.relayGuard&&e.pos.x>=-913&&e.pos.x<=-880&&
   e.pos.z>=-826&&e.pos.z<=-732).map(observe);
  for(const k of ['ai:sighting','enemy:killed','enemy:hit','city:fortAlarm','interact','city:tunnelOpen','player:damaged'])
   g.bus.on(k,e=>{
    const source=e.enemy||g.ai.enemies.find(t=>t.id===e.enemyId);
    events.push([time(),k,e.enemyId||e.id||e.type,pos(p.pos),observe(source),e.from?.toArray&&pos(e.from),e.part])
   });
  aim(s.at(-54,-86,7));log('street');await shot('street');
  go(-909,-822);go(-909,-810);log('below');go(-909,-786);go(-885,-786);go(-885,-735);
  aim(s.at(-12,0,1.4));wait(.2);
  const paths=g.ai.debug.paths;
  const nav=s.men.map(m=>{
   const n=g.nav.nearest(m.pos,2);
   return [m.id,n&&paths.comp[n.id],n&&round(n.y-m.pos.y),!!paths.snap(m.pos,new V(),2)]
  });
  log('west',{guards:posts(),nav,traffic:traffic()});await shot('west');
  check(men().length===4&&men().every(e=>Math.abs(e.pos.y-s.y)<.25),'Missing underground guards');
  check(!r.snapshot().code&&!r.snapshot().sent,'Free intel on approach');
  i.tap('slot4');wait(.95);check(!w.holstered&&w.current.id==='crossbow','Crossbow unavailable');
  i.tap('crouch');wait(.3);
  room(-15.2,1.3);cover(-8,2.8,1);cover(-8,2.8,.25);
  room(-9,0);room(-9,-4.9);cover(-4,-8,.35);cover(-12,-8,.3);
  room(-9,-8);room(-11,-9.81);await use('desk',1.2);
  check(r.snapshot().code&&!r.snapshot().sent&&r.target()?.x===s.board.x,'No switchboard lead');
  room(-9,-8);room(-9,-2.7);cover(9,-2.8,.45);
  // Clear the printer's south sight line before turning our back on it.
  room(-1.9,-2.7);room(-1.9,2.74);room(0,5.15);
  cover(8,8,.5);cover(-7,8,.5);
  room(0,2.74);room(1.58,2.74);room(1.58,0);
  const xp=c.progression.xp,before=known();
  await use('board',3);
  const marks=known().filter(id=>!before.includes(id)),reward=c.progression.xp-xp;
  log('decoded',{marks,reward,guards:posts(),traffic:traffic()});
  check(r.snapshot().sent&&c.progression.claimed('relay6:decoded')&&reward===150&&!r.target(),'Bad decode');
  check(marks.length===2,'Expected two fresh support leads');
  room(1.58,-2.7);room(-2,-2.7);room(-9,0);room(-16,0);
  if(p.crouched)i.tap('crouch');wait(.4);
  if(!w.holstered)i.tap('holster');wait(.5);
  go(-885,-735);go(-885,-786);log('bend',{traffic:traffic()});go(-909,-786);go(-909,-810);go(-909,-825);
  log('exit',{rescues:p._.move.rescues.length-rescues});await shot('exit');
  check(Math.abs(p.pos.y-top)<.3&&p._.move.rescues.length===rescues,'Wrong exit elevation or recovery');
  let saved=c.save();
  if(!saved){
   wait(90,()=>!p.alive||(saved=c.save()));
   check(saved,'Unsafe save')
  }
  log('saved');
  return {steps,events,errors:g.errors,position:p.pos.toArray(),marks}
 }catch(err){
  i.clear();log('failure',{guards:posts(),state:r.snapshot()});await shot('failure');
  return {steps,events,errors:g.errors,error:err.stack}
 }finally{i.clear();g.render=draw}
}

const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'relay-west',args:['--ww-hidden','--mute-audio']});
const ready=()=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:230000});
try{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));await ready();
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 mkdirSync('shots/relay-west',{recursive:true});
 await p.exposeFunction('relayShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  writeFileSync('shots/relay-west/'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(exercise);
 console.log(JSON.stringify(result));assert.deepEqual([...errors,...result.errors],[]);assert.ok(!result.error,result.error);
 await p.reload();await ready();
 const loaded=await p.evaluate(({position,marks})=>{
  const g=window.__game;g.step(1,1/30);
  const c=g.city;
  return {errors:g.errors,playing:g.state==='playing'&&g.story.roaming,grounded:g.player.grounded,
   distance:g.player.pos.distanceTo(new g.THREE.Vector3(...position)),receipt:c.progression.claimed('relay6:decoded'),
   marks:marks.every(id=>c.war.known(id)),state:c.relay.snapshot()}
 },{position:result.position,marks:result.marks});
 console.log('Reload',JSON.stringify(loaded));assert.deepEqual([...errors,...loaded.errors],[]);
 assert.ok(loaded.playing&&loaded.grounded&&loaded.distance<3&&loaded.receipt&&loaded.marks&&loaded.state.code&&loaded.state.sent)
}finally{await close()}
