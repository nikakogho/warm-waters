import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
const {p,close}=await open({page:'?legacy=1&mission=mast&auto=1&hold=1',tag:'flight',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 const result=await p.evaluate(()=>{
  const g=window.__game,P=g.player,I=g.input,events=[],pics=[];
  const render=g.render;g.step(.4);g.render=()=>{};g.ai.update=()=>{};
  const shot=()=>{render(.033);pics.push(g.renderer.domElement.toDataURL('image/jpeg',.86).split(',')[1])};
  g.bus.on('player:flight',e=>events.push([e.phase,...e.pos.toArray()]));
  for(const s of ['base','east','west','radios'])g.story.advance(s);
  const leave=()=>{
   P.teleport(new g.THREE.Vector3(-6.1,70.05,.75),Math.PI/2);P.pitch=-.25;g.step(.4);
   return P.flight.launch(Math.PI/2,{deployY:35})
  };
  if(!leave())return {failed:'launch',at:P.pos.toArray(),stage:g.story.stage?.id,errors:g.errors};
  g.step(2);shot();let t=0;
  while(P.flight.active&&P.pos.y>35&&t++<150)g.step(.1);
  I.tap('jump');g.step(1.3);shot();P.pitch=1.3;g.step(.3);shot();P.pitch=-.47;
  while(P.flight.active&&t++<500)g.step(.1);
  const landed=P.pos.toArray(),ok=P.alive&&P.grounded;
  const second=leave();g.step(16,1/30);
  return {ok,landed,second,dead:!P.alive,active:P.flight.active,events,errors:g.errors,pics}
 });
 mkdirSync('shots/milestones',{recursive:true});
 result.pics?.forEach((img,i)=>writeFileSync('shots/milestones/flight-'+i+'.jpg',Buffer.from(img,'base64')));
 delete result.pics;console.log(JSON.stringify(result));assert.deepEqual(result.errors,[]);assert.ok(result.ok&&result.second&&result.dead&&!result.active);
 assert.deepEqual(result.events.map(e=>e[0]),['launch','chute','land','launch','crash'])
}finally{await close()}
