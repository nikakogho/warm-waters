// node tools/gpu.mjs tools/test-station-shelter.mjs [--decoy | --both]
// The route probe covers the public approaches. Here we stage just inside
// the intake office and use normal holds, movement, health and perception.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
async function run(decoy){
 const g=window.__game,{city:c,input:i,player:p,weapons:w}=g;
 const {wait,walk}=(await import('/src/player/tests/ghost.js')).controls(g);
 const s=g.world.uptown.subsurface.station,r=c.stationShelter;
 const draw=g.render,steps=[],events=[],round=n=>+n.toFixed(2);
 const check=(ok,why)=>{if(!ok)throw Error(why)};
 const pos=q=>q.toArray().map(round),men=()=>g.ai.enemies.filter(e=>e.stationGuard===s.id&&e.alive);
 function log(stage,extra={}){
  steps.push({stage,t:round(g.time),at:pos(p.pos),hp:p.health,alert:g.ai.alert,prompt:p.promptText,
   posts:men().map(e=>[e.id,e.state,pos(e.pos),round(e.awareness)]),...extra})
 }
 async function shot(name){
  for(let j=0;j<4;j++)draw(1/30);
  await new Promise(r=>setTimeout(r,170));await window.shelterShot(name)
 }
 const go=(x,z)=>walk(s.x+x,s.z+z,.19);
 async function inspect(name,x,z,h){
  const d=s.at(x,z,h).sub(p.eye());
  p.yaw=Math.atan2(-d.x,-d.z);p.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));
  wait(.23);log(name);await shot(name);
  const q=p._.interact.current;
  check(q?.id==='departure-'+name&&!q.deny,'Missing interaction at '+name);
  return q
 }
 function hold(q){
  const last=p.lastInteract;
  i.set('interact',true);wait(q.hold+.3,()=>p.lastInteract!==last);i.clear();wait(.16);
  check(p.lastInteract!==last&&p.lastInteract?.id===q.id,'Failed E at '+q.id)
 }
 try{
  for(let j=0;j<5;j++)g.step(1/30);g.render=()=>{};
  for(const stage of ['roof','scout','power','radios','out'])g.story.advance(stage);
  wait(.7);g.story.hush();
  if(!w.holstered)i.tap('holster');
  // Let the three real posts stream in from outside the room.
  p.teleport(s.at(-5,-65,g.world.groundAt(s.x-5,s.z-65)-s.y+.06),Math.PI);
  wait(1.35);
  log('approach');
  check(men().length===3&&men().every(e=>Math.abs(e.pos.y-s.y)<.3),'Station posts unavailable');
  for(const key of ['ai:sighting','enemy:killed','city:fortAlarm','interact','player:damaged'])
   g.bus.on(key,e=>events.push([round(g.time),key,e.enemyId||e.id||e.type,pos(p.pos)]));
  p.teleport(s.at(-11.45,-16.9,.06),Math.PI);wait(.3);
  check(p.alive&&g.ai.isReal&&!p.godMode&&g.story.roaming&&w.holstered,'Bad start');
  const rescues=p._.move.rescues.length,xp=c.progression.xp;
  i.tap('crouch');wait(.3);
  go(-9.25,-13.48);hold(await inspect('desk',-9.25,-12,.94));
  check(r.snapshot().copied&&!r.snapshot().choice,'No list');
  go(-11.45,-13.42);go(-11.45,-6.85);go(-11.45,-1.2);go(-11.45,3);
  const ledger=await inspect('ledger',-12.65,3,.99);
  if(decoy){
   // Approach the handset from its right. Standing in front of it
   // leaves a diagonal view from the officer's aisle through the doorway.
   go(-11.45,7.15);go(-11.45,19);go(-7.64,19.18);
   const radio=await inspect('radio',-9,19.8,1.36);
   const before=men().map(e=>e.pos.clone());
   hold(radio);log('broadcast');
   check(men().some(e=>e.state==='search'),'No response');
   wait(5.5);
   const moved=men().map((e,j)=>round(e.pos.distanceTo(before[j])));
   log('response',{moved});check(Math.max(...moved)>2,'No physical response')
  }else{
   hold(ledger);go(-9,3);go(-9,0);go(-5.3,0);go(0,0);wait(2.2);
   check(!r.restricted(s.id,p.pos),'Closure ineffective');log('passage');await shot('passage')
  }
  check(r.snapshot().choice===(decoy?'decoy':'closure')&&!r.target(),'Missing outcome');
  check(c.progression.xp-xp===140&&c.progression.claimed('station:departure'),'Bad award');
  check(men().length===3&&p.alive&&rescues===p._.move.rescues.length,'Lost player or guard');
  check(events.every(e=>e[1]==='interact'),'Detected or injured during route');
  return {steps,events,errors:g.errors}
 }catch(err){
  i.clear();log('failure');await shot('failure');return {steps,events,errors:g.errors,error:err.stack}
 }finally{i.clear();g.render=draw}
}
const decoy=process.argv.includes('--decoy');
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'station-shelter',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:230000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 mkdirSync('shots/station-shelter',{recursive:true});
 await p.exposeFunction('shelterShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  writeFileSync('shots/station-shelter/'+name+'.jpg',Buffer.from(data,'base64'))
 });
 // Reset the two ledgers and the real story/AI between branches to share
 // one Electron process and city load. Never change a live guard in place.
 const both=process.argv.includes('--both');
 const initial=both&&await p.evaluate(()=>{
  const c=window.__game.city;
  return {progress:c.progression.snapshot(),station:c.stationShelter.snapshot()}
 });
 const results=[];
 for(const branch of both?[false,true]:[decoy]){
  if(results.length)await p.evaluate(({progress,station})=>{
   const g=window.__game;
   g.city.progression.restore(progress);g.city.stationShelter.restore(station);
   g.startMission(g.difficultyId,{skipIntro:true})
  },initial);
  const result=await p.evaluate(run,branch);
  results.push(result);console.log(JSON.stringify(result))
 }
 for(const result of results){
  assert.deepEqual([...errors,...result.errors],[]);assert.ok(!result.error,result.error)
 }
}finally{await close()}
