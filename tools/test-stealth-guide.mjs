// Fresh profile. Real inputs on the Baths overlook, no gameplay state edits.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&cityNew=1&mission=baths&diff=rebel&auto=1&hold=1',tag:'stealth-guide',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:210000});
 const result=await p.evaluate(async()=>{
  const g=window.__game,i=g.input,w=g.weapons,p=g.player;
  const {wait}=(await import('/src/player/tests/ghost.js')).controls(g);
  const topic=()=>document.querySelector('.field-hint:not([hidden]) [data-topic]')?.dataset.topic;
  const stored=()=>JSON.parse(localStorage.getItem('warm-water-guide-1')||'[]');
  const draw=g.render,topics=new Set();
  try{
   // Weapon initialization requires two distinct rendered frames.
   for(let j=0;j<4;j++)g.step(.03,.03);
   g.render=()=>{};wait(2.5);
   if(!w.holstered)i.tap('holster');wait(1);if(!p.crouched)i.tap('crouch');
   for(let n=0;n<300;n++){wait(.25);const t=topic();if(t)topics.add(t)}
   const before={mode:p.mode,state:g.state,alive:p.alive,hidden:w.hidden,busy:p.handsBusy,unarmed:p.unarmed,crouched:p.crouched,holstered:w.holstered,seen:stored(),topics:[...topics],stock:w.grenades};
   i.set('grenade',true);wait(.6);
   const hold={topic:topic(),throwing:w.throwing};
   i.tap('reload');wait(.2);i.set('grenade',false);wait(8.2);
   return {before,hold,after:{throwing:w.throwing,seen:stored(),stock:w.grenades},errors:g.errors}
  }finally{i.clear();g.render=draw}
 });
 console.log(JSON.stringify(result));
 const {before,hold,after}=result;
 assert.ok(before.crouched&&before.holstered);
 for(const name of ['grenade','trap'])assert.ok(!before.seen.includes(name)&&!before.topics.includes(name));
 assert.deepEqual(hold,{topic:'grenade',throwing:true});
 assert.ok(!after.throwing&&after.seen.includes('grenade'));assert.equal(after.stock,before.stock);
 assert.deepEqual(result.errors,[])
}finally{await close()}
