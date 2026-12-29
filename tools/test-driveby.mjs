// Shooting from the driver's seat in a closed car, in the real city.
// node tools/gpu.mjs tools/test-driveby.mjs
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'driveby',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,...r}=await p.evaluate(async()=>{
  const g=window.__game,T=g.THREE,V=(...a)=>new T.Vector3(...a),S=g.vehicles,P=g.player,W=g.weapons,I=g.input,o={};if(g.errors.length)return {errors:g.errors};
  P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);for(const e of g.ai.enemies)e.actor.root.visible=false;g.ai.enemies.length=0;
  const step=t=>{const q=g.render;g.render=()=>{};g.step((Math.max(1,Math.round(t*60))-.5)/60,1/60);g.render=q};
  const w=640,view=g.renderer.domElement,h=Math.round(w*view.height/view.width),cv=document.createElement('canvas');cv.width=w*3;cv.height=h*2;const ctx=cv.getContext('2d');let shot=0;
  const pic=()=>{for(let i=0;i<6;i++)g.render(.016);ctx.drawImage(view,shot%3*w,(shot/3|0)*h,w,h);shot++};
  const k=S.cars.find(c=>c.id==='liberty-saloon'),A=P._.hands.arms;W.give('smg',60);S.driver.enter(k);step(1.2);
  const face=(yaw,pitch=-.05)=>{P.yaw=k.body.yaw+yaw;P.pitch=pitch};
  const state=()=>[P.oneHand,A.left.visible&&P._.hands.root.visible,A.right.visible];
  const fire=n=>{const m=W.current.mag;for(let i=0;i<n;i++){I.set('fire',true);step(1/30);I.set('fire',false);step(.2)}return m-W.current.mag};
  o.rest=state();pic();
  W.select('pistol');I.set('aim',true);face(0);step(.8);o.front=state();o.frontShots=fire(2);pic();
  face(1.2);step(.4);o.side=state();o.sideShots=fire(2);pic();
  face(2.5);step(.4);o.back=state();o.backShots=fire(1);
  W.select('smg');step(1);face(.2);step(.3);o.smg=[W.current.id,W.hidden,P.oneHand];o.smgShots=fire(3);pic();
  I.set('reload',true);step(.1);I.set('reload',false);step(.3);o.reload=[W.reloading,P.oneHand];pic();step(4);o.full=W.current.mag===W.current.magSize;
  W.select('ak');step(1.2);o.rifle=W.current.id;I.set('aim',false);
  W.take?.('grenade',2);const before=W.grenades,boom=[];g.bus.on('explosion',e=>boom.push(+e.pos.distanceTo(k.body.pos).toFixed(1)));const hull=k.health;
  I.set('fire',true);step(1/60);I.set('fire',false);face(1.3,.1);I.set('grenade',true);step(.5);I.set('grenade',false);step(5);o.thrown=before-W.grenades;o.boom=boom;o.hull=k.health/hull;
  o.away=[W.hidden,...state()];S.driver.leave({force:true});step(.3);o.foot=[P.oneHand,A.left.visible,A.right.visible];
  return {image:cv.toDataURL('image/jpeg',.92).split(',')[1],errors:g.errors,...o}
 });
 console.log(JSON.stringify(r));if(image){fs.mkdirSync('shots/veh-007',{recursive:true});fs.writeFileSync('shots/veh-007/driveby.jpg',Buffer.from(image,'base64'))}
 assert.deepEqual(r.errors,[]);assert.deepEqual(r.rest,[false,true,true]);assert.ok(r.front[0]&&r.front[1]&&!r.front[2]);assert.ok(r.back[0]&&!r.back[1]);
 assert.ok(r.frontShots&&r.sideShots&&r.backShots&&r.smgShots);assert.deepEqual(r.smg,['smg',false,true]);assert.deepEqual(r.reload,[true,false]);assert.ok(r.full);
 assert.equal(r.thrown,1);assert.ok(r.boom.length===1&&r.boom[0]>5);assert.deepEqual(r.away,[true,false,true,true]);assert.deepEqual(r.foot,[false,true,true])
}finally{await close()}
