// Who sees a stranger on a roof (city/roof-watch.js): the men of that roof, and any sniper on another roof as far as his sight goes.
import test from 'node:test';import assert from 'node:assert/strict';import {Vector3} from 'three';
import {roofWatch} from '../src/city/roof-watch.js';
const V=(x,y,z)=>new Vector3(x,y,z);
function run({type='sniper',roof=true,at=[0,12,-60],yaw=0,wall=false,lid=false,crouched=false,armed=false,lit=-1,dressed=false,resting=false}={},s=30){
 const told=[],reports=[],p={pos:V(...at),alive:true,mode:'walk',crouched,speed:0,eye(){return V(this.pos.x,this.pos.y+1.6,this.pos.z)}};
 const A={t:0,P:{lit,crouched,speed:0,pos:p.pos},ctx:{world:{MAP:{city:true}}},report:()=>reports.push(t)};let t=0;
 const g={player:p,ai:{debug:A},weapons:{holstered:!armed},ui:{toast:m=>told.push([t,m])},city:{trespass:{passes:()=>dressed}},
  world:{uptown:{ground:()=>0}},physics:{lineOfSight:()=>!wall,raycast:()=>lid?{}:null}};
 const e={type,roof:roof?{}:null,resting,alive:true,state:'post',pos:V(0,12,0),eye:V(0,13.6,0),yaw,stim:V(0,0,0),mem:{pos:V(0,0,0)},awareness:0};
 const sense=roofWatch(g,'own roof');for(;t<s&&!reports.length;t+=.2)sense(e,.2,t);return {told,reports,e}
}
test('a sniper on another roof warns first and shoots later',()=>{
 for(const d of [30,60,120]){const r=run({at:[0,12,-d]});assert.equal(r.told.length,1,'at '+d);assert.match(r.told[0][1],/sniper/i);
  assert.ok(r.reports[0]-r.told[0][0]>3,'time to get down at '+d);assert.ok(r.told[0][0]>1,'not at once')}
});
test('the nearer, the sooner; a drawn gun halves the patience; crouching buys time',()=>{
 const at=o=>run(o).reports[0];
 assert.ok(at({at:[0,12,-30]})<at({at:[0,12,-120]}));assert.ok(at({armed:true})<at({}));assert.ok(at({crouched:true})>at({}))
});
test('nobody sees through a parapet, a ceiling, the dark, his own back, or farther than his sight',()=>{
 for(const o of [{wall:true},{lid:true},{lit:0},{yaw:Math.PI},{at:[0,12,-135]},{resting:true},{dressed:true}]){const r=run(o);assert.deepEqual([r.told.length,r.reports.length],[0,0],JSON.stringify(o))}
});
test('the street below is still free, and only snipers look that far',()=>{
 for(const o of [{at:[0,0,-40]},{at:[0,2,-40]},{type:'rifleman'},{roof:false}]){const r=run(o);assert.deepEqual([r.told.length,r.reports.length],[0,0],JSON.stringify(o))}
});
test('on his own roof everything is as before',()=>{const r=run({type:'rifleman',at:[0,12,-6]});assert.equal(r.told[0][1],'own roof');assert.ok(r.reports.length)});
