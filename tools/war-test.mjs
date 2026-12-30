// A district is free when its base, all its outposts and its main mission are done; everything else only thins the army out.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
globalThis.location={search:'?city=1'};
const {Bus}=await import('../src/core/bus.js'),{ledger}=await import('../src/city/progression.js'),{installWar}=await import('../src/city/war.js'),{installTerritories}=await import('../src/city/territories.js');
const {DISTRICTS,KINDS,PLACES,INFORMANTS,warPlaces}=await import('../src/city/war-plan.js'),{fortSites}=await import('../src/city/fort-sites.js');
const {makeSurvey,roadHeight}=await import('../src/city/ribbon.js'),{along}=await import('../src/city/survey-sites.js'),{districtAt}=await import('../src/city/occupation.js'),{armySites}=await import('../src/city/army-sites.js'),{BUSY}=await import('../src/city/parked-cars.js'),{layout}=await import('../src/city/survey.js');
const geo=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
const u=Object.assign({},geo,layout(geo.roads),{ground:roadHeight,survey:true,along});u.forts=fortSites(u);u.war=warPlaces(u);u.army=armySites(u,BUSY);
function city(){const bus=new Bus(),said=[];bus.onError=e=>{throw e};const g={bus,world:{uptown:u},ui:{toast:t=>said.push(t)},city:{requestSave(){}}};
 g.city.progression=ledger(c=>bus.emit('progress:change',c));g.city.war=installWar(g);g.city.territories=installTerritories(g);
 const all=d=>g.city.war.list(d),win=t=>t.kind==='base'?g.city.progression.award('fort:'+t.id,{}):g.city.war.take(t.id);
 return {g,said,w:g.city.war,t:g.city.territories,all,win,main:d=>g.city.progression.award('mission:'+DISTRICTS[d].main,{})}}
const required=l=>l.filter(t=>KINDS[t.kind].required);
test('hosted replay locks only its authored guard roster and keeps the occupied street',()=>{
 for(const district of ['stairs','vera','rustaveli','mast']){
  const id=DISTRICTS[district].main,{g,w}=city();
  const pressure=w.density(district),prior=city().w;
  assert.equal(prior.lock(id),2);
  g.replayId=id;
  assert.equal(w.force(id),1);
  assert.equal(w.lock(id),1);
  w.restore(prior.snapshot());
  assert.equal(w.force(id),1);
  assert.equal(w.lock(id),1);
  assert.equal(w.progress(district).lockedForce,1);
  assert.equal(w.snapshot().locks[id],1);
  assert.equal(w.density(district),pressure);
  assert.equal(w.left(district),1);
  assert.equal(w.free(district),false);
  assert.equal(w.force('winter'),2);
  assert.equal(prior.force(id),2)
 }
});
test('neither the base, nor all required places, nor the mission alone frees a district; together they do, in any order',()=>{
 for(const d of Object.keys(DISTRICTS)){
  const a=city();for(const t of required(a.all(d))){assert.ok(!a.w.free(d));assert.ok(a.win(t))}
  assert.ok(!a.w.free(d),d);assert.equal(a.t.status(d).state,'contested');a.main(d);assert.ok(a.w.free(d));assert.equal(a.t.status(d).state,'liberated');
  const b=city();b.main(d);assert.ok(!b.w.free(d));for(const t of required(b.all(d)))b.win(t);assert.ok(b.t.liberated(d));
  for(const other of Object.keys(DISTRICTS))if(other!==d)assert.equal(b.w.left(other),1,'every district is its own war')
 }
});
test('the army thins out with every place, and the main mission shrinks from twice its men to the authored number',()=>{
 for(const d of Object.keys(DISTRICTS)){
  const {w,all,win,g}=city(),chapter=DISTRICTS[d].main;let last=w.density(d),f=w.force(chapter);assert.equal(f,2);assert.equal(last,1.5);
  for(const t of all(d)){win(t);assert.ok(w.density(d)<last&&w.force(chapter)<f);last=w.density(d);f=w.force(chapter)}
  assert.equal(f,1);assert.ok(last<.4&&last>0);assert.equal(w.take(all(d).at(-1).id),false,'only once');assert.equal(g.city.war.density('baths'),0)
 }
});
test('a mission under way keeps its force, also across a save',()=>{
 const {w,all,win}=city();w.lock('vera');for(const t of all('vera'))win(t);assert.equal(w.force('vera'),2);
 const s=JSON.parse(JSON.stringify(w.snapshot())),b=city();b.w.restore(s);assert.equal(b.w.force('vera'),2);b.w.unlock('vera');b.w.restore({v:1,locks:{vera:9,nothing:2}});assert.equal(b.w.force('vera'),2)
});
test('districts freed in an old save stay free, a new save never frees one by the old rule',()=>{
 const a=city();for(const k of ['mission:stairs','fort:depot','relay:0','mission:rustaveli'])a.g.city.progression.award(k,{});
 a.w.restore(undefined);assert.ok(a.w.free('stairs')&&a.w.free('liberty')&&!a.w.free('rustaveli'));
 const b=city();for(const k of ['mission:stairs','fort:depot','relay:0'])b.g.city.progression.award(k,{});b.w.restore({v:1,kept:[],locks:{}});assert.ok(!b.w.free('stairs')&&!b.w.free('liberty'))
});
test('an outpost takes the street around it along, the rest of the district stays held',()=>{
 for(const d of Object.keys(DISTRICTS)){
  const {w,all,win}=city(),first=all(d).find(t=>t.kind==='outpost');assert.ok(w.holds(first,d));win(first);assert.ok(!w.holds(first,d));
  for(const t of all(d))if(t.kind==='outpost'&&t!==first)assert.ok(w.holds(t,d));
  const beats=u.army.beats.filter(q=>q.district===d);if(beats.length>3)assert.ok(beats.some(q=>w.holds(q,d)),d)
 }
});
test('supply, tower, lockup and reserve stop working when their places are gone, or with the base that does the same',()=>{
 const {w,win}=city();
 assert.ok(w.works('supply','liberty'));win(w.get('depot'));assert.ok(!w.works('supply','liberty'));
 assert.ok(w.works('lockup','liberty'));win(w.get('liberty-lockup'));assert.ok(!w.works('lockup','liberty'));assert.ok(w.works('lockup','vera'));
 assert.ok(w.works('reserve','stairs'),'comes from next door')
});
test('every place lies in its district, apart from the others and off the road',()=>{
 const list=[...u.war,...u.forts];
 for(const q of u.war){
  assert.equal(districtAt(q,true),q.district,q.id);assert.ok(u.distance(q.x,q.z)>10,q.id+' '+u.distance(q.x,q.z));
  for(const o of list)if(o!==q)assert.ok(Math.hypot(o.x-q.x,o.z-q.z)>80,q.id+' '+o.id)
  const [m,n]=q.local(...Object.values(q.at(3,2)).filter((_,i)=>i!==1));assert.ok(Math.abs(m-3)<.01&&Math.abs(n-2)<.01)
 }
 assert.equal(new Set([...PLACES,...INFORMANTS].map(q=>q.id)).size,PLACES.length+INFORMANTS.length)
});
test('the map lists the base and outposts from the start, the rest once known, his own district first',async()=>{
 const {operations}=await import('../src/ui/operations-map.js'),{warLines,sectorReports}=await import('../src/ui/district-map.js'),{w,g,win}=city(),n=()=>operations(g.city,true,'vera');
 g.city.forts={sites:u.forts.map(f=>({...f}))};let list=n();assert.ok(list.length>=5+14&&!list.some(q=>q.kind==='Informant'||q.kind==='Supply dump'));assert.equal(list[0].district,'vera');
 w.reveal('vera');list=n();assert.ok(list.some(q=>q.site==='vera-supply'));assert.equal(list.filter(q=>q.district==='mast').length,3);
 win(w.get('vera-supply'));assert.match(n().find(q=>q.site==='vera-supply').status,/Dealt/);
 const s=JSON.parse(JSON.stringify(w.snapshot())),b=city();b.w.restore(s);assert.ok(b.w.known('vera-tower')&&!b.w.known('mast-tower'));
 const lines=warLines(sectorReports(g).find(q=>q.id==='vera'));assert.ok(lines[0][1].some(t=>/Outposts 0 \/ 3/.test(t))&&lines[0][1].some(t=>/Lamp Nine · about 1\.\d× the men/.test(t))&&lines[1][1].includes('✓ Supply dump'))
});
test('every informant has a place in his district, off the road',async()=>{
 const {informantSpots}=await import('../src/city/war-informants.js');for(const q of informantSpots(u)){assert.ok(q.spots.length>=2,q.id);for(const k of q.spots)assert.ok(u.distance(k.x,k.z)>5.5,q.id)}
});

test('Compact save round trip preserves full-scale progress without granting pre-war liberation',()=>{
 const {g,w,all,win}=city();
 g.city.progression.award('mission:stairs',{});
 const supply=all('vera').find(t=>t.kind==='supply');
 w.know(supply.id);w.lock('vera');win(all('vera').find(t=>t.kind==='outpost'));
 const compact=installWar({...g,world:{uptown:{}}});
 assert.equal(compact.active,false);
 const serial=s=>JSON.parse(JSON.stringify(s));
 compact.restore(serial(w.snapshot()));
 const back=installWar(g);back.restore(serial(compact.snapshot()));
 assert.ok(!back.free('stairs'));assert.ok(back.known(supply.id));assert.equal(back.force('vera'),2);assert.equal(back.progress('vera').lockedForce,2);
 back.unlock('vera');assert.ok(back.force('vera')<2)
});
test('Fresh Compact saves are versioned, legacy Compact saves retain only existing victories',()=>{
 const {g}=city(),compact=installWar({...g,world:{}});
 g.city.progression.award('mission:stairs',{});
 const fresh=installWar(g);fresh.restore(compact.snapshot());assert.ok(!fresh.free('stairs'));
 compact.restore(undefined);
 g.city.progression.award('fort:depot',{});g.city.progression.award('relay:0',{});
 const back=installWar(g);back.restore(compact.snapshot());
 assert.ok(back.free('stairs'));assert.ok(!back.free('liberty'))
});

test('Sololaki lists Two Cups and its next required trip after the military sites fall',async()=>{
 const {warLines,sectorReports}=await import('../src/ui/district-map.js'),{g,all,win,w,main}=city();
 const report=id=>sectorReports(g).find(q=>q.id===id);
 for(const site of required(all('stairs')))win(site);
 g.city.chapters={nextId:'winter'};
 const q=report('stairs');
 assert.equal(q.state,'contested');
 assert.match(warLines(q)[0][1].at(-1),/Two Cups/);
 assert.match(q.chapter.hint,/Finish The Second Winter to unlock Two Cups.*Freedom Square · Gudauri bus/s);
 assert.match(report('mast').chapter.hint,/Last Dispatch.*The Second Winter/s);
 g.city.chapters.nextId='cups';
 assert.match(report('stairs').chapter.hint,/Two Cups · Sololaki · Kitchen courtyard/);
 w.lock('cups');assert.equal(report('stairs').chapter.hint,undefined);
 main('stairs');assert.equal(report('stairs').state,'liberated')
});
