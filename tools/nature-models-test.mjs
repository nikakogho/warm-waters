// The downloaded tree and doors as the build scripts left them. Reads the files only: node --no-warnings --test tools/nature-models-test.mjs
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {fileURLToPath} from 'node:url';
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),file=n=>fileURLToPath(new URL('../assets/'+n,import.meta.url));
function measure(node){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9],M=node.getWorldMatrix(),by={};let tris=0;
 for(const p of node.getMesh().listPrimitives()){const P=p.getAttribute('POSITION'),n=p.getIndices().getCount()/3,m=p.getMaterial().getName(),b=by[m]={tris:n,lo:1e9};tris+=n;assert.ok(p.getAttribute('NORMAL')&&p.getAttribute('TEXCOORD_0'));
  for(let i=0;i<P.getCount();i++){const v=P.getElement(i,[]);for(let k=0;k<3;k++){const x=M[k]*v[0]+M[4+k]*v[1]+M[8+k]*v[2]+M[12+k];assert.ok(Number.isFinite(x));lo[k]=Math.min(lo[k],x);hi[k]=Math.max(hi[k],x);if(k===1)b.lo=Math.min(b.lo,x)}}}
 return {lo,hi,tris,by}}

test('the linden stands on the road in three weights',async()=>{
 const f=file('nature/linden.glb');assert.ok(fs.statSync(f).size<2.5e6);
 const r=(await io.read(f)).getRoot(),N=Object.fromEntries(r.listNodes().map(n=>[n.getName(),n]));assert.deepEqual(Object.keys(N).sort(),['far','mid','near']);
 assert.match(r.getAsset().copyright,/Georgeous.*CC BY 4\.0/);
 const m=Object.fromEntries(Object.entries(N).map(([k,n])=>[k,measure(n)]));
 for(const [k,[a,b]] of Object.entries({near:[6000,9000],mid:[1500,3000],far:[6,200]}))assert.ok(m[k].tris>=a&&m[k].tris<=b,k+' has '+m[k].tris);
 for(const [k,q] of Object.entries(m)){
  assert.ok(q.hi[1]>9&&q.hi[1]<12,k+' is '+q.hi[1]+' m tall');
  assert.ok(q.by.bark.lo<=0&&q.by.bark.lo>-.3,k+' floats or digs in: '+q.by.bark.lo);
  assert.ok(q.by.leaves.lo>2.15,k+' has leaves in the face: '+q.by.leaves.lo);
  for(const a of [0,2])assert.ok(q.lo[a]>-4&&q.hi[a]<4&&q.lo[a]<-2&&q.hi[a]>2,k+' crown is off its trunk');
  // no weight may shrink or swell against the near tree: that is what a player sees as a pop
  for(let a=0;a<3;a++)assert.ok(Math.abs(q.hi[a]-m.near.hi[a])<.75,k+' outline differs on axis '+a)}
 const leaf=r.listMaterials().find(x=>x.getName()==='leaves');assert.equal(leaf.getAlphaMode(),'MASK');assert.ok(leaf.getDoubleSided());assert.equal(leaf.getBaseColorTexture().getMimeType(),'image/png');
 assert.deepEqual(leaf.getBaseColorTexture().getSize(),[1024,1024]);assert.deepEqual(r.listMaterials().find(x=>x.getName()==='bark').getBaseColorTexture().getSize(),[512,512])});

test('the doors are flat fronts that end at the pavement and the house wall',async()=>{
 const f=file('doors/tbilisi-doors.glb');assert.ok(fs.statSync(f).size<1.2e6);
 const r=(await io.read(f)).getRoot(),N=r.listNodes();assert.deepEqual(N.map(n=>n.getName()).sort(),['door_a','door_b']);assert.match(r.getAsset().copyright,/nikska.*CC BY 4\.0/);
 let tris=0;const M=N.map(n=>[n,measure(n)]);
 for(const [n,q] of M){tris+=q.tris;assert.ok(Math.abs(q.lo[1])<.005&&q.hi[1]>2.3&&q.hi[1]<2.6,n.getName()+' height');assert.ok(q.lo[2]>-.005&&q.hi[2]<.5,n.getName()+' depth '+q.hi[2]);const w=q.hi[0]-q.lo[0];assert.ok(w>1.4&&w<2.3)
  const e=n.getExtras();assert.ok(e.opening[1]-e.opening[0]>1.2&&e.opening[2]>2.1)}
 assert.ok(tris<=5000,tris+' triangles');const [a,b]=M.map(x=>x[1]).sort((p,q)=>p.lo[0]-q.lo[0]);assert.ok(Math.abs(a.hi[0]-b.lo[0])<.01,'the two halves do not meet');
 for(const t of r.listTextures())assert.ok(Math.max(...t.getSize())<=2048)});
