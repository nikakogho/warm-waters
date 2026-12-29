// Engine damage and roadside repair with the player's own rifle and hands.
// node tools/gpu.mjs tools/test-engine.mjs
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?gym=drive&gi=0&auto=1&hold=1',tag:'engine',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length>2,null,{timeout:180000});
 const {image,...r}=await p.evaluate(async()=>{
  const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),S=g.vehicles,P=g.player,W=g.weapons,I=g.input,o={};
  g.startMission('rebel',{skipIntro:true});P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);
  for(const e of [...g.ai.enemies]){if(e.ride){delete e.actor.rig.update;e.ride=null}e.actor.dispose();e.alive=false}g.ai.enemies.length=0;S.crew.reset();
  const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q};
  const k=S.cars[0],states=[];g.bus.on('vehicle:engine',e=>states.push(e.state));
  k.body.place(V(-20,g.physics.groundAt(-20,0).point.y+.66,0),-Math.PI/2);step(1);
  const view=g.renderer.domElement,w=800,h=Math.round(w*view.height/view.width),cv=document.createElement('canvas');cv.width=w*2;cv.height=h;const ctx=cv.getContext('2d');
  const look=q=>{const c=q.clone().sub(P.eye());P.yaw=Math.atan2(-c.x,-c.z);P.pitch=Math.atan2(c.y,Math.hypot(c.x,c.z))};
  const stand=q=>{q.y=g.physics.groundAt(q.x,q.z,q.y+1).point.y+.05;P.teleport(q)};
  stand(k.body.world(V(0,0,-6),V()));W.select('ak');step(1.5);
  const front=()=>k.body.world(V(.1,.12,-1.7),V());let shots=0;const off=g.bus.on('shot',()=>shots++);
  for(let n=0;n<2400&&k.engine>0&&!k.burning;n++){look(front());W.current.mag=20;I.set('aim',true);I.set('fire',n>20&&n%12<3);step(1/60)}
  I.set('fire',false);I.set('aim',false);o.shots=shots;o.hull=k.health;o.engine=k.engine;o.states=states;step(1);
  const cam=g.camera;cam.position.copy(k.body.world(V(-2.6,.9,-3.6),V()));cam.lookAt(k.body.world(V(0,.2,-.6),V()));for(let i=0;i<8;i++)g.render(.016);ctx.drawImage(view,0,0,w,h);
  // a dead engine does not move the car
  k.health=320;k.burning=false;o.entered=S.driver.enter(k);I.set('forward',true);step(3);o.deadSpeed=k.body.speed;I.set('forward',false);S.driver.leave({force:true});step(.6);
  // bonnet
  const hold=(at,from)=>{stand(from);step(.2);look(at);step(.3);const prompt=P.promptText;I.set('interact',true);step(4.4);I.set('interact',false);step(.2);return prompt};
  o.bonnet=hold(k.body.world(V(0,.3,-1.9),V()),k.body.world(V(0,0,-2.9),V()));o.patched=k.engine;
  S.puncture(k,0,9);step(.5);S.puncture(k,2,9);step(.5);
  stand(k.body.world(V(-1.75,0,-1.25),V()));step(.2);look(k.body.world(V(-.74,.2,-1.18),V()));step(.3);for(let i=0;i<8;i++)g.render(.016);ctx.drawImage(view,w,0,w,h);
  o.wheel=hold(k.body.world(V(-.74,.2,-1.18),V()),k.body.world(V(-1.75,0,-1.25),V()));o.first=k.body.wheels[0].air;
  o.rear=hold(k.body.world(V(-.74,.2,1.14),V()),k.body.world(V(-1.75,0,1.2),V()));o.second=k.body.wheels[2].air;o.spare=k.spare;
  o.again=S.driver.enter(k);I.set('forward',true);step(3);o.speed=k.body.speed;I.set('forward',false);
  S.overhaul(k);o.full=[k.engine,k.spare,...k.body.wheels.map(q=>q.air)];
  g.startMission('rebel',{skipIntro:true});o.reset=[k.engine,k.spare,k.body.power];
  return {image:cv.toDataURL('image/jpeg',.92).split(',')[1],errors:g.errors,...o}
 });
 console.log(JSON.stringify(r));fs.mkdirSync('shots/veh-004',{recursive:true});fs.writeFileSync('shots/veh-004/repair.jpg',Buffer.from(image,'base64'));
 assert.deepEqual(r.errors,[]);assert.equal(r.engine,0);assert.deepEqual(r.states,['rough','stall','dead']);assert.ok(r.hull>0);
 assert.ok(r.entered&&r.deadSpeed<.5);assert.match(r.bonnet,/patch the engine/);assert.equal(r.patched,.6);
 assert.match(r.wheel,/front left tyre/);assert.equal(r.first,1);assert.match(r.rear,/rear left tyre/);assert.equal(r.second,.6);assert.equal(r.spare,0);
 assert.ok(r.again&&r.speed>8);assert.deepEqual(r.full,[1,1,1,1,1,1]);assert.deepEqual(r.reset,[1,1,1]);
}finally{await close()}
