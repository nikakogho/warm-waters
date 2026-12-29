import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.location={search:'?city=1&survey=1'};
const {installSurveyResume}=await import('../src/city/survey-resume.js');
const {covered,landing}=await import('../src/city/doorsteps.js');
const {pointAt,portals}=await import('../src/metro/entrances.js');
const {layout}=await import('../src/city/survey.js');
const {makeSurvey,roadHeight}=await import('../src/city/ribbon.js');
const data=JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
const {roads}=makeSurvey(data),u={roads,...layout(roads),ground:roadHeight};
installSurveyResume(u);
const feet=([x,z])=>[x,roadHeight(x,z),z];
function relocated(pos,expected){
 const before=[...pos],out=u.resumePosition(pos);
 assert.deepEqual(pos,before);
 assert.deepEqual(out,[expected[0],roadHeight(...expected)+.04,expected[1]]);
 assert.equal(u.resumePosition(out),out,'migration must be idempotent');
 assert.equal(u.resumePosition(pos,u.layoutVersion),pos,'current save');
 assert.equal(u.resumePosition(pos,4),pos,'future save')
}
test('legacy positions inside new doorway walls move to the pavement, not beyond the mission trigger',()=>{
 for(const id of covered){
  const {at}=landing(u,id);
  for(const q of [[-1.8,-.97],[1.7,-.97],[2.26,-2],[0,-3.43]])relocated(feet(at(...q)),at(0,1.15));
  for(const q of [[0,0],[.5,-.97],[-.5,-.97],[0,-2.21],[1.4,-2.1],[2.95,-2]]){
   const pos=feet(at(...q));assert.equal(u.resumePosition(pos),pos)
  }
 }
});
test('legacy metro approach guard catches deep interior saves and preserves nearby public space',()=>{
 for(const [i,s] of portals.entries()){
  const at=(z,x)=>pointAt(s,z,x);
  for(const q of [at(-.55),at(-1.08),at(i?-8.5:-2.45),at(-3,3)])relocated(feet(q),at(1.4));
  for(const q of [at(.6),at(1.4),at(2,1),at(0,7),at(-3,10)]){
   const pos=feet(q);assert.equal(u.resumePosition(pos),pos)
  }
  const roof=feet(at(-2));roof[1]+=15;
  assert.equal(u.resumePosition(roof),roof)
 }
});
test('old town, transfer seam, all road vertices and active survey saves remain intact',()=>{
 assert.equal(u.layoutVersion,10);
 for(const pos of [[-405,8.75,-179],[0,4,0],...roads.flat().map(feet)]){
  assert.equal(u.resumePosition(pos),pos);
  assert.equal(u.resumePosition(pos,3),pos)
 }
});

test('former lawn saves move out of the kitchen, current interior saves stay put',()=>{
 const gate=landing(u,'cups'),site=feet(gate.at(2,-15));
 const world={...u,kitchen:{inside:()=>true}};installSurveyResume(world);
 assert.deepEqual(world.resumePosition(site,3),feet(gate.at(0,1.15)).map((n,i)=>i===1?n+.04:n));
 assert.equal(world.resumePosition(site,4),site);
 const path=feet(gate.at(0,-2));assert.equal(world.resumePosition(path,3),path)
});
test('pre-fort saves relocate once, current infiltration saves stay inside',()=>{
 const world={...u,fortResume:()=>[-880,-711]};installSurveyResume(world);
 const pos=feet([-872,-722]);
 assert.deepEqual(world.resumePosition(pos,4),[-880,world.ground(-880,-711)+.04,-711]);
 assert.equal(world.resumePosition(pos,5),pos)
});

test('only old saves inside new court solids move to a legal landing',()=>{
 const world={...u,courtResume:(x,z)=>x===-800&&z===-600?[-804,-601]:null};installSurveyResume(world);
 const p=feet([-800,-600]),safe=world.resumePosition(p,5);
 assert.deepEqual(safe,[-804,world.ground(-804,-601)+.04,-601]);
 assert.equal(world.resumePosition(safe,5),safe);assert.equal(world.resumePosition(p,6),p)
});

test('pre-hotel saves leave new solids while current floor positions survive',()=>{
 const w={...u,hotelResume:()=>[-811,-600]};installSurveyResume(w);
 const p=feet([-802,-601]);assert.equal(w.resumePosition(p,6)[0],-811);
 assert.equal(w.resumePosition(p,7),p)
});

test('the Vera gateway relocates blocked positions once and preserves the new paths',()=>{
 const w={...u,veraResume:(x,z)=>x===-1881&&z===-2274?[-1885,-2259]:null};
 installSurveyResume(w);
 const pos=feet([-1881,-2274]),out=w.resumePosition(pos,7);
 assert.deepEqual(out,[-1885,w.ground(-1885,-2259)+.04,-2259]);
 assert.equal(w.resumePosition(out,7),out);assert.equal(w.resumePosition(pos,8),pos)
});

test('side-street saves move only blocked capsules onto a paved shoulder and retain the new roofs',async()=>{
 const {buildings}=await import('../src/world/frontage-data.js');
 const w={...u,...makeSurvey(data),footprintsSurvey:buildings};installSurveyResume(w);
 // Two areas reclaimed by the clipped lots and a capsule grazing the west wall.
 for(const spot of [[-1403,-841],[-1263,-1274],[-1404.582,-837.306]]){
  const pos=feet(spot),before=[...pos],out=w.resumePosition(pos,8);
  assert.deepEqual(pos,before);assert.notEqual(out,pos);
  const [x,y,z]=out;
  assert.ok(w.distance(x,z)<=11.41);assert.equal(y,w.ground(x,z)+.04);
  assert.equal(w.resumePosition(out,8),out);
  assert.equal(w.resumePosition(pos,9),pos);
  assert.equal(w.resumePosition(pos,10),pos);
  assert.deepEqual(w.resumePosition(pos),out)
 }
 const [,n,,poly]=buildings.find(([id])=>id===53823);
 const top=Math.max(...poly.map(([x,z])=>w.ground(x,z)))+3.2*n;
 for(const pos of [feet([-1404.721,-837.25]),[-1396,top,-840],...w.lines.slice(8).flat().map(feet)])
  assert.equal(w.resumePosition(pos,8),pos)
});
