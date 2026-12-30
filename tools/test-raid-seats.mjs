// node tools/gpu.mjs tools/test-raid-seats.mjs
// Hold an inbound truck on its own street. Aim with real binoculars, use
// the traffic ray + impact path, then destroy the vehicle before the stop.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function probe(){
 const g=window.__game,P=g.player,R=g.city.armyRaids,H=g.world.groundAt;
 const check=(ok,msg)=>{if(!ok)throw Error(msg)},draw=g.render;
 const V=(...p)=>new g.THREE.Vector3(...p);
 const wait=t=>g.step(t,1/30);
 const result={};
 try{
  for(let i=0;i<6;i++)wait(.03);
  g.render=()=>{};P.godMode=true;g.weapons.enemyFire=()=>{};
  for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);
  wait(.65);g.story.hush();if(!g.weapons.holstered)g.input.tap('holster');wait(1);
  for(const s of R.sites()){
   if(!g.city.armyDay.occupied(s)||!R.fits(s))continue;
   const p=R.spots(s).at(2.4,-58);
   P.teleport(V(p.x,H(p.x,p.z)+.05,p.z));wait(.2);
   if(R.begin(s.id,false))break
  }
  const S=R.scene;
  check(S,'no inbound truck: '+R.why);
  const t=S.truck,at=(x,y,z)=>t.mesh.localToWorld(V(x,y,z));
  t.stop=60;t.speed=0;
  const q=t.mesh.position.clone().addScaledVector(t.dir,-7.4);
  P.teleport(q.setY(H(q.x,q.z)+.07));wait(.32);
  const riders=()=>t.mesh.children.filter(m=>m.visible&&m.userData.rider);
  result.start=riders().map(s=>s.userData.rider);
  check(result.start.length===S.men.length&&riders().every(m=>m.children[0].isSkinnedMesh),'missing mounted guards');
  const target=riders().find(s=>s.position.z===-2.44),id=target.userData.rider,m=t.raidCargo.aboard(id);
  const aim=()=>{
   const d=at(target.position.x,2.46,-2.44).sub(P.eye());
   P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
  };
  g.input.tap('binoculars');aim();wait(.2);aim();wait(1.1);
  for(let i=0;i<4;i++)draw(1/30);
  await new Promise(done=>setTimeout(done,180));await window.raidFrame();
  result.tagged=P.seatedTags.has(t,m);
  result.label=document.querySelector('.convoy-readout')?.textContent;
  check(result.tagged,'missing binocular tag on '+id);
  const health=t.health;
  for(let i=0;i<2;i++){
   const origin=g.camera.getWorldPosition(V()),dir=g.camera.getWorldDirection(V());
   const h=g.vehicles.raycast(origin,dir,10);
   check(h?.convoy===t.id,'rear shot intercepted');
   g.bus.emit('impact',h)
  }
  result.after=riders().map(b=>b.userData.rider);
  check(!result.after.includes(id)&&m.lost&&!P.seatedTags.has(t,m)&&result.after.length===result.start.length-1&&health===t.health,'wrong casualty');
  g.city.life.damageTraffic(t,1e5,'player');
  wait(.6);
  result.wreck=t.wreck;result.lost=S.men.filter(q=>q.lost).length;
  check(t.wreck&&S.men.every(q=>q.lost&&!q.in&&!q.e)&&!riders().length,'survivors from wreck')
 }catch(e){result.error=e.stack}
 finally{g.render=draw}
 return {...result,errors:g.errors}
}

const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'raid-seats',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 await p.exposeFunction('raidFrame',async()=>{
  const jpg=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  mkdirSync('shots/vehicle-tags',{recursive:true});
  writeFileSync('shots/vehicle-tags/raid.jpg',Buffer.from(jpg,'base64'))
 });
 const result=await p.evaluate(probe);console.log(JSON.stringify(result));
 assert.deepEqual(result.errors,[]);assert.ok(!result.error,result.error)
}finally{await close()}
