// The army's patrols on the road without a screen: they appear out of sight, keep to their district, never stand still for good
// and make room for ordinary cars when the district is free.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {Scene,Vector3} from 'three';
globalThis.location={search:'?city=1'};
const {Bus}=await import('../src/core/bus.js'),{makeSurvey,roadHeight}=await import('../src/city/ribbon.js'),{layout}=await import('../src/city/survey.js'),{fortSites}=await import('../src/city/fort-sites.js');
const {patrolLoop}=await import('../src/city/supply-road.js');
const {armySites,GATES,ROUNDS}=await import('../src/city/army-sites.js'),{BUSY,parkedRow}=await import('../src/city/parked-cars.js'),{installLife}=await import('../src/city/life.js'),{boulevardCircuit}=await import('../src/city/survey-life.js');
const {districtAt}=await import('../src/city/occupation.js'),{along}=await import('../src/city/survey-sites.js');
const geo=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
const u=Object.assign({},geo,layout(geo.roads),{ground:roadHeight,survey:true});u.forts=fortSites(u);u.army=armySites(u,BUSY);
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// Traffic rolls dice. Here the dice are the same every time, so that a failure can be repeated: SEED=17 node --test tools/army-traffic-test.mjs
const SEEDS=process.env.SEED?[+process.env.SEED]:[1,2,3];let dice=1;
const seed=s=>{dice=s*7919+1};
Math.random=()=>{dice=dice+0x6D2B79F5|0;let t=Math.imul(dice^dice>>>15,1|dice);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
// The player stands on the asphalt, and drivers wait for somebody who does. `aloft` puts him out of their way, but not out of sight
const aloft=P=>{P.pos.y+=30};
function town(freed,s0=1000,presence){
 const world={uptown:u,groundAt:roadHeight},[x,z]=along(u.roads[0],s0,5);
 const P={pos:new Vector3(x,roadHeight(x,z),z),yaw:0,mode:'walk',addInteractable(){},eye(){return this.pos.clone().setY(this.pos.y+1.7)}};
 const g={world,scene:new Scene(),bus:new Bus(),state:'playing',mission:{id:'stairs'},story:{roaming:true},vehicles:{cars:[],raycast:()=>null},player:P,physics:{lineOfSight:()=>true},weapons:{fx:{},enemyFire(){}}};
 if(presence)g.difficulty={presence};
 g.city={territories:{liberated:d=>freed.has(d)}};
 const life=g.city.life=installLife(g,{road:boulevardCircuit(world),walkers:[],crossing:[],crowd(){},offsets:[0,-18,-600,-1200,-1800]});
 return {g,life,P,out:()=>life.traffic.filter(a=>a.extra&&!a.away)}
}
test('checkpoints stand in every district that starts occupied, parked army vehicles clear of each other and of the Ladas',()=>{
 assert.equal(u.army.gates.length,GATES.length);
 for(const d of ['liberty','rustaveli','vera','mast']){assert.ok(u.army.gates.some(q=>q.district===d),d);assert.ok(u.army.vehicles.filter(q=>q.district===d).length>=3,d)}
 for(const q of u.army.vehicles)for(const o of parkedRow(u))assert.ok(near(q,o)>7,q.id+' '+o.id);
 // the yard passages and roof runs beside the avenue open here (side-routes.js)
 for(const [x,z] of [[-487,-229],[-626,-286],[-702,-330],[-641,-376],[-690,-528]])for(const q of [...u.army.gates,...u.army.vehicles])assert.ok(near(q,{x,z})>30,q.id);
 for(const {district,pts} of u.army.loops)for(const p of pts)assert.equal(districtAt(p,true),district)
});
test('an occupied avenue has patrols within a minute, none of them appears or goes in sight, none drives into a free district',()=>{
 for(const s of SEEDS){seed(s);
 const freed=new Set(['baths','stairs']),{g,life,P,out}=town(freed),was=new Map();let most=0,seen=new Set();
 life.update(1/30);for(const a of out())was.set(a.id,1);assert.ok(out().some(a=>a.army),'there on loading');
 for(let i=0;i<30*150;i++){
  const s=1000+i/30*10%1000,[x,z]=along(u.roads[0],s,20);if(i%30===0)P.pos.set(x,roadHeight(x,z),z);
  const before=new Map(life.traffic.map(a=>[a.id,a.mesh.position.clone()]));life.update(1/30);
  for(const a of life.traffic)if(a.extra){
   const on=!a.away;if(on&&!was.get(a.id))assert.ok(near(a.mesh.position,P.pos)>185,'appeared at '+near(a.mesh.position,P.pos));
   if(!on&&was.get(a.id))assert.ok(near(before.get(a.id),P.pos)>185,'went at '+near(before.get(a.id),P.pos));
   was.set(a.id,on);if(on&&a.army){assert.ok(!freed.has(districtAt(a.mesh.position,true)));if(near(a.mesh.position,P.pos)<120)seen.add(a.id)}
   if(on)assert.ok(a.army||freed.has(districtAt(a.mesh.position,true)))
  }
  most=Math.max(most,out().filter(a=>a.army).length)
 }
 assert.ok(most>=3&&most<=4,'seed '+s+' '+most);assert.ok(seen.size>=1,'seed '+s+' '+[...seen].join())
 }
});
test('the harder the level, the more of the army is on the road; a change of level takes a group away out of sight only',()=>{
 for(const s of SEEDS){seed(s);
 const seen={};
 for(const k of [.65,1,1.6]){
  const {life,P,out}=town(new Set(['baths','stairs']),1300,k);aloft(P);let sum=0,n=0;const ids=new Set();
  for(let i=0;i<20*600;i++){life.update(1/20);if(i%20)continue;const l=out().filter(a=>a.army);sum+=l.length;n++;for(const a of l)ids.add(a.id.replace(/-\d$/,''))}
  seen[k]={mean:sum/n,ids}
 }
 console.log('seed',s,Object.entries(seen).map(([k,s])=>k+': '+s.mean.toFixed(1)+' of '+[...s.ids].join(' ')).join(' | '));
 assert.ok(seen[.65].mean<seen[1].mean&&seen[1].mean<seen[1.6].mean);
 assert.ok(seen[.65].ids.has('patrol-supply')&&!seen[.65].ids.has('patrol-convoy')&&!seen[1].ids.has('patrol-convoy-b')&&seen[1.6].ids.has('patrol-convoy-b')&&seen[1.6].ids.has('patrol-patrol-b'));
 for(const k in seen)assert.ok(!seen[k].ids.has('patrol-raid'),'nobody sent for that truck');
 const {g,life,P,out}=town(new Set(['baths','stairs']),1300,1.6),extra=()=>out().filter(a=>/-b-/.test(a.id));aloft(P);
 for(let i=0;i<20*60&&!extra().length;i++)life.update(1/20);assert.ok(extra().length);g.difficulty={presence:1};let was=extra().map(a=>[a,a.mesh.position.clone()]);
 for(let i=0;i<20*400;i++){life.update(1/20);for(const [a,p] of was)if(a.away)assert.ok(near(p,P.pos)>185,'went at '+near(p,P.pos));was=extra().map(a=>[a,a.mesh.position.clone()])}
 assert.equal(extra().length,0,'seed '+s+' '+extra().map(a=>a.id+' '+Math.round(near(a.mesh.position,P.pos))))
 }
});
test('every district has the traffic its garrison can still pay for, and no lorries without a supply dump',()=>{
 for(const s of SEEDS){
  const mean=(k,density,supply=true)=>{seed(s);const {g,life,P,out}=town(new Set(['baths','stairs']),1500,k),ids=new Set();aloft(P);let sum=0,n=0;
   g.city.war={active:true,density:d=>['baths','stairs'].includes(d)?0:density,works:(kind,d)=>kind!=='supply'||supply};
   for(let i=0;i<20*260;i++){life.update(1/20);if(i%20)continue;const l=out().filter(a=>a.army);sum+=l.length;n++;for(const a of l)ids.add(a.id)}return {n:sum/n,ids:[...ids]}};
  const full=mean(1,1.5),half=mean(1,.9),low=mean(1,.35),dry=mean(1,1.5,false),hard=mean(1.6,1.5);
  console.log('seed',s,...[full,half,low,dry,hard].map(q=>q.n.toFixed(1)));
  assert.ok(full.n>half.n&&half.n>low.n&&low.n>0,'seed '+s);assert.ok(hard.ids.some(a=>/patrol-patrol-c/.test(a))&&!full.ids.some(a=>/patrol-patrol-c/.test(a)));
  assert.ok(dry.n>0&&dry.ids.every(a=>/patrol-patrol/.test(a)),'seed '+s+' '+dry.ids)
 }
});
test('the supply dump falls while its lorries are out: they go on, none starts after them',()=>{
 for(const s of SEEDS){seed(s);const {g,life,P,out}=town(new Set(['baths','stairs']),1300);aloft(P);let supply=true;g.city.war={active:true,density:()=>1,works:k=>k!=='supply'||supply};
  const lorry=()=>out().filter(a=>a.army==='truck').map(a=>a.id);for(let i=0;i<20*60&&!lorry().length;i++)life.update(1/20);const was=new Set(lorry());assert.ok(was.size,'seed '+s);supply=false;
  for(let i=0;i<20*400;i++){life.update(1/20);const now=lorry();for(const id of now)assert.ok(was.has(id),'seed '+s+' '+id+' started');for(const id of was)if(!now.includes(id))was.delete(id)}}
});
test('the regular supply convoy stays in barracks when no dump is left, and comes back with one',()=>{
 seed(1);const {g,life,P}=town(new Set(['baths','stairs']),300);aloft(P);g.physics.lineOfSight=()=>false;let supply=false;g.city.war={active:true,density:()=>1,works:k=>k!=='supply'||supply};
 const pair=life.traffic.slice(0,2);for(let i=0;i<20*400&&!pair.every(a=>a.away);i++)life.update(1/20);assert.ok(pair.every(a=>a.away));supply=true;for(let i=0;i<20*60;i++)life.update(1/20);assert.ok(pair.every(a=>!a.away))
});
test('no group is put on top of another one, and none drives into another',()=>{
 for(const s of SEEDS)for(const [s0,level] of [[700,1.6],[1300,1],[1300,1.6],[2500,1.6]]){
  seed(s);const {life,P,out}=town(new Set(['baths','stairs']),s0,level);aloft(P);
  for(let i=0;i<20*240;i++){life.update(1/20);if(i%10)continue;const l=out();
   for(const a of l)for(const b of l)if(a.id<b.id&&!(a.ghost>0)&&!(b.ghost>0))assert.ok(near(a.mesh.position,b.mesh.position)>2.9,'seed '+s+' at '+s0+': '+a.id+' in '+b.id+' after '+i/20+' s')}
 }
});
test('nobody stands still for good in twenty minutes of traffic',()=>{
 for(const [freed,s0,level] of [[['baths','stairs'],1300,1.6],[['baths','stairs'],700,1.6],[['baths','stairs'],2500,1.6],[['baths','stairs'],1300],[['baths','stairs'],700],[['baths','stairs','liberty','rustaveli','vera','mast'],1300],[['baths','stairs'],2500]]){
  seed(SEEDS[0]);const {life,P}=town(new Set(freed),s0,level),still=new Map();aloft(P);let worst=0,who='';
  for(let i=0;i<20*1200;i++){life.update(1/20);if(i%20)continue;for(const a of life.traffic){const n=a.away||a.speed>.4?0:(still.get(a.id)||0)+1;still.set(a.id,n);if(n>worst){worst=n;who=a.id}}}
  console.log(s0,freed.length,'level',level||1,'longest stop',worst,'s',who);assert.ok(worst<45,who+' '+worst)
 }
});
test('a district that is freed loses its patrols as soon as they are out of sight, and ordinary cars take their place',()=>{
 for(const s of SEEDS){
  seed(s);const freed=new Set(['baths','stairs']),{g,life,P,out}=town(freed,1300);aloft(P);for(let i=0;i<60*20;i++)life.update(1/20);assert.ok(out().some(a=>a.army),'seed '+s);
  freed.add('rustaveli');g.physics.lineOfSight=()=>false;for(let i=0;i<20*20;i++)life.update(1/20);
  // cars come and go all the time: count them over a minute, not at one moment
  let sum=0,most=0;for(let i=0;i<60*20;i++){life.update(1/20);if(i%20)continue;const n=out().filter(a=>!a.army).length;sum+=n;most=Math.max(most,n);
   assert.ok(!out().some(a=>a.army&&districtAt(a.mesh.position,true)==='rustaveli'&&near(a.mesh.position,P.pos)>75),'seed '+s+': a patrol stays')}
  assert.ok(most>=4&&sum/60>=2.5,'seed '+s+': cars '+most+', mean '+sum/60)
 }
});
test('a save holds the regular traffic only and reload does not summon replacement patrols',()=>{
 const {life,out}=town(new Set(['baths','stairs']),1300);for(let i=0;i<200;i++)life.update(1/20);
 const s=JSON.parse(JSON.stringify(life.snapshot()));assert.ok(s.traffic.length&&!s.traffic.some(a=>/^(patrol|town)-/.test(a.id)));
 const patrol=out().find(a=>a.army);patrol.ghost=1;patrol.jam=3;
 life.restore(s);assert.equal(out().length,0);assert.equal(patrol.ghost,0);assert.equal(patrol.jam,0);life.update(1/20);assert.ok(!out().some(a=>a.army));
 assert.ok(s.patrolSchedule.soloDelay>=60)
});

test('patrols stay smoothly on their own side in the sharp bends',()=>{
 for(const [name,route,from,to] of ROUNDS){
  const line=u.roads[route],pts=patrolLoop({uptown:u,groundAt:roadHeight},line,from,to).pts,n=pts.length;let least=9;
  for(const [i,p] of pts.entries()){
   const a=pts[(i+1)%n],b=pts[(i+n-1)%n];
   const turn=Math.abs(Math.atan2((p.x-b.x)*(a.z-p.z)-(p.z-b.z)*(a.x-p.x),(p.x-b.x)*(a.x-p.x)+(p.z-b.z)*(a.z-p.z)));
   assert.ok(turn<Math.PI*2/9,name+' '+i);
   let d=1e9,at=0;for(let s=from;s<to;s++){const [x,z]=along(line,s),q=Math.hypot(p.x-x,p.z-z);if(q<d){d=q;at=s}}
   if(at>from+14&&at<to-14)least=Math.min(least,d)
  }
  assert.ok(least>1.4,name+' '+least)
 }
});

test('a returning supply pair waits for clear road under both vehicles',async()=>{
 const {bypass}=await import('../src/city/army-traffic.js');
 const {g,life}=town(new Set(),1300);
 const pair=life.traffic.slice(0,2),road=pair[0].road;
 const lead=road.pts[Math.floor(pair[0].s/road.step)];
 g.player.pos.copy(lead).add(new Vector3(600,0,0));
 for(const a of pair)a.away=true;
 const update=bypass(g,pair,()=>true);
 g.vehicles.cars.push({body:{pos:lead.clone()}});
 update(3);assert.ok(pair.every(a=>a.away));
 g.vehicles.cars.length=0;
 const block={mesh:{position:lead.clone()}};
 life.traffic.push(block);update(2);assert.ok(pair.every(a=>a.away));
 life.traffic.pop();update(2);assert.ok(pair.every(a=>!a.away))
});

// Count passes through a 75 m circle, not vehicle frames. A truck and
// escort count once. Include the permanent street pair and solo APCs.
test('ten minutes on an occupied avenue leave gaps between military deliveries',()=>{
 for(const moving of [false,true]){
  seed(17);
  const {g,life,P}=town(new Set(['baths','stairs']),1300,1);
  g.city.war={active:true,density:()=>1.5,works:()=>true};
  const nearby=new Map(),counts={columns:0,solo:0,pair:0},starts=[];
  let active=new Set(),peak=0,peakSolo=0;
  const runs=new Map(),arrivals=[],soloStarts=[];
  for(let i=0;i<20*600;i++){
   const t=i/20,s=moving?1300+Math.min(t%200,200-t%200)*7:1300;
   const [x,z]=along(u.roads[0],s,6);
   P.pos.set(x,roadHeight(x,z),z);
   life.update(.05);
   if(i%5)continue;
   const groups=new Set(),solo=new Set();
   for(const a of life.traffic){
    if(a.away||a.i>=2&&!a.army)continue;
    const key=a.i<2?'pair':a.id.replace(/-\d+$/,'');
    const type=a.i<2?'pair':key.startsWith('patrol-patrol')?'solo':'columns';
    if(type==='columns')groups.add(key);
    if(type==='solo'){
     solo.add(key);
     if(!runs.has(key)){runs.set(key,t);soloStarts.push([key,t])}
    }
    if(near(P.pos,a.mesh.position)>75)continue;
    if(t-(nearby.get(key)??-Infinity)>10){
     counts[type]++;
     arrivals.push([key,runs.get(key),t]);
    }
    nearby.set(key,t)
   }
   peakSolo=Math.max(peakSolo,solo.size);
   for(const key of runs.keys())if(!solo.has(key))runs.delete(key);
   peak=Math.max(peak,groups.size);
   for(const key of groups)if(!active.has(key))starts.push(t);
   active=groups
  }
  const passes=arrivals.filter(([id])=>id.startsWith('patrol-patrol'));
  const gaps=passes.slice(1).map(([, ,t],i)=>t-passes[i][2]);
  console.log(moving?'moving':'standing',counts,'freight',starts,'solo [slot, deployed, arrived]',passes,'gaps',gaps);
  assert.equal(peakSolo,1);
  assert.ok(soloStarts.every(([,t],i)=>!i||t-soloStarts[i-1][1]>=205));
  for(const [,t] of soloStarts)assert.ok(starts.every(d=>t>d?t-d>=45:d-t>=35));
  assert.ok(gaps.length&&Math.min(...gaps)>=80);
  assert.equal(new Set(passes.map(([id,t])=>id+':'+t)).size,passes.length,'same APC lapped the observer');
  assert.equal(peak,1);
  assert.ok(starts.length>=3&&starts.length<=8&&starts[0]>=29);
  assert.ok(starts.every((t,i)=>!i||t-starts[i-1]>=150));
  assert.ok(counts.columns>0&&counts.columns<=8&&counts.solo>0&&counts.solo<=6&&counts.pair>0)
 }
});

test('restore keeps the timetable through checkpoint reset only and accepts old saves',()=>{
 const {g,life}=town(new Set(['baths','stairs']),1300,1);
 const original=life.snapshot(),saved={delay:92,next:2,soloDelay:119,soloNext:1};
 life.restore({...original,patrolSchedule:saved});
 g.bus.emit('reset');
 assert.deepEqual(life.snapshot().patrolSchedule,saved);
 for(let i=0;i<20*60;i++)life.update(1/20);
 assert.ok(!life.traffic.some(a=>a.army&&!a.away));
 g.bus.emit('reset');
 assert.deepEqual(life.snapshot().patrolSchedule,original.patrolSchedule);
 delete original.patrolSchedule;
 life.restore(original);
 assert.deepEqual(life.snapshot().patrolSchedule,{delay:30,next:0,soloDelay:0,soloNext:0});
 life.restore({...original,patrolSchedule:{delay:41,next:1}});
 g.bus.emit('reset');
 assert.deepEqual(life.snapshot().patrolSchedule,{delay:41,next:1,soloDelay:0,soloNext:0})
});
const {installArmyPresence}=await import('../src/city/army-presence.js');
// Render-free street fixture. Keep guards at their spawn points for a repeatable density sample.
test('Partisan: foot patrols and unrelated vehicles in the supply corridor',t=>{
 seed(5);
 const {g,life,P}=town(new Set(),1300,1.6);
 const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
 const previous=globalThis.document;
 t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 g.city.war={active:true,density:()=>1.5,works:()=>true,holds:()=>true};
 g.camera={getWorldPosition:v=>v.copy(P.pos),getWorldDirection:v=>v.set(0,0,-1)};
 g.ai={alert:'calm',enemies:[],placePost(s){const e={...s,alive:true,state:'post',health:100};this.enemies.push(e);return e},withdrawPost:()=>true};
 const gates=u.army.gates.map(q=>({...q,hut:q.at(0,0),occupied:[],free:[]}));
 g.world={...g.world,uptown:{...u,army:{...u.army,gates}}};
 const police=installArmyPresence(g);
 let total=0,peak=0,foot=0,ticks=0,maxBeat=0;
 for(let i=0;i<600*10;i++){
  const t=i/10,s=1000+Math.min(t%240,240-t%240)*7;
  const [x,z]=along(u.roads[0],s,6);P.pos.set(x,roadHeight(x,z),z);
  life.update(.1);police.update(.1);
  if(i%10!==0)continue;
  let n=0,beats=0;
  for(const e of police.placed.values())if(near(P.pos,e.pos)<150){n++;if(e.beat)beats++}
  foot+=beats;maxBeat=Math.max(maxBeat,beats);
  for(const a of life.traffic)if(a.army&&a.extra&&!a.away&&near(P.pos,a.mesh.position)<150)n++;
  total+=n;ticks++;peak=Math.max(peak,n)
 }
 console.log({total:total/ticks,feet:foot/ticks,peak,maxBeat});
 assert.equal(maxBeat,2);
 assert.ok(foot/ticks>0&&foot/ticks<1.5);
 assert.ok(total/ticks>1&&total/ticks<4&&peak<=8);
});

test('a convoy hit postpones background dispatch without silencing its defenders or requested raids',()=>{
 seed(1);
 const {g,life,P,out}=town(new Set(),1300,1.6);
 g.city.war={active:true,density:()=>1.5,works:()=>true};
 const [lead,truck]=life.traffic;
 P.pos.copy(truck.mesh.position).add(new Vector3(12,0,10));
 life.damageTraffic(truck,10,'player');
 assert.ok(life.alerted&&lead.stop>0&&truck.stop>0);
 const saved=life.snapshot();
 assert.ok(saved.patrolSchedule.delay>=90&&saved.patrolSchedule.soloDelay>=90);
 life.restore(saved);
 for(let i=0;i<200;i++)life.update(.1);
 assert.equal(out().filter(a=>a.army).length,0);
 const {raid}=life;
 assert.ok(raid.loops.some(road=>raid.send(road,60,3)));
 assert.ok(raid.out);
});
