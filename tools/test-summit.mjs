import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'summit',args:['--ww-hidden','--mute-audio']});
try{
 const ready=id=>p.waitForFunction(id=>window.__game?.ready&&window.__game.mission.id===id,id,{timeout:180000});
 await ready('stairs');
 const out=await p.evaluate(()=>{
  const g=window.__game,{player:P,input:I,city:c}=g,F=c.funicular,pics={},render=g.render;
  const wait=n=>g.step(n,1/30);
  const shot=id=>{render(.033);pics[id]=g.renderer.domElement.toDataURL('image/jpeg',.9).split(',')[1]};
  const check=(ok,reason)=>{if(!ok)throw Error(reason+' '+JSON.stringify({pos:P.pos.toArray(),mode:P.mode,ground:P.grounded,state:g.state,errors:g.errors,prompt:P.promptText,can:g.canTravel()}))};
  try{
   wait(.1);wait(.1);g.render=()=>{};wait(.25);
   if(!g.weapons.holstered){I.tap('holster');wait(.35)}
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   const [{x,z}]=F.locations,y=g.world.groundAt(x,z);
   P.teleport(new g.THREE.Vector3(x,y+.15,z+1.45),0);P.pitch=-.2;wait(.75);
   const start=P.pos.clone(),rescues=P._.move.rescues.length;
   const hold=()=>{I.set('interact',true);wait(1.4);I.clear();wait(.75);check(F.active&&!g.city.save(),'boarding')};
   check(P.promptText?.includes('funicular'),'tourist prompt');shot('ticket');
   hold();wait(1);shot('low');wait(11);shot('view');
   P.yaw+=Math.PI;P.pitch=.37;wait(.25);shot('climb');
   wait(14);shot('high');P.pitch=-.18;wait(.12);shot('park');check(!F.active&&!c.chapters.running&&P.pos.y>320,'arrival');
   I.tap('interact');wait(14);shot('return');wait(14);
   check(!F.active&&start.distanceTo(P.pos)<.5&&P._.move.rescues.length===rescues,'return');
   c.chapters.restore({done:['winter','cups','vera','rustaveli']});wait(.35);
   check(P.promptText?.includes('ride to mtatsminda'),'tower prompt');
   hold();wait(1);I.tap('jump');wait(.45);check(!F.active&&c.chapters.mast.running&&P.pos.y>320,'skip');
   check(P.mode==='walk','walk mode');
   I.set('forward',true);
   for(let i=0;i<150&&P.pos.x> -2075;i++)wait(.1);
   I.clear();wait(.35);shot('gate');
   check(P.pos.x< -2074&&P.grounded&&P._.move.rescues.length===rescues,'gate walk');
   P.yaw+=Math.PI;wait(.25);shot('outlook');P.yaw-=Math.PI;
   return {pics,errors:g.errors}
  }catch(e){return {pics,error:e.stack,errors:g.errors}}
  finally{g.render=render}
 });
 mkdirSync('shots/milestones',{recursive:true});
 for(const [id,data] of Object.entries(out.pics))writeFileSync('shots/milestones/summit-'+id+'.jpg',Buffer.from(data,'base64'));
 console.log(Object.keys(out.pics),out.error,out.errors);
 assert.ok(!out.error);assert.deepEqual(out.errors,[]);
 const chapter=await p.evaluate(()=>{
  const g=window.__game;g.input.tap('interact');g.step(.4);
  return [g.mission.id,g.city.chapters.mast.phase,g.city.chapters.snapshot().away,g.player.grounded]
 });
 assert.deepEqual(chapter,['stairs','base',null,true]);
}finally{await close()}
