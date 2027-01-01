// node tools/gpu.mjs tools/test-driver-surrender.mjs [--sim] [--crew] [--patrol [--hot | --reload]]
// Stage a blocked supply lane and a truck, with --crew for two occupants. Use loaded
// ADS, Y, then the ordinary prisoner and military takeover controls.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function probe({sim,crew,patrol,reload,hot}){
 const roll=Math.random;
 const g=window.__game,{city:c,input:i,player:p,world:w,vehicles:v}=g;
 const {wait,walk}=(await import('/src/player/tests/ghost.js')).controls(g);
 const {along}=await import('/src/city/survey-sites.js');
 const {roadObstacle}=await import('/src/city/roadblock-geometry.js');
 const line=w.uptown.roads[0],road=c.life.traffic[1].road;
 const truck=patrol?c.life.traffic.find(a=>a.id==='patrol-supply-0'):c.life.traffic[1];
 const van=v.cars.find(k=>k.id==='east-transport'),b=van.body;
 const draw=g.render,steps=[],check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const id='roadblock-driver-'+truck.id;
 const driver=truck.mesh.getObjectByName('Driver · '+truck.id);
 const soldier=()=>g.ai.enemies.find(e=>e.id===id);
 const events=[],V=(x,y,z)=>new g.THREE.Vector3(x,y,z);
 const point=(s,offset,h=.06)=>{
  const [x,z]=along(line,s,offset);
  return V(x,w.groundAt(x,z)+h,z)
 };
 const aim=q=>{
  const d=q.clone().sub(p.eye());
  p.yaw=Math.atan2(-d.x,-d.z);p.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
 };
 const local=(x,y,z)=>truck.mesh.localToWorld(V(x,y,z));
 // The scanned Ural has a shorter cab than the legacy fallback.
 const head=()=>driver.localToWorld(V(0,.63,0));
 const {aimedAtDriver,driverExit}=await import('/src/city/driver-exit.js');
 function challenge(){
  const eye=p.eye(),ray=V(-Math.sin(p.yaw)*Math.cos(p.pitch),Math.sin(p.pitch),-Math.cos(p.yaw)*Math.cos(p.pitch));
  const h=v.raycast(eye,ray,10);
  return {head:truck.mesh.worldToLocal(head()).toArray(),seat:h?.crewSeat,hit:h?.point?.distanceTo(head()),
   clear:aimedAtDriver(g,truck,eye,ray),exit:!!driverExit(g,truck)}
 }
 const canTake=()=>c.life.capture.eligible(truck);
 const state=()=>({patrol:patrol&&{speed:truck.speed,stop:truck.stop,blocked:roadObstacle(truck,van)?.blocked,
   crew:truck.crew.snapshot(),reservation:c.life.snapshot().patrolSchedule.reservation?.id,mode:p.mode,
   raid:!!c.armyRaids?.scene,inspection:!!c.roadInspections?.active,chapter:!!c.chapters?.running,
   alert:c.life.alerted,replay:g.replayId,road:!!c.occupation.inspection.active},t:+g.time.toFixed(2),prompt:p.promptText,aim:g.weapons.aiming,guard:soldier()?.state,
   local:!truck.captured&&!truck.away&&soldier()&&truck.mesh.worldToLocal(soldier().pos.clone()).toArray().map(n=>+n.toFixed(3)),
   yielded:soldier()?.yielded,tied:soldier()?.tied,seat:driver.visible,isolated:truck.crew.isolated,
   outside:truck.crew.driverOutside,take:canTake(),wanted:c.occupation.wanted,alert:g.ai.alert,
   current:v.mine?.id,hp:p.health,who:g.ai.enemies.filter(e=>e.alive&&
    e.pos.distanceToSquared(truck.mesh.position)<30**2).map(e=>e.id)});
 async function shot(name){
  const q=crew&&g.ai.enemies.find(q=>q.id==='roadblock-'+truck.id);
  steps.push({name,...state(),challenge:name==='window'||name==='demand'?challenge():undefined,inspector:q&&{state:q.state,watch:q.checkingVan,alert:q.awareness,
    range:p.pos.distanceTo(q.pos),yaw:q.yaw,tied:q.tied,
    local:!truck.captured&&!truck.away&&truck.mesh.worldToLocal(q.pos.clone()).toArray(),
    player:!truck.captured&&!truck.away&&truck.mesh.worldToLocal(p.pos.clone()).toArray()}});
  if(sim)return;
  for(let j=0;j<4;j++)draw(1/30);
  await new Promise(resolve=>setTimeout(resolve,220));await window.driverShot(name)
 }
 const hold=t=>{i.set('interact',true);wait(t);i.clear();wait(.22)};
 try{
  // Give the same neighbouring routines a chance to spawn on each patrol
  // test. An unseeded foot patrol can arrive during the order, as it should.
  if(patrol){let seed=7;Math.random=()=>(seed=seed*16807%2147483647)/2147483647}
  wait(.5);g.render=()=>{};
  // Weapons only leave prewarm once a renderer frame has elapsed.
  if(sim){g.renderer.render(new g.THREE.Scene(),g.camera);wait(.1)}
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  if(!g.weapons.holstered)i.tap('holster');wait(patrol?1:7);
  check(g.story.roaming&&g.ai.isReal&&!p.godMode&&g.weapons.holstered,'Roaming required');
  const lane=point(1660,5.4);
  // Outbound. Positive shift in the convoy points toward the median.
  // The van is crosswise, projecting 2.6m sideways into the passing line.
  let best=Infinity,arc;
  for(const [j,q] of road.pts.entries()){
   const d=q.distanceToSquared(lane);
   if(d<best){best=d;arc=j*road.step}
  }
  const parked=point(1660,4.3,.85),observer=point(1657,12.3);
  b.place(parked,Math.atan2(parked.x-lane.x,parked.z-lane.z));
  p.teleport(observer,Math.atan2(observer.x-lane.x,observer.z-lane.z));p.pitch=-.14;
  const snap=c.life.snapshot();
  Object.assign(snap.traffic[0],{s:arc+100,speed:9,stop:0,shift:0});
  Object.assign(snap.traffic[1],{s:arc-36,speed:9,stop:0,shift:0,crew:{driver:2,second:crew?2:0,wait:0}});
  if(patrol){
   // Route a real solo delivery along the same measured test road. An intact
   // truck releases the starting reservation after two seconds in motion.
   const loops=w.uptown.army.loops;
   const loop=loops.push({...road,district:loops[0].district})-1;
   snap.patrolSchedule.reservation={id:truck.id,loop,district:loops[loop].district,
    members:[{...snap.traffic[1],id:truck.id,health:truck.max,fire:0}]};
   snap.traffic[0].s=arc+200;
   snap.traffic[1].s=arc+178;
   snap.traffic[3].s=arc+145
  }
  c.life.restore(snap);
  wait(1.2);
  check(truck.speed>4&&!truck.driverOut&&driver.visible&&!truck.crew.away,'No moving crew');
  check(wait(10,()=>truck.speed<.5&&roadObstacle(truck,van)?.blocked),'No physical braking');
  check(wait(2,()=>truck.speed<.25),'Not stopped');
  const inspectorId='roadblock-'+truck.id;
  const inspector=()=>g.ai.enemies.find(q=>q.id===inspectorId);
  const actions=['enemy:ordered','enemy:surrender','enemy:tied'];
  for(const event of [...actions,'enemy:killed','vehicle:seized'])
   g.bus.on(event,e=>events.push([event,e.enemy?.id||e.from]));
  let stopped=g.time;
  if(crew){
   check(wait(13,()=>inspector()?.checkingVan),'No van inspection');
   const q=inspector();
   wait(.3);
   g.bus.on('city:brandish',e=>events.push(['brandish',e.observer]));
   const from=q.pos.clone().addScaledVector(truck.dir,-3.55).addScaledVector(V(-truck.dir.z,0,truck.dir.x),1.1);
   from.y=w.groundAt(from.x,from.z)+.06;
   aim(q.pos.clone().add(V(0,1.12,0)));await shot('curb');
   walk(from.x,from.z,.2);
   const target=()=>aim(q.pos.clone().add(V(0,1.12,0)));
   target();wait(.2);
   i.tap('holster');wait(.65);target();i.set('aim',true);wait(.35);
   await shot('inspector');
   check(q.checkingVan&&q.state==='post'&&g.ai.alert==='calm'&&!c.occupation.wanted&&
     g.weapons.aiming&&g.weapons.current.mag>0&&truck.crew.away,'Lost opportunity');
   i.tap('order');wait(.26,target);await shot('inspector-order');
   check(wait(.74,()=>{target();return q.yielded}),'Co-driver refused');
   stopped=g.time;
   i.clear();wait(.3);i.tap('holster');wait(.45);
   walk(q.pos.x,q.pos.z,1.48);target();wait(.23);
   await shot('inspector-prisoner');
   check(/tie/i.test(p.promptText),'No co-driver tie prompt');
   hold(1.7);
   check(q.tied&&!truck.crew.away&&!truck.crew.isolated&&!canTake(),'No secured co-driver');
  }
  check(wait(12,()=>truck.crew.isolated),'Not isolated');
  check(g.time-stopped>=4.9&&roadObstacle(truck,van)?.blocked&&!truck.stop&&
    !c.occupation.inspection.active&&!truck.crew.snapshot().second&&
    c.life.traffic[0].mesh.position.distanceTo(truck.mesh.position)>42,'Invalid isolation');
  check(!canTake()&&!state().who.length,'Witness or takeover before compliance');
  const from=local(6.6,0,1.56);
  from.y=w.groundAt(from.x,from.z)+.06;
  if(crew){
   // Bisect the 1.2m gap behind the truck before the next car in line.
   for(const q of [local(-3,0,-4.1),local(3,0,-4.1),from])walk(q.x,q.z,.3)
  }else p.teleport(from);
  aim(head());wait(.5);
  i.tap('holster');wait(.65);aim(head());i.set('aim',true);wait(.35);
  check(g.weapons.aiming&&g.weapons.current.mag>0,'No loaded ADS');
  await shot('window');
  i.tap('order');wait(.18);
  await shot('demand');
  check(driver.visible&&!soldier()&&!canTake(),'Driver or vehicle available too early');
  const yielded=wait(4,()=>soldier()?.yielded);
  check(yielded&&truck.crew.driverOutside&&!driver.visible&&!canTake(),'Did not leave and surrender');
  const e=soldier(),chest=e.pos.clone().add(V(0,1.2,0));
  // Track the driver out of the cab over 0.4 seconds.
  for(let j=1;j<=12;j++){
   aim(head().lerp(chest,j/12));wait(1/30);
   if(j===4)await shot('step')
  }
  wait(.2);await shot('outside');
  i.clear();wait(.3);
  i.tap('holster');wait(.45);
  walk(e.pos.x,e.pos.z,1.48);aim(e.pos.clone().add(V(0,.98,0)));wait(.23);
  await shot('prisoner');
  check(!canTake()&&!e.tied&&/tie/i.test(p.promptText),'Unsecured driver');
  hold(1.7);
  check(e.tied&&canTake()===!patrol,'Unexpected eligibility after securing driver');
  if(patrol){
   const reservation=c.life.snapshot().patrolSchedule.reservation;
   check(!truck.crew.driverOutside&&!canTake()&&!c.hijack.seizable(truck),'Patrol garage duplication');
   check(reservation?.id===truck.id&&reservation.members[0].crew.prisoner.tied,'Lost driver custody');
   if(crew)check(inspector().tied&&reservation.members[0].crew.away.custody.tied,'Lost inspector custody');
   const expected=(crew?[inspectorId,id]:[id]).flatMap(actor=>actions.map(key=>[key,actor]));
   check(JSON.stringify(events)===JSON.stringify(expected),'Unexpected patrol order or duplicate event');
   await shot('secure');
   // Stage one report, then leave ordinary detection and cooling running.
   if(hot){c.occupation.tip(p.pos);wait(.2);check(c.occupation.wanted,'Missing active search')}
   check(c.life.capture.canTake(truck),'No temporary eligibility');
   aim(c.hijack.door(truck).clone().add(V(0,1,0)));wait(.3);
   await shot('door');
   check(/temporary.*reload/i.test(p.promptText),'Missing temporary warning');
   hold(1.25);
   const k=v.mine,temporary=()=>v.cars.filter(m=>m.m.temporary);
   check(k?.id==='patrol-ride-shuttle'&&k.m.temporary&&temporary().length===1,'No temporary cab');
   check(truck.away&&!truck.mesh.visible&&!c.hijack.seized(truck.id),'Source still present');
   if(hot){check(c.occupation.wanted,'Search ended before takeover');steps.push({seized:k.id,heat:c.occupation.heat})}
   check(events.length===expected.length+1&&events.at(-1)[0]==='vehicle:seized'&&events.at(-1)[1]===truck.id,'Missing transfer');
   await shot('inside');
   // The van blocks the front. Reverse clear of the two prisoners.
   const start=k.body.pos.clone();
   i.set('back',true);check(wait(4,()=>k.body.pos.distanceTo(start)>4),'Could not reverse');
   if(hot)steps.push({reversed:k.body.pos.distanceTo(start),heat:c.occupation.heat});
   i.clear();i.set('jump',true);wait(2,()=>k.body.speed<.3);i.clear();
   i.tap('interact');wait(.75);check(!v.mine&&p.mode==='walk','Could not exit');
   await shot('exit');
   const life=c.life.snapshot(),garage=c.hijack.snapshot();
   const record=life.patrolSchedule.reservation?.custody?.find(q=>q.id===truck.id);
   check(record?.prisoner?.tied&&(!crew||record.away.custody.tied),'Dismounted actors not saved');
   check(!JSON.stringify(garage).includes(k.id)&&!life.patrolSchedule.reservation.id,'Temporary ride saved');
   if(hot){
    check(c.occupation.wanted&&!c.save(),'Active pursuit must prevent a quiet campaign save');
    return {steps,events,errors:g.errors}
   }
   if(reload){
    check(c.save()||wait(3,()=>c.save()),'No quiet campaign save after exit');
    return {steps,events,errors:g.errors,afterExit:{pos:p.pos.toArray(),source:truck.id,
     actors:crew?[id,inspectorId]:[id],temporary:k.id}}
   }
   c.hijack.restore(garage);c.life.restore(life);wait(.8);
   check(!temporary().length&&!v.cars.includes(k)&&truck.away&&!truck.mesh.visible,'Duplicate after restore');
   for(const actor of crew?[id,inspectorId]:[id]){
    const copies=g.ai.enemies.filter(q=>q.id===actor);
    check(copies.length===1&&copies[0].tied,'Bad restored custody '+actor)
   }
   return {steps,events,errors:g.errors}
  }
  check(!truck.crew.driverOutside&&c.hijack.seizable(truck),'Crew not cleared');
  aim(c.hijack.door(truck).clone().add(V(0,1,0)));wait(.3);
  await shot('door');
  check(/take the/i.test(p.promptText),'No takeover prompt');
  hold(1.25);
  check(truck.captured&&v.mine&&v.mine===c.hijack.seized(truck.id),'No captured truck');
  check(g.ai.enemies.filter(a=>a.id===id).length===1&&e.tied,'Duplicate or missing driver');
  if(crew)check(inspector().tied&&g.ai.enemies.filter(a=>a.id===inspectorId).length===1&&
    !truck.crew.snapshot().second,'Inspector duplicated or absent');
  const expected=(crew?[inspectorId,id]:[id]).flatMap(actor=>actions.map(key=>[key,actor]));
  expected.push(['vehicle:seized',truck.id]);
  check(JSON.stringify(events)===JSON.stringify(expected),'Unexpected order or duplicate event');
  await shot('inside');
  return {steps,events,errors:g.errors}
 }catch(e){
  await shot('failure');return {steps,events,error:e.stack,errors:g.errors}
 }finally{Math.random=roll;i.clear();g.render=draw}
}
const reload=process.argv.includes('--reload'),hot=process.argv.includes('--hot');
if(reload&&!process.argv.includes('--patrol'))throw Error('--reload requires --patrol');
if(hot&&reload)throw Error('Use --hot for a live pursuit, --reload for a quiet save');
const sim=process.argv.includes('--sim'),crew=process.argv.includes('--crew'),patrol=process.argv.includes('--patrol');
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1'+(sim?'&sim=1':''),tag:'driver-surrender',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 mkdirSync('shots/milestones',{recursive:true});
 await p.exposeFunction('driverShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  writeFileSync('shots/milestones/driver-surrender-'+(patrol?'patrol-':'')+(crew?'crew-':'')+name+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(probe,{sim,crew,patrol,reload,hot});
 console.log(JSON.stringify(result));
 assert.deepEqual([...errors,...result.errors],[]);
 assert.ok(!result.error,result.error);
 if(reload){
  await p.reload();
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
  const restored=await p.evaluate(({pos,source,actors,temporary})=>{
   const g=window.__game,p=g.player,v=g.vehicles;
   g.step(.9,1/30);
   const truck=g.city.life.traffic.find(m=>m.id===source);
   return {errors:g.errors,roaming:g.story.roaming,active:g.state,mode:p.mode,alive:p.alive,
    grounded:p.grounded,health:p.health,distance:p.pos.distanceTo(new g.THREE.Vector3(...pos)),
    sourceAway:truck?.away&&!truck.mesh.visible,temporary:v.cars.some(k=>k.m.temporary||k.id===temporary),
    driving:!!v.mine,actors:actors.map(id=>g.ai.enemies.filter(e=>e.id===id).map(e=>e.tied))}
  },result.afterExit);
  console.log('Reload',JSON.stringify(restored));
  assert.deepEqual([...errors,...restored.errors],[]);
  assert.ok(restored.roaming&&restored.active==='playing'&&restored.mode==='walk'&&restored.alive&&
   restored.grounded&&restored.health>0&&restored.distance<3&&!restored.driving,'Invalid restored player');
  assert.ok(restored.sourceAway&&!restored.temporary,'Temporary ride persisted');
  assert.deepEqual(restored.actors,result.afterExit.actors.map(()=>[true]))
 }
}finally{await close()}
