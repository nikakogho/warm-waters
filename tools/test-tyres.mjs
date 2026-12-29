// Tyres in the real game: shot out with the player's rifle, seen flat, driven.
// node tools/gpu.mjs tools/test-tyres.mjs
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?gym=drive&gi=0&auto=1&hold=1',tag:'tyres',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length>2,null,{timeout:180000});
 const {image,...r}=await p.evaluate(async()=>{
  const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),S=g.vehicles,P=g.player,W=g.weapons,I=g.input;
  const {saveTyres,restoreTyres}=await import('/src/vehicles/tyres.js');
  g.startMission('rebel',{skipIntro:true});P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);
  for(const e of [...g.ai.enemies]){if(e.ride){delete e.actor.rig.update;e.ride=null}e.actor.dispose();e.alive=false}g.ai.enemies.length=0;S.crew.reset();
  const events=[];g.bus.on('vehicle:tyre',e=>events.push([e.id,e.wheel,e.by]));
  const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q};
  const k=S.cars[0],put=(x,z,yaw)=>{k.body.place(V(x,g.physics.groundAt(x,z).point.y+.66,z),yaw)};
  put(-20,0,-Math.PI/2);step(1);
  const view=g.renderer.domElement,w=800,h=Math.round(w*view.height/view.width),cv=document.createElement('canvas');cv.width=w*2;cv.height=h;const ctx=cv.getContext('2d');
  const look=q=>{const c=q.clone().sub(P.eye());P.yaw=Math.atan2(-c.x,-c.z);P.pitch=Math.atan2(c.y,Math.hypot(c.x,c.z))};
  const hub=i=>k.body.world(V(k.body.wheels[i].x,k.body.wheels[i].y,k.body.wheels[i].z),V());
  P.teleport(k.body.pos.clone().addScaledVector(k.body.R,-4.6).addScaledVector(k.body.B,-1.2));W.select('ak');step(1.5);
  const before=k.health;let shots=0;g.bus.on('shot',()=>shots++);for(let n=0;n<240&&!events.length;n++){look(hub(0));W.current.mag=Math.max(W.current.mag,5);I.set('aim',true);I.set('fire',n>20&&n%20<3);step(1/60)}
  I.set('fire',false);I.set('aim',false);step(3);
  const air=k.body.wheels.map(q=>q.air),lost=before-k.health;
  const cam=g.camera;cam.position.copy(hub(0)).addScaledVector(k.body.R,-2.6).addScaledVector(k.body.B,-1.5).add(V(0,.55,0));cam.lookAt(k.body.pos.clone().addScaledVector(k.body.B,-.5));cam.fov=50;cam.updateProjectionMatrix();for(let i=0;i<10;i++)g.render(.016);ctx.drawImage(view,0,0,w,h);
  // drive on it, straight ahead with the wheel untouched
  const entered=S.driver.enter(k);step(.5);const yaw=k.body.yaw,x=k.body.pos.clone();I.set('forward',true);step(4);
  const turned=Math.atan2(Math.sin(k.body.yaw-yaw),Math.cos(k.body.yaw-yaw)),v=k.body.speed,gone=k.body.pos.distanceTo(x);
  for(let i=0;i<8;i++)g.render(.016);ctx.drawImage(view,w,0,w,h);I.set('forward',false);
  const saved=saveTyres(k);restoreTyres(k,null);const mended=saveTyres(k);restoreTyres(k,saved);S.mendTyres(k);
  // a charge beside the car takes the near wheels, not the far ones
  S.driver.leave({force:true});put(-20,0,-Math.PI/2);k.health=320;step(1);events.length=0;
  W.explode(hub(1).addScaledVector(k.body.R,.7),6,60,'player');step(.2);const blast=events.map(e=>e[1]);
  g.startMission('rebel',{skipIntro:true});const reset=saveTyres(k);
  return {image:cv.toDataURL('image/jpeg',.92).split(',')[1],errors:g.errors,shots,air,lost,entered,turned,v,gone,saved,mended,blast,reset}
 });
 console.log(JSON.stringify(r));fs.mkdirSync('shots/veh-003',{recursive:true});fs.writeFileSync('shots/veh-003/flat.jpg',Buffer.from(image,'base64'));
 assert.deepEqual(r.errors,[]);assert.deepEqual(r.air,[0,1,1,1]);assert.ok(r.lost>0&&r.lost<20);
 assert.ok(r.entered&&r.v>4&&Math.abs(r.turned)>.03);assert.deepEqual(r.saved,[0,1,1,1]);assert.equal(r.mended,null);assert.equal(r.reset,null);
 assert.ok(r.blast.includes(1)&&!r.blast.includes(2));
}finally{await close()}
