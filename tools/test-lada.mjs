// The scanned saloon and taxi in the city: traffic near and far, a shot-out lamp, taken and driven, at night.
// node tools/gpu.mjs tools/test-lada.mjs   -> shots/lada-live.jpg
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'lada',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,...r}=await p.evaluate(async()=>{
  const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),S=g.vehicles,P=g.player,I=g.input,o={},gy=(x,z)=>g.world.groundAt(x,z);if(g.errors.length)return{errors:g.errors};
  const {scan}=await import('./src/vehicles/scans.js');o.loaded=!!scan('lada');
  const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q};
  const w=800,view=g.renderer.domElement,h=Math.round(w*view.height/view.width),cv=document.createElement('canvas');cv.width=w*3;cv.height=h*3;const c=cv.getContext('2d');let n=0;
  const pic=()=>{for(let i=0;i<6;i++)g.render(.016);c.drawImage(view,n%3*w,(n/3|0)*h,w,h);n++};
  const look=q=>{const d=q.clone().sub(P.eye());P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))};
  P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03); // drawn frames first: the weapon shaders warm up in them
  for(const e of [...g.ai.enemies])e.actor?.root&&(e.actor.root.visible=false);g.ai.enemies.length=0;
  const q=g.city.weather;q.advance((11-q.hour+24)%24);step(2);
  const T_=g.city.life.traffic,car=id=>T_.find(a=>a.id===id),stand=(a,x,z,y=.7)=>{const e=a.mesh.localToWorld(V(x,0,z));P.teleport(e.setY(gy(e.x,e.z)+.04));look(a.mesh.localToWorld(V(0,y,0)))};
  for(const [id,x,z] of [['saloon',2.6,4.4],['taxi',2.8,-4.6]]){const a=car(id);a.stop=60;stand(a,x,z);step(.6);stand(a,x,z);step(1/60);o[id]=[a.mesh.geometry.userData.scan,a.cabin.near,a.cabin.head.visible];pic()}
  // beyond the near view
  {const a=car('saloon');a.stop=60;stand(a,4,34);step(.4);stand(a,4,34);step(1/60);o.far=a.cabin.near;pic()}
  // a shot at the left headlight from in front
  {const a=car('saloon'),l=a.mesh.geometry.userData.lamps.find(v=>v.role==='head'&&v.x>0),from=a.mesh.localToWorld(V(l.x,l.y,l.z+4)),to=a.mesh.localToWorld(V(l.x,l.y,l.z)),hit=S.raycast(from,to.clone().sub(from).normalize(),20);
   o.ray=hit&&+hit.distance.toFixed(2);o.lens=hit?a.lamps.at(a.mesh.worldToLocal(hit.point.clone())):-1}
  // take it and drive
  {const a=car('saloon');stand(a,2.2,.2);step(.1);const k=S.adopt({id:'lada-test',paint:'sedan',color:0x596c75,pos:a.mesh.position.clone().add(V(0,.7,0)),yaw:Math.atan2(-a.dir.x,-a.dir.z)});
   a.mesh.visible=false;P.teleport(k.body.world(V(-2,0,.3),V()));step(.5);const e=k.view.root.localToWorld(V(-3.4,0,-4.6));P.teleport(e.setY(gy(e.x,e.z)+.04));look(k.view.root.localToWorld(V(0,.1,0)));step(1/60);pic();
   P.teleport(k.body.world(V(-2,0,.3),V()));step(.3);o.enter=S.driver.enter(k);step(.6);const yaw=()=>Math.atan2(k.body.B.x,k.body.B.z);P.yaw=yaw();P.pitch=-.12;step(1/60);pic();
   I.set('forward',true);step(1.2);I.set('forward',false);o.kmh=Math.round(k.body.fwd*3.6);P.yaw=yaw()-1;P.pitch=-.2;step(1/60);pic();
   I.set('jump',true);step(1);I.set('jump',false);S.driver.leave({force:true});step(.2);
   q.advance((23-q.hour+24)%24);step(1);const f=k.view.root.localToWorld(V(-2.4,0,-5.2));P.teleport(f.setY(gy(f.x,f.z)+.04));look(k.view.root.localToWorld(V(0,.1,0)));step(1/60);k.lamps.set({head:1,rear:.28});pic()}
  {const a=car('taxi');a.stop=60;stand(a,2,-5);step(.4);stand(a,2,-5);step(1/60);pic();stand(a,2,5);step(.2);stand(a,2,5);step(1/60);pic()}
  o.calls=g.renderer.info.render.calls;o.textures=g.renderer.info.memory.textures;
  return{image:cv.toDataURL('image/jpeg',.92).split(',')[1],errors:g.errors,...o}
 });
 if(image){fs.mkdirSync('shots',{recursive:true});fs.writeFileSync('shots/lada-live.jpg',Buffer.from(image,'base64'))}console.log(JSON.stringify(r));
 assert.deepEqual(r.errors,[]);assert.ok(r.loaded);assert.deepEqual(r.saloon,['lada',true,true]);assert.deepEqual(r.taxi,['lada',true,true]);assert.equal(r.far,false);assert.equal(r.lens,1);assert.ok(r.enter&&r.kmh>5)
}finally{await close()}
