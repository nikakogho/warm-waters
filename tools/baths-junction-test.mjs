import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('Baths junction marks follow each rendered triangle and stay off houses and quay',async()=>{
 globalThis.location={search:'?mission=baths&city=1&survey=1'};
 const {buildGeo,FX}=await import('../src/world/geo.js');
 const {bathsJunction}=await import('../src/world/baths-junction.js');
 const {Batch}=await import('../src/world/batch.js');
 const geo=JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
 assert.equal(geo.roads[533].cls,'footway');
 assert.deepEqual(geo.roads[490].pts[2],[52.1,-100.8]);
 const G=buildGeo(geo),B=new Batch();
 G.geo=geo;
 const {buildQuay}=await import('../src/world/quay.js');
 const quay=buildQuay(G,B,{quad(){}},geo.water.find(w=>w.area&&w.cls==='river').pts,FX);
 B.b.clear();
 bathsJunction({geo:{roads:[]}},B);
 assert.equal(B.b.size,0);
 const {L}=await import('../src/world/textures.js');
 const marks=[],covers=[];
 const append=B.quad.bind(B);
 B.quad=(a,b,c,d,l,...args)=>{
  const x=[a,b,c,d].map(p=>p[0]),z=[a,b,c,d].map(p=>p[2]);
  (l===L.concrete?marks:covers).push([Math.min(...x),Math.max(...x),Math.min(...z),Math.max(...z)]);
  append(a,b,c,d,l,...args)
 };
 const heights=G.H.slice();
 bathsJunction(G,B);
 assert.deepEqual(G.H,heights);
 assert.ok(marks.length&&covers.length);
 for(const [x,X,z,Z] of covers){
  assert.ok(!marks.some(([a,b,c,d])=>a<X&&b>x&&c<Z&&d>z),'paint crosses utility patch at '+[x,z])
 }
 let n=0,min=1,max=0;
 function check(x,y,z){
  const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j;
  const h=G.heightAt(i,j),k=G.heightAt(i+1,j+1);
  const d=a>b?h+a*(G.heightAt(i+1,j)-h)+b*(k-G.heightAt(i+1,j)):
    h+b*(G.heightAt(i,j+1)-h)+a*(k-G.heightAt(i,j+1));
  min=Math.min(min,y-d);max=Math.max(max,y-d);
  for(const b of G.bridges){
   const dx=x-b.x,dz=z-b.z;
   assert.ok(Math.abs(dx*b.dx+dz*b.dz)>4.4/b.sin+1.12||
    Math.abs(dz*b.dx-dx*b.dz)>b.half+.4,[x,z].join(' '))
  }
  assert.ok(j>=quay.cuts[i-quay.start]);
  assert.ok(!G.bldAt(x,z)&&G.roadDist(x,z)<1.2,[x,z,G.roadDist(x,z)].join(' '))
 }
 for(const chunk of B.b.values()){
  n+=chunk.v/2;
  for(let i=0;i<chunk.v;i+=4){
   const p=chunk.p.subarray(i*3,i*3+12);
   for(let j=0;j<12;j+=3)check(p[j],p[j+1],p[j+2]);
   for(const j of [3,9])check(...[0,1,2].map(k=>(p[k]+p[k+j]+p[k+6])/3))
  }
 }
 console.log({n,min,max});
 assert.ok(min>.0129&&max<.0271);
 assert.ok(n>0&&n<=2000)
});
