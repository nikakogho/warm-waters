// Real inspection and carrier fire in the survey. Stage the approach, then
// relocate the van and restore its actual report near a stopped APC to isolate
// the warning, bailing out and staying put. No injected sightings or fire.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
// --sim omits scans and frames. --pair repeats the same inputs in two fresh
// profiles and compares actual navigation, plate timings and shots.
const pair=process.argv.includes('--pair');
async function run(sim){
const t=performance.now();
const {p,close}=await open({page:'?city=1&mission=stairs&survey=1&auto=1&hold=1'+(sim?'&sim=1':''),tag:'plate-watch',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:220000,polling:150});
 const boot=Math.round(performance.now()-t);
 const probe=await p.evaluate(async pair=>{
  const g=window.__game;
  if(!pair)return {sim:!!g.simOnly};
  const {hashParts,timings}=await import('/src/core/baked.js');
  const {packNav}=await import('/src/core/nav-bake.js');
  return {sim:g.simOnly,slots:g.mats.slots.length,sets:g.world.scans.sets.length,hit:timings.nav.hit,
   graph:await hashParts(packNav(g.nav)),nodes:g.nav.nodes.length,
   player:g.player.pos.toArray(),actors:g.ai.enemies.map(e=>e.id),traffic:g.city.life.traffic.map(a=>a.id)}
 },pair);
 assert.equal(probe.sim,sim);
 const start=performance.now();
 const result=await p.evaluate(()=>{
  const g=window.__game,{player:P,input:I,vehicles:V,weapons:W}=g;
  const draw=g.render,fire=W.enemyFire,L=g.city.life,desk=g.city.occupation;
  const events=[],shots=[];
  let elapsed=0;
  const step=s=>{for(let i=0;i<Math.round(s*60);i++){elapsed+=1/60;g.step(1/60,1/60)}};
  const point=(x,z,h=0)=>new g.THREE.Vector3(x,g.world.groundAt(x,z)+h,z);
  g.bus.on('city:inspection',e=>events.push([e.stage,elapsed]));
  for(const event of ['plateWarning','plateMatched'])g.bus.on('city:'+event,e=>events.push([event,elapsed,e.id,desk.heat]));
  W.enemyFire=(o,d,i)=>{if(i.enemy?.id==='boulevard-apc')shots.push([elapsed,L.alerted]);return fire(o,d,i)};
  try{
   g.step(.1);g.step(.1);g.render=()=>{};P.godMode=true;
   if(!W.holstered)I.tap('holster');
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   step(1.25);
   const v=V.cars.find(c=>c.id==='east-transport');
   const {x,z,dx,dz}=g.city.posts.approaches.find(q=>q.post==='park');
   const yaw=Math.atan2(-dx,-dz);
   P.teleport(point(x-dx*26+dz*5,z-dz*26-dx*5,.1),yaw);
   v.body.place(point(x-dx*26,z-dz*26,1.12),yaw);
   step(.65);
   if(!V.driver.enter(v))throw Error('van occupied');
   v.body.vel.set(12*dx,0,12*dz);
   for(let i=0;i<240&&!desk.snapshot().plateWatch;i++)step(1/60);
   const report=structuredClone(desk.snapshot());
   const approach=(v.body.pos.x-x)*dx+(v.body.pos.z-z)*dz;
   if(!report.plateWatch)return {events,shots,report,approach,errors:g.errors};
   V.driver.leave({force:true});
   const apc=L.traffic[0];
   apc.stop=20;apc.speed=0;
   const a=apc.mesh.position.clone(),d=apc.dir.clone(),target=a.clone().addScaledVector(d,21);
   const face=Math.atan2(d.x,d.z);
   P.teleport(point(target.x+d.z*5,target.z-d.x*5,.1),face);
   v.body.place(point(target.x,target.z,1.12),face);
   desk.restore({});step(.7);
   if(!V.driver.enter(v))throw Error('cannot re-enter van');
   I.set('jump',true);step(1.9);
   const clean=events.length;
   desk.restore(report);step(.75);
   V.driver.leave({force:true});step(1.7);
   const left={events:events.length,shots:shots.length,tracking:desk.plateWatch.tracking};
   if(!V.driver.enter(v))throw Error('cannot re-enter after escape');
   desk.restore(report);step(3.3);
   return {events,shots,report:report.plateWatch,clean,left,apc:a.toArray(),car:v.body.pos.toArray(),errors:g.errors}
  }finally{I.clear();W.enemyFire=fire;g.render=draw}
 });
 const check=Math.round(performance.now()-start);
 console.log(JSON.stringify({sim,boot,check,...result}));
 assert.deepEqual(result.errors,[]);
 assert.equal(result.report.id,'east-transport');
 assert.equal(result.clean,2);
 assert.deepEqual(result.left,{events:3,shots:0,tracking:false});
 assert.deepEqual(result.events.map(e=>e[0]),['ordered','refused','plateWarning','plateWarning','plateMatched']);
 const [,warning,id,heat]=result.events[3],[,match,,matchedHeat]=result.events[4];
 assert.equal(id,'east-transport');
 assert.equal(heat,0);assert.equal(matchedHeat,0);
 assert.ok(match-warning>=1.499&&result.shots.length&&result.shots[0][0]>=match&&!result.shots[0][1]);
 return {probe,result}
}finally{await close()}
}
if(pair){
 const a=await run(false),b=await run(true);
 const {sim,slots,sets,...full}=a.probe;
 console.log('Full scans',slots,sets,'graph',full.nodes,full.graph);
 assert.ok(slots&&sets);
 assert.deepEqual(b.probe,{sim:true,slots:0,sets:0,...full});
 assert.deepEqual(b.result,a.result)
}else await run(process.argv.includes('--sim'))
