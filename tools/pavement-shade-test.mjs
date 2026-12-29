import test from 'node:test';
import assert from 'node:assert/strict';
import {pavementShade} from '../src/city/pavement-shade.js';
test('wall occlusion is symmetric, finite at corners and falls off across cell boundaries',()=>{
 const shade=pavementShade([[1,4,0,[[-16,-16],[-16,6],[-8,6],[-8,-16]]]]);
 assert.equal(shade([-16,4,-16]),.53);
 assert.equal(shade([-17,0,0]),shade([-15,0,0]));
 assert.ok(shade([-17,0,0])<shade([-20,0,0]));
 assert.equal(shade([-24,0,0]),1)
});
