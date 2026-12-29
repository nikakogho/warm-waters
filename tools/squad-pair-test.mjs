import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {assign,thinkCombat} from '../src/ai/combat.js';
function setup(){
 const squad={known:true,t:10,pos:new Vector3()};
 const enemies=[12,17,20,23].map((z,n)=>({
  n,pos:new Vector3(0,0,z),mem:{pos:new Vector3(),t:10},state:'combat',type:'rifleman',
  role:'hold',alive:true,phase:'',st:10,reload:0,spotCd:2,flankCd:0,mag:22,stagger:0,
  health:100,maxHealth:100,wait:3,canShoot:true,sees:n===1?1:0,token:n===1?0:1
 }));
 const A={enemies,squad,ctx:{world:{}},apart:()=>false,D:{flankers:2},t:10,
  combatT:5,pullT:4,flankSign:-1,bark(){}};
 return {A,team:enemies}
}

test('the covering rifleman retains his angle while the mover releases his firing slot',()=>{
 const {A,team:[mover,cover,other]}=setup();
 cover.phase='peek';cover.wait=.02;cover.spot={low:true};
 assign(A);assert.equal(mover.role,'flank');assert.equal(mover.token,0);
 assert.equal(mover.canShoot,false);assert.equal(cover.role,'hold');
 thinkCombat(A,cover,.12);assert.equal(cover.phase,'peek');
 assign(A);assert.equal(other.role,'hold');
 A.t+=1.1;assign(A);assert.equal(other.role,'flank');
 assert.equal(other.flankSide,-mover.flankSide);
 A.t+=1.1;assign(A);assert.equal(A.enemies.filter(q=>q.role==='flank').length,2);
 cover.reload=1;thinkCombat(A,cover,.12);assert.ok(!cover.canShoot)
});
test('a blocked or busy covering position never orders a blind crossing',()=>{
 for(const change of [
  (A,e)=>e.sees=0,(A,e)=>e.reload=1,(A,e)=>e.stagger=1,(A,e)=>e.aid=true,
  (A,e)=>e.phase='duck',(A,e)=>e.canShoot=false,A=>A.apart=()=>true,
  A=>A.D.flankers=0,A=>A.squad.known=false
 ]){
  const {A,team}=setup();change(A,team[1]);assign(A);
  assert.ok(!team.some(q=>q.role==='flank'),String(change))
 }
});
test('the run never pulls a medic or interrupts a burst',()=>{
 const {A,team}=setup();
 team[0].aid=true;team[2].burst=2;
 assign(A);assert.deepEqual(team.map(q=>q.role),['hold','hold','hold','flank'])
});
