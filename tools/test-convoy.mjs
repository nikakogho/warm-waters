// Staged street encounter: enable damage suppression to keep the test firing
// through return fire. No direct calls to damage/impact or the ballistic solver.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'live-convoy',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:160000,polling:125});
 const result=await p.evaluate(async()=>{
  const g=window.__game,P=g.player,I=g.input,W=g.weapons,L=g.city.life;
  const {controls}=await import('/src/player/tests/ghost.js'),{look,wait}=controls(g,1/60);
  const [apc,truck]=L.traffic;
  const tick=()=>g.step(1/120,1/60),draw=g.render;
  const down=[],hit=[];
  let returnFire=0;
  let samples=[],shots=0,count=0;
  g.bus.on('shot',({pos,dir,by})=>{if(by==='player'){shots++;if(shots<4)samples.push({pos:pos.toArray(),dir:dir.toArray(),apc:apc.mesh.position.toArray()})}});
  const ray=g.vehicles.raycast;
  g.vehicles.raycast=(...args)=>{const r=ray(...args);if(r?.surface==='metal')count++;return r};
  g.bus.on('city:convoyHit',({id,health})=>hit.push([id,health]));
  g.bus.on('city:convoyDown',({id})=>down.push(id));
  const fire=W.enemyFire;
  W.enemyFire=(o,d,i)=>{if(i.enemy?.id==='boulevard-apc')returnFire++;return fire(o,d,i)};
  const aim=a=>{const q=a.mesh.position,x=q.x,z=q.z;
   look(x,z,Math.atan2(q.y+1.4-P.eye().y,Math.hypot(x-P.pos.x,z-P.pos.z)))};
  try{
   // Weapons need two real renderer frames to finish loading.
   tick();tick();g.render=()=>{};P.godMode=true;
   wait(.6);P.teleport(new g.THREE.Vector3(-301,10.1,-401));W.select('ak');wait(.95);
   const start=apc.mesh.position.toArray();
   let reloads=0;
   const shoot=a=>{
    for(let n=0;n<960&&!a.wreck;n++){
     if(n%16===0 && W.current.id!=='ak')W.select('ak');
     aim(a);
     if(!W.current.mag&&!W.reloading){I.set('fire',false);I.tap('reload');reloads++}
     else I.set('fire',true);
     tick()
    }
    I.set('fire',false);wait(.2);
    if(!hit.length)throw Error(JSON.stringify({state:g.state,mode:P.mode,pos:P.pos.toArray(),weapon:W.current.id,mag:W.current.mag,shots,count,samples,errors:g.errors,last:W.lastShot}))
   };
   shoot(apc);shoot(truck);
   const saved=JSON.parse(JSON.stringify(L.snapshot()));
   wait(4);
   const moved=apc.mesh.position.distanceTo(new g.THREE.Vector3(...start));
   L.restore(saved);wait(1);
   return {shots,count,start,moved,returnFire,reloads,hits:hit.length,down,
    final:L.snapshot().traffic.slice(0,2),saved:saved.traffic.slice(0,2).map(x=>x.s),errors:g.errors}
  }finally{g.render=draw;I.clear()}
 });
 console.log(result);
 assert.ok(result.hits>1&&result.returnFire>0&&result.moved<12);
 assert.deepEqual(result.down,['boulevard-apc','boulevard-truck']);
 assert.deepEqual(result.final.map(v=>[v.health,v.speed,v.s]),result.saved.map(s=>[0,0,s]));
 assert.deepEqual(result.errors,[])
}finally{await close()}
