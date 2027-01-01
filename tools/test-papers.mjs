// Stage completed chapters, a legacy clean register and an approaching truck.
// Hold Y at the real Vera Park stop with live driver physics and watch desk.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&mission=stairs&survey=1&auto=1&hold=1',tag:'papers',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:220000,polling:150});
 const result=await p.evaluate(()=>{
  const g=window.__game,P=g.player,I=g.input,draw=g.render,V=g.vehicles,C=g.city;
  const events=[];
  g.bus.on('city:inspection',e=>events.push(e.stage));
  const step=s=>g.step(s,1/60);
  try{
   step(.1);step(.1);g.render=()=>{};
   if(!g.weapons.holstered)I.tap('holster');
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   C.weather.advance((13-C.weather.hour+24)%24);step(1.25);
   const lane=g.city.posts.approaches.find(q=>q.post==='park');
   const v=V.cars.find(c=>c.id==='east-transport');
   const {x,z,dx,dz}=lane;
   const point=(x,z,h=0)=>new g.THREE.Vector3(x,g.world.groundAt(x,z)+h,z);
   const yaw=Math.atan2(-dx,-dz);
   P.teleport(point(x-dx*188-dz*12,z-dz*188+dx*12,.1),yaw);
   step(2.4);
   P.teleport(point(x-dx*15-dz*10,z-dz*15+dx*10,.1),yaw);
   v.body.place(point(x-dx*15-dz*3.5,z-dz*15+dx*3.5,1.12),yaw);
   step(.65);
   C.guestbook.restore({done:true,copied:true,seen:false,crew:{}});
   const entered=V.driver.enter(v);
   v.body.vel.set(3.8*dx,0,3.8*dz);step(.45);
   const message=C.occupation.inspection.message,alert=g.ai.alert;
   I.set('order',true);step(.8);I.clear();
   const speed=v.body.speed,rolling=events.slice(),checkpoint=C.occupation.inspection.checkpoint;
   I.set('jump',true);
   for(let i=0;i<160&&checkpoint.active?.stage!=='clear';i++)step(.1);
   I.clear();
   const saved=C.occupation.snapshot(),stopped=v.body.speed,stage=checkpoint.active?.stage;
   C.occupation.restore(saved);
   return {events,rolling,stopped,stage,entered,message,alert,speed,manifest:saved.manifest,passes:saved.passes,
    renewed:C.occupation.papers.available(),errors:g.errors}
  }finally{I.clear();g.render=draw;draw(0)}
 });
 console.log(JSON.stringify(result));
 assert.deepEqual(result.errors,[]);
 assert.ok(result.entered&&result.speed>.55);
 assert.match(result.message,/forged manifest/);
 assert.deepEqual(result.rolling,['ordered']);
 assert.ok(result.stopped<.55);
 assert.equal(result.stage,'clear');
 assert.deepEqual(result.events,['ordered','cleared']);
 assert.equal(result.manifest,'spent');assert.equal(result.renewed,false);
 assert.equal(result.passes[0][0],'park:east-transport')
}finally{await close()}
