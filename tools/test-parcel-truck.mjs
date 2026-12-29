// node tools/gpu.mjs tools/test-parcel-truck.mjs [--parked]
// Stage a witnessed seizure after The Stairs, initial player and supply lane
// positions. No guard edits. Default uses live braking, loading and departure.
// --parked isolates the handoff with a stopped truck restored at the kerb.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const parked=process.argv.includes('--parked');
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'parcel-truck',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 mkdirSync('shots/milestones',{recursive:true});
 await p.exposeFunction('cargoShot',async id=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  writeFileSync('shots/milestones/parcel-truck-'+(parked?'parked-':'')+id+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(async parked=>{
  const g=window.__game,{city:c,input:i,player:p}=g;
  const {controls}=await import('/src/player/tests/ghost.js');
  const {parcelTransit}=await import('/src/city/parcel-transit.js');
  const {wait,look,walk}=controls(g),draw=g.render,events=[],shots=[];
  const truck=c.life.transport.truck,route=parcelTransit(g),post='parliament',district='rustaveli';
  const tools=()=>c.resistance.report(district).tools,marker=()=>c.seizures.marker;
  const guards=()=>g.ai.enemies.filter(e=>e.id.startsWith('post-parliament'));
  const holder=()=>guards().find(e=>e.actor.rig?.parcelGrip);
  const bag=()=>g.scene.getObjectByName('Seized radio battery');
  const state=()=>({truck:[truck.s,truck.speed,truck.stop],phase:c.seizures.snapshot().item?.phase,
   guards:guards().map(e=>[e.id,e.state,e.actor.rig?.parcelGrip,!!e.duty,e.pos.toArray()]),
   alert:g.ai.alert,hp:p.health,prompt:p.promptText,pos:p.pos.toArray(),tools:tools()});
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  async function shot(id){
   for(let j=0;j<4;j++)draw(.033);
   await new Promise(resolve=>setTimeout(resolve,220));
   await window.cargoShot(id);shots.push({id,...state()})
  }
  try{
   wait(.5);g.render=()=>{};
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   wait(.4);if(!g.weapons.holstered)i.tap('holster');wait(.55);
   const site=route.pickup(post),s=site.s,save=c.life.snapshot();
   Object.assign(save.traffic[1],{s:parked?s:s-28,speed:parked?0:8,stop:parked?15:0,shift:0});
   c.life.restore(save);
   const road=truck.road,j=Math.round(s/road.step),cab=road.pts[j],dir=road.pts[j+1].clone().sub(cab).normalize();
   const at=(back,side)=>({x:cab.x-dir.x*back-dir.z*side,z:cab.z-dir.z*back+dir.x*side});
   const from=at(6.7,3),rescues=p._.move.rescues.length,initial=tools();
   p.teleport(new g.THREE.Vector3(from.x,g.world.groundAt(from.x,from.z)+.06,from.z),Math.atan2(from.x-site.x,from.z-site.z));
   p.pitch=-.17;
   check(!p.godMode&&g.ai.isReal&&g.weapons.holstered,'Real unarmed witness required');
   g.bus.on('city:parcelRescued',e=>events.push([e.id,e.district,e.reason]));
   g.bus.emit('city:parcelSeized',{post,district,stage:'seized',witnessed:true,
    seen:true,parcel:true,pos:site.pos.clone(),observer:'post-parliament',car:'saloon'});
   const box=bag();
   check(box&&marker()&&c.seizures.snapshot().item.site.s===s,'Wrong checkpoint or missing parcel');
   wait(.5);await shot('kerb');
   check(wait(14,()=>holder()?.actor.rig.parcelGrip==='carry'),'No guard picked up the parcel');
   const carrier=holder(),first=carrier.pos.clone();
   check(wait(5,()=>first.distanceTo(carrier.pos)>1.7),'No movement from guard');
   const follow=()=>look(carrier.pos.x,carrier.pos.z,-.23);
   follow();wait(.14);await shot('carry');
   check(bag()===box&&marker()?.label.includes('Guard')&&box.position.distanceTo(carrier.pos)<2,'Guard lost parcel');
   check(wait(6,()=>carrier.actor.rig.parcelGrip==='tailgate'),'Did not reach the tailgate');
   follow();wait(.22);await shot('hand');
   check(wait(2,()=>box.parent===truck.mesh),'Truck did not receive parcel');
   const m=marker(),start=truck.s;
   look(m.x,m.z,-.06);wait(.12);await shot('loaded');
   check(bag()===box&&truck.speed<.35&&c.seizures.snapshot().item.phase==='truck','Truck already moving');
   const behind=truck.mesh.position.clone().addScaledVector(truck.dir,-4.65);
   walk(behind.x,behind.z);
   look(m.x,m.z,-.16);wait(.15);await shot('recover');
   check(p.promptText?.toLowerCase().includes('recover radio batteries'),'Missing tailgate interaction');
   i.set('interact',true);wait(.5);check(!events.length,'Short hold paid out');wait(.94);i.clear();wait(.2);
   await shot('paid');
   check(events.length===1&&tools()===initial+1&&!marker()&&!bag(),'Recovery failed');
   check(wait(20,()=>Math.abs(truck.s-start)>5),'Truck stranded after pickup');
   check(p.alive&&p._.move.rescues.length===rescues,'Player recovery triggered');
   return {shots,events,errors:g.errors,...state()}
  }catch(e){
   await shot('failed');return {error:e.stack,events,shots,errors:g.errors,...state()}
  }finally{i.clear();g.render=draw}
 },parked);
 console.log(JSON.stringify(result));
 assert.deepEqual([...errors,...result.errors],[]);assert.ok(!result.error,result.error)
}finally{await close()}
