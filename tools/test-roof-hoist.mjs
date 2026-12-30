// node tools/gpu.mjs tools/test-roof-hoist.mjs
// Start from a staged public footway in free roam. The actual hoist
// rides, including both dismounts, use the standard player interaction.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
const dir='shots/benchmark/hoist';
mkdirSync(dir,{recursive:true});
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'roof-hoist',args:['--ww-hidden','--mute-audio']});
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
  const report={stops:[],prompts:[],errors:g.errors};
  const tick=dt=>g.step(dt,1/30);
  function face(p){
   const d=p.clone().sub(P.eye()).normalize();
   P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.asin(d.y)
  }
  async function photo(name){
   for(let j=0;j<5;j++)render(1/30);
   await window.hoistPhoto(name)
  }
  tick(.5);g.render=()=>{};
  try{
   for(const phase of ['roof','scout','power','radios','out'])story.advance(phase);
   tick(6);if(!g.weapons.holstered)i.tap('holster');tick(.6);
   c.weather.advance((12-c.weather.hour+24)%24);
   if(!story.roaming)throw Error('Failed to stage street');
   const a=s.at(4.6,5.4);a.y=u.ground(a.x,a.z)+.08;
   P.teleport(a);tick(.35);
   const H=s.roof-s.y;
   for(let side=0;side<=1;side++){
    face(s.at(4.6,side?1:2.4,(side?H:0)+1.2));tick(.18);
    report.prompts.push(P._.interact.current?.id);
    await photo(side?'roof':'street');
    i.set('interact',true);tick(.8);i.set('interact',false);
    if(!lift.active)break;
    const from=P.pos.clone();
    report.stops.push({from:from.toArray(),mode:P.mode,grounded:P.grounded,saved:c.save()});
    let mid=false;
    for(let k=0;k<200&&lift.active;k++){
     tick(.12);
     if(!mid&&Math.abs(P.pos.y-(s.y+s.roof)/2)<1){
      face(s.at(4.6,15,H*.37));tick(.1);
      await photo(side?'descent':'ascent');mid=true
     }
    }
    tick(.3);
    Object.assign(report.stops.at(-1),{to:P.pos.toArray(),endMode:P.mode,endGround:P.grounded,mid,active:lift.active});
    if(!P.alive||g.state!=='playing')break
   }
   return report
  }finally{g.render=render}
 });
 console.log(JSON.stringify(result));
 writeFileSync(dir+'/report.json',JSON.stringify(result,null,2));
 assert.deepEqual(result.errors,[]);
 assert.deepEqual(result.prompts,['facade-0','facade-1']);
 assert.equal(result.stops.length,2);
 for(const [i,q] of result.stops.entries()){
  assert.ok(q.mid&&!q.active&&q.mode==='scene'&&!q.grounded&&!q.saved);
  assert.ok(q.endMode==='walk'&&q.endGround);
  assert.ok((q.to[1]-q.from[1])*(i?-1:1)>30)
 }
}finally{await close()}
