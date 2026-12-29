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
test('near-wall shade survives coarse ground sampling without flattening the road',()=>{
 const shade=pavementShade([[1,4,0,[[-12,-10],[-12,10],[0,10],[0,-10]]]]);
 const value=x=>shade([x,0,0]);
 assert.ok(value(1.5)<.62);
 assert.ok(value(4)>.85);
 assert.equal(value(7),1);
 for(let x=0;x<=7;x+=.25)assert.ok(value(x+.25)>=value(x))
});

test('facing walls enclose a lane while overlapping and convex ends stay open',()=>{
 const left=[1,4,0,[[-12,-10],[-12,10],[0,10],[0,-10]]];
 const right=[2,4,0,[[4,-10],[4,10],[16,10],[16,-10]]];
 const top=[3,4,0,[[-12,2],[-12,14],[16,14],[16,2]]];
 const at=(...blocks)=>pavementShade(blocks)([2,0,0]);
 assert.equal(at(left),at(left,left));
 assert.equal(at(left,right),at(right,left));
 assert.ok(at(left,right)<at(left,top)&&at(left,top)<at(left));
 assert.ok(at(left,right,top)>=.39);
 const shade=pavementShade([left]);
 assert.ok(Math.abs(shade([1,0,11])-shade([Math.SQRT2,0,0]))<1e-9)
});
