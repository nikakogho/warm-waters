import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'lodging',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const result=await p.evaluate(()=>{
  const g=window.__game,P=g.player,I=g.input,h=g.world.uptown.hotel,job=g.city.guestbook;
  if(g.errors.length||!job||!h)return {errors:g.errors,installed:!!job};
  const render=g.render,rows=[],shots=[];
  g.step(.4);g.render=()=>{};
  if(!g.weapons.holstered)I.tap('holster');g.step(.55);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  const shot=()=>{render(.016);shots.push(g.renderer.domElement.toDataURL('image/jpeg',.84).split(',')[1])};
  const face=pos=>{const v=pos.clone().sub(P.eye());P.yaw=Math.atan2(-v.x,-v.z);P.pitch=Math.atan2(v.y,Math.hypot(v.x,v.z))};
  function walk(x,z){
   const to=h.at(x,z);
   face(to);P.pitch=.03;
   I.set('forward',true);
   for(let n=0;n<240&&Math.hypot(to.x-P.pos.x,to.z-P.pos.z)>.18&&P.alive;n++)g.step(1/30,1/60);
   I.clear();g.step(.2);rows.push([x,z,Math.round(P.pos.distanceTo(to)*100)/100,g.ai.alert]);
  }
  function hold(q){
   face(q);g.step(.3);const prompt=P.promptText;shot();
   I.set('interact',true);g.step(2.6,1/60);I.clear();g.step(.25);
   rows.push([prompt,job.copied,job.ghost,P.lit,g.ai.alert])
  }
  // Stage a completed chapter and an old save without a key at the kerb.
  job.restore({done:true});P.health=25;
  P.teleport(h.at(0,9,.12),h.yaw);P.pitch=0;g.step(.8);
  const start=g.city.progression.cash;
  walk(0,3.1);walk(-3.4,2.4);hold(h.at(-3.4,1.1,1.3));
  const key=job.snapshot().roomKey,spent=start-g.city.progression.cash;
  walk(0,2.9);walk(0,-5.02);walk(-6.6,-5.03);hold(h.at(-6.7,-6.13,1.15));walk(-4.9,-4.49);
  if(!g.weapons.holstered)I.tap('holster');g.step(.55);
  const hp=P.health;
  hold(h.at(-4.9,-5.9,1.18));
  g.render=render;
  return {rows,coat:job.snapshot().coat,hp:P.health-hp,hour:g.city.weather.hour,spent,key,returned:!job.snapshot().roomKey,shots,errors:g.errors}
 });
 const {shots,...summary}=result;console.log(JSON.stringify(summary));
 mkdirSync('shots/milestones',{recursive:true});
 shots?.forEach((data,i)=>writeFileSync('shots/milestones/lodging-'+i+'.jpg',Buffer.from(data,'base64')));
 assert.deepEqual(result.errors,[]);assert.ok(result.key&&result.returned);
 assert.equal(result.spent,20);assert.ok(result.hour>=6&&result.hour<6.1);
 assert.equal(result.hp,50);assert.equal(result.coat,'worn')
}finally{await close()}
