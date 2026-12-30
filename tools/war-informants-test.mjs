import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
globalThis.location={search:'?city=1'};
const {ledger}=await import('../src/city/progression.js');
const {installWar}=await import('../src/city/war.js');
const {PLACES}=await import('../src/city/war-plan.js');
const {installInformants}=await import('../src/city/war-informants.js');

// Exercise a conversation and the real receipt ledger without a renderer.
function visit({id='stairs-informant',receipts=[],money=60,interrupt=false,save,armed=false,watched=false}={}){
 const progress=ledger(),lines=[],pos=new Vector3(),prompts=[];
 for(const key of receipts)progress.award(key,{});
 const progression=ledger();progression.restore(save??{...progress.snapshot(),cash:money});
 const start=progression.cash;
 const uptown={survey:true,war:PLACES,lines:Array(10).fill([[0,0],[4000,0]]),along:(_,s,o=0)=>[s,o]};
 const g={state:'playing',mission:{id:'stairs'},story:{roaming:true},world:{uptown,groundAt:()=>0},
  city:{progression},bus:{emit(){},on(k,f){if(k==='reset')f()}},weapons:{holstered:!armed},
  player:{pos,eye:()=>pos,grounded:true,mode:'walk',addInteractable:q=>prompts.push(q)},
  physics:{lineOfSight:()=>true},ai:{enemies:watched?[{alive:true,pos,eye:pos}]:[]},
  ui:{toast(){},subtitle:(_,line)=>lines.push(line)}};
 const w=g.city.war=installWar(g);
 const api=installInformants(g),q=api.list.find(a=>a.id===id);
 q.actor={root:{position:pos.clone(),rotation:{y:0}}};q.place={s:0};
 const prompt=()=>prompts.find(k=>k.id.startsWith('war-'+id)&&k.enabled());
 const offer=prompt();offer?.onUse();
 if(offer)for(let i=0;i<83;i++){
  if(interrupt&&i===20)g.story.roaming=false;
  api.update(.1)
 }
 return {lines,paid:start-progression.cash,save:progression.snapshot(),done:w.done(id),known:w.list(q.district).every(t=>w.known(t.id)),offer,prompt}
}

test('the Sololaki neighbour names Gigo but can read his signature only after seizing the records',()=>{
 const before=visit({receipts:['raid:1','fort:radio']});
 assert.match(before.lines[0],/brother Gigo.*yard.*soup/);
 assert.doesNotMatch(before.lines.join(' '),/signed|records/);
 const after=visit({receipts:['fort:prison']});
 assert.equal(after.paid,60);
 assert.match(after.lines[0],/Gigo Maisuradze.*records/);
 assert.match(after.lines[1],/signed for his coat.*No more calls.*map/);
 assert.ok(after.done&&after.known);
 assert.equal(after.prompt(),undefined);
 const poor=visit({receipts:['fort:prison'],money:0});
 assert.equal(poor.done,false);assert.deepEqual(poor.lines,[])
});

test('losing the speaker before he reads the page grants no report or district reveal',()=>{
 const stop=visit({receipts:['fort:prison'],interrupt:true});
 assert.equal(stop.lines.length,1);
 assert.equal(stop.done,false);
 assert.equal(stop.known,false)
});

test('a prepaid conversation survives repeated interruptions without paying twice or unlocking another neighbour',()=>{
 const first=visit({money:120,interrupt:true});
 assert.equal(first.paid,60);
 const retry=visit({save:first.save,interrupt:true});
 assert.equal(retry.paid,0);
 assert.equal(retry.lines.length,1);
 assert.deepEqual(retry.save,first.save);
 assert.equal(visit({id:'liberty-informant',save:retry.save}).paid,60);
 const finish=visit({save:retry.save});
 assert.equal(finish.paid,0);
 assert.ok(finish.done&&finish.known);
 assert.equal(finish.save.xp,100);
 assert.equal(visit({save:finish.save}).offer,undefined)
});

test('a broke returning player must still holster and wait until the soldiers look away',()=>{
 const {save}=visit({interrupt:true});
 assert.equal(save.cash,0);
 for(const blocked of [{armed:true},{watched:true}]){
  const r=visit({save,...blocked});
  assert.deepEqual(r.lines,[]);assert.deepEqual(r.save,save);
  assert.ok(!r.done&&!r.known)
 }
 const finish=visit({save});
 assert.doesNotMatch(finish.offer.text,/₾/);
 assert.ok(finish.done&&finish.known)
});

test('a local picket still waives the fee and completed conversations stay closed',()=>{
 const receipts=['fort:prison','war:stairs-outpost-1'];
 const free=visit({receipts,money:0});
 assert.equal(free.paid,0);assert.ok(free.known&&free.done);assert.match(free.lines[0],/records/);
 const replay=visit({receipts:[...receipts,'war:stairs-informant']});
 assert.equal(replay.offer,undefined);assert.equal(replay.paid,0);assert.deepEqual(replay.lines,[])
});

test('a different district keeps its own voice and fee',()=>{
 const other=visit({id:'liberty-informant',receipts:['fort:prison','war:stairs-outpost-1']});
 assert.match(other.lines[0],/Flour/);assert.equal(other.paid,60);assert.ok(other.done)
})
test('After talking, the Lermontov neighbour takes the clear side of the picket even after a capture',async()=>{
 const {readFileSync}=await import('node:fs');
 const {makeSurvey,roadHeight}=await import('../src/city/ribbon.js');
 const {along,layout}=await import('../src/city/survey.js');
 const {warPlaces}=await import('../src/city/war-plan.js');
 const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
 Object.assign(u,layout(u.roads),{ground:roadHeight,along,survey:true});
 u.war=warPlaces(u);
 u.outposts=u.war.filter(q=>q.kind==='outpost');
 for(const s of u.outposts)s.inside=(x,z)=>{const [m,n]=s.local(x,z);return Math.abs(m)<5.25&&n>-3.8&&n<3.75};
 const picket=u.outposts.find(s=>s.id==='stairs-outpost-2');
 for(const captured of [false,true]){
  const pos=new Vector3(),progression=ledger();
  progression.restore({...progression.snapshot(),cash:60});
  const g={state:'playing',mission:{id:'stairs'},story:{roaming:true},world:{uptown:u,groundAt:roadHeight},
   city:{progression},bus:{emit(){},on(){}},weapons:{holstered:true},
   player:{pos,eye:()=>pos,grounded:true,mode:'walk'},physics:{lineOfSight:()=>true},
   ai:{enemies:[]},ui:{toast(){},subtitle(){}}};
  const war=g.city.war=installWar(g);
  if(captured)war.take(picket.id);
  const api=installInformants(g),q=api.list.find(a=>a.id==='stairs-informant');
  q.place=q.spots.find(s=>s.s===147);
  const at=s=>{const [x,z]=u.along(q.line,s,q.off);return new Vector3(x,roadHeight(x,z),z)};
  const old=at(169);assert.ok(picket.inside(old.x,old.z));
  pos.copy(at(146));q.actor={root:{position:at(147),rotation:{y:0}}};
  api.confront(q);
  for(let i=0;i<350;i++){
   api.update(.1);const a=q.actor.root.position;
   assert.ok(!picket.inside(a.x,a.z))
  }
  assert.equal(q.dir,-1);assert.ok(q.s<114&&war.done(q.id))
 }
});
