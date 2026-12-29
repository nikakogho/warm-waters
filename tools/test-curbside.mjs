// Stage the weather and an inspection beside a real city walker. Observe
// their reaction in the normal simulation, including interrupted attention.
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'curbside',args:['--ww-hidden','--mute-audio']});
try{
 p.on('pageerror',e=>console.error(e.message.slice(-600)));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:75000});
 const {jpg,...info}=await p.evaluate(()=>{
  const g=window.__game,c=g.city,P=g.player;
  if(g.errors.length)throw Error(JSON.stringify(g.errors));
  const teleport=(x,z,yaw=0)=>P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.09,z),yaw);
  g.step(.4);const render=g.render;g.render=()=>{};g.ai.update=()=>{};
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(.5);g.weapons.holstered=true;
  c.weather.restore({time:9.5});
  const debug=[];
  teleport(-115,20);g.step(.45);
  for(const w of c.life.walkers.filter(w=>w.district==='liberty'&&!w.pair&&w.span>20)){
   const x=w.x+w.dx*w.span*.5,z=w.z+w.dz*w.span*.5;
   w.phase=w.span*.5;w.chatIn=10;w.wait=0;
   g.weapons.holstered=true;
   teleport(x+w.dx*4.5,z+w.dz*4.5,Math.atan2(w.dx,w.dz));P.pitch=-.12;
   c.occupation.restore(null);g.ai.alert='calm';g.step(.8);
   const a=w.actors[0];
   debug.push([w.seed,g.weapons.holstered,w.fear,a?.rig?.umbrella,w.pose]);
   if(!a?.rig?.umbrella||!a.root.visible||w.fear)continue;
   g.cine.post.cut=true;
   for(let i=0;i<4;i++)render(1/60);
   const jpg=g.renderer.domElement.toDataURL('image/jpeg',.9).split(',')[1];
   const pos=a.root.position.clone();pos.x+=w.dx*4;pos.z+=w.dz*4;
   g.bus.emit('city:roadInspection',{stage:'checking',pos});
   g.step(1.45);
   const watching=w.watch===pos;
   g.bus.emit('city:resistance',{kind:'snag',pos,district:w.district,text:'Test'});
   g.step(.12);
   return {seed:w.seed,jpg,watching,holstered:g.weapons.holstered,shaken:w.shaken,panic:w.pose,errors:g.errors}
  }
  return {debug,errors:g.errors}
 });
 console.log(info);
 if(jpg){fs.mkdirSync('shots/milestones',{recursive:true});fs.writeFileSync('shots/milestones/curbside.jpg',Buffer.from(jpg,'base64'))}
 assert.deepEqual(info.errors,[]);assert.ok(jpg);assert.ok(info.watching);assert.ok(info.shaken);assert.equal(info.panic,'panic')
}finally{await close()}
