// node tools/gpu.mjs tools/test-garrison.mjs [--sim] [--continuous | --board]
// Begin outside the garrison on the narrow pavement behind the left corner.
// From there use crouch, walk, look and E only. No clearance of defenders.
// By default the second stage restores a cleared yard to isolate the rear
// interlock. Continuous instead walks the public perimeter to the kerb,
// times the patrol and uses the codes without moving any actor. The sniper
// can see this last crossing. --board adds a separate exposed takeover hold.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function probe({sim,continuous,board}){
 const g=window.__game,{city:c,input:i,player:p,world:w}=g;
 const {wait,walk,look}=(await import('/src/player/tests/ghost.js')).controls(g);
 const draw=g.render,h=w.uptown.forts.find(f=>f.id==='barracks');
 const forts=c.forts,site=forts.sites.find(f=>f.id===h.id);
 const events=[],views=[],round=n=>+n.toFixed(2);
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const guards=()=>g.ai.enemies.filter(e=>e.id.startsWith('fort-barracks-')&&e.alive);
 const point=q=>{
  const x=q.x-h.x,z=q.z-h.z;
  return [x*Math.cos(h.yaw)-z*Math.sin(h.yaw),x*Math.sin(h.yaw)+z*Math.cos(h.yaw)].map(round)
 };
 const toward=q=>{
  const d=q.clone().sub(p.eye());
  look(q.x,q.z,Math.atan2(d.y,Math.hypot(d.x,d.z)));wait(.13)
 };
 const go=(x,z)=>{
  const q=h.at(x,z);walk(q.x,q.z,.21);
  check(p.grounded&&p.crouched&&p.mode==='walk','Lost footing')
 };
 async function shot(name){
  views.push({name,t:round(g.time),pos:point(p.pos),target:h.safe&&point(h.safe),prompt:p.promptText,
   tank:c.tank.snapshot(),hp:p.health,alert:g.ai.alert,heat:c.occupation.wanted,quiet:site.quiet,codes:forts.armorCodes,
   guards:guards().map(e=>[e.id.slice(-1),e.state,...point(e.pos),round(e.awareness)])});
  if(sim)return;
  for(let j=0;j<4;j++)draw(1/30);
  await new Promise(resolve=>setTimeout(resolve,220));await window.fortShot(name)
 }
 try{
  wait(.5);g.render=()=>{};
  if(sim){g.renderer.render(new g.THREE.Scene(),g.camera);wait(.1)}
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  wait(6);if(!g.weapons.holstered)i.tap('holster');wait(.75);
  check(g.story.roaming&&g.ai.isReal&&!p.godMode&&g.weapons.holstered,'Live roaming required');
  check(h.safe&&!forts.armorCodes&&!site.sabotaged&&site.quiet&&!site.captured,'Expected fresh garrison');
  for(const event of ['ai:sighting','enemy:killed','enemy:surrender','city:fortAlarm','shot','interact','progress:change'])
   g.bus.on(event,e=>events.push([event,e.id||e.enemyId||e.enemy?.id||e.by,e.xp,e.cash]));
  const start=h.at(-23.2,-8.5,.08),gap=h.at(-10.5,-7,1.25);
  p.teleport(start,Math.atan2(start.x-gap.x,start.z-gap.z));wait(.6);
  if(!p.crouched)i.tap('crouch');wait(.4);
  const rescues=p._.move.rescues.length;
  toward(gap);await shot('before');
  check(!h.inside(p.pos.x,p.pos.z)&&guards().length===site.total,'Missing guards or wrong perimeter');
  check(c.tank.active&&c.tank.root.visible,'Tank absent from stealth route');
  go(-10.5,-8.5);toward(h.safe);await shot('gap');
  go(-10.5,-4.45);toward(h.safe);await shot('inside');
  go(-7,-4.45);toward(h.safe);await shot('safe');
  check(/copy.*code/i.test(p.promptText)&&!forts.armorCodes,'No code prompt');
  i.set('interact',true);wait(1.3);check(!forts.armorCodes,'Early copy');
  wait(1);i.clear();wait(.22);await shot('copied');
  check(forts.armorCodes,'No codes');
  go(-10.5,-4.45);go(-10.5,-8.5);go(-23.2,-8.5);
  toward(gap);wait(1);
  if(g.ai.alert==='suspicious')wait(18,()=>g.ai.alert==='calm');
  await shot('escape');
  check(!h.inside(p.pos.x,p.pos.z)&&p._.move.rescues.length===rescues,'Did not walk out');
  check(!site.sabotaged&&!site.captured&&!site.muted&&site.quiet&&guards().length===site.total,'Changed fort state');
  check(!c.occupation.wanted&&g.ai.alert==='calm'&&p.health===100&&forts.armorCodes,'Detected or hurt');
  check(c.progression.claimed('barracks-orders')&&events.some(([,id,xp,cash])=>id==='barracks-orders'&&xp===220&&cash===70),'No unseen receipt');
  check(events.every(([type])=>type==='interact'||type==='progress:change'),'Unintended combat');
  const t=c.tank;
  check(t.active&&t.root.visible&&t.snapshot().hp===300,'Tank changed on stealth route');
  if(continuous){
   go(-23.2,14.1);await shot('corner');
   go(7.65,14.5);toward(h.at(11,10.45,.74));await shot('kerb');
   check(wait(14,()=>t.snapshot().x>12.4),'Tank never cleared the gate');
   go(7.65,10.45);
   toward(h.at(t.snapshot().x-3.36,10.45,.74));
  }else{
   const state=forts.snapshot();
   g.ai.reset();
   state.barracks.guards=h.guards.map(()=>({hp:0}));
   forts.restore(state);t.restore({hp:300,x:9,disabled:false});
   const rear=h.at(5.64,10.45,.74);
   p.teleport(h.at(3.95,10.45,.08),0);wait(.3);toward(rear);
  }
  await shot('interlock');
  check(guards().length===(continuous?site.total:0)&&t.active&&forts.armorCodes,'Expected correct roster with live tank, codes in hand');
  check(/shut down tank/i.test(p.promptText),'Interlock prompt missing');
  i.set('interact',true);wait(1.8);check(t.active,'Interlock opened early');
  wait(.9);i.clear();wait(.2);await shot('disabled');
  const saved=t.snapshot();
  check(events.some(([type,id])=>type==='interact'&&id==='tank-interlock'),'No interlock event');
  check(!t.active&&saved.disabled&&saved.hp===300,'Expected intact disabled tank');
  if(continuous)check(!site.captured&&p.alive&&p._.move.rescues.length===rescues,'Invalid shutdown');
  if(board){
   check(!t.seated,'Boarded without a second hold');
   i.set('interact',true);wait(1.24);i.clear();wait(.28);await shot('aboard');
   check(t.seated&&p.alive&&!site.captured,'Failed to take command');
   check(events.some(([type,id])=>type==='interact'&&id==='tank-board'),'No boarding event');
   return {views,events,errors:g.errors}
  }
  t.restore(saved);wait(.25);
  check(!t.active&&t.root.visible&&t.snapshot().disabled,'Tank woke on load');
  return {views,events,errors:g.errors}
 }catch(e){
  await shot('failure');return {views,events,error:e.stack,errors:g.errors}
 }finally{i.clear();g.render=draw}
}
const sim=process.argv.includes('--sim');
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1'+(sim?'&sim=1':''),tag:'garrison',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 mkdirSync('shots/milestones',{recursive:true});
 await p.exposeFunction('fortShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  writeFileSync('shots/milestones/garrison-'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const board=process.argv.includes('--board');
 const result=await p.evaluate(probe,{sim,board,continuous:board||process.argv.includes('--continuous')});
 console.log(JSON.stringify(result));
 assert.deepEqual([...errors,...result.errors],[]);
 assert.ok(!result.error,result.error)
}finally{await close()}
