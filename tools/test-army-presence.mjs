// The occupation from behind the wheel, in the real city: an occupied drive meets checkpoints, vehicles, soldiers and flags; an ordinary
// calm driver is let through; who drives through the arm is reported; a freed district changes only out of sight, and a saved game keeps it.
// node tools/gpu.mjs tools/test-army-presence.mjs      Pictures: shots/army/street-*.jpg
import {open} from './lib/open.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'army',args:['--ww-hidden','--mute-audio']});
const ready=()=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
// the same helpers before and after loading
const tools=()=>{const g=__game,V=(...a)=>new g.THREE.Vector3(...a),P=g.player,u=g.world.uptown,I=g.input,army=g.city.army;
 const real=g.render,step=(t,d=1/30)=>{g.render=()=>{};g.step(t,d);g.render=real};
 const place=(road,s,off=5.4)=>{const [x,z]=u.along(road,s,off),[a,b]=u.along(road,s+6,off);P.teleport(V(x,g.world.groundAt(x,z)+.05,z));P.yaw=Math.atan2(-(a-x),-(b-z));P.pitch=.03};
 const see=(q,r,h=1.3)=>{const e=P.eye(),x=q.x-e.x,z=q.z-e.z,d=Math.hypot(x,z);return d<r&&(d<4||(x*-Math.sin(P.yaw)+z*-Math.cos(P.yaw))/d>.64)&&g.physics.lineOfSight(e,V(q.x,q.y+h,q.z))};
 // what somebody sees who is driven along the avenue at 12 m/s
 const drive=(road,from,to)=>{const got={soldiers:new Set,army:new Set,cars:new Set},who=new Set;place(road,from);step(3);
  for(let s=from;s<to;s+=3){place(road,s);step(.25);
   for(const e of g.ai.enemies)if(e.alive&&see(e.pos,130))got.soldiers.add(e.id);
   for(const a of g.city.life.traffic)if(!a.captured&&a.mesh.visible&&see(a.mesh.position,175,1.8))(a.i<2||a.army?got.army:got.cars).add(a.id),(a.i<2||a.army)&&who.add(a.id+' '+(a.wreck?'wreck':a.driverOut?'no driver':a.speed.toFixed(1))+' '+(a.district||''));
   for(const q of army.things())if(see(q,q.range,q.h))(got[q.kind]??=new Set).add(q.id)}
  return {...Object.fromEntries(Object.entries(got).map(([k,q])=>[k,q.size])),who:[...who]}};
 const cv=document.createElement('canvas');cv.width=1920;cv.height=1080;const c=cv.getContext('2d');
 const pics=()=>{[[0,1056],[0,1735],[0,2246],[1,322]].forEach(([r,s],i)=>{place(u.roads[r],s);step(5);g.step(1/60,1/60);for(let k=0;k<10;k++)g.render(1/60);c.drawImage(g.renderer.domElement,i%2*960,(i>>1)*540,960,540)});return cv.toDataURL('image/jpeg',.9).split(',')[1]};
 const solid=q=>{const y=q.y+1.1,X=Math.cos(q.yaw),Z=-Math.sin(q.yaw);return !!g.physics.raycast(V(q.x+X*3,y,q.z+Z*3),V(-X,0,-Z),3)};
 // no solid without its model: compares every switched part with what scans.js really put into its drawing lists
 const ghosts=()=>{g.render(1/60);const scan=u.army.scan,at={},out=[];let on=0,off=0;
  for(const s of scan.sets)for(const l of s.meshes){const m=l[0],a=m.instanceMatrix.array;if(m.visible)for(let i=0;i<m.count;i++)(at[s.g.id]??=[]).push([a[i*16+12],a[i*16+14]])}
  for(const q of [...u.army.gates,...u.army.vehicles])for(const p of q.parts){const live=g.physics.parts.get(p.id).on;live?on++:off++;
   const show=p.models.map(m=>!!at[m.id]?.some(([x,z])=>Math.abs(x-m.x)<.02&&Math.abs(z-m.z)<.02));
   if(live&&!show.every(Boolean))out.push('ghost '+p.id);const d=Math.max(...p.models.map(m=>Math.hypot(m.x-P.pos.x,m.z-P.pos.z)));if(!live&&show.every(Boolean)&&d<p.range-30)out.push('hollow '+p.id)}
  const known=new Set([...u.army.gates,...u.army.vehicles].flatMap(q=>q.parts.map(p=>p.id)));for(const id of g.physics.parts.keys())if(id.includes('door-army-')&&!known.has(id))out.push('unknown '+id);
  return {out,on,off}};
 return {ghosts,g,V,P,u,I,army,step,place,drive,pics,solid}};
try{await ready();await p.evaluate(`window.__tools=${tools}`);
const {image,...r}=await p.evaluate(async()=>{const g=__game;if(g.errors.length)return {errors:g.errors};
 for(let i=0;i<6;i++)g.step(.03,.03);for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);g.step(.65);g.story.hush();if(!g.weapons.holstered)g.input.tap('holster');
 g.city.weather.advance((13-g.city.weather.hour+24)%24);
 const {V,P,u,I,army,step,place,drive,pics,solid,ghosts}=__tools(),o={},S=g.vehicles,O=g.city.occupation,[main]=u.roads;P.godMode=true;step(1);
 o.image=pics();o.occupied=drive(main,1000,1700);
 o.solid=army.vehicles.filter(q=>{place(u.roads[q.route],q.s,-q.side*3);step(.5);return !solid(q)}).map(q=>q.id);
 const sweep=()=>[[0,300],[0,515],[0,1100],[0,1300],[0,1508],[0,1790],[0,2284],[0,2540],[1,360],[1,850]].map(([r,s])=>{place(u.roads[r],s);step(.6);return ghosts()});
 o.sweep=sweep();
 // a patrol vehicle is destroyed: its hulk is solid as long as it lies there, and gone with it
 {place(main,1300);for(let i=0;i<30&&!g.city.life.traffic.some(a=>a.army&&!a.away&&a.mesh.position.distanceTo(P.pos)<220);i++)step(1);const a=g.city.life.traffic.find(a=>a.army&&!a.away&&a.mesh.position.distanceTo(P.pos)<220),at=a.mesh.position;g.city.life.damageTraffic(a,9999,'player');for(let i=0;i<40&&!a.wreck;i++)step(.2);const lies=at.clone();
  const there=!!a.wreck&&!a.away;place(main,300);step(20,1/20);place(main,1300);step(1);
  o.hulk=[there,a.away||!a.wreck||at.distanceTo(lies)>5,!g.city.life.traffic.some(b=>b.away&&(b.mesh.visible||b.mesh.position.y>-9000)),ghosts().out];g.city.occupation.restore(null)}
 // a real car on real wheels, steered along the lane
 const run=(id,gate,from,speed)=>{const q=army.gates.find(a=>a.id===gate),road=u.roads[q.route],[x,z]=u.along(road,from,5.4),[a,b]=u.along(road,from+6,5.4);place(road,q.s-190,12.5);step(2.5);place(road,from,12.5);     // the guards come on duty out of sight
  for(const k of g.city.life.traffic){k.captured=true;k.mesh.position.set(1e6,-1e4,1e6)}     // the avenue to himself
  const car=S.adopt({id,paint:'sedan',label:'Saloon',taken:true,pos:V(x,g.world.groundAt(x,z)+.1,z),yaw:Math.atan2(-(a-x),-(b-z))});if(!S.driver.enter(car))throw Error('could not get in');step(1.5);
  const arm=q.arms[1],w={health:car.health,open:0,broken:false,alarmed:false,top:0};let s=from;
  for(let t=0;t<45&&s<q.s+22;t+=1/30){
   const B=car.body,best=[...Array(41)].map((_,i)=>s-2+i*.25).map(k=>{const [X,Z]=u.along(road,k,5.4);return [Math.hypot(X-B.pos.x,Z-B.pos.z),k]}).sort((m,n)=>m[0]-n[0])[0];s=best[1];
   const [X,Z]=u.along(road,s+9+speed*.4,5.4),f=B.world(V(0,0,-1),V()).sub(B.pos),e=Math.atan2(f.x*(Z-B.pos.z)-f.z*(X-B.pos.x),f.x*(X-B.pos.x)+f.z*(Z-B.pos.z)),v=Math.hypot(B.vel.x,B.vel.z);
   I.set('left',e<-.03);I.set('right',e>.03);I.set('forward',v<speed);I.set('back',v>speed+1.5);step(1/30);
   w.top=Math.max(w.top,v);if(Math.abs(s-q.s)<3)w.open=Math.max(w.open,arm.open);w.broken||=arm.broken>0;w.alarmed||=O.wanted;
   if(car.health<w.health-(w.hits?.at(-1)?.[1]??0)-.5)(w.hits??=[]).push([+(s-q.s).toFixed(1),+(w.health-car.health).toFixed(1),+(-(B.pos.x-q.x)*q.dz+(B.pos.z-q.z)*q.dx).toFixed(1)])
  }
  for(const k of ['left','right','forward','back'])I.set(k,false);w.passed=s>=q.s+20;w.hurt=+(w.health-car.health).toFixed(2);delete w.health;w.ai=[g.ai.alert,O.wanted,...[...army.placed.values()].map(e=>e.id+' '+e.state+' '+e.alive+' '+Math.round(e.pos.distanceTo(P.pos)))];w.guards=q.guards.filter(m=>army.placed.get(m.id)?.alive).length;w.top=+w.top.toFixed(1);
  I.set('jump',true);step(2.5);I.set('jump',false);S.driver.leave({force:true});for(const k of g.city.life.traffic)k.captured=false;step(.3);return w};
 o.calm=run('test-calm','parliament',1015,8.5);o.fast=run('test-fast','theatre',1690,17);
 // freed while he looks at it: nothing changes before his eyes
 g.city.occupation.restore(null);P.godMode=true;const q=army.gates.find(a=>a.id==='theatre');place(main,q.s-45);step(1);const free0=q.free;
 for(const k of ['mission:rustaveli','relay:1'])g.city.progression.award(k,{});step(3);
 o.watched=[free0,q.free,g.city.territories.status('rustaveli').state];P.yaw+=Math.PI;step(4);o.turned=q.free;P.yaw-=Math.PI;
 o.other=army.gates.filter(a=>a.free).map(a=>a.id);
 for(const k of ['mission:winter','relay:0','mission:vera','relay:2','mission:mast','relay:3'])g.city.progression.award(k,{});step(5);
 place(main,300);step(60,1/20);o.liberated=drive(main,1000,1700);o.sweepFree=sweep();o.left=army.vehicles.filter(solid).map(q=>q.id);o.free=army.gates.every(a=>a.free);
 place(main,300);step(1);o.saved=g.city.save();o.errors=g.errors;return {...o,image:[o.image,pics()]}});
fs.mkdirSync('shots/army',{recursive:true});console.log(JSON.stringify(r,null,1));image?.forEach((d,i)=>fs.writeFileSync('shots/army/street-'+['occupied','liberated'][i]+'.jpg',Buffer.from(d,'base64')));
assert.deepEqual(r.errors,[]);
const a=r.occupied,b=r.liberated;
assert.ok(a.places>=2&&a.army>=3&&a.soldiers>=8&&a.flags>=8&&!a.freeflags,'occupied');assert.deepEqual(r.solid,[]);
for(const k of ['sweep','sweepFree']){assert.deepEqual(r[k].flatMap(q=>q.out),[],k);assert.ok(r[k].every(q=>q.off>0)&&r[k].some(q=>q.on>0),k)}
assert.deepEqual(r.hulk,[true,true,true,[]]);
assert.ok(r.calm.passed&&r.calm.open>.9&&!r.calm.broken&&!r.calm.alarmed&&r.calm.hurt<1&&r.calm.guards>0,'calm driver');
assert.ok(Math.max(r.calm.ai.length,r.fast.ai.length)<=18,'too many soldiers');assert.ok(r.fast.passed&&r.fast.broken&&r.fast.alarmed&&r.fast.hurt<1,'through the arm');
assert.deepEqual(r.watched,[false,false,'liberated']);assert.equal(r.turned,true);
assert.ok(b.freeplaces>=2&&b.freeflags>=8&&b.rebels>=2&&b.cars>a.cars&&!b.army&&!b.places&&!b.flags&&!b.parked,'liberated');assert.deepEqual(r.left,[]);assert.ok(r.free&&r.saved);
await p.reload();await ready();await p.evaluate(`window.__tools=${tools}`);
const l=await p.evaluate(()=>{const {g,u,army,step,place,drive,solid,ghosts}=__tools();step(2);const bad=[[0,515],[0,1100],[0,1790],[1,360]].flatMap(([r,s])=>{place(u.roads[r],s);step(.6);return ghosts().out});return {bad,free:army.gates.every(q=>q.free),left:army.vehicles.filter(solid).map(q=>q.id),men:army.placed.size,seen:drive(u.roads[0],1000,1400),errors:g.errors}});
console.log('loaded',JSON.stringify(l));assert.deepEqual(l.errors,[]);assert.ok(l.free&&!l.men);assert.deepEqual(l.bad,[]);assert.deepEqual(l.left,[]);assert.ok(l.seen.freeplaces>=1&&!l.seen.army&&!l.seen.flags);
console.log('ARMY PRESENCE OK')
}catch(e){console.log('FAILED',String(e.stack||e).slice(0,1500));process.exitCode=1}finally{await close()}
