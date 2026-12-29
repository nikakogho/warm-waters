// node tools/gpu.mjs tools/test-cache-crew.mjs
// Staged end of The Stairs, tools, district ledgers and witness position at
// two survey bypass hatches. Every latch and reward uses the player inputs.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function probe(){
 const g=window.__game,{city:c,input:i,player:p,world:w}=g,district='rustaveli';
 const crew=c.resistance,book=c.progression,caches=c.caches;
 const {wait}=(await import('/src/player/tests/ghost.js')).controls(g,1/60);
 const panel=document.querySelector('#cache-panel'),draw=g.render,steps=[],events=[];
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const tap=(action='interact')=>{i.tap(action);wait(.015)};
 const state=()=>({cash:book.cash,xp:book.xp,influence:book.influence[district],dressings:p.medkits,crew:crew.report(district),
  prompt:p.promptText,choosing:caches.choosing,dialog:panel?.hidden?'':panel?.innerText,alert:g.ai.alert});
 async function shot(name){
  steps.push({name,...state()});
  for(let j=0;j<4;j++)draw(1/30);
  await new Promise(resolve=>setTimeout(resolve,220));await window.cacheShot(name)
 }
 function stage(label,tools){
  const s=caches.spots.find(a=>a.label===label);
  check(s?.district===district&&!c.territories.liberated(district),'Missing occupied bypass cache '+label);
  const snap=crew.snapshot();
  Object.assign(snap.blocks[district],{tools,intel:tools?0:1,jam:0,pressure:0,cool:0});
  snap.bags=[{at:district,rest:6,kit:tools>0},{at:'baths',rest:30,kit:false}];
  crew.restore(snap);
  const x=s.x-s.nx*1.45,z=s.z-s.nz*1.45;
  p.teleport(new g.THREE.Vector3(x,w.groundAt(x,z)+.08,z),Math.atan2(-s.nx,-s.nz));p.pitch=-.8;
  wait(.85);
  check(p.grounded&&s.mesh.visible&&/cache/i.test(p.promptText),'No hatch prompt at '+label);
  return s
 }
 async function openCache(s,photo){
  tap();
  check(panel&&!panel.hidden,'No latch panel');
  const zone=panel.querySelector('span'),cursor=panel.querySelector('i');
  for(let n=1;n<=3;n++){
   check(panel.innerText.includes('Latch '+n),'Missing latch '+n);
   const center=parseFloat(zone.style.left)+parseFloat(zone.style.width)/2;
   check(wait(2,()=>Math.abs(parseFloat(cursor.style.left)-center)<1.6),'Missed amber band');
   if(n===2&&photo)await shot('latch');
   tap()
  }
  wait(.18);
  check(caches.choosing&&!book.claimed(s.key),'Premature award');
  if(photo)await shot('choice')
 }
 function repeat(s){
  check(book.claimed(s.key)&&!caches.choosing&&!s.mesh.visible,'Missing receipt or visible paid hatch');
  const before=state();
  tap();wait(.15);tap('order');wait(.15);
  check(before.cash===book.cash&&before.xp===book.xp&&before.dressings===p.medkits&&!caches.choosing,'Repeat claim')
 }
 try{
  wait(.5);g.render=()=>{};
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  if(!g.weapons.holstered)i.tap('holster');wait(8);
  check(g.story.roaming&&g.ai.isReal&&!p.godMode,'Real campaign required');
  book.award('tools:utility',{});p.medkits=p.maxMedkits-1;
  const rescues=p._.move.rescues.length;
  g.bus.on('city:resistance',e=>{if(e.district===district)events.push({kind:e.kind,text:e.text})});
  const a=stage('Griboedov South',2);
  await openCache(a,false);
  const first=state();
  // A different courier fills the final slot while the player considers Y.
  check(crew.supply(district),'Crew capacity not available');
  tap('order');wait(.2);
  check(!book.claimed(a.key)&&crew.report(district).tools===3&&book.xp===first.xp,'Full stores consumed the cache');
  await shot('full');
  tap();wait(.25);
  check(book.cash===first.cash+45&&book.xp===first.xp+55&&p.medkits===first.dressings+1,'Personal loot');
  check(book.influence[district]===first.influence+4,'Personal influence');
  repeat(a);await shot('personal');wait(4);
  check(!events.some(e=>e.kind==='jam'),'Personal loot started a radio jam');
  const b=stage('Kirile Ukleba',0);
  await openCache(b,true);
  const second=state();
  tap('order');wait(.25);
  check(book.cash===second.cash&&book.xp===second.xp+55&&p.medkits===second.dressings,'Crew award duplicated personal loot');
  check(book.influence[district]===second.influence+4,'Crew influence');
  repeat(b);await shot('sent');
  check(wait(9,()=>crew.jammed(district)),'No radio jam after handoff');
  wait(.3);await shot('jam');
  const q=crew.report(district);
  check(q.intel===0&&q.tools===0&&events.filter(e=>e.kind==='jam').length===1,'Wrong cost or jam count');
  check(p.alive&&rescues===p._.move.rescues.length,'Unsafe approach');
  return {steps,events,errors:g.errors}
 }catch(e){
  await shot('failure');return {steps,events,error:e.stack,errors:g.errors}
 }finally{i.clear();g.render=draw}
}
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'cache-crew',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 mkdirSync('shots/milestones',{recursive:true});
 await p.exposeFunction('cacheShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  writeFileSync('shots/milestones/cache-crew-'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(probe);
 console.log(JSON.stringify(result));
 assert.deepEqual([...errors,...result.errors],[]);
 assert.ok(!result.error,result.error)
}finally{await close()}
