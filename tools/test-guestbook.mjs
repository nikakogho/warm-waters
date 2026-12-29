// Starts at the kerb. No teleport, hidden enemies, inventory grants, AI
// suspension, damage override or injected mission events after that point.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'guestbook',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const result=await p.evaluate(front=>{
  const g=window.__game,P=g.player,I=g.input,h=g.world.uptown.hotel,job=g.city.guestbook;
  if(g.errors.length||!job||!h)return {errors:g.errors,installed:!!job};
  const render=g.render,rows=[],reports=[],shots=[];
  g.step(.4);g.render=()=>{};
  if(!g.weapons.holstered)I.tap('holster');g.step(.55);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.bus.on('city:guestbook',e=>reports.push(e));
  const guards=()=>g.ai.enemies.filter(e=>e.hotelGuard);
  const shot=()=>{render(.016);shots.push(g.renderer.domElement.toDataURL('image/jpeg',.84).split(',')[1])};
  const face=pos=>{const v=pos.clone().sub(P.eye());P.yaw=Math.atan2(-v.x,-v.z);P.pitch=-Math.atan2(v.y,Math.hypot(v.x,v.z))};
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
  P.teleport(h.at(front?0:-10,9,.12),h.yaw);P.pitch=0;g.step(.8);
  const count=guards().length;
  if(front){
   walk(0,3.2);g.step(2);shot()
  }else{
   I.tap('crouch');g.step(.4);
   walk(-10,2.2);hold(h.breaker);walk(-10,-4.6);walk(-4,-4.65);hold(h.records);
   walk(-10,-4.6);walk(-10,8.75);walk(-6,8.75);hold(h.drop)
  }
  g.render=render;
  return {count,rows,reports,shots,done:job.done,paid:g.city.progression.claimed('guestbook'),state:g.state,record:job.snapshot(),errors:g.errors}
 },process.argv.includes('--front'));
 const {shots,...summary}=result;
 console.log(JSON.stringify(summary));
 mkdirSync('shots/milestones',{recursive:true});
 shots?.forEach((data,i)=>writeFileSync('shots/milestones/lile-'+(process.argv.includes('--front')?'front':i)+'.jpg',Buffer.from(data,'base64')));
 assert.deepEqual(result.errors,[]);assert.equal(result.count,5);
 if(process.argv.includes('--front'))assert.ok(result.record.seen);
 else{
  assert.ok(result.record.off&&result.done&&result.paid);
  assert.equal(result.reports.length,1);assert.ok(result.reports[0].ghost)
 }
}finally{await close()}
