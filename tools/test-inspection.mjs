// Directed drill on the full street survey. Stage a slow truck approach, use
// the handbrake, then simulate one confirmed hit and a stopped escort. The
// gunfire probe tools/test-convoy.mjs exercises the ballistic half separately.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const {app,p,close}=await open({page:'?city=1&mission=stairs&survey=1&auto=1&hold=1',tag:'posts',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:220000,polling:150});
 const result=await p.evaluate(()=>{
  const g=window.__game,P=g.player,I=g.input,draw=g.render,V=g.vehicles,L=g.city.life;
  const events=[],team=[],shift=[];
  g.bus.on('city:inspection',e=>events.push(e.stage));
  g.bus.on('city:unloaded',e=>team.push(e.ids));
  g.bus.on('city:shift',e=>shift.push(e.id));
  const step=s=>g.step(s,1/60),positions=()=>g.ai.enemies.filter(e=>e.streetPost);
  try{
   step(.1);step(.1);g.render=()=>{};P.godMode=true;
   if(!g.weapons.holstered)I.tap('holster');
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   step(1.25);
   const posts=positions().length;
   const lane=g.city.posts.approaches.find(q=>q.post==='park');
   const v=V.cars.find(c=>c.id==='east-transport');
   const {x,z,dx,dz}=lane;
   const point=(x,z,h=0)=>new g.THREE.Vector3(x,g.world.groundAt(x,z)+h,z);
   const yaw=Math.atan2(-dx,-dz);
   P.teleport(point(x-dx*21+dz*5,z-dz*21-dx*5,.1),yaw);
   v.body.place(point(x-dx*21,z-dz*21,1.12),yaw);
   step(.65);
   const entered=V.driver.enter(v);
   v.body.vel.set(6*dx,0,6*dz);step(1.08);
   I.set('jump',true);step(4.3);I.clear();
   const car=v.body.pos.toArray(),guard=positions().filter(e=>e.id.startsWith('post-park')).map(e=>[e.id,e.pos.toArray(),e.state]);
   V.driver.leave({force:true});
   g.city.weather.advance(15);step(2);
   const truck=L.traffic[1],q=truck.mesh.position;
   truck.stop=6;truck.speed=0;
   P.teleport(point(q.x+truck.dir.z*7,q.z-truck.dir.x*7,.1));
   g.bus.emit('city:convoyHit',{pos:q.clone(),by:'player',id:truck.id,health:truck.health});
   step(2.55);
   const deployed=g.ai.enemies.filter(e=>team[0]?.includes(e.id));
   return {posts,events,team,shift,car,guard,entered,roaming:g.story.roaming,
    sent:L.sent,heat:g.city.occupation.heat,alive:deployed.filter(e=>e.alive&&!e.egress).length,errors:g.errors}
  }finally{I.clear();g.render=draw;draw(0)}
 });
 console.log(JSON.stringify(result));
 const img=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toJPEG(86).toString('base64'));
 if(img)writeFileSync(join(tmpdir(),'ww-posts2.jpg'),Buffer.from(img,'base64'));
 assert.deepEqual(result.errors,[]);
 assert.equal(result.posts,10);assert.ok(result.entered&&result.roaming);
 assert.deepEqual(result.events,['ordered','cleared']);assert.ok(result.shift.length>=8);
 assert.ok(result.sent&&result.team.length===1&&result.alive===2)
}finally{await close()}
