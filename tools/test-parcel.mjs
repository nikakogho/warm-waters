// node tools/gpu.mjs tools/test-parcel.mjs
// Repeat the real Parliament checkpoint stop. Stage prior progress, intel,
// traffic spacing and witness position only. Let the inspection run its course.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'parcel',args:['--ww-hidden','--mute-audio']});
try{
 const pageErrors=[];
 p.on('pageerror',e=>pageErrors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 mkdirSync('shots/milestones',{recursive:true});
 await p.exposeFunction('parcelShot',async id=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1360}).toJPEG(91).toString('base64')
  });
  writeFileSync('shots/milestones/parcel-'+id+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(async decoy=>{
  const g=window.__game,{city:c,player:P,input:I}=g;
  if(g.errors.length)throw Error(g.errors.join());
  const {boulevardCircuit}=await import('/src/city/survey-life.js');
  const {controls}=await import('/src/player/tests/ghost.js');
  const {wait,walk,look}=controls(g);
  const road=boulevardCircuit(g.world),q=c.posts.approaches.find(t=>t.post==='parliament');
  let distance=Infinity,start;
  for(const [i,v] of road.pts.entries()){
   if(i*road.step>road.length/2)break;
   const d=Math.hypot(v.x-q.x,v.z-q.z);
   if(d<distance){distance=d;start=i*road.step}
  }
  const events=[],audit={},draw=g.render,tools=()=>c.resistance.report('rustaveli').tools;
  const shot=async id=>{
   for(let j=0;j<4;j++)draw(.033);
   await new Promise(done=>setTimeout(done,420));
   await window.parcelShot(id)
  };
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const state=()=>({events,audit,pos:P.pos.toArray(),prompt:P.promptText,hp:P.health,alert:g.ai.alert,tools:tools(),item:c.seizures?.snapshot()?.item,pin:c.pin,errors:g.errors});
  const mapOpen=()=>document.getElementById('ui').classList.contains('map-open');
  const entry=()=>g.streetIndex().find(a=>a.kind==='Seizure');
  const bag=()=>g.scene.getObjectByName('Seized radio battery');
  const key=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code,cancelable:true}));
  try{
   check(c.seizures&&!P.godMode&&g.ai.isReal,'live city and seizure module required');
   wait(.5);g.render=()=>{};
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   wait(.4);if(!g.weapons.holstered)I.tap('holster');wait(.55);
   if(decoy){
    c.progression.award('test:tin',{xp:5000,cash:200});
    for(const id of ['soft','roll'])if(!c.progression.has(id))c.progression.learn(id);
    const x=q.x-q.dx*15-q.dz*11.5,z=q.z-q.dz*15+q.dx*11.5;
    P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.05,z),0);wait(.4);
    I.tap('lure');wait(.18);
    check(c.skills.snapshot().decoy,'no decoy');
   }
   const conf=c.life.snapshot();
   const loop=c.life.transport.truck.road.length;
   // Reserve enough time to recover the bag before the relief truck arrives.
   for(const i of [0,1])conf.traffic[i].s=(conf.traffic[i].s-360+loop)%loop;
   Object.assign(conf.traffic[2],{s:start-21,speed:9,stop:0});
   c.life.restore(conf);c.roadInspections.restore(null);c.occupation.restore(null);
   const v=road.pts[Math.round(start/road.step)];
   const x=v.x-q.dx*7-q.dz*5.7,z=v.z-q.dz*7+q.dx*5.7;
   P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.05,z),Math.atan2(x-v.x,z-v.z));P.pitch=-.1;
   const rescues=P._.move.rescues.length;
   for(const kind of ['roadInspection','papersHeard','parcelSeized','parcelRescued','parcelRecovered','ai:sighting']){
    g.bus.on(kind.includes(':')?kind:'city:'+kind,e=>events.push([kind,e.stage,e.post,e.car,e.observer,e.atWindow]))
   }
   const saved=c.resistance.snapshot();
   Object.assign(saved.blocks.rustaveli,{intel:1,tools:0});c.resistance.restore(saved);
   wait(11,()=>events.some(([k])=>k==='papersHeard'));
   const a=c.roadInspections.active;
   check(a?.parcel&&a.post==='parliament'&&a.stage==='checking'&&g.weapons.holstered,'no courier inspection');
   check(events.some(([k,,post])=>k==='papersHeard'&&post===a.post),'missed conversation');
   const guard=g.ai.enemies.find(e=>e.id===a.observer),car=c.life.traffic.find(b=>b.id===a.car);
   const windowPos=guard.pos.clone();
   const delta=windowPos.clone().sub(car.mesh.position).setY(0);
   audit.offset=delta.z*car.dir.x-delta.x*car.dir.z;
   audit.along=delta.dot(car.dir);
   check(guard.duty&&car.speed<.25&&Math.abs(audit.offset-car.width-.78)<.49&&Math.abs(audit.along-.18)<.49,'inspector missed window');
   look(windowPos.x,windowPos.z,-.13);wait(.25);await shot('inspection');
   if(decoy){
    I.tap('lure');wait(.45);audit.heard=guard.heard;audit.state=guard.state;
    wait(8,()=>events.some(([k])=>k==='parcelRescued'));
    check(events.filter(([k])=>k==='parcelRescued').length===1&&tools()===1&&!c.seizures.marker,'rattle did not free courier');
    await shot('decoy');return state()
   }
   wait(12,()=>!!c.seizures.marker);
   check(events.find(([k])=>k==='parcelSeized')?.[5],'seizure away from window');
   wait(2,()=>guard.pos.distanceTo(windowPos)>1.25);
   look(guard.pos.x,guard.pos.z,-.15);wait(.2);await shot('carry');
   const grip=new g.THREE.Vector3();
   guard.actor.hand(true,grip);grip.y-=.245;
   audit.handError=bag()?.position.distanceTo(grip);
   audit.carried=guard.pos.distanceTo(windowPos);
   check(guard.actor.rig.parcelGrip==='carry'&&audit.handError<.22&&audit.carried>1,'battery missing from inspector hand');
   wait(9,()=>c.seizures.snapshot().item?.phase==='post');wait(.35);
   const item=c.seizures.snapshot().item,m=c.seizures.marker;
   check(events.filter(([k,,,car])=>k==='parcelSeized'&&car===a.car).length===1,'expected same car seizure');
   check(tools()===0&&item?.known&&item.phase==='post'&&m,'lost witnessed parcel');
   check(bag()?.visible&&Math.hypot(bag().position.x-m.x,bag().position.z-m.z)<.1,'missing ground model');
   const d=entry();
   check(d&&d.label===m.label&&d.x===m.x&&d.z===m.z,'street index marker missing');
   I.tap('map');wait(.3);check(mapOpen(),'map open');
   key('ArrowUp');key('KeyK');wait(.25);await shot('map');
   key('Enter');check(c.pin?.label===d.label,'parcel pin');
   I.tap('map');wait(.3);check(!mapOpen(),'map close');
   const dx=m.x-P.pos.x,dz=m.z-P.pos.z;
   look(m.x,m.z,-.16);wait(.35);
   // Stay on the building side of the post instead of clipping the sentry.
   if(Math.hypot(dx,dz)>5)walk(q.x-q.dz*13.25,q.z+q.dx*13.25);
   if(Math.hypot(m.x-P.pos.x,m.z-P.pos.z)>1.4)walk(m.x,m.z,1.5);
   look(m.x,m.z,Math.atan2(g.world.groundAt(m.x,m.z)+.24-P.eye().y,Math.hypot(m.x-P.pos.x,m.z-P.pos.z)));
   wait(.25);
   const prompt=P.promptText;
   await shot('kerb');
   check(g.weapons.holstered&&c.seizures.marker,'lost parcel on approach');
   I.set('interact',true);wait(.45);check(tools()===0,'short hold awarded kit');
   wait(1.1);I.clear();wait(.25);
   await shot('recovered');
   check(tools()===1&&!c.seizures.snapshot().item&&!c.seizures.marker&&!entry()&&!c.pin?.parcel&&!bag(),'pickup failed or stale pin');
   I.set('interact',true);wait(1.5);I.clear();wait(.3);
   check(tools()===1&&!c.seizures.snapshot().item&&events.filter(([k])=>k==='parcelRescued').length===1,'repeat pickup changed tools');
   check(P.alive&&P._.move.rescues.length===rescues,'unsafe approach');
   return {...state(),prompt,marker:m}
  }catch(e){
   await shot('failure');return {...state(),error:e.stack}
  }finally{I.clear();g.render=draw}
 },process.argv.includes('--decoy'));
 console.log(JSON.stringify(result));assert.ok(!result.error);assert.deepEqual([...pageErrors,...result.errors],[]);
}finally{await close()}
