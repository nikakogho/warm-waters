// Quiet departure, round-trip restoration and Rustaveli render residency.
// WW_PACKAGED=1 tests the executable in dist. Always use the isolated profile.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import path from 'node:path';
const {p,dir,close}=await open({page:'?mission=baths&hold=1',tag:'travelQA',args:['--ww-hidden','--mute-audio']});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
p.on('console',m=>{if(m.type()==='error'&&!/X3577|X4122/.test(m.text()))errors.push(m.text().slice(0,230))});
const ready=async id=>{
 await p.waitForFunction(id=>window.__game?.ready&&window.__game.mission.id===id,id,{polling:100,timeout:180000});
 const info=await p.evaluate(()=>{
  const g=window.__game;g.hold=true;
  if(g.state==='menu')g.startMission('rebel',{skipIntro:true});else g.setState('playing');
  const arrivalHP=g.player.health;g.step(.6,1/60);
  return {arrivalHP,mission:g.mission.id,hp:g.player.health,state:g.state,phase:g.story.phase,restored:g.story.checkpoint.memory?.why,can:g.canTravel(),errors:g.errors};
 });console.log(info);assert.deepEqual(info.errors,[]);return info;
};
async function go(id){
 const nav=p.waitForEvent('load',{timeout:50000}).catch(()=>null);
 const ok=await p.evaluate(id=>{
  const g=window.__game;g.setState('paused');
  return g.travel(id,'street');
 },id);
 assert.ok(ok,'transfer declined to '+id);
 await nav;return ready(id)
}
try{
 const home=await ready('baths');
 await p.evaluate(()=>{
  const g=window.__game;g.player.health=72;
  g.bus.emit('ai:sighting',{enemyId:'fixture',observer:[2,3,4],target:[3,4,5]});
 });
 await go('stairs');await go('rustaveli');
 const detail=await p.evaluate(()=>{
  const g=window.__game,s=g.world.stream,c=g.camera,p=c.position.clone(),states=[];
  for(const [x,z] of [[-139,-106],[137,86],[-139,-106]]){
   c.position.set(x,8,z);c.updateMatrixWorld();
   for(let n=0;n<80;n++)s.update(c,'high');
   states.push({...s.stats});g.render(0)
  }
  c.position.copy(p);c.updateMatrixWorld();g.render(0);return states;
 });
 console.log(detail);assert.ok(detail[2].evicted>0&&detail[0].loaded<detail[0].total);
 const restored=await go('baths');assert.equal(restored.arrivalHP,72);assert.equal(restored.hp,75);assert.equal(restored.phase,home.phase);assert.equal(restored.restored,'district transfer');
 await p.waitForTimeout(500);
 const runs=JSON.parse(fs.readFileSync(path.join(dir,'play-log.json'),'utf8'));
 assert.ok(runs.some(r=>r.events.some(e=>e.enemyId==='fixture')));
 assert.deepEqual(errors,[]);console.log('District, stream and play log checks passed');
}finally{await close()}

