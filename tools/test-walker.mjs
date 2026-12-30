// node tools/gpu.mjs tools/test-walker.mjs [--sim]
// Captured Mast yard with the prototype still in the vault. No extra grants,
// teleports after the bench or direct calls into boarding, driving or repairs.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const sim=process.argv.includes('--sim');
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'walker',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:220000});
 if(!sim){
  mkdirSync('shots/milestones',{recursive:true});
  await p.exposeFunction('captureWalker',async name=>{
   const jpg=await app.evaluate(async({BrowserWindow})=>{
    const w=BrowserWindow.getAllWindows()[0].webContents;
    return (await w.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1440}).toJPEG(93).toString('base64')
   });
   writeFileSync('shots/milestones/walker-'+name+'.jpg',Buffer.from(jpg,'base64'))
  })
 }
 const result=await p.evaluate(async sim=>{
  const g=window.__game,{city:c,input:i,player:p}=g,draw=g.render,w=c.walker;
  const {walk,wait,look}=(await import('/src/player/tests/ghost.js')).controls(g);
  const s=c.bases.sites.find(t=>t.id==='mast'),steps=[],events=[];
  const num=n=>+n.toFixed(2),where=q=>s.local(q.x,q.z).map(num);
  const record=name=>steps.push({name,at:where(p.pos),walker:where(w.root.position),hp:w.hp,smoke:w.smokes,mode:p.mode,
   health:p.health,seat:w.seated,alert:g.ai.alert,offered:p._.interact.current?.id,prompt:p.promptText,cash:c.progression.cash});
  const check=(ok,text)=>{if(!ok)throw Error(text)};
  const shot=async name=>{
   record(name);if(sim)return;
   for(let j=0;j<4;j++)draw(1/30);
   await new Promise(r=>setTimeout(r,170));await window.captureWalker(name)
  };
  const press=(key,t)=>{i.set(key,true);wait(t);i.set(key,false);wait(.08)};
  const go=(x,z)=>{const q=s.at(x,z);walk(q.x,q.z)};
  const aim=(q,h=1.1)=>{look(q.x,q.z,Math.atan2(q.y+h-p.eye().y,p.pos.distanceTo(q)));wait(.19)};
  async function use(name,id,pos){
   aim(pos);await shot(name);
   const current=p._.interact.current;
   check(current?.id===id,'Expected '+id);
   press('interact',current.hold+.15);check(p.lastInteract?.id===id,'Failed '+id)
  }
  try{
   wait(.25);g.render=()=>{};
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   wait(6);if(!g.weapons.holstered)i.tap('holster');wait(.7);
   check(g.story.roaming&&p.alive&&!p.godMode,'Stairs did not open to free roam');
   for(const key of ['vehicle:enter','vehicle:leave','interact','city:baseReward'])g.bus.on(key,e=>events.push([key,e.id]));
   c.bases.restore({sites:{mast:{captured:true}}});
   p.teleport(s.at(0,-36.2,.04),s.yaw);wait(.7);
   const cars=g.vehicles.cars.length;
   check(!w.available&&w.root.visible,'Unused walker should be locked');
   await use('cradle','base-mast-lab',s.lab);
   check(w.available&&c.prototypes.has('mast'),'Cradle did not unlock the walker');
   go(0,-6);aim(w.root.position);await shot('yard');go(4.6,-6);
   await use('board','walker',w.rear);
   check(w.seated&&p.tankSeat&&p.mode==='drive'&&!g.vehicles.mine,'Wrong driving mode');
   const start=p.pos.clone();
   press('right',1.07);
   look(p.pos.x+Math.sin(w.root.rotation.y),p.pos.z+Math.cos(w.root.rotation.y),-.15);wait(.15);
   press('forward',1.5);await shot('stride');
   check(p.pos.distanceTo(start)>4&&p.pos.distanceTo(w.root.position)<.01,'No stride or lost seat');
   press('jump',.5);press('fire',.04);await shot('ram');
   press('grenade',.09);wait(.7);await shot('smoke');check(w.smokes===1,'Smoke did not discharge');
   wait(5);press('interact',.14);
   check(!w.seated&&p.mode==='walk'&&!p.cam&&!p.tankSeat,'Stale driving mode');
   const before=c.progression.cash;
   await use('repair','walker-service',w.root.position);
   check(w.smokes===2&&before-c.progression.cash===120,'Service wrong cost or stock');
   check(g.vehicles.cars.length===cars,'Walker duplicated in garage');
   check(c.save(),'Quiet save failed');
   record('saved');return {events,steps,errors:g.errors}
  }catch(err){
   await shot('failure');return {events,steps,errors:g.errors,error:err.stack}
  }finally{i.clear();g.render=draw}
 },sim);
 console.log(JSON.stringify(result));
 assert.ok(!result.error,result.error);assert.deepEqual(result.errors,[]);
 assert.deepEqual(result.events.filter(([key])=>key.startsWith('vehicle:')),[['vehicle:enter','walker'],['vehicle:leave','walker']])
}finally{await close()}
