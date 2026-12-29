// Stage the public approach then fire through the front gate with live AI.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'garrison-assault',args:['--ww-hidden','--mute-audio']});
try{
 mkdirSync('shots/milestones',{recursive:true});
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 await p.exposeFunction('pic',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  writeFileSync('shots/milestones/garrison-'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const r=await p.evaluate(async()=>{
  const g=window.__game,p=g.player,w=g.weapons,c=g.city,i=g.input;
  const draw=g.render,wait=t=>g.step(t,1/30),events=[];
  async function shot(name){
   for(let k=0;k<4;k++)draw(1/30);
   await new Promise(r=>setTimeout(r,200));await window.pic(name)
  }
  g.settings.guide=false;wait(.35);g.render=()=>{};
  for(const id of ['roof','scout','power','radios','out'])g.story.advance(id);
  wait(6);w.select('pistol');wait(1);
  if(!w.holstered)i.tap('holster');wait(.5);
  const f=g.world.uptown.forts.find(f=>f.id==='barracks'),site=c.forts.sites.find(f=>f.id==='barracks');
  const guards=()=>g.ai.enemies.filter(e=>e.fortGuard==='barracks');
  const aim=target=>{
   const q=target.clone().sub(p.eye()).normalize();
   p.yaw=Math.atan2(-q.x,-q.z);p.pitch=Math.asin(q.y)
  };
  p.teleport(f.at(0,15,.05),f.yaw);aim(f.at(0,0,1.45));wait(1.2);
  const roster=guards().map(e=>e.type),quiet=site.quiet,publicStreet=!c.forts.restricted('barracks',p.pos);
  const tank={...c.tank.snapshot(),active:c.tank.active,visible:c.tank.root.visible};
  await shot('approach');
  const start=g.time;
  for(const k of ['ai:sighting','shot','city:fortAlarm','tank:fire'])g.bus.on(k,q=>{
   if(events.length<45)events.push([k,q.enemyId||q.by||q.id,+(g.time-start).toFixed(2)])
  });
  if(w.holstered)i.tap('holster');wait(.65);
  aim(f.guards[0].clone().add(new g.THREE.Vector3(0,1.24,0)));wait(.1);
  i.set('fire',true);wait(.1);i.clear();i.set('forward',true);wait(1.3);
  i.clear();await shot('assault');
  for(let j=0;j<55&&p.alive;j++)wait(.1);
  return {roster,tank,quiet,publicStreet,events,alert:g.ai.alert,hp:p.health,alarm:site.alarmRaised,
   remaining:site.remaining,captured:site.captured,sabotaged:site.sabotaged,errors:g.errors}
 });
 console.log(JSON.stringify(r));
 assert.ok(r.tank.active&&r.tank.visible&&r.tank.hp===300);
 assert.deepEqual(r.errors,[]);assert.equal(r.roster.length,8);
 assert.equal(r.roster.filter(t=>t==='heavy').length,2);assert.equal(r.quiet,true);assert.ok(r.publicStreet);
 assert.ok(r.events.some(([k,s])=>k==='shot'&&s==='player'));
 assert.ok(r.events.some(([k,s])=>k==='ai:sighting'&&s?.startsWith('fort-barracks-')));
 assert.ok(r.hp<100||r.alarm);
 assert.equal(r.captured,false);assert.equal(r.sabotaged,false)
}finally{await close()}
