// node tools/gpu.mjs tools/test-courier-view.mjs
// Last Dispatch, from the same physical point throughout. Stage a jam and
// outbound traffic. Keep default AI, inspection timing and binocular optics.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'courier-view',args:['--ww-hidden','--mute-audio']});
try{
 mkdirSync('shots/milestones',{recursive:true});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 await p.exposeFunction('courierFrame',async label=>{
  const jpeg=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:960}).toJPEG(92).toString('base64')
  });
  writeFileSync('shots/milestones/courier-view-'+label+'.jpg',Buffer.from(jpeg,'base64'))
 });
 const result=await p.evaluate(async()=>{
  const g=window.__game,{city:c,player:P,input:I,world,THREE:{Vector3:V}}=g;
  const {landing}=await import('/src/city/doorsteps.js');
  const {roadHeight}=await import('/src/city/ribbon.js');
  const {boulevardCircuit}=await import('/src/city/survey-life.js');
  const {projectDistance}=await import('/src/city/supply-road.js');
  const ch=c.chapters,u=world.uptown,events=[],frames=[],draw=g.render;
  g.step(.3);g.render=()=>{};
  try{
   if(!g.weapons.holstered)I.tap('holster');g.step(.5);
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   ch.restore({done:['winter','cups','vera']});
   const gate=landing(u,'rustaveli'),[x,z]=gate.at(0,2.5);
   P.teleport(new V(x,world.groundAt(x,z)+.08,z),gate.yaw);P.pitch=.01;g.step(.55);
   I.set('forward',true);g.step(1.55,1/60);I.clear();g.step(.6);
   if(!ch.avenue.running||!g.ai.isReal||P.godMode)throw Error('Expected live Dispatch');
   const road=boulevardCircuit(world),q=c.posts.approaches.find(t=>t.post==='camera');
   let distance=Infinity,start;
   for(const [j,v] of road.pts.entries()){
    if(j*road.step>road.length/2)break;
    const d=Math.hypot(v.x-q.x,v.z-q.z);
    if(d<distance){distance=d;start=j*road.step}
   }
   const [,n,,poly]=u.footprintsSurvey.find(([id])=>id===39371);
   const top=Math.max(...poly.map(([x,z])=>u.ground(x,z)??roadHeight(x,z)))+3.2*n;
   const roof=new V(-1165,top,-1321.6);
   P.teleport(roof.clone().setY(top+.08),Math.atan2(roof.x-q.x,roof.z-q.z));
   if(!g.weapons.holstered)I.tap('holster');g.step(.55);
   const saved=c.resistance.snapshot();
   Object.assign(saved.blocks.rustaveli,{intel:1,tools:0,jam:45});c.resistance.restore(saved);
   const conf=c.life.snapshot(),car=c.life.traffic[2],v=conf.traffic[2];
   Object.assign(v,{s:car.road?projectDistance(road,car.road,start-21):start-21,stop:0,speed:9});
   c.life.restore(conf);c.roadInspections.restore(null);
   let heard=false,departure=null,t=0,drift=0;
   for(const kind of ['roadInspection','papersHeard','parcelSeized','parcelRescued']){
    g.bus.on('city:'+kind,e=>{
     if(e.car!==car.id)return;
     events.push([t,kind,e.stage,e.post,e.reason,e.parcel,P.binoculars]);
     if(kind==='papersHeard')heard=true;
     if(kind==='parcelRescued')departure=t
    })
   }
   const shot=async label=>{
    frames.push([label,t,P.binocZoom,car.speed,car.mesh.position.toArray(),car.lamps?.level[2],car.lamps?.level[3]]);
    for(let i=0;i<4;i++)draw(0);
    await new Promise(done=>setTimeout(done,300));
    await window.courierFrame(label)
   };
   I.tap('binoculars');
   for(t=0;t<500;t++){
    const aim=car.mesh.position.clone().sub(P.eye());aim.y+=1;
    P.yaw=Math.atan2(-aim.x,-aim.z);P.pitch=Math.atan2(aim.y,Math.hypot(aim.x,aim.z));
    if(t===8||t===15)I.tap('aim');
    g.step(.05,1/60);drift=Math.max(drift,P.pos.distanceTo(roof));
    if(heard&&!frames.length)await shot('check');
    if(departure===null)continue;
    const elapsed=t-departure;
    if(elapsed===3)await shot('first');
    if(elapsed===9)await shot('between');
    if(elapsed===14)await shot('second');
    if(elapsed===25){await shot('away');break}
   }
   if(!frames.length)await shot('miss');
   return {events,frames,drift,roof:roof.toArray(),car:car.id,alert:g.ai.alert,hp:P.health,
    tools:c.resistance.report('rustaveli').tools,active:ch.avenue.running,errors:g.errors}
  }finally{g.render=draw}
 });
 console.log(JSON.stringify(result));
 const {events,frames,drift,alert,active,tools}=result;
 assert.deepEqual([...errors,...result.errors],[]);
 assert.ok(active&&alert==='calm'&&drift<.2);
 assert.ok(events.some(([,kind,,post,,parcel,scope])=>kind==='papersHeard'&&post==='camera'&&parcel&&scope));
 assert.equal(events.filter(([,kind,,,reason])=>kind==='parcelRescued'&&reason==='jam').length,1);
 assert.equal(tools,1);
 assert.deepEqual(frames.map(f=>f[0]),['check','first','between','second','away'])
 assert.deepEqual(frames.slice(1,4).map(f=>f.slice(-2)),[[1,1],[0,0],[1,1]])
}finally{await close()}
