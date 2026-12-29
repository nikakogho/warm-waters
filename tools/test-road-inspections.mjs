// Prior story receipts, traffic approach and player pose are staged. Traffic,
// occupation, guard sight, reaction time and ordinary AI update at game speed.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const horn=process.argv.includes('--horn');
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'papers',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:200000});
 const {image,...r}=await p.evaluate(async horn=>{
  const g=window.__game,c=g.city,P=g.player,I=g.input;
  if(g.errors.length)return {errors:g.errors};
  const {boulevardCircuit}=await import('/src/city/survey-life.js');
  const {projectDistance}=await import('/src/city/supply-road.js');
  const road=boulevardCircuit(g.world),q=c.posts.approaches.find(t=>t.post==='parliament');
  let distance=Infinity,start;
  for(const [i,v] of road.pts.entries()){
   if(i*road.step>road.length/2)break;
   const d=Math.hypot(v.x-q.x,v.z-q.z);
   if(d<distance){distance=d;start=i*road.step}
  }
  const events=[],heard=[];
  g.step(.5);const draw=g.render;g.render=()=>{};
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(.4);if(!g.weapons.holstered)I.tap('holster');g.step(.55);
  const conf=c.life.snapshot();
  for(const [i,delta] of [[2,21],[3,39]]){
   const lane=c.life.traffic[i].road;
   conf.traffic[i].s=lane?projectDistance(road,lane,start-delta):start-delta;
   conf.traffic[i].speed=9;conf.traffic[i].stop=0
  }
  c.life.restore(conf);c.roadInspections.restore(null);c.occupation.restore(null);
  const [car,back]=c.life.traffic.slice(2,4);
  const v=road.pts[Math.round(start/road.step)];
  const x=v.x-q.dx*7-q.dz*5.7,z=v.z-q.dz*7+q.dx*5.7;
  const pose=new g.THREE.Vector3(x,g.world.groundAt(x,z)+.05,z);
  P.teleport(pose,Math.atan2(x-v.x,z-v.z));P.pitch=-.1;
  g.bus.on('city:roadInspection',e=>events.push([e.stage,e.post,e.car,e.observer]));
  g.bus.on('city:papersHeard',e=>heard.push(e.district));
  const honks=[],feedback=[],toast=g.ui.toast;
  if(horn){
   const V=g.vehicles;
   const pos=pose.clone().addScaledVector(new g.THREE.Vector3(q.dx,0,q.dz),-6);
   pos.y=g.world.groundAt(pos.x,pos.z)+.08;
   const bike=V.adopt({id:'witness',paint:'bike',pos,yaw:P.yaw});
   if(!V.driver.enter(bike))throw Error('could not mount');
   g.bus.on('vehicle:horn',e=>honks.push(e.id));
   g.ui.toast=(t,...a)=>{feedback.push(t);return toast.call(g.ui,t,...a)}
  }
  const saved=c.resistance.snapshot();saved.blocks.rustaveli.intel=1;saved.blocks.rustaveli.tools=0;
  c.resistance.restore(saved);
  const parcels=[],rocks=[];
  g.bus.on('city:parcelRescued',e=>parcels.push(e.reason));
  g.bus.on('impact',e=>{if(e.by==='rock')rocks.push(e.point)});
  const before=c.resistance.report('rustaveli').intel;
  for(let j=0;j<110&&!heard.length;j++){
   g.step(.1,1/30);
   if(horn&&c.roadInspections.active?.seen){
    const examiner=g.ai.enemies.find(e=>e.id===c.roadInspections.active.observer);
    if(examiner?.pos.distanceTo(car.mesh.position)<2.3&&back.speed<.3)break
   }
  }
  const after=c.resistance.report('rustaveli').intel;
  const active=c.roadInspections.active;
  const guards=g.ai.enemies.filter(e=>e.id.startsWith('post-parliament')).map(e=>[e.id,e.state,e.turnT]);
  const stop=car.speed,follow=back.speed,gap=back.mesh.position.distanceTo(car.mesh.position);
  draw(.03);const image=g.renderer.domElement.toDataURL('image/jpeg',.88).split(',')[1];
  const guard=g.ai.enemies.find(e=>e.id===active?.observer),at=guard?.pos.clone(),driver=car.mesh.position.clone();
  const seat=car.cabin,local=at&&car.mesh.worldToLocal(at.clone());
  const faces=seat?.head.visible&&local&&Math.sign(seat.head.rotation.y)===Math.sign(local.x-seat.head.position.x);
  const scene=g.cine.post.scenePass,near=c.life.traffic.filter(a=>a.cabin?.near);
  const calls=scene.calls,tris=scene.tris;
  for(const a of near)a.cabin.sync(0,Infinity,a);
  draw(.03);
  const cost=[calls-scene.calls,tris-scene.tris];
  for(const a of near)a.cabin.sync(0,P.pos.distanceToSquared(a.mesh.position),a);
  const driverView={faces,yaw:seat?.head.rotation.y,waiting:back.cabin?.head.visible,near:near.length,cost};
  if(horn){I.set('heal',true);g.step(.25,1/30);I.set('heal',false)}
  else if(guard){
   // Land beyond the inspector, more than four metres from the courier.
   const aim=at.clone().addScaledVector(car.dir,5);
   aim.x-=3.6*car.dir.z;aim.z+=3.6*car.dir.x;
   aim.y=g.world.groundAt(aim.x,aim.z);
   P.yaw=Math.atan2(x-aim.x,z-aim.z);
   const d=Math.hypot(x-aim.x,z-aim.z);
   P.pitch=Math.atan2((aim.y-P.eye().y)*18/d-4+10*d/18,18);
   g.step(.1,1/30);I.tap('throwRock');
  }
  g.step(12,1/30);
  const kits=c.resistance.report('rustaveli').tools;
  return {image,driverView,honks,feedback,at,driver,pose,rocks,parcels,kits,distance,guards,active,before,after,events,heard,stop,follow,gap,resume:car.speed,queue:back.speed,errors:g.errors}
 },horn);
 console.log(JSON.stringify(r));assert.deepEqual(r.errors,[]);
 mkdirSync('shots/milestones',{recursive:true});
 writeFileSync(horn?'shots/milestones/papers-horn.jpg':'shots/milestones/papers.jpg',Buffer.from(image,'base64'));
 assert.ok(r.driverView.faces&&r.driverView.waiting&&Math.abs(r.driverView.yaw)>.2,'driver looks toward the examiner and the taxi is occupied');
 assert.equal(r.active?.post,'parliament');assert.deepEqual(r.heard,horn?[]:['rustaveli']);
 if(horn){
  assert.deepEqual(r.honks,['witness']);assert.equal(r.after,r.before);
  assert.ok(r.feedback.some(t=>t.includes('Courier through')))
 }else assert.ok(r.after>r.before,'guard schedules reach the local network');
 assert.ok(r.at&&Math.hypot(r.at.x-r.driver.x,r.at.z-r.driver.z)<2.3,'examiner at the car window');
 assert.ok(r.gap>4.4&&r.gap<8&&r.stop<.1&&r.follow<.3);
 assert.ok(r.resume>4&&r.queue>3);assert.deepEqual(r.parcels,['distraction']);assert.equal(r.kits,1)
}finally{await close()}
