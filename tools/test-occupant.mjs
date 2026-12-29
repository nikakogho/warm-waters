// Drivers in the real street: node tools/gpu.mjs tools/test-occupant.mjs. Attaches them itself if life.js does not.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'occupant',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const r=await p.evaluate(async()=>{
  const g=window.__game,P=g.player,{occupant,NEAR}=await import('/src/vehicles/occupant.js'),V=g.THREE.Vector3,o={};
  const cars=g.city.life.traffic.filter(a=>a.i>1);o.wired=!!cars[0].cabin;P.godMode=true;
  const t=performance.now();if(!o.wired)for(const a of cars)a.cabin=occupant(a.mesh,{seed:a.i});o.build=+(performance.now()-t).toFixed(1);o.cars=cars.length;
  const sheet=document.createElement('canvas');sheet.width=1920;sheet.height=720;const c=sheet.getContext('2d');let n=0;
  const kinds=['saloon','taxi','compact'].map(k=>cars.find(a=>a.id===k));
  const calls=()=>{for(let i=0;i<5;i++)g.render(1/60)};
  for(const a of kinds)for(const side of [1,-1]){
   const m=a.mesh;a.stop=30;a.speed=0;
   for(let i=0;i<3;i++){const e=m.localToWorld(new V(side*2.5,0,1.5));e.y=g.world.groundAt(e.x,e.z)+.03;P.teleport(e,0);
    const d=m.localToWorld(new V(0,1.05,0)).sub(P.eye());P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));a.stop=30;g.step(.05,1/60);
    if(!o.wired)for(let j=0;j<30;j++)a.cabin.sync(1/30,m.position.distanceToSquared(P.pos),{wreck:a.wreck,driverOut:a.driverOut,look:P.eye()})}
   calls();c.drawImage(g.renderer.domElement,(n%3)*640,(n/3|0)*360,640,360);n++
  }
  const a=kinds[2];
  // the takeover empties the seat
  const h=g.city.hijack;if(h?.drag){a.stop=9;a.speed=0;o.drag=h.drag(a);a.cabin.sync(0,4);o.seat=[a.cabin.out,a.cabin.head.visible]}
  o.jpg=sheet.toDataURL('image/jpeg',.88);o.errors=g.errors;return o
 });
 fs.mkdirSync('shots/veh-013',{recursive:true});fs.writeFileSync('shots/veh-013/street.jpg',Buffer.from(r.jpg.split(',')[1],'base64'));delete r.jpg;console.log(JSON.stringify(r));
 assert.deepEqual(r.errors,[]);if(r.seat)assert.deepEqual(r.seat,[true,false])
}finally{await close()}
