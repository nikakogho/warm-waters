import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {cityKey,fieldTrip,returnTrip,tripKey,tripLaunch} from '../src/city/trips.js';
import {makeSurvey} from '../src/city/ribbon.js';
globalThis.location={search:'?city=1&survey=1'};
const {installChapters}=await import('../src/city/chapters.js');
const {layout}=await import('../src/city/survey.js');
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
const {roads}=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
const previous=['winter','cups','vera','rustaveli'];
function chapters(linked=true){
 const actions=[],payments=[],rides=[];
 const player={mode:'walk',grounded:true,pos:new Vector3(),addInteractable:a=>actions.push(a)};
 const u={...layout(roads),roads,ground:()=>2};
 if(linked)u.installMastStory=(_,finish)=>{
  let saved,done;
  return {start(){assert.ok(!done);saved={...saved,running:true}},get running(){return saved?.running},
   snapshot(){return saved},restore(s,d){saved=s;done=d},update(){},finish(){saved.running=false;finish()}}
 };
 const g={ai:{enemies:[],placePost:()=>null},bus:new Bus(),player,world:{uptown:u,groundAt:u.ground},
  scene:new Scene(),mission:{id:'stairs'},story:{roaming:true},state:'playing',ui:{toast(){},subtitle(){}},
  city:{funicular:{board:cb=>rides.push(cb)},progression:{award:id=>payments.push(id)},save:()=>true}};
 const ch=installChapters(g);g.bus.emit('reset');
 return {ch,payments,rides,ticket:actions.find(a=>a.id==='mast'),visit:actions.find(a=>a.id==='summit')}
}
test('old away mast saves resume the existing operation and return exactly once',()=>{
 for(const completed of [false,true]){
  const s={mission:'stairs',difficulty:'rebel',survey:true,checkpoint:{story:{roaming:true}},chapters:{done:previous,away:'mast'}};
  const entries=new Map([[cityKey,JSON.stringify(s)],[tripKey('mast'),JSON.stringify({mission:'mast',difficulty:'rebel',step:2})]]);
  const store={getItem:k=>entries.get(k),setItem:(k,v)=>entries.set(k,v)};
  assert.equal(fieldTrip(s).id,'mast');
  assert.equal(tripLaunch('?mission=mast&trip=mast',store).from.step,2);
  assert.ok(returnTrip('mast',completed,store));assert.ok(!returnTrip('mast',true,store));
  const data=JSON.parse(entries.get(cityKey));assert.equal(fieldTrip(data),null);
  const {ch,payments,ticket,visit,rides}=chapters();ch.restore(data.chapters);
  assert.equal(!!ticket.enabled(),!completed);assert.equal(!!visit.enabled(),completed);
  ch.update(.1);ch.update(.1);
  if(!completed){
   ticket.onUse();assert.equal(ch.snapshot().away,null);assert.ok(!ch.running);
   rides[0]();assert.ok(ch.running);assert.ok(visit.enabled());
   ch.mast.finish();ch.update(.1)
  }
  const snapshot=ch.snapshot();ch.restore(snapshot);ch.update(1);
  assert.deepEqual(payments,['mission:mast']);assert.deepEqual(snapshot.done,[...previous,'mast'])
 }
});
test('completed city games retain free roam without replaying an award',()=>{
 const {ch,ticket,visit,payments,rides}=chapters();
 ch.restore({done:[...previous,'mast']});ch.update(.5);
 assert.ok(!ticket.enabled()&&visit.enabled());visit.onUse();
 assert.deepEqual(rides,[null]);assert.deepEqual(payments,[]);assert.ok(!ch.running);
 assert.equal(ch.target(),null)
});
test('return through compact layout keeps survey casualties and supplies',()=>{
 const mast={guards:{'mast-path':{hp:0}},equipment:{used:['mast-ammo-0']},running:false};
 const compact=chapters(false).ch;compact.restore({done:previous,mast});
 const survey=chapters().ch;survey.restore(compact.snapshot());
 assert.deepEqual(survey.snapshot().mast,mast)
});
