import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {routeLines} from '../src/city/ribbon.js';
import {lanes} from '../src/world/lanes-data.js';
import {installWar} from '../src/city/war.js';
import {sectorReports,cordons,warLines} from '../src/ui/district-map.js';
import {installTerritories} from '../src/city/territories.js';
import {layout} from '../src/city/survey.js';
import {destinations,surveyRoute} from '../src/ui/directory.js';

const roads=routeLines(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
const lines=[...roads,...lanes.map(l=>l.points)];
const point=([x,z])=>({x,z});
const game=()=>{
 const claimed=new Set(),uptown={...layout(roads),lanes};
 const g={city:{progression:{claimed:id=>claimed.has(id)},surveyStops:uptown.stops},
  bus:{on(){}},world:{uptown},story:{roaming:false}};
 g.city.territories=installTerritories(g);
 return {g,claimed}
};
test('reports refresh on progress and never offer military closures as pins',()=>{
 const {g,claimed}=game();
 assert.equal(sectorReports(g).length,6);
 const check=()=>sectorReports(g).find(q=>q.id==='vera');
 assert.equal(check().state,'occupied');
 claimed.add('relay:2');assert.equal(check().state,'contested');
 claimed.add('mission:vera');assert.equal(check().state,'liberated');
 g.world.uptown.survey=false;
 assert.equal(check().state,'liberated');assert.equal(check().x,-338);
 assert.deepEqual(cordons,['Vake','Saburtalo','Avlabari']);
 assert.ok(!destinations(g).some(q=>cordons.includes(q.label)))
});
test('all side streets reachable through real junctions and present as pins',()=>{
 const {g}=game(),stops=destinations(g).filter(q=>q.kind==='Side street');
 assert.ok(stops.length>=4);assert.equal(stops.length,lanes.length);
 for(const [i,stop] of stops.entries()){
  for(const target of [stop,point(lanes[i].points[0]),point(lanes[i].points.at(-1))]){
   const path=surveyRoute(lines,point(roads[0][0]),target);
   assert.ok(path.length>1,stop.label);
   assert.ok(Math.hypot(path.at(-1).x-target.x,path.at(-1).z-target.z)<.01);
  }
 }
});
test('pins prefer shortcuts, skip nonjunction crossings and snap to the same road edge',()=>{
 const net=[[[0,0],[0,10],[10,10],[10,0]],[[0,0],[10,0]],[[5,-2],[5,5]]];
 assert.deepEqual(surveyRoute(net,{x:2,z:0},{x:8,z:0}),[{x:2,z:0},{x:8,z:0}]);
 assert.deepEqual(surveyRoute(net,{x:5,z:4},{x:0,z:0}),[]);
 const pts=surveyRoute(net,{x:0,z:1},{x:10,z:1});
 assert.deepEqual(pts.map(q=>q.z),[1,0,0,1])
});
test('survey grid and Metro markers never replace the five standard survey destinations',()=>{
 const {g}=game();
 g.city.grid={locations:[{x:2,z:3,label:'Breaker'}]};
 g.metro={stops:[{pos:{x:-720,z:-550},en:'Liberty Square'}]};
 const data=destinations(g);
 assert.equal(data.find(q=>q.kind==='Metro').label,'Liberty Square');
 assert.equal(data.find(q=>q.kind==='Street power').mark,'ϟ');
 assert.equal(data.findIndex(q=>q.label==='Vera Park'),3);
});

test('a committed main mission retains its force when street patrols thin out',()=>{
 const {g,claimed}=game();
 const w=installWar(g),report=()=>w.progress('stairs');
 const label=()=>warLines({war:report()})[0][1].at(-1);
 assert.match(label(),/about 2\.0×/);
 w.lock('cups');
 const save=w.snapshot();
 for(const t of w.list('stairs'))claimed.add((t.kind==='base'?'fort:':'war:')+t.id);
 assert.equal(report().left,0);
 assert.match(label(),/2\.0× locked/);
 w.restore(JSON.parse(JSON.stringify(save)));
 assert.match(label(),/2\.0× locked/);
 w.unlock('cups');assert.doesNotMatch(label(),/×|locked/);
 w.lock('cups');assert.match(label(),/1\.0× locked/);
 claimed.add('mission:cups');assert.equal(label(),'✓ Main mission')
});
