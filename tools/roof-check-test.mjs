// A patrol that looks over a roof, without a window: the real survey, collision, navigation and soldiers' AI. Real men of a real
// beat walk to the door, up the stairs, along the edge, down and back to their round; and everything that can happen in between.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {Vector3,Box3,Group,Scene,MeshBasicMaterial,PerspectiveCamera} from 'three';
import * as THREE from 'three';import {Physics} from '../src/core/physics.js';import {Nav} from '../src/core/nav.js';import {Bus} from '../src/core/bus.js';import {Batch,Colliders} from '../src/world/batch.js';import {DIFFICULTY} from '../src/core/difficulty.js';
globalThis.location={search:'?mission=stairs&city=1&survey=1'};
const {buildGeo}=await import('../src/world/geo.js'),{worldExtent,openArmyAlley}=await import('../src/world/index.js'),{MAP}=await import('../src/world/maps/index.js'),{buildSurvey}=await import('../src/city/survey.js');
const {create}=await import('../src/ai/index.js'),{installArmyDay}=await import('../src/city/army-day.js'),{installRoofCheck,openStairs,ROOF_CHECKS,checksAt}=await import('../src/city/roof-check.js');
// the sniper's glint draws itself a picture
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}}),set:()=>true})})};
const V=(...a)=>new Vector3(...a),H=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const data=JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url))),B=new Batch(),C=new Colliders(),m=new MeshBasicMaterial();openArmyAlley(data);
const G=buildGeo(data),fetch=globalThis.fetch;globalThis.fetch=async url=>new Response(readFileSync(url));
const u=await buildSurvey({heightAt:G.heightAt},B,C,{opaque:m,cutout:m,farWall:m},new Scene());globalThis.fetch=fetch;
const ph=new Physics();ph.build([...u.colliders,...C.build()]);for(const q of u.prisons)u.prepGates(ph,q);u.subsurface?.prepNav(ph);for(const q of u.bases)u.prepBase(ph,q);
const {navWhere,navSkip,navAreas}=worldExtent(MAP,u,true),open=openStairs(u);
// the two men of a beat, as army-presence.js lists them
const roster=u.army.beats.flatMap(b=>[0,1].map(i=>{const at=q=>V(q.x+i*1.2,u.ground(q.x+i*1.2,q.z),q.z);return {id:b.id+'-'+i,type:'rifleman',beat:b,pos:at(b.a),yaw:0,patrol:[at(b.b),at(b.a)]}}));
const nearest=s=>u.army.beats.map(b=>({b,d:Math.min(H(b.a,s.path[0]),H(b.b,s.path[0]))})).sort((a,b)=>a.d-b.d)[0];
const navs=new Map();
// WW_DESCENT_NAV=1: the baked navigation of the whole city, as the game loads it, instead of a fresh piece round each house
if(process.env.WW_DESCENT_NAV==='1'){
 const {restoreNav}=await import('../src/core/nav-bake.js'),{surveyGrid}=await import('./lib/survey-grid.mjs'),file=n=>readFileSync(new URL('../assets/baked/'+n,import.meta.url)),nav=new Nav(ph);
 surveyGrid(nav,u);restoreNav(nav,file(JSON.parse(file('nav-index.json')).survey+'.bin').subarray(32));navs.get=()=>nav;navs.has=()=>true
}
async function navFor(s,b){
 if(navs.has(s.id))return navs.get(s.id);
 const xs=[s.x-20,s.x+20,b.a.x-6,b.a.x+6,b.b.x-6,b.b.x+6],zs=[s.z-20,s.z+20,b.a.z-6,b.a.z+6,b.b.z-6,b.b.z+6],nav=new Nav(ph),ys=[s.y,u.ground(b.a.x,b.a.z),u.ground(b.b.x,b.b.z)];
 await nav.build(new Box3(V(Math.floor(Math.min(...xs)),Math.min(...ys)-6,Math.floor(Math.min(...zs))),V(Math.ceil(Math.max(...xs)),s.roof+4,Math.ceil(Math.max(...zs)))),{where:navWhere,skip:navSkip});
 navs.set(s.id,nav);return nav
}
async function town(id,{level='rebel',men=2}={}){
 const s=u.walkups.find(q=>q.id===id),{b}=nearest(s),nav=await navFor(s,b),bus=new Bus(),door=s.path[0];
 const g={bus,THREE,scene:new Scene(),time:0,stats:{},state:'playing',physics:ph,nav,difficulty:DIFFICULTY[level],mission:{id:'stairs'},story:{roaming:true,data:{barks:{}}},camera:new PerspectiveCamera(),weapons:{holstered:true},vehicles:{cars:[]},said:[],toasts:[],held:true,free:false};
 const p=g.player={pos:door.clone(),vel:V(),mode:'walk',yaw:0,alive:true,speed:0,noise:0,eye:()=>p.pos.clone().setY(p.pos.y+1.7)};
 {const q=s.at(0,34);p.pos.copy(q).setY(u.ground(q.x,q.z)||s.y)}
 g.ui={subtitle:(w,l)=>g.said.push(l),toast:t=>g.toasts.push(t)};
 g.audio={playAt(){}};
 g.actors={spawn:()=>({rig:{setMode(){},clipOut(){}},setWeaponVisible(){},root:new Group(),setMove(){},play(){},aimAt(){},dispose(){this.gone=true}})};
 g.world={uptown:u,groundAt:u.ground,navAreas:[...navAreas,door],MAP:{city:true},markers:{}};
 g.city={territories:{liberated:()=>g.free},occupation:{},chapters:{},activities:{summary:()=>g.job},life:{traffic:[]}};
 g.ai=create(g);g.ai.init();g.ai.reset();
 const list=roster.filter(r=>r.beat===b).slice(0,men),placed=new Map();
 for(const r of list){const e=g.ai.placePost(r);assert.ok(e,'placed '+r.id);e.chatCd=1e8;placed.set(r.id,e)}
 g.city.army={roster,placed};g.city.armyDay=installArmyDay(g);const r=installRoofCheck(g);bus.emit('reset');
 const A=g.ai.debug,men_=[...placed.values()];let worst=0;
 const step=(t,each)=>{for(let k=0;k<t*30;k++){const dt=1/30,was=men_.map(e=>e.pos.clone());g.ai.update(dt);const t0=performance.now();r.update(dt);worst=Math.max(worst,performance.now()-t0);
  // nobody jumps: the fastest run is 4.4 m/s, a stair falls a little faster than he walks.
  // Beyond half a kilometre the AI itself takes unseen men five to eight steps a second (street-step.js)
  men_.forEach((e,i)=>{if(e.alive)assert.ok(e.pos.distanceTo(was[i])<(e.farWatch?1:.34),s.id+' jumped '+e.pos.distanceTo(was[i]).toFixed(2)+' at '+e.pos.toArray())});if(each?.()===true)return k/30}return null};
 const until=(fn,t=400)=>{const n=step(t,()=>!!fn());assert.notEqual(n,null,'never came: '+fn+' · '+JSON.stringify(men_.map(e=>[e.id,e.state,e.pos.toArray().map(v=>+v.toFixed(1)),e.route.map(q=>q.toArray().map(Math.round).join('/')),e.noPath,!!e.path,!!e.chat]))+JSON.stringify(r.active?.men.map(q=>[q.leg,q.e.state,q.e.pos.toArray().map(v=>+v.toFixed(1))])));return n};
 const home=()=>men_.every(e=>!e.alive||e.yielded||!e.duty&&e.chatCd<1e9&&Math.abs(e.pos.y-u.ground(e.pos.x,e.pos.z))<.7);
 return {g,p,s,b,r,A,men:men_,placed,step,until,home,get worst(){return worst}}
}
const clean=c=>{c.until(()=>!c.r.active,420);c.until(c.home,60);for(const e of c.men)if(e.alive&&!e.yielded){assert.ok(!e.duty);assert.match(e.state,/patrol|return/)}
 // Observe one completed assignment. Like a chat, a second dispatch
 // can turn the patrol round before it reaches the far end of its beat.
 c.r.due=Infinity;
 const seen=new Set();for(const e of c.men)e.chatCd=1e6;c.until(()=>{for(const e of c.men)if(e.alive)e.route.forEach((q,i)=>{if(H(q,e.pos)<1.5)seen.add(e.id+i)});return seen.size>=c.men.filter(e=>e.alive).length*2},400)};
const PICK=39374;

test('the table: rare on story, uncommon on partisan, by presence',()=>{
 assert.equal(checksAt(DIFFICULTY.story.presence),ROOF_CHECKS.story);assert.equal(checksAt(DIFFICULTY.rebel.presence),ROOF_CHECKS.rebel);assert.equal(checksAt(DIFFICULTY.partisan.presence),ROOF_CHECKS.partisan);
 assert.ok(ROOF_CHECKS.story.every>ROOF_CHECKS.rebel.every&&ROOF_CHECKS.rebel.every>ROOF_CHECKS.partisan.every&&ROOF_CHECKS.partisan.every>=480)
});
test('stairwells left alone',()=>{
 console.log('open',open.length,'of',u.walkups.length,'closed',u.walkups.filter(s=>!open.includes(s)).map(s=>s.id).join(' '));
 assert.ok(open.length>=25);assert.ok(!open.some(s=>s.id===45395),'the hoist');
 for(const s of open)for(const f of [...u.forts,...u.prisons,...u.bases])assert.ok(H(f,s.path[0])>=65)
});
let visible=0;
const reachable=open.filter(s=>nearest(s).d<95);
for(const s of reachable)test(s.id+': '+s.levels+' floors, up, along the edge, down and back on the beat',async()=>{
 const c=await town(s.id),{r}=c,legs=new Set();assert.ok(r.send(s.id,true));assert.equal(r.send(s.id,true),null,'only one at a time');
 const n=c.g.ai.enemies.length,two=r.active.men.length;let looked=0,seen=0,top=new Set(),was='';const trail=[];const street=[];for(let a=-28;a<=28;a+=7)for(const b of [11,16,22,28]){const q=s.at(a,b),y=u.ground(q.x,q.z);if(u.distance(q.x,q.z)<14&&Number.isFinite(y))street.push(q.setY(y+1.7))}const from=new Set();
 c.until(()=>{const now=(r.active?.men||[]).map(q=>q.leg+(q.second?2:1)+q.e.state).join();if(now!==was)trail.push([was=now,Math.round(c.A.t),...(r.active?.men||[]).map(q=>q.e.pos.toArray().map(Math.round).join('/'))]);for(const m of r.active?.men||[]){legs.add(m.leg);if(m.at&&m.leg==='look'){looked+=1/30;top.add(m.e.id);if((looked*30|0)%30===0){street.forEach((q,i)=>{if(ph.lineOfSight(q,m.e.eye))from.add(i)});seen=from.size}assert.ok(Math.abs(m.e.pos.y-s.roof)<.35,'not on the roof')}}return !r.active},700);
 const t=c.A.t;assert.equal(top.size,two,'on the roof '+JSON.stringify(trail));assert.ok(looked>8);if(seen>=3)visible++;for(const l of ['door','up','look','down'])assert.ok(legs.has(l),l);
 clean(c);assert.equal(c.g.ai.enemies.length,n,'nobody added');assert.equal(c.A.stats.stuck<=6,true,'stuck '+c.A.stats.stuck);assert.equal(c.g.toasts.length,0);
 console.log(s.id,'floors',s.levels,'men',two,'seen from',seen,'of',street.length,'street points','points',r.lookouts(s).length,'seconds',Math.round(t),'unsticks',c.A.stats.stuck,'worst update ms',c.worst.toFixed(2))
});

test('most of them can be seen from the street on the edge',()=>{console.log('seen on',visible,'of',reachable.length);assert.ok(visible>=reachable.length*.6)});

// ---- when it begins
const tries=(c,t=6)=>{c.r.due=0;c.step(t);return !!c.r.active};
test('begins by itself when its time has come, and never two at once',async()=>{
 const c=await town(PICK);c.step(20);assert.equal(c.r.active,null,'not before its time');assert.ok(c.r.due>ROOF_CHECKS.rebel.every*.3);
 assert.ok(tries(c));const first=c.r.active;c.until(()=>{if(c.r.active)assert.equal(c.r.active,first);return !c.r.active},700);
 assert.ok(c.r.due>ROOF_CHECKS.rebel.every*.7,'and then a long pause '+c.r.due)
});
test('Mast patrol can take another roof before finishing the street round',async()=>{
 const c=await town(53823);
 assert.ok(c.r.send(53823,true));
 c.until(()=>!c.r.active,700);
 // Six nearby roofs count down together. At the shortest normal interval
 // a new assignment can arrive while both guards are still on the beat.
 c.r.due=ROOF_CHECKS.rebel.every*.75;
 c.until(()=>c.r.active,220);
 const next=c.r.active;
 assert.ok(next.men.every(m=>c.men.includes(m.e)));
 c.until(()=>next.men.some(m=>m.leg==='look'&&m.at&&Math.abs(m.e.pos.y-next.site.roof)<.35),400);
 c.until(()=>!c.r.active,700);
 clean(c)
});
test('how long until the next, by level; a beaten army checks less, an untouched one no more',async()=>{
 for(const level of ['story','rebel','partisan'])for(const density of [1.5,1,.35]){
  const c=await town(PICK,{level});c.g.city.war={active:true,density:()=>density,holds:()=>true};const L=[];
  for(let i=0;i<200;i++){c.r.send(PICK,false);c.g.bus.emit('reset');L.push(c.r.due)}
  const mean=L.reduce((a,b)=>a+b)/L.length,want=ROOF_CHECKS[level].every*.75/Math.min(1,density);assert.ok(Math.abs(mean/want-1)<.12,level+' '+density+' '+mean)
 }
});
const no={
 'he is wounded':c=>{c.men[0].health-=5},'he is suspicious':c=>{c.men[0].awareness=.3;c.men[0].calmT=-99},'his comrade searches':c=>{c.men[1].script=()=>true},
 'he is lent out':c=>{c.men[0].duty=()=>{}},'one is gone':c=>{c.g.city.army.placed.delete(c.men[1].id)},'one is dead':c=>c.g.ai.kill(c.men[1],{by:'player'}),
 'the player is wanted':c=>{c.g.city.occupation.wanted=true},'a chapter runs':c=>{c.g.city.chapters.running='mast'},'a job runs':c=>{c.g.job={}},'the district is free':c=>{c.g.free=true},
 'a mission':c=>{c.g.mission.id='baths'},'a replay':c=>{c.g.replayId='stairs'},'the story':c=>{c.g.story.roaming=false},'the metro':c=>{c.g.metro={active:true}},
 'the player at the door':c=>{c.p.pos.copy(c.s.path[0])},'the player far off':c=>{c.p.pos.x+=130},'the player drives':c=>{c.p.mode='drive'},'the player is dead':c=>{c.p.alive=false}
};
for(const [why,make] of Object.entries(no))test('does not begin: '+why,async()=>{const c=await town(PICK);make(c);assert.equal(tries(c),false);assert.ok(c.men.every(e=>c.men.indexOf(e)===0&&why==='he is lent out'||!e.duty))});

// ---- what may come in between, on every part of the way
const legs=['door','up','look','down'];
const breaks={
 'somebody makes a noise':c=>{const e=c.r.active.men[0].e;c.g.bus.emit('noise',{pos:e.pos.clone().add(V(.5,0,.5)),radius:14,kind:'rock'})},
 'a shot':c=>{const e=c.r.active.men[0].e;c.p.pos.set(c.p.pos.x+400,c.p.pos.y,c.p.pos.z);c.g.bus.emit('shot',{pos:e.pos.clone(),by:'player',loudness:40})},
 'his partner is killed':c=>c.g.ai.kill(c.men.find(e=>e!==c.r.active.men[0].e),{by:'player',takedown:true}),
 'he is killed':c=>c.g.ai.kill(c.r.active.men[0].e,{by:'player',takedown:true}),
 'he gives up':c=>c.A.yields.yield(c.r.active.men[0].e),
 'the district is freed':c=>{c.g.free=true},'a mission starts':c=>{c.g.city.chapters.running='mast'},'a job starts':c=>{c.g.job={}},'the metro':c=>{c.g.metro={active:true}},
 'the player is wanted':c=>{c.g.city.occupation.wanted=true},'the player has gone':c=>{c.p.pos.x+=300}
};
for(const [why,make] of Object.entries(breaks))for(const both of [true,false])test('ends cleanly: '+why+(both?', two men':', one man'),async()=>{
 for(const leg of legs){
  const c=await town(PICK);assert.ok(c.r.send(PICK,both));c.until(()=>c.r.active.men[0].leg===leg);c.step(leg==='up'?14:2);if(!c.r.active)continue;
  make(c);c.step(1);assert.ok(!c.r.active||c.r.active.over,'called off');
  // he is out of their sight, so that a fight can end
  c.p.pos.set(c.p.pos.x+400,c.p.pos.y,c.p.pos.z);
  c.until(()=>!c.r.active,420);assert.ok(c.men.every(e=>!e.duty&&e.chatCd<1e9),'theirs no more');
  c.until(c.home,300)
 }
});
test('he leaves with the others when the player is far: nothing is held back',async()=>{
 for(const leg of legs){
  const c=await town(PICK);c.r.send(PICK,true);c.until(()=>c.r.active.men[0].leg===leg);c.p.pos.x+=300;c.step(.5);
  for(const e of c.men)assert.ok(c.g.ai.withdrawPost(e),'withdrawn '+leg+' '+e.state);c.step(1);assert.equal(c.r.active,null);assert.equal(c.g.ai.enemies.length,0)
 }
});
test('a restart or a load in the middle forgets it',async()=>{
 const c=await town(PICK);c.r.send(PICK,true);c.until(()=>c.r.active.men[0].leg==='up');c.g.ai.reset();c.placed.clear();c.g.bus.emit('reset');
 assert.equal(c.r.active,null);assert.equal(c.r.snapshot,undefined);assert.equal(c.r.restore,undefined);c.men.length=0;c.step(5);assert.equal(c.r.active,null)
});
test('no way down in the navigation: he takes the stairs all the same',async()=>{
 const c=await town(PICK);c.r.send(PICK,true);c.until(()=>c.r.active.men[0].leg==='look');const ask=c.A.paths.request;
 c.A.paths.request=(o,a,b,cb)=>cb(null);c.until(()=>!c.r.active,420);c.A.paths.request=ask;clean(c)
});
test('camping on the roof: warned, then reported; behind his back or in the street nothing',async()=>{
 for(const place of ['before him','street']){
  const c=await town(PICK),reports=[],report=c.A.report;c.A.report=(e,...a)=>{reports.push(e.id);if(reports.length>1)return;report(e,...a)};
  c.r.send(PICK,false);const m=c.r.active.men[0];c.until(()=>m.leg==='look'&&m.at);
  if(place==='before him'){
   const e=m.e;let told=0;c.step(9,()=>{if(!reports.length){c.p.pos.set(e.pos.x-Math.sin(e.yaw)*3,e.pos.y,e.pos.z-Math.cos(e.yaw)*3)}if(c.g.toasts.length&&!told)told=c.A.t;return reports.length>0});
   assert.equal(c.g.toasts.length,1);assert.ok(told);assert.deepEqual(reports,[e.id]);assert.equal(e.state,'combat')
  }else{c.step(9);assert.equal(c.g.toasts.length,0);assert.equal(reports.length,0)}
 }
});
test('says something close by, in plain words',async()=>{
 const c=await town(PICK);c.r.send(PICK,true);const m=c.r.active.men[0];{const q=c.s.at(3,11);c.p.pos.set(q.x,u.ground(q.x,q.z),q.z)}c.until(()=>!c.r.active,700);assert.ok(c.g.said.length>=2,c.g.said.join());console.log(c.g.said.join(' | '))
});
test('nothing at all in the Compact city or without the data',()=>{
 const none=g=>assert.deepEqual(Object.keys(installRoofCheck(g)),[]);
 none({world:{uptown:{walkups:u.walkups}},city:{army:{},armyDay:{}},ai:{}});none({world:{uptown:{survey:true}},city:{army:{roster:[]},armyDay:{}},ai:{debug:{}}});none({world:{},city:{}})
});
test('cost: a frame with nothing to do, one that looks for a chance, and one with men on the stairs',async()=>{
 const c=await town(PICK),time=(n)=>{const t=performance.now();for(let i=0;i<n;i++)c.r.update(1/60);return (performance.now()-t)/n};
 time(2000);const idle=time(6000);c.p.mode='drive';c.r.due=0;const poll=time(6000);c.p.mode='walk';c.p.pos.x+=109;c.r.due=0;const look=time(3000);c.p.pos.x-=109;
 c.r.active||c.r.send(PICK,true);const busy=time(6000);console.log('ms a frame: idle',idle.toFixed(5),'due',poll.toFixed(5),'searching',look.toFixed(5),'busy',busy.toFixed(5));
 assert.ok(Math.max(idle,poll,look,busy)<.1)
});
