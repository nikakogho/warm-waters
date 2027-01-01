// node --no-warnings --test tools/skyblocks-test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildSkyblocks} from '../src/city/skyblocks.js';
import {makeSurvey} from '../src/city/ribbon.js';
import {shells,pilotBoxes,otherBoxes,pilotCount} from '../src/world/skyblocks-data.js';

test('OSM shell data stays outside the walkable survey and reserved sites',()=>{
 const route=JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
 const {distance}=makeSurvey(route);
 const sites=[[-780,-583,47],[-777,-503,32],[-1066,-956,92],[-1210,-1440,55],[-1596,-802,21],
  [-1885,-2259,57],[-2152,-851,120],[-594,-315,32],[-817,-711,32],[-1079,-1226,32],[-1850,-1952,32],[-1138,-727,32]];
 const ids=new Set();
 for(const row of shells){
  const [id,floors,x,z]=row;
  assert.ok(!ids.has(id)&&floors>=1&&floors<=24&&row.length>=8);
  ids.add(id);
  const ring=[[x/10,z/10]];
  for(let i=4;i<row.length;i+=2)ring.push([(x+row[i])/10,(z+row[i+1])/10]);
  let area=0;
  for(let i=0;i<ring.length;i++){
   const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length];
   area+=a*d-b*c;
   const n=Math.ceil(Math.hypot(c-a,d-b)/5);
   for(let j=0;j<n;j++){
    const X=a+(c-a)*j/n,Z=b+(d-b)*j/n;
    assert.ok(distance(X,Z)>42&&X>=-2679&&Z>=-2679&&Z<-181,'bad clearance '+id);
    for(const [x,z,r] of sites)assert.ok(Math.hypot(X-x,Z-z)>r,'site overlap '+id);
   }
  }
  assert.ok(area<0,'inverted footprint '+id);
 }
});

test('disabled, Freedom Square trial and expanded shell batches',()=>{
 const u={skyGround:(x,z)=>.13*x+.06*z,ground(){throw Error('DEM ignored')}};
 globalThis.location={search:'?skyblocks=0'};
 buildSkyblocks(u);
 assert.equal(u.skyblocks,undefined);
 globalThis.location.search='?skyblocks=pilot';
 const shared={material:{},onBeforeRender(){}};
 const trial=buildSkyblocks(u);
 trial.bind(shared);
 assert.equal(trial.count,pilotCount);
 assert.ok(trial.tiles<=9&&trial.triangles<6000&&trial.bytes<500000);
 assert.ok(pilotBoxes.every(p=>trial.replaces(...p)));
 assert.ok(otherBoxes.some(p=>!trial.replaces(...p)));
 globalThis.location.search='';
 const full=buildSkyblocks(u);
 assert.equal(full.group.children.length,0);
 full.bind(shared);
 assert.ok(full.count===shells.length&&full.count>trial.count);
 assert.ok(full.tiles<=32&&full.triangles<45000&&full.bytes<3200000);
 assert.ok(otherBoxes.every(p=>full.replaces(...p)));
 full.bind(shared);
 assert.equal(full.group.children.length,full.tiles);
 for(const mesh of full.group.children){
  assert.equal(mesh.material,shared.material);
  assert.equal(mesh.onBeforeRender,shared.onBeforeRender);
  assert.ok(!mesh.castShadow&&mesh.frustumCulled);
  const {position,normal,aW}=mesh.geometry.attributes;
  assert.ok(position.array.every(Number.isFinite)&&aW.array.every(Number.isFinite));
  for(let i=0;i<aW.count;i++){
   const y=position.getY(i),ground=u.skyGround(position.getX(i),position.getZ(i));
   if(aW.getW(i)===-2){
    // Plain material on a projecting balcony has horizontal, slanted and
    // vertical surfaces. Every stack stays above the pedestrian level.
    assert.ok(y>ground+1.79);
    assert.ok(aW.getY(i)===0&&aW.getX(i)===0&&aW.getZ(i)===0)
   }else if(aW.getW(i)<0)assert.ok(normal.getY(i)>0&&y>=ground+1.79);
   else {
    assert.equal(normal.getY(i),0);
    if(aW.getY(i)<0){
     assert.ok(y<=ground-3.99);
     // Every downward-facing terrace continues its windows to within
     // half a storey of grade. v = 0 marks the facade shader's plinth.
     assert.ok(y-3.2*aW.getY(i)<=ground+1.601,'blank downhill wall');
    }
   }
  }
 }
 delete globalThis.location;
});
test('adapted panel bays stay on two secondary walls with no extra materials or street footprint',()=>{
 const route=JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
 const {distance}=makeSurvey(route);
 const scene=buildSkyblocks({skyGround:()=>15});scene.bind({material:{}});
 const seen=new Set();
 for(const mesh of scene.group.children){
  const {position:p,aW}=mesh.geometry.attributes;
  for(let i=0;i<p.count;i++)if(aW.getW(i)===-2){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   assert.ok(distance(x,z)>42);
   const first=z>-1200;
   const [ax,az,bx,bz]=first?[-1312.3,-1164.1,-1326.7,-1180]:[-1398.5,-1335.7,-1420.8,-1314.4];
   const dx=bx-ax,dz=bz-az;
   const d=((z-az)*dx-(x-ax)*dz)/Math.hypot(dx,dz);
   assert.ok(d>-.03&&d<1.3);
   assert.ok(y>=21.39&&y<=15+3.2*(first?6:5)+.01);
   seen.add(first)
  }
 }
 assert.equal(seen.size,2)
});
