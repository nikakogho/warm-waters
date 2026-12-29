// node tools/gpu.mjs tools/test-printer.mjs
// Stage Stairs, the print job receipt, night shift and an inbound saloon.
// Real E and ordinary movement, hearing, street checks and traffic from there.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function probe(){
 const g=window.__game,{city:c,input:i,player:p,world:w}=g,m=c.printer;
 const {wait,look}=(await import('/src/player/tests/ghost.js')).controls(g);
 const {along}=await import('/src/city/survey-sites.js');
 const {boulevardCircuit}=await import('/src/city/survey-life.js');
 const draw=g.render,steps=[],events=[],calls=[],rescues=[];
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const guard=()=>g.ai.enemies.find(e=>e.id==='post-camera-foot');
 const car=c.life.traffic[2],tools=()=>c.resistance.report('rustaveli').tools;
 const state=()=>({prompt:p.promptText,alert:g.ai.alert,spent:m.spent,calling:m.calling,
  walked:m.position.distanceTo(m.start),guard:guard()?.state,heard:guard()?.heard,
  stop:c.roadInspections.active,tools:tools(),carSpeed:car.speed});
 async function shot(name){
  steps.push({name,...state()});
  for(let j=0;j<4;j++)draw(1/30);
  await new Promise(resolve=>setTimeout(resolve,220));await window.printerShot(name)
 }
 function hold(t){
  i.set('interact',true);wait(t);i.clear();wait(.16)
 }
 function face(q){
  look(q.x,q.z,-.1);wait(.1)
 }
 function approach(){
  const [x,z]=along(w.uptown.roads[0],1493,-10.35);
  const q=m.start,pos=new g.THREE.Vector3(x,0,z);
  pos.y=w.groundAt(pos.x,pos.z)+.04;
  p.teleport(pos,Math.atan2(pos.x-q.x,pos.z-q.z));p.pitch=-.13;
  wait(.8)
 }
 function traffic(){
  const road=boulevardCircuit(w),post=c.posts.approaches.find(t=>t.post==='camera');
  let best=Infinity,start;
  // Return lane. Outbound drivers are inspected by the opposite sentry.
  for(const [j,v] of road.pts.entries()){
   const next=road.pts[(j+1)%road.pts.length];
   if((next.x-v.x)*post.dx+(next.z-v.z)*post.dz>=0)continue;
   const d=Math.hypot(v.x-post.x,v.z-post.z);
   if(d<best){best=d;start=j*road.step}
  }
  check(best<8,'No inbound lane');
  const snap=c.life.snapshot();
  Object.assign(snap.traffic[2],{s:start-21,speed:9,stop:0});
  c.life.restore(snap);c.roadInspections.restore(null);
  const ledger=c.resistance.snapshot();
  Object.assign(ledger.blocks.rustaveli,{intel:1,tools:0,jam:0,pressure:0,cool:0});
  c.resistance.restore(ledger)
 }
 try{
  wait(.5);g.render=()=>{};
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  if(!g.weapons.holstered)i.tap('holster');
  c.weather.restore({time:19.22});wait(8);
  check(g.story.roaming&&g.ai.isReal&&!p.godMode,'Real campaign required');

  g.bus.on('noise',e=>{
   if(e.kind==='printer')calls.push({heard:guard().heard,curious:guard().curious,
    d:guard().pos.distanceTo(e.pos),spent:m.spent,tools:tools(),active:c.roadInspections.active})
  });
  g.bus.on('city:roadInspection',e=>events.push([e.stage,e.post,e.observer,e.parcel]));
  g.bus.on('city:parcelRescued',e=>rescues.push([e.car,e.reason]));
  approach();
  check(wait(20,()=>guard()?.nightWatch&&guard().state==='post'),'No night relief');
  await shot('meet');
  check(m.actor&&/Mariam/i.test(p.promptText),'No introduction');
  hold(1);await shot('advice');
  check(p.lastInteract?.id==='printer-meet','No conversation');
  check(!m.spent&&!m.calling&&!calls.length,'Unpaid distraction');
  c.progression.award('side.edition',{});wait(5);
  traffic();
  check(wait(7,()=>c.roadInspections.active?.stage==='checking'),'No car stop');
  const stop=c.roadInspections.active;
  check(stop.parcel&&stop.observer===guard().id&&stop.seen,'No witnessed battery inspection');
  face(m.start);await shot('offer');
  hold(1.15);
  check(m.calling,'Mariam declined');
  face(m.goal);
  wait(1.2,()=>m.position.distanceTo(m.start)>1);await shot('walk');
  check(m.position.distanceTo(m.start)>.8&&m.position.distanceTo(m.goal)>1&&!m.spent,'Premature spend or snapped walk');
  check(wait(10,()=>calls.length>0),'No actual call');
  await shot('call');
  check(calls[0].tools===0&&calls[0].heard==='printer'&&calls[0].curious,'No hearing or premature payout');
  check(m.position.distanceTo(m.goal)<.65&&m.spent,'Mariam did not reach the stop');
  check(wait(4,()=>['investigate','suspicious'].includes(guard().state)),'No diversion');
  wait(.6);await shot('diverted');
  check(wait(10,()=>rescues.length>0),'Courier failed to clear');
  check(rescues[0][0]===car.id&&rescues[0][1]==='distraction'&&tools()===1&&car.speed>1,'Wrong courier reward');
  check(wait(65,()=>guard().state==='post'&&g.ai.alert==='calm'&&!m.calling),'No return to duty');
  check(m.snapshot().spent&&m.position.distanceTo(m.start)<.1,'Return or favour receipt missing');
  face(m.start);await shot('return');hold(1.2);
  check(calls.length===1&&rescues.length===1&&m.spent,'Repeated help');
  return {steps,events,calls,rescues,errors:g.errors}
 }catch(e){
  await shot('failure');return {steps,events,calls,rescues,error:e.stack,errors:g.errors}
 }finally{i.clear();g.render=draw}
}
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'printer',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 mkdirSync('shots/milestones',{recursive:true});
 await p.exposeFunction('printerShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  writeFileSync('shots/milestones/printer-'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(probe);
 console.log(JSON.stringify(result));
 assert.deepEqual([...errors,...result.errors],[]);
 assert.ok(!result.error,result.error)
}finally{await close()}
