// $env:WW_PACKAGED='1'; node tools/gpu.mjs tools/test-pedestrian-contact.mjs
// Disposable profile. Stage two stationary residents in the same lane test:
// pass one at speed, then touch the other. Native vehicle, contact, sight
// and AI updates run unmodified. This does not measure crowd incidence.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
import {RAM} from '../src/vehicles/tune.js';
const {p,close}=await open({page:'?city=1&mission=stairs&survey=1&auto=1&hold=1',tag:'pedestrian-contact',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:300000});
 const result=await p.evaluate(()=>{
  const g=window.__game,{player:p,vehicles:V,city:c,input:I,bus,ai}=g;
  const advance=t=>g.step(t,1/60),desk=c.occupation;
  advance(.25);
  if(!g.weapons.holstered)I.tap('holster');
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  c.weather.advance((12-c.weather.hour+24)%24);advance(1.25);
  const {x,z,dx,dz}=c.posts.approaches.find(q=>q.post==='park');
  const at=(d,s=0,h=0)=>{
   const a=x+d*dx+s*dz,b=z+d*dz-s*dx;
   return new g.THREE.Vector3(a,g.world.groundAt(a,b)+h,b)
  };
  const v=V.cars.find(q=>q.id==='liberty-saloon'),b=v.body,yaw=Math.atan2(-dx,-dz);
  const [near,direct]=c.residents.people.filter(q=>q.name&&!q.track&&!q.lane);
  near.pos.copy(at(-10,2));direct.pos.copy(at(-3));
  p.teleport(at(-16,4,.1),yaw);b.place(at(-16,0,.7),yaw);advance(.55);
  const entered=V.driver.enter(v);
  I.set('jump',true);advance(.65);I.clear();
  const live=q=>!!q.actor?.root.visible&&q.actor.root.position.distanceTo(q.pos)<.01;
  const started=[live(near),live(direct)],before=desk.heat,actors=[near.actor,direct.actor];
  const contacts=[],reports=[],hurt=[];
  bus.on('city:pedestrianImpact',e=>{
   const who=[near,direct].find(q=>q.pos.distanceTo(e.point.clone().setY(q.pos.y))<.01);
   contacts.push({id:who?.id,driver:e.by,car:e.car.id,speed:b.speed,visible:who&&live(who),inside:!!who&&!!V.inside(who.pos,v,.15)})
  });
  bus.on('city:brandish',e=>reports.push(e.observer));
  bus.on('civilian:hurt',()=>hurt.push('hurt'));
  let closest={distance:Infinity};
  b.vel.set(10*dx,0,10*dz);
  I.set('forward',true);
  try{
   for(let i=0;i<110&&!contacts.length;i++){
    advance(1/60);
    const distance=Math.hypot(near.pos.x-b.pos.x,near.pos.z-b.pos.z);
    if(distance<closest.distance)closest={distance,live:live(near),speed:b.speed,inside:!!V.inside(near.pos,v,.15),heat:desk.heat,contacts:contacts.length}
   }
   advance(.15);
  }finally{I.clear()}
  const guards=ai.enemies.filter(e=>e.id.startsWith('post-park')).map(e=>({id:e.id,state:e.state,known:e.mem.known,dist:e.pos.distanceTo(p.pos)}));
  return {entered,before,started,closest,contacts,reports,hurt,guards,after:[near,direct].every((q,i)=>q.actor===actors[i]&&live(q)),
   car:v.id,plate:desk.trackedPlate,heat:desk.heat,day:c.weather.daylight,errors:g.errors}
 });
 console.log(JSON.stringify(result));
 const {closest:q,contacts:[hit],guards,reports}=result;
 assert.deepEqual(result.errors,[]);assert.ok(result.entered&&result.day>.95&&result.started.every(Boolean));
 assert.equal(result.before,0);assert.ok(q.live&&q.distance<3&&q.speed>RAM.kill&&!q.inside&&!q.heat&&!q.contacts);
 assert.equal(result.contacts.length,1);assert.ok(hit.inside&&hit.visible&&hit.car===result.car&&hit.driver==='player'&&hit.speed>RAM.kill);
 assert.ok(result.after&&!result.hurt.length);
 assert.ok(guards.some(e=>reports.includes(e.id)&&e.known&&e.state==='combat'));
 assert.equal(result.plate,result.car);assert.ok(result.heat>=3)
}finally{await close()}
