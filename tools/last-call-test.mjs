import test from 'node:test';
import assert from 'node:assert/strict';
import {Bus} from '../src/core/bus.js';
import baths from '../src/missions/baths.js';
import area from '../src/world/maps/abanotubani.js';
import {lastCall} from '../src/city/last-call.js';

function fixture(survey=false){
 const cages=area.cages.map(({id,at:[x,z]})=>({id,who:baths.captives[id],pos:{x,z}}));
 const warnings=[],save=[];
 const g={mission:baths,story:{roaming:true,rescued:[]},world:{uptown:{survey},markers:{cages}},
  player:{pos:{x:area.flag[0],z:area.flag[1]},grounded:true,vel:{x:0,z:0}},
  ui:{toast:text=>warnings.push(text)},bus:new Bus(),city:{requestSave:()=>save.push(true)}};
 let wasDown=false;
 g.input={pressed:()=>false,down:()=>false};
 const call=lastCall(g);
 function frame(down=false,eligible=true){
  g.input.pressed=key=>key==='interact'&&down&&!wasDown;
  g.input.down=key=>key==='interact'&&down;
  const passed=call.confirm(1/60,eligible);
  wasDown=down;return passed
 }
 function hold(frames=72){
  let count=0;
  for(let n=0;n<frames;n++)if(frame(true))count++;
  return count
 }
 function rescue(id){
  g.story.rescued.push(id);
  g.bus.emit('captive:freed',{id})
 }
 return {g,warnings,call,frame,hold,rescue,save}
}

for(const survey of [false,true])test((survey?'survey':'compact')+' lists only unresolved rescues after the flag, nearest first',()=>{
 const {g,warnings,call,rescue,save}=fixture(survey);
 g.story.roaming=false;
 call.announce();assert.deepEqual(call.locations,[]);assert.deepEqual(warnings,[]);
 g.story.roaming=true;call.announce();
 assert.match(warnings[0],/3 still held.*Zaira, Otar, Luka.*M then C/);
 assert.deepEqual(call.locations.map(q=>q.detained),['c2','c0','c1']);
 g.player.pos={x:-16.5,z:36};
 assert.equal(call.locations[0].label,'Free Luka');
 const chosen=call.locations[0],path=[{}];
 g.city.pin=chosen;g.city.footpath=path;
 rescue('c0');
 assert.equal(g.city.pin,chosen);assert.equal(g.city.footpath,path);
 assert.match(call.prompt(),/2 still held/);
 rescue('c1');assert.equal(g.city.pin,null);assert.equal(g.city.footpath,null);
 assert.deepEqual(call.locations.map(q=>q.detained),['c2']);
 g.city.pin={label:'A street job'};call.clearPin();
 assert.equal(g.city.pin.label,'A street job');
 g.mission={id:'stairs'};call.announce();
 assert.deepEqual(call.locations,[]);assert.equal(warnings.length,1);assert.equal(save.length,2)
});

test('a quiet deliberate hold must start here and cannot survive motion, distractions or a pause',()=>{
 const {g,call,frame,hold}=fixture();
 assert.equal(hold(),0);
 frame();assert.equal(hold(30),0);assert.match(call.prompt(),/%/);
 frame(true,false);assert.equal(hold(),0);
 for(const stop of ['handsBusy','binoculars','blocked','carrying','moving','airborne','paused']){
  frame();assert.equal(hold(40),0);
  if(stop==='paused')g.bus.emit('state',{state:'paused'});
  else if(stop==='moving')g.player.vel.x=2;
  else if(stop==='airborne')g.player.grounded=false;
  else g.player[stop]=true;
  assert.equal(frame(true),false);
  g.player.vel.x=0;g.player.grounded=true;g.player[stop]=false;
  assert.equal(hold(),0)
 }
 frame();assert.equal(hold(65),0);assert.equal(hold(20),1);
 assert.equal(hold(),0);
 assert.deepEqual(g.story.rescued,[])
});

test('a last rescue restores plain E without paying or changing score in the warning logic',()=>{
 const {call,rescue,frame,warnings}=fixture();
 for(const key of ['c0','c1','c2'])rescue(key);
 call.announce();assert.deepEqual(warnings,[]);
 assert.equal(call.prompt(),'[E]  Meet the resistance · The Stairs');
 assert.equal(frame(true),true);assert.equal(frame(true),false);
 assert.deepEqual(call.locations,[])
});
