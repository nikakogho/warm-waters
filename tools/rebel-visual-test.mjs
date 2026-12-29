import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolved} from '../src/actors/types.js';
import {Kit} from '../src/actors/kit.js';
import {missions} from '../src/missions/index.js';

test('Street squad uses resident city bodies and keeps the wooden carbine at every detail level',()=>{
 const resident=new Set(missions.filter(m=>['stairs','baths'].includes(m.id)).flatMap(m=>m.people));
 for(let variant=0;variant<3;variant++){
  const {spec}=resolved('rebel',{variant});
  assert.equal(spec.gun,'carbine');
  assert.equal(typeof spec.build,'function');
  const pieces=[spec.body].flat();
  const bodyTris=[0,0,0];
  for(const {set,parts} of pieces){
   assert.ok(resident.has(set),set);
   const file=readFileSync(new URL('../assets/people/'+set+'.bin',import.meta.url));
   const {lods}=JSON.parse(file.subarray(4,4+file.readUInt32LE()));
   for(const level of [0,1,2]){
    const lod=lods[lods.length>2?level:level===2?1:0];
    for(const name of parts){
     assert.ok(lod.parts[name]?.[1]>0,set+' '+name);
     bodyTris[level]+=lod.parts[name][1]/3
    }
   }
  }
  for(const lod of [0,1,2]){
   const kit=new Kit({lod});spec.extras(kit);
   const g=kit.build();
   assert.ok(g.attributes.position.array.every(Number.isFinite));
   assert.ok(g.index.count>0&&g.index.count/3+bodyTris[lod]<[12000,5600,2000][lod]);
   g.dispose()
  }
 }
});
