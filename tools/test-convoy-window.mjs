// node tools/gpu.mjs tools/test-convoy-window.mjs [--sim]
// Stage only a normal healthy pair and a player on the curb. Measure the
// opportunity at a downstream cross-section without placing a roadblock.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function probe(sim){
 const g=window.__game,{city:c,input:i,player:p,world:w}=g;
 const {wait}=(await import('/src/player/tests/ghost.js')).controls(g);
 const {along}=await import('/src/city/survey-sites.js');
 const line=w.uptown.roads[0],[carrier,truck]=c.life.traffic,road=truck.road;
 const post=c.posts.approaches.find(q=>q.post==='camera'),draw=g.render;
 const guard=()=>g.ai.enemies.find(e=>e.id==='post-camera'&&e.alive);
 const at=(x,z)=>new g.THREE.Vector3(x,w.groundAt(x,z)+.06,z);
 const near=(d,side)=>at(post.x+post.dx*d-post.dz*side,post.z+post.dz*d+post.dx*side);
 const arc=point=>{
  let best=Infinity,s;
  for(const [j,q] of road.pts.entries()){
   const d=q.distanceToSquared(point);
   if(d<best){best=d;s=j*road.step}
  }
  return s
 };
 const stop=arc(near(0,5.4)),section=arc(at(...along(line,1660,5.4)));
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const round=n=>+n.toFixed(2);
 const events=[],steps=[],times={};
 function state(){
  return {t:round(g.time),guard:guard()?.state,alert:g.ai.alert,wanted:c.occupation.wanted,
   gap:round(carrier.s-truck.s),speed:round(truck.speed),offset:round(truck.s-stop),
   distance:guard()&&round(guard().pos.distanceTo(truck.mesh.position))}
 }
 function aim(q){
  const d=q.clone().sub(p.eye());
  p.yaw=Math.atan2(-d.x,-d.z);p.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
 }
 async function shot(name){
  steps.push({name,...state()});
  if(sim)return;
  for(let j=0;j<4;j++)draw(1/30);
  await new Promise(resolve=>setTimeout(resolve,220));await window.convoyShot(name)
 }
 function until(seconds,done){
  return wait(seconds,()=>{
   if(carrier.s+carrier.half>=section)times.lead??=g.time;
   if(carrier.s-carrier.half>=section)times.tail??=g.time;
   if(truck.s+truck.half>=section)times.truck??=g.time;
   return done()
  })
 }
 try{
  wait(.5);g.render=()=>{};
  if(sim){g.renderer.render(new g.THREE.Scene(),g.camera);wait(.1)}
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  if(!g.weapons.holstered)i.tap('holster');wait(7);
  check(g.story.roaming&&g.ai.isReal&&!p.godMode&&g.weapons.holstered,'Roaming required');
  p.teleport(near(7,13));aim(near(-3,4));wait(1);
  check(wait(7,()=>guard()?.state==='post'&&!guard().asleep),'No active post');
  check(!c.occupation.wanted&&g.ai.alert==='calm'&&section>stop+60,'Invalid approach');
  g.bus.on('city:truckCheck',({stage,observer})=>events.push({stage,observer,...state()}));
  const snap=c.life.snapshot();
  for(const a of [carrier,truck])Object.assign(snap.traffic[a.i],{
   s:stop-45-18*a.i,speed:9,shift:0,stop:0,health:a.max,crew:{driver:2,second:2,wait:0}
  });
  c.life.restore(snap);
  until(7,()=>truck.s-stop>=-16.6);
  const q=guard();
  steps.push({name:'arrival',...state(),duty:!!q?.duty,chat:!!q?.chat,awareness:q?.awareness,
   turn:q?.turnT,limit:truck.limit,stop:truck.stop,occupied:c.roadInspections?.active?.post,
   activity:c.activities?.summary?.()?.id,cargo:c.life.transport.manifest.length});
  check(until(5,()=>events.length),'No braking');
  check(events[0].stage==='brake'&&truck.speed>0,'Expected approach');
  check(until(10,()=>events.length>1)&&events[1].stage==='papers','No check');
  until(.25,()=>false);
  const cab=truck.mesh.position.clone().addScaledVector(truck.dir,1.3);cab.y+=1.45;
  aim(cab);until(.2,()=>false);await shot('papers');
  check(truck.speed<.5&&guard()?.state==='post'&&g.ai.alert==='calm','No calm stop');
  if(!sim){
   i.tap('binoculars');until(.55,()=>false);await shot('optics');
   steps.at(-1).label=document.querySelector('.convoy-readout')?.textContent;
   i.tap('binoculars');until(.25,()=>false)
  }
  check(until(22,()=>events.length>2),'No departure');
  check(events.map(e=>e.stage).join(',')==='brake,papers,clear'&&events.every(e=>e.observer==='post-camera'),'Unexpected inspection');
  const sign=near(-2.6,10);sign.y+=1.25;aim(sign);
  until(1.3,()=>false);await shot('departure');
  check(until(45,()=>times.truck),'Failed to cross');
  times.frontToFront=round(times.truck-times.lead);times.clear=round(times.truck-times.tail);
  check(times.clear>0&&times.frontToFront>times.clear&&truck.speed>2,'No usable gap');
  check(!c.occupation.wanted&&g.ai.alert==='calm'&&!truck.crew.away,'Unexpected alert or dismount');
  if(!sim)check(steps.find(s=>s.name==='optics').label?.includes('Checking in'),'No optic readout');
  return {events,steps,times,errors:g.errors}
 }catch(e){
  await shot('failure');return {events,steps,times,error:e.stack,errors:g.errors}
 }finally{i.clear();g.render=draw}
}
const sim=process.argv.includes('--sim');
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1'+(sim?'&sim=1':''),tag:'convoy-window',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 mkdirSync('shots/milestones',{recursive:true});
 await p.exposeFunction('convoyShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  writeFileSync('shots/milestones/convoy-window-'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(probe,sim);
 console.log(JSON.stringify(result));
 assert.deepEqual([...errors,...result.errors],[]);
 assert.ok(!result.error,result.error)
}finally{await close()}
