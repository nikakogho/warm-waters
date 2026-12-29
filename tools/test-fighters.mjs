// Stage a street approach in free roam. Real guard AI, actor poses, fire,
// lines of sight and damage. Keep the player hidden, with no input shots.
import {open} from './lib/open.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&mission=stairs&survey=1&auto=1&hold=1',tag:'fighters',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:200000});
 const {shot,...result}=await p.evaluate(()=>{
  const g=window.__game,P=g.player,c=g.city,I=g.input,draw=g.render,F=c.fighters;
  const step=s=>g.step(s,1/60),events=[],attempts=[];
  g.settings.guide=false;step(.3);g.render=()=>{};
  try{
   if(!g.weapons.holstered)I.tap('holster');
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   step(1.6);
   for(const key of ['resistance:shot','resistance:reply','resistance:withdraw'])
    g.bus.on(key,ev=>{if(ev.fighter)events.push(key)});
   for(const {x,z,dx,dz,post} of c.posts.approaches){
    const a=x+dx*56+dz*11,b=z+dz*56-dx*11;
    P.teleport(new g.THREE.Vector3(a,g.world.groundAt(a,b)+.12,b),Math.atan2(-dx,-dz));
    step(.55);F.restore({wait:0,serial:1});step(.12);
    const f=F.current;
    attempts.push({post,alert:g.ai.alert,id:f?.e.id});
    if(!f)continue;
    const {actor,e}=f,d=f.source.clone().sub(P.eye());
    P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));
    const before=e.health,score=[g.stats.kills,c.progression.xp,c.progression.cash],hp=P.health;
    step(.96);draw(.03);
    const shot=g.renderer.domElement.toDataURL('image/jpeg',.86).split(',')[1];
    step(8);
    const saved=F.snapshot(),dead=actor.dead,after=e.health;
    F.restore(saved);step(1);
    return {events,attempts,before,after,score,end:[g.stats.kills,c.progression.xp,c.progression.cash],
     safe:!c.occupation.wanted&&P.health===hp,dead,disposed:actor.gone&&!F.current,saved,shot,errors:g.errors}
   }
   return {attempts,events,errors:g.errors}
  }finally{g.render=draw}
 });
 console.log(result);
 if(shot)writeFileSync('shots/milestones/fighter.jpg',Buffer.from(shot,'base64'));
 assert.deepEqual(result.errors,[]);
 assert.ok(result.before>result.after&&result.events.includes('resistance:reply'));
 assert.deepEqual(result.score,result.end);
 assert.ok(result.safe&&result.disposed&&result.saved.wait>150)
}finally{await close()}
