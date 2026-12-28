import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {surveyRoute,destinations} from '../src/ui/directory.js';

const {routes,anchors}=JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
const survey=routes.filter(r=>r.mode==='survey');
const line=r=>r.steps.map(([,x,z])=>[x,z]);
const branch=routes.find(r=>r.start==='liberty'&&r.end==='funicular');
const roads=[survey.flatMap((r,i)=>line(r).slice(i?1:0)),line(branch)];
const marker=name=>({x:anchors[name].xz[0],z:anchors[name].xz[1],label:name});
function distance(points){
 let d=0;
 for(let i=1;i<points.length;i++)d+=Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z);
 return d
}
test('Betlemi to Vera follows all three measured legs and reverses exactly',()=>{
 const a=marker('betlemi'),b=marker('vera'),line=surveyRoute(roads,a,b);
 assert.ok(Math.abs(distance(line)-survey.reduce((sum,r)=>sum+r.metres,0))<.05);
 assert.deepEqual(surveyRoute(roads,b,a).reverse(),line)
});
test('lower funicular pin sends Vera drivers through the junction at Freedom Square',()=>{
 const line=surveyRoute(roads,marker('vera'),marker('funicular'));
 const {x,z}=marker('liberty');
 assert.ok(line.some(q=>q.x===x&&q.z===z));
 assert.ok(Math.abs(distance(line)-branch.metres-survey[1].metres-survey[2].metres)<.05)
});
test('pins project onto a road segment and work on either side of a fork',()=>{
 const roads=[[[0,0],[10,0],[20,0]],[[10,0],[10,-10]]];
 assert.deepEqual(surveyRoute(roads,{x:3,z:2},{x:7,z:-1}),[{x:3,z:0},{x:7,z:0}]);
 assert.equal(distance(surveyRoute(roads,{x:10,z:-7},{x:17,z:2})),14)
});
test('each layout indexes its installed funicular alongside local services',()=>{
 const city={surveyStops:[marker('betlemi'),marker('liberty')],chapters:{locations:[marker('vera')]},
  shops:{locations:[marker('rustaveli')]},activities:{locations:[marker('funicular')]},
  funicular:{locations:[{...marker('funicular'),label:'Mtatsminda · Funicular'}]}};
 const g={city,world:{uptown:{survey:true}},story:{roaming:false}};
 assert.deepEqual(destinations(g).map(q=>q.label),['betlemi','liberty','vera','rustaveli','funicular','Mtatsminda · Funicular']);
 g.story.roaming=true;g.mission={id:'stairs'};
 city.jobs={target:()=>({label:'Relay cabinet',x:-799,z:-570})};
 assert.ok(destinations(g).some(p=>p.kind==='Resistance'&&p.label==='Relay cabinet'));
 g.story.roaming=false;g.world.uptown.survey=false;
 city.funicular={locations:[{x:-431,z:-449,label:'old'}]};
 assert.deepEqual(destinations(g).map(q=>q.label),['vera','rustaveli','funicular','old'])
});

test('Betlemi to the funicular does not double back around the central island',()=>{
 const a=marker('betlemi'),b=marker('funicular'),line=surveyRoute(roads,a,b);
 const shared=branch.steps[3][3];
 assert.ok(Math.abs(distance(line)-(survey[0].metres+branch.metres-2*shared))<.05);
 assert.deepEqual(surveyRoute(roads,b,a).reverse(),line)
});
