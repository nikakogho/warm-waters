// Stage the prerequisites and player position. Use the normal interaction with
// an existing passerby, then advance the resistance clock, not the whole fight.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'couriers',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:210000});
 const info=await p.evaluate(async()=>{
  const g=window.__game,c=g.city,P=g.player,I=g.input,a=c.resistance,news=[];
  const {districtAt}=await import('/src/city/occupation.js');
  const teleport=(x,z,yaw=0)=>P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.09,z),yaw);
  g.step(.4);g.render=()=>{};g.ai.update=()=>{};
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  if(!g.weapons.holstered)I.tap('holster');g.step(.5);
  g.bus.on('city:resistance',e=>news.push(e));
  const walkers=c.life.walkers.filter(w=>w.district==='liberty'&&!w.pair);
  const loc=[];
  for(const w of walkers.slice(0,25)){
   const d=Math.min(w.phase,w.span*2-w.phase);
   const x=w.x+w.dx*d,z=w.z+w.dz*d;
   if(districtAt({x,z},true)!=='liberty')continue;
   teleport(x,z);g.step(.4);
   if(!w.actors?.[0]?.root?.visible)continue;
   a.restore(null);
   const pos=w.actors[0].root.position;
   const sx=pos.x+w.dz,sz=pos.z-w.dx;
   teleport(sx,sz,Math.atan2(w.dz,-w.dx));P.pitch=-.15;
   w.wait=4;
   c.occupation.restore(null);
   if(!g.weapons.holstered)I.tap('holster');
   g.ai.alert='calm';g.step(1.3);
   loc.push([w.seed,P.promptText,g.weapons.holstered,c.occupation.wanted,g.ai.alert,P.mode,w.fear,
    districtAt(P.pos,true),P.pos.distanceTo(pos).toFixed(2),a.snapshot().second,P._.interact?.current?.id]);
   if(/patrol sightings/.test(P.promptText))break
  }
  I.set('interact',true);g.step(.65);I.clear();
  const after=a.report('liberty');
  for(let i=0;i<19;i++)a.update(1);
  return {after,loc,news,points:a.locations,errors:g.errors}
 });
 console.log(JSON.stringify(info));
 assert.deepEqual(info.errors,[]);assert.equal(info.after.intel,2);
 assert.ok(info.news.some(q=>q.kind==='jam'&&q.district==='liberty'));
 assert.ok(info.points.some(q=>q.id==='jam-depot'))
}finally{await close()}
