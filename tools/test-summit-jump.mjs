// Stage story completion and station arrival. Walk across the platform and jump.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'summit-jump',args:['--ww-hidden','--mute-audio']});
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
   hold();wait(1);I.tap('jump');wait(.55);
   const events=[];g.bus.on('player:flight',e=>events.push([e.phase,...e.pos.toArray()]));
   P.yaw+=Math.PI/2;
   I.set('forward',true);wait(2.7);I.clear();wait(.35);
   shot('platform');I.tap('interact');wait(.45);
   check(P.mode==='flight','jump');
   let opened=false;
   for(let i=0;i<650&&P.mode==='flight';i++){
    if(i===80)shot('hillside');
    if(!opened&&P.pos.y<220){I.tap('jump');opened=true;shot('pull')}
    wait(.1)
   }
   wait(.5);shot('ground');
   return {events,pics,active:F.active,pos:P.pos.toArray(),alive:P.alive,mode:P.mode,errors:g.errors}
  }finally{g.render=render}
 });
 const {pics,...info}=out;console.log(JSON.stringify(info));
 mkdirSync('shots/milestones',{recursive:true});
 for(const [id,s] of Object.entries(pics))writeFileSync('shots/milestones/summit-jump-'+id+'.jpg',Buffer.from(s,'base64'));
 assert.deepEqual(info.errors,[]);assert.ok(info.alive&&!info.active);assert.equal(info.mode,'walk');
 assert.deepEqual(info.events.map(e=>e[0]),['launch','chute','land']);
 assert.ok(Math.hypot(info.pos[0]+1469,info.pos[2]+795)<50)
}finally{await close()}
