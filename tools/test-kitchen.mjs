// Use live interaction, voiced conversation, knife input, ambush and city receipt.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'kitchen',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 const result=await p.evaluate(async()=>{
  const g=window.__game;
  if(g.errors.length)return {errors:g.errors};
  const P=g.player,I=g.input,ch=g.city.chapters;
  const render=g.render,world=g.world,h=world.uptown.kitchen,k=ch.kitchen;
  g.step(.3);g.render=()=>{};
  if(!g.weapons.holstered)I.tap('holster');g.step(.5);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  ch.restore({done:['winter']});
  P.teleport(h.at(0,2.5,.22),h.yaw);P.pitch=.01;g.step(.55);I.set('forward',true);g.step(1.4);I.clear();g.step(.5);
  if(!k?.running)return {failed:'gate',snapshot:ch.snapshot(),pos:P.pos,errors:g.errors};
  P.teleport(h.stand.clone().setY(h.stand.y+.08),h.yaw);g.step(.75);
  const prompt=P.promptText,rows=[],shots=[];
  I.set('interact',true);g.step(1);I.clear();
  g.settings.struggleHold=true;
  I.set('right',true);I.set('melee',true);
  for(let i=0;i<250;i++){
   if(rows.at(-1)!==k.stage){
    rows.push(k.stage);
    if(['tea','wind','bar'].includes(k.stage)&&shots.length<3){
     render(.03);shots.push(g.renderer.domElement.toDataURL('image/jpeg',.9).split(',')[1])
    }
   }
   if(!k.running||['escape','approach'].includes(k.stage))break;
   g.step(.25,1/30)
  }
  I.clear();g.step(.6);
  const guards=g.ai.enemies.filter(e=>e.kitchenGuard).map(e=>[e.id,e.pos.toArray()]);
  if(k.stage==='escape'){
   P.teleport(h.street.clone().setY(h.street.y+.08),h.yaw);
   g.city.occupation.restore(null);g.ai.update=()=>{};g.step(1.4)
  }
  g.render=render;
  return {prompt,rows,guards,state:g.state,alert:g.ai.alert,pos:P.pos,done:ch.snapshot().done,paid:g.city.progression.claimed('mission:cups'),same:world===g.world,shots,errors:g.errors}
 });
 const {shots,...summary}=result;console.log(JSON.stringify(summary));
 shots?.forEach((s,i)=>writeFileSync('shots/milestones/kitchen-'+i+'.jpg',Buffer.from(s,'base64')));
 assert.deepEqual(result.errors,[]);assert.ok(result.same&&result.paid);
 assert.equal(result.guards.length,4);assert.ok(result.done.includes('cups'))
}finally{await close()}

