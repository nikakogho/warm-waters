import {test} from 'node:test';
import assert from 'node:assert/strict';
import {trips,nextTrip,tripName,tripLabel,tripLaunch,fieldTrip,departureURL,returnTrip,cityKey,tripKey} from '../src/city/trips.js';

function profile(){
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 const save={mission:'stairs',difficulty:'rebel',checkpoint:{story:{roaming:true}},chapters:{away:null,done:[]},life:{turretOff:true}};
 const put=()=>storage.setItem(cityKey,JSON.stringify(save));
 put();
 return {save,storage,put,read:()=>JSON.parse(storage.getItem(cityKey))}
}
const query=id=>'?trip='+id+'&mission='+id;
test('only the current physical departure starts an operation',()=>{
 const {storage,save,put,read}=profile();
 for(const t of trips){
  const {id}=t;
  assert.ok(tripName(t));
  assert.equal(nextTrip(save.chapters).id,id);
  assert.equal(tripLaunch(query(id),storage),null);
  save.chapters.away=id;put();
  assert.equal(tripLaunch(query(id),storage).mission,id);
  assert.equal(tripLaunch('?mission='+id,storage),null);
  assert.ok(returnTrip(id,true,storage));
  assert.equal(returnTrip(id,true,storage),false);
  save.chapters=read().chapters;
  assert.equal(save.chapters.pending,id);
  assert.equal(read().life.turretOff,true)
 }
 assert.equal(nextTrip(read().chapters),undefined)
});
test('abandoning a chapter does not pay out or alias chapter replay saves',()=>{
 const {storage,save,put,read}=profile();
 save.chapters.away='winter';put();
 storage.setItem('warm-water-checkpoint:winter',JSON.stringify({difficulty:'rebel',mission:'winter'}));
 assert.equal(tripLaunch(query('winter'),storage).from,null);
 storage.setItem(tripKey('winter'),JSON.stringify({mission:'winter',difficulty:'rebel',test:42}));
 assert.equal(tripLaunch(query('winter'),storage).from.test,42);
 assert.equal(returnTrip('winter',false,storage),true);
 assert.deepEqual(read().chapters,{away:null,done:[]})
});

test('continue resumes a live trip and drops city-only URL flags',()=>{
 const {storage,save,put,read}=profile();
 save.survey=true;save.chapters.away='winter';put();
 const t=fieldTrip(save);
 const url=departureURL('http://localhost/?city=1&cityNew=1&auto=1&survey=1&entrance=street&hold=1',t.id,save.difficulty);
 assert.deepEqual(Object.fromEntries(url.searchParams),{hold:'1',mission:'winter',trip:'winter',diff:'rebel'});
 assert.equal(tripLaunch(url.search,storage).trip,t.id);
 assert.equal(fieldTrip({...save,mission:'baths'}),null);
 assert.equal(fieldTrip({...save,chapters:{away:'mast',done:[]}}),null);
 assert.ok(returnTrip('winter',true,storage));
 assert.equal(fieldTrip(read()),null);
 assert.equal(read().survey,true)
});

test('the tower meeting is at the lower station only in survey mode',()=>{
 const mast=trips.find(t=>t.id==='mast');
 assert.match(tripLabel(mast,true),/Lower funicular/);
 assert.match(tripLabel(mast,false),/Tower substation/);
 assert.match(tripLabel(trips[0],true),/Freedom Square/)
});
