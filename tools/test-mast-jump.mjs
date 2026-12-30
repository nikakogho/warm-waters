// Stage the relay approach, then use normal pickup and flight inputs.
// AI decisions are paused to isolate the launch and landing surface.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
const {p,close}=await open({page:'?legacy=1&mission=mast&auto=1&hold=1',tag:'mast-jump',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 const result=await p.evaluate(async()=>{
  const g=window.__game,P=g.player,I=g.input;
  if(g.errors.length)return {errors:g.errors};
  const render=g.render;g.step(.4);g.render=()=>{};g.ai.update=()=>{};
  const zip=await (await import('/src/player/tests/mast.js')).run(g);
  g.startMission('rebel',{skipIntro:true});
  const events=[],pics=[],v=(x,y,z)=>new g.THREE.Vector3(x,y,z);
  g.bus.on('player:flight',e=>events.push([e.phase,...e.pos.toArray()]));
  const shot=()=>{render(.033);pics.push(g.renderer.domElement.toDataURL('image/jpeg',.82).split(',')[1])};
  const launch=()=>{
   P.teleport(v(-6.1,70.05,.75),Math.PI/2);P.pitch=-.25;g.step(.4);
   const prompt=P.promptText;I.set('interact',true);g.step(.68);I.clear();return prompt
  };
  const before=launch();for(const s of ['base','east','west'])g.story.advance(s);
  P.teleport(v(-5.8,70.05,-.5),-Math.PI/2);P.pitch=-.57;g.step(.4);
  I.set('interact',true);g.step(1.2);I.clear();g.step(.6);
  const stage=g.story.phase,prompt=launch();
  let pulled=false;
  for(let i=0;i<1000&&P.mode==='flight';i++){
   if(i===50)shot();
   if(i>25&&!pulled&&P.pos.y<35){I.tap('jump');pulled=true;shot()}
   g.step(1/30,1/30)
  }
  g.step(.3);shot();
  const point=P.pos.toArray(),state=g.state,health=P.health,mode=P.mode;
  const linked=!!g.nav.path(P.pos,g.world.markers.extraction.pos,{maxNodes:250000});
  g.startMission('rebel',{skipIntro:true});g.step(.3);
  return {zip,stage,before,prompt,events,point,state,health,mode,linked,reset:P.mode,errors:g.errors,pics}
 });
 const {pics,...info}=result;console.log(JSON.stringify(info));mkdirSync('shots/milestones',{recursive:true});
 pics?.forEach((s,i)=>writeFileSync('shots/milestones/andza-'+i+'.jpg',Buffer.from(s,'base64')));
 assert.deepEqual(info.errors,[]);assert.ok(info.zip.every(s=>!s.includes('FAIL')));
 assert.doesNotMatch(info.before||'',/wingsuit/i);assert.match(info.prompt,/wingsuit/i);
 assert.equal(info.stage,'out');assert.deepEqual(info.events.map(e=>e[0]),['launch','chute','land']);
 assert.equal(info.mode,'walk');assert.equal(info.reset,'walk');assert.ok(info.linked);
 assert.ok(Math.hypot(info.point[0]+195,info.point[2]-12)<16)
}finally{await close()}
