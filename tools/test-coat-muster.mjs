// node tools/gpu.mjs tools/test-coat-muster.mjs [prison|depot]
// Stage a borrowed Lile coat and completed Stairs. All movement, recognition,
// phone costs, jobs and return to patrol are live. Compare a second approach
// from cover on a reset in the same process if the first call goes wrong.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'coat',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 mkdirSync('shots/milestones',{recursive:true});
 await p.exposeFunction('coatPhoto',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1360}).toJPEG(92).toString('base64')
  });
  writeFileSync('shots/milestones/coat-muster-'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(async first=>{
  const g=window.__game,P=g.player,I=g.input,c=g.city,book=c.guestbook,forts=c.forts;
  if(g.errors.length)throw Error(g.errors.join());
  const {wait,walk,look}= (await import('/src/player/tests/ghost.js')).controls(g);
  const render=g.render,traffic=c.life.snapshot(),results=[];
  const round=x=>+x.toFixed(2),stamp=()=>P.pos.toArray().map(round);
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  wait(.4);g.render=()=>{};
  async function trial(id,delayed){
   const out={id,delayed,rows:[],sightings:[]};results.push(out);
   const h=g.world.uptown.forts.find(x=>x.id===id),site=forts.sites.find(x=>x.id===id);
   const photo=async name=>{
    for(let j=0;j<3;j++)render(1/30);
    await new Promise(done=>setTimeout(done,300));
    await window.coatPhoto(id+'-'+name)
   };
   const started=g.time;
   const elapsed=()=>round(g.time-started);
   const stages=label=>out.rows.push([label,elapsed(),...stamp(),P.crouched,g.ai.alert,book.coat]);
   const off=g.bus.on('ai:sighting',e=>out.sightings.push([elapsed(),e.enemyId,...stamp(),P.crouched]));
   try{
    if(delayed){
     g.startMission(g.difficultyId,{mission:'stairs',skipIntro:true});
     c.life.restore(traffic);c.occupation.restore(null);forts.restore(null);wait(.4)
    }
    for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
    wait(.5);if(!g.weapons.holstered)I.tap('holster');wait(.55);
    book.restore({...book.snapshot(),done:true,coat:'worn'});
    check(!P.godMode&&g.ai.isReal&&!forts.codes&&!forts.sites.some(s=>s.captured),'bad fixture');
    P.teleport(h.at(-14,16,.08),h.yaw);wait(.65);stages('pavement');
    const face=()=>look(h.phone.x,h.phone.z,Math.atan2(h.phone.y-P.eye().y,Math.hypot(h.phone.x-P.pos.x,h.phone.z-P.pos.z)));
    face();I.tap('binoculars');wait(1.4);I.tap('binoculars');wait(.45);
    if(!g.weapons.holstered)I.tap('holster');wait(.55);
    check(g.weapons.holstered&&!P.binoculars,'not holstered');
    stages('scouted');
    I.tap('crouch');wait(.35);
    const go=z=>{const q=h.at(-14,z);walk(q.x,q.z,.21)};
    go(8.18);face();wait(.25);stages('barrier');
    const crew=g.ai.enemies.filter(e=>e.fortGuard===id&&e.alive);
    const patrol=crew.find(e=>e.id==='fort-'+id+'-1');
    check(crew.length===5&&patrol,'missing garrison');
    if(delayed)wait(18,()=>patrol.pos.distanceTo(h.phone)>11);
    out.sentryRange=round(patrol.pos.distanceTo(h.phone));
    face();wait(.14);stages('calling');
    out.prompt=P.promptText;await photo('phone');
    check(P.crouched&&book.canCall()&&!book.blends()&&/bluff one sentry.*spend one army coat/i.test(out.prompt),'no priced bluff prompt');
    const before=crew.map(e=>({e,duty:e.duty}));
    I.set('interact',true);wait(1.72);
    check(book.coat==='worn','premature spend or detected while calling');
    wait(.4);I.clear();stages('spent');
    check(P.lastInteract?.id==='fort-'+id+'-bluff'&&book.coat==='spent'&&book.snapshot().coat==='spent','bluff failed');
    check(!forts.codes&&!site.musterUsed&&!forts.snapshot()[id].musterUsed,'spent real code');
    const orders=before.filter(({e,duty})=>e.duty&&e.duty!==duty);
    check(orders.length===1&&orders[0].e.type==='rifleman','wrong response');
    wait(.32);await photo('spent');
    go(14);stages('withdrawal');
    if(P.crouched)I.tap('crouch');
    const goal=h.at(11,10),e=orders[0].e,prev=e.pos.clone();
    out.guard=e.id;look(goal.x,goal.z);wait(.3);
    let dist=0,max=0;
    for(let i=0;i<152&&P.alive;i++){
     wait(.5);
     const d=e.pos.distanceTo(prev);prev.copy(e.pos);dist+=d;max=Math.max(max,d);
     if(e.duty&&!out.arrival&&e.pos.distanceTo(goal)<2){
      out.arrival=elapsed();await photo('watch')
     }
     if(!e.duty){
      out.release??=elapsed();
      if(e.state==='patrol'&&e.route.length>1||e.state==='post'&&e.pos.distanceTo(e.home)<3){
       out.returned=elapsed();break
      }
     }
    }
    out.distance=round(dist);out.maxStep=round(max);
    check(out.arrival&&out.release-out.arrival>=10&&out.release-out.arrival<=15&&out.returned&&dist>4&&max<3.5,'missed watch or return');
    check(site.quiet&&P.alive&&!out.sightings.length,'approach exposed')
   }catch(e){out.error=e.message;stages('failure');await photo('failure')}
   finally{off();I.clear()}
  }
  try{
   await trial(first,false);
   if(results[0].error)await trial(first==='prison'?'depot':'prison',true)
  }finally{g.render=render}
  return {results,errors:g.errors}
 },process.argv[2]||'prison');
 console.log(JSON.stringify(result));assert.deepEqual(result.errors,[]);
 assert.ok(result.results.some(r=>!r.error),'No successful coat approach')
}finally{await close()}
