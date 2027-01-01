// node tools/gpu.mjs tools/test-mmc-street.mjs
// Daylight inspection on the installed routes. Only stop the local drivers
// for repeatable shots and the hold interaction. No progress is written.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import sharp from 'sharp';
const dir='shots/asset-trials/vehicles/mmc/';
fs.mkdirSync(dir,{recursive:true});
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'mmc',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 await p.exposeFunction('saveMMC',(n,b)=>fs.writeFileSync(dir+n+'.jpg',Buffer.from(b,'base64')));
 const result=await p.evaluate(async()=>{
  const g=window.__game,{city:c,player:P,vehicles:S,input:I}=g,H=c.hijack,K=H.kerb,V=(...a)=>new g.THREE.Vector3(...a);
  const {parkedColor}=await import('/src/city/parked-cars.js'),{SITE}=await import('/src/city/key-site.js');
  const draw=g.render;
  const wait=t=>{for(let n=0;n<Math.round(t*30);n++)g.step(1/30,1/30)};
  const stand=pos=>{P.teleport(V(pos.x,g.world.groundAt(pos.x,pos.z)+.05,pos.z));wait(.2)};
  const look=point=>{const d=point.clone().sub(P.eye());P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));wait(.12)};
  const photo=async name=>{for(let i=0;i<6;i++)draw(.016);await window.saveMMC(name,g.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1])};
  const angle=async(t,name,x,z)=>{
   t.mesh.updateWorldMatrix(true,false);
   stand(t.mesh.localToWorld(V(x,0,z)));look(t.mesh.localToWorld(V(0,.7,0)));await photo(name)
  };
  wait(.35);g.render=()=>{};
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  wait(1);g.story.hush();c.weather.advance((13-c.weather.hour+24)%24);
  if(!g.weapons.holstered)I.tap('holster');wait(.7);
  c.chapters.restore({done:['winter','cups','vera','rustaveli','mast']});
  const [x,z]=SITE.walk[1];stand({x,z});wait(.8);
  const sport=c.keyTraffic.find(a=>a.id==='key-sport');
  await angle(sport,'wedding',-3.4,4);
  const parked=[],traffic=[];
  for(const q of K.row.filter(q=>K.style(q.id)==='coupe')){
   const dir=V(Math.sin(q.yaw),0,Math.cos(q.yaw)),v=V(q.x,q.y+.65,q.z);
   stand(v.clone().addScaledVector(dir,3.4).addScaledVector(V(dir.z,0,-dir.x),3.15));look(v);
   await photo(q.id);parked.push({id:q.id,color:parkedColor(q,'coupe')})
  }
  for(const id of ['local-Kostava','local-Kirile Ukleba']){
   const t=c.life.traffic.find(a=>a.id===id),style=t.mesh.geometry.userData.variant;
   t.speed=0;t.stop=15;
   await angle(t,style,3.25,3.35);await angle(t,style+'-side',4.4,0);
   const m=t.mesh;stand(m.localToWorld(V(1.83,0,-.1)));look(m.localToWorld(V(0,.88,0)));wait(.2);
   const row={id,style,prompt:P.promptText,color:m.geometry.userData.color,driver:t.cabin.who};
   I.set('interact',true);wait(1);I.set('interact',false);wait(1.3);
   const k=S.mine;traffic.push(row);
   if(!k)continue;
   Object.assign(row,{taken:k.id,adopted:k.view.style,finish:k.m.color,runner:H.runner?.who});
   await photo(style+'-seat');
   const start=k.body.pos.clone();I.set('forward',true);wait(1.2);I.set('forward',false);row.drove=start.distanceTo(k.body.pos);
   S.driver.leave({force:true});wait(.25);row.broken=S.smash(k,0)
  }
  const snap=JSON.parse(JSON.stringify(H.snapshot()));
  H.restore(null);g.bus.emit('reset',{});wait(.1);H.restore(snap);g.bus.emit('reset',{});wait(.1);
  for(const item of traffic){
   const found=S.cars.filter(k=>k.id===item.taken),k=found[0];
   Object.assign(item,{count:found.length,loaded:k?.view.style,after:k?.m.color,glass:k?.view.windows.panes[0].broken})
  }
  return {parked,traffic,errors:g.errors.map(String)}
 });
 console.log(JSON.stringify(result));fs.writeFileSync(dir+'native.json',JSON.stringify(result,null,2));
 const pics=['wedding','coupe',...result.parked.map(q=>q.id)];
 const tiles=await Promise.all(pics.map(async(n,i)=>({input:await sharp(dir+n+'.jpg').resize(512,288).png().toBuffer(),left:i%2*512,top:Math.floor(i/2)*288})));
 await sharp({create:{width:1024,height:864,channels:3,background:'black'}}).composite(tiles).jpeg({quality:92}).toFile(dir+'street.jpg');
 assert.deepEqual(result.errors,[]);assert.equal(result.parked.length,4);
 assert.equal(result.parked.find(q=>q.id==='parked-0r2239').color,0x891414);
 for(const t of result.traffic){
  assert.equal(t.driver,t.runner);assert.equal(t.taken,'street-'+t.id);assert.equal(t.adopted,t.style);assert.equal(t.loaded,t.style);
  assert.equal(t.finish,t.color);assert.equal(t.after,t.color);assert.equal(t.count,1);
  assert.ok(t.drove>1&&t.broken&&t.glass)
 }
}finally{await close()}
