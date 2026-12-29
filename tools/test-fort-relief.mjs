// Stage casualties and arrival time. Keep real deployment, pathfinding and AI decisions.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?city=1&mission=stairs&survey=1&hold=1',tag:'fort-relief',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:190000});
 const rows=await p.evaluate(()=>{
  const g=window.__game,c=g.city,t=c.life.transport,f=c.forts;
  g.step(.5);g.render=()=>{};
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  if(!g.weapons.holstered)g.input.tap('holster');g.step(.5);
  g.player.teleport(new g.THREE.Vector3(-115,g.world.groundAt(-115,20)+.1,20),0);
  const misses={};
  for(const id of ['prison','barracks'])misses[id]={guards:[{hp:0}]};
  f.restore(misses);
  const rows=[];
  for(const id of ['prison','barracks']){
   c.occupation.restore(null);
   for(let i=0;i<80&&!t.manifest.length;i++)c.posts.update(1);
   const seat=t.manifest[0];
   if(seat?.id!=='fort-'+id+'-0')throw Error(JSON.stringify({id,seat,load:c.posts.delivery(),wanted:c.occupation.wanted}));
   t.truck.s=t.stop;t.truck.speed=0;
   g.step(2,1/30);
   const e=g.ai.enemies.find(q=>q.id===seat.id);
   if(!e)throw Error('No dismount at '+id+' '+JSON.stringify(c.posts.delivery()));
   const dist=()=>e.pos.distanceTo(e.home);
   const start=dist(),row={id,start};
   for(let i=0;i<2800&&e.state==='return';i++){
    g.ai.update(.1);f.update(.1);
    if(i===100)row.mid=f.snapshot()[id].guards[0].at
   }
   rows.push({...row,pos:e.pos.toArray(),home:e.home.toArray(),goal:e.goal.toArray(),noPath:e.noPath,dist:dist(),state:e.state,errors:g.errors});
  }
  return rows
 });
 console.log(rows);
 for(const row of rows){
  assert.deepEqual(row.errors,[]);assert.ok(row.start>65&&row.mid?.length===3);
  assert.ok(row.dist<.8);assert.equal(row.state,'post')
 }
}finally{await close()}
