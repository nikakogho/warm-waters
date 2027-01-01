// node tools/gpu.mjs tools/test-hoist-pail.mjs
// Start from a staged rooftop in free roam. Use the normal blue lever and ride prompts.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
const dir='shots/benchmark/hoist-pail';
mkdirSync(dir,{recursive:true});
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'hoist-pail',args:['--ww-hidden','--mute-audio']});
try{
 await p.exposeFunction('hoistPhoto',async name=>{
  await new Promise(resolve=>setTimeout(resolve,175));
  const jpg=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).toJPEG(95).toString('base64')
  });
  writeFileSync(dir+'/'+name+'.jpg',Buffer.from(jpg,'base64'))
 });
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:420000});
 const result=await p.evaluate(async()=>{
  const g=window.__game;
  if(!g.ready||g.errors.length)throw Error('Startup failed '+JSON.stringify(g.errors));
  const {city:c,input:i,player:P,story,render}=g,u=g.world.uptown;
  const s=u.walkups.find(q=>q.id===45395),lift=c.roofHoist;
  if(!s||!lift)throw Error('Missing walkup or hoist');
  const {controls}=await import('/src/player/tests/ghost.js'),ctl=controls(g);
  const report={events:[],errors:g.errors};
  const tick=t=>g.step(t,1/30);
  const ground=(x,z)=>{const q=s.at(x,z);q.y=u.ground(q.x,q.z);return q};
  const impact=ground(3.76,3.72),H=s.roof-s.y;
  function face(q,h=1.04){
   const d=q.clone();d.y+=h;d.sub(P.eye()).normalize();
   P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.asin(d.y);tick(.17)
  }
  async function photo(name){
   report.events.push({name,at:P.pos.toArray(),prompt:P.promptText,id:P._.interact.current?.id});
   for(let j=0;j<3;j++)render(1/30);
   await window.hoistPhoto(name)
  }
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  function hold(id){
   check(P._.interact.current?.id===id,'Missing '+id);
   i.set('interact',true);tick(.91);i.clear();tick(.15);
   check(P.lastInteract?.id===id,'Failed '+id)
  }
  function go(x,z){
   const q=s.at(x,z);ctl.walk(q.x,q.z,.19)
  }
  tick(.5);g.render=()=>{};
  try{
   for(const phase of ['roof','scout','power','radios','out'])story.advance(phase);
   tick(6);if(!g.weapons.holstered)i.tap('holster');tick(.6);
   c.weather.advance((12-c.weather.hour+24)%24);
   check(story.roaming&&g.ai.isReal&&!P.godMode,'Failed to stage street');
   // Stand away from the pavement so the normal stream can place
   // the lockup detail before we descend into its 30 m exclusion zone.
   P.teleport(s.at(4.6,-2.11,H+.08));tick(2.5);
   face(s.at(4.6,1,H));await photo('descent');hold('facade-1');
   check(lift.active,'No descent');ctl.wait(22,()=>!lift.active);tick(.35);
   go(1.9,5.37);
   face(ground(1.9,4.27));await photo('lever');
   hold('hoist-pail-0');
   check(lift.decoy.busy&&!lift.active&&P.mode==='walk','Unwanted rider');
   go(.2,7.8);face(impact,10);await photo('empty');
   const guards=g.ai.enemies.filter(e=>e.alive&&e.pos.distanceTo(impact)<44);
   const before=guards.map(e=>({id:e.id,state:e.state,d:e.pos.distanceTo(impact),closest:Infinity}));
   report.listeners=before;
   ctl.wait(15,()=>lift.decoy.spent);check(lift.decoy.spent,'Pail not dropped');
   for(const [j,e] of guards.entries()){
    before[j].heard=e.stim?.distanceTo(impact)<.8||e.heard==='rock';
    before[j].range=e.pos.distanceTo(impact)
   }
   face(impact,.35);await photo('pail');
   let seen=false;
   for(let k=0;k<180;k++){
    tick(.08);
    for(const [j,e] of guards.entries()){
     const d=e.pos.distanceTo(impact),row=before[j];
     if(e.stim?.distanceTo(impact)<.8||e.heard==='rock')row.heard=true;
     if(d<row.closest){row.closest=d;row.response=e.state}
     if(!seen&&row.heard&&d<13&&row.d-d>4){
      seen=true;face(e.pos);await photo('investigate')
     }
    }
   }
   go(1.9,5.37);face(ground(1.9,4.27));await photo('rewind');hold('hoist-pail-0');
   tick(1.9);check(!lift.decoy.spent,'Rewind failed');
   go(4.6,5.4);face(ground(4.6,2.4));await photo('ride');hold('facade-0');
   check(lift.active,'No ride');ctl.wait(22,()=>!lift.active);
   tick(.32);check(Math.abs(P.pos.y-s.roof)<.25,'Roof not reached');
   go(7.25,-2.11);face(s.at(7.25,-1.06,H));await photo('top');hold('hoist-pail-1');
   ctl.wait(16,()=>lift.decoy.spent);
   check(lift.decoy.spent&&P.mode==='walk'&&P.alive,'Roof release failed');
   report.witness=before.some(e=>e.heard&&e.range-e.closest>3);
   report.health=P.health;
  }catch(err){report.error=err.stack;await photo('failed')}
  finally{g.render=render;i.clear()}
  return report
 });
 console.log(JSON.stringify(result));
 writeFileSync(dir+'/report.json',JSON.stringify(result,null,2));
 assert.deepEqual(result.errors,[]);assert.ok(!result.error,result.error);
 assert.ok(result.witness,'No listener approached')
}finally{await close()}
