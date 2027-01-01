import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Bus} from '../src/core/bus.js';
import {createInteract} from '../src/player/interact.js';
import {transferLayout} from '../src/city/transfer.js';
import {keyVisit} from '../src/city/key-visit.js';
import {SITE as site} from '../src/city/key-site.js';
import {keyState} from '../src/city/key-state.js';

test('A trip through Compact preserves the visit alongside an already owned patrol',()=>{
 const s=keyState({phase:'custody',foot:site.walk[1],read:true,car:'stolen',escort:'lost',people:{health:54}});
 const data={survey:true,secondKey:s,life:{traffic:[{id:'patrol',captured:true,health:28}]},
  checkpoint:{player:{},extra:{world:{}}},posts:{captured:['vera']}};
 const compact=transferLayout(data);
 const visit=keyVisit({world:{uptown:{survey:false}}});visit.restore(compact.secondKey);
 assert.deepEqual(visit.locations,[]);
 const back=transferLayout(JSON.parse(JSON.stringify({...compact,secondKey:visit.snapshot()})));
 assert.deepEqual(back.secondKey,s);assert.equal(back.life.traffic[0].captured,true);assert.deepEqual(back.posts,data.posts)
});

for(const surrender of [0,1,2])test('Real E selector, staged actors · recall and two-person exchange at surrender '+surrender,()=>{
 let down=false,press=false,unlocked=false,s,issued=0;
 const p={pos:new THREE.Vector3(),alive:true,mode:'walk',grounded:true,pitch:0,yaw:0};
 const c={chapters:{finished:()=>unlocked},requestSave(){issued++},pin:{label:'Existing pin'}};
 const g={THREE,city:c,player:p,mission:{id:'stairs',surrender},story:{roaming:true},bus:new Bus(),
  world:{uptown:{survey:true},markers:{},groundAt:()=>0},physics:{lineOfSight:()=>true},
  input:{down:k=>k==='interact'&&down,pressed:k=>k==='interact'&&press},
  ui:{note(){},subtitle(){},toast(){}}};
 const interact=createInteract(g,p,{},{});interact.reset();
 const stub=()=>({update(){}});
 const visit=keyVisit(g,(_g,_site,state)=>{s=state;return stub()},stub,stub);
 function frame(q,hit=false){
  p.pos.set(q[0],0,q[1]+1.2);press=hit&&!down;down=hit;
  visit.update(.1);interact.update(.1)
 }
 frame(site.desk);assert.equal(interact.extra.length,0);assert.deepEqual(visit.locations,[]);
 unlocked=true;frame(site.desk);frame(site.desk,true);assert.equal(s.read,true);
 frame(site.radio,true);assert.equal(s.requested,false);
 frame(site.radio);frame(site.radio,true);assert.equal(s.requested,true);
 s.phase='visit';s.foot=site.walk[0];frame(s.foot);frame(s.foot,true);
 assert.equal(s.phase,'custody');frame(site.contact);frame(site.contact,true);assert.equal(s.phase,'custody');
 s.foot=site.walk.at(-1);frame(site.contact);frame(site.contact,true);assert.equal(s.phase,'exchange');
 frame(site.hearing,true);assert.equal(s.outcome,null);
 frame(site.keys);frame(site.keys,true);assert.equal(s.outcome,'keys');
 frame(site.hearing);frame(site.hearing,true);assert.equal(s.outcome,'keys');assert.equal(c.pin.label,'Existing pin');
 assert.ok(issued>=5)
})
test('Offsite visits sleep, a walkaway leaves no signature, and the map retains the waiting officer',()=>{
 let visits=0;
 const p={pos:new THREE.Vector3(),addInteractable:()=>()=>{}};
 const g={THREE,player:p,city:{chapters:{finished:()=>true}},mission:{id:'stairs'},story:{roaming:true},
  world:{uptown:{survey:true},groundAt:()=>0},bus:new Bus(),ui:{toast(){}}};
 const stub=()=>({update(){visits++}});
 const j=keyVisit(g,stub,stub,stub);
 j.update(.1);assert.equal(visits,0);assert.match(j.locations[0].label,/Second Key/);
 j.restore({phase:'exchange',read:true,foot:site.contact});
 j.update(.1);assert.equal(j.active,false);assert.equal(j.snapshot().outcome,null);
 assert.equal(j.snapshot().phase,'yielded');assert.ok(j.locations.some(m=>m.x===site.contact[0]));
 const before=visits;j.update(2);assert.equal(visits,before);
 g.replayId='stairs';assert.deepEqual(j.locations,[])
});
import {destinations} from '../src/ui/directory.js';
test('Map directory exposes the hire desk only after the tower operation',()=>{
 const player={pos:new THREE.Vector3()},empty={target:()=>null};
 let mast=false;
 const city={jobs:empty,home:empty,chapters:{finished:id=>id==='mast'?mast:true}};
 const g={THREE,player,city,mission:{id:'stairs'},story:{roaming:true},world:{groundAt:()=>0,
  uptown:{survey:true,roads:[[[0,0],[100,0]]],relays:Array(4).fill([0,0])}},bus:new Bus()};
 city.secondKey=keyVisit(g);
 const entry=()=>destinations(g,false).find(q=>q.kind==='Story'&&q.mark==='K');
 assert.equal(entry(),undefined);mast=true;assert.deepEqual([entry().x,entry().z],site.desk);
 assert.match(entry().summary,/with E/)
})
