import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {lineJobs} from '../src/city/line-jobs.js';

const line={at:(x,z,h=1)=>new Vector3(x,h,z)};
for(const first of ['count','mosaic'])test('two active commissions · finish '+first+' first',()=>{
 const actions=new Set(),paid=[],bus=new Bus();
 const player={pos:line.at(0,-5),mode:'walk',grounded:true,alive:true,addInteractable(o){
  actions.add(o);return ()=>actions.delete(o)
 }};
 const g={bus,player,ui:{toast(){},subtitle(){}},city:{underLine:{active:true},
  progression:{claimed:id=>paid.includes(id),award(id,reward){paid.push(id);assert.equal(reward.xp,140)}}}};
 const train={state:{active:true,phase:'moving',center:-65,direction:1,pass:0},signal:'safe',crossing(){return this.signal}};
 const watch={alerted(){return !!this.high}};
 const j=lineJobs(g,line,watch,train);
 const tick=()=>j.update(1/30);
 function use(id){
  const a=[...actions].find(o=>o.id===id);
  assert.ok(a,id);player.pos.copy(a.pos);
  const accepted=a.enabled()&&!a.deny;
  a.onUse();return accepted
 }
 j.restore();tick();assert.equal(j.locations.length,2);
 use('count-order');use('mosaic-start');use('mosaic-desk');
 watch.high=true;assert.equal(use('count-arm'),false);
 watch.high=false;use('count-arm');
 for(let x=-65;x<0;x++){train.state.center=x;tick()}
 const checkpoint=structuredClone(j.snapshot());
 assert.equal(checkpoint.mosaic.pieces,1);assert.ok(checkpoint.count.trace.includes(27));
 g.city.underLine.active=false;tick();assert.equal(actions.size,0);
 j.restore(checkpoint);g.city.underLine.active=true;tick();bus.emit('reset');tick();
 assert.equal(actions.size,12);
 function weigh(){
  use('count-print');
  const answer='count-'+['circle','triangle','square'][checkpoint.count.trace.indexOf(27)];
  assert.ok(use(answer));assert.ok(!use(answer))
 }
 function tile(){
  use('mosaic-crate');use('mosaic-fit');
  train.signal='blocked';tick();
  assert.equal(use('mosaic-signatures'),false);
  train.signal='safe';assert.ok(use('mosaic-signatures'));assert.ok(!use('mosaic-name'))
 }
 if(first==='count'){weigh();tile()}else{tile();weigh()}
 assert.equal(paid[0],'line:'+first);assert.equal(new Set(paid).size,2);assert.equal(paid.length,2);
 const after=j.snapshot();j.restore(after);assert.deepEqual(j.snapshot(),after);
 assert.equal(j.target(),null);
 j.restore(checkpoint);assert.ok(!use('count-print'));assert.ok(!use('mosaic-crate'));
 j.dispose();assert.equal(actions.size,0)
})
