// node tools/gpu.mjs tools/test-vehicle-screen.mjs --engine
// Controlled moving truck and placed sentry on the real supply lane.
// Hold player and guard still between sight checks, leave noise alone.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',
 tag:'screen',args:['--ww-hidden','--mute-audio']});
try{
 p.on('pageerror',e=>console.error(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const result=await p.evaluate(async()=>{
  const g=window.__game,{player:p,city:c,input:i,ai}=g;
  if(!g.ready)throw Error(g.errors?.join());
  const {look}=await import('/src/ai/perception.js'),{clearSight}=await import('/src/city/street-sight.js');
  g.step(.3);g.render=()=>g.scene.updateMatrixWorld();
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  c.weather.restore({time:13});g.story.hush();i.enabled=true;
  const wait=n=>{for(let t=0;t<n;t++)g.step(1/30)};
  wait(40);
  const truck=window.__screenTruck=c.life.traffic[1],road=truck.road;
  const base=Math.round(1740/road.step),at=road.pts[base],dir=road.pts[base+1].clone().sub(road.pts[base-1]).setY(0).normalize();
  const cross=dir.clone().set(-dir.z,0,dir.x);
  function point(d,z=0){
   const v=at.clone().addScaledVector(cross,d).addScaledVector(dir,z);
   v.y=g.world.groundAt(v.x,v.z);return v
  }
  c.life.update=()=>{};
  const yaw=Math.atan2(-cross.x,-cross.z);
  p.teleport(point(1.9),yaw+Math.PI);wait(15);
  const bus=g.vehicles.adopt({id:'qa-marsh',paint:'bus',taken:true,pos:point(0),yaw:Math.atan2(-dir.x,-dir.z)});
  const A=ai.debug,P=A.P;
  const e=window.__screenGuard=ai.placePost({id:'screen-foot',pos:point(-8),type:'rifleman',yaw});
  if(!e)throw Error('No street nav at '+JSON.stringify(point(-8)));
  function sample(){
   e.streetPost=false;e.yaw=Math.atan2(e.pos.x-p.pos.x,e.pos.z-p.pos.z);
   look(A,e,.02);e.streetPost=true;
   return {rate:e.rate,noise:P.noise,crouch:P.crouched,vis:P.vis,eye:P.eye.y-p.pos.y,
    chest:clearSight(g,e.eye,P.chest),head:clearSight(g,e.eye,P.eye),raw:A.los(e.eye,P.eye)}
  }
  wait(14);
  const standing=sample();
  function toggle(){i.set('crouch',true);wait(2);i.set('crouch',false);wait(20)}
  toggle();
  const crouch=sample();
  bus.body.pos.copy(point(0,28));bus.body.pos.y+=.62;bus.view.sync(bus.body,1);
  const clear=sample();
  toggle();
  truck.dir.copy(dir);truck.mesh.rotation.y=Math.atan2(dir.x,dir.z);
  Object.assign(truck,{away:false,held:false,speed:6.5,stop:0});
  truck.mesh.visible=true;
  const passing=[];
  for(let n=-4;n<=5;n++){
   truck.mesh.position.copy(point(0,n));passing.push(sample())
  }
  truck.mesh.position.copy(point(-3));
  return {at,standing,crouch,clear,passing,guard:e.pos,active:P.active,roaming:g.story.roaming,errors:g.errors}
 });
 console.log(JSON.stringify(result));
 if(process.argv.includes('--engine')){
  const {movingEngine}=await import('./lib/moving-engine.mjs');
  const sound=await p.evaluate(movingEngine);
  console.log(JSON.stringify(sound));assert.ok(sound.pass)
 }
 const {standing,crouch,clear,passing}=result;
 assert.ok(standing.rate>0&&standing.head&&!standing.crouch);
 assert.ok(crouch.crouch&&crouch.raw&&!crouch.head&&!crouch.chest&&crouch.rate===0);
 assert.ok(clear.rate>0&&clear.noise===crouch.noise);
 assert.ok(passing[0].rate>0&&passing.at(-1).rate>0&&passing.some(q=>q.rate===0&&!q.head&&!q.chest));
 assert.ok(passing.every(q=>q.raw&&!q.crouch&&q.noise===standing.noise))
}finally{await close()}
