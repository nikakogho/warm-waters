// Survey acceptance after replacing decorative doors with actual stairwells.
// No raid is forced. The active raid module checks physical approach to each truck.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'raid-thresholds',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:420000});
 const r=await p.evaluate(()=>{
  const g=window.__game,api=g.city.armyRaids,u=g.world.uptown;
  const sites=api.sites(),wrong=sites.filter(q=>u.walkups.some(w=>Math.hypot(w.x-q.x,w.z-q.z)<1.5));
  const liberty=sites.filter(q=>q.district==='liberty').map(q=>{
   const fits=api.fits(q);
   return {id:q.id,lat:q.lat,fits,why:api.why}
  });
  return {stairs:u.walkups.length,wrong:wrong.map(q=>q.id),liberty,errors:g.errors.map(String)}
 });
 console.log(JSON.stringify(r));
 assert.deepEqual(r.errors,[]);assert.ok(r.stairs>=19);assert.deepEqual(r.wrong,[]);
 assert.ok(r.liberty.length>=3);assert.ok(r.liberty.some(q=>q.lat>16&&q.fits));
}finally{await close()}
