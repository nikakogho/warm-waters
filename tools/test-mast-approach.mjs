// node tools/gpu.mjs tools/test-mast-approach.mjs
// Stage the receipts and the lower station once. Both rides and every
// walking segment use normal controls. Keep enemy perception and damage on.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&cityMast=1&mission=stairs&auto=1&hold=1',tag:'mast-approach',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const out=await p.evaluate(async()=>{
  const g=window.__game;if(g.errors.length)throw Error(g.errors.join());
  const {player:P,input:I,city:c,world:{uptown:u}}=g,F=c.funicular,pics={},render=g.render,route=[],events=[];
  const {controls}=await import('/src/player/tests/ghost.js'),{parkPoint}=await import('/src/city/summit-park.js');
  const {walk,look,wait}=controls(g);
  const pos=()=>P.pos.toArray().map(x=>+x.toFixed(2));
  const shot=id=>{for(let j=0;j<3;j++)render(1/30);pics[id]=g.renderer.domElement.toDataURL('image/jpeg',.86).split(',')[1]};
  const check=(ok,reason)=>{if(!ok)throw Error(reason)};
  const stop=key=>{route.push([key,...pos(),P.health,P.grounded]);check(P.alive&&P.grounded&&P.mode==='walk',key)};
  try{
   wait(.3);g.render=()=>{};
   check(u.cityMast&&u.mast&&c.chapters.mast,'missing continuous tower');
   check(!P.godMode&&g.ai.isReal,'live AI and damage required');
   if(!g.weapons.holstered){I.tap('holster');wait(.4)}
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   c.chapters.restore({done:['winter','cups','vera','rustaveli']});wait(.35);
   for(const key of ['funicular:board','funicular:arrive','ai:sighting','alert'])g.bus.on(key,e=>events.push([key,e.station??e.enemyId??e.level,pos()]));
   const [{x,z}]=F.locations;
   P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.15,z+1.45),0);P.pitch=-.2;wait(.75);
   const start=P.pos.clone(),rescues=P._.move.rescues.length;
   stop('ticket');check(P.promptText?.includes('ride to mtatsminda'),'tower ticket prompt');
   I.set('interact',true);wait(1.4);I.clear();wait(2);
   check(F.active,'boarding');I.tap('jump');wait(.75);
   stop('summit');check(!F.active&&P.pos.distanceTo(parkPoint(0,7))<1&&c.chapters.mast.running,'summit arrival');
   const m=u.mast,pathStart=parkPoint(-16,36);
   const objective=()=>c.chapters.mast.target();
   check(Math.hypot(objective().x-pathStart.x,objective().z-pathStart.z)<5,'stairs objective');
   const path=[parkPoint(0,7),parkPoint(0,36),parkPoint(-16,36),m.at(74,87),m.at(65,87),m.at(65,89),m.at(60,76),m.at(51.5,74.3)];
   const go=j=>{const q=path[j];walk(q.x,q.z);stop('path-'+j);check(P.pos.distanceTo(q)<1,'wrong landing height '+j)};
   for(let j=1;j<path.length;j++){
    go(j);
    if(j===5){I.tap('crouch');wait(.3)}
    if(j===2){look(path[3].x,path[3].z,.1);wait(.15);shot('stairs')}
   }
   check(P.crouched,'crouch at concrete barrier');
   const tower=m.at(3,10);look(tower.x,tower.z,.1);wait(.2);shot('cover');
   check(c.chapters.mast.running&&window.__game===g,'operation lost');
   const guards=g.ai.enemies.filter(e=>e.alive&&e.mastGuard).length;
   check(guards>0,'unoccupied tower');
   check(g.ai.alert==='calm','cover alerted the guards');
   for(let j=path.length-2;j>=0;j--){
    go(j);if(j===5){I.tap('crouch');wait(.3)}
   }
   I.tap('interact');wait(2);check(F.active,'return ride');I.tap('jump');wait(.9);
   stop('return');check(!F.active&&start.distanceTo(P.pos)<.55,'return position');
   check(P._.move.rescues.length===rescues,'collision rescue');
   check(c.chapters.mast.running&&Math.hypot(objective().x-x,objective().z-z)<4,'lower station objective');
   check(localStorage.getItem('ww.city.v1.mast-test')&&!localStorage.getItem('ww.city.v1'),'save isolation');
   return {pics,route,events,guards,errors:g.errors}
  }catch(e){
   shot('failure');
   return {pics,route,events,errors:g.errors,error:e.stack,pos:pos(),mode:P.mode,prompt:P.promptText,state:g.state,running:c.chapters?.running}
  }finally{g.render=render;I.clear()}
 });
 mkdirSync('shots/milestones',{recursive:true});
 for(const [id,data] of Object.entries(out.pics))writeFileSync('shots/milestones/mast-approach-'+id+'.jpg',Buffer.from(data,'base64'));
 delete out.pics;console.log(JSON.stringify(out));
 assert.ok(!out.error);assert.deepEqual([...errors,...out.errors],[]);
}finally{await close()}
