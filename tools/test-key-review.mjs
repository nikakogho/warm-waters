// node tools/gpu.mjs tools/test-key-review.mjs
// Stage one resolved agreement at the hire hall. Use ordinary W and E to
// reach the commander on active survey streets. No changes to his AI.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'key-review',args:['--ww-hidden','--mute-audio']});
try{
 mkdirSync('shots/second-key',{recursive:true});
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 await p.exposeFunction('reviewShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(91).toString('base64')
  });
  writeFileSync('shots/second-key/review-'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const r=await p.evaluate(async portrait=>{
  const g=window.__game,c=g.city,P=g.player,i=g.input,draw=g.render,log=[];
  const {SITE:S}=await import('/src/city/key-site.js');
  const {along}=await import('/src/city/survey-sites.js');
  const staged=!c.secondKey;
  if(staged)c.secondKey=(await import('/src/city/second-key.js')).installSecondKey(g);
  const j=c.secondKey;
  const wait=t=>{for(let k=0;k<Math.round(30*t);k++){g.step(1/30,1/30);if(staged)j.update(1/30)}};
  const point=([x,z])=>new g.THREE.Vector3(x,g.world.groundAt(x,z)+.05,z);
  const dist=([x,z])=>Math.hypot(P.pos.x-x,P.pos.z-z);
  const face=([x,z])=>{P.yaw=Math.atan2(P.pos.x-x,P.pos.z-z);P.pitch=-.18};
  const commander=()=>g.ai.enemies.filter(e=>e.id==='in-person-command');
  const check=(ok,reason)=>{if(!ok)throw Error(reason)};
  async function shot(name){
   log.push({name,review:j.snapshot().review,at:P.pos.toArray(),prompt:P.promptText,alert:g.ai.alert,officers:commander().map(e=>[e.pos.toArray(),e.state,e.alive])});
   for(let k=0;k<5;k++)draw(1/30);
   await new Promise(r=>setTimeout(r,200));await window.reviewShot(name)
  }
  function walk(q,r=1.3){
   for(let k=0;k<140&&P.alive&&dist(q)>r;k++){face(q);i.set('forward',true);wait(.1)}
   i.clear();face(q);wait(.25);check(dist(q)<r+.55,'blocked before '+q)
  }
  async function use(q,name){
   walk(q);await shot(name);
   check(P._.interact.current?.id==='review0','missing review prompt '+name);
   i.tap('interact');wait(.5)
  }
  try{
   wait(.35);g.render=()=>{};
   for(const id of ['roof','scout','power','radios','out'])g.story.advance(id);
   wait(6);if(!g.weapons.holstered)i.tap('holster');wait(.65);
   P.teleport(point(S.walk.at(-2)),0);
   c.chapters.restore({done:['winter','cups','vera','rustaveli','mast']});
   if(portrait){
    P.teleport(point(S.walk[1]),0);face(S.stop);
    for(let i=0;i<170&&!j.snapshot().people.portrait;i++)wait(.2);
    check(j.snapshot().people.portrait,'missed the lieutenant’s demand');
    face(j.snapshot().foot);wait(.25);await shot('portrait');
    P.teleport(point(S.walk.at(-2)),0)
   }
   j.restore({read:true,phase:'resolved',outcome:'keys',after:15});wait(.8);
   check(!commander().length,'premature commander');
   await use(S.contact,'contract');
   check(j.snapshot().review.accepted,'no contract');
   check(commander().length===1&&commander()[0].alive&&commander()[0].type==='officer','missing officer');
   const road=g.world.uptown.roads[0];
   for(const s of [2250,2265,2280,2295,2307])walk(along(road,s,-11));
   face(S.commander);wait(.4);await shot('officer');
   await use(S.challenge,'ledger');
   check(j.snapshot().review.result==='challenged','challenge failed');
   face(S.commander);wait(.3);await shot('signature');
   j.restore(j.snapshot());wait(.65);
   check(j.snapshot().review.result==='challenged'&&j.snapshot().outcome==='keys','lost agreement');
   check(!j.locations.length&&commander().length===1&&commander()[0].alive,'stale contract or duplicate officer');
   check(g.ai.alert==='calm','street alarm');
   return {staged,log,errors:g.errors}
  }catch(e){await shot('failure');return {staged,log,errors:g.errors,reason:String(e)}}
 },process.argv.includes('--portrait'));
 console.log(JSON.stringify(r));assert.equal(r.reason,undefined);assert.deepEqual(r.errors,[])
}finally{await close()}
