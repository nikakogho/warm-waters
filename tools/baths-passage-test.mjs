import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('Botanikuri passage follows the metre grid and clears the blind approach and pinch',async()=>{
 globalThis.location={search:'?mission=baths&city=1&survey=1'};
 const {buildGeo}=await import('../src/world/geo.js');
 const {bathsPassage}=await import('../src/world/baths-passage.js');
 const {Batch}=await import('../src/world/batch.js');
 const {L}=await import('../src/world/textures.js');
 const geo=JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
 const G=buildGeo(geo),B=new Batch(),before=G.H.slice();
 bathsPassage(G,B);
 assert.deepEqual(G.H,before);
 let min=Infinity,max=-Infinity,faces=0;
 const run=new Set();
 function check(x,y,z){
  const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j;
  const start=G.heightAt(i,j),end=G.heightAt(i+1,j+1);
  const h=a>b?start+a*(G.heightAt(i+1,j)-start)+b*(end-G.heightAt(i+1,j)):
   start+b*(G.heightAt(i,j+1)-start)+a*(end-G.heightAt(i,j+1));
  min=Math.min(min,y-h);max=Math.max(max,y-h);
  assert.ok(!G.bldAt(x,z),'paving under house '+[x,z]);
  run.add(i)
 }
 for(const c of B.b.values())for(let i=0;i<c.v;i+=4){
  const layer=c.f[i*4],p=c.p.subarray(i*3,i*3+12);
  if(layer===L.pavers){
   for(let j=0;j<12;j+=3)check(p[j],p[j+1],p[j+2]);
   for(const j of [3,9])check(...[0,1,2].map(k=>(p[k]+p[k+j]+p[k+6])/3))
  }else{
   if(layer===L.signs)faces++;
   for(let j=0;j<12;j+=3){
    const [x,y,z]=p.subarray(j,j+3);
    if(z<3){
     // Ground decals follow the triangulated yard. All other new detail
     // hugs the wall, well within the player body radius above the ground.
     const d=((x+28.3)*-1-(z-.9)*8.1)/Math.hypot(8.1,1);
     assert.ok(x>-36.45&&x<-30.95&&d>-.015&&d<.642);
     if(y>G.heightAt(x,z)+.29)assert.ok(d<.19);
    }else if(x< -40)assert.ok(y-G.heightAt(x,z)>2.1,'hanging sign too low');
    else assert.ok(z>16.75&&x> -38.6,'obstruction in the pinch')
   }
  }
 }
 for(let x=-42;x<=-30;x++)assert.ok(run.has(x));
 assert.ok(min>.0109&&max<.0111);
 assert.equal(faces,3);
 assert.ok(B.tris()<800);
 console.log({min,max,faces,tris:B.tris()})
});
