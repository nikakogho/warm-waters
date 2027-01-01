// The mini outposts, headless: the real survey and body (both ways into every lot, every man's place, the ladder), then the rules
// with a stand-in for the AI (garrisons by difficulty, the telephone, men fetched from next door, the flag, saving).
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';
import {Physics} from '../src/core/physics.js';import {Nav} from '../src/core/nav.js';import {Motor} from '../src/player/motor.js';import {Batch,Colliders} from '../src/world/batch.js';
globalThis.location={search:'?city=1&survey=1'};
const {operations}=await import('../src/ui/operations-map.js');
const {buildSurvey}=await import('../src/city/survey.js');
const {SITES,LAYOUT,crew}=await import('../src/city/outpost-plan.js');
const {installOutposts}=await import('../src/city/war-outposts.js');
const {installWar}=await import('../src/city/war.js');
const m=new T.MeshBasicMaterial(),C=new Colliders(),ph=new Physics(),fetch=globalThis.fetch,G={heightAt:()=>8.52};
globalThis.fetch=async url=>new Response(await fs.readFile(url));
const u=await buildSurvey(G,new Batch(),C,{opaque:m,cutout:m,farWall:m},new T.Scene());globalThis.fetch=fetch;ph.build(C.build());
const V=(x,y,z)=>new T.Vector3(x,y,z),motor=new Motor(ph),sites=u.outposts;
let tris=0;for(const s of sites)for(const b of Object.values(s.batches))tris+=b.tris();

function walk(path,speed=2.4,tolerance=.25){
 const pos=path[0].clone();pos.y+=.05;const vel=V(0,0,0),dt=1/60;motor.grounded=false;motor.over=false;let high=pos.y;
 for(const [i,to] of path.entries()){let left=420;while(Math.hypot(to.x-pos.x,to.z-pos.z)>tolerance){
  if(!left--)return {stuck:i,at:pos.toArray().map(v=>+v.toFixed(2))};
  const d=Math.hypot(to.x-pos.x,to.z-pos.z);vel.x=(to.x-pos.x)/d*speed;vel.z=(to.z-pos.z)/d*speed;if(!motor.grounded)vel.y-=20*dt;motor.move(pos,vel,1.8,dt);high=Math.max(high,pos.y)}}
 return {end:pos,high}
}
const floor=q=>{const h=ph.raycast(V(q.x,q.y+1.5,q.z),V(0,-1,0),2.6);return h?h.point.y:NaN};
test('fourteen places, four layouts, no two alike next to each other, within the budget',()=>{
 assert.equal(sites.length,14);assert.equal(new Set(sites.map(s=>s.layout)).size,4);console.log('triangles',tris);assert.ok(tris<45000,tris+'');
 for(const a of sites){const b=sites.filter(b=>b!==a).sort((b,c)=>Math.hypot(a.x-b.x,a.z-b.z)-Math.hypot(a.x-c.x,a.z-c.z))[0];assert.ok(a.layout!==b.layout,a.id+' '+b.id)}
});
test('both ways in are open to a man, the front at a walk, the back over nothing higher than a wall',()=>{
 for(const s of sites){
  const f=walk(s.front);assert.ok(f.end,s.id+' front '+JSON.stringify(f));
  // the quiet way: everything up to the last step, then whatever is lower than his chest
  const q=walk(s.quiet.slice(0,-1));assert.ok(q.end,s.id+' round the outside '+JSON.stringify(q));
  const [a,b]=s.quiet.slice(-2),d=b.clone().sub(a),w=ph.raycast(V(a.x,Math.max(a.y,b.y)+1.35,a.z),V(d.x,0,d.z),d.length());assert.ok(!w,s.id+' quiet way shut at '+w?.distance);
 }
});
test('the chest can be reached on foot, up the step of a container or a stall too',()=>{
 for(const s of sites){
  const D={box:[[2.9,1],[2.6,-1.8],[-2.8,-1.75]],kiosk:[[.3,1.2],[-.4,-1.27],[-2,-1.3]],camp:[[3.2,1],[3.7,-1.5]],yard:[[2.2,.2]]}[s.layout],r=walk([s.front[1],...D.map(q=>s.P(...q))]);
  assert.ok(r.end,s.id+' '+s.layout+' '+JSON.stringify(r));assert.ok(Math.hypot(r.end.x-s.crate.x,r.end.z-s.crate.z)<1.7&&Math.abs(r.end.y-s.crate.y)<.4,s.id+' floor '+(r.end.y-s.crate.y).toFixed(2))
 }
});
test('nobody stands in a prop, in a wall or in the air',()=>{
 for(const s of sites)for(const a of s.men){
  const y=a.up?a.pos.y:floor(a.pos);assert.ok(Math.abs(y-a.pos.y)<.5,s.id+' man '+a.i+' floor '+(y-a.pos.y).toFixed(2));
  if(a.up)assert.ok(Math.abs(floor(a.pos)-a.pos.y)<.06,s.id+' platform');
  const p=V(a.pos.x,y+.03,a.pos.z),q=p.clone();ph.depenetrate(q,.24,1.75);assert.ok(Math.hypot(q.x-p.x,q.z-p.z)<.09,s.id+' '+s.layout+' man '+a.i+' '+a.type+' pushed '+Math.hypot(q.x-p.x,q.z-p.z).toFixed(2));
  if(a.bunk){const b=V(a.bunk.x,floor(a.bunk)+.03,a.bunk.z),c=b.clone();ph.depenetrate(c,.2,1.75);assert.ok(Math.hypot(c.x-b.x,c.z-b.z)<.12,s.id+' bunk '+a.i+' '+Math.hypot(c.x-b.x,c.z-b.z).toFixed(2))}
 }
});
test('navigation reaches every man from the street, and a ladder leads to every platform',async()=>{
 for(const s of sites){
  const r=26,b=new T.Box3(V(Math.floor(s.x-r),s.y-12,Math.floor(s.z-r)),V(Math.ceil(s.x+r),s.y+12,Math.ceil(s.z+r))),nav=new Nav(ph);
  await nav.build(b,{where:(x,z)=>u.navWhere(x,z)});
  const from=s.front[0],lost=[];
  for(const [k,q] of [...s.men.filter(a=>!a.up).map(a=>['man'+a.i,a.pos]),...s.men.flatMap(a=>a.walk.map((q,i)=>['round'+i,q])),...s.keep.map((q,i)=>['keep'+i,q.pos]),...s.help.map((q,i)=>['help'+i,q.pos]),['phone',s.phone]]){
   const n=nav.nearest(q),w=nav.path(from,q);if(!w||Math.hypot(n.x-q.x,n.z-q.z)>1.9)lost.push(k)}
  assert.deepEqual(lost,[],s.id+' '+s.layout);
  // the planned way to the chest is one a body fits through (a container door used to stand in it)
  // Follow each planned turn to within two motor steps. Cutting the corner
  // 25 cm early can put the capsule into the Liberty stall door jamb.
  const speed=2.4,c=walk([s.front[1],...nav.path(s.front[1],s.crate)],speed,2*speed/60);assert.ok(c.end&&Math.hypot(c.end.x-s.crate.x,c.end.z-s.crate.z)<1.9,s.id+' planned way to the chest '+JSON.stringify(c));
  if(s.top){const n=nav.nearest(s.top,2);assert.ok(n&&Math.abs(n.y-s.top.y)<.2,s.id+' no footing on the platform');assert.equal(G.climbs.filter(c=>c.outpost===s.id).length,1);
   const c=s.climb;assert.ok(motor.fits(V(c.top.x,c.top.y+.03,c.top.z),1.78),s.id+' head of the ladder');assert.ok(motor.fits(V(c.bottom.x,floor(c.bottom)+.05,c.bottom.z),1.78),s.id+' foot of the ladder')}
 }
});

// ---- the rules
test('Under the Line leaves street picket warnings available for the surface',()=>{
 // No current street picket overlaps the line. Simulate one above the east crossing.
 const {p,said,run,w}=game(),line=u.subsurface.line;
 const f=w.posts.find(q=>q.id==='rustaveli-outpost-3');
 p.pos.copy(line.at(36,-5));
 f.site={...f.site,x:p.pos.x,z:p.pos.z};
 run(1);
 assert.deepEqual(said,[]);
 assert.equal(f.near,false);
 p.pos.y=u.ground(p.pos.x,p.pos.z);
 run(1);
 assert.ok(said.some(t=>t.includes('Upper avenue picket · Army post')));
});

function game({presence=1,claims=[],tower=true,render=false}={}){
 const on={},said=[],claimed=new Set(claims),items=new Map(),p={pos:V(0,0,0),mode:'walk',grounded:true,alive:true,medkits:0,maxMedkits:3,addInteractable(i){items.set(i.id,i)},makeNoise(){},eye(){return this.pos.clone().setY(this.pos.y+1.6)}};
 const actor=()=>({play(){},rig:null,dispose(){}});
 const ai={enemies:[],alert:'calm',
  placePost(s){if(ai.enemies.some(e=>e.id===s.id))return null;const e={id:s.id,type:s.type,alive:true,state:'post',health:100,maxHealth:100,armor:0,pos:s.pos.clone(),home:s.pos.clone(),eye:s.pos.clone(),route:[...s.patrol],actor:actor(),sees:0,awareness:0};ai.enemies.push(e);return e},
  withdrawPost(e){ai.enemies.splice(ai.enemies.indexOf(e),1);return true},retirePost:()=>false,debug:{t:0,search:{done:[],center:V(0,0,0)},enter(e,s){e.state=s},bark(){},paths:{cancel(){},snap:()=>null},wake(e){e.asleep=false;e.duty=null}}};
 const g={player:p,ai,physics:ph,state:'playing',mission:{id:'stairs'},story:{roaming:true},difficulty:{presence},weapons:{holstered:true,addAmmo(){g.ammo=(g.ammo||0)+1}},ui:{toast:t=>said.push(t)},
  bus:{on:(k,f)=>(on[k]??=[]).push(f),emit:(k,q={})=>{for(const f of on[k]||[])f(q)}},world:{uptown:u,groundAt:u.ground},
  city:{progression:{claimed:k=>claimed.has(k),award:k=>claimed.add(k)},armyDay:{unseen:()=>true},weather:{hour:13}}};
 if(render){
  g.scene=new T.Scene();g.world.materials={opaque:m,cutout:m};
  g.world.uptown={...u,outposts:sites.map(s=>({...s}))}
 }
 g.city.war=installWar(g);if(!tower)g.city.war.works=()=>false;
 const w=g.city.warOutposts=installOutposts(g);g.bus.emit('reset');
 return {g,w,ai,p,said,items,claimed,run(t){for(let i=0;i<t*10;i++)w.update(.1)},
  go(id){const s=u.outposts.find(s=>s.id===id);p.pos.copy(s.front[0]);this.run(1);return ai.enemies.filter(e=>e.outpostGuard===id)},
  kill(e){e.alive=false;e.health=0;g.bus.emit('enemy:killed',{enemy:e})}}
}
test('four, five and six men; types stay what they are',()=>{
 for(const [presence,n] of [[.65,4],[1,5],[1.6,6]]){assert.equal(crew(presence),n);const k=game({presence});for(const s of sites)assert.equal(k.go(s.id).length,n,s.id)}
 for(const l of Object.values(LAYOUT)){assert.equal(l.men.length,6);assert.ok(l.men.slice(0,4).every(m=>m.type==='rifleman'));assert.equal(l.men.filter(m=>m.walk).length,1)}
 const k=game(),yard=k.go('rustaveli-outpost-1');assert.equal(yard.filter(e=>e.type==='sniper').length,1);assert.ok(yard.every(e=>e.maxHealth===100&&e.health===100))
});
test('the lot is forbidden, the pavement is not, unless he carries a rifle in his hands',()=>{
 const k=game(),s=u.outposts[0];assert.ok(k.w.restricted(s.id,V(s.x,s.y,s.z)));assert.ok(!k.w.restricted(s.id,s.front[0]));k.g.weapons.holstered=false;assert.ok(k.w.restricted(s.id,s.front[0]));
 k.claimed.add('war:'+s.id);k.run(1);assert.ok(!k.w.restricted(s.id,V(s.x,s.y,s.z)))
});
const sight=(k,e)=>{e.state='combat';e.sees=1;e.pos.copy(k.w.posts.find(f=>f.id===e.outpostGuard).site.phone)};
test('one man at each kiosk and yard has the back way, nobody at a camp or box; losses, a transfer or the flag release him',()=>{
 for(const presence of [.8,1,1.4]){
  const t=game({presence});
  for(const s of sites){
   const crew=t.go(s.id),rear=crew.filter(e=>e.rear),want=LAYOUT[s.layout].rear;
   assert.deepEqual(rear.map(e=>e.id),want===undefined?[]:['fort-out-'+s.id+'-'+want],s.id);
   if(want===undefined)continue;
   const e=rear[0],{at,look,ok}=e.rear;
   assert.equal(e.type,'rifleman');assert.equal(e.maxHealth,100);assert.equal(e.armor,0);
   assert.ok(Math.hypot(at.x-s.men[want].pos.x,at.z-s.men[want].pos.z)<.01&&Math.abs(look.y-1.2-floor(s.quiet.at(-1)))<.01);
   assert.ok(ok());for(const o of crew.filter(o=>o!==e).slice(0,crew.length-3))t.kill(o);
   assert.ok(ok(),s.id+' three men');t.kill(crew.find(o=>o!==e&&o.alive));assert.ok(!ok(),s.id+' two men')
  }
  assert.ok(!JSON.stringify(t.w.snapshot()).includes('rear'))
 }
 const t=game(),men=t.go('liberty-outpost-2'),e=men.find(e=>e.rear),post=t.w.posts.find(f=>f.id==='liberty-outpost-2');
 assert.ok(e.rear.ok());const held=e.rear;for(const m of post.men)if(m.e===e)m.now='liberty-outpost-1';assert.ok(!held.ok(),'sent next door')
});
test('a call takes its time, brings two men of the next post, and they are missing there',()=>{
 const k=game(),id='rustaveli-outpost-4',near='rustaveli-outpost-2',men=k.go(id);sight(k,men[0]);k.run(3);assert.equal(k.w.garrison(id).length,5);k.run(4);
 assert.equal(k.w.garrison(id).length,7);assert.equal(k.w.garrison(near).length,3);assert.equal(k.w.state(near).remaining,3);assert.ok(k.said.some(t=>/Two men on the way/.test(t)),k.said.join('|'));
 k.run(60);sight(k,k.ai.enemies.find(e=>e.outpostGuard===id&&e!==men[0]));k.run(8);assert.equal(k.w.garrison(id).length,7,'one call a visit')
});
test('a telephone reports only the ground crew it can send after losses, even across a save',()=>{
 const id='stairs-outpost-1',near='stairs-outpost-2';
 for(const survivors of [0,1,2,3,4]){
  const prior=game(),guards=prior.go(near);
  for(const e of guards.slice(survivors,4))prior.kill(e);
  const k=game();k.w.restore(JSON.parse(JSON.stringify(prior.w.snapshot())));
  const [caller]=k.go(id);sight(k,caller);k.run(7);
  const sent=Math.min(2,survivors),arrivals=k.w.garrison(id).filter(m=>m.own===near);
  assert.equal(arrivals.length,sent);
  assert.ok(arrivals.every(m=>m.type==='rifleman'));
  assert.equal(k.w.state(near).remaining,survivors-sent+1,'the lookout stays behind');
  const text=sent?(sent===1?'One man':'Two men')+' on the way · Lermontov picket':'Nobody left to answer the call';
  assert.deepEqual(k.said.filter(t=>/on the way|Nobody left to answer/.test(t)),[text])
 }
});
test('skip an unavailable neighbour in favour of a farther working crew in the same district',()=>{
 const k=game(),id='rustaveli-outpost-4',near='rustaveli-outpost-2';
 const caller=k.go(id)[0],guards=k.ai.enemies.filter(e=>e.outpostGuard===near);
 assert.equal(guards.length,5);
 guards[0].held=true;guards[1].disarmed=true;guards[2].state='combat';guards[3].tied=true;k.kill(guards[4]);
 sight(k,caller);k.run(7);
 const arrivals=k.w.garrison(id).filter(m=>m.own!==id);
 assert.equal(arrivals.length,2);assert.ok(arrivals.every(m=>m.own!==near));
 const donor=k.w.posts.find(f=>f.id===arrivals[0].own);
 assert.equal(donor.district,'rustaveli');
 assert.ok(k.said.includes('Two men on the way · '+donor.label));
 assert.ok(guards.every(e=>e.outpostGuard===near))
});
test('no call without a wire, without a caller, or without the district\'s mast',()=>{
 const id='rustaveli-outpost-4',far=k=>k.w.garrison(id).length;
 let k=game(),men=k.go(id);k.items.get('outpost-'+id+'-phone').onUse();sight(k,men[0]);k.run(9);assert.equal(far(k),5);
 k=game();men=k.go(id);sight(k,men[0]);k.run(3);k.kill(men[0]);k.run(9);assert.equal(far(k),5);
 k=game({tower:false});men=k.go(id);sight(k,men[0]);k.run(9);assert.equal(far(k),5);assert.ok(k.said.includes('No reply on the line'));
 k=game();k.go(id);const box=k.w.posts.find(f=>f.id===id).site.box;k.g.bus.emit('impact',{point:box.clone(),surface:'metal',by:'player'});assert.ok(k.w.state(id).muted)
});
test('leaving the phone or losing control interrupts the call and a fresh caller needs all five seconds',()=>{
 const id='rustaveli-outpost-4';
 for(const mode of ['distance','held','tied','disarmed','yielded']){
  const k=game(),[a,b]=k.go(id);sight(k,a);k.run(3);
  assert.ok(k.said.some(t=>t.includes('calling for help')),mode);
  if(mode==='distance')a.pos.x+=26;else a[mode]=true;
  k.run(6);assert.equal(k.w.state(id).called,false,mode);
  sight(k,b);k.run(4);assert.equal(k.w.state(id).called,false,mode);
  k.run(2);assert.equal(k.w.state(id).called,true,mode);
  assert.equal(k.w.garrison(id).length,7,mode)
 }
});
test('a caller can finish a report after losing sight of the player',()=>{
 const k=game(),id='rustaveli-outpost-4',[a]=k.go(id);
 sight(k,a);k.run(2);a.sees=0;a.state='search';k.run(5);
 assert.equal(k.w.state(id).called,true);assert.equal(k.w.garrison(id).length,7)
});
test('the binoculars can query the actual answering post without reserving or dispatching its crew',()=>{
 const k=game(),id='rustaveli-outpost-4',[a]=k.go(id),before=k.w.snapshot();
 const donor=k.w.donor(id);
 assert.equal(donor.id,'rustaveli-outpost-2');
 assert.deepEqual(k.w.snapshot(),before);
 assert.equal(k.w.donor('missing'),null);
 k.g.city.resistance={jammed:()=>true};assert.equal(k.w.donor(id),null);
 delete k.g.city.resistance;
 sight(k,a);k.run(1);assert.equal(k.w.donor(id),donor);
 k.run(6);assert.equal(k.w.donor(id),null);
 assert.ok(k.said.includes('Two men on the way · '+donor.label));
 const other=game();other.items.get('outpost-'+id+'-phone').onUse();assert.equal(other.w.donor(id),null);
 assert.equal(game({tower:false}).w.donor(id),null)
});
test('the flag changes when everybody is gone, and for good; the chest fills again',()=>{
 const k=game(),id='vera-outpost-1',men=k.go(id),flag=k.items.get('outpost-'+id+'-flag'),chest=k.items.get('outpost-'+id+'-chest');
 assert.ok(!flag.enabled());for(const e of men.slice(1))k.kill(e);men[0].alive=false;men[0].yielded=true;k.g.bus.emit('enemy:surrender',{enemy:men[0]});assert.ok(flag.enabled());
 chest.onUse();assert.equal(k.g.ammo,1);assert.ok(!chest.enabled());
 k.g.ai.enemies.push({id:'x',alive:true,state:'combat',pos:k.p.pos.clone()});flag.onUse();assert.ok(!k.g.city.war.done(id),'not in a fight');k.ai.enemies.pop();
 flag.onUse();assert.ok(k.g.city.war.done(id));assert.ok(!flag.enabled());assert.ok(chest.enabled());chest.onUse();assert.ok(!chest.enabled());k.run(241);assert.ok(chest.enabled());
 k.ai.enemies.length=0;k.run(5);assert.equal(k.ai.enemies.filter(e=>e.outpostGuard===id).length,0,'nobody comes back')
});
test('the dead, the wounded and the lent stay so over a save',()=>{
 const k=game(),id='rustaveli-outpost-4',near='rustaveli-outpost-2',men=k.go(id);k.kill(men[1]);men[2].health=41;sight(k,men[0]);k.run(7);
 const s=JSON.parse(JSON.stringify(k.w.snapshot()));assert.ok(JSON.stringify(s).length<900,JSON.stringify(s).length+'');
 const b=game();b.w.restore(s);b.g.bus.emit('reset');const again=b.go(id);assert.equal(again.length,6);assert.ok(!again.some(e=>e.id===men[1].id));assert.equal(again.find(e=>e.id===men[2].id).health,41);
 assert.equal(b.go(near).length,3);assert.deepEqual(b.w.snapshot().posts[id].n,s.posts[id]?.n);
 b.w.restore(undefined);b.g.bus.emit('reset');b.ai.enemies.length=0;assert.equal(b.go(id).length,5)
});

test('Betlemi diversion survives a checkpoint in transit without answering twice',()=>{
 const id='stairs-outpost-1',donor='stairs-outpost-2',k=game();
 k.g.city.weather.hour=23;k.g.city.war.reveal('stairs');
 const note=(x,site)=>operations(x.g.city).find(o=>o.site===site).summary;
 assert.match(note(k,id),/Scout the red phone/);
 assert.doesNotMatch(note(k,donor),/Sent backup/);
 const home=k.w.garrison(donor).map(m=>m.id),[caller]=k.go(id);
 sight(k,caller);k.run(7);
 const sent=k.w.garrison(id).filter(m=>m.own===donor);
 assert.equal(sent.length,2);assert.ok(sent.every(m=>m.due&&!m.e));
 const ids=sent.map(m=>m.id),saved=JSON.parse(JSON.stringify(k.w.snapshot()));
 const b=game();b.g.city.war.restore(k.g.city.war.snapshot());b.w.restore(saved);b.g.bus.emit('reset');
 const again=b.go(id);
 assert.match(note(b,id),/^Call made/);assert.doesNotMatch(note(b,id),/Scout|Sent backup/);
 assert.match(note(b,donor),/^Sent backup/);assert.doesNotMatch(note(b,donor),/Call made/);
 assert.equal(again.length,5,'scheduled arrivals must not materialize on reload');
 assert.equal(b.w.state(id).called,true);
 assert.equal(b.w.donor(id),null);
 sight(b,again[0]);b.run(10);
 assert.deepEqual(b.w.garrison(id).filter(m=>m.own===donor).map(m=>m.id),ids);
 assert.equal(b.w.state(donor).remaining,3);
 assert.deepEqual([...b.w.garrison(donor).map(m=>m.id),...ids].sort(),home.sort());
 b.ai.debug.paths.snap=(v,to)=>to.copy(v);b.g.nav={path:()=>[1]};
 b.run(26);assert.equal(b.w.state(id).remaining,5,'keep the original travel time');
 b.run(5);assert.equal(b.w.state(id).remaining,7);
 const arrived=b.ai.enemies.filter(e=>ids.includes(e.id));
 assert.deepEqual(arrived.map(e=>e.id).sort(),ids.sort());
 assert.ok(arrived.every(e=>e.outpostGuard===id&&e.state==='search'));
 arrived[0].health=46;arrived[1].yielded=true;arrived[1].alive=false;
 b.g.bus.emit('enemy:surrender',{enemy:arrived[1]});
 const c=game();c.g.city.war.restore(b.g.city.war.snapshot());c.w.restore(JSON.parse(JSON.stringify(b.w.snapshot())));c.g.bus.emit('reset');
 const live=c.go(id);
 assert.match(note(c,id),/^Call made/);assert.match(note(c,donor),/^Sent backup/);
 assert.equal(live.length,6);assert.equal(live.find(e=>e.id===arrived[0].id).health,46);
 assert.ok(!live.some(e=>e.id===arrived[1].id));
 assert.equal(c.w.state(donor).remaining,3);
 assert.ok(c.go(donor).every(e=>!ids.includes(e.id)));
 assert.equal(c.w.state(id).called,false,'leaving the district ends the visit');
 assert.match(note(c,id),/Scout the red phone/);assert.match(note(c,donor),/^Sent backup/)
});
test('a close live reassignment keeps the same actors and relief stations across reload',()=>{
 const id='rustaveli-outpost-4',donor='rustaveli-outpost-2',k=game();
 const [caller]=k.go(id),before=k.ai.enemies.filter(e=>e.outpostGuard===donor);
 k.kill(before[2]);sight(k,caller);k.run(7);
 const moved=k.w.garrison(id).filter(m=>m.own===donor);
 assert.equal(moved.length,2);assert.ok(moved.every(m=>before.includes(m.e)));
 assert.equal(new Set(k.ai.enemies.map(e=>e.id)).size,k.ai.enemies.length);
 const b=game();b.w.restore(JSON.parse(JSON.stringify(k.w.snapshot())));b.g.bus.emit('reset');b.go(id);
 const after=b.w.garrison(id).filter(m=>m.own===donor);
 assert.deepEqual(after.map(m=>[m.id,m.slot]),moved.map(m=>[m.id,m.slot]));
 assert.ok(after[0].e.pos.distanceTo(after[1].e.pos)>.75);
 assert.equal(b.w.state(donor).remaining,2)
});

test('a neighbouring rifleman covering the chest prevents an all-clear message',()=>{
 for(const [state,blocked] of [['combat',true],['search',true],['post',false]]){
  const k=game(),id='vera-outpost-1',men=k.go(id);
  const pos=k.w.posts.find(o=>o.id===id).site.pole.clone();pos.x+=37;
  k.ai.enemies.push({id:'neighbour',alive:true,state,pos});
  for(const e of men)k.kill(e);
  assert.match(k.said.at(-1),blocked?/Break contact/:/Change the flag/);
  k.items.get('outpost-'+id+'-flag').onUse();
  assert.equal(k.g.city.war.done(id),!blocked)
 }
});


test('The road-facing supply cloth can be seen from the gate at every real picket',()=>{
 for(const s of sites){
  const b=s.board,eye=s.front[0].clone();eye.y+=1.62;
  const c=Math.cos(b.yaw),n=Math.sin(b.yaw);
  assert.ok((eye.x-b.x)*n+(eye.z-b.z)*c>0,s.id+' sign faces away');
  for(const dx of [-.28,.28]){
   const aim=V(b.x+c*dx,b.y-.41,b.z-n*dx);
   assert.ok(ph.lineOfSight(eye,aim),s.id+' cloth hidden from gate')
  }
  assert.ok(s.batches.aid.tris()<=90,s.id+' supply graphic budget')
 }
});

test('Street aid cloth tracks the actual chest through capture, looting, save and stationary refill',t=>{
 const doc=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
 t.after(()=>{if(doc)globalThis.document=doc;else delete globalThis.document});
 const id='stairs-outpost-1',key='outpost-'+id+'-chest',k=game({render:true});
 const enemies=k.go(id),chest=k.items.get(key),art=k.g.outpostArt.groups.get(id);
 assert.ok(k.g.outpostArt.tris<45000);
 for(const v of k.g.outpostArt.groups.values()){
  assert.equal(v.aid.children.length,1);assert.equal(v.stock.children.length,1);
  assert.ok(!v.aid.children[0].castShadow&&!v.stock.children[0].castShadow)
 }
 assert.ok(chest.enabled()&&art.stock.visible&&!art.aid.visible);
 chest.onUse();assert.ok(!art.aid.visible&&!art.stock.visible);
 enemies.forEach(e=>k.kill(e));
 k.items.get('outpost-'+id+'-flag').onUse();
 assert.ok(chest.enabled()&&art.stock.visible&&art.aid.visible);
 chest.onUse();assert.ok(!chest.enabled()&&!art.stock.visible&&!art.aid.visible);
 k.run(40);
 const b=game({claims:[...k.claimed],render:true});
 b.w.restore(JSON.parse(JSON.stringify(k.w.snapshot())));b.g.bus.emit('reset');b.go(id);
 const refilled=b.g.outpostArt.groups.get(id),supply=b.items.get(key);
 b.run(198);assert.ok(!supply.enabled()&&!refilled.aid.visible&&!refilled.stock.visible);
 b.run(2);assert.ok(supply.enabled()&&refilled.aid.visible&&refilled.stock.visible);
 b.p.pos.x+=120;b.run(1);assert.ok(!refilled.aid.visible&&!refilled.stock.visible)
});
