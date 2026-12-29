// Survey traffic counterfactual. Only the two initial vacancies, hour and
// visibility are imposed. Uses the shipped roads, drivers, walkers, orders,
// courier logic and trap collision. No fort guard actors or level colliders.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Scene,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {installSurveyLife} from '../src/city/survey-life.js';
import {layout} from '../src/city/survey.js';
import {installPosts} from '../src/city/posts.js';
import {installResistance} from '../src/city/resistance.js';

const data=JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
const uptown=makeSurvey(data),world={uptown,groundAt:roadHeight};
Object.assign(uptown,layout(uptown.roads));
function observe(site,visible){
 const bus=new Bus(),pos=new Vector3(-115,45,20),events=[];
 const city={weather:{hour:12,daylight:1,rainfall:0}};
 const g={world,scene:new Scene(),bus,city,state:'playing',mission:{id:'stairs'},story:{roaming:true},
  ai:{enemies:[],alert:'calm',placePost:s=>({...s,alive:true}),deployPost:s=>({...s,alive:true})},
  vehicles:{cars:[],raycast:()=>null},actors:{spawn:()=>({root:new Group(),setMove(){},play(){}})},
  player:{pos,mode:'walk',eye:()=>pos.clone().add(new Vector3(0,1.6,0))},
  physics:{lineOfSight:()=>visible},weapons:{holstered:true,fx:{},enemyFire(){}}};
 const life=city.life=installSurveyLife(g),posts=city.posts=installPosts(g),a=city.resistance=installResistance(g);
 const key='post-'+site;
 posts.restore({survey:true,men:{[key]:{hp:0},[key+'-foot']:{hp:0}}});
 let t=0,count=0;
 for(const name of ['reliefSent','truckWitness','resistance','reliefLanded']){
  bus.on('city:'+name,e=>{
   if(name==='reliefLanded')count++;
   events.push([Math.round(t),e.kind||name,e.district||e.id,e.text].filter(v=>v!==undefined))
  })
 }
 for(;t<850&&count<2;t+=.05){life.update(.05);posts.update(.05);a.update(.05)}
 console.log(site,visible?'clear':'occluded',JSON.stringify(events));
 assert.equal(count,2);
 assert.ok(events.filter(e=>e[1]==='ambush'||e[1]==='halt').length<=1);
 if(!visible)assert.ok(events.every(e=>e[1]==='reliefSent'||e[1]==='reliefLanded'))
}
for(const site of process.argv.length>2?process.argv.slice(2):['park','square','parliament','camera','hill']){
 observe(site,false);observe(site,true)
}
