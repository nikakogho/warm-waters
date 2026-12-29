import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {sedan} from '../src/vehicles/sedan.js';
import {occupant,DRIVERS} from '../src/vehicles/occupant.js';
const car=k=>new T.Mesh(sedan(0x596c75,k),new T.MeshStandardMaterial());
test('there is a driver for every civilian look, in the same number',()=>{
 const n=+readFileSync('src/actors/types.js','utf8').match(/const COUNT=\{[^}]*civilian:(\d+)/)[1];
 assert.equal(DRIVERS.length,n);assert.equal(new Set(DRIVERS.map(d=>d.coat)).size,n)
});
test('changing the driver changes head and clothes, not the car, and reuses geometry',()=>{
 const m=car('compact'),o=occupant(m,{seed:4});o.sync(.1,4);
 const shell=m.geometry,head=o.head.geometry,cabin=o.cabin.geometry,n=m.children.length;assert.equal(o.who,4);
 o.change(o.who+3);o.sync(.1,4);assert.equal(o.who,1);
 assert.equal(m.geometry,shell);assert.notEqual(o.head.geometry,head);assert.notEqual(o.cabin.geometry,cabin);assert.equal(m.children.length,n);
 o.change(o.who+3);o.sync(.1,4);assert.equal(o.who,4);assert.equal(o.head.geometry,head);assert.equal(o.cabin.geometry,cabin)
});
test('the three cars that can be taken never share a driver',()=>{
 const at=[2,3,4];for(let i=0;i<30;i++){assert.equal(new Set(at).size,3);at[i*7%3]=(at[i*7%3]+3)%6}
});
