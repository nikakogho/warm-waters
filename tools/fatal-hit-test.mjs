import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {createHealth} from '../src/player/health.js';
import {fatalHit} from '../src/ui/fatal-hit.js';

function impact(type,from,yaw=0){
 const p={pos:new Vector3(),maxHealth:100,yaw,mode:'walk'};
 const health=createHealth({bus:{emit(){}},state:'playing',setState(){}},p,{punch(){}});
 health.reset();
 p.damage(10,{type:'rifle',from:new Vector3(1,0,0)});
 assert.equal(fatalHit(p),'');
 p.damage(110,{type,from});
 from?.set(0,0,0);p.yaw+=1;
 return p
}
test('the fatal shot uses the bearing and horizontal range at impact',()=>{
 for(const [x,z,yaw,where] of [[10,0,0,'on your right'],[-10,0,0,'on your left'],[0,10,0,'behind you'],[0,10,Math.PI,'ahead']]){
  const p=impact('sniper',new Vector3(x,4,z),yaw);
  assert.equal(fatalHit(p),'Sniper rifle · 10 m · '+where);
  assert.equal(fatalHit(p,{failReason:'civilian'}),'')
 }
});
test('an impact, missing origin or unknown cause never inherits an earlier gunshot',()=>{
 assert.equal(fatalHit(impact('fall',new Vector3(5,0,8))),'Impact');
 assert.equal(fatalHit(impact('lmg')),'Machine gun');
 assert.equal(fatalHit(impact('fire')),'Fire');
 assert.equal(fatalHit(impact(undefined)),'')
});
