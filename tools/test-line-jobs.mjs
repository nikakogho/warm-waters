// node tools/gpu.mjs tools/test-line-jobs.mjs [both|count|east|signatures|mosaic|timed] [--restart]
// Stage story completion and one public platform start. Use the ordinary
// movement, sight, guard, hazard and interaction rules from then on.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
async function run(mode){
 const g=window.__game,c=g.city,p=g.player,i=g.input,draw=g.render;
 const h=1/30;
 const tick=()=>g.step(h*.5,h);
 function wait(t,until){for(let j=0;j<Math.ceil(t/h);j++){tick();if(until?.())return true}return false}
 function look(x,z,pitch=0){
  const a=p.yaw-Math.atan2(p.pos.x-x,p.pos.z-z),k=.0022*(g.settings.sensitivity??1);
  i.look(Math.atan2(Math.sin(a),Math.cos(a))/k,(p.pitch-pitch)/k*(g.settings.invertY?-1:1))
 }
 function walk(x,z,r=.28){
  const distance=()=>Math.hypot(x-p.pos.x,z-p.pos.z);
  look(x,z);tick();i.set('forward',true);
  const ok=wait(2+distance()/1.8,()=>{if(distance()<=r)return true;look(x,z)});
  i.set('forward',false);wait(.16);
  if(!ok)throw Error('blocked going to '+x+','+z)
 }
 const u=c.underLine,l=u.line,j=u.jobs,steps=[],events=[];
 const guards=()=>g.ai.enemies.filter(e=>e.lineGuard&&e.alive);
 const round=x=>+x.toFixed(2),local=q=>[q.x-l.x,q.z-l.z,q.y-l.y].map(round);
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 function log(stage){
  steps.push({stage,r46:!!g.scene.getObjectByName('Under the Line • three-car work train')?.userData.r46,ai:g.ai.isReal,active:u.active,god:p.godMode,holstered:g.weapons.holstered,at:local(p.pos),hp:p.health,t:round(g.time),prompt:p.promptText,alert:g.ai.alert,
   guard:guards().map(e=>[e.id,...local(e.pos),round(e.yaw),e.state,round(e.awareness)]),tasks:j.snapshot()})
 }
 function face(x,z,y=2.16){
  const d=l.at(x,z,y).sub(p.eye());p.yaw=Math.atan2(-d.x,-d.z);p.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));
  wait(.14)
 }
 async function shot(name){
  log(name);for(let n=0;n<5;n++)draw(1/30);
  await new Promise(r=>setTimeout(r,180));await window.lineShot(name)
 }
 function go(x,z){
  walk(x+l.x,z+l.z,.21);check(p.alive,'Player down')
 }
 function crouch(yes){
  if(p.crouched!==yes){i.tap('crouch');wait(.22)}
 }
 function until(t,fn,msg){if(!fn())check(wait(t,fn)&&p.alive,msg)}
 function cross(x,z){
  crouch(false);go(x,-z);
  until(18,()=>u.train.crossing(x)==='safe','No clear crossing');
  go(x,z);log('cross '+x)
 }
 async function use(id,x,z,y=2.16,picture){
  face(x,z,y);
  if(picture)await shot(picture);
  if(p._.interact.current?.deny&&u.watch.alerted()){
   log('wait under cover '+id);
   wait(35,()=>!u.watch.alerted()||!p.alive);
   face(x,z,y)
  }
  if(!p._.interact.current&&p.crouched){crouch(false);face(x,z,y)}
  const a=p._.interact.current,prev=p.lastInteract;
  check(a?.id===id&&!a.deny,'Missing '+id+' · '+p.promptText);
  i.set('interact',true);wait(a.hold+.22,()=>p.lastInteract!==prev);i.clear();wait(.12);
  check(p.lastInteract!==prev&&p.lastInteract?.id===id,'Rejected '+id)
 }
 async function count(){
  go(-47,-4.15);face(-47,-6.62,2.4);await shot('declaration');
  go(-47,-5.24);await use('count-order',-47,-6.62);
  cross(-36,5.62);go(-48,5.62);crouch(true);go(-48,9.48);go(-35,9.48);
  await use('count-arm',-35,8.2,2.37,'recorder');
  go(-33,9.42);face(-35,8.2,2.35);
  until(40,()=>j.snapshot().count.trace.every(Boolean),'No trace');
  await shot('trace');
  // Wait behind the recorder cabinet for the officer to start away.
  const officer=guards().find(e=>e.id==='line-watch-scale');
  if(officer)wait(54,()=>officer.pos.z-l.z<14&&officer.pos.x-l.x< -27&&officer.pos.x-l.x> -30.3&&officer.moving);
  go(-35,9.5);go(-35,21.42);go(-24,21.42);
  await use('count-print',-24,20,2.15,'strip');
  go(-35,21.42);go(-35,9.48);go(-48,9.48);go(-48,5.62);
  cross(-36,-5.62);
  const idx=j.snapshot().count.trace.findIndex(n=>n>18),x=-49.2+idx*2.2;
  check(idx>=0,'Missing reading');go(x,-5.28);
  await use('count-'+['circle','triangle','square'][idx],x,-6.62);
  check(j.snapshot().count.outcome==='inspection','No inspection receipt');
  go(-47,-4.08);face(-47,-6.62,2.44);await shot('inspection')
 }
 async function mosaic(){
  const progress=()=>j.snapshot().mosaic;
  go(p.pos.x-l.x,-5.64);go(43,-5.64);go(43,-3.79);face(43,-6.78,2.43);await shot('mosaic');
  if(!progress().started){go(43,-5.4);await use('mosaic-start',43,-6.78)}
  const berth=guards().find(e=>e.id==='line-watch-berth');
  async function desk(){
   go(20,5.58);crouch(true);
   if(berth)wait(58,()=>berth.pos.z-l.z>21.2&&berth.pos.x-l.x>20&&berth.pos.x-l.x<23&&berth.moving&&Math.sin(berth.yaw)<0);
   log('berth heading toward crate');
   go(16,5.62);go(16,8.4);go(10,8.4);go(10,14.13);
   await use('mosaic-desk',10,14.66,2.13,'desk');
   go(10,8.4);go(16,8.4);go(16,5.62);go(20,5.62);
   check(progress().pieces&1,'Desk interrupted')
  }
  async function crate(){
   go(35.5,5.6);crouch(true);
   if(berth)wait(58,()=>berth.pos.z-l.z<18.2&&berth.pos.x-l.x>23.5&&berth.moving&&Math.sin(berth.yaw)>0);
   log('berth heading away from crate');
   go(32,5.62);go(32,14);go(34,14);go(34,18.63);
   await use('mosaic-crate',34,19.45,2.16,'crate');
   go(34,14);go(32,14);go(32,5.62);go(35.5,5.6);
   check(progress().pieces&2,'Crate interrupted')
  }
  if(progress().pieces!==3){
   cross(36,5.62);
   if(mode==='second-approach'&&!(progress().pieces&2))await crate();
   if(!(progress().pieces&1))await desk();
   if(!(progress().pieces&2))await crate();
   cross(36,-5.62)
  }
  go(43,-5.4);face(43,-6.78);
  const still=()=>u.train.crossing(43)==='safe';
  if(!progress().fitted){
   until(32,()=>!still(),'No vibration warning');
   until(16,still,'No fresh interval');
   await use('mosaic-fit',43,-6.78)
  }
  until(40,()=>progress().rubbed,'No rubbing');
  await shot('rubbing');
  wait(.95);face(43-u.train.state.direction*6,0,2.38);
  await shot('passing-coaches');until(16,still,'No interval after pass');
  const choice=['signatures','second-approach'].includes(mode)?'signatures':'name',x=mode==='signatures'?44.48:41.52;
  go(x,-5.4);await use('mosaic-'+choice,x,-6.78);
  check(j.snapshot().mosaic.outcome===choice,'No restored mosaic');
  go(43,-3.79);face(43,-6.78,2.43);await shot('restored')
 }
 try{
  for(let n=0;n<5;n++)g.step(1/30);g.render=()=>{};
  if(!g.story.roaming)for(const id of ['roof','scout','power','radios','out'])g.story.advance(id);
  wait(.7);g.story.hush();if(!g.weapons.holstered)i.tap('holster');wait(.75);
  const west=mode==='both'||mode==='count';
  window.lineCheckpoint=g.story.checkpoint.snapshot('line trial');
  p.teleport(l.at(west?-70.7:70.7,-5,1.06),west?-Math.PI/2:Math.PI/2);wait(1.3);
  if(u.watch.alerted())wait(45,()=>!u.watch.alerted());
  log('arrival');
  check(g.ai.isReal&&p.alive&&!p.godMode&&u.active,'No active guarded site');
  const rescues=p._.move.rescues.length;
  for(const key of ['ai:sighting','enemy:killed','city:fortAlarm','player:damaged'])
   g.bus.on(key,e=>events.push([key,local(p.pos),e.id||e.type||e.enemyId]));
  let interrupted;
  if(west){
   try{await count()}
   catch(err){
    if(mode!=='both'||!p.alive)throw err;
    interrupted=String(err.stack);i.clear();await shot('count-failure');
    p.teleport(l.at(70.7,-5,1.06),Math.PI/2);crouch(false);wait(1);
    if(u.watch.alerted())wait(60,()=>!u.watch.alerted());
    log('second staged start')
   }
  }
  if(mode!=='count')await mosaic();
  const data=j.snapshot();j.restore(data);wait(.3);
  for(const id of ['count','mosaic'])if(data[id].outcome){
   check(j.snapshot()[id].outcome===data[id].outcome&&c.progression.claimed('line:'+id),'Missing '+id+' receipt')
  }
  check(rescues===p._.move.rescues.length,'Player required rescue');
  log('return');
  const seen=id=>[steps[0],steps.at(-1)].every(q=>q.guard.some(e=>e[0]==='line-watch-'+id));
  if(west)check(seen('scale'),'Missing weigh officer');
  if(mode!=='count')check(seen('berth'),'Missing workshop guard');
  return {steps,events,errors:g.errors,saved:c.save(),error:interrupted}
 }catch(err){
  i.clear();await shot('failure');return {steps,events,errors:g.errors,error:String(err.stack)}
 }finally{g.render=draw}
}
const mode=process.argv[2]||'both',dir='shots/line-jobs';
const cold=process.argv.includes('--restart');
if(cold)assert.ok(mode==='signatures'&&process.env.WW_PACKAGED==='1','Use signatures --restart with the packaged game');
const page='?city=1&survey=1&mission=stairs&auto=1&hold=1';
const {app,p,close,dir:profile}=await open({page,tag:'line-jobs',args:['--ww-hidden','--mute-audio']});
async function capture(app,name){
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1440}).toJPEG(94).toString('base64')
  });
  writeFileSync(dir+'/'+mode+'-'+name+'.jpg',Buffer.from(data,'base64'))
 }
async function restart(){
 const { _electron }=await import('playwright');
 const {closeFallback}=await import('./lib/close-fallback.mjs');
 const {resolve}=await import('node:path');
 const first=await app.evaluate(({app})=>({exe:app.getPath('exe'),data:app.getPath('userData'),pid:process.pid}));
 assert.equal(resolve(first.data),resolve(profile));
 // Keep only this run's own temporary profile until the second process exits.
 // The outer close() then cleans it up using open.mjs's normal teardown.
 const stopFirst=closeFallback(app.process()),timer=setTimeout(stopFirst,12000);
 try{await app.close()}finally{clearTimeout(timer)}
 const next=await _electron.launch({executablePath:first.exe,args:['--user-data-dir='+profile,'--windowed',
  '--page='+page,'--disable-gpu-vsync','--disable-frame-rate-limit','--ww-hidden','--mute-audio']});
 const stop=closeFallback(next.process());
 try{
  const second=await next.evaluate(({app})=>({exe:app.getPath('exe'),data:app.getPath('userData'),pid:process.pid}));
  assert.notEqual(first.pid,second.pid);assert.equal(second.exe,first.exe);assert.equal(second.data,first.data);
  const q=await next.firstWindow();
  await q.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
  const proof=await q.evaluate(()=>{
   const g=window.__game;
   for(let n=0;n<20;n++)g.step(1/30,1/30);
   const u=g.city.underLine,m=u.jobs.snapshot().mosaic,v=g.player.pos;
   const paid=g.city.progression.claimed('line:mosaic');
   const offers=u.jobs.mosaic.actions.filter(a=>a.enabled()).map(a=>a.id);
   return {m,paid,offers,at:[v.x-u.line.x,v.z-u.line.z],active:u.active,errors:g.errors}
  });
  console.log('cold restart',proof);
  writeFileSync(dir+'/'+mode+'-restart.json',JSON.stringify({newProcess:true,...proof},null,2));
  assert.equal(proof.m.outcome,'signatures');assert.equal(proof.paid,true);
  assert.ok(proof.active&&Math.hypot(proof.at[0]-43,proof.at[1]+3.79)<2);
  assert.deepEqual(proof.offers,[]);assert.deepEqual(proof.errors,[]);
  await q.evaluate(()=>{for(let n=0;n<6;n++)window.__game.render(1/30)});
  await q.waitForTimeout(180);await capture(next,'restart')
 }finally{
  const timer=setTimeout(stop,12000);
  try{await next.close()}finally{clearTimeout(timer)}
 }
}
try{
 mkdirSync(dir,{recursive:true});
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 await p.exposeFunction('lineShot',name=>capture(app,name));
 let result=await p.evaluate(run,mode);
 if(mode==='timed'||cold){
  // Retain failures separately. The first two attempts are from scratch.
  // Later retries restore only actual fragment progress from this run.
  let best;
  for(let n=1;result.error&&n<=3;n++){
   writeFileSync(dir+'/'+mode+'-trial-'+n+'.json',JSON.stringify(result,null,2));
   const current=result.steps.at(-1).tasks;
   if(!best||current.mosaic.pieces===3||!best.mosaic.pieces)best=current;
   console.log('interruption',n,result.steps.at(-1),result.error);
   await p.evaluate(data=>{
    const g=window.__game;
    g.startMission(g.difficultyId,{from:window.lineCheckpoint,skipIntro:true});
    g.city.underLine.restore({jobs:data})
   },n===1?null:best);
   result=await p.evaluate(run,n%2?'second-approach':cold?'signatures':'timed')
  }
 }
 if(mode==='east'&&result.error){
  writeFileSync(dir+'/east-first.json',JSON.stringify(result,null,2));
  await p.evaluate(()=>{
   const g=window.__game;
   g.startMission(g.difficultyId,{from:window.lineCheckpoint,skipIntro:true});
   g.city.underLine.restore()
  });
  result=await p.evaluate(run,'signatures')
 }
 if(mode==='mosaic'){
  console.log('mosaic',JSON.stringify({last:result.steps.at(-1),events:result.events,error:result.error}));
  writeFileSync(dir+'/mosaic.json',JSON.stringify(result,null,2));
  await p.evaluate(()=>{
   const g=window.__game;
   if(!g.player.alive||g.state!=='playing'){
    g.startMission(g.difficultyId,{from:window.lineCheckpoint,skipIntro:true});
    g.city.underLine.restore()
   }
  });
  const west=await p.evaluate(run,'count');
  writeFileSync(dir+'/warm-count.json',JSON.stringify(west,null,2));
  console.log('west',JSON.stringify({last:west.steps.at(-1),events:west.events,error:west.error}));
  assert.ifError(west.error);assert.deepEqual(west.errors,[])
 }
 writeFileSync(dir+'/'+mode+'.json',JSON.stringify(result,null,2));
 console.log(JSON.stringify({last:result.steps.at(-1),events:result.events,errors:result.errors,saved:result.saved}));
 assert.ifError(result.error);assert.deepEqual(result.errors,[])
 if(cold){assert.equal(result.saved,true);await restart()}
}finally{await close()}
