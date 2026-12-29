import {lanes} from '../src/world/lanes-data.js';
import {open} from './lib/open.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&survey=1&hold=1',tag:'cache-boxes',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 const result=await p.evaluate(()=>{
  const g=window.__game,{player:P,input:I,city:c,world:w}=g,V=g.THREE.Vector3;
  const draw=g.render,rows=[],spots=c.caches.spots;g.render=()=>{};
  g.step(.3);g.step(.04);if(!g.weapons.holstered)I.tap('holster');g.step(.4);
  let shot;
  const stage=s=>{
   const x=s.x-s.nx*1.45,z=s.z-s.nz*1.45;
   P.teleport(new V(x,w.groundAt(x,z)+.08,z),Math.atan2(-s.nx,-s.nz));
   P.pitch=-.8;g.step(.95,1/60)
  };
  for(const s of spots){stage(s);rows.push([s.label,P.promptText,P.grounded,P.pos.distanceTo(s.mesh.position),s.mesh.visible])}
  const s=spots[0],money=c.progression.cash;
  stage(s);
  const tap=()=>{I.tap('interact');g.step(1/60,1/60)};
  tap();g.step(.25);const locked=!c.progression.claimed(s.key);
  c.progression.award('tools:utility',{});tap();
  for(const f of [.35,.47,.28]){
   g.step(f/1.12-.018,1/120);
   if(!shot){draw(0);shot=g.renderer.domElement.toDataURL('image/jpeg',.9).split(',')[1]}
   tap()
  }
  const manual=c.progression.claimed(s.key);
  const q=spots[1];stage(q);c.progression.award('mission:stairs',{});
  if(q.district!=='stairs')throw Error('Expected the Lermontovi cache in Sololaki');
  tap();g.step(.5);tap();g.step(.3);g.render=draw;
  const saved=c.save(),store=localStorage.getItem('ww.city.v1');
  if(!store.includes(q.key)||!store.includes(s.key))throw Error('Missing stored caches');
  return {rows,locked,manual,free:c.progression.claimed(q.key),gain:c.progression.cash-money,saved,errors:g.errors,shot}
 });
 const {shot,...stats}=result;console.log(stats);
 if(shot)writeFileSync('shots/milestones/cache.jpg',Buffer.from(shot,'base64'));
 assert.deepEqual(result.errors,[]);assert.deepEqual(result.rows.map(([label])=>label),lanes.map(l=>l.label));
 for(const [label,text,grounded,d,visible] of result.rows){
  assert.ok(grounded&&visible&&d<2,label+' approach blocked');
  assert.match(text,/resistance cache/i)
 }
 assert.ok(result.locked&&result.manual&&result.free&&result.saved);assert.equal(result.gain,90)
}finally{await close()}
