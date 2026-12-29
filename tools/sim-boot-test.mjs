import test from 'node:test';
import assert from 'node:assert/strict';
import {loadMatlib} from '../src/core/matlib.js';
import {BoxGeometry,Scene,MeshStandardMaterial} from 'three';
import {Scans} from '../src/world/scans.js';

test('logic boot keeps credits and material fallbacks without reading scan images',async t=>{
 const credits=['Studio'],materials={wood_planks:{size:2,albedo:'materials/wood_planks/albedo.jpg'}};
 t.mock.method(globalThis,'fetch',async()=>Response.json({credits,materials}));
 const renderer={capabilities:{getMaxAnisotropy:()=>8}};
 const fetched=[],images={get(f){fetched.push(f);return {}}};
 const sim=await loadMatlib(renderer,undefined,images,{simOnly:true});
 assert.deepEqual(sim.manifest.credits,credits);
 assert.deepEqual(fetched,[]);
 assert.equal(sim.get('wood_planks'),null);
 assert.equal(sim.apply({},'wood_planks'),false);
 const full=await loadMatlib(renderer,undefined,images);
 assert.ok(full.has('wood_planks'));
 assert.deepEqual(fetched,[materials.wood_planks.albedo])
});

test('logic boot registers prop visibility and lifts but skips render-only instancing',async()=>{
 const loads=[],geo=new BoxGeometry(),material=new MeshStandardMaterial();
 const props={loadAll(ids){loads.push(ids);return [{parts:[{name:'test',lods:[geo,geo,geo],material}]}]}};
 const ctx={props,simOnly:true},scans=new Scans(ctx);
 const bag=scans.put('sandbag',1,2,3);
 await scans.finish();
 assert.equal(scans.count,1);assert.deepEqual(loads,[]);
 bag.visible=false;bag.lift(.75);
 const [item]=scans.groups.get('sandbag|').items;
 assert.equal(item.on,false);assert.equal(item.m[13],2.75);
 ctx.simOnly=false;
 const full=new Scans(ctx);
 full.put('sandbag',1,2,3);
 await full.finish(new Scene());
 assert.deepEqual(loads,[['cement_bag']]);
 assert.equal(full.sets.length,1)
});
