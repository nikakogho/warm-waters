import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'carrier-door',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:220000});
 const stats=await p.evaluate(()=>{
  const g=window.__game,life=g.city.life,t=life.transport,a=t.truck;
  g.step(.3);
  // Freeze automatic unloading for a staged view of both passengers.
  g.city.posts.update=()=>{};
  const pair=[{id:'post-parliament',type:'heavy'},{id:'post-parliament-foot',type:'rifleman'}];
  const state=life.snapshot();state.traffic[1].s=80;state.traffic[1].speed=0;
  life.restore(state);
  const site={x:-308,z:-407};
  const photo=()=>{
   const pos=a.mesh.position.clone().addScaledVector(a.dir,-8.5);
   pos.y=g.world.groundAt(pos.x,pos.z)+.08;
   g.player.teleport(pos,Math.atan2(-a.dir.x,-a.dir.z));g.player.pitch=.09;
   g.step(.1);g.render(.01);return g.renderer.domElement.toDataURL('image/jpeg',.91).split(',')[1]
  };
  t.dispatch(site,pair);a.s=t.stop;a.speed=0;a.stop=4;
  life.update(.02);
  const closed=photo();for(let i=0;i<17;i++)life.update(.03);
  const open=photo();
  return {open,closed,errors:g.errors,manifest:t.manifest,arrived:t.arrived}
 });
 mkdirSync('shots/milestones',{recursive:true});
 for(const k of ['open','closed'])writeFileSync('shots/milestones/tailgate-'+k+'.jpg',Buffer.from(stats[k],'base64'));
 assert.ok(stats.arrived);assert.equal(stats.manifest.length,2);assert.deepEqual(stats.errors,[]);console.log('PASS carrier')
}finally{await close()}
