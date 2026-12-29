// The army truck and the carrier on the steepest city street: up from a standstill, held on the brake, turned at the end, down again.
// node tools/gpu.mjs tools/test-military-hill.mjs   -> shots/veh-020/hill.jpg
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'milhill',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,...r}=await p.evaluate(async()=>{
  const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),S=g.vehicles,P=g.player,I=g.input,o={runs:[]};if(g.errors.length)return {errors:g.errors};
  P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);for(const e of [...g.ai.enemies])e.actor?.root&&(e.actor.root.visible=false);g.ai.enemies.length=0;
  const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q};
  const w=640,view=g.renderer.domElement,h=Math.round(w*view.height/view.width),cv=document.createElement('canvas');cv.width=w*3;cv.height=h*2;const c=cv.getContext('2d');let n=0;
  const pic=()=>{for(let i=0;i<8;i++)g.render(.016);c.drawImage(view,n%3*w,(n/3|0)*h,w,h);n++};
  // steepest nearly straight 60 m of any traffic lane
  let best=null;for(const a of g.city.life.traffic){const R=a.road;if(!R?.pts)continue;const m=Math.round(60/R.step);
   for(let i=0;i+m<R.pts.length;i+=2){const A=R.pts[i],B=R.pts[i+m],L=Math.hypot(A.x-B.x,A.z-B.z);if(L<57)continue;const f=(g.world.groundAt(B.x,B.z)-g.world.groundAt(A.x,A.z))/L;if(!best||Math.abs(f)>Math.abs(best.f))best={f,L,A:f>0?A:B,B:f>0?B:A,label:a.id}}}
  const {A,B,L}=best;o.hill=[best.label,+(Math.abs(best.f)*100).toFixed(1)];const d=V(B.x-A.x,0,B.z-A.z).normalize();
  for(const a of g.city.life.traffic){a.stop=1e9;if(a.mesh.position.distanceTo(V(A.x,a.mesh.position.y,A.z))<90)a.mesh.position.y-=60}
  for(const kind of ['shuttle','apc']){
   const r={kind};o.runs.push(r);const x=A.x+d.x*5,z=A.z+d.z*5;P.teleport(V(x-d.z*4,g.world.groundAt(x-d.z*4,z+d.x*4)+.05,z+d.x*4));
   const k=S.adopt({id:'hill-'+kind,paint:kind,label:kind,taken:false,pos:V(x,g.world.groundAt(x,z),z),yaw:Math.atan2(-d.x,-d.z)});step(1);
   const s0=k.body.pos.clone();step(2);r.parked=+k.body.pos.distanceTo(s0).toFixed(3);S.driver.enter(k);step(.3);r.in=S.mine===k;
   I.set('forward',true);let bad=1,air=0;for(let i=0;i<20;i++){step(.25);bad=Math.min(bad,k.body.U.y);air+=k.body.grounded<3;if(i===9)pic()}r.up=+k.body.pos.distanceTo(s0).toFixed(1);r.kmh=Math.round(k.body.speed*3.6);r.climb=+(k.body.pos.y-s0.y).toFixed(1);
   I.set('forward',false);I.set('back',true);let t=0;const b0=k.body.pos.clone();while(k.body.fwd>.4&&t<8){step(.1);t+=.1}I.set('back',false);r.brake=[+t.toFixed(1),+k.body.pos.distanceTo(b0).toFixed(1)];
   I.set('jump',true);step(.6);const h0=k.body.pos.clone();step(3);r.hold=+k.body.pos.distanceTo(h0).toFixed(3);I.set('jump',false);
   S.driver.leave({force:true});step(.3);const q=k.body.world(V(-6,0,-6),V());P.teleport(V(q.x,g.world.groundAt(q.x,q.z)+.05,q.z));const e=k.body.pos.clone().sub(P.eye());P.yaw=Math.atan2(-e.x,-e.z);P.pitch=Math.atan2(e.y,Math.hypot(e.x,e.z));step(.1);pic();
   // turning circle on a flat out-of-the-way pose is not staged: full lock, walking speed, here
   S.driver.enter(k);step(.2);const y0=k.body.yaw;I.set('left',true);I.set('back',true);step(3);I.set('left',false);I.set('back',false);r.turn=+Math.abs(Math.atan2(Math.sin(k.body.yaw-y0),Math.cos(k.body.yaw-y0))).toFixed(2);
   r.level=+Math.min(bad,k.body.U.y).toFixed(3);r.air=air;r.hull=Math.round(k.health);pic();S.driver.leave({force:true});k.view.root.removeFromParent();S.cars.splice(S.cars.indexOf(k),1)
  }
  return {image:cv.toDataURL('image/jpeg',.92).split(',')[1],errors:g.errors,...o}
 });
 if(image)fs.writeFileSync('shots/veh-020/hill.jpg',Buffer.from(image,'base64'));
 console.log(JSON.stringify(r));assert.deepEqual(r.errors,[]);
 for(const q of r.runs)assert.ok(q.in&&q.parked<.1&&q.up>15&&q.hold<.15&&q.level>.9&&q.turn>.1,q.kind)
}finally{await close()}
