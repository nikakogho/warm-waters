import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'military-crew',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 const result=await p.evaluate(()=>{
  const g=window.__game,V=g.THREE.Vector3,P=g.player,life=g.city.life;
  g.step(.45);
  const [apc,truck]=life.traffic,images={},events=[];
  const state=life.snapshot();
  for(const [i,a] of state.traffic.entries()){a.s=[114,85,48,160,236][i]??a.s;a.speed=0;a.stop=15}
  life.restore(state);
  // Only test cab visibility here. Isolate the player from the escort's fire.
  g.weapons.enemyFire=()=>{};
  g.bus.on('city:crewDown',d=>events.push(d.role));
  const photo=(a,x,z,key)=>{
   a.mesh.updateWorldMatrix(true,true);
   const eye=a.mesh.localToWorld(new V(x,.05,z));
   P.teleport(eye,Math.atan2(eye.x-a.mesh.position.x,eye.z-a.mesh.position.z));
   P.pitch=.15;g.step(.18);g.render(.02);
   images[key]=g.renderer.domElement.toDataURL('image/jpeg',.92).split(',')[1]
  };
  photo(apc,2.4,6.4,'carrier');photo(truck,1,6.4,'truck');
  const o=truck.mesh.localToWorld(new V(3,2.386,1.58)),d=truck.mesh.localToWorld(new V(.51,2.386,1.58)).sub(o).normalize();
  for(let i=0;i<2;i++){
   g.bus.emit('shot',{by:'player',weapon:'ak',pos:o,dir:d});
   const h=g.vehicles.raycast(o,d,8);if(h)g.bus.emit('impact',h)
  }
  const before=truck.crew.snapshot();photo(truck,3.4,3.4,'stopped');
  for(let n=0;n<200;n++)life.update(1/30);
  const after=truck.crew.snapshot();photo(truck,3.4,3.4,'resumed');
  return {before,after,events,errors:g.errors,images}
 });
 const {images,...state}=result;
 console.log(state);
 mkdirSync('shots/milestones',{recursive:true});
 for(const [k,img] of Object.entries(images))writeFileSync('shots/milestones/crew-'+k+'.jpg',Buffer.from(img,'base64'));
 assert.deepEqual(state.errors,[]);assert.deepEqual(state.events,['driver']);
 assert.equal(state.before.driver,0);assert.equal(state.after.driver,2);assert.equal(state.after.second,0)
}finally{await close()}
