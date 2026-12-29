// Compare a slow approach under a real outage and the same van as the lights
// return. Stage night, breaker timer and road position. No injected orders.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?city=1&mission=stairs&survey=1&auto=1&hold=1&sim=1',tag:'slip',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 const report=await p.evaluate(()=>{
  const g=window.__game,{player:P,input:I,vehicles:V,city:C}=g;
  const step=t=>{for(let i=0;i<Math.round(t*60);i++)g.step(1/60,1/60)};
  step(.35);
  if(!g.weapons.holstered)I.tap('holster');
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  C.weather.advance((24-C.weather.hour)%24);step(1.3);
  const v=V.cars.find(c=>c.id==='east-transport'),q=C.posts.approaches.find(q=>q.post==='park');
  const {x,z,dx,dz}=q,yaw=Math.atan2(-dx,-dz);
  const at=(side,h)=>{
   const a=x-24*dx+dz*side,b=z-24*dz-dx*side;
   return new g.THREE.Vector3(a,g.world.groundAt(a,b)+h,b)
  };
  P.teleport(at(5,.08),yaw);v.body.place(at(0,1.12),yaw);step(.65);
  if(!V.driver.enter(v))throw Error('no van');
  const events=[];
  g.bus.on('city:inspection',e=>events.push(e.stage));
  C.grid.restore([{id:q.post,until:C.weather.time+.7,ready:C.weather.time+2}]);
  I.tap('torch');step(.12);
  const dark=C.grid.darkAt(v.body.pos),level=C.weather.daylight;
  const roll=()=>{v.body.vel.set(dx*3,0,dz*3);step(.42)};
  roll();
  const before=events.slice();
  C.grid.restore([]);roll();
  const heard=[],hear=g.ai.noise;
  g.ai.noise=(pos,radius,kind)=>{if(kind==='engine')heard.push(radius);return hear(pos,radius,kind)};
  I.set('jump',true);step(1.6);
  const idle=heard.splice(0);
  const key=()=>{I.set('place',true);step(.05);I.set('place',false);step(.15)};
  key();step(1.5);
  const quiet=heard.splice(0),off=v.off,placing=!!P.placing;
  key();step(.6);I.set('jump',false);
  return {dark,level,lights:V.lights(v),before,events,errors:g.errors,idle,quiet,off,placing,restart:heard,driver:V.mine===v}
 });
 console.log(report);assert.deepEqual(report.errors,[]);assert.ok(report.dark&&report.level<.16);
 assert.equal(report.lights.mode,'blackout');assert.deepEqual(report.before,[]);assert.ok(report.events.includes('ordered'));
 assert.ok(report.driver&&report.off&&!report.placing);
 assert.ok(report.idle.some(r=>r>=10));assert.deepEqual(report.quiet,[]);assert.deepEqual(report.restart,[16])
}finally{await close()}
