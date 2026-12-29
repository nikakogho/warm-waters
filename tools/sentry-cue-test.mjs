import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {sentryCue} from '../src/ai/calm.js';
test('nearby calm posts share one sound budget, no distant, sleeping or alert cues',()=>{
 const played=[],A={ctx:{city:{},audio:{playAt:(...x)=>played.push(x)}},level:'calm',P:{pos:new Vector3()},t:0};
 const e={pos:new Vector3(8,0,0),eye:new Vector3(8,1.6,0),state:'post',alive:true,id:'guard'};
 sentryCue(A,e);assert.equal(played.length,0);
 A.t=6;sentryCue(A,{...e,asleep:true});sentryCue(A,{...e,pos:new Vector3(15,0,0)});
 sentryCue(A,{...e,state:'combat'});assert.equal(played.length,0);
 const b={...e};sentryCue(A,e);sentryCue(A,b);
 assert.equal(played.length,1);assert.equal(played[0][1],e.eye);
 A.t=15;sentryCue(A,e);assert.equal(played.length,1);
 sentryCue(A,b);assert.equal(played.length,2);
 A.level='search';A.t=60;sentryCue(A,e);assert.equal(played.length,2)
});
