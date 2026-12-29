// Theft and hijacking: traffic and parked cars in the real city, then a crewed scout on the driving ground.
// node tools/gpu.mjs tools/test-hijack.mjs
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const ready=p=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
let {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'hijack',args:['--ww-hidden','--mute-audio']});
try{
 await ready(p);
 const {image,...r}=await p.evaluate(async()=>{
  const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),S=g.vehicles,P=g.player,I=g.input,o={};if(g.errors.length)return {errors:g.errors};
  const {installHijack}=await import('/src/vehicles/hijack.js');
  const wired=!!g.city.hijack,H=g.city.hijack||(g.city.hijack=installHijack(g));
  if(!wired){H.offer();const u=g.city.update;g.city.update=dt=>{u(dt);H.update(dt)}}
  P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);for(const e of [...g.ai.enemies])e.actor?.root&&(e.actor.root.visible=false);g.ai.enemies.length=0;
  const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q};
  const book=g.city.progression,life=g.city.life,terr=g.city.territories,real=terr.liberated;let free=false;terr.liberated=()=>free;
  book.award('test:trust',{rep:80});o.start=book.rep;const seen=[];g.bus.on('vehicle:stolen',e=>seen.push([e.id,e.driver,e.cost,e.lost]));
  const w=640,view=g.renderer.domElement,h=Math.round(w*view.height/view.width),cv=document.createElement('canvas');cv.width=w*3;cv.height=h*2;const ctx=cv.getContext('2d');let shot=0;
  const pic=()=>{for(let i=0;i<8;i++)g.render(.016);ctx.drawImage(view,shot%3*w,(shot/3|0)*h,w,h);shot++};
  const look=q=>{const c=q.clone().sub(P.eye());P.yaw=Math.atan2(-c.x,-c.z);P.pitch=Math.atan2(c.y,Math.hypot(c.x,c.z))};
  const stand=(x,z)=>P.teleport(V(x,g.world.groundAt(x,z)+.05,z));
  // stop one in the road, walk to the door, hold E
  const stop=id=>{const t=life.traffic.find(a=>a.id===id);for(let n=0;n<4;n++){const q=t.mesh.position.clone().addScaledVector(t.dir,14);stand(q.x,q.z);step(.5);for(let i=0;i<8&&t.speed>.2;i++)step(.5);if(t.speed<=.2)break}
   const q=t.mesh.localToWorld(V(1.75,0,.3));stand(q.x,q.z);look(t.mesh.localToWorld(V(0,1,-.1)));step(.3);return t};
  const t=stop('compact');o.stopped=t.speed;o.prompt=P.promptText;pic();
  step(3);o.waits=t.speed;const was=t.mesh.position.clone(),rep=book.rep;
  I.set('interact',true);step(.95);I.set('interact',false);o.lost=rep-book.rep;const run=H.runner.actor.root;look(run.position.clone().add(V(0,1,0)));step(.1);pic();
  const from=run.position.clone();step(1.2);const k=S.mine;o.driving=k?.id;o.moved=k&&+k.body.pos.distanceTo(was).toFixed(2);pic();
  step(3);o.ran=+run.position.distanceTo(from).toFixed(1);o.fast=[...life.traffic].map(a=>Math.round(a.mesh.position.distanceTo(P.pos)));o.refill=Math.round(t.mesh.position.distanceTo(P.pos));o.again=t.speed>0&&t.health===t.max;
  I.set('forward',true);step(3);I.set('forward',false);o.kmh=Math.round(k.body.speed*3.6);I.set('jump',true);step(3);I.set('jump',false);S.driver.leave({force:true});step(.3);
  const side=k.body.world(V(-4.2,0,-3),V());stand(side.x,side.z);look(k.body.pos);step(.1);pic();
  // coming back to it is not a second theft
  const r2=book.rep;S.driver.enter(k);step(.2);S.driver.leave({force:true});o.second=r2-book.rep;
  // Inspect the taken car in the live fleet. Exercise glass damage through
  // the normal break handler, then check a fresh model on restore.
  o.paint=k.m.paint;
  const weather=g.city.weather,wasHour=weather.hour;
  weather.advance((24-wasHour)%24);step(.3);
  S.driver.enter(k);step(.25);
  o.dipped=k.lamps.level[0];S.driver.leave({force:true});step(.2);
  weather.advance((wasHour-weather.hour+24)%24);
  o.broken=S.smash(k,0);step(.15);
  // saved and loaded
  const snap=JSON.parse(JSON.stringify(H.snapshot())),at=k.body.pos.clone();o.saved=snap.cars.length;S.cars.splice(S.cars.indexOf(k),1);k.view.root.removeFromParent();H.restore(snap);g.bus.emit('reset',{});const k2=S.cars.find(c=>c.id==='street-compact');o.loaded=k2&&+k2.body.pos.distanceTo(at).toFixed(2);
  o.restored=[k2.m.paint,k2.view.windows.panes[0].broken];
  // a parked taxi: free under occupation, marked once; the saloon in a liberated district costs a little
  const parked=S.cars.filter(c=>!c.m.taken&&['sedan','taxi','bus'].includes(c.m.paint));o.parked=parked.map(c=>c.id);
  const beside=c=>{const q=c.body.world(V(-1.9,0,.1),V());stand(q.x,q.z);look(c.body.pos.clone().add(V(0,.3,0)));step(.3)};
  beside(parked[0]);o.freePrompt=P.promptText;let r3=book.rep;S.driver.enter(parked[0]);step(.2);S.driver.leave({force:true});o.freeCost=r3-book.rep;
  free=true;beside(parked[1]);o.stealPrompt=P.promptText;pic();r3=book.rep;S.driver.enter(parked[1]);step(.2);S.driver.leave({force:true});o.stealCost=r3-book.rep;r3=book.rep;S.driver.enter(parked[1]);step(.2);S.driver.leave({force:true});o.stealAgain=r3-book.rep;
  terr.liberated=real;o.events=seen;o.wired=wired;
  return {image:cv.toDataURL('image/jpeg',.92).split(',')[1],errors:g.errors,...o}
 });
 console.log(JSON.stringify(r));if(image){fs.mkdirSync('shots/veh-006',{recursive:true});fs.writeFileSync('shots/veh-006/hijack.jpg',Buffer.from(image,'base64'))}
 assert.deepEqual(r.errors,[]);assert.match(r.prompt,/drag the driver out/);assert.ok(r.waits<1.3);assert.equal(r.lost,12);
 assert.equal(r.paint,'compact');assert.equal(r.dipped,1);assert.ok(r.broken);
 assert.deepEqual(r.restored,['compact',true]);
 assert.equal(r.driving,'street-compact');assert.ok(r.moved<1&&r.ran>6&&r.refill>150&&r.again&&r.kmh>15);
 assert.equal(r.second,0);assert.equal(r.saved,1);assert.ok(r.loaded<.5);
 assert.equal(r.freeCost,0);assert.match(r.stealPrompt,/Steal .*reputation -4/);assert.equal(r.stealCost,4);assert.equal(r.stealAgain,0)
}finally{await close()}
({p,close}=await open({page:'?gym=drive&auto=1&hold=1',tag:'hijack-crew',args:['--ww-hidden','--mute-audio']}));
try{
 await ready(p);
 const r=await p.evaluate(()=>{
  const g=window.__game,T=g.THREE,S=g.vehicles,P=g.player,I=g.input,o={};if(g.errors.length)return {errors:g.errors};
  P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);S.crew.blind=true;
  const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q};
  const k=S.cars.find(c=>c.crew),d=k.crew.driver,n=k.crew.gunner;k.body.vel.set(0,0,0);step(1/60);const drive=S.crew.drive;
  const q=k.body.world(new T.Vector3(-1.9,0,.2),new T.Vector3());P.teleport(q);o.before=[!!d.ride,!!n?.ride];
  k.body.vel.set(0,0,0);const c=k.body.pos.clone().sub(P.eye());P.yaw=Math.atan2(-c.x,-c.z);P.pitch=-.3;
  I.set('interact',true);for(let i=0;i<75&&d.ride;i++){k.body.vel.set(0,0,0);step(1/60);o.prompt??=P.promptText}I.set('interact',false);
  o.after=[!!d.ride,!!n?.ride];o.alive=[d.alive,n?.alive];o.stagger=d.stagger>1;o.enter=S.driver.enter(k);step(1);o.mine=S.mine?.id===k.id;o.errors=g.errors;return o
 });
 console.log(JSON.stringify(r));assert.deepEqual(r.errors,[]);assert.deepEqual(r.before,[true,true]);assert.deepEqual(r.after,[false,false]);assert.deepEqual(r.alive,[true,true]);assert.ok(r.stagger&&r.enter&&r.mine)
}finally{await close()}
