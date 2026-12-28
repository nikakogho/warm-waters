import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {Nav} from '../src/core/nav.js';
import {Paths} from '../src/ai/paths.js';
import {restoreNav,packNav} from '../src/core/nav-bake.js';

// Usage: node --expose-gc tools/nav-memory.mjs [assets/baked/nav-*.bin]
// The checked grid dimensions describe only the compressed two-post city.
const input=process.argv[2]||'assets/baked/nav-6d7959bcb179b31eeaeb72a52c938a14339b9d2c9a5b89b41e9b4c18e56e1ee6.bin';
const bytes=fs.readFileSync(input).subarray(32);
if(!global.gc)throw Error('Use node --expose-gc');
const sample=()=>{global.gc();global.gc();return process.memoryUsage()};
const base=sample();
const report=(phase,t)=>{
 const ms=+(performance.now()-t).toFixed(1),now=sample();
 console.log(phase,{ms,...Object.fromEntries(['heapUsed','arrayBuffers','rss'].map(k=>[k, +((now[k]-base[k])/1048576).toFixed(1)]))})
};
const nav=new Nav({});
nav.b={min:{x:-497,z:-575}};nav.nx=617;nav.nz=740;
nav.cols=new Array(nav.nx*nav.nz);
let t=performance.now();restoreNav(nav,bytes);report('restore',t);
t=performance.now();const paths=new Paths(nav);report('plus AI components',t);
console.log('components',paths.main,paths.comp.length);
t=performance.now();
const route=nav.path({x:-118.7,y:45,z:21.2},{x:-319,y:10,z:-222.4},{weight:1.4,maxNodes:180000});
report('plus bakery search',t);
assert.ok(route?.length);
console.log('route',route.length,createHash('sha256').update(JSON.stringify(route)).digest('hex'));
const output=packNav(nav);
assert.ok(bytes.equals(output),'cache did not round-trip');
console.log('verified',nav.nodes.length,'nodes',bytes.readUInt32LE(8),'edges',bytes.length,'bytes');
