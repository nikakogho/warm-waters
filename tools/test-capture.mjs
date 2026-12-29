// Taking the army truck and the carrier in the real city, and driving them. Crew removed and vehicle stopped by staging.
// node tools/gpu.mjs tools/test-capture.mjs   -> shots/veh-020/live.jpg
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'capture',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,...r}=await p.evaluate(async()=>{
  const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),S=g.vehicles,P=g.player,I=g.input,o={runs:[]};if(g.errors.length)return {errors:g.errors};
  const H=g.city.hijack,life=g.city.life,was=H.eligible;P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);
  for(const e of [...g.ai.enemies])e.actor?.root&&(e.actor.root.visible=false);g.ai.enemies.length=0;
  const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q};
  const w=640,view=g.renderer.domElement,h=Math.round(w*view.height/view.width),cv=document.createElement('canvas');cv.width=w*4;cv.height=h*2;const c=cv.getContext('2d');let n=0;
  const pic=()=>{for(let i=0;i<8;i++)g.render(.016);c.drawImage(view,n%4*w,(n/4|0)*h,w,h);n++};
  const look=q=>{const d=q.clone().sub(P.eye());P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))};
  const stand=(x,z)=>P.teleport(V(x,g.world.groundAt(x,z)+.05,z));
  for(const id of ['boulevard-truck','boulevard-apc']){
   const t=life.traffic.find(a=>a.id===id),r={id};o.runs.push(r);
   H.eligible=was;const near=H.door(t);stand(near.x,near.z);t.crew.destroy('player');for(let i=0;i<20&&t.speed>.2;i++)step(.5);step(1);r.stopped=t.speed;r.hp=[t.health,t.max];
   const d=H.door(t);stand(d.x,d.z);look(t.mesh.localToWorld(V(0,1.6,1)));step(.2);r.closed=/take the/i.test(P.promptText||'');
   H.eligible=()=>true;step(.2);r.prompt=P.promptText;
   const back=t.mesh.localToWorld(V(6.5,0,5));stand(back.x,back.z);look(t.mesh.localToWorld(V(0,1.2,0)));step(.1);pic();
   stand(d.x,d.z);look(t.mesh.localToWorld(V(0,1.6,1)));step(.2);const at=t.mesh.position.clone(),fw=V(0,0,1).transformDirection(t.mesh.matrixWorld);
   // the city's part, at once in the event: take the record off the road
   const real=life.traffic.indexOf(t),gone=e=>{if(e.from!==t.id)return;t.mesh.position.y-=60;t.mesh.updateMatrixWorld(true);life.traffic.splice(real,1)};g.bus.on('vehicle:seized',gone);
   I.set('interact',true);step(1.0);I.set('interact',false);const k=S.mine;r.car=k?.id;r.driving=S.driver.car===k;
   step(.6);if(!k)continue;const f=V(0,0,-1).applyQuaternion(k.body.q);r.turned=+f.dot(fw).toFixed(3);r.moved=+k.body.pos.distanceTo(at).toFixed(2);r.up=+k.body.U.y.toFixed(3);r.grounded=k.body.grounded;
   I.set('forward',true);let top=0;for(let i=0;i<8;i++){step(.5);top=Math.max(top,k.body.speed);if(i===4){pic()}}I.set('forward',false);r.kmh=Math.round(top*3.6);r.drove=+k.body.pos.distanceTo(at).toFixed(1);r.hull=Math.round(k.health);
   I.set('jump',true);step(3);I.set('jump',false);r.halt=+k.body.speed.toFixed(2);r.lean=+k.body.U.y.toFixed(3);
   P.pitch=-.45;step(.1);pic();S.driver.leave({force:true});step(.4);r.out=!S.driver.car&&!S.inside(P.pos,k,0);r.side=+P.pos.distanceTo(k.body.pos).toFixed(1);
   const s=k.body.world(V(-5.5,0,-6),V());stand(s.x,s.z);look(k.body.pos.clone().add(V(0,.6,0)));step(.2);pic();
   life.traffic.splice(real,0,t)
  }
  const snap=JSON.parse(JSON.stringify(H.snapshot()));o.saved=snap.cars.map(c=>c.id);H.restore(null);g.bus.emit('reset',{});o.gone=S.cars.filter(k=>k.m.taken).length;H.restore(snap);g.bus.emit('reset',{});step(.5);
  o.back=S.cars.filter(k=>k.m.taken).map(k=>[k.id,+k.body.pos.distanceTo(V(...snap.cars.find(c=>c.id===k.id).at)).toFixed(2)]);
  return {image:cv.toDataURL('image/jpeg',.92).split(',')[1],errors:g.errors,...o}
 });
 if(image){fs.mkdirSync('shots/veh-020',{recursive:true});fs.writeFileSync('shots/veh-020/live.jpg',Buffer.from(image,'base64'))}
 console.log(JSON.stringify(r));assert.deepEqual(r.errors,[]);
 for(const q of r.runs){assert.ok(!q.closed&&/take the/i.test(q.prompt)&&q.driving,q.id);assert.ok(q.turned>.99&&q.moved<1&&q.up>.95&&q.grounded===4,q.id+' stands');assert.ok(q.kmh>12&&q.drove>5&&q.halt<.5&&q.lean>.95&&q.out,q.id+' drives')}
 assert.equal(r.gone,0);assert.deepEqual(r.saved,['seized-boulevard-truck','seized-boulevard-apc']);assert.ok(r.back.length===2&&r.back.every(b=>b[1]<.5))
}finally{await close()}
