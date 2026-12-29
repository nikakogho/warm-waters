// Use the depot's actual open east gate, live guards and a player pistol round.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'fuel',args:['--ww-hidden','--mute-audio']});
try{
 mkdirSync('shots/milestones',{recursive:true});
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 await p.exposeFunction('pic',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(90).toString('base64')
  });
  writeFileSync('shots/milestones/drums-'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const r=await p.evaluate(async()=>{
  const g=window.__game,p=g.player,w=g.weapons,c=g.city,j=c.fuelDrums,i=g.input,events=[];
  const draw=g.render,wait=t=>g.step(t,1/60);
  async function shot(name){
   for(let k=0;k<4;k++)draw(1/30);
   await new Promise(r=>setTimeout(r,200));await window.pic(name)
  }
  g.settings.guide=false;wait(.35);g.render=()=>{};
  for(const id of ['roof','scout','power','radios','out'])g.story.advance(id);
  wait(6);w.select('pistol');wait(1.1);
  const f=g.world.uptown.forts.find(f=>f.id==='depot'),site=c.forts.sites.find(f=>f.id==='depot');
  const marker=g.world.markers.explosives.find(m=>m.id==='drum-depot-1');
  const aim=()=>{
   const q=marker.mid.clone().sub(p.eye()).normalize();
   p.yaw=Math.atan2(-q.x,-q.z);p.pitch=Math.asin(q.y);
   return j.scan(p.eye(),q,100)
  };
  p.teleport(f.at(21.8,1.34,.05));aim();wait(.35);
  const scan=aim(),guards=()=>g.ai.enemies.filter(e=>e.id.startsWith('fort-depot')).map(e=>[e.id,e.health,e.alive]);
  const before=guards();await shot('aim');
  g.bus.on('explosion',({by,radius})=>events.push({by,radius,t:g.time}));
  i.set('fire',true);wait(.08);i.clear();wait(.55);
  const fled=g.ai.enemies.filter(e=>e.id.startsWith('fort-depot')&&e.role==='retreat').map(e=>e.id);
  const lit=j.snapshot();await shot('lit');
  wait(1.1);const chain=j.snapshot();await shot('chain');
  wait(1.26);await shot('spent');
  const a=marker.pos.clone(),b=marker.pos.clone();a.y+=1.25;b.y+=1.25;a.x-=4;b.x+=4;
  const cover=c.steam.blocks(a,b);
  wait(3.3);
  const clear=!c.steam.blocks(a,b);
  const spent=j.snapshot();j.restore(spent);
  return {cover,clear,fled,before,after:guards(),scan,events,lit,chain,spent,settled:j.snapshot(),captured:site.captured,
   sabotaged:site.sabotaged,hp:p.health,weapon:w.current.id,errors:g.errors}
 });
 console.log(JSON.stringify(r));
 assert.ok(r.cover&&r.clear);assert.deepEqual(r.errors,[]);assert.ok(r.scan);assert.equal(r.lit.length,1);assert.ok(r.lit[0].left>0);
 assert.equal(r.chain.length,2);assert.equal(r.chain.filter(x=>x.left>0).length,1);
 assert.deepEqual(r.events.filter(e=>e.radius===5.55).map(e=>e.by),['player','player']);
 assert.equal(r.spent.length,2);assert.deepEqual(r.spent,r.settled);
 assert.equal(r.captured,false);assert.equal(r.sabotaged,false)
}finally{await close()}
