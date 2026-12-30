import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';

globalThis.location={search:'?city=1'};
const {buildFrontage}=await import('../src/city/frontage.js');
const {L}=await import('../src/world/textures.js');
const {Batch,Colliders}=await import('../src/world/batch.js');
const {makeSurvey,roadHeight}=await import('../src/city/ribbon.js');
const {buildings}=await import('../src/world/frontage-data.js');
const data=JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
const geo=makeSurvey(data);
test('survey block walls follow clockwise xz and avoid every lane',()=>{
 for(const [seed,n,flags,poly] of buildings){
  let area=0;
  for(const [i,[x,z]] of poly.entries()){
   const [u,v]=poly[(i+1)%poly.length];
   area+=x*v-z*u;
   const count=Math.ceil(Math.hypot(u-x,v-z)*2);
   for(let j=0;j<count;j++)assert.ok(geo.distance(x+(u-x)*j/count,z+(v-z)*j/count)>14.4);
  }
  assert.ok(area<0&&n>0&&n<=14&&Number.isInteger(seed)&&Number.isInteger(flags))
 }
});
test('survey bypasses have frontage on both sides beyond the junctions',()=>{
 for(const {label,points} of geo.lanes){
  const sides=[new Set(),new Set()];
  for(const [id,,,poly] of buildings)for(const [x,z] of poly){
   if([points[0],points.at(-1)].some(([a,b])=>Math.hypot(x-a,z-b)<20))continue;
   for(let j=1;j<points.length;j++){
    const [a,b]=points[j-1],[u,v]=points[j],dx=u-a,dz=v-b;
    const t=((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz);
    if(t<0||t>1)continue;
    const offset=((z-b)*dx-(x-a)*dz)/Math.hypot(dx,dz);
    if(Math.abs(offset)<16)sides[Number(offset>0)].add(id);
   }
  }
  assert.ok(sides.every(s=>s.size>=3),label+' lost a row of houses');
 }
});
test('street detail streams with bounded cost and collision stays off the road',()=>{
 const B=new Batch(),C=new Colliders(),scene=new T.Scene();
 const material=new T.MeshBasicMaterial(),mats={opaque:material,cutout:material,farWall:material};
 const uptown={ground:roadHeight};
 const quad=B.quad;let doorCount=0;
 B.quad=function(p,q,t,u,layer,...args){
  if(layer===L.door){
   const [a,b,c]=this.M((p[0]+q[0])/2,p[1],p[2]);
   assert.ok(Math.abs(b-roadHeight(a,c))<.05,'door sill floats above its own pavement');
   doorCount++
  }
  return quad.call(this,p,q,t,u,layer,...args)
 };
 const edges=[],walls=C.walls;
 C.walls=function(layer,points,lo,hi,closed){
  if(layer==='plaster'&&points.length===2&&!closed)edges.push({points,lo,hi});
  return walls.call(this,layer,points,lo,hi,closed)
 };
 const summary=buildFrontage({},B,C,mats,scene,data,uptown);
 // A sloping street can split one facade into several stepped wall runs.
 // Require one physical opening and a continuous edge across the others.
 for(const site of uptown.walkups){
  const poly=buildings.find(([id,,,P])=>id===site.id&&P[site.edge]&&Math.abs(site.local(...P[site.edge])[0]+site.centre)<.001)[3];
  const [end]=site.local(...poly[(site.edge+1)%poly.length]);
  const spans=[];
  for(const {points:[a,b],lo,hi} of edges){
   if(hi!==site.roof)continue;
   const [x,z]=site.local(...a),[u,v]=site.local(...b);
   if(Math.abs(z)+Math.abs(v)>.001||x< -site.centre-.001||u>end+.001||u<=x)continue;
   spans.push({x,u,lo})
  }
  let at=-site.centre,doors=0;
  for(const {x,u,lo} of spans.sort((a,b)=>a.x-b.x)){
   assert.ok(Math.abs(at-x)<.001,'wall seam '+site.id);
   if(lo>site.y){
    assert.ok(Math.abs(x+1.1)+Math.abs(u-1.1)<.001&&Math.abs(lo-site.y-2.4)<.001);
    doors++
   }
   at=u
  }
  assert.ok(Math.abs(at-end)<.001&&doors===1,'door count or wall missing '+site.id)
 }
 assert.ok(summary.garden.beds>0&&summary.garden.trees>0);
 assert.ok(summary.garden.minimumDistance>=36);
 assert.equal(doorCount,summary.fronts);
 assert.equal(uptown.footprintsSurvey.length,summary.blocks);
 assert.ok(summary.plinths>0&&summary.garden.verges>0);
 let shrubs=0;
 for(const mesh of scene.children){
  if(!mesh.name.startsWith('w:avenue-cutout'))continue;
  const {position:p,fx}=mesh.geometry.attributes;
  for(let i=0;i<p.count;i+=4){
   if(fx.array[i*4]!==L.shrubLeaf)continue;
   shrubs++;
   for(const j of [i,i+1]){
    const x=p.getX(j),z=p.getZ(j),y=p.getY(j);
    assert.ok(geo.distance(x,z)>15,'verge bush on pavement');
    assert.ok(Math.abs(roadHeight(x,z)-y-.085)<.01,'floating downhill bush');
   }
  }
 }
 assert.ok(shrubs>20);
 let tagged=0,untagged=0;
 for(const mesh of scene.children){
  if(mesh.material!==mats.farWall||!mesh.name.startsWith('w:frontage-'))continue;
  const fx=mesh.geometry.attributes.fx;
  for(let i=0;i<fx.count;i+=4){
   const flags=fx.array[i*4+3];
   if(flags&8)tagged++;else untagged++;
   assert.ok(flags<16,'reserved facade bits');
  }
 }
 assert.equal(tagged,summary.fronts);
 assert.ok(untagged>0,'rear and party walls retain the cheaper path');
 let bytes=0,triangles=0;
 for(const m of scene.children){
  const g=m.geometry;triangles+=g.index.count/3;
  for(const a of Object.values(g.attributes))bytes+=a.array.byteLength;
  bytes+=g.index.array.byteLength;
  assert.ok(Number.isFinite(g.boundingSphere.radius))
 }
 let stream=0;
 for(const b of B.b.values())stream+=b.v*31;
 const samples=Object.values(C.s);
 for(const surf of samples)for(let i=0;i<surf.length;i+=3){
  assert.ok(geo.distance(surf[i],surf[i+2])>12);
  assert.ok(Number.isFinite(surf[i+1]))
 }
 const collisions=samples.reduce((a,v)=>a+v.length/9,0);
 console.log({...summary,shops:summary.shops.length,triangles,collisions,meshes:scene.children.length,bytes,stream});
 assert.ok(summary.fronts>100&&summary.trees>90&&summary.solid>80);
 assert.ok(bytes<12e6&&stream<8e6&&collisions<25000);
 assert.ok([...B.b.keys()].every(k=>k.includes('|1|')))
});
test('street ornaments stay behind the walk strip and share the existing materials',()=>{
 const B=new Batch(),C=new Colliders(),scene=new T.Scene(),m=new T.MeshBasicMaterial();
 buildFrontage({},B,C,{opaque:m,cutout:m,farWall:m},scene,data,{ground:roadHeight});
 const layers=new Set();
 for(const [key,b] of B.b){
  assert.match(key,/^(opaque|cutout)\|1\|/);
  for(let i=0;i<b.v;i++){
   const x=b.p[3*i],y=b.p[3*i+1],z=b.p[3*i+2];
   assert.ok(Number.isFinite(y)&&geo.distance(x,z)>12.9,'ornament over the street at '+[x,y,z]);
   assert.ok(Number.isFinite(b.u[i*2])&&Number.isFinite(b.u[i*2+1]));
   layers.add(b.f[i*4])
  }
 }
 for(const k of ['glass','signs','fret','lattice','door','shutter','cloth'])assert.ok(layers.has(L[k]),k);
});
test('shop art shares one survey canvas and streams in facade cells',()=>{
 const B=new Batch(),C=new Colliders(),scene=new T.Scene(),m=new T.MeshBasicMaterial();
 const u={ground:roadHeight},before=globalThis.document;
 const {shops}=buildFrontage({},B,C,{opaque:m,cutout:m,farWall:m},scene,data,u);
 assert.ok(shops.length>150&&new Set(shops.map(s=>s.trade)).size===6);
 for(const s of shops){
  assert.ok(Math.abs(Math.hypot(s.nx,s.nz)-1)<1e-6);
  assert.ok(geo.distance(s.x+s.nx,s.z+s.nz)<geo.distance(s.x,s.z));
 }
 const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 let vertices=0,cells=0,atlas;
 try{
  u.addShopSigns({add(id,x,z,lod,build){
   assert.equal(lod,1);cells++;
   const mesh=build(),{position:p,uv}=mesh.geometry.attributes;
   atlas??=mesh.material.map;
   assert.equal(mesh.material.map,atlas);
   assert.ok(uv.array.every(v=>v>=0&&v<=1));
   assert.ok(p.array.every(Number.isFinite));
   for(let i=0;i<p.count;i++)assert.ok(geo.distance(p.getX(i),p.getZ(i))>12.9);
   vertices+=p.count;
   mesh.geometry.dispose()
  }})
 }finally{globalThis.document=before}
 const stream=vertices*31+[...B.b.values()].reduce((n,b)=>n+b.v*31,0);
 assert.ok(cells>0&&vertices>0&&stream<8e6);
 console.log({shops:shops.length,cells,vertices,stream});
});
