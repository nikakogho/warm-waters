// WW_PACKAGED=1 node tools/gpu.mjs tools/test-natural-patrol.mjs [--order]
// Stage the Stairs completion and a player van at the curb. No edits to the
// traffic, crew, AI, timetables or road. Real input from the driver's door.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';

async function observe(order){
 const g=window.__game,{input:i,player:p,world:w,city:c,vehicles:v}=g;
 const {wait,walk}= (await import('/src/player/tests/ghost.js')).controls(g);
 const {roadObstacle}=await import('/src/city/roadblock-geometry.js');
 const V=(...a)=>new g.THREE.Vector3(...a);
 const at=(x,z,h=.06)=>V(x,w.groundAt(x,z)+h,z);
 const point=(s,y,h)=>at(...w.uptown.along(w.uptown.roads[0],s,y),h);
 const van=v.cars.find(a=>a.id==='east-transport'),b=van.body;
 const aim=q=>{
  const d=q.clone().sub(p.eye());
  p.yaw=Math.atan2(-d.x,-d.z);p.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
 };
 const check=(ok,n)=>{if(!ok)throw Error(n)};
 const draw=g.render,steps=[],events=[],round=x=>+x.toFixed(2);
 let a;
 const record=name=>steps.push({name,t:round(g.time),speed:round(a.speed),range:round(a.mesh.position.distanceTo(b.pos)),
    blocked:!!roadObstacle(a,van)?.blocked,vanSpeed:round(b.speed),crew:a.crew.snapshot(),alert:g.ai.alert,
    lane:a.road.district,hp:p.health,reservation:c.life.snapshot().patrolSchedule.reservation?.id});
 try{
  wait(.5);g.render=()=>{};
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  if(!g.weapons.holstered)i.tap('holster');
  p.teleport(point(1780,10));aim(point(1660,5.2));wait(.7);
  check(g.story.roaming&&g.ai.isReal&&!p.godMode&&g.weapons.holstered,'Invalid start');
  a=c.life.traffic.find(m=>m.id?.startsWith('patrol-patrol')&&!m.away);
  check(a,'No first patrol');
  const side=a.s<a.road.length/2?1:-1,goal=point(1660,4.3*side),curb=point(1660,10*side,.85);
  b.place(curb,Math.atan2(curb.x-goal.x,curb.z-goal.z));
  const door=b.world(V(-1.9,0,-.85),V());
  p.teleport(at(door.x,door.z));aim(b.pos);wait(.75);
  record('curb');
  check(a.road.district==='rustaveli'&&a.mesh.visible&&a.speed>4&&
   goal.clone().sub(a.mesh.position).dot(a.dir)>40,'No approaching patrol');
  aim(van.door);wait(.2);i.tap('interact');wait(.5);
  check(v.mine===van&&p.mode==='drive','Failed entry');
  check(wait(25,()=>a.mesh.position.distanceTo(goal)<56),'No approach');
  record('drive');
  const distance=()=>Math.hypot(goal.x-b.pos.x,goal.z-b.pos.z);
  i.set('forward',true);
  check(wait(4,()=>distance()<=1.6),'Did not reach lane');
  i.clear();i.set('back',true);wait(1,()=>b.fwd<.5);
  i.clear();i.set('jump',true);wait(.5);i.clear();
  record('park');check(b.speed<.6&&distance()<2,'Failed parking');
  i.tap('interact');wait(.65);check(!v.mine&&p.mode==='walk','Failed exit');
  const id='roadblock-'+a.id,guard=()=>g.ai.enemies.find(e=>e.id===id);
  for(const key of ['city:roadblock','enemy:ordered','enemy:surrender'])g.bus.on(key,q=>events.push([round(g.time),key,q.stage,q.enemy?.id||q.id]));
  check(wait(12,()=>a.speed<.25&&roadObstacle(a,van)?.blocked),'No physical stop');
  record('stop');
  check(wait(14,()=>guard()?.checkingVan&&a.crew.away),'No investigation');
  record('inspect');
  const e=guard(),target=()=>aim(e.pos.clone().add(V(0,1.12,0)));
  target();wait(.15);
  check(!a.crew.snapshot().second&&!a.driverOut&&p.health===100,'Missing seat transfer');
  for(let j=0;j<4;j++)draw(1/30);
  await new Promise(r=>setTimeout(r,180));await window.snap();
  if(!order)return {id:a.id,steps,events,errors:g.errors};
  const from=e.pos.clone().addScaledVector(e.pos.clone().sub(b.pos).setY(0).normalize(),3.42);
  walk(from.x,from.z,.2);target();wait(.2);
  i.tap('holster');wait(.65);target();i.set('aim',true);wait(.35);
  const {cover,holdUp}=await import('/src/city/roadblock-order.js');
  record('aim');Object.assign(steps.at(-1),{raid:!!c.armyRaids?.scene,cover:cover(g,a,e),
   awareness:e.awareness,sees:e.sees,yaw:e.yaw,from:p.pos.toArray(),rangeToGuard:p.eye().distanceTo(e.pos),prompt:p.promptText,will:g.ai.debug.yields.will(e),
   surprise:holdUp(g,a,e,p.eye(),e.pos.clone().add(V(0,1.12,0)).sub(p.eye()).normalize(),false)});
  check(e.checkingVan&&g.weapons.aiming&&g.ai.alert==='calm','Lost surprise');
  i.tap('order');check(wait(1,()=>{target();return e.yielded}),'Refused');
  record('yield');return {id:a.id,steps,events,errors:g.errors}
 }catch(e){
  if(a)record('failure');
  return {error:e.message,steps,events,errors:g.errors}
 }finally{g.render=draw;i.clear()}
}

const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'natural-patrol',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:220000});
 await p.exposeFunction('snap',async()=>{
  const data=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64'));
  mkdirSync('shots/milestones',{recursive:true});
  writeFileSync('shots/milestones/natural-patrol.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(observe,process.argv.includes('--order'));
 console.log(JSON.stringify(result));assert.deepEqual(result.errors,[]);assert.ok(!result.error,result.error)
}finally{await close()}
