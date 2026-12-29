// Lights, traffic lamps and coasting in the real city at night. node tools/gpu.mjs tools/test-night-drive.mjs
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'night',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,...r}=await p.evaluate(async()=>{
  const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),S=g.vehicles,P=g.player,I=g.input,o={events:[]},ground=(x,z)=>g.world.groundAt(x,z);if(g.errors.length)return{errors:g.errors};
  const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q};
  const w=640,view=g.renderer.domElement,h=Math.round(w*view.height/view.width),cv=document.createElement('canvas');cv.width=w*3;cv.height=h*5;const c=cv.getContext('2d');let shot=0;
  const pic=()=>{for(let i=0;i<8;i++)g.render(.016);c.drawImage(view,shot%3*w,(shot/3|0)*h,w,h);shot++};
  const look=q=>{const d=q.clone().sub(P.eye());P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))};
  const tap=a=>{I.set(a,true);step(.05);I.set(a,false);step(.1)};
  const hour=v=>{const q=g.city.weather;q.advance((v-q.hour+24)%24);step(2);return +g.city.weather.daylight.toFixed(2)};
  for(const n of ['lights','ignition'])g.bus.on('vehicle:'+n,e=>o.events.push([n,e.mode??e.on,e.lit??null]));
  P.godMode=true;step(.2);for(const e of [...g.ai.enemies])e.actor?.root&&(e.actor.root.visible=false);g.ai.enemies.length=0;
  const beam=()=>g.scene.getObjectByName('Campaign dipped headlights').intensity;
  // ---- his own lights
  const lane=g.world.uptown.lanes[0],[ax,az]=lane.points[1],[bx,bz]=lane.points[2],k=S.adopt({id:'night',paint:'sedan',pos:V(ax,ground(ax,az)+.7,az),yaw:Math.atan2(ax-bx,az-bz)});
  o.noon=hour(12);P.teleport(k.body.world(V(-1.6,0,.3),V()));step(.3);S.driver.enter(k);step(.3);o.day=[S.lights(k),beam()];
  o.night=hour(23);o.auto=[S.lights(k),+beam().toFixed(0)];pic();
  tap('torch');o.dark=[S.lights(k),beam(),k.lamps.mesh.visible];pic();I.set('back',true);k.body.vel.addScaledVector(k.body.B,-6);step(.1);o.darkBrake=S.lights(k).brake;I.set('back',false);
  tap('torch');k.body.vel.addScaledVector(k.body.B,-7);I.set('back',true);step(.1);o.brake=S.lights(k).brake;I.set('back',false);step(1);
  const cam=new T.PerspectiveCamera(40,view.width/view.height,.05,300),from=(e,t)=>{const a=k.view.root.localToWorld(V(...e)),b=k.view.root.localToWorld(V(...t));const s=P.cam;S.driver.leave({force:true});k.running=true;step(.1);P.teleport(a.setY(a.y-1));look(b);step(.05);pic();k.running=false;(o.back??=[]).push([S.driver.enter(k),P.mode,+k.body.speed.toFixed(1),+k.body.U.y.toFixed(2),k.burning,!!S.driver.car]);step(.2)};
  from([2.6,1,-6.5],[0,.2,-1]);from([-2.4,1,6.5],[0,.2,1]);
  S.driver.leave({force:true});step(.2);o.parked=[S.lights(k).lit,k.lamps.mesh.visible];
  // Time the installed signal loop once per tick. Injecting a fallback
  // would hide a missing hookup, and used to report zero on a real build.
  const life=g.city.life,civ=life.traffic.filter(a=>a.i>1);
  if(!civ.length||civ.some(a=>!a.lamps))throw Error('Missing civilian lamps');
  o.wired=true;let ms=0,n=0,start=0;
  const first=civ[0].lamps,last=civ.at(-1).lamps,begin=first.sync,end=last.sync;
  first.sync=function(...args){start=performance.now();return begin.apply(this,args)};
  last.sync=function(...args){const result=end.apply(this,args);ms+=performance.now()-start;n++;return result};
  o.turns={};for(const a of civ){const [x,,z]=[a.mesh.position.x,0,a.mesh.position.z];o.turns[a.id]=[0,0,0]}
  for(let i=0;i<180;i++){step(.5);for(const a of civ){const q=o.turns[a.id];if(a.lamps.turn>0)q[0]++;if(a.lamps.turn<0)q[1]++;if(a.lamps.braking)q[2]++}}
  first.sync=begin;last.sync=end;o.ticks=n;o.cost=+(ms/n).toFixed(3);o.head=civ[0].lamps.level[0];
  for(const id of ['saloon','taxi','compact'])for(const [x,z] of [[2.2,7],[-2,-6]]){const a=civ.find(q=>q.id===id),m=a.mesh;for(let i=0;i<3;i++){a.stop=9;const e=m.localToWorld(V(x,0,z));P.teleport(e.setY(ground(e.x,e.z)+.04));look(m.localToWorld(V(0,.7,z>0?3:-1)));step(.4)}pic()}
  o.column=life.traffic.slice(0,2).map(a=>a.lamps.level[0]);
  for(const a of life.traffic.slice(0,2)){
   a.stop=8;step(.3);const m=a.mesh,e=m.localToWorld(V(3.6,0,9));
   P.teleport(e.setY(ground(e.x,e.z)+.04));look(m.localToWorld(V(0,1.2,2)));step(.4);pic()
  }
  // ---- engine off: the steepest straight 60 m of any lane, downhill
  let best=null;for(const l of g.world.uptown.lanes)for(let i=1;i<l.points.length;i++){const [a,b]=l.points[i-1],[c2,d]=l.points[i],L=Math.hypot(c2-a,d-b);if(L<45)continue;const f=(ground(a,b)-ground(c2,d))/L;for(const s of [1,-1])if(!best||f*s>best.f)best={f:f*s,L,label:l.label,a:s>0?[a,b]:[c2,d],b:s>0?[c2,d]:[a,b]}}
  {const {a,b,L}=best,at=t=>[a[0]+(b[0]-a[0])*t/L,a[1]+(b[1]-a[1])*t/L],[x,z]=at(6);o.hill=[best.label,+(best.f*100).toFixed(1)];
   for(const q of life.traffic)q.stop=99;const r=S.adopt({id:'roll',paint:'taxi',pos:V(x,ground(x,z)+.7,z),yaw:Math.atan2(a[0]-b[0],a[1]-b[1])}),B=r.body;P.teleport(B.world(V(-1.6,0,.3),V()));step(.5);o.enter=[S.driver.enter(r),P.mode,P.carrying??null,r.body.speed,B.U.y];step(.6);
   tap('place');o.off=[r.off,r.running,S.hum(r)];const p0=B.pos.clone();step(1);o.held=+B.pos.distanceTo(p0).toFixed(2);I.set('forward',true);step(2.5);I.set('forward',false);const v1=B.fwd;step(3);o.roll=[+v1.toFixed(1),+B.fwd.toFixed(1),+B.pos.distanceTo(p0).toFixed(1),+S.hum(r).toFixed(1)];o.quiet=r.voice?.rpm;pic();
   I.set('back',true);step(2);I.set('back',false);o.stopped=+B.speed.toFixed(2);tap('place');o.on=[r.off,r.running];step(1);I.set('forward',true);step(1.5);I.set('forward',false);o.pull=+B.fwd.toFixed(1);
   I.set('back',true);step(2.2);I.set('back',false);tap('place');S.driver.leave({force:true});step(.2);o.left=[r.off,r.running];step(.5);P.teleport(B.world(V(-1.6,0,.3),V()));step(.5);o.again=[S.driver.enter(r),r.running];step(.8);I.set('forward',true);step(1.5);I.set('forward',false);o.pull2=+B.fwd.toFixed(1);S.damage(r,9999,'player');step(.3);o.wreck=[r.wreck,r.off,S.ignition(r)]}
  o.errors=g.errors;return{image:cv.toDataURL('image/jpeg',.92).split(',')[1],...o}
 });
 if(image){fs.mkdirSync('shots/night',{recursive:true});fs.writeFileSync('shots/night/sheet.jpg',Buffer.from(image,'base64'))}
 console.log(JSON.stringify(r));assert.deepEqual(r.errors,[]);
 assert.equal(r.day[0].lit,0);assert.equal(r.day[1],0);assert.ok(r.auto[0].lit>.9&&r.auto[1]>100);
 assert.deepEqual(r.dark,[{mode:'blackout',lit:0,head:0,brake:0,back:0},0,false]);assert.equal(r.darkBrake,0);assert.equal(r.brake,1);assert.deepEqual(r.parked,[0,false]);
 assert.equal(r.head,1);assert.deepEqual(r.column,[1,1]);assert.ok(r.ticks>=180&&r.cost<.3);const all=Object.values(r.turns);assert.ok(all.some(q=>q[0])&&all.some(q=>q[1]),'somebody turned both ways');assert.ok(all.every(q=>q[0]+q[1]<90),'nobody indicates half the time');
 assert.deepEqual(r.off,[true,false,0]);assert.ok(r.held<.3&&r.roll[1]>1.5&&r.roll[3]<9&&r.stopped<.4);assert.deepEqual(r.on,[false,true]);assert.ok(r.pull>2&&r.pull2>2);assert.deepEqual(r.left,[false,false]);assert.deepEqual(r.again,[true,true]);assert.deepEqual(r.wreck,[true,false,false]);
}finally{await close()}
