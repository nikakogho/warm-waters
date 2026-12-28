// Stages a funded wallet, damaged supplies, a nearby scout and each approach.
// All prompts, keys, counters, wallet changes and saved state are real.
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
const {open}=await import(pathToFileURL(path.resolve('tools/lib/open.mjs')));
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'shop',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:160000});
 for(const id of ['med','bread','house','car','arms']){
  if(id==='bread'){
   await p.evaluate(()=>{
    const g=window.__game,s=g.city.shops.locations.find(q=>q.id==='bread');
    g.player.teleport(new g.THREE.Vector3(s.x,g.world.groundAt(s.x,s.z)+.1,s.z-5.5),Math.PI);
    g.player.pitch=.06;g.step(.6);g.render(0)
   });
   await p.screenshot({path:path.join(tmpdir(),'ww-shop-street.jpg'),quality:84})
  }
  const result=await p.evaluate(id=>{
   const g=window.__game,{player:P,city:C,vehicles:V,input:I}=g;
   if(id==='med'){g.step(1);C.progression.credit(1000);P.medkits=1}
   const s=C.shops.locations.find(l=>l.id===id),y=g.world.groundAt(s.x,s.z);
   if(id==='car'){
    const k=V.cars[0];k.body.place(new g.THREE.Vector3(s.x,10.65,s.z-8),0);k.health=203
   }
   P.teleport(new g.THREE.Vector3(s.x,y+.1,s.z+s.dir*1.65),s.dir>0?0:Math.PI);P.pitch=-.13;
   if(id==='bread')P.health=83;
   g.step(.45);
   const prompt=P.promptText,cash=C.progression.cash;
   I.tap('interact');g.step(.05);
   return {id,prompt,state:g.state,cash,errors:g.errors,grounded:P.grounded,quiet:g.canTravel(),alert:g.ai.alert,position:P.pos.toArray()}
  },id);
  console.log(result);assert.equal(result.state,'shopping');
  if(id==='bread'||id==='arms')await p.screenshot({path:path.join(tmpdir(),'ww-shop-'+id+'.jpg'),quality:82});
  if(id==='arms')await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Enter');await p.keyboard.press('Escape');
  const after=await p.evaluate(()=>{
   const g=window.__game;g.step(.2);
   const c=g.city,P=g.player;
   return {cash:c.progression.cash,kits:P.medkits,hp:P.health,stored:c.shops.snapshot().kits,vehicle:g.vehicles.cars[0].health,mods:g.weapons.attachments('ak'),state:g.state,errors:g.errors,saved:JSON.parse(localStorage.getItem('ww.city.v1'))?.shops}
  });
  console.log(after);
  assert.equal(after.state,'playing');assert.deepEqual(after.errors,[]);
  if(id==='med'){assert.equal(after.kits,2);assert.equal(after.cash,result.cash-35)}
  if(id==='bread')assert.ok(after.hp>=95);
  if(id==='house'){assert.equal(after.stored,1);assert.equal(after.saved.kits,1)}
  if(id==='car')assert.equal(after.vehicle,320);
  if(id==='arms')assert.ok(after.mods.includes('suppressor'))
 }
 const inspect=()=>{
  const g=window.__game;
  return {cash:g.city.progression.cash,kits:g.player.medkits,stored:g.city.shops.snapshot(),mods:g.weapons.attachments('ak'),car:g.vehicles.cars[0].health}
 };
 const before=await p.evaluate(inspect);
 await p.reload();
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:160000});
 const resumed=await p.evaluate(inspect);
 assert.deepEqual(resumed,before);
 console.log('Restored',resumed)
}finally{await close()}
