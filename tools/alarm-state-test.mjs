// Alarms: lit, cut (every light out), wrecked. And the reach of the knife.
import test from 'node:test';
import assert from 'node:assert/strict';
import {MeshStandardMaterial,Vector3} from 'three';
import {alarmUnit} from '../src/world/alarm-art.js';
import {struck} from '../src/weapons/strike.js';

const mats={opaque:new MeshStandardMaterial()};
const shown=u=>u.group.children.slice(0,2).map(g=>g.visible);
test('a cut alarm has no light left on it, a wrecked one is drawn as a wreck and can never light up again',()=>{
 for(const kind of ['post','yard','wall']){
  const u=alarmUnit(kind).finish(mats),other=alarmUnit(kind).finish(mats);
  assert.ok(u.lit>0);assert.deepEqual(shown(u),[true,false]);
  u.glow(0);assert.equal(u.lit,0);assert.deepEqual(shown(u),[true,false]);
  u.glow(.8);assert.ok(u.lit>0);
  u.smash();assert.equal(u.lit,0);assert.deepEqual(shown(u),[false,true]);
  u.glow(5);assert.equal(u.lit,0);
  assert.ok(other.lit>0&&!other.broken);
  u.smash(false);assert.deepEqual(shown(u),[true,false]);
  assert.equal(u.group.children[0].children[0].geometry,other.group.children[0].children[0].geometry)
 }
});
test('the knife reaches an arm\'s length ahead, not behind, beside or a floor away',()=>{
 const from=new Vector3(0,1.2,0),dir=new Vector3(0,0,-1),at=(x,y,z)=>struck({from,dir},new Vector3(x,y,z));
 assert.ok(at(0,1.35,-1.5));assert.ok(at(.4,1.35,-1.2));
 assert.ok(!at(0,1.35,-2));assert.ok(!at(0,1.35,1));assert.ok(!at(1.2,1.35,-.5));assert.ok(!at(0,3.6,-1))
});
