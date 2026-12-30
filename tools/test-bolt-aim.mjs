// Where does a crossbow bolt land when the bead is on the soldier? Real weapon, real map, a soldier held still. Measures, changes nothing.
//   node tools/gpu.mjs tools/test-bolt-aim.mjs
import './lib/manual-only.mjs';import {open} from './lib/open.mjs';import fs from 'node:fs';
const {p,app,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'bolt-aim',vsync:false,args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:120000});
 const out=await p.evaluate(()=>{
  const g=__game,{player:P,ai,weapons:W,input,THREE,physics,bus}=g,V=(x,y,z)=>new THREE.Vector3(x,y,z);g.hold=true;P.godMode=true;
  const step=s=>{for(let t=0;t<s-1e-6;t+=1/60)g.step(1/120,1/60)};step(.13);const draw=g.render;g.render=()=>{};ai.update=()=>{};
  const from=V(-38.3,2.9,-11.7),e=ai.enemies.find(e=>e.alive&&e.type==='rifleman'),rows=[];let hit=null;
  // recorded, not applied: he stays alive and his hit zones stay as they are
  ai.damage=(x,i)=>{if(x===e)hit={part:i.part,amount:Math.round(i.amount),height:i.point?Math.round((i.point.y-e.pos.y)*100)/100:null}};
  for(const q of ai.enemies)if(q!==e){q.pos.y-=300;q.eye.y-=300;q.actor.root.position.y-=300;q.actor.root.updateMatrixWorld(true)}
  P.teleport(from);step(.3);W.select('crossbow');step(1.5);const s=W.slots.find(s=>s.id==='crossbow');
  for(const d of [10,16,22,25])for(const [name,h] of [['head',1.62],['chest',1.3],['belly',1.05],['hips',.9]]){
   P.teleport(from);s.mag=1;s.reserve=9;step(1.2);
   const eye=P.eye(),yaw=2.93,x=eye.x-Math.sin(yaw)*d,z=eye.z-Math.cos(yaw)*d;let y=0;const r=physics.raycast(V(x,eye.y+8,z),V(0,-1,0),30);y=r?r.point.y:from.y;
   const put=()=>{e.health=100;e.alive=true;e.pos.set(x,y,z);e.eye.set(x,y+1.64,z);e.yaw=yaw+Math.PI;e.actor.root.position.copy(e.pos);e.actor.root.rotation.y=e.yaw;e.actor.root.updateMatrixWorld(true)};put();
   const aim=()=>{const o=P.eye(),dx=x-o.x,dz=z-o.z;P.yaw=Math.atan2(-dx,-dz);P.pitch=Math.atan2(y+h-o.y,Math.hypot(dx,dz))};
   input.down_=input.down;input.down=k=>k==='aim'||input.down_(k);for(let i=0;i<40;i++){aim();put();step(1/60)}
   g.scene.updateMatrixWorld(true);const o=P.eye(),line=ai.raycast(o,V(x,y+h,z).sub(o).normalize(),d+3),clear=!physics.raycast(o,V(x,y+h,z).sub(o).normalize(),d-.5);hit=null;let wall=null;const off=bus.on('impact',i=>{wall||=i.point?Math.round((i.point.y-y)*100)/100:'yes'});const cam=V(0,0,0);g.camera.getWorldDirection(cam);input.tap('fire');for(let i=0;i<60&&!hit;i++)step(1/60);input.down=input.down_;off?.();
   rows.push({d,bead:name,control:line?.part||null,off:Math.round(cam.angleTo(V(x,y+h,z).sub(o))*1000)/1000,clear,fired:s.mag===0,hit})
  }
  return {rows,health:100,errors:g.errors?.length||0,hits:g.stats.hits}});
 fs.mkdirSync('shots/bolt-aim',{recursive:true});fs.writeFileSync('shots/bolt-aim/result.json',JSON.stringify(out,null,1));for(const r of out.rows)console.log(JSON.stringify(r));console.log(out.errors,out.hits)
}finally{await close()}
