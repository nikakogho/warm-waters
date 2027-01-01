// One hidden full-scale city. Stage the roof starts, disable AI decisions,
// then use the actual keys and HUD for both descents. No flight commands.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const {p,close}=await open({page:'?city=1&survey=1&cityMast=1&mission=stairs&auto=1&hold=1',tag:'free-fall',args:['--ww-hidden','--mute-audio']});
const dir='shots/milestones';
mkdirSync(dir,{recursive:true});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 await p.evaluate(()=>{
  const g=window.__game,P=g.player,u=g.world.uptown;
  if(g.errors.length)throw Error(g.errors.join());
  g.step(.4);g.ai.update=()=>{};
  const render=g.render;g.render=()=>{};
  const events=[],airSaves=[],steps=(n=1)=>{for(let i=0;i<n;i++){g.step(1/60,1/60);if(P.flight.active&&g.story.checkpoint.quiet(true))airSaves.push(g.time)}};
  g.bus.on('player:flight',({phase})=>events.push(phase));
  window.proof=(stage,suit)=>{
   if(stage==='roof'){
    events.length=0;
    P.teleport(suit?u.mast.at(-6.1,.75,70):u.roofPosts.find(x=>x.id==='square').pos,Math.PI/2);
    P.pitch=-.64;steps(24)
   }
   if(stage==='prompt'){
    steps(3);for(let i=0;i<280&&!P.flight.fallHint?.includes(suit?'Wingsuit':'parachute');i++)steps()
   }
   if(stage==='suit')steps(42);
   if(stage==='chute')steps(56);
   if(stage==='land'){
    for(let i=0;i<1800&&P.mode==='flight';i++)steps();
    steps(18)
   }
   for(let i=0;i<4;i++)render(.016);
   const hud=document.querySelector('.prompt.on');
   return {stage,events,airSaves,point:P.pos.toArray(),state:g.state,mode:P.mode,grounded:P.grounded,
    hp:P.health,safe:g.story.checkpoint.quiet(true),hud:hud?.innerText,prompt:P.promptText,errors:g.errors}
  }
 });
 const results=[];
 for(const suit of [false,true]){
  const stage=async name=>{
   const r=await p.evaluate(([name,suit])=>window.proof(name,suit),[name,suit]);
   console.log(JSON.stringify(r));
   if(name!=='roof')await p.screenshot({path:dir+'/fall-'+(suit?'mast':'square')+'-'+name+'.jpg',quality:84,animations:'disabled'});
   return r
  };
  const roof=await stage('roof');
  await p.keyboard.down('w');await p.keyboard.press('Space');
  const prompt=await stage('prompt');await p.keyboard.up('w');
  if(suit){
   await p.keyboard.press('e');
   const glide=await stage('suit');
   results.push(()=>assert.equal(glide.safe,false))
  }
  await p.keyboard.press('Space');
  const chute=await stage('chute'),land=await stage('land');
  results.push(()=>{
  assert.match(prompt.hud??'',suit?/Wingsuit/:/parachute/);
  assert.equal(prompt.safe,false);assert.equal(chute.safe,false);
  assert.deepEqual(land.events,suit?['suit','chute','land']:['chute','land']);
  assert.equal(land.hp,roof.hp);assert.ok(land.grounded&&land.mode==='walk'&&land.state==='playing');
  assert.deepEqual(land.errors,[]);assert.deepEqual(land.airSaves,[])
  })
 }
 for(const check of results)check()
}finally{await close()}
