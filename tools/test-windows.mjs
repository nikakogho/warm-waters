// Windows of a closed car in the real city, shot with the player's rifle.
// node tools/gpu.mjs tools/test-windows.mjs
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'windows',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,...r}=await p.evaluate(async()=>{
  const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),S=g.vehicles,P=g.player,W=g.weapons,I=g.input,o={};if(g.errors.length)return {errors:g.errors};
  const {saveWindows}=await import('/src/vehicles/windows.js');
  P.godMode=true;W.enemyFire=W.enemyFire.bind(W);for(let i=0;i<6;i++)g.step(.03,.03);
  const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q};
  const k=S.cars.find(c=>c.m.paint==='sedan'||c.m.paint==='taxi');o.car=k.id;const seen=[];g.bus.on('vehicle:window',e=>seen.push([e.pane,e.by]));
  const w=640,view=g.renderer.domElement,h=Math.round(w*view.height/view.width),cv=document.createElement('canvas');cv.width=w*3;cv.height=h;const ctx=cv.getContext('2d');
  const look=q=>{const c=q.clone().sub(P.eye());P.yaw=Math.atan2(-c.x,-c.z);P.pitch=Math.atan2(c.y,Math.hypot(c.x,c.z))};
  const mid=i=>{const v=k.view.windows.panes[i];return k.view.root.localToWorld(V(...[0,1,2].map(j=>v.q.reduce((s,q)=>s+q[j]/4,0))))};
  const stand=l=>{const q=k.body.world(l,V());q.y=g.world.groundAt(q.x,q.z)+.05;P.teleport(q)};
  stand(V(-2.9,0,-2.3));if(!W.has?.('ak'))W.give?.('ak',90);W.select('ak');step(1.6);o.gun=W.current.id;
  for(let i=0;i<8;i++){look(mid(3));g.render(.016)}ctx.drawImage(view,0,0,w,h);
  const health=k.health;const fire=(i,max)=>{let n=0;while(n<max&&!k.view.windows.panes[i].broken){look(mid(i));I.set('aim',true);step(.4);look(mid(i));I.set('fire',true);step(1/60);I.set('fire',false);step(.1);n++}I.set('aim',false);return n};
  o.side=fire(3,4);o.front=fire(0,4);o.lost=health-k.health;step(1.5);
  for(let i=0;i<8;i++){look(mid(3));g.render(.016)}ctx.drawImage(view,w,0,w,h);
  // the same line, now open: the car no longer stops it
  const from=mid(3).addScaledVector(k.body.R,-3),dir=k.body.R.clone();o.open=S.raycast(from,dir,3.4)===null;
  o.saved=saveWindows(k);
  // from the seat, forwards: his own shot takes the rear window
  o.entered=S.driver.enter(k);step(.5);for(let i=0;i<8;i++)g.render(.016);ctx.drawImage(view,w*2,0,w,h);
  g.bus.emit('shot',{by:'player',weapon:'pistol',pos:P.eye(),dir:mid(2).sub(P.eye()).normalize()});o.rear=k.view.windows.panes[2].broken;
  // an enemy on the open side can now reach him, one on the closed side cannot at first
  P.godMode=false;let hurt=0;const dm=P.damage;P.damage=(n,i)=>{hurt++};const eye=P.eye(),shoot=s=>{hurt=0;const a=eye.clone().addScaledVector(k.body.R,s*6);W.enemyFire(a,eye.clone().sub(a).setY(eye.y-a.y-.05),{damage:8});return hurt};
  o.closedSide=shoot(1);o.afterwards=shoot(1);o.openSide=shoot(-1);P.damage=dm;P.godMode=true;
  S.driver.leave({force:true});S.overhaul(k);o.mended=saveWindows(k);o.events=seen;
  return {image:cv.toDataURL('image/jpeg',.92).split(',')[1],errors:g.errors,...o}
 });
 console.log(JSON.stringify(r));if(image){fs.mkdirSync('shots/veh-005',{recursive:true});fs.writeFileSync('shots/veh-005/windows.jpg',Buffer.from(image,'base64'))}
 assert.deepEqual(r.errors,[]);assert.equal(r.side,1);assert.ok(r.front<=2);assert.equal(r.lost,0);assert.ok(r.open&&r.entered&&r.rear);
 assert.deepEqual(r.saved,[1,0,0,1]);assert.equal(r.closedSide,0);assert.equal(r.afterwards,1);assert.equal(r.openSide,1);assert.equal(r.mended,null);
}finally{await close()}
