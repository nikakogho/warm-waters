import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const survey=true;
const {p,close}=await open({page:'?city=1&mission=stairs&auto=1&hold=1'+(survey?'&survey=1':''),tag:'intercept',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:210000});
 const result=await p.evaluate(()=>{
  const g=window.__game,c=g.city,t=c.life.transport,events=[],V=g.THREE.Vector3;
  g.step(.2);g.step(.1);if(!g.weapons.holstered)g.input.tap('holster');
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(2);
  g.render=()=>{};
  const party=()=>g.ai.enemies.filter(e=>e.id.startsWith('post-parliament'));
  for(const e of party())g.ai.kill(e,{by:'player',weapon:'ak',stealth:true});
  g.player.teleport(new V(-115,g.world.groundAt(-115,20)+.1,20),0);
  c.occupation.restore(null);
  for(let i=0;i<42;i++)c.posts.update(1);
  if(!t.manifest.length)return {error:'No relief scheduled',errors:g.errors};
  const intel=c.dispatchIntel;
  intel.update(.2);
  const hidden=!intel.marker;
  g.bus.emit('enemy:questioned',{enemy:party()[0]});
  intel.update(.2);
  const marked=g.streetIndex().filter(q=>['Convoy','Drop'].includes(q.kind));
  const drop=marked.find(q=>q.kind==='Drop');
  g.bus.emit('city:directions',drop);
  const fixed=c.pin?.dropFor===intel.marker.transport&&c.pin.x===t.drop.x&&c.pin.z===t.drop.z;
  g.bus.emit('city:directions',intel.marker);
  const start=c.pin.x;
  for(let i=0;i<180;i++){c.life.update(1/60);intel.update(1/60)}
  const moved=Math.abs(start-c.pin.x);
  g.bus.emit('city:directions',drop);
  g.bus.on('city:reliefLost',d=>events.push(d.lost.map(a=>a.type)));
  g.bus.emit('explosion',{pos:t.truck.mesh.position.clone(),radius:8,by:'player',damage:500});
  c.posts.update(.2);intel.update(.2);
  const snap=c.posts.snapshot();
  return {hidden,fixed,marked,moved,events,boarded:t.manifest.length,stock:snap.stock,losses:snap.losses,
   wreck:t.truck.wreck,clear:!intel.marker&&!c.pin,errors:g.errors}
 });
 console.log(JSON.stringify(result));assert.deepEqual(result.errors,[]);
 assert.ok(result.fixed&&result.hidden&&result.moved>.2&&result.clear&&result.wreck);
 assert.equal(result.marked.length,2);assert.equal(result.boarded,0);
 assert.equal(result.stock,6);assert.equal(result.losses,2);
 assert.deepEqual(result.events,[['heavy','rifleman']])
}finally{await close()}
