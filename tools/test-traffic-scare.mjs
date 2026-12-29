// Civilian drivers near real gunfire in the city: stop short, wait, go on. Cost of the traffic loop with and without a fight.
// node tools/gpu.mjs tools/test-traffic-scare.mjs   -> shots/veh-030/live.jpg
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'scare',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,...r}=await p.evaluate(()=>{
  const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),P=g.player,o={runs:{}},gy=(x,z)=>g.world.groundAt(x,z);if(g.errors.length)return{errors:g.errors};
  const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q};
  const w=720,view=g.renderer.domElement,h=Math.round(w*view.height/view.width),cv=document.createElement('canvas');cv.width=w*3;cv.height=h*2;const c=cv.getContext('2d');let n=0;
  const pic=()=>{for(let i=0;i<8;i++)g.render(.016);c.drawImage(view,n%3*w,(n/3|0)*h,w,h);n++};
  const look=q=>{const d=q.clone().sub(P.eye());P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))};
  P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);for(const e of [...g.ai.enemies])e.actor?.root&&(e.actor.root.visible=false);g.ai.enemies.length=0;
  const L=g.city.life,q=g.city.weather;q.advance((13-q.hour+24)%24);step(1);let shots=0;g.bus.on('shot',()=>shots++);
  const cost=()=>{const t=performance.now();for(let i=0;i<120;i++)L.update(1/60);return +((performance.now()-t)/120).toFixed(3)};
  const overlap=(a,b)=>{const d=b.mesh.position.clone().sub(a.mesh.position);return Math.abs(d.y)<2.8&&a.dir.dot(b.dir)>.95&&Math.abs(d.dot(a.dir))<a.half+b.half-.1&&Math.abs(d.x*a.dir.z-d.z*a.dir.x)<a.width+b.width-.1};
  for(const id of ['taxi','compact']){
   const a=L.traffic.find(q=>q.id===id),r=a.road,s=o.runs[id]={},N=r.pts.length,top=Math.max(...r.pts.map(p=>p.v))*.95,need=Math.ceil(100/r.step);
   // a clear straight on his own route, with nobody else on it
   let i0=-1;for(let i=0;i<N&&i0<0;i+=5){let j=0;while(j<need&&r.pts[(i+j)%N].v>=top)j++;if(j===need&&L.traffic.every(b=>b===a||b.mesh.position.distanceTo(r.pts[(i+need/2|0)%N])>90))i0=i}
   s.straight=i0>=0;if(i0<0)continue;
   a.s=i0*r.step;a.shift=0;a.stop=0;a.speed=8;const at=d=>r.pts[Math.floor((i0*r.step+d)/r.step)%N],fight=at(78).clone(),dir=at(50).clone().sub(at(45)).setY(0).normalize(),side=V(dir.z,0,-dir.x);
   const e=at(34).clone().addScaledVector(side,-7);P.teleport(e.setY(gy(e.x,e.z)+.04));look(at(26).clone().setY(at(26).y+1));step(.6);s.before=+a.speed.toFixed(1);
   const muzzle=fight.clone().addScaledVector(side,6);muzzle.y=gy(muzzle.x,muzzle.z)+1.5;let bad=0;
   for(let i=0;i<30;i++){g.weapons.enemyFire(muzzle.clone(),dir.clone().setY(.5).normalize(),{type:'ak',damage:0});step(.35);for(const x of L.traffic)for(const y of L.traffic)if(x!==y&&overlap(x,y))bad++}
   s.wait=[+a.speed.toFixed(2),!!a.held,+Math.hypot(a.mesh.position.x-muzzle.x,a.mesh.position.z-muzzle.z).toFixed(1)];look(a.mesh.position.clone().setY(a.mesh.position.y+.9));step(1/60);pic();if(id==='taxi')o.fightCost=cost();
   look(fight.clone().setY(fight.y+1));step(1/60);pic();
   let t=0;while((a.speed<3||a.held)&&t<25){step(.25);t+=.25}s.gone=[+t.toFixed(1),+a.speed.toFixed(1)];look(a.mesh.position.clone().setY(a.mesh.position.y+.9));step(1/60);pic();s.overlaps=bad;s.hull=a.health===a.max
  }
  step(12);o.calmCost=cost();o.shots=shots;o.held=L.traffic.filter(a=>a.held).length;
  return{image:cv.toDataURL('image/jpeg',.92).split(',')[1],errors:g.errors,...o}
 });
 if(image){fs.mkdirSync('shots/veh-030',{recursive:true});fs.writeFileSync('shots/veh-030/live.jpg',Buffer.from(image,'base64'))}console.log(JSON.stringify(r));
 assert.deepEqual(r.errors,[]);assert.ok(r.shots>=30);assert.equal(r.held,0);
 for(const [k,s] of Object.entries(r.runs)){assert.ok(s.straight,k);assert.ok(s.before>5,k);assert.ok(s.wait[0]<.05&&s.wait[1]&&s.wait[2]>=21,k+' waits '+s.wait);assert.ok(s.gone[0]<20&&s.gone[1]>=3,k+' goes on');assert.equal(s.overlaps,0);assert.ok(s.hull,k)}
}finally{await close()}
