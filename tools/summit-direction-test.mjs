import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {summitFixture} from './lib/mast-nav.mjs';
import {installSummit} from '../src/city/summit.js';
import {routeToStop} from '../src/ui/directory.js';
import {parkPoint} from '../src/city/summit-park.js';

test('a street pin survives the wheel and routes down the service stairs to the upper car',async()=>{
 const {nav,mast}=await summitFixture();
 const lower=[-1615,-798],roads=[[[-1000,-500],lower]];
 const uptown={roads,mast,cityMast:true,chapters:{mast:lower}};
 const wheel=mast.at(-316,26),pos=wheel.clone();
 const g={THREE,city:{},bus:{on(){}},world:{uptown,groundAt:(x,z)=>mast.ground(x,z)??334},player:{pos},nav};
 const f=g.city.funicular=installSummit(g,{});
 const town={x:-1100,z:-550,label:'Town'};
 const trail=routeToStop(g,town);
 assert.ok(trail.length>10);
 assert.ok(trail.at(-1).distanceTo(parkPoint(0,7))<2);
 assert.ok(trail.some(p=>Math.abs(p.x+2078)<2&&Math.abs(p.z+760)<5));
 pos.set(-1300,80,-640);
 assert.equal(f.nextStop(town),town);
 assert.deepEqual([f.nextStop(wheel).x,f.nextStop(wheel).z],lower);
 pos.copy(parkPoint(0,7));
 assert.equal(f.nextStop(wheel),wheel);
 assert.ok(routeToStop(g,wheel).at(-1).distanceTo(wheel)<2)
});
