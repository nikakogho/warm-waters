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
   const points={};
   if(!fits)for(const key of ['ram','second','wall','kerb','tail','left','right']){
    const p=api.spots(q)[key],snap=g.ai.debug.paths.snap(p,new g.THREE.Vector3(),2);
    points[key]=[p.toArray(),snap?.toArray(),u.ground(p.x,p.z)]
   }
   return {id:q.id,lat:q.lat,alignment:Math.sin(q.door.yaw)*q.dz-Math.cos(q.door.yaw)*q.dx,fits,why:api.why,points}
  });
  return {stairs:u.walkups.length,wrong:wrong.map(q=>q.id),liberty,errors:g.errors.map(String)}
 });
 console.log(JSON.stringify(r));
 assert.deepEqual(r.errors,[]);assert.ok(r.stairs>=40);assert.deepEqual(r.wrong,[]);
 assert.ok(r.liberty.some(q=>q.alignment>=.93&&q.fits));
 assert.ok(r.liberty.some(q=>q.alignment<.93&&q.fits));
}finally{await close()}
