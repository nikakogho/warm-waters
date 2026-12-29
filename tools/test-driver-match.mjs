// Each of the six drivers at the wheel, and the person who is pulled out, side by side.
// node tools/gpu.mjs tools/test-driver-match.mjs   -> shots/veh-019/pairs.jpg
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'drivers',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,...r}=await p.evaluate(async()=>{
  const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),P=g.player,I=g.input,o={pairs:[]};if(g.errors.length)return {errors:g.errors};
  const H=g.city.hijack,life=g.city.life;P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);
  for(const e of [...g.ai.enemies])e.actor?.root&&(e.actor.root.visible=false);g.ai.enemies.length=0;
  if(!g.weapons.holstered)I.tap('holster');
  const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q};step(.6);
  const w=480,view=g.renderer.domElement,s=view.height*.72,cv=document.createElement('canvas');cv.width=w*4;cv.height=w*3;const c=cv.getContext('2d');let n=0;
  const pic=()=>{for(let i=0;i<8;i++)g.render(.016);c.drawImage(view,(view.width-s)/2,(view.height-s)/2,s,s,n%4*w,(n/4|0)*w,w,w);n++};
  const look=q=>{const d=q.clone().sub(P.eye());P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))};
  const stand=(x,z)=>P.teleport(V(x,g.world.groundAt(x,z)+.05,z));
  const t=life.traffic.find(a=>a.id==='compact');
  for(let k=0;k<4;k++){const q=t.mesh.position.clone().addScaledVector(t.dir,14);stand(q.x,q.z);step(.5);for(let i=0;i<8&&t.speed>.2;i++)step(.5);if(t.speed<=.2)break}
  const used=new Set(),alive=()=>[...g.actors.list].filter(a=>used.has(a)).length;
  for(let i=0;i<6;i++){
   t.cabin.change(i);t.stop=6;const q=t.mesh.localToWorld(V(1.5,0,.75));stand(q.x,q.z);look(t.mesh.localToWorld(V(.37,1.08,-.02)));step(.15);pic();
   const ok=H.drag(t),r=H.runner;used.add(r.actor);const at=r.actor.root.position.clone();
   const b=at.clone().addScaledVector(r.dir,1.7);stand(b.x,b.z);look(at.clone().add(V(0,.95,0)));step(.35);look(r.actor.root.position.clone().add(V(0,.95,0)));step(.03);pic();
   o.pairs.push([i,ok,t.cabin.who,r.who,r.actor.root.visible,t.cabin.head.visible,alive()]);
   g.bus.emit('reset',{});step(.05)
  }
  // and a real one: taken, so the slot comes back with somebody else
  t.cabin.change(4);t.stop=6;const q=t.mesh.localToWorld(V(1.75,0,.3));stand(q.x,q.z);step(.2);o.drag=H.drag(t);step(2);o.next=t.cabin.who;o.out=t.cabin.out;o.mine=g.vehicles.mine?.id;
  return {image:cv.toDataURL('image/jpeg',.92).split(',')[1],errors:g.errors,...o}
 });
 if(image){fs.mkdirSync('shots/veh-019',{recursive:true});fs.writeFileSync('shots/veh-019/pairs.jpg',Buffer.from(image,'base64'))}
 console.log(JSON.stringify(r));
 assert.deepEqual(r.errors,[]);r.pairs.forEach(([i,ok,who,run,seen,seat,extra])=>{assert.ok(ok&&who===i&&run===i&&seen&&!seat,'pair '+i);assert.equal(extra,1,'one actor for all cars')});
 assert.ok(r.drag&&r.next===1&&!r.out);assert.equal(r.mine,'street-compact')
}finally{await close()}
