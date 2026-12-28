import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installAvenue} from '../src/city/avenue.js';
function setup(){
 const actions=[],notes=[],bus=new Bus(),ends=[];
 const g={bus,scene:new Scene(),world:{uptown:{roads:[[[0,0],[0,-3000]]],ground:()=>0}},
  player:{pos:new Vector3(),grounded:true,mode:'walk',makeNoise(){},addInteractable:o=>actions.push(o)},
  city:{save:()=>true,requestSave(){},life:{},occupation:{}},
  ai:{alert:'calm',enemies:[],placePost(s){const e={...s,alive:true,health:80};this.enemies.push(e);return e}},
  ui:{note:n=>notes.push(n.id),toast(){},subtitle(){}}};
 const a=installAvenue(g,()=>ends.push(true));bus.emit('reset');
 return {a,g,actions,notes,ends}
}
test('Last Dispatch accepts either order, blocks early radio and hot extraction, pays once',()=>{
 const {a,g,actions,notes,ends}=setup();
 assert.equal(a.running,false);a.start();a.update(.5);
 assert.equal(g.ai.enemies.length,9);
 const take=i=>actions[i].onUse();
 take(2);assert.equal(a.snapshot().bits,0);
 take(1);take(1);assert.deepEqual(notes,['dispatch']);
 a.restore(a.snapshot());a.update(.5);assert.equal(a.locations().length,1);
 take(0);take(2);assert.equal(a.snapshot().bits,7);
 g.city.occupation.wanted=true;take(3);assert.deepEqual(ends,[]);
 g.city.occupation.wanted=false;take(3);take(3);
 assert.equal(a.running,false);assert.deepEqual(ends,[true])
});
test('Last Dispatch keeps missing guards missing after save, including surrenders',()=>{
 const {a,g}=setup();a.start();a.update(.5);
 g.ai.enemies[0].alive=false;g.ai.enemies[1].yielded=true;
 const saved=a.snapshot(),b=setup();b.a.restore(saved);b.a.update(.5);
 assert.equal(b.g.ai.enemies.length,7);
 assert.equal(b.a.health('dispatch-0-0'),0);assert.equal(b.a.health('dispatch-0-1'),-1)
});
