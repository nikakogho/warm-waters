// Node tools/gpu.mjs tools/test-home.mjs. Stage the prior jobs and street spawn.
// From the street, only look/walk/interact input is used, without damage suppression.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const survey=process.argv.includes('--survey');
const {p,close}=await open({page:'?city=1&mission=stairs&auto=1&hold=1'+(survey?'&survey=1':''),tag:'home',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000,polling:150});
 const result=await p.evaluate(async()=>{
  const g=window.__game,P=g.player,I=g.input,render=g.render,events=[],lines=[],pics={};
  const {controls}=await import('/src/player/tests/ghost.js'),{look,walk,wait}=controls(g);
  const shot=id=>{render(0);pics[id]=g.renderer.domElement.toDataURL('image/jpeg',.87).split(',')[1]};
  const pos=()=>P.pos.toArray().map(v=>+v.toFixed(3));
  const step=(action,phase,t=.8)=>{
   const label=g.city.target()?.prompt;
   if(!label?.includes(action))throw Error('expected '+action+', got '+label);
   I.tap('interact');wait(t);
   if(g.city.home.snapshot().phase!==phase)throw Error('missed '+action)
  };
  const focus=(x,z,y)=>{look(x,z,Math.atan2(y-P.eye().y,Math.hypot(P.pos.x-x,P.pos.z-z)));wait(.24)};
  try{
   g.render=()=>{};wait(.2);
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   g.city.jobs.restore({bits:15});
   if(g.world.uptown.survey){
    g.bus.on('city:home',e=>events.push({phase:e.phase,pos:pos()}));
    g.bus.on('dialogue',e=>{if(e.channel==='talk')lines.push(e.text)});
    const desk=id=>g.city.shops.locations.find(q=>q.id===id);
    const xyz=(s,x,z,h)=>[s.x+x*Math.cos(s.yaw)+z*Math.sin(s.yaw),s.z-x*Math.sin(s.yaw)+z*Math.cos(s.yaw),g.world.groundAt(s.x,s.z)+h];
    function enter(s){
     const [x,z]=xyz(s,0,5,0);
     P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.1,z),s.yaw);wait(.4);
     const [a,b]=xyz(s,0,1.25,0);walk(a,b);wait(.25)
    }
    const house=desk('house'),bread=desk('bread');
    const face=()=>focus(...xyz(house,1.34,1.38,1.38));
    const page=(x=0)=>focus(...xyz(house,x,-.22,1.118));
    enter(house);face();shot('nanuli');step('Speak',1);wait(14);
    focus(...xyz(house,0,-.8,1.56));
    if(!P.promptText?.includes('Safehouse'))throw Error('counter unavailable: '+P.promptText);
    page();shot('ledger');step('ledger',2);
    enter(bread);focus(...xyz(bread,0,-.22,1.13));shot('bakery');step('receipt',3);
    enter(house);page(.21);step('print shop',3,2);
    page(-.21);step('laundry',4,4);face();step('Tell',5,18);
    return {events,lines,pics,end:pos(),state:g.state,hp:P.health,save:g.city.save(),errors:g.errors}
   }
   P.teleport(new g.THREE.Vector3(-352,10.08,-222),Math.PI);wait(.4);
   g.bus.on('city:home',e=>events.push({phase:e.phase,pos:pos()}));
   g.bus.on('dialogue',e=>{if(e.channel==='talk')lines.push(e.text)});
   I.tap('interact');wait(.4);if(lines.length||g.city.home.snapshot().phase)throw Error('early dialogue');
   walk(-352,-216);walk(-350,-215.6);
   focus(-349,-214.2,11.45);step('Speak',1);shot('kitchen');wait(13);
   walk(-351,-215.1);focus(-351,-213.9,10.87);step('ledger',2);
   walk(-352,-215.45);walk(-357.8,-215.45);walk(-357.8,-212.5);
   focus(-357.8,-211.3,8.52);step('receipt',3);shot('cellar');
   walk(-357.8,-215.45);walk(-352,-215.45);walk(-351,-215.15);
   focus(-351.21,-213.9,10.87);step('print shop',3,2);shot('ledger');
   focus(-350.79,-213.9,10.87);step('laundry',4,4);
   walk(-350,-215.5);focus(-349,-214.2,11.45);step('Tell',5,18);
   walk(-352,-215.45);walk(-357.9,-215.45);walk(-358,-227);
   return {events,lines,pics,end:pos(),state:g.state,hp:P.health,save:g.city.save(),errors:g.errors}
  }catch(e){shot('failed');return {events,lines,pics,end:pos(),state:g.state,hp:P.health,failure:e.message,target:g.city.target(),errors:g.errors}}
  finally{g.render=render}
 });
 for(const [id,data] of Object.entries(result.pics))writeFileSync(join(survey?'shots/milestones':tmpdir(),'ww-home-'+id+'.jpg'),Buffer.from(data,'base64'));
 delete result.pics;console.log(JSON.stringify(result));
 assert.ok(!result.failure,result.failure);assert.deepEqual(result.errors,[]);
 assert.deepEqual(result.events.map(e=>e.phase),[1,2,3,4,5]);
 assert.ok(result.lines.some(l=>l.includes('Their mother')));
 assert.equal(result.state,'playing');assert.equal(result.save,true);
 const home=await p.evaluate(()=>JSON.parse(localStorage.getItem('ww.city.v1')).home);
 assert.equal(home.phase,5);
 await p.reload();
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000,polling:150});
 const restored=await p.evaluate(()=>{
  const g=window.__game;g.step(.35);
  return {phase:g.city.home.snapshot().phase,roaming:g.story.roaming,nanuli:g.story.civilians.filter(c=>c.id==='city-nanuli'&&!c.actor.gone).length,errors:g.errors}
 });
 console.log('Restored Homecoming',restored);
 assert.deepEqual(restored,{phase:5,roaming:true,nanuli:1,errors:[]});
}finally{await close()}
