// node tools/gpu.mjs tools/test-military-takeover.mjs [--sim]
// Stage a stopped column, hull damage and seat casualties in an isolated city.
// The real E prompt, drive, exit, campaign save and reload are under test.
// Roadblock behaviour and getting through a firefight are separate checks.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';

async function encounter(sim){
 const {CAPTURE}=await import('/src/vehicles/hijack.js');
 const {HULL}=await import('/src/vehicles/tune.js');
 const g=window.__game,{vehicles:S,city:C,weapons:W,input:I,player:P,world:w}=g;
 const L=C.life,H=C.hijack,[apc,truck]=L.traffic,draw=g.render;
 const step=t=>g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);
 const key=(action,t)=>{I.set(action,true);step(t);I.set(action,false);step(.14)};
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const round=n=>Math.round(n*100)/100;
 const trace=[],events=[];
 const log=(stage,a)=>trace.push({stage,id:a?.id,vehicle:S.mine?.id,prompt:P.promptText,
  guard:g.ai.alert,hot:C.occupation.wanted,mode:P.mode,ground:P.grounded,health:P.health,at:P.pos.toArray().map(round)});
 const shot=async name=>{
  if(sim)return;
  // Yield for presentation or Electron's capturePage returns the previous pose.
  for(let j=0;j<5;j++){draw(.016);await new Promise(requestAnimationFrame)}
  await new Promise(requestAnimationFrame);
  await window.captureShot(name)
 };
 const look=q=>{const d=q.clone().sub(P.eye());P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))};
 const beside=a=>{
  const q=a.mesh.localToWorld(new g.THREE.Vector3(a.i?-2.58:2.58,0,a.i?1.55:1.12));
  P.teleport(q.setY(w.groundAt(q.x,q.z)+.05));
  const aim=()=>look(H.nearestDoor(a).add(new g.THREE.Vector3(0,1,0)));
  aim();step(.35);aim();step(.25)
 };
 try{
  // Supply validates every manifest against an actual vacancy each tick.
  // Start with an absent Parliament heavy and no extra replacement stock.
  C.posts.restore({survey:true,men:{'post-parliament':{hp:0}},stock:0});
  g.startMission('rebel',{skipIntro:true});
  step(.35);g.render=()=>{};
  if(sim){g.renderer.render(new g.THREE.Scene(),g.camera);step(.15)}
  if(!W.holstered)I.tap('holster');step(.6);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  step(.55);if(!W.holstered)I.tap('holster');step(1);
  check(g.story.roaming&&g.ai.isReal&&!P.godMode,'Need campaign with real guards');
  // Pick two clear straights on the actual supply route away from patrols.
  check(typeof H.door==='function'&&typeof L.capture?.canTake==='function','Missing capture integration');
  const starts=[],road=apc.road;
  for(const a of [apc,truck]){
   const j=road.pts.findIndex((p,j)=>{
    const q=road.pts[j+16];if(!q||j<60||p.v<9||q.v<9||Math.abs(q.y-p.y)>.7||p.distanceTo(q)<23)return false;
    return starts.every(v=>v.distanceTo(p)>350)&&
     g.ai.enemies.every(e=>!e.alive||e.pos.distanceTo(p)>130)&&
     !H.kerb?.row.some(k=>Math.hypot(k.x-p.x,k.z-p.z)<12)&&S.cars.every(k=>k.body.pos.distanceTo(p)>48)&&L.traffic.slice(2).every(t=>t.mesh.position.distanceTo(p)>95)
   });
   check(j>=0,'No clear supply road');starts.push(road.pts[j]);
  }
  const state=L.snapshot();
  for(const a of [apc,truck])Object.assign(state.traffic.find(r=>r.id===a.id),{
   speed:0,s:road.step*road.pts.indexOf(starts[a.i]),shift:0,stop:15,health:a.max*.8,
   crew:{driver:2,second:2,wait:0}
  });
  state.transport=null;L.restore(state);
  beside(apc);log('before',apc);
  check(C.save(),'Could not save prior to takeover');
  const before=localStorage.getItem('ww.city.v1');
  g.bus.on('vehicle:seized',e=>events.push([e.from,e.id]));
  for(const a of [truck,apc]){
   a.stop=14;
   beside(a);log('occupied',a);
   const can=()=>L.capture.canTake(a);
   check(!can(),'Occupied vehicle is available');
   key('interact',1.75);check(!S.mine&&!a.captured&&!events.some(([id])=>id===a.id),'Taken from occupied seat');
   a.crew.restore({driver:0,second:2,wait:.75});step(.25);
   check(!can(),'Relief change made vehicle available');
   step(.65);
   const relief=a.crew.snapshot();
   check(relief.driver===2&&!relief.second&&!can(),'Relief driver did not take over the wheel');
   log('relief',a);
   a.crew.restore({driver:0,second:0});step(.2);
   if(a.i){
    L.transport.restore({stop:500,manifest:[{type:'heavy',id:'post-parliament'}]});
    check(L.transport.manifest.length===1,'Cannot stage cargo');
    check(!can(),'Cargo truck is available');
    key('interact',1.75);
    check(!S.mine&&!a.captured&&L.transport.manifest.length===1,'Loaded truck changed owners or lost cargo');
    L.transport.cancel()
   }
   const health=a.health;
   a.health=a.max*.2;
   check(!can(),'Badly damaged hull is available');
   key('interact',1.75);check(!S.mine&&!a.captured,'Low hull gate bypassed');
   a.health=health;
   step(.3);log('empty',a);
   check(can(),'Empty healthy vehicle denied');
   await shot(a.i?'truck':'apc');
   const id='seized-'+a.id;
   const original=a.mesh.position.clone();
   key('interact',1.8);step(.45);log('seized',a);
   const k=H.seized(a.id);
   check(k?.id===id&&events.filter(([from,to])=>from===a.id&&to===id).length===1,'No unique seizure');
   check(S.mine===k&&P.mode==='drive','Did not enter vehicle');
   check(a.captured&&!a.mesh.visible&&!can(),'Old traffic still active');
   check(S.cars.filter(q=>q.id===id).length===1,'Duplicate vehicle');
   check(!k.mount,'Captured turret should be disabled');
   check(k.m.paint===CAPTURE[a.id][0]&&k.body.pos.distanceTo(original)<2,'Wrong hull or distant spawn');
   const from=k.body.pos.clone(),forward=a.dir.clone();
   check(Math.abs(k.health-HULL.health*health/a.max)<1.1,'Hull health reset: '+k.health);
   await shot(a.i?'truck-cab':'apc-cab');
   key('forward',1.7);const speed=k.body.speed;
   key('jump',2.5);
   const travel=k.body.pos.clone().sub(from).dot(forward);
   trace.push({id,speed:round(speed),travel:round(travel),stopped:round(k.body.speed)});
   check(speed>2&&travel>2&&k.body.speed<.6,'Failed to pull forward or stop');
   key('interact',.1);step(.8);log('parked',a);
   check(!S.mine&&P.mode==='walk'&&!a.mesh.visible,'Exit failed or original returned');
   const ray=S.raycast(k.body.pos.clone().addScaledVector(k.body.R,5),k.body.R.clone().negate(),8);
   check(ray?.car===k,'Parked car is missing from vehicle rays');
   L.damageTraffic(a,200,'enemy');
   check(a.health===health&&!a.wreck,'Retired traffic still damageable');
   S.damage(k,20,'enemy');
   check(k.health>0&&k.health<HULL.health*health/a.max,'No post-take damage');
   if(!W.holstered)I.tap('holster');step(.5)
  }
  check(!L.turretReady&&!L.transport.manifest.length,'Original crew/firepower returned');
  check(C.save(),'Could not save after seizure');
  C.reloading=true;
  const saved=[apc,truck].map(a=>{
   const k=H.seized(a.id);
   return {id:a.id,health:k.health,pos:k.body.pos.toArray()}
  });
  return {trace,events,saved,before,errors:g.errors}
 }catch(e){log('failure');await shot('failure');return {trace,events,error:e.stack,errors:g.errors}}
 finally{I.clear();g.render=draw}
}

async function verify({saved,before}){
 const {destinations}=await import('/src/ui/directory.js');
 const g=window.__game,{vehicles:S,city:C}=g,L=C.life,H=C.hijack;
 const parked=()=>destinations(g).filter(q=>q.parked);
 g.step(.5);
 for(let i=0;i<8&&parked().length<2;i++)g.step(.25);
 const markers=parked();
 const rows=saved.map(({id,pos,health})=>{
  const a=L.traffic.find(t=>t.id===id),k=H.seized(id);
  const mark=markers.find(q=>q.parked===k?.id);
  return {id,parked:!!mark&&Math.hypot(mark.x-k.body.pos.x,mark.z-k.body.pos.z)<.1,captured:!!a.captured,count:S.cars.filter(t=>t.id==='seized-'+id).length,
   hidden:!a.mesh.visible,drift:k?.body.pos.distanceTo(new g.THREE.Vector3(...pos)),damage:k?.health===health,
   crew:a.crew.empty}
 });
 C.reloading=true;
 {
  // A wreck must not restore control to the slot it came from.
  const cars=saved.map(q=>H.seized(q.id));
  const clear=L.traffic[0].road.pts.find(p=>cars.every(k=>!k||k.body.pos.distanceTo(p)>50));
  g.player.teleport(clear.clone().add(new g.THREE.Vector3(0,.1,0)));
  for(const row of rows){
   const a=L.traffic.find(t=>t.id===row.id),car=H.seized(row.id);
   if(!car)continue;
   S.damage(car,10000,'enemy');
   row.disposed=car.wreck&&a.captured&&!a.mesh.visible&&!L.capture.canTake(a)&&!parked().some(q=>q.parked===car.id)
  }
  // Loading the older campaign in the *same* city catches stale
  // interactables and meshes that a fresh Electron page would discard.
  localStorage.setItem('ww.city.v1',before);
  C.start(new URLSearchParams(location.search));
  g.step(.3);
  for(const [i,row] of rows.entries()){
   const a=L.traffic.find(t=>t.id===row.id),old=cars[i];
   row.rewound=!a.captured&&!a.crew.empty&&!H.seized(row.id)&&
     !S.cars.includes(old)&&!old?.view.root.parent
  }
 }
 return {rows,markers:markers.length,rewound:parked().length,errors:g.errors}
}

const sim=process.argv.includes('--sim');
const {p,close,app}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1'+(sim?'&sim=1':''),tag:'mil-take',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const ready=()=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 await ready();
 if(!sim){
  mkdirSync('shots/milestones',{recursive:true});
  await p.exposeFunction('captureShot',async name=>{
   const data=await app.evaluate(async({BrowserWindow})=>{
    const wc=BrowserWindow.getAllWindows()[0].webContents;
    return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1152}).toJPEG(90).toString('base64')
   });
   writeFileSync('shots/milestones/takeover-'+name+'.jpg',Buffer.from(data,'base64'))
  })
 }
 const {before,...r}=await p.evaluate(encounter,sim);
 console.log(JSON.stringify(r));assert.deepEqual(r.errors,[]);assert.ok(!r.error,r.error);
 assert.equal(r.events.length,2);
 await p.reload();await ready();
 const restored=await p.evaluate(verify,{saved:r.saved,before});
 console.log(JSON.stringify(restored));assert.deepEqual(restored.errors,[]);
 assert.equal(restored.markers,2);assert.equal(restored.rewound,0);
 for(const a of restored.rows){
  assert.equal(a.count,1);
  assert.ok(a.parked&&a.captured&&a.hidden&&a.crew&&a.damage&&a.drift<.65&&a.disposed&&a.rewound,a.id)
 }
 assert.deepEqual(errors,[])
}finally{await close()}
