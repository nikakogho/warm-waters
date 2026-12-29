// Staged pavement starts. Leave AI, traffic, damage and input live.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'bays',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const result=await p.evaluate(()=>{
  const g=window.__game,{player:P,vehicles:S,input:I,world:W}=g,draw=g.render;
  const rows=[],pics=[];
  if(!S)return {rows,pics,errors:g.errors};
  const step=t=>g.step(t-.0001,1/60);
  g.render=()=>{};if(!g.weapons.holstered)I.tap('holster');step(1);
  const shot=()=>{draw(.016);pics.push(g.renderer.domElement.toDataURL('image/jpeg',.84).split(',')[1])};
  for(const k of S.cars.filter(k=>k.body.kit?.bike)){
   const B=k.body,at=B.pos.clone(),q=B.world(new g.THREE.Vector3(-1.8,0,.75),new g.THREE.Vector3());
   q.y=W.groundAt(q.x,q.z)+.08;
   P.teleport(q,B.yaw);step(.4);
   const v=k.door.clone().sub(P.eye());P.yaw=Math.atan2(-v.x,-v.z);P.pitch=Math.atan2(v.y,Math.hypot(v.x,v.z));step(.3);
   const row={id:k.id,at:at.toArray(),prompt:P.promptText};rows.push(row);shot();
   const press=()=>{I.set('interact',true);step(.4);I.clear();step(.35)};
   press();row.riding=S.mine===k;
   if(!row.riding)continue;
   P.yaw=B.yaw;P.pitch=0;I.set('forward',true);step(1.2);I.clear();
   row.distance=B.pos.distanceTo(at);row.speed=B.speed;shot();
   I.set('back',true);for(let j=0;j<90&&B.speed>.4;j++)step(1/60);
   I.clear();step(.3);press();row.walk=P.mode==='walk';row.alive=P.alive;
   if(!row.walk)break
  }
  g.render=draw;return {rows,pics,errors:g.errors}
 });
 const {rows,pics,errors}=result;console.log(JSON.stringify({rows,errors}));
 fs.mkdirSync('shots/milestones',{recursive:true});pics.forEach((pic,i)=>fs.writeFileSync('shots/milestones/bay-'+i+'.jpg',Buffer.from(pic,'base64')));
 assert.deepEqual(errors,[]);assert.equal(rows.length,2);
 for(const v of rows)assert.ok(v.riding&&v.walk&&v.distance>2&&v.alive,v.id)
}finally{await close()}
