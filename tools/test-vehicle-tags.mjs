// node tools/gpu.mjs tools/test-vehicle-tags.mjs
// Staged observer positions and casualties. All acquisitions use the real
// binocular input, dwell/mark controls, vehicle geometry and HUD.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';

async function probe(){
 const g=window.__game,P=g.player,I=g.input,life=g.city.life,[apc,truck]=life.traffic;
 const V=(...p)=>new g.THREE.Vector3(...p),draw=g.render,cityUpdate=g.city.update;
 const observations=[],issues=[];
 const check=(ok,reason)=>{if(!ok)issues.push(reason)};
 const wait=t=>g.step(t,1/30);
 const at=(a,x,y,z)=>a.mesh.localToWorld(V(x,y,z));
 const aim=q=>{
  const delta=q.clone().sub(P.eye());
  P.yaw=Math.atan2(-delta.x,-delta.z);
  P.pitch=Math.atan2(delta.y,Math.hypot(delta.x,delta.z))
 };
 const groups=a=>{
  const found=[];
  a.mesh.traverse(o=>{if(o.isGroup&&o.userData.seat!=null)found[o.userData.seat]=o});
  return found
 };
 const hud=()=>[...document.querySelectorAll('.mk.enemy.seated')].filter(e=>getComputedStyle(e).opacity!=='0').map(e=>e.querySelector('.lbl b')?.textContent);
 const tags=()=>P.seatedTags;
 const state=(stage,a)=>{
  const f=tags().focus;
  const labels=tags().markers().map(m=>m.label);
  check(JSON.stringify(hud())===JSON.stringify(labels),stage+' pooled labels differ from active marks');
  observations.push({stage,focus:f?.label??null,driver:tags().has(a,0),second:tags().has(a,1),
   marks:tags().markers().map(m=>[m.vehicle.id,m.label,m.count]),hud:hud()})
 };
 async function shot(stage){
  for(let i=0;i<3;i++)draw(1/30);
  await new Promise(done=>setTimeout(done,160));
  await window.saveTagShot(stage)
 }
 function observer(a,x,z,target){
  if(P.binoculars){I.tap('binoculars');wait(.15)}
  const q=at(a,x,0,z);q.y=g.world.groundAt(q.x,q.z)+.06;
  P.teleport(q,0);wait(.28);aim(target());wait(.16);aim(target());
  I.tap('binoculars');wait(.28);
  check(P.binoculars,'No binoculars')
 }
 const sight=()=>{
  const ray=g.camera.getWorldDirection(V()),eye=g.camera.getWorldPosition(V());
  return g.vehicles.raycast(eye,ray,25)
 };
 async function mark(a,i,x,z,label,click=false){
  const seat=groups(a)[i],target=()=>seat.localToWorld(V(0,.63,0));
  observer(a,x,z,target);
  const h=sight(),f=tags().focus;
  check(h?.convoy===a.id&&h?.crewSeat===i,label+' ray '+h?.convoy+' '+h?.crewSeat);
  check(f?.vehicle===a&&f.key===i,label+' focus '+f?.label);
  if(click)I.tap('fire');
  wait(click?.16:.55);
  check(tags().has(a,i),label+' not tagged');
  state(label,a);await shot(label)
 }
 try{
  g.weapons.enemyFire=()=>{};P.godMode=true;wait(.6);
  if(!g.weapons.holstered)I.tap('holster');wait(.5);
  g.render=()=>{};
  for(const a of [truck,apc]){a.speed=0;a.stop=60}
  wait(.5);
  const blocked=()=>at(truck,.5,1.72,1.12);
  observer(truck,5.6,1.2,blocked);wait(.55);
  check(!tags().focus&&!tags().has(truck,0),'tag through door');
  state('blocked',truck);
  await mark(truck,0,5.6,1.2,'driver');
  aim(blocked());wait(.5);
  check(!tags().focus&&tags().has(truck,0),'lost existing tag behind cover');
  await mark(truck,1,-5.6,1.2,'passenger',true);
  truck.crew.hit(0,100,'player');wait(.44);
  check(!tags().has(truck,0)&&tags().has(truck,1)&&!tags().focus,'changeover');
  state('changing',truck);
  I.tap('binoculars');wait(.15);
  for(let i=0;i<61;i++)truck.crew.update(.1);
  wait(.22);state('takeover',truck);
  check(tags().has(truck,0)&&!tags().has(truck,1),'passenger did not take driver tag');
  await shot('takeover');
  truck.crew.hit(0,100,'player');wait(.72);
  check(!tags().has(truck,0)&&!tags().has(truck,1)&&!hud().length,'stale cab marker');
  await mark(apc,0,4.8,4.6,'hatch');
  await mark(apc,1,-6.4,1.2,'turret');
  apc.crew.destroy('player');wait(.42);
  check(!hud().length,'stale hatch marker');
  // No live garrison ticket exists in this scene. Hold city dispatch while
  // mounting a test manifest so it cannot be recalled as an invalid order.
  g.city.update=()=>{};
  const t=life.transport;
  t.restore({stop:0,manifest:[{id:'tag-rider',type:'rifleman'}]});
  const rider=t.manifest[0],bench=truck.mesh.children.find(m=>m.userData.rider===rider.id);
  const flap=truck.mesh.getObjectByName('Rolled rear curtain');
  const rear=()=>bench.localToWorld(V(0,2.46,0));
  bench.tick(.1);flap.scale.y=1;observer(truck,-.52,-7.2,rear);wait(.55);
  check(!tags().has(truck,rider)&&!tags().focus,'tag through curtain');
  flap.scale.y=.065;wait(1.15);state('rider',truck);
  check(tags().has(truck,rider),'exposed passenger not tagged');
  await shot('rider');
  t.cancel();wait(.45);state('withdrawn',truck);
  check(!tags().markers().length&&!hud().length,'stale rider marker');
  await shot('withdrawn');
  // Follow a departing vehicle with normal look deltas. No sight rays,
  // collision queries or forced tag calls. Keep a little tracking error.
  g.city.update=cityUpdate;
  for(const a of [truck,apc]){
   a.crew.restore();a.stop=20;a.speed=0;
   const seat=groups(a)[0],point=()=>seat.localToWorld(V(0,.63,.18));
   if(a===apc)observer(a,5,4.6,point);
   const start=a.mesh.position.clone();
   a.stop=0;
   for(const zoom of [2.5,4,7]){
    // Reposition beside the cab for each pass. From behind a truck
    // the cargo bed hides its driver and must continue to defeat tags.
    if(a===truck){
     a.stop=15;a.speed=0;
     observer(a,6.7,1.3,point);
     for(let j=0;j<[2.5,4,7].indexOf(zoom);j++){I.tap('aim');wait(.1)}
     start.copy(a.mesh.position);a.stop=0
    }else if(zoom!==2.5)I.tap('aim');
    tags().remove(a);const trace=[];
    for(let i=0;i<30;i++){
     const delta=point().sub(P.eye()),settings=g.settings;
     const z=Math.tan(g.camera.fov*Math.PI/360)/Math.tan((settings.fov||75)*Math.PI/360);
     const scale=.0022*(settings.sensitivity??1)*(z<.98?z*(settings.aimSensitivity??1)*.95:1);
     const yaw=P.yaw-Math.atan2(-delta.x,-delta.z);
     I.look(Math.atan2(Math.sin(yaw),Math.cos(yaw))/scale,
       (P.pitch-Math.atan2(delta.y,Math.hypot(delta.x,delta.z)))/scale*(settings.invertY?-1:1));
     wait(1/30);trace.push(tags().focus?.label?.charAt(0)??"-")
    }
    const label=a.id+'-'+zoom;
    check(a.mesh.position.distanceTo(start)>1&&tags().has(a,0)&&P.binocZoom===zoom,label+' moving tag failed');
    observations.push({stage:label,zoom:P.binocZoom,trace:trace.join(''),travel:a.mesh.position.distanceTo(start),tagged:tags().has(a,0)});
    if(!tags().has(a,0)||zoom===4)await shot(label)
   }
   check(a.mesh.position.distanceTo(start)>1,a.id+' remained parked');a.stop=60;a.speed=0
  }
 }catch(e){issues.push(e.stack);await shot('failure')}
 finally{g.render=draw;g.city.update=cityUpdate;I.clear()}
 return {observations,issues,errors:g.errors}
}

const {p,app,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'vehicle-tags',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 mkdirSync('shots/vehicle-tags',{recursive:true});
 await p.exposeFunction('saveTagShot',async name=>{
  const jpg=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(91).toString('base64')
  });
  writeFileSync('shots/vehicle-tags/'+name+'.jpg',Buffer.from(jpg,'base64'))
 });
 const result=await p.evaluate(probe);
 console.log(JSON.stringify(result));
 assert.deepEqual([...errors,...result.errors,...result.issues],[])
}finally{await close()}
