// node tools/gpu.mjs tools/test-civil-inspection.mjs
// Append --render to capture the actual prompts. Stage free roam and initial car speed.
// Keep the actual sentries, exposure rules, camera occlusion and driver.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const render=process.argv.includes('--render');
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1'+(render?'':'&sim=1'),
 tag:'check-civil',args:['--ww-hidden','--mute-audio']});
try{
 p.on('pageerror',e=>console.error(e.message));
 p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,500))});
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length||
  /Could not start/.test(document.getElementById('boot')?.textContent),null,{timeout:100000});
 if(render)await p.exposeFunction('stopPicture',async name=>{
  const jpg=await app.evaluate(async({BrowserWindow})=>{
   const page=BrowserWindow.getAllWindows()[0].webContents;
   const frame=()=>page.capturePage(undefined,{stayHidden:true,stayAwake:true});
   // A hidden window can return the previous scene on its first capture.
   await frame();
   return (await frame()).resize({width:1280}).toJPEG(92).toString('base64')
  });
  mkdirSync('shots/milestones',{recursive:true});
  writeFileSync('shots/milestones/civil-stop-'+name+'.jpg',Buffer.from(jpg,'base64'))
 });
 const result=await p.evaluate(async()=>{
  if(!window.__game?.ready)throw Error(window.__game?.errors?.join()||document.getElementById('boot')?.textContent);
  const g=window.__game,{player:P,input:I,city:c,vehicles:V}=g,desk=c.occupation;
  const step=t=>g.step(t,1/60),events=[];
  g.bus.on('city:papersCheck',e=>events.push(e));
  step(.2);
  const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}));
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  c.weather.restore({time:6.8});step(.5);
  const beforeTap=g.weapons.holstered;
  key('Digit0',true);step(.08);key('Digit0',false);step(.3);
  if(g.weapons.holstered===beforeTap)throw Error('0 failed to toggle holster after warmup');
  if(beforeTap){key('Digit0',true);step(.08);key('Digit0',false)}
  step(.5);
  if(!g.weapons.holstered)throw Error('Weapon still drawn');
  const {x,z,dx,dz}=c.posts.approaches.find(q=>q.post==='park');
  const yaw=Math.atan2(-dx,-dz);
  function at(d,s,h=.09){
   const a=x-dx*d+dz*s,b=z-dz*d-dx*s;
   return new g.THREE.Vector3(a,g.world.groundAt(a,b)+h,b)
  }
  const guards=()=>g.ai.enemies.filter(e=>e.id.startsWith('post-park'));
  const sentry=guards().find(e=>e.state==='post');
  const side=Math.sign((sentry.pos.x-x)*dz-(sentry.pos.z-z)*dx);
  const log=[];g.bus.on('ai:sighting',e=>log.push(['seen',e.enemyId]));g.bus.on('city:brandish',e=>log.push(['weapon',e.observer]));
  function record(){
   log.push({pos:P.pos.toArray(),mode:P.mode,heat:desk.heat,prompt:desk.inspection.message,
    speed:P.speed,holstered:g.weapons.holstered,hour:c.weather.time,guards:guards().map(e=>[e.id,e.state])})
  }
  P.teleport(at(14,side*11.75),yaw);step(.48);
  record();I.set('forward',true);step(.75);record();step(.7);I.clear();step(.5);record();
  const walking=desk.inspection.message;
  await window.stopPicture?.('foot');
  I.set('back',true);step(4);I.clear();step(.3);record();
  const withdrew=!desk.inspection.active&&!desk.wanted;
  const car=V.cars.find(v=>v.id==='square-taxi');
  P.teleport(at(25,-5),yaw);
  car.body.place(at(25,0,1.12),yaw);step(.6);
  const entered=V.driver.enter(car);
  car.body.vel.set(dx*6,0,dz*6);step(1.7);
  I.set('jump',true);step(1.2);record();
  const driving=desk.inspection.message;
  await window.stopPicture?.('taxi');
  key('KeyU',true);const before=c.progression.cash;
  step(1.1);key('KeyU',false);I.clear();step(.25);record();
  return {log,walking,driving,events,entered,withdrew,paid:before-c.progression.cash,heat:desk.heat,errors:g.errors}
 });
 console.log(JSON.stringify(result));
 assert.deepEqual(result.errors,[]);
 assert.match(result.walking,/Checking ID/);assert(result.withdrew&&result.entered);
 assert.match(result.driving,/pay ₾40/);
 assert.deepEqual(result.events.map(e=>e.stage),['ordered','ordered','paid']);
 assert.equal(result.paid,40);assert.equal(result.heat,0)
}finally{await close()}
