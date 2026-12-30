import {crowdOf,streetCrowd} from '../src/city/pedestrians.js';
import {Bus} from '../src/core/bus.js';
import {Group,Vector3} from 'three';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {layout} from '../src/city/survey.js';
import {followLeg} from '../src/city/errands.js';
import {fortSites} from '../src/city/fort-sites.js';
import {installSurveyLife} from '../src/city/survey-life.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
Object.assign(u,layout(u.roads),{ground:roadHeight});
u.forts=fortSites(u);
function fixture(){
 const pos=new Vector3(),g={world:{uptown:u,groundAt:roadHeight},scene:new Group(),state:'playing',bus:new Bus(),
  ai:{enemies:[]},weapons:{fx:{}},vehicles:{cars:[],raycast:()=>null},player:{pos,mode:'walk'},
  physics:{lineOfSight:()=>true},actors:{spawn(){return {root:new Group(),setMove(){}}}}};
 const life=installSurveyLife(g);return {g,life,pos}
}
test('Complete survey routes and both companions stay outside all five garrison footprints',()=>{
 const {life}=fixture();
 assert.equal(u.forts.length,5);
 for(const w of [...life.walkers,...life.crossings]){
  if(w.joined)continue;
  for(let i=0;i<=Math.ceil(w.span*4);i++){
   const d=w.phase=Math.min(w.span,i/4);
   if(w.legs)followLeg(w);
   for(const r of w.pair?[.52,-.52]:[0]){
    const x=w.x+w.dx*d+w.dz*r,z=w.z+w.dz*d-w.dx*r;
    for(const f of u.forts)assert.ok(!f.inside(x,z),w.seed+' enters '+f.id)
   }
  }
 }
});
test('An order to step off the path at the prison cannot move a civilian through the fence',()=>{
 const {life,g,pos}=fixture(),f=u.forts.find(f=>f.id==='prison');
 const w=life.walkers.find(w=>w.seed===3);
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
