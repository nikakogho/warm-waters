// node tools/gpu.mjs tools/test-roadblock.mjs [--sim]
// Rewind the traffic approach, park the player van across its lane, observe
// on foot and move the van back to its bay. No NPC, stop or path edits.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function probe(sim){
 const g=window.__game,{city:c,input:i,player:p,world:w,vehicles:v}=g;
 const {wait,look}=(await import('/src/player/tests/ghost.js')).controls(g);
 const {along}=await import('/src/city/survey-sites.js');
 const {roadObstacle}=await import('/src/city/roadblock-geometry.js');
 const line=w.uptown.roads[0],truck=c.life.traffic[1],road=truck.road;
 const van=v.cars.find(k=>k.id==='east-transport'),b=van.body;
 const draw=g.render,steps=[],check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const soldier=()=>g.ai.enemies.find(e=>e.id==='roadblock-'+truck.id);
 const passenger=truck.mesh.getObjectByName('Co-driver · '+truck.id);
 const driver=truck.mesh.getObjectByName('Driver · '+truck.id);
 const distance=()=>soldier()?.pos.distanceTo(b.pos)??Infinity;
 const round=n=>Math.round(n*100)/100;
 const state=()=>({t:round(g.time),speed:round(truck.speed),s:round(truck.s),shift:round(truck.shift),
  stop:truck.stop,blocked:!!roadObstacle(truck,van)?.blocked,alert:g.ai.alert,wanted:c.occupation.wanted,
  away:truck.crew.away,driver:driver?.visible,passenger:passenger?.visible,
  guard:soldier()?.state,distance:round(distance()),guardPos:soldier()?.pos.toArray().map(round)});
 async function shot(name){
  steps.push({name,...state()});
  if(sim)return;
  for(let j=0;j<4;j++)draw(1/30);
  await new Promise(resolve=>setTimeout(resolve,220));await window.roadblockShot(name)
 }
 const point=(s,offset,h=.06)=>{
  const [x,z]=along(line,s,offset);
  return new g.THREE.Vector3(x,w.groundAt(x,z)+h,z)
 };
 try{
  wait(.5);g.render=()=>{};
  // Weapons only leave prewarm once a renderer frame has elapsed.
  if(sim){g.renderer.render(new g.THREE.Scene(),g.camera);wait(.1)}
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  if(!g.weapons.holstered)i.tap('holster');wait(7);
  check(g.story.roaming&&g.ai.isReal&&!p.godMode&&g.weapons.holstered,'Roaming required');
  const bay=b.pos.clone(),yaw=b.yaw,aim=point(1660,5.4);
  // Outbound. Positive shift in the convoy points toward the median.
  // The van is crosswise, projecting 2.6m sideways into the passing line.
  let best=Infinity,arc;
  for(const [j,q] of road.pts.entries()){
   const d=q.distanceToSquared(aim);
   if(d<best){best=d;arc=j*road.step}
  }
  const parked=point(1660,4.3,.85),observer=point(1657,12.3);
  b.place(parked,Math.atan2(parked.x-aim.x,parked.z-aim.z));
  p.teleport(observer,Math.atan2(observer.x-aim.x,observer.z-aim.z));p.pitch=-.14;
  const snap=c.life.snapshot();
  Object.assign(snap.traffic[0],{s:arc+100,speed:9,stop:0,shift:0});
  Object.assign(snap.traffic[1],{s:arc-36,speed:9,stop:0,shift:0});
  c.life.restore(snap);
  wait(1.2);
  check(truck.speed>4&&!truck.driverOut&&driver.visible&&passenger.visible,'No moving crew');
  check(wait(10,()=>truck.speed<.5&&roadObstacle(truck,van)?.blocked),'No physical braking');
  const stopped=g.time;
  check(!truck.stop&&!soldier()&&passenger.visible,'Premature dismount');
  const mid=point(1656,4.7);look(mid.x,mid.z,-.1);wait(.2);
  await shot('braked');
  check(wait(10,()=>truck.crew.away&&soldier()?.alive),'No co-driver');
  const elapsed=g.time-stopped,from=distance(),origin=truck.mesh.position.clone();
  // Let the new actor complete its first animation update.
  wait(.2);await shot('exit');
  check(elapsed>4&&elapsed<8&&!passenger.visible&&driver.visible,'Wrong rider or delay');
  check(wait(9,()=>distance()<from-1.2),'Did not approach the parked van');
  wait(1.15);await shot('investigating');
  check(truck.mesh.position.distanceTo(origin)<.4&&soldier()?.alive&&truck.crew.away,'Truck left guard behind');
  check(!c.occupation.wanted&&g.ai.alert==='calm'&&p.health===100,'Unprovoked combat');
  if(!sim){
   const target=truck.mesh.position.clone(),eye=p.eye();
   target.y+=1.45;
   look(target.x,target.z,Math.atan2(target.y-eye.y,Math.hypot(target.x-eye.x,target.z-eye.z)));
   i.tap('binoculars');wait(.6);await shot('optics');
   const label=document.querySelector('.convoy-readout')?.textContent;
   check(label?.includes('Co-driver outside'),'Missing binocular crew status: '+label);
   i.tap('binoculars');wait(.2)
  }
  // Clear only the player-owned obstruction. The real soldier must board.
  b.place(bay,yaw);
  let drift=0;
  const back=wait(35,()=>{
   if(!truck.crew.away)return true;
   drift=Math.max(drift,truck.mesh.position.distanceTo(origin))
  });
  await shot('return');
  check(back&&drift<.45&&!soldier()&&passenger.visible&&driver.visible,'Failed to reboard or driver left early');
  check(wait(8,()=>truck.speed>4&&truck.mesh.position.distanceTo(origin)>8),'No restart');
  look(truck.mesh.position.x,truck.mesh.position.z,-.12);wait(.15);await shot('depart');
  check(!c.occupation.wanted&&g.ai.alert==='calm'&&p.health===100,'Unexpected hostility');
  return {steps,elapsed,drift,errors:g.errors}
 }catch(e){
  await shot('failure');return {steps,error:e.stack,errors:g.errors}
 }finally{i.clear();g.render=draw}
}
const sim=process.argv.includes('--sim');
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1'+(sim?'&sim=1':''),tag:'roadblock',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 mkdirSync('shots/milestones',{recursive:true});
 await p.exposeFunction('roadblockShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  writeFileSync('shots/milestones/roadblock-'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(probe,sim);
 console.log(JSON.stringify(result));
 assert.deepEqual([...errors,...result.errors],[]);
 assert.ok(!result.error,result.error)
}finally{await close()}
