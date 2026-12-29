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
 assert.ok(most>=5&&most<=7,most);assert.ok(seen.size>=4,[...seen].join())
});
test('the harder the level, the more of the army is on the road; a change of level takes a group away out of sight only',()=>{
 const seen={};
 for(const k of [.65,1,1.6]){
  const {life,P,out}=town(new Set(['baths','stairs']),1300,k);P.pos.y+=30;let sum=0,n=0;const ids=new Set();
  for(let i=0;i<20*400;i++){life.update(1/20);if(i%20)continue;const l=out().filter(a=>a.army);sum+=l.length;n++;for(const a of l)ids.add(a.id.replace(/-\d$/,''))}
  seen[k]={mean:sum/n,ids}
 }
 console.log(Object.entries(seen).map(([k,s])=>k+': '+s.mean.toFixed(1)+' of '+[...s.ids].join(' ')).join(' | '));
 assert.ok(seen[.65].mean<seen[1].mean-1&&seen[1].mean<seen[1.6].mean-1);
 assert.ok(!seen[.65].ids.has('patrol-supply')&&!seen[1].ids.has('patrol-convoy-b')&&seen[1.6].ids.has('patrol-convoy-b')&&seen[1.6].ids.has('patrol-patrol-b'));
 for(const k in seen)assert.ok(!seen[k].ids.has('patrol-raid'),'nobody sent for that truck');
 const {g,life,P,out}=town(new Set(['baths','stairs']),1300,1.6),extra=()=>out().filter(a=>/-b-/.test(a.id));
 for(let i=0;i<20*60;i++)life.update(1/20);assert.ok(extra().length);g.difficulty={presence:1};let was=extra().map(a=>[a,a.mesh.position.clone()]);
 for(let i=0;i<20*400;i++){life.update(1/20);for(const [a,p] of was)if(a.away)assert.ok(near(p,P.pos)>185,'went at '+near(p,P.pos));was=extra().map(a=>[a,a.mesh.position.clone()])}
 assert.equal(extra().length,0)
});
test('nobody stands still for good in twenty minutes of traffic',()=>{
 for(const [freed,s0,level] of [[['baths','stairs'],1300,1.6],[['baths','stairs'],700,1.6],[['baths','stairs'],2500,1.6],[['baths','stairs'],1300],[['baths','stairs'],700],[['baths','stairs','liberty','rustaveli','vera','mast'],1300],[['baths','stairs'],2500]]){
  const {life,P}=town(new Set(freed),s0,level),still=new Map();P.pos.y+=30;let worst=0,who='';
  for(let i=0;i<20*1200;i++){life.update(1/20);if(i%20)continue;for(const a of life.traffic){const n=a.away||a.speed>.4?0:(still.get(a.id)||0)+1;still.set(a.id,n);if(n>worst){worst=n;who=a.id}}}
  console.log(s0,freed.length,'level',level||1,'longest stop',worst,'s',who);assert.ok(worst<45,who+' '+worst)
 }
});
test('a district that is freed loses its patrols as soon as they are out of sight, and ordinary cars take their place',()=>{
 const freed=new Set(['baths','stairs']),{g,life,P,out}=town(freed,1300);for(let i=0;i<60*20;i++)life.update(1/20);assert.ok(out().some(a=>a.army));
 freed.add('rustaveli');g.physics.lineOfSight=()=>false;P.pos.y+=0;for(let i=0;i<40*20;i++)life.update(1/20);
 assert.ok(!out().some(a=>a.army&&districtAt(a.mesh.position,true)==='rustaveli'&&near(a.mesh.position,P.pos)>75));assert.ok(out().filter(a=>!a.army).length>=3)
});
test('a save holds the regular traffic only, and loading puts new patrols on the road',()=>{
 const {life,out}=town(new Set(['baths','stairs']),1300);for(let i=0;i<200;i++)life.update(1/20);
 const s=JSON.parse(JSON.stringify(life.snapshot()));assert.ok(s.traffic.length&&!s.traffic.some(a=>/^(patrol|town)-/.test(a.id)));
 life.restore(s);assert.equal(out().length,0);life.update(1/20);assert.ok(out().some(a=>a.army))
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
