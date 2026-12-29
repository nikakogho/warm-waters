// Real city: a car and a motorcycle head-on into moving traffic, the same car into a parked one, and who hears it.
// node tools/gpu.mjs tools/test-traffic-crash.mjs   -> shots/veh-024/crash.jpg
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'trafcrash',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,...r}=await p.evaluate(async()=>{
  const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),S=g.vehicles,P=g.player,o={};if(g.errors.length)return {errors:g.errors};
  for(let i=0;i<6;i++)g.step(.03,.03);
  const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q};
  const w=640,view=g.renderer.domElement,h=Math.round(w*view.height/view.width),cv=document.createElement('canvas');cv.width=w*3;cv.height=h;const c=cv.getContext('2d');let n=0;
  const pic=()=>{for(let i=0;i<8;i++)g.render(.016);c.drawImage(view,n++*w,0,w,h)};
  const life=g.city.life,noises=[],hits=[],thrown=[],hurt=[];const no=g.ai.noise;g.ai.noise=(a,b,k)=>{if(k==='crash')noises.push(Math.round(b));return no.call(g.ai,a,b,k)};
  g.bus.on('city:convoyHit',e=>hits.push(e.by));g.bus.on('vehicle:thrown',e=>thrown.push(e.speed));const dmg=P.damage;P.damage=(k,i)=>{hurt.push(Math.round(k));return dmg.call(P,Math.min(k,20),i)};
  // one soldier only, calm, 40 m from the accident; the rest out of it
  const guard=g.ai.enemies.find(e=>e.type==='rifleman'&&e.alive);for(const e of g.ai.enemies)if(e!==guard&&e.actor?.root)e.actor.root.visible=false;g.ai.enemies.length=0;g.ai.enemies.push(guard);
  const kits=S.cars.filter(k=>!k.wreck),car=kits.find(k=>k.m.paint==='sedan'||k.m.paint==='taxi'),bike=kits.find(k=>k.body.kit?.bike);
  const run=(k,a,v,own=true)=>{
   const at=a.mesh.position.clone().addScaledVector(a.dir,a.half+(k.body.kit?.extents[1]||2)+4);at.y=g.world.groundAt(at.x,at.z)+.62;
   if(P.mode==='drive')S.driver.leave({force:true});k.body.place(at,Math.atan2(a.dir.x,a.dir.z));P.teleport(at.clone().addScaledVector(V(a.dir.z,0,-a.dir.x),1.8));step(.05);S.driver.enter(k);k.body.wake();
   noises.length=hits.length=thrown.length=hurt.length=0;const h0=k.health,e0=k.engine,t0=a.health,ts=a.speed;let most=0;k.body.vel.copy(a.dir).multiplyScalar(-v);
   for(let i=0;i<30;i++){step(1/60);most=Math.max(most,k.body.hitV)}
   return {ts:+ts.toFixed(1),hull:Math.round(h0-k.health),engine:+(e0-k.engine).toFixed(2),glass:k.view.windows?.panes.filter(q=>q.broken).length,noise:[...noises],by:[...hits],thrown:thrown.map(q=>+q.toFixed(1)),hurt:[...hurt],theirs:Math.round(t0-a.health),wreck:!!a.wreck,after:+k.body.speed.toFixed(1),alert:!!life.alerted}};
  const cars=life.traffic.filter(a=>a.i>1&&!a.wreck),spare=cars.find(a=>a.speed>5)||cars[0];
  const side=q=>V(q.dir.z,0,-q.dir.x);
  {const a=spare,q=a.mesh.position.clone().addScaledVector(a.dir,6).addScaledVector(side(a),-28);const near=g.ai.debug?.paths?.nearest?.(q)||q;guard.pos.set(near.x,g.world.groundAt(near.x,near.z),near.z);guard.awareness=0;guard.heard=null}
  o.guardAt=Math.round(guard.pos.distanceTo(spare.mesh.position));
  o.car=run(car,spare,14);pic();o.guard={heard:guard.heard,awareness:+guard.awareness.toFixed(2),state:guard.state};step(2);o.guard2={state:guard.state,alert:g.ai.alert};
  P.health=100;const two=cars.find(a=>a!==spare&&!a.wreck);if(bike){o.bike=run(bike,two,12);pic()}
  // the same car, mended, into a parked one at the same closing speed
  P.health=100;const parked=kits.find(k=>k!==car&&k.body.kit&&!k.body.kit.bike&&!k.body.kit.military);
  if(parked){car.health=320;car.engine=1;car.view.windows?.mend();const b=parked.body;b.axes();if(P.mode==='drive')S.driver.leave({force:true});const at=b.world(V(0,0,-((b.kit?.extents[1]||2.2)+(car.body.kit?.extents[1]||2.2)+1.2)),V());car.body.place(at,b.yaw+Math.PI);P.teleport(at.clone().add(V(2,0,0)));step(.05);S.driver.enter(car);noises.length=hurt.length=0;const v=o.car.ts+14;car.body.vel.copy(b.B).multiplyScalar(v);const h0=car.health;step(.5);
   o.parked={v,hull:Math.round(h0-car.health),glass:car.view.windows?.panes.filter(q=>q.broken).length,noise:[...noises],hurt:[...hurt]};pic()}
  return {image:cv.toDataURL('image/jpeg',.92).split(',')[1],errors:g.errors,...o}
 });
 if(image){fs.mkdirSync('shots/veh-024',{recursive:true});fs.writeFileSync('shots/veh-024/crash.jpg',Buffer.from(image,'base64'))}
 console.log(JSON.stringify(r));assert.deepEqual(r.errors,[]);
 assert.ok(r.car.hull>20&&r.car.engine>0&&r.car.noise.length&&r.car.theirs>0&&!r.car.wreck);assert.deepEqual(r.car.by,[]);assert.equal(r.car.alert,false);assert.equal(r.guard.heard,'crash');
 if(r.bike)assert.ok(r.bike.thrown.length===1)
}finally{await close()}
