// Stage earlier receipts and approaches. Exercise walk, held interaction and city reward.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'avenue',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 const result=await p.evaluate(async()=>{
  const g=window.__game,P=g.player,I=g.input,ch=g.city.chapters,V=g.THREE.Vector3;
  const {landing}=await import('/src/city/doorsteps.js');
  const render=g.render,world=g.world;
  g.step(.3);g.render=()=>{};
  if(!g.weapons.holstered)I.tap('holster');g.step(.5);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  ch.restore({done:['winter','cups','vera']});
  const anchor=landing(world.uptown,'rustaveli'),[x,z]=anchor.at(0,2.5);
  P.teleport(new V(x,world.groundAt(x,z)+.08,z),anchor.yaw);P.pitch=.01;g.step(.55);
  I.set('forward',true);g.step(1.55,1/60);I.clear();g.step(.6);
  const a=ch.avenue;
  if(!a?.running)return {failed:'gate',snapshot:ch.snapshot(),errors:g.errors};
  const rows=[],notes=[];
  g.ui.note=n=>notes.push(n.id);
  // No combat in this interaction probe. Guards still spawn and are counted.
  g.ai.update=()=>{};
  if(!g.weapons.holstered){I.tap('holster');g.step(.7)}
  const shots=[];
  for(const [i,s] of a.sites.entries()){
   const x=s.pos.x+Math.sin(s.yaw||0)*1.35,z=s.pos.z+Math.cos(s.yaw||0)*1.35;
   P.teleport(new V(x,world.groundAt(x,z)+.1,z),s.yaw||0);P.pitch=-.48;
   g.step(.7);
   if(i<3){render(.03);shots.push(g.renderer.domElement.toDataURL('image/jpeg',.87).split(',')[1])}
   if(i===3){
    // Simulate hiding until the last report expires. Never bypass the handoff guard.
    for(let n=0;n<160&&(g.city.life.alerted||g.city.occupation.wanted);n++){
     g.city.life.update(.25);g.city.occupation.update(.25)
    }
   }
   const prompt=P.promptText;
   I.set('interact',true);g.step(2.5,1/60);I.clear();g.step(.6);
   rows.push([prompt,a.snapshot().bits,P.pos.distanceTo(s.pos),g.ai.alert,g.city.life.alerted,g.city.occupation.wanted,g.weapons.holstered]);
   g.city.occupation.restore(null)
  }
  g.render=render;
  return {rows,notes,guards:g.ai.enemies.filter(e=>e.dispatchGuard).length,done:ch.snapshot().done,paid:g.city.progression.claimed('mission:rustaveli'),same:world===g.world,shots,errors:g.errors}
 });
 const {shots,...summary}=result;console.log(JSON.stringify(summary));
 shots?.forEach((s,i)=>writeFileSync('shots/milestones/dispatch-'+i+'.jpg',Buffer.from(s,'base64')));
 assert.deepEqual(result.errors,[]);assert.ok(result.same&&result.paid);
 assert.deepEqual(result.notes,['carbon','dispatch']);assert.ok(result.done.includes('rustaveli'))
}finally{await close()}
