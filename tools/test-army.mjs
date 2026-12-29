// The downloaded carrier and army truck in the city: convoy near and far, a shot at the crew and at a lamp, taken and driven, parked at the baths.
// node tools/gpu.mjs tools/test-army.mjs   -> shots/army-live.jpg
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'army',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,...r}=await p.evaluate(async()=>{
  const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),S=g.vehicles,P=g.player,I=g.input,o={},gy=(x,z)=>g.world.groundAt(x,z);if(g.errors.length)return{errors:g.errors};
  const A=await import('./src/vehicles/army.js');o.loaded=[!!A.army('apc'),!!A.army('truck')];
  const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q};
  const w=800,view=g.renderer.domElement,h=Math.round(w*view.height/view.width),cv=document.createElement('canvas');cv.width=w*3;cv.height=h*4;const c=cv.getContext('2d');let n=0;
  const pic=()=>{for(let i=0;i<6;i++)g.render(.016);c.drawImage(view,n%3*w,(n/3|0)*h,w,h);n++};
  const look=q=>{const d=q.clone().sub(P.eye());P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))};
  P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03); // drawn frames first: the weapon shaders warm up in them
  for(const e of [...g.ai.enemies])e.actor?.root&&(e.actor.root.visible=false);
  const q=g.city.weather;q.advance((11-q.hour+24)%24);step(2);
  const all=g.city.life.traffic,[apc,truck]=all;
  const stand=(a,x,z,y=1.2)=>{const e=a.mesh.localToWorld(V(x,0,z));P.teleport(e.setY(gy(e.x,e.z)+.04));look(a.mesh.localToWorld(V(0,y,0)))};
  const show=(a,x,z,y)=>{a.stop=60;stand(a,x,z,y);step(.5);stand(a,x,z,y);step(1/60);pic()};
  o.half=[apc.half,apc.width,truck.half,truck.width];
  show(apc,4.2,7.5);o.near=apc.mesh.geometry===A.carrier().near.hull;show(truck,4.2,7.2,1.5);show(truck,-3.4,-8.6,1.7);
  o.gap=+(apc.mesh.position.distanceTo(truck.mesh.position)-apc.half-truck.half).toFixed(2);
  show(apc,5,60);o.far=apc.mesh.geometry===A.carrier().far.hull;
  // bullets: gunner, driver of the truck through his window, right headlight
  {const turret=apc.mesh.getObjectByName('Boulevard turret');stand(apc,3,10);step(.2);g.scene.updateMatrixWorld(true);
   const hit=(from,to)=>S.raycast(from,to.clone().sub(from).normalize(),40);
   const gun=turret.children.find(m=>m.userData.seat===1).localToWorld(V(0,.63,0)),hG=hit(gun.clone().add(V(0,1.2,0)).add(apc.mesh.localToWorld(V(1,0,6)).sub(apc.mesh.position)),gun);o.gunner=hG&&+hG.point.distanceTo(gun).toFixed(2);
   const l=A.lamps('apc').find(v=>v.role==='head'&&v.x>0),L=apc.mesh.localToWorld(V(l.x,l.y,l.z)),hL=hit(apc.mesh.localToWorld(V(l.x,l.y,l.z+4)),L);o.lens=hL?apc.lamps.at(apc.mesh.worldToLocal(hL.point.clone())):-1}
  // take the truck: outside, seat, driving
  {const pos=truck.mesh.localToWorld(V(-4.2,.7,-2)),yaw=Math.atan2(-truck.dir.x,-truck.dir.z); // beside the one in traffic
   const k=S.adopt({id:'army-test',paint:'shuttle',label:'Army truck',taken:true,pos,yaw});step(.6);
   const e=k.view.root.localToWorld(V(-4.4,0,-7.4));P.teleport(e.setY(gy(e.x,e.z)+.04));look(k.view.root.localToWorld(V(0,.7,0)));step(1/60);o.outside=k.view.out.all.visible;pic();
   P.teleport(k.body.world(V(-2.4,0,-1),V()));step(.3);o.enter=S.driver.enter(k);step(.6);const y=()=>Math.atan2(k.body.B.x,k.body.B.z);P.yaw=y();P.pitch=-.12;step(1/60);o.seat=!k.view.out.all.visible;pic();
   I.set('forward',true);step(1.5);I.set('forward',false);o.kmh=Math.round(k.body.fwd*3.6);I.set('jump',true);step(1.5);I.set('jump',false);S.driver.leave({force:true});step(.3);o.back=k.view.out.all.visible}
  // parked: the square, the north gate, the street above the stairs
  for(const [x,z,ry,dx,dz,top] of [[-10.95,3.93,.08,-4.2,8,1.2],[-10.95,3.93,.08,3.2,-8,1.2],[-13.9,-61.5,.05,-4,8,1.5],[-13.9,-61.5,.05,3.6,-8,1.5]]){
   const s=Math.sin(ry),k=Math.cos(ry),X=x+dx*k+dz*s,Z=z-dx*s+dz*k;P.teleport(V(X,gy(X,Z)+.04,Z));look(V(x,gy(x,z)+top,z));step(.4);look(V(x,gy(x,z)+top,z));step(1/60);pic()}
  q.advance((23-q.hour+24)%24);step(1);show(apc,2.6,9);
  o.calls=g.renderer.info.render.calls;o.scans=g.world.scans.sets.filter(s=>/^army_/.test(s.g.id)).map(s=>[s.g.id,s.g.items.length]);
  return{image:cv.toDataURL('image/jpeg',.92).split(',')[1],errors:g.errors,...o}
 });
 if(image){fs.mkdirSync('shots',{recursive:true});fs.writeFileSync('shots/army-live.jpg',Buffer.from(image,'base64'))}console.log(JSON.stringify(r));
 assert.deepEqual(r.errors,[]);assert.deepEqual(r.loaded,[true,true]);assert.ok(r.near&&r.far);assert.ok(r.gap>5);assert.ok(r.gunner<.4);assert.equal(r.lens,1);assert.ok(r.outside&&r.enter&&r.seat&&r.back&&r.kmh>5)
}finally{await close()}
