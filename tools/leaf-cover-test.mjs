// Leaves and checkpoint boards hide the player from soldiers.
import test from 'node:test';import assert from 'node:assert/strict';
const {leafCover}=await import('../src/city/leaf-cover.js');
const P=(x,y,z)=>({x,y,z}),tree=[[0,0,0,10]];   // crown from about 4.6 to 9.4 m
test('a crown between two people on roofs hides them, the trunk below it does not',()=>{
 const l=leafCover(tree);
 assert.ok(l.blocks(P(-20,7,0),P(20,7,0)));assert.ok(!l.blocks(P(-20,1.7,.8),P(20,1.2,.8)));
 assert.ok(!l.blocks(P(-20,7,2.1),P(20,7,2.1)),'only the edge');assert.ok(!l.blocks(P(-20,7,0),P(-5,7,0)),'the tree is behind him')
});
test('from a roof down through the leaves, both ways, at any distance',()=>{
 const l=leafCover([...tree,[60,0,3,9]]);const a=P(-14,12,0),b=P(9,2.6,0);
 assert.equal(l.blocks(a,b),true);assert.equal(l.blocks(b,a),true);assert.ok(l.blocks(P(30,6.4,3),P(130,6.2,3)))
});
test('a board over the road hides what is behind it and nothing below',()=>{
 const l=leafCover([],[{x:0,y:4.7,z:0,dx:0,dz:1,w:15,h:1.6}]);
 assert.ok(l.blocks(P(0,9,-20),P(0,1.5,20)));assert.ok(!l.blocks(P(0,1.7,-20),P(0,1.7,20)));assert.ok(!l.blocks(P(9,9,-20),P(9,1.5,20)));assert.ok(!l.blocks(P(0,9,-20),P(0,5,-2)))
});
test('cheap enough for every look',()=>{
 const many=[];for(let i=0;i<300;i++)many.push([(i%2)*26,0,i*18,8]);const l=leafCover(many),t=performance.now();
 for(let i=0;i<20000;i++)l.blocks(P(3,1.7,i%5000),P(20,1.6,i%5000+70));assert.ok((performance.now()-t)/20000<.05)
});
