import {crowdOf,streetCrowd} from '../src/city/pedestrians.js';
import {Bus} from '../src/core/bus.js';
import {Group,Vector3} from 'three';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {warPlaces} from '../src/city/war-plan.js';
import {LOT} from '../src/city/depot-plan.js';
import {installResidents} from '../src/city/residents.js';
import {layout,along} from '../src/city/survey.js';
import {followLeg} from '../src/city/errands.js';
import {fortSites} from '../src/city/fort-sites.js';
import {installSurveyLife} from '../src/city/survey-life.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
Object.assign(u,layout(u.roads),{ground:roadHeight,along});
const war=warPlaces(u);
for(const site of war){
 const [width,depth]=LOT[site.kind]??[5.25,3.8];
 site.inside=(x,z)=>{
  if(Math.abs(x-site.x)>12||Math.abs(z-site.z)>12)return false;
  const [m,n]=site.local(x,z);
  return Math.abs(m)<=width&&Math.abs(n)<=depth
 }
}
u.outposts=war.filter(s=>s.kind==='outpost');u.depots=war.filter(s=>s.kind!=='outpost');
u.forts=fortSites(u);
function fixture(){
 const pos=new Vector3(),g={world:{uptown:u,groundAt:roadHeight},scene:new Group(),state:'playing',bus:new Bus(),
  ai:{enemies:[]},weapons:{fx:{}},vehicles:{cars:[],raycast:()=>null},player:{pos,mode:'walk'},
  physics:{lineOfSight:()=>true},actors:{spawn(){return {root:new Group(),setMove(){}}}}};
 const life=installSurveyLife(g);return {g,life,pos}
}
test('Survey routes and companions stay outside every base, picket and military lot',()=>{
 const {life}=fixture();
 assert.equal(u.forts.length,5);assert.equal(u.outposts.length,14);assert.equal(u.depots.length,13);
 const sites=[...u.forts,...war];
 const check=(x,z,id)=>{
  for(const f of sites)if(f.inside(x,z))assert.fail(id+' enters '+f.id)
 };
 const {g}=fixture();g.nav={path:(a,b)=>[a,b],nearest:p=>p};
 const residents=installResidents(g).people;
 assert.equal(residents.filter(q=>q.name).length,8);
 for(const q of residents)check(q.pos.x,q.pos.z,q.id);
 for(const w of [...life.walkers,...life.crossings]){
  if(w.joined)continue;
  for(let i=0;i<=Math.ceil(w.span*4);i++){
   const d=w.phase=Math.min(w.span,i/4);
   if(w.legs)followLeg(w);
   for(const r of w.pair?[.52,-.52]:[0]){
    const x=w.x+w.dx*d+w.dz*r,z=w.z+w.dz*d-w.dx*r;
    check(x,z,w.seed)
   }
  }
 }
});
for(const [seed,site] of [[3,'prison'],[0,'stairs-outpost-1']])test('Papers check keeps the walker outside '+site,()=>{
 const {life,g,pos}=fixture(),f=[...u.forts,...u.outposts].find(f=>f.id===site);
 const w=life.walkers.find(w=>w.seed===seed);
 const tick=streetCrowd(g,[w]);
 let target;
 for(let i=0;i<w.span&&!target;i++){
  w.phase=i;if(w.legs)followLeg(w);const x=w.x+w.dx*i,z=w.z+w.dz*i;
  for(const r of [-2.1,2.1])if(f.inside(x+w.dz*r,z-w.dx*r)){target=r;pos.set(x,roadHeight(x,z),z);break}
 }
 assert.ok(target);tick(.01);const h=crowdOf(g).hold(w);assert.ok(h);
 h.set({aside:target});assert.equal(h.aside,0);
 h.set({aside:-target});assert.equal(h.aside,-target)
});
test('Dispatch radio patrol owns the kerb until it has left and the player revisits',()=>{
 const {life,g,pos}=fixture(),w=life.crossings.find(w=>w.seed===1116),tick=streetCrowd(g,[w]);
 const avenue={running:true};g.city={chapters:{avenue}};
 pos.set(w.x,roadHeight(w.x,w.z),w.z);tick(.3);assert.equal(w.actors.length,0);
 avenue.running=false;g.ai.enemies.push({id:'dispatch-2-0',alive:true,dispatchGuard:true});
 pos.x+=125;tick(.3);pos.x-=125;tick(.3);assert.equal(w.actors.length,0);
 g.ai.enemies[0].alive=false;tick(.3);assert.equal(w.actors.length,0);
 pos.x+=125;tick(.3);pos.x-=125;tick(.3);assert.equal(w.actors.length,1)
});
