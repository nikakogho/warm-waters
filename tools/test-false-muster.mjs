// node tools/gpu.mjs tools/test-false-muster.mjs [prison|depot|radio|barracks|fuel]
// A staged end of The Stairs and one captured yard. Everything after the
// pavement start uses ordinary inputs, live perception, pathfinding and damage.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'muster',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const result=await p.evaluate(id=>{
  const g=window.__game,P=g.player,I=g.input;
  if(g.errors.length)return {errors:g.errors};
  const forts=g.city.forts,h=g.world.uptown.forts.find(x=>x.id===id),site=forts.sites.find(x=>x.id===id);
  if(!h?.phone)throw Error('Missing telephone at '+id);
  const render=g.render,shots={},seen=[],round=x=>+x.toFixed(2),rows=[];
  g.step(.4);g.render=()=>{};
  const stow=()=>{if(!g.weapons.holstered)I.tap('holster');g.step(.55)};
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(.5);stow();
  forts.restore({[id==='depot'?'fuel':'depot']:{captured:true}});
  const start=forts.codes;
  const pic=key=>{
   render(.016);
   shots[key]=g.renderer.domElement.toDataURL('image/jpeg',.88).split(',')[1]
  };
  function face(q){
   const d=q.clone().sub(P.eye());
   P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
  }
  function walk(z){
   const goal=h.at(-14,z);
   face(goal);P.pitch=0;
   I.set('forward',true);
   for(let i=0;i<180&&P.alive&&Math.hypot(goal.x-P.pos.x,goal.z-P.pos.z)>.17;i++)g.step(1/30,1/60);
   I.clear();g.step(.25);rows.push([z,round(P.pos.distanceTo(goal)),g.ai.alert,P.crouched])
  }
  const note=()=>g.city.hotelRecon.locations.some(x=>x.id==='scout-'+id+'-phone');
  P.teleport(h.at(-14,16,.08),h.yaw);P.pitch=0;g.step(.65);
  g.bus.on('ai:sighting',e=>seen.push(e.enemyId));
  face(h.phone);I.tap('binoculars');g.step(1.4,1/60);
  const scouted=note();pic('scout');
  I.tap('binoculars');g.step(.45);const stowed=g.weapons.holstered;stow();I.tap('crouch');g.step(.4);
  walk(8.22);
  face(h.phone);g.step(.3);
  const armed=!g.weapons.holstered,prompt=P.promptText,crew=g.ai.enemies.filter(e=>e.fortGuard===id&&e.alive);
  const initial=crew.map(e=>({e,home:e.home.clone(),duty:e.duty}));
  pic('phone');
  I.set('interact',true);g.step(1.9,1/60);I.clear();g.step(.15);
  const remain=note(),after=forts.codes;
  const diverted=initial.filter(q=>q.e.duty!==q.duty&&q.e.duty).map(q=>{
   const {e}=q;
   return {...q,prev:e.pos.clone(),track:{id:e.id,role:e.type,dist:0,maxStep:0,arrived:null,ended:null,resumed:null}}
  });
  // Stay low, back out of the restricted strip, then watch from public space.
  walk(14);
  if(P.crouched)I.tap('crouch');
  face(h.at(13,10,1));g.step(.5);
  const stations=[h.at(15,10),h.at(11,10)];
  for(const q of diverted)q.prev.copy(q.e.pos);
  for(let t=1;t<=150&&P.alive&&diverted.length;t++){
   g.step(.5,1/30);
   for(const {e,track,prev,home} of diverted){
    const step=e.pos.distanceTo(prev);
    track.dist+=step;track.maxStep=Math.max(track.maxStep,step);prev.copy(e.pos);
    if(e.duty&&stations.some(q=>q.distanceToSquared(e.pos)<4))track.arrived??=t*.5;
    if(!e.duty){
     track.ended??=t*.5;
     if((e.state==='patrol'&&e.route.length>1)||(e.state==='post'&&e.pos.distanceTo(home)<3))track.resumed??=t*.5
    }
    track.state=e.state
   }
   if(!shots.muster&&diverted.every(q=>q.track.arrived))pic('muster');
   if(diverted.every(q=>q.track.resumed))break
  }
  g.render=render;
  return {id,start,stowed,armed,scouted,rows,prompt,after,remain,used:site.musterUsed,alive:P.alive,god:!!P.godMode,
   count:crew.length,quiet:site.quiet,seen,tracks:diverted.map(({track:t})=>({...t,dist:round(t.dist),maxStep:round(t.maxStep)})),
   saved:forts.snapshot()[id]?.musterUsed,errors:g.errors,shots}
 },process.argv[2]||'prison');
 const {shots,...r}=result;
 console.log(JSON.stringify(r));
 mkdirSync('shots/milestones',{recursive:true});
 for(const [key,data] of Object.entries(shots||{}))writeFileSync('shots/milestones/false-muster-'+r.id+'-'+key+'.jpg',Buffer.from(data,'base64'));
 assert.deepEqual(r.errors,[]);assert.equal(r.start,1);assert.equal(r.count,5);
 assert.ok(!r.armed&&r.scouted&&r.prompt&&r.rows[0][3]&&!r.remain);
 assert.ok(r.alive&&!r.god&&r.quiet&&!r.seen.length);
 assert.ok(r.used&&r.saved);assert.equal(r.after,0);
 assert.equal(r.tracks.length,2);assert.ok(r.tracks.some(t=>t.role==='officer'));
 for(const t of r.tracks){
  assert.ok(t.arrived&&t.ended-t.arrived>=17&&t.resumed>=t.ended&&t.dist>4&&t.maxStep<3.5,t.id+' missed diversion or return')
 }
}finally{await close()}
