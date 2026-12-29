// The gun of the green scout: the player in the real city, then a soldier on the driving ground.
// node tools/gpu.mjs tools/test-mounted.mjs
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
fs.mkdirSync('shots/veh-008',{recursive:true});
const ready=p=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
const save=(n,s)=>s&&fs.writeFileSync('shots/veh-008/'+n+'.jpg',Buffer.from(s,'base64'));
const kit=`const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),S=g.vehicles,P=g.player,W=g.weapons,I=g.input,o={};
 const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q};
 const w=640,view=g.renderer.domElement,h=Math.round(w*view.height/view.width),cv=document.createElement('canvas');cv.width=w*3;cv.height=h*2;const ctx=cv.getContext('2d');let shot=0;
 const pic=()=>{for(let i=0;i<6;i++)g.render(.016);ctx.drawImage(view,shot%3*w,(shot/3|0)*h,w,h);shot++};
 const look=q=>{const c=q.clone().sub(P.eye());P.yaw=Math.atan2(-c.x,-c.z);P.pitch=Math.atan2(c.y,Math.hypot(c.x,c.z))};
 const press=(a,t=.05)=>{I.set(a,true);step(t);I.set(a,false);step(.3)};
 const done=()=>({image:cv.toDataURL('image/jpeg',.92).split(',')[1],errors:g.errors,...o});`;
let {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'mounted',args:['--ww-hidden','--mute-audio']});
try{
 await ready(p);
 const {image,...r}=await p.evaluate(`(async()=>{${kit}
  if(g.errors.length)return {errors:g.errors};P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);for(const e of g.ai.enemies)e.actor.root.visible=false;g.ai.enemies.length=0;
  const k=S.cars.find(c=>c.id==='survey-scout')||S.cars.find(c=>c.mount);o.car=k.id;
  const q=k.body.world(V(0,0,3.3),V());P.teleport(V(q.x,g.world.groundAt(q.x,q.z)+.05,q.z));look(k.body.world(V(0,.6,0),V()));step(.4);o.prompt=P.promptText;pic();
  press('interact');o.on=[S.mine?.id===k.id,S.driver.post,P.mode];step(.4);pic();
  // a soldier-sized target is not here: shoot another car, count hull and rounds
  const t=S.cars.filter(c=>c!==k).sort((a,b)=>a.body.pos.distanceTo(k.body.pos)-b.body.pos.distanceTo(k.body.pos))[0];
  const at=k.body.world(V(3,0,-18),V());at.y=g.world.groundAt(at.x,at.z)+.7;t.body.place(at,k.body.yaw+1.2);step(1);o.target=[t.id,+t.body.pos.distanceTo(at).toFixed(1)];
  const tq=t.body.pos.clone().add(V(0,.1,0));I.set('aim',true);step(.3);look(tq);step(.2);look(tq);const hull=t.health,belt=k.mount.belt;let loud=0;g.bus.on('shot',e=>{if(e.mounted)loud=e.loudness});
  I.set('fire',true);step(.6);I.set('fire',false);o.shots=belt-k.mount.belt;o.hit=+(hull-t.health).toFixed(1);o.loud=loud;o.own=k.health;look(tq);pic();
  I.set('fire',true);step(4.5);I.set('fire',false);o.jam=k.mount.jam;I.set('aim',false);step(3.5);o.cooled=!k.mount.jam;
  P.yaw+=9;step(.1);let rel=P.yaw-k.body.yaw;rel=Math.atan2(Math.sin(rel),Math.cos(rel));o.limit=+Math.abs(rel).toFixed(2);pic();
  // to the wheel, drive, back to the gun while rolling
  press('crouch');o.wheel=[S.driver.post,P.mode];pic();I.set('forward',true);step(2);I.set('forward',false);o.kmh=Math.round(k.body.speed*3.6);press('crouch');o.back=S.driver.post;const b=k.mount.belt;I.set('forward',true);I.set('fire',true);step(.4);I.set('fire',false);step(3);I.set('forward',false);o.rolling=b-k.mount.belt;o.stopped=+k.body.speed.toFixed(1);
  const {saveEngine}=await import('/src/vehicles/engine.js');o.saved=saveEngine(k)?.belt===k.mount.belt;
  press('interact');o.off=[S.mine===null,P.mode,W.hidden,S.driver.post];step(.6);pic();
  return done()})()`);
 console.log(JSON.stringify(r));save('player',image);
 assert.deepEqual(r.errors,[]);assert.match(r.prompt,/Take the gun/);assert.deepEqual(r.on,[true,true,'drive']);assert.ok(r.shots>=5&&r.shots<=7&&r.hit>0&&r.loud===85);
 assert.ok(r.jam&&r.cooled);assert.ok(r.limit<=2.21);assert.deepEqual(r.wheel,[false,'drive']);assert.ok(r.kmh>12&&r.back&&r.rolling>2&&r.stopped<1&&r.saved);assert.deepEqual(r.off,[true,'walk',false,false])
}finally{await close()}
({p,close}=await open({page:'?gym=drive&auto=1&hold=1',tag:'mounted-crew',args:['--ww-hidden','--mute-audio']}));
try{
 await ready(p);
 const {image,...r}=await p.evaluate(`(async()=>{${kit}
  if(g.errors.length)return {errors:g.errors};P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);
  const k=S.cars.find(c=>c.crew),n=k.crew.gunner;step(.5);const q=k.body.world(V(-9,0,-7),V());P.teleport(q);step(.1);
  const shots=[];g.bus.on('shot',e=>{if(e.enemy===n)shots.push([e.weapon,+e.pos.distanceTo(k.view.mount.getWorldPosition(V())).toFixed(2)])});
  // fire discipline with and without the gun, from six directions: the soldier must not become better or worse
  const own=k.mount,where=[[-14,-14],[0,-20],[14,-14],[16,3],[-16,3],[4,17]];o.volume={gun:[],rifle:[]};const roll=Math.random;
  const tmp=V();const all=[];g.bus.on('shot',e=>{if(e.enemy===n)all.push(e.weapon)});
  for(const mode of ['gun','rifle'])for(const [x,z] of where){k.mount=mode==='gun'?own:null;let q=7;Math.random=()=>(q=(q*16807)%2147483647)/2147483647;
   Object.assign(n,{burst:0,burstCd:0,reload:0,mag:30,token:0,tokenCd:0,ramp:0,had:false,lostT:-9});all.length=0;const c=k.body.world(V(x,0,z),tmp).clone();for(let i=0;i<360;i++){P.teleport(c);k.crew.stopT=0;k.body.vel.set(0,0,0);step(1/60)}o.volume[mode].push(all.length)}
  Math.random=roll;k.mount=own;shots.length=0;
  const near=()=>{const c=k.body.world(V(-6,0,-5),V());P.teleport(c);look(k.body.world(V(0,.9,.6),V()))};
  const hold=t=>{for(let i=0;i<t*60;i++){k.crew.stopT=0;k.body.vel.set(0,0,0);step(1/60)}};for(let i=0;i<60&&shots.length<4;i++){P.teleport(k.body.world(V(14,0,-14),V()));hold(.2)}near();o.state=n.state;o.shots=shots.slice(0,3);o.ride=!!n.ride;pic();
  for(const [x,z] of [[-3.2,2.4],[-2.6,-2.4]]){P.teleport(k.body.world(V(x,0,z),V()));look(k.body.world(V(0,1,.9),V()));hold(.1);pic()}
  // the same aimed shot from his own eyes and through the mount: same damage, still a hit
  const hits=[];const dm=P.damage;P.damage=(d,i)=>hits.push(+d.toFixed(3));k.body.vel.set(0,0,0);const f=k.body.world(V(-1,0,-14),V());P.teleport(f);hold(1/60);o.still=!!n.ride;const from=n.eye.clone(),chest=P.eye().clone();chest.y-=.3;const dir=()=>chest.clone().sub(from).normalize();
  hits.length=0;W.enemyFire(from.clone(),dir(),{damage:9,type:'ak'});W.enemyFire(from.clone(),dir(),{damage:9,type:'ak',enemy:n});P.damage=dm;o.hits=hits;
  g.ai.kill(n,{part:'body',dir:V(1,0,0),weapon:'ak',by:'player'});step(1);S.crew.blind=true;k.body.vel.set(0,0,0);S.crew.pulled(k);step(.3);o.mine=S.driver.enter(k,{gun:true})&&S.driver.post;step(.5);pic();
  return done()})()`);
 console.log(JSON.stringify(r));save('soldier',image);
 assert.deepEqual(r.errors,[]);assert.ok(r.shots.length>=3&&r.shots.every(s=>s[0]==='lmg'&&s[1]<1));assert.ok(r.ride&&r.still);{const s=q=>r.volume[q].reduce((a,b)=>a+b,0);assert.ok(Math.abs(s('gun')-s('rifle'))<=.2*s('rifle'),JSON.stringify(r.volume))}assert.deepEqual(r.hits,[9,9]);assert.ok(r.mine)
}finally{await close()}
