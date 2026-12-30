// node tools/gpu.mjs tools/test-base-defense.mjs
// Stage Stairs clear, the acquired pulse, and fixed shooting-lane and
// breaker positions. Use invulnerability only after first mounted hit so
// the same crew and live encounter can be watched through a full 12 s jam.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const grip=process.argv.includes('--grip');
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1'+(grip?'':'&sim=1'),
 tag:'base-defense',args:['--ww-hidden','--mute-audio']});
try{
 p.on('pageerror',e=>console.error(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 if(grip)await p.exposeFunction('inspectGrip',async name=>{
  await new Promise(resolve=>setTimeout(resolve,250));
  const jpeg=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents
   .capturePage(undefined,{stayHidden:true,stayAwake:true})).toJPEG(94).toString('base64'));
  mkdirSync('shots/milestones',{recursive:true});
  writeFileSync('shots/milestones/base-grip-'+name+'.jpg',Buffer.from(jpeg,'base64'))
 });
 const result=await p.evaluate(async()=>{
  const g=window.__game,{player:p,city:c,bus}=g;
  if(!g.ready)throw Error(g.errors?.join());
  const b=c.bases;
  const missing=Object.fromEntries(b.sites.map(q=>[q.id,q.men.filter(m=>
   !g.ai.debug.paths.snap(m.pos,m.pos.clone(),2)).map(m=>m.id)]));
  const s=b.sites.find(q=>!missing[q.id].includes(q.gunner)&&q.id==='stairs')||
   b.sites.find(q=>!missing[q.id].includes(q.gunner));
  if(!s)throw Error('All gun crews unreachable '+JSON.stringify(missing));
  const a=s.approach.clone();
  const logs=[],shots=[],hits=[],pulses=[];
  const wait=(seconds,done=()=>false)=>{
   for(let k=0;k<Math.ceil(seconds*60)&&p.alive&&!done();k++)g.step(1/60,1/60)
  };
  const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}));
  const crew=()=>b.guards.placed.get(s.gunner);
  const log=phase=>{
   const e=crew();
   logs.push({phase,t:g.time,hp:p.health,local:s.local(p.pos.x,p.pos.z),state:e?.state,seen:e?.sees,
    alive:e?.alive,mount:e?.baseMount,visible:e&&g.physics.lineOfSight(e.eye,p.eye()),alert:b.guards.alerted(s),
    muted:b.defense.muted(s),prompt:p.promptText,shots:shots.length,hits:hits.length})
  };
  bus.on('shot',q=>{if(q.enemy?.id===s.gunner&&q.weapon==='lmg')shots.push(g.time)});
  bus.on('player:damaged',q=>{if(q.enemy?.id===s.gunner&&q.type==='lmg')hits.push(q.amount)});
  bus.on('city:basePulse',q=>pulses.push(q.seconds));
  wait(.3);a.y=g.world.groundAt(a.x,a.z)+.08;p.teleport(a,s.yaw+Math.PI);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  wait(.8);g.story.hush();
  c.prototypes.unlock('baths');wait(2,()=>!!crew());log('road');
  if(!crew()||p.godMode)throw Error(JSON.stringify({logs,missing}));
  if(window.inspectGrip){
   g.ai.update=()=>{};c.weather.advance((12-c.weather.hour+24)%24);
   if(!g.weapons.holstered)g.input.tap('holster');
   g.step(5,1/30);
   const q=s.at(-26.45,33.35,1.15);
   for(const [name,x,z] of [['side',-26.7,36],['front',-24.6,32.77]]){
    const at=s.at(x,z,.08);p.teleport(at,Math.atan2(at.x-q.x,at.z-q.z));
    p.pitch=-.18;g.step(.6,1/30);
    if(!crew().actor.rig.mountGrips)throw Error('Gunner grip missing');
    for(let j=0;j<5;j++)g.render(1/60);
    await window.inspectGrip(name)
   }
   return {grip:true,errors:g.errors}
  }
  // Do not point the player's weapon directly at the operator. That
  // triggers the legitimate surrender mechanic and removes our shooter.
  const pos=s.at(-14,40,.09);
  p.teleport(pos,s.yaw);p.pitch=-.23;
  if(g.weapons.holstered)g.input.tap('holster');
  wait(10,()=>hits.length);log('live');
  if(p.alive){
   p.godMode=true;
   key('KeyJ',true);wait(.08);key('KeyJ',false);log('pulse');
   wait(11.7);log('held');
   const count=shots.length;
   wait(6,()=>shots.length>count);log('resume');
   p.teleport(s.at(-13,46.5,.09),s.yaw);p.pitch=-.37;wait(.45);log('lever');
   key('KeyE',true);wait(1.65);key('KeyE',false);wait(.4);log('cut');
  }
  return {site:s.id,missing,logs,pulses,hits,shots,cut:b.defense.snapshot()[s.id],errors:g.errors}
 });
 console.log(JSON.stringify(result));
 if(!result.grip){
 const [road,live,pulse,held,resume,lever,cut]=result.logs;
 assert.deepEqual(result.errors,[]);
 assert.equal(road.shots,0);
 assert.ok(live.shots&&live.hits&&live.hp>0);
 assert.deepEqual(result.pulses,[12]);
 assert(pulse.muted&&held.muted&&held.alive&&held.mount);
 assert.equal(held.shots,pulse.shots);
 assert(!resume.muted&&resume.shots>held.shots);
 assert(lever.mount&&result.cut&&cut.muted&&cut.alive&&!cut.mount)
 }else assert.deepEqual(result.errors,[])
}finally{await close()}
