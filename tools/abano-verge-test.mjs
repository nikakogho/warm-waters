import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('Abano verges keep roots in the bank, shoulders clear and sightlines open',async()=>{
 globalThis.location={search:'?mission=baths&city=1&survey=1'};
 const {buildGeo}=await import('../src/world/geo.js');
 const {MAP}=await import('../src/world/maps/index.js');
 const {abanoVerge}=await import('../src/world/abano-verge.js');
 const {Batch}=await import('../src/world/batch.js');
 const geo=JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
 const G=buildGeo(geo),B=new Batch();
 G.MAP=MAP;
 const before=G.H.slice();
 abanoVerge(G,B);
 assert.deepEqual(G.H,before);
 assert.equal(B.kind,'opaque');
 let n=0,roots=0;
 for(const [key,c] of B.b){
  n+=c.v/2;
  if(key.startsWith('opaque')){roots+=c.v/2;continue}
  for(let i=0;i<c.v;i+=4){
   const x=(c.p[3*i]+c.p[3*i+3])/2,z=(c.p[3*i+2]+c.p[3*i+5])/2;
   assert.ok(G.roadDist(x,z)>.5);
   for(let j=0;j<4;j++){
    const [x,y,z]=c.p.subarray((i+j)*3,(i+j)*3+3);
    const h=y-G.heightAt(x,z);
    assert.ok(j<2?h<0:h>.02&&h<.5,[x,z,h].join())
   }
  }
 }
 assert.equal(roots,42);
 assert.ok(n>=320&&n<=750);
 console.log({tris:n,chunks:B.b.size})
});
