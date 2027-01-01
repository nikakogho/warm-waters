// Staged visuals and mechanics only. One survey session, hidden, no progression.
// node tools/gpu.mjs tools/test-modern-vehicles.mjs
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const dir='shots/asset-trials/vehicles/modern/';
fs.mkdirSync(dir,{recursive:true});
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'modern',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 await p.exposeFunction('saveVehicle',(n,b)=>fs.writeFileSync(dir+n+'.jpg',Buffer.from(b,'base64')));
 const r=await p.evaluate(async()=>{
  const g=window.__game,V=(...a)=>new g.THREE.Vector3(...a),P=g.player,S=g.vehicles,I=g.input,H=g.city.hijack,K=H.kerb;
  const {streetStyle}=await import('/src/vehicles/modern.js');
  const step=t=>{const draw=g.render;try{g.render=()=>{};g.step(t,1/60)}finally{g.render=draw}};
  const look=point=>{const d=point.clone().sub(P.eye());P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))};
  const stand=(x,z)=>{P.teleport(V(x,g.world.groundAt(x,z)+.05,z));step(.15)};
  const pic=async name=>{for(let i=0;i<7;i++)g.render(.016);await window.saveVehicle(name,g.renderer.domElement.toDataURL('image/jpeg',.93).split(',')[1])};
  P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);
  for(const e of g.ai.enemies)if(e.actor?.root)e.actor.root.visible=false;
  g.ai.enemies.length=0;
  for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);
  step(.65);g.story.hush();g.city.weather.advance((13-g.city.weather.hour+24)%24);
  const cars=K.row.filter(q=>q.id.startsWith('parked-iveria-')),results=[];
  const counts={};for(const q of K.row){const s=K.style(q.id)||'classic';counts[s]=(counts[s]||0)+1}
  const passenger=g.actors.spawn('civilian',{look:'otarwell'});passenger.setWeaponVisible(false);passenger.play('idle');
  for(const q of cars){
   const style=streetStyle(q.id),c=Math.cos(q.yaw),s=Math.sin(q.yaw);
   const approach=(x,z)=>{stand(q.x+c*x+s*z,q.z-s*x+c*z);look(V(q.x,q.y+.81,q.z));step(.25)};
   approach(q.id.endsWith('suv')?4:-4,4);await pic(style+'-forecourt');
   approach(q.id.endsWith('suv')?1.9:-1.9,0);
   const prompt=P.promptText;
   I.set('interact',true);step(.22);I.set('interact',false);step(.3);
   const k=S.mine,result={id:q.id,style,prompt,mine:k?.id,adopted:k?.view.style,gone:K.gone.has(q.id)};
   results.push(result);if(!k)continue;
   await pic(style+'-seat');
   passenger.root.position.copy(k.body.pos).add(V(1,0,0));
   result.boardBlock=S.canBoard(k,passenger);result.speed=k.body.speed;result.rideHeight=k.body.pos.y-q.y;
   result.board=S.board(k,passenger,{who:'otar'});step(.25);
   const yaw=P.yaw;P.yaw-=1.1;P.pitch=-.15;step(.05);await pic(style+'-passenger');P.yaw=yaw;P.pitch=0;
   const from=k.body.pos.clone();
   I.set('forward',true);step(1.3);I.set('forward',false);result.drove=k.body.pos.distanceTo(from);
   result.seated=S.passenger(k)?.actor===passenger;
   I.set('jump',true);step(1.4);I.set('jump',false);S.alight(k,{force:true});S.driver.leave({force:true});step(.2);
   result.broken=S.smash(k,0);
  }
  const t=g.city.life.traffic.find(a=>a.id==='saloon');
  const traffic={model:t.mesh.geometry.userData.variant,driver:t.cabin.who};
  t.speed=0;t.stop=8;t.mesh.updateWorldMatrix(true,false);
  const pos=t.mesh.localToWorld(V(1.8,0,.1));stand(pos.x,pos.z);
  look(t.mesh.localToWorld(V(0,1,0)));step(.25);traffic.prompt=P.promptText;await pic('traffic');
  I.set('interact',true);step(1);I.set('interact',false);step(1.3);
  Object.assign(traffic,{runner:H.runner?.who,adopted:S.mine?.view.style,id:S.mine?.id});
  if(S.mine)S.driver.leave({force:true});
  const snap=JSON.parse(JSON.stringify(H.snapshot()));
  H.restore(null);g.bus.emit('reset',{});step(.1);
  H.restore(snap);g.bus.emit('reset',{});step(.1);
  for(const item of results){
   const found=S.cars.filter(c=>c.id===item.id);
   Object.assign(item,{restored:found.length,styleAfter:found[0]?.view.style,glass:found[0]?.view.windows.panes[0].broken,hidden:K.gone.has(item.id)})
  }
  return {counts,results,traffic,errors:g.errors.map(String)}
 });
 console.log(JSON.stringify(r));fs.writeFileSync(dir+'native.json',JSON.stringify(r,null,2));
 assert.deepEqual(r.errors,[]);assert.equal(r.results.length,2);
 for(const q of r.results){
  assert.equal(q.id,q.mine);assert.equal(q.style,q.adopted);assert.ok(q.gone&&q.board&&q.drove>1&&q.seated&&q.broken);
  assert.equal(q.restored,1);assert.equal(q.styleAfter,q.style);assert.ok(q.hidden&&q.glass)
 }
 assert.equal(r.traffic.model,'suv');assert.equal(r.traffic.driver,r.traffic.runner);assert.equal(r.traffic.id,'street-saloon');assert.equal(r.traffic.adopted,'suv');
}finally{await close()}
