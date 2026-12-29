import test from 'node:test';
import assert from 'node:assert/strict';
import {summitFixture} from './lib/mast-nav.mjs';
import {worldExtent} from '../src/world/index.js';
import city from '../src/world/maps/city.js';
import {Paths} from '../src/ai/paths.js';
import {parkPoint} from '../src/city/summit-park.js';
import {mastPosts} from '../src/city/mast-guards.js';

test('compact, standalone and lower survey retain their own player and AI limits',()=>{
 const old=worldExtent(city,undefined,false);
 assert.deepEqual(old.bounds.min.toArray(),[-497,-20,-180]);
 assert.equal(old.navBounds,old.bounds);
 const compact=worldExtent(city,{},false);
 assert.equal(compact.bounds.min.z,-575);
 assert.equal(compact.navWhere(-470,-210),true);
 assert.equal(compact.navWhere(-490,-210),false);
 const u={limits:[-2010,-2260],navWhere:()=>false,shelter:{areas:[],inside:()=>false}};
 const survey=worldExtent(city,u,true);
 assert.equal(survey.bounds.min.x,-2120);
 assert.equal(survey.bounds.max.y,380);
 assert.equal(survey.navBounds.min.x,-2010);
 assert.equal(survey.navBounds.max.y,200);
 assert.equal(survey.navAreas,u.shelter.areas)
});

test('ridge guards can walk from tower to fair on the isolated survey component',async()=>{
 const {nav,mast,navAreas,navWhere,bounds,shelter}=await summitFixture();
 assert.ok(bounds.containsPoint(mast.at(-355,10))&&bounds.containsPoint(mast.at(0,0,72.3)));
 assert.ok(navAreas.includes(shelter)&&navWhere(shelter.x,shelter.z));
 assert.ok(!navWhere(-2250,-1680));
 const paths=new Paths(nav,navAreas);
 const target=mast.at(3,12),posts=mastPosts(mast);
 assert.equal(posts.length,15);
 const from=paths.node(target),component=paths.comp[from.id];
 assert.ok(component>=0&&paths.use.has(component));
 // In the complete map the streets dominate. This smaller component must
 // still have an explicit area seed, independent of its size in the fixture.
 assert.ok(navAreas.some(seed=>paths.comp[nav.nearest(seed)?.id]===component));
 for(const {id,pos,patrol} of [...posts,{id:'intercept',pos:mast.at(74,88),patrol:[mast.at(-227,18),mast.at(-316,26),mast.at(3,9.75)]}]){
  for(const point of [pos,...patrol]){
   const found=paths.snap(point,undefined,2);
   assert.ok(found&&found.distanceTo(point)<1.1,id+' failed to snap at '+point.toArray());
   assert.equal(paths.comp[paths.node(point).id],component,id+' outside tower component')
  }
 }
 assert.ok(nav.path(target,mast.at(-316,26))?.length>1);
 assert.ok(nav.path(target,parkPoint(-12,36))?.length>1,'stairs must connect with the service gate');
 assert.ok(nav.nodes.length<41000,'keep the empty western strip out of the grid')
});
