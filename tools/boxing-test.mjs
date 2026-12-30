import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {clubDoor,canSpar,firstPurse,installBoxing} from '../src/city/boxing.js';
import {fighters} from '../src/city/boxing-gloves.js';
import {createBout} from '../src/city/bout.js';
import {ledger} from '../src/city/progression.js';
import {Rig} from '../src/actors/rig.js';
import {B,NB,LEN} from '../src/actors/bones.js';

test('Club Chala door follows the east bath facade in the survey only',()=>{
 const geo=JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
 const d=clubDoor({by:id=>geo.buildings[id],heightAt:()=>3.3});
 assert.ok(Math.abs(d.x-45.12)<.05&&Math.abs(d.z-.53)<.05&&d.y===3.3);
 assert.deepEqual(installBoxing({world:{}}),{})
});
test('no entrance under pursuit or during active jobs and chapters',()=>{
 const g={state:'playing',story:{roaming:true},ai:{alert:'calm'},canTravel:()=>true,
  player:{grounded:true,mode:'walk',alive:true},city:{occupation:{},life:{},chapters:{},activities:{snapshot:()=>({remaining:0})}}};
 assert.ok(canSpar(g));
 for(const [target,key,blocked] of [[g,'state','paused'],[g.story,'roaming',false],[g.ai,'alert','combat'],[g,'canTravel',()=>false],[g.player,'mode','drive'],[g.player,'handsBusy',true],[g.city.occupation,'wanted',true],[g.city.life,'alerted',true],[g.city.chapters,'running',true],[g.city.activities,'snapshot',()=>({remaining:3})],[g.city.activities,'snapshot',()=>({print:{left:5}})]]){
  const save=target[key];target[key]=blocked;assert.ok(!canSpar(g),key);target[key]=save
 }
});
test('the porters pay once across rematches and campaign restore',()=>{
 const book=ledger(),cash=book.cash;
 assert.ok(firstPurse(book));assert.equal(book.cash,cash+45);assert.equal(book.xp,85);
 const restored=ledger();restored.restore(book.snapshot());
 assert.ok(!firstPurse(restored));assert.equal(restored.cash,book.cash);assert.equal(restored.xp,book.xp)
});
test('both solved arms keep their segment lengths at impact, recovery and guard',()=>{
 const rig=new Rig({scale:1},new Float32Array(NB*16));
 const actor={rig,mesh:{},root:new T.Group(),geo(){},pose(){},pal:{},dispose(){}};
 const list=new Set([actor]),cam=new T.PerspectiveCamera(),scene=new T.Scene();
 const pair=fighters({actors:{spawn:()=>actor,list}},scene,cam);
 assert.equal(list.size,0);
 const b=createBout(32),p=i=>new T.Vector3().fromArray(rig.X,i*3);
 for(let i=0;i<250;i++){
  const dt=1/30,events=b.step(dt,{guard:b.phase==='windup'&&b.t>.93,punch:b.open>0});
  pair.pose(b,i*dt,dt,events);
  for(const a of [B.armR,B.armL]){
   assert.ok(Math.abs(p(a).distanceTo(p(a+1))-LEN.upper)<1e-5);
   assert.ok(Math.abs(p(a+1).distanceTo(p(a+2))-LEN.fore)<1e-5)
  }
  assert.ok(rig.out.every(Number.isFinite))
 }
 pair.dispose()
});

test('A boxing door inside a hostile base explains the block before the modal opens',async()=>{
 const geo=JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
 let prompt,register,reason,secure=false;
 const g={simOnly:true,story:{roaming:true},city:{forts:{has:()=>secure}},
  bus:{on:(k,f)=>register=f},ui:{toast:s=>reason=s},
  world:{uptown:{survey:true,forts:[{id:'base',x:45,z:.5,label:'Watch house',inside:x=>x>45}]},
   geo:{by:id=>geo.buildings[id],heightAt:()=>3.3}},
  player:{pos:new T.Vector3(44,3.3,.5),mode:'walk',grounded:true,addInteractable:q=>prompt=q}};
 const club=installBoxing(g);register();
 assert.ok(prompt.enabled());assert.match(prompt.deny,/Watch house/);
 await prompt.onUse();assert.equal(reason,prompt.deny);assert.equal(club.active,false);
 secure=true;assert.ok(prompt.enabled());assert.equal(prompt.deny,null)
});
